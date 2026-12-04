import { choose, fullTurn, splashConfig, unit } from './config.js';
import { createConfetti } from './confetti-burst.js';

export function createStarsCanvas(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const confetti = createConfetti();
  const starCount = splashConfig.stars.desktop + splashConfig.fireflies.desktop;
  const stars = Array.from({ length: starCount }, () => ({
    x: Math.random(), y: Math.random(), size: choose(.4, 1.25), depth: choose(.25, 1),
    phase: choose(0, fullTurn), appears: choose(0, splashConfig.sparkMs * .9)
  }));
  const trail = [];
  const hearts = [];
  let meteorAt = choose(...splashConfig.meteorMs);
  let meteor;
  let healAt = 0;
  let width;
  let height;
  let scale;
  let lastTrail = -Infinity;

  function trace(x, y, time, mobile) {
    if (time - lastTrail < splashConfig.trailIntervalMs) return;
    lastTrail = time;
    trail.push({ x: x + choose(-4, 4), y: y + choose(-4, 4), time, size: choose(.8, 2.2) });
    const cap = splashConfig.trailLimit[mobile ? 'mobile' : 'desktop'];
    if (trail.length > cap) trail.shift();
  }

  function dot(x, y, radius, opacity, color) {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.arc(x, y, radius, 0, fullTurn);
    ctx.fill();
  }

  return {
    trace,
    burst(x, y, time, count, wide) {
      confetti.burst(x, y, time, count, wide);
    },
    frame(scene) {
      if (!ctx) return;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (width !== scene.width || height !== scene.height || scale !== ratio) {
        width = scene.width;
        height = scene.height;
        scale = ratio;
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
      ctx.clearRect(0, 0, width, height);
      const time = scene.time;
      const color = scene.dark ? '#f8d9ef' : '#a56589';
      const size = scene.mobile ? 'mobile' : 'desktop';
      const count = splashConfig.stars[size];
      const fireflyCount = splashConfig.fireflies[size];

      for (let i = 0; i < count + fireflyCount; i++) {
        const star = stars[i];
        const glow = unit((time - star.appears - splashConfig.sparkMs * .12) / (splashConfig.sparkMs * .47));
        if (!glow) continue;
        const firefly = i >= count;
        const twinkle = .68 + Math.sin(time / splashConfig.auroraMs * fullTurn * 6 + star.phase) * .32;
        const x = star.x * width + scene.x * 5 * star.depth + (firefly ? Math.sin(time * .001 + star.phase) * 13 : 0);
        const y = star.y * height + scene.y * 4 * star.depth + (firefly ? Math.cos(time * .001 + star.phase) * 9 : 0);
        dot(x, y, star.size * (firefly ? 1.35 : 1), glow * twinkle * star.depth * .75, color);
      }
      if (time >= meteorAt) {
        meteor = { time, x: choose(.2, .69) * width, y: choose(.09, .3) * height };
        meteorAt += choose(...splashConfig.meteorMs);
      }
      if (meteor) {
        const progress = unit((time - meteor.time) / splashConfig.meteorLifeMs);
        if (progress === 1) meteor = undefined;
        else {
          const x = meteor.x + progress * Math.min(166, width * .36);
          const y = meteor.y + progress * 49;
          const tail = ctx.createLinearGradient(x - 49, y - 12, x, y);
          tail.addColorStop(0, '#ffd2e800');
          tail.addColorStop(1, scene.dark ? '#ffe6ed' : '#a95781');
          ctx.globalAlpha = Math.sin(progress * Math.PI) * .64;
          ctx.strokeStyle = tail;
          ctx.beginPath();
          ctx.moveTo(x - 49, y - 12);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
      if (time >= healAt && time > splashConfig.sparkMs + splashConfig.skiesMs && hearts.length < splashConfig.ambientHearts) {
        hearts.push({ x: choose(.1, .9) * width, y: choose(.53, .92) * height, time, life: choose(...splashConfig.driftLifeMs) });
        healAt = time + splashConfig.driftIntervalMs;
      }
      for (let i = hearts.length - 1; i >= 0; i--) {
        const heart = hearts[i];
        const age = unit((time - heart.time) / heart.life);
        if (age === 1) hearts.splice(i, 1);
        else {
          ctx.globalAlpha = Math.sin(age * Math.PI) * .38;
          ctx.fillStyle = color;
          ctx.font = '11px Georgia, serif';
          ctx.fillText('♥', heart.x + Math.sin(age * Math.PI) * 10, heart.y - age * 34);
        }
      }
      for (let i = trail.length - 1; i >= 0; i--) {
        const mark = trail[i];
        const age = unit((time - mark.time) / splashConfig.trailLifeMs);
        if (age === 1) trail.splice(i, 1);
        else dot(mark.x, mark.y - age * 6, mark.size * (1 - age * .5), (1 - age) * .72, color);
      }
      ctx.globalAlpha = 1;
      confetti.draw(ctx, time);
    }
  };
}
