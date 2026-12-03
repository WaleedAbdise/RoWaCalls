const endpoint = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

export const redisConfigured = Boolean(endpoint && token);

export async function redis(...command) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4000),
    redirect: 'error'
  });
  const result = await response.json();
  if (!response.ok || result.error || !Object.hasOwn(result, 'result')) {
    throw new Error('Redis request failed.');
  }
  return result.result;
}
