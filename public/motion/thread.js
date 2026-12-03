import { motion, twoPi } from './timing.js';

function pointAt(points, fraction) {
  const back = 1 - fraction;
  const weights = [back ** 3, 3 * back ** 2 * fraction, 3 * back * fraction ** 2, fraction ** 3];
  return [
    points.reduce((sum, point, i) => sum + point[0] * weights[i], 0),
    points.reduce((sum, point, i) => sum + point[1] * weights[i], 0)
  ];
}

export function createThread(svg) {
  const paths = svg.querySelectorAll('path');
  let curves = [];
  let lastDraw = -Infinity;
  return {
    frame(scene, hero) {
      if (!hero.visible || scene.time - lastDraw < 33) return;
      lastDraw = scene.time;
      const { width, height, center, cards } = hero;
      if (!width || !height) return;
      const box = `0 0 ${width} ${height}`;
      if (svg.getAttribute('viewBox') !== box) svg.setAttribute('viewBox', box);
      curves = cards.map(({ x, y, dx, dy }, index) => {
        const from = [x + dx, y + dy];
        const to = [center.x, center.y];
        const bend = (14 + 7 * Math.sin(scene.time / motion.threadMs * twoPi + index * Math.PI)) * (1 - .65 * scene.near);
        const span = to[0] - from[0];
        const points = [from, [from[0] + span * .43, from[1] - bend],
          [to[0] - span * .34, to[1] + bend * .72], to];
        const coords = points.map(point => point.map(value => value.toFixed(1)).join(' '));
        paths[index].setAttribute('d', `M ${coords[0]} C ${coords.slice(1).join(' ')}`);
        return points;
      });
    },
    draw(context, scene, hero) {
      if (!hero.visible || scene.reduced) return;
      curves.forEach((points, i) => {
        for (let j = 0; j < (scene.small ? 2 : 3); j++) {
          const progress = (scene.time / motion.threadMs + i * .29 + j * .31) % 1;
          const [x, y] = pointAt(points, progress);
          context.beginPath();
          context.fillStyle = `rgba(221, 132, 162, ${.22 + Math.sin(progress * Math.PI) * .65})`;
          context.arc(hero.left + x, hero.top + y, 1.15 + (j === 0 ? .4 : 0), 0, twoPi);
          context.fill();
        }
      });
    }
  };
}
