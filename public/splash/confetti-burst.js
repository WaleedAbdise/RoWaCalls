import { choose, fullTurn, splashConfig, unit } from './config.js';

const colors = ['#ffd7e3', '#f3adca', '#db9ccb', '#f6d0a6', '#fff1e2'];

export function createConfetti() {
  const particles = [];
  function burst(x, y, time, count, wide = false) {
    for (let i = 0; i < count; i++) {
      const angle = wide ? choose(-Math.PI * .95, -Math.PI * .05) : choose(0, fullTurn);
      const speed = wide ? choose(48, 171) : choose(24, 82);
      particles.push({
        x, y, time,
        timeToLive: choose(...splashConfig.burstLifeMs),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        shape: ['♥', '✦', '·', 'petal'][i % 4], size: choose(3, wide ? 15 : 10),
        color: colors[i % colors.length], angle: choose(-1.3, 1.3), drift: choose(-18, 18)
      });
    }
    const maximum = splashConfig.confetti.desktop + splashConfig.reactions.heart * 2;
    if (particles.length > maximum) particles.splice(0, particles.length - maximum);
  }
  function draw(context, time) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      const progress = unit((time - particle.time) / particle.timeToLive);
      if (progress === 1) {
        particles.splice(i, 1);
        continue;
      }
      const seconds = (time - particle.time) / 1000;
      const x = particle.x + particle.vx * seconds + Math.sin(progress * fullTurn) * particle.drift;
      const y = particle.y + particle.vy * seconds + 41 * seconds ** 2;
      context.save();
      context.translate(x, y);
      context.rotate(particle.angle + progress * particle.drift / 5);
      context.globalAlpha = Math.min(1, progress * 12) * (1 - progress) ** 1.3;
      context.fillStyle = particle.color;
      if (particle.shape === 'petal') {
        context.beginPath();
        context.ellipse(0, 0, particle.size * .38, particle.size * .18, 0, 0, fullTurn);
        context.fill();
      } else {
        context.font = `${particle.size}px Georgia, serif`;
        context.textAlign = 'center';
        context.fillText(particle.shape, 0, 0);
      }
      context.restore();
    }
  }
  return { burst, draw };
}
