import { chance, motion, twoPi } from './timing.js';

const pigments = ['#e99ab5', '#efbccd', '#ded0ef', '#f0d6ad'];

export function createStars(canvas) {
  const context = canvas.getContext('2d', { alpha: true });
  const points = Array.from({ length: 114 }, () => ({
    x: Math.random(), y: Math.random(), depth: chance(.25, 1), phase: chance(0, twoPi),
    pace: chance(.00038, .001), shade: pigments[Math.floor(chance(0, pigments.length))]
  }));
  const particles = [];
  let previousFrame;
  let nextMeteor = chance(...motion.meteorMs);
  let meteor;
  let nextFloat = motion.ambientIntervalMs;
  let width = 0;
  let height = 0;
  let ratio = 0;

  function spawn(x, y, time, burst) {
    const angle = burst ? chance(0, twoPi) : chance(-1.95, -1.2);
    const speed = burst ? chance(37, 116) : chance(16, 27);
    return {
      x, y, time, burst, duration: burst ? chance(.7, 1.2) * motion.burstMs : motion.ambientMs,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      color: pigments[Math.floor(chance(0, pigments.length))], size: chance(8, burst ? 14 : 12),
      glyph: Math.random() < .55 ? '♥' : '✦', tilt: chance(-.6, .6)
    };
  }

  return {
    burst(x, y) {
      if (!previousFrame || previousFrame.reduced) return;
      for (let i = particles.length - 1; i >= 0; i--) if (particles[i].burst) particles.splice(i, 1);
      for (let i = 0; i < 14; i++) particles.push(spawn(x, y, previousFrame.time, true));
    },
    frame(scene, hero, thread) {
      if (!context) return;
      previousFrame = scene;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (width !== scene.width || height !== scene.height || ratio !== dpr) {
        width = scene.width;
        height = scene.height;
        ratio = dpr;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      context.clearRect(0, 0, width, height);
      if (scene.reduced) {
        particles.length = 0;
        meteor = undefined;
        nextMeteor = scene.time + chance(...motion.meteorMs);
      }
      const count = scene.small ? 58 : points.length;
      for (let i = 0; i < count; i++) {
        const star = points[i];
        const depth = star.depth;
        const flicker = scene.reduced ? .72 : .65 + .35 * Math.sin(scene.time * star.pace + star.phase);
        context.globalAlpha = (scene.dark ? .64 : .41) * flicker * depth;
        context.fillStyle = star.shade;
        const radius = .45 + depth * .77;
        const x = star.x * width + scene.x * 4 * depth;
        const y = star.y * height + scene.y * 3 * depth;
        context.beginPath();
        context.arc(x, y, radius, 0, twoPi);
        context.fill();
      }
      context.globalAlpha = 1;
      if (scene.reduced) return;

      if (scene.time >= nextMeteor) {
        meteor = { start: scene.time, x: chance(.16, .68) * width, y: chance(.07, .34) * height };
        nextMeteor = scene.time + chance(...motion.meteorMs);
      }
      if (meteor) {
        const progress = (scene.time - meteor.start) / motion.meteorFlightMs;
        if (progress >= 1) meteor = undefined;
        else {
          const x = meteor.x + progress * Math.min(210, width * .55);
          const y = meteor.y + progress * 64;
          const tail = context.createLinearGradient(x - 55, y - 17, x, y);
          tail.addColorStop(0, '#ecc3d400');
          tail.addColorStop(1, '#f2adca');
          context.strokeStyle = tail;
          context.globalAlpha = Math.sin(progress * Math.PI) * .6;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(x - 55, y - 17);
          context.lineTo(x, y);
          context.stroke();
          context.globalAlpha = 1;
        }
      }
      thread.draw(context, scene, hero);
      if (hero.visible && scene.time >= nextFloat && particles.filter(particle => !particle.burst).length < 6) {
        particles.push(spawn(hero.left + hero.center.x, hero.top + hero.center.y, scene.time, false));
        nextFloat = scene.time + motion.ambientIntervalMs;
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const item = particles[i];
        const age = Math.max(0, (scene.time - item.time) / item.duration);
        if (age >= 1) {
          particles.splice(i, 1);
          continue;
        }
        const travel = item.burst ? 1 - (1 - age) ** 3 : age;
        context.save();
        context.translate(item.x + item.vx * travel, item.y + item.vy * travel + (item.burst ? age * age * 22 : 0));
        context.rotate(item.tilt * age);
        context.globalAlpha = Math.min(1, age * 12) * (1 - age) * (item.burst ? .9 : .58);
        context.fillStyle = item.color;
        context.font = `${item.size}px Georgia, serif`;
        context.textAlign = 'center';
        context.fillText(item.glyph, 0, 0);
        context.restore();
      }
    }
  };
}
