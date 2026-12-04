import { defaultMediaPreferences, microphoneConstraints } from './media-profiles.js';

const options = document.getElementById('media-options');
const mic = document.getElementById('mic-profile');
const screen = document.getElementById('keep-screen-awake');
const screenRow = document.getElementById('keep-screen-awake-row');
const tip = document.getElementById('mic-profile-tip');
const status = document.getElementById('media-settings-status');
const supported = navigator.mediaDevices?.getSupportedConstraints?.() || {};

let preferences = { ...defaultMediaPreferences };
let context;
let track;
let inCall = false;
let screenLock;
let requestingLock = false;
let applying = 0;

function report(message = '') {
  status.textContent = message;
  status.hidden = !message;
}

function display() {
  mic.value = preferences.micMode;
  screen.checked = preferences.keepAwake;
  screenRow.hidden = !navigator.wakeLock?.request;
  tip.textContent = {
    balanced: 'Standard noise reduction and echo control.',
    voice: supported.voiceIsolation ? 'Requests extra voice isolation from this browser.'
      : 'Uses this browser’s standard noise reduction.',
    music: 'Keeps more surrounding sound for music and singing.'
  }[preferences.micMode];
}

export function audioCaptureOptions() {
  return microphoneConstraints(preferences.micMode, supported);
}

async function applyMic() {
  const currentTrack = track;
  const revision = ++applying;
  if (!currentTrack?.applyConstraints || currentTrack.readyState !== 'live') return;
  try {
    const constraints = audioCaptureOptions();
    await currentTrack.applyConstraints(constraints);
    if (currentTrack !== track || revision !== applying) return;
    const actual = currentTrack.getSettings();
    if (preferences.micMode === 'music' && actual.noiseSuppression === true) {
      report('This microphone is still using its own noise filtering.');
    } else if (preferences.micMode === 'voice' && actual.voiceIsolation === false) {
      report('This microphone is using its usual noise reduction.');
    }
  } catch {
    if (currentTrack === track && revision === applying) {
      report('This microphone kept its previous settings. The preset is still saved for your next call.');
    }
  }
}

function wantsScreenAwake() {
  return inCall && preferences.keepAwake && !document.hidden && !!navigator.wakeLock?.request;
}

async function syncScreenLock() {
  if (!wantsScreenAwake()) {
    const previous = screenLock;
    screenLock = null;
    if (previous && !previous.released) await previous.release().catch(() => {});
    return;
  }
  if (screenLock || requestingLock) return;
  requestingLock = true;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!wantsScreenAwake()) {
      await lock.release();
      return;
    }
    screenLock = lock;
    lock.addEventListener('release', () => {
      if (screenLock === lock) screenLock = null;
    }, { once: true });
  } catch {
    if (wantsScreenAwake()) report('This device could not keep the screen awake.');
  } finally {
    requestingLock = false;
  }
}

export function attachCallMedia(nextTrack, connected, active) {
  const parent = document.getElementById(active ? 'call-media-options' : 'room-media-options');
  if (options.parentElement !== parent) {
    options.open = false;
    parent.append(options);
  }
  if (track !== nextTrack) {
    track = nextTrack;
    applying++;
    if (nextTrack && preferences.micMode !== 'balanced') void applyMic();
  }
  if (inCall !== connected) {
    inCall = connected;
    void syncScreenLock();
  }
}

export async function loadMediaPreferences(user, api) {
  const active = user ? { api, revision: 0, pending: Promise.resolve() } : null;
  context = active;
  preferences = { ...defaultMediaPreferences };
  report();
  display();
  void syncScreenLock();
  if (active) await pullPreferences(active);
}

async function pullPreferences(active) {
  const revision = active.revision;
  try {
    await active.pending;
    if (context !== active || active.revision !== revision) return;
    const saved = await active.api('media-preferences');
    if (context !== active || active.revision !== revision) return;
    const micChanged = saved.micMode !== preferences.micMode;
    preferences = saved;
    display();
    if (micChanged) void applyMic();
    void syncScreenLock();
  } catch {
    // The current settings still work when the server is unavailable.
  }
}

function save(change) {
  const active = context;
  if (!active) return;
  active.revision++;
  Object.assign(preferences, change);
  report();
  display();
  if ('micMode' in change) void applyMic();
  if ('keepAwake' in change) void syncScreenLock();
  active.pending = active.pending.catch(() => {}).then(async () => {
    if (context !== active) return;
    try {
      await active.api('media-preferences', change);
    } catch {
      if (context === active) report('This setting changed here. Sync is temporarily unavailable.');
    }
  });
}

mic.addEventListener('change', () => save({ micMode: mic.value }));
screen.addEventListener('change', () => save({ keepAwake: screen.checked }));
document.addEventListener('visibilitychange', () => {
  void syncScreenLock();
  if (!document.hidden && context) void pullPreferences(context);
});
display();
