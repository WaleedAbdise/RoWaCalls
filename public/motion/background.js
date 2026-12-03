import { twoPi, motion } from './timing.js';

export function createBackground() {
  const spot = document.querySelector('.motion-spotlight');
  return (scene) => {
    const x = scene.touched ? Math.sin(scene.time / motion.driftMs * twoPi) * .28 : scene.x * .32;
    const y = scene.touched ? Math.cos(scene.time / motion.driftMs * twoPi) * .18 : scene.y * .25;
    spot.style.transform = `translate3d(${x * scene.width}px, ${y * scene.height}px, 0)`;
  };
}
