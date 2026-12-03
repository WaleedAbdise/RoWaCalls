import { motion } from './timing.js';

const light = {
  dawn: '#f5b477',
  day: '#f2cfce',
  night: '#747fbe'
};

function clockPhase(hour) {
  if ((hour >= 5 && hour < 8) || (hour >= 17 && hour < 20)) return 'dawn';
  return hour >= 8 && hour < 17 ? 'day' : 'night';
}

export function createClocks(reduced) {
  const clocks = [...document.querySelectorAll('.seal-clock')].map(node => {
    const timeZone = node.dataset.zone;
    const digits = node.querySelector('time');
    const icon = node.querySelector('.clock-icon');
    return {
      node, digits, icon,
      localTime: new Intl.DateTimeFormat(undefined, { timeZone, hour: 'numeric', minute: '2-digit' }),
      hour: new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric', hourCycle: 'h23' }),
      wash: document.querySelector('.motion-wash-' + node.dataset.side)
    };
  });
  let timer;
  function update() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    for (const clock of clocks) {
      const text = clock.localTime.format(now);
      const phase = clockPhase(Number(clock.hour.format(now)));
      clock.wash.style.setProperty('--sky-tint', light[phase]);
      if (clock.digits.textContent !== text) {
        const flipped = clock.digits.textContent && !reduced.matches;
        clock.digits.textContent = text;
        clock.digits.dateTime = now.toISOString();
        if (flipped) clock.digits.animate([
          { transform: 'perspective(100px) rotateX(-55deg)', opacity: .35 },
          { transform: 'perspective(100px) rotateX(0)', opacity: 1 }
        ], { duration: motion.clockFlipMs, easing: motion.easing });
      }
      if (clock.node.dataset.phase !== phase) {
        if (clock.node.dataset.phase && !reduced.matches) clock.icon.animate([
          { opacity: 0, transform: 'rotate(-24deg) scale(.75)' },
          { opacity: 1, transform: 'rotate(0) scale(1)' }
        ], { duration: motion.clockFlipMs, easing: motion.easing });
        clock.node.dataset.phase = phase;
        clock.icon.textContent = phase === 'night' ? '☾' : '☼';
      }
    }
    timer = setTimeout(update, 60000 - Date.now() % 60000 + 40);
  }
  document.addEventListener('visibilitychange', update);
  update();
}
