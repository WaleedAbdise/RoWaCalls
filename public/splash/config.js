export const splashConfig = Object.freeze({
  sparkMs: 1300,
  skiesMs: 1600,
  sealsMs: 2050,
  titleMs: 1650,
  portalMs: 800,
  reducedMs: 2000,
  skipHintMs: 1500,
  authTimeoutMs: 8000,

  easing: 'cubic-bezier(.22,1,.36,1)',
  sealSpring: 'cubic-bezier(.2,.98,.38,1.26)',
  heartSpring: 'cubic-bezier(.34,1.47,.64,1)',
  skipFadeMs: 250,
  preloadMs: 240,
  sparkBreathMs: 1150,
  auroraMs: 13200,
  cloudsMs: 10800,
  threadDrawMs: 710,
  planeMs: 860,
  mapFadeMs: 460,
  sealEntryMs: 940,
  sealRightDelayMs: 130,
  sealIdleMs: [2990, 3480],
  sealBlinkMs: [3180, 3820],
  sealWaveMs: [1130, 1290],
  greetingMs: 480,
  bubbleMs: 580,
  bubbleDelayMs: [320, 495],
  heartAtMs: 1270,
  heartBeatMs: 1080,
  reactionMs: 635,
  titleLetterStaggerMs: 80,
  titleLetterMs: 660,
  taglineDelayMs: 390,
  taglineWordMs: 520,
  shimmerMs: 870,
  loadingMs: 1450,
  rippleMs: 1150,
  burstLifeMs: [980, 1770],
  meteorMs: [4100, 5400],
  meteorLifeMs: 530,
  trailIntervalMs: 50,
  trailLifeMs: 540,
  driftLifeMs: [1200, 2200],
  driftIntervalMs: 710,
  pointerFollowMs: 140,
  pulseDelayMs: 164,
  audio: {
    popMs: 85, chimeMs: 360, beatMs: 110, chimeSpacingMs: 58, vibrationMs: 8
  },
  stars: { desktop: 112, mobile: 62 },
  fireflies: { desktop: 10, mobile: 5 },
  confetti: { desktop: 38, mobile: 30 },
  ambientHearts: 8,
  trailLimit: { desktop: 22, mobile: 12 },
  reactions: { seal: 5, heart: 14, sky: 7 }
});

export const fullTurn = 2 * Math.PI;
export const choose = (min, max) => min + Math.random() * (max - min);
export const unit = value => Math.max(0, Math.min(1, value));

export function applySplashVariables(element) {
  for (const [name, value] of Object.entries(splashConfig)) {
    const key = '--splash-' + name.replace(/Ms$/, '').replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
    if (typeof value === 'number') element.style.setProperty(key, value + 'ms');
    else if (typeof value === 'string') element.style.setProperty(key, value);
    else if (Array.isArray(value)) value.forEach((part, index) => element.style.setProperty(key + '-' + (index + 1), part + 'ms'));
  }
}

export function hourInZone(date, timeZone) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(date));
}
