import { motion } from './timing.js';

const format = new Intl.NumberFormat();

export function createConversationHeart(reduced) {
  const card = document.querySelector('.conversation-heart');
  const liquid = document.getElementById('heart-liquid');
  const minutes = document.getElementById('heart-minutes');
  let target;
  let visible = false;
  let revealed = false;
  let countFrame;
  let accumulated = 0;
  let previous;

  function stop() {
    cancelAnimationFrame(countFrame);
    countFrame = undefined;
  }

  function write(fill, count) {
    liquid.style.setProperty('--fill', fill + '%');
    minutes.textContent = format.format(count) + (count === 1 ? ' minute' : ' minutes');
  }

  function countUp(time) {
    if (document.hidden || !target) return stop();
    const delta = previous === undefined ? 0 : time - previous;
    previous = time;
    accumulated += delta;
    const progress = Math.min(1, accumulated / motion.liquidMs);
    const eased = 1 - (1 - progress) ** 3;
    const count = Math.round(target.minutes * eased);
    minutes.textContent = format.format(count) + (count === 1 ? ' minute' : ' minutes');
    if (progress < 1) countFrame = requestAnimationFrame(countUp);
    else {
      write(target.fill, target.minutes);
      card.removeAttribute('data-filling');
      stop();
    }
  }

  function reveal() {
    if (!target || !visible || revealed || document.hidden) return;
    revealed = true;
    if (reduced.matches) return write(target.fill, target.minutes);
    card.setAttribute('data-filling', '');
    write(target.fill, 0);
    accumulated = 0;
    previous = undefined;
    countFrame = requestAnimationFrame(countUp);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    reveal();
  }, { threshold: .26 }).observe(card);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
      previous = undefined;
    } else if (card.hasAttribute('data-filling') && target) {
      countFrame = requestAnimationFrame(countUp);
    } else reveal();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches && target) {
      stop();
      card.removeAttribute('data-filling');
      write(target.fill, target.minutes);
      if (visible) revealed = true;
    }
  });

  return update => {
    target = update;
    if (!target) {
      stop();
      revealed = false;
      card.removeAttribute('data-filling');
      liquid.style.setProperty('--fill', '0%');
      minutes.textContent = 'Checking call time…';
    } else if (reduced.matches || (revealed && !card.hasAttribute('data-filling'))) {
      write(target.fill, target.minutes);
    } else if (!revealed) {
      write(0, 0);
      reveal();
    }
  };
}
