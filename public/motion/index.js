import { createBackground } from './background.js';
import { createClocks } from './clocks.js';
import { createConversationHeart } from './heart.js';
import { createHero } from './hero.js';
import { createIntro } from './intro.js';
import { createStars } from './stars.js';
import { createThread } from './thread.js';
import { configureMotion, motion, twoPi } from './timing.js';

export function initMotion() {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  configureMotion(root);

  const background = createBackground();
  const stars = createStars(document.getElementById('motion-stars'));
  const hero = createHero(document.querySelector('.orbit-art'), (x, y) => stars.burst(x, y));
  const thread = createThread(document.getElementById('motion-thread'));
  const intro = createIntro(root, reduced);
  const updateHeart = createConversationHeart(reduced);
  createClocks(reduced);

  const scene = { x: 0, y: 0, delta: 0, time: 0, touched: matchMedia('(pointer: coarse)').matches };
  let targetX = 0;
  let targetY = 0;
  let previous;
  let frameId;
  let width = innerWidth;
  let height = innerHeight;
  let paused = [];
  let lastSeen;

  function tick(now) {
    if (document.hidden) return;
    const delta = previous === undefined ? 0 : Math.min(45, now - previous);
    previous = now;
    scene.time += delta;
    scene.delta = delta;
    scene.width = width;
    scene.height = height;
    scene.dark = root.dataset.theme === 'dark';
    scene.small = width < 680;
    scene.reduced = reduced.matches;
    const blend = 1 - Math.exp(-delta / motion.pointerDampingMs);
    scene.x = reduced.matches ? 0 : scene.x + (targetX - scene.x) * blend;
    scene.y = reduced.matches ? 0 : scene.y + (targetY - scene.y) * blend;
    const phase = (scene.time % motion.reunionMs - (motion.reunionMs - motion.togetherMs)) / motion.togetherMs;
    scene.near = !reduced.matches && phase > 0 ? Math.sin(phase * twoPi / 2) ** 2 : 0;

    if (!reduced.matches) background(scene);
    hero.frame(scene);
    thread.frame(scene, hero);
    stars.frame(scene, hero, thread);
    frameId = reduced.matches ? undefined : requestAnimationFrame(tick);
  }

  function restartFrame() {
    cancelAnimationFrame(frameId);
    previous = undefined;
    if (!document.hidden) frameId = requestAnimationFrame(tick);
  }

  addEventListener('pointermove', event => {
    scene.touched = event.pointerType === 'touch';
    targetX = (event.clientX / width - .5) * 2;
    targetY = (event.clientY / height - .5) * 2;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  addEventListener('resize', () => {
    width = innerWidth;
    height = innerHeight;
    if (reduced.matches) restartFrame();
  }, { passive: true });
  new MutationObserver(() => { if (reduced.matches) restartFrame(); }).observe(root, {
    attributes: true, attributeFilter: ['data-theme']
  });
  reduced.addEventListener('change', restartFrame);
  document.addEventListener('visibilitychange', () => {
    root.toggleAttribute('data-motion-paused', document.hidden);
    if (document.hidden) {
      paused = document.getAnimations().filter(animation =>
        !('animationName' in animation) && animation.playState === 'running');
      paused.forEach(animation => animation.pause());
    } else {
      paused.forEach(animation => animation.play());
      paused = [];
    }
    restartFrame();
  });
  restartFrame();

  const avatar = document.getElementById('avatar');
  return {
    intro,
    updateHeart,
    presence(online) {
      if (lastSeen === online) return;
      lastSeen = online;
      avatar.toggleAttribute('data-partner-online', online === true);
      avatar.toggleAttribute('data-partner-away', online === false);
      if (online && !reduced.matches) {
        avatar.animate([
          { translate: '0 0' }, { translate: '0 -5px', offset: .38 }, { translate: '0 0' }
        ], { duration: motion.revealMs, easing: motion.easing });
      }
    }
  };
}
