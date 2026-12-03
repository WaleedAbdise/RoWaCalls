export const motion = Object.freeze({
  introMs: 4000,
  wordStaggerMs: 90,
  auroraMs: [36000, 54000],
  floatMs: [4800, 5600],
  heartbeatMs: 4600,
  reunionMs: 24000,

  easing: 'cubic-bezier(.22, 1, .36, 1)',
  meteorMs: [12000, 20000],
  meteorFlightMs: 960,
  orbitMs: 32000,
  threadMs: 4900,
  togetherMs: 5300,
  driftMs: 21000,
  glowMs: 5200,
  clockFlipMs: 620,
  heartTapMs: 660,
  errorMs: 480,
  authExitMs: 245,
  authRippleMs: 1080,
  revealMs: 760,
  liquidMs: 1100,
  liquidWaveMs: 4400,
  burstMs: 1250,
  ambientMs: 3000,
  ambientIntervalMs: 4700,
  pointerDampingMs: 180
});

export const twoPi = 2 * Math.PI;
export const chance = (min, max) => min + Math.random() * (max - min);
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function configureMotion(root) {
  for (const [name, value] of Object.entries(motion)) {
    const token = '--motion-' + name.replace(/Ms$/, '').replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
    if (Array.isArray(value)) {
      value.forEach((part, index) => root.style.setProperty(token + '-' + (index + 1), part + 'ms'));
    } else {
      root.style.setProperty(token, typeof value === 'number' ? value + 'ms' : value);
    }
  }
}
