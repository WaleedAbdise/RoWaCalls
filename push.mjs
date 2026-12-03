import { createCipheriv, createECDH, createHash, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from 'node:crypto';
import { redis, redisConfigured } from './redis.mjs';

const namespace = 'rowa:{call-alerts}:';
const pairKey = namespace + 'signing-key';
const devicesKey = user => namespace + user;

function pushEndpoint(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    const host = url.hostname;
    const knownProvider = host === 'fcm.googleapis.com' ||
      ['.push.apple.com', '.push.services.mozilla.com', '.notify.windows.com'].some(suffix => host.endsWith(suffix));
    return knownProvider && url.protocol === 'https:' && !url.port &&
      !url.username && !url.password && !url.hash ? url : null;
  } catch {
    return null;
  }
}

const endpointId = endpoint => createHash('sha256').update(endpoint).digest('hex');
const base64url = value => typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value);
const encodeJson = value => Buffer.from(JSON.stringify(value)).toString('base64url');

export function validateSubscription(value) {
  const endpoint = pushEndpoint(value?.endpoint);
  const auth = value?.keys?.auth;
  const p256dh = value?.keys?.p256dh;
  if (!endpoint || !base64url(auth) || !base64url(p256dh) || auth.length !== 22 || p256dh.length !== 87) return null;
  const key = Buffer.from(p256dh, 'base64url');
  if (key[0] !== 4) return null;
  try {
    // Reject malformed points before saving a device.
    const ecdh = createECDH('prime256v1');
    ecdh.generateKeys();
    ecdh.computeSecret(key);
  } catch {
    return null;
  }
  return { endpoint: endpoint.href, keys: { auth, p256dh } };
}

function newKeys() {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  return privateKey.export({ format: 'jwk' });
}

function encrypt(subscription, payload) {
  const receiver = Buffer.from(subscription.keys.p256dh, 'base64url');
  const auth = Buffer.from(subscription.keys.auth, 'base64url');
  const salt = randomBytes(16);
  const ecdh = createECDH('prime256v1');
  const sender = ecdh.generateKeys();
  const shared = ecdh.computeSecret(receiver);
  const context = Buffer.concat([Buffer.from('WebPush: info\0'), receiver, sender]);
  const keyMaterial = hkdfSync('sha256', shared, auth, context, 32);
  const key = hkdfSync('sha256', keyMaterial, salt, 'Content-Encoding: aes128gcm\0', 16);
  const nonce = hkdfSync('sha256', keyMaterial, salt, 'Content-Encoding: nonce\0', 12);
  // Encode one final aes128gcm record with the RFC 8188 delimiter.
  const cipher = createCipheriv('aes-128-gcm', Buffer.from(key), Buffer.from(nonce));
  const header = Buffer.alloc(5);
  header.writeUInt32BE(4096);
  header.writeUInt8(sender.length, 4);
  const record = cipher.update(Buffer.concat([payload, Buffer.of(2)]));
  return Buffer.concat([salt, header, sender, record, cipher.final(), cipher.getAuthTag()]);
}

export function createCallAlerts(origin) {
  const enabled = redisConfigured && origin.protocol === 'https:';
  let keysPromise;
  function getKeys() {
    keysPromise ||= (async () => {
      let stored = await redis('GET', pairKey);
      if (!stored) {
        const generated = JSON.stringify(newKeys());
        const saved = await redis('SET', pairKey, generated, 'NX');
        stored = saved === 'OK' ? generated : await redis('GET', pairKey);
      }
      const jwk = JSON.parse(stored);
      const publicKey = Buffer.concat([
        Buffer.of(4), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')
      ]).toString('base64url');
      return { publicKey, privateKey: createPrivateKey({ key: jwk, format: 'jwk' }) };
    })().catch(error => {
      keysPromise = undefined;
      throw error;
    });
    return keysPromise;
  }

  async function remove(user, value) {
    const endpoint = pushEndpoint(value);
    if (enabled && endpoint) await redis('HDEL', devicesKey(user), endpointId(endpoint.href));
  }

  return {
    enabled,
    async publicKey() {
      return (await getKeys()).publicKey;
    },
    async subscribe(user, subscription) {
      const other = user === 'waleed' ? 'roha' : 'waleed';
      const script = `
        if redis.call('HEXISTS', KEYS[1], ARGV[1]) == 0 and redis.call('HLEN', KEYS[1]) >= 12 then return 0 end
        redis.call('HSET', KEYS[1], ARGV[1], ARGV[2])
        redis.call('HDEL', KEYS[2], ARGV[1])
        return 1
      `;
      return Boolean(await redis('EVAL', script, 2, devicesKey(user), devicesKey(other),
        endpointId(subscription.endpoint), JSON.stringify(subscription)));
    },
    async registered(user, value) {
      const endpoint = pushEndpoint(value);
      return Boolean(endpoint && await redis('HEXISTS', devicesKey(user), endpointId(endpoint.href)));
    },
    remove,
    async send(user, invitation, stillRinging) {
      if (!enabled) return;
      const devices = await redis('HVALS', devicesKey(user));
      if (!devices.length || !stillRinging()) return;
      const keys = await getKeys();
      const ttl = Math.max(0, Math.min(60, Math.ceil((invitation.expiresAt - Date.now()) / 1000)));
      if (!ttl || !stillRinging()) return;
      const payload = Buffer.from(JSON.stringify({ id: invitation.id, mode: invitation.mode }));
      await Promise.allSettled(devices.map(async value => {
        const subscription = validateSubscription(JSON.parse(value));
        if (!subscription) return;
        const audience = new URL(subscription.endpoint).origin;
        const claims = { aud: audience, exp: Math.floor(Date.now() / 1000) + 43200, sub: origin.origin };
        const jwt = encodeJson({ alg: 'ES256', typ: 'JWT' }) + '.' + encodeJson(claims);
        const signature = sign('sha256', Buffer.from(jwt), {
          key: keys.privateKey, dsaEncoding: 'ieee-p1363'
        }).toString('base64url');
        const response = await fetch(subscription.endpoint, {
          method: 'POST',
          headers: {
            Authorization: `vapid t=${jwt}.${signature}, k=${keys.publicKey}`,
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            TTL: String(ttl),
            Urgency: 'high'
          },
          body: encrypt(subscription, payload),
          signal: AbortSignal.timeout(5000),
          redirect: 'error'
        });
        if (response.status === 404 || response.status === 410) await remove(user, subscription.endpoint);
        else if (!response.ok) console.warn('A push provider rejected a call alert.', response.status);
      }));
    }
  };
}
