import { splashConfig, unit } from './config.js';

const start = [42, 106];
const end = [558, 106];
const bendA = [196, -14];
const bendB = [392, 1];

export function twoSkiesMarkup() {
  return `<div class="splash-map" aria-hidden="true">
    <svg viewBox="0 0 600 150" preserveAspectRatio="none">
      <defs>
        <linearGradient id="splash-line-color">
          <stop stop-color="#edb3c68a"/><stop offset=".52" stop-color="#ffe3d2"/><stop offset="1" stop-color="#dca9d5a2"/>
        </linearGradient>
      </defs>
      <path class="splash-thread" pathLength="1" d="M 42 106 C 196 -14 392 1 558 106" stroke="url(#splash-line-color)"/>
      <g class="splash-plane" aria-hidden="true">
        <path d="M-10-4 11 0-10 5-5 0Z" fill="#fff1e9"/>
      </g>
    </svg>
    <span class="splash-pin splash-pin-left"><i></i>UAE</span>
    <span class="splash-pin splash-pin-right"><i></i>PAKISTAN</span>
  </div>`;
}

export function frameThread(plane, clock) {
  const progress = unit((clock - splashConfig.threadDrawMs * .6) / splashConfig.planeMs);
  const reverse = 1 - progress;
  const coordinate = i => reverse ** 3 * start[i] + 3 * reverse ** 2 * progress * bendA[i] +
    3 * reverse * progress ** 2 * bendB[i] + progress ** 3 * end[i];
  const derivative = i => 3 * reverse ** 2 * (bendA[i] - start[i]) +
    6 * reverse * progress * (bendB[i] - bendA[i]) + 3 * progress ** 2 * (end[i] - bendB[i]);
  const [x, y] = [coordinate(0), coordinate(1)];
  const angle = Math.atan2(derivative(1), derivative(0)) * 180 / Math.PI;
  plane.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
  plane.style.opacity = 4 * progress * (1 - progress);
  return { x: x / 600, y: y / 150, visible: progress > 0 && progress < 1 };
}
