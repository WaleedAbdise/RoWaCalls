import { applySplashVariables, splashConfig } from './config.js';
import { skyBackground } from './sky-background.js';
import { createStarsCanvas } from './stars-canvas.js';
import { frameThread, twoSkiesMarkup } from './two-skies-thread.js';
import { sealMarkup } from './seal.js';
import { heartCoreMarkup } from './heart-core.js';
import { titleReveal } from './title-reveal.js';
import { loadingHearts } from './loading-hearts.js';
import { portalMarkup, portalTransition } from './portal-transition.js';

function soundDesign(button) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let enabled = false;
  let audio;
  try { enabled = localStorage.getItem('rowa-splash-sound') === 'on'; } catch { /* Private storage may be blocked. */ }

  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.querySelector('span').textContent = enabled ? '♫' : '♪';
  }
  function unlock() {
    if (!enabled || !Audio) return;
    try {
      audio ||= new Audio();
      if (audio.state !== 'running') void audio.resume().catch(() => {});
    } catch { /* Autoplay policies can keep the splash silent. */ }
  }
  function pause() {
    if (audio?.state === 'running') void audio.suspend().catch(() => {});
  }
  function note(frequency, duration, volume, delay = 0) {
    if (!enabled || audio?.state !== 'running') return;
    const start = audio.currentTime + delay / 1000;
    const end = start + duration / 1000;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + duration / 8000);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end);
    oscillator.onended = () => gain.disconnect();
  }

  button.hidden = !Audio;
  button.addEventListener('click', () => {
    enabled = !enabled;
    update();
    try { localStorage.setItem('rowa-splash-sound', enabled ? 'on' : 'off'); } catch { /* Keep this session’s choice. */ }
    if (enabled) {
      unlock();
      note(587, splashConfig.audio.popMs, .025);
    } else pause();
  });
  update();
  return {
    unlock,
    pause,
    pop(high) {
      note(high ? 742 : 554, splashConfig.audio.popMs, .018);
    },
    heart() {
      const { chimeMs, chimeSpacingMs, beatMs } = splashConfig.audio;
      note(76, beatMs, .019);
      note(92, beatMs, .015, splashConfig.pulseDelayMs);
      note(659, chimeMs, .022, chimeSpacingMs);
      note(880, chimeMs, .014, chimeSpacingMs * 2);
    },
    stop() {
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
    }
  };
}

function preloadSplash() {
  const grain = new Image();
  grain.src = '/motion/grain.png';
  const assets = Promise.allSettled([document.fonts?.ready, grain.decode?.()]);
  return Promise.race([assets, new Promise(resolve => setTimeout(resolve, splashConfig.preloadMs))]);
}

export function playSplash(sessionCheck, route, entered) {
  const splash = document.getElementById('welcome-splash');
  const shell = document.querySelector('.shell');
  const scene = splash.querySelector('.splash-scene');
  const skipButton = splash.querySelector('.splash-skip');
  const soundButton = splash.querySelector('.splash-sound');
  const canvas = document.createElement('canvas');
  const curtain = skyBackground(splash);
  const title = titleReveal();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const timings = {
    skies: splashConfig.sparkMs,
    seals: splashConfig.sparkMs + splashConfig.skiesMs
  };
  timings.title = timings.seals + splashConfig.sealsMs;
  timings.portal = timings.title + splashConfig.titleMs;

  applySplashVariables(splash);
  canvas.className = 'splash-stars';
  canvas.setAttribute('aria-hidden', 'true');
  scene.innerHTML = `${twoSkiesMarkup()}
    <div class="splash-seals">${sealMarkup('left')}${heartCoreMarkup()}${sealMarkup('right')}</div>
    ${loadingHearts}${portalMarkup}`;
  scene.prepend(title.root);
  splash.prepend(curtain, canvas);
  const sky = createStarsCanvas(canvas);
  const map = splash.querySelector('.splash-map');
  const plane = map.querySelector('.splash-plane');
  const seals = [...scene.querySelectorAll('.splash-puppet')];
  const heart = scene.querySelector('.splash-heart-core');
  const cursor = splash.querySelector('.splash-cursor');
  const sound = soundDesign(soundButton);
  const listener = new AbortController();
  const options = { signal: listener.signal };
  const position = { time: 0, x: 0, y: 0, width: innerWidth, height: innerHeight };
  const target = { x: 0, y: 0 };
  let ready = false;
  let session;
  let previous;
  let frame;
  let portalAt;
  let skip = false;
  let finished = false;
  let running = false;
  let usingPointer = false;
  let mapBounds;
  let mapEntered = false;
  let sealsEntered = false;
  let titleEntered = false;
  let ignition = false;
  let soundPops = 0;
  let secondPulse = false;

  function acceptSession(value) {
    if (ready || finished) return;
    ready = true;
    session = value;
    title.showGreeting(value?.user);
  }
  const timeout = setTimeout(() => acceptSession({ error: true }), splashConfig.authTimeoutMs);
  void sessionCheck.then(acceptSession, () => acceptSession({ error: true }));

  function measure() {
    position.width = innerWidth;
    position.height = innerHeight;
    position.mobile = position.width < 680;
    mapBounds = map.getBoundingClientRect();
  }

  function vibrate() {
    if (!reduced.matches && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(splashConfig.audio.vibrationMs);
  }

  function center(element) {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  }

  function react(element, count, isHeart) {
    element.getAnimations().filter(animation => !('animationName' in animation)).forEach(animation => animation.cancel());
    element.animate([
      { scale: '1' }, { scale: '.89 .79', offset: .26 }, { scale: '1.1 1.12', offset: .56 }, { scale: '1' }
    ], { duration: splashConfig.reactionMs, easing: isHeart ? splashConfig.heartSpring : splashConfig.sealSpring });
    if (!isHeart) {
      element.querySelector('.splash-flipper').animate([
        { rotate: '-21deg' }, { rotate: '25deg' }, { rotate: '-15deg' }, { rotate: '0deg' }
      ], { duration: splashConfig.reactionMs, easing: splashConfig.sealSpring });
    }
    sky.burst(...center(element), position.time, count);
    if (isHeart) {
      sound.heart();
      vibrate();
    } else sound.pop(true);
  }

  function skipOpening() {
    if (finished || portalAt !== undefined) return;
    skip = true;
    splash.setAttribute('data-skip', '');
    splash.setAttribute('data-loading', '');
  }

  skipButton.addEventListener('click', skipOpening, options);
  seals.forEach(seal => seal.addEventListener('click', () => {
    if (!reduced.matches && sealsEntered) react(seal, splashConfig.reactions.seal, false);
  }, options));
  heart.addEventListener('click', () => {
    if (!reduced.matches && ignition) react(heart, splashConfig.reactions.heart, true);
  }, options);
  splash.addEventListener('click', event => {
    sound.unlock();
    if (!event.target.closest('button') && !reduced.matches && portalAt === undefined) {
      sky.burst(event.clientX, event.clientY, position.time, splashConfig.reactions.sky);
    }
  }, options);
  addEventListener('keydown', event => {
    if (!event.repeat && ['Enter', ' '].includes(event.key) && !event.target.closest?.('button')) {
      event.preventDefault();
      skipOpening();
    }
  }, options);
  splash.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    const x = event.clientX;
    const y = event.clientY;
    usingPointer = true;
    target.x = (x / position.width - .5) * 2;
    target.y = (y / position.height - .5) * 2;
    cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    splash.setAttribute('data-pointer', '');
    sky.trace(x, y, position.time, position.mobile);
  }, { ...options, passive: true });
  splash.addEventListener('pointerleave', () => {
    usingPointer = false;
    splash.removeAttribute('data-pointer');
    target.x = target.y = 0;
  }, options);
  addEventListener('deviceorientation', event => {
    if (usingPointer || reduced.matches || event.gamma === null || event.beta === null) return;
    target.x = Math.max(-1, Math.min(1, event.gamma / 27));
    target.y = Math.max(-1, Math.min(1, (event.beta - 45) / 37));
  }, { ...options, passive: true });
  addEventListener('resize', measure, { ...options, passive: true });
  document.addEventListener('visibilitychange', () => {
    splash.toggleAttribute('data-paused', document.hidden);
    previous = undefined;
    cancelAnimationFrame(frame);
    if (document.hidden) {
      sound.pause();
      for (const animation of splash.getAnimations({ subtree: true })) {
        if (!('animationName' in animation) && animation.playState === 'running') animation.pause();
      }
    } else {
      for (const animation of splash.getAnimations({ subtree: true })) {
        if (!('animationName' in animation) && animation.playState === 'paused') animation.play();
      }
      if (running) {
        sound.unlock();
        frame = requestAnimationFrame(tick);
      }
    }
  }, options);

  function finish() {
    finished = true;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    listener.abort();
    sound.stop();
    splash.remove();
    shell.inert = false;
    entered(session);
  }

  function tick(now) {
    if (finished || document.hidden) return;
    const delta = previous === undefined ? 0 : Math.min(45, now - previous);
    previous = now;
    position.time += delta;
    const time = position.time;
    const simple = reduced.matches;
    splash.toggleAttribute('data-reduced', simple);
    if (time >= splashConfig.skipHintMs) splash.setAttribute('data-show-skip', '');

    if (!simple && !skip && portalAt === undefined) {
      const follow = 1 - Math.exp(-delta / splashConfig.pointerFollowMs);
      position.x += (target.x - position.x) * follow;
      position.y += (target.y - position.y) * follow;
      scene.style.setProperty('--scene-x', (position.x * 9).toFixed(2) + 'px');
      scene.style.setProperty('--scene-y', (position.y * 7).toFixed(2) + 'px');
      position.dark = document.documentElement.dataset.theme === 'dark';
      if (time >= timings.skies && !mapEntered) {
        mapEntered = true;
        splash.setAttribute('data-skies', '');
      }
      if (mapEntered && time < timings.seals) {
        const routePoint = frameThread(plane, time - timings.skies);
        if (routePoint.visible) sky.trace(mapBounds.left + routePoint.x * mapBounds.width,
          mapBounds.top + routePoint.y * mapBounds.height, time, position.mobile);
      }
      if (time >= timings.seals && !sealsEntered) {
        sealsEntered = true;
        splash.setAttribute('data-seals', '');
        seals.forEach(seal => seal.tabIndex = 0);
      }
      if (sealsEntered && soundPops < 2 && time >= timings.seals + splashConfig.bubbleDelayMs[soundPops]) {
        sound.pop(soundPops === 1);
        soundPops++;
      }
      if (time >= timings.seals + splashConfig.heartAtMs && !ignition) {
        ignition = true;
        const ringScale = Math.hypot(position.width, position.height) / Math.max(heart.offsetWidth * .8, 1);
        splash.style.setProperty('--splash-ring-scale', ringScale);
        splash.setAttribute('data-ignition', '');
        heart.tabIndex = 0;
        sky.burst(...center(heart), time, splashConfig.confetti[position.mobile ? 'mobile' : 'desktop'], true);
        sound.heart();
        vibrate();
      }
      if (ignition && !secondPulse && time >= timings.seals + splashConfig.heartAtMs + splashConfig.pulseDelayMs) {
        secondPulse = true;
        vibrate();
      }
      if (time >= timings.title && !titleEntered) {
        titleEntered = true;
        splash.setAttribute('data-title', '');
      }
      sky.frame(position);
    }

    const routeAt = simple ? splashConfig.reducedMs - splashConfig.skipFadeMs : timings.portal;
    if (time >= routeAt || skip) splash.setAttribute('data-loading', '');
    if (ready && portalAt === undefined && (time >= routeAt || skip)) {
      portalAt = time;
      route(session);
      portalTransition(splash, skip || simple, center(heart));
    }
    if (portalAt !== undefined && time - portalAt >= (skip || simple ? splashConfig.skipFadeMs : splashConfig.portalMs)) {
      finish();
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  measure();
  splash.focus({ preventScroll: true });
  void preloadSplash().then(() => {
    if (finished) return;
    splash.toggleAttribute('data-paused', document.hidden);
    splash.toggleAttribute('data-reduced', reduced.matches);
    splash.setAttribute('data-started', '');
    running = true;
    if (!document.hidden) {
      sound.unlock();
      frame = requestAnimationFrame(tick);
    }
  });
}
