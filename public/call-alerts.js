const button = document.getElementById('call-alert-toggle');
const hint = document.getElementById('call-alert-hint');
let active;

function describe(message = '') {
  hint.textContent = message;
  hint.hidden = !message;
}

function setEnabled(enabled) {
  button.setAttribute('aria-pressed', String(enabled));
  button.textContent = enabled ? 'Turn off call alerts' : 'Enable call alerts';
}

function matchesKey(subscription, key) {
  const saved = subscription.options.applicationServerKey;
  if (!saved) return false;
  return new Uint8Array(saved).every((byte, i) => byte === key[i]) && saved.byteLength === key.length;
}

export async function prepareCallAlerts(user, api) {
  active = null;
  button.hidden = true;
  button.disabled = true;
  describe();
  setEnabled(false);
  if (!user) return;

  const onAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (onAppleMobile && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
    describe('For call alerts, use Share → Add to Home Screen, then open ROWA Calls from its icon.');
    return;
  }
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return;
  if (Notification.permission === 'denied') {
    describe('Call alerts are blocked. Allow notifications for ROWA Calls in your device or browser settings.');
    return;
  }

  const context = { api };
  active = context;
  try {
    const [{ key }] = await Promise.all([api('push'), navigator.serviceWorker.register('/sw.js')]);
    context.key = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), byte => byte.charCodeAt(0));
    context.registration = await navigator.serviceWorker.ready;
    const subscription = await context.registration.pushManager.getSubscription();
    if (context !== active) return;
    if (subscription && matchesKey(subscription, context.key)) {
      const { enabled } = await api('push', { action: 'status', endpoint: subscription.endpoint });
      if (context !== active) return;
      if (enabled) {
        context.subscription = subscription;
        setEnabled(true);
      }
    } else if (subscription) {
      await subscription.unsubscribe();
    }
    if (context === active) {
      button.hidden = false;
      button.disabled = false;
    }
  } catch {
    if (context === active) describe('Call alerts are temporarily unavailable.');
  }
}

button.addEventListener('click', async () => {
  const context = active;
  if (!context?.registration) return;
  button.disabled = true;
  describe();
  let created;
  try {
    if (context.subscription) {
      const { endpoint } = context.subscription;
      await context.api('push', { action: 'unsubscribe', endpoint });
      await context.subscription.unsubscribe().catch(() => {});
      context.subscription = null;
      if (context === active) setEnabled(false);
    } else {
      // Call subscribe directly from this tap so iOS can show its permission prompt.
      created = await context.registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: context.key
      });
      if (context !== active) {
        await created.unsubscribe();
        return;
      }
      await context.api('push', { action: 'subscribe', subscription: created.toJSON() });
      if (context !== active) {
        await created.unsubscribe();
        return;
      }
      context.subscription = created;
      setEnabled(true);
      describe('This device can receive incoming-call alerts.');
    }
  } catch (error) {
    await created?.unsubscribe().catch(() => {});
    if (context !== active) return;
    const denied = Notification.permission === 'denied';
    describe(denied ? 'Allow notifications for ROWA Calls in your device or browser settings.'
      : error.status ? error.message : 'Could not change call alerts. Try again.');
  } finally {
    if (context === active) button.disabled = false;
  }
});

export async function currentAlertSubscription() {
  if (active?.subscription) return active.subscription;
  const registration = await navigator.serviceWorker?.getRegistration('/').catch(() => null);
  return registration?.pushManager?.getSubscription().catch(() => null);
}
