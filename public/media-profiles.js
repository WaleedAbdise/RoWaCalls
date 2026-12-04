export const micModes = Object.freeze(['balanced', 'voice', 'music']);
export const defaultMediaPreferences = Object.freeze({ micMode: 'balanced', keepAwake: false });

export function microphoneConstraints(mode, supported = {}) {
  const music = mode === 'music';
  const constraints = { echoCancellation: true, noiseSuppression: !music, autoGainControl: !music };
  if (supported.voiceIsolation && mode !== 'balanced') constraints.voiceIsolation = mode === 'voice';
  return constraints;
}
