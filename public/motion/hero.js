import { clamp, motion, twoPi } from './timing.js';

export function createHero(stage, burst) {
  const heart = stage.querySelector('.art-star');
  const cards = [...stage.querySelectorAll('.seal-float')].map((element, index) => ({
    element, index, x: 0, y: 0, dx: 0, dy: 0, bankingX: 0, bankingY: 0,
    targetX: 0, targetY: 0, lift: 0, hovering: false
  }));
  const hero = { heart, cards, center: { x: 0, y: 0 }, visible: false };
  let geometryChanged = true;
  let pressed;
  new ResizeObserver(() => { geometryChanged = true; }).observe(stage);
  new IntersectionObserver(([entry]) => { hero.visible = entry.isIntersecting; geometryChanged = true; }).observe(stage);
  addEventListener('scroll', () => { geometryChanged = true; }, { passive: true });
  for (const card of cards) {
    const { element } = card;
    function tilt(event) {
      const box = element.getBoundingClientRect();
      card.targetY = clamp(((event.clientX - box.left) / box.width - .5) * 20, -10, 10);
      card.targetX = clamp((.5 - (event.clientY - box.top) / box.height) * 20, -10, 10);
      card.hovering = true;
    }
    function settle() {
      card.targetX = 0;
      card.targetY = 0;
      card.hovering = false;
    }
    element.addEventListener('pointermove', tilt, { passive: true });
    element.addEventListener('pointerdown', tilt, { passive: true });
    for (const event of ['pointerleave', 'pointerup', 'pointercancel']) element.addEventListener(event, settle);
  }

  heart.addEventListener('click', () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pressed?.cancel();
    pressed = heart.animate([
      { scale: '1' }, { scale: '0.91 0.84', offset: .22 }, { scale: '1.13 1.08', offset: .57 }, { scale: '1' }
    ], { duration: motion.heartTapMs, easing: motion.easing });
    const box = heart.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height / 2);
  });

  hero.frame = scene => {
    if (geometryChanged) {
      geometryChanged = false;
      const box = stage.getBoundingClientRect();
      Object.assign(hero, { width: box.width, height: box.height, left: box.left, top: box.top });
      hero.center = { x: heart.offsetLeft + heart.offsetWidth / 2, y: heart.offsetTop + heart.offsetHeight / 2 };
      for (const card of cards) {
        const { element } = card;
        card.x = element.offsetLeft + element.offsetWidth / 2;
        card.y = element.offsetTop + element.offsetHeight / 2;
      }
    }
    if (!hero.visible || !hero.width) return;
    const blend = 1 - Math.exp(-scene.delta / motion.pointerDampingMs);
    for (const card of cards) {
      const wave = scene.time / motion.floatMs[card.index] * twoPi + card.index * 1.65;
      card.bankingX += (card.targetX - card.bankingX) * blend;
      card.bankingY += (card.targetY - card.bankingY) * blend;
      card.lift += ((card.hovering ? 1 : 0) - card.lift) * blend;
      card.dx = scene.reduced ? 0 : scene.x * 7 + (card.index === 0 ? 1 : -1) * scene.near * 10;
      card.dy = scene.reduced ? 0 : Math.sin(wave) * 4 + scene.y * 5 - card.lift * 8;
      if (scene.reduced) card.element.style.removeProperty('transform');
      else card.element.style.transform = `translate3d(${card.dx}px, ${card.dy}px, 0) perspective(380px)
        rotateX(${card.bankingX}deg) rotateY(${card.bankingY}deg) rotateZ(${Math.cos(wave) * 1.35}deg)`;
      card.element.toggleAttribute('data-lifted', !scene.reduced && card.lift > .4);
    }
    stage.style.setProperty('--together-glow', scene.near.toFixed(2));
  };
  return hero;
}
