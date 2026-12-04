import { motion } from './timing.js';

function split(element, byLetter, delay) {
  const original = [...element.childNodes].map(node => node.cloneNode(true));
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.textContent.trim()) nodes.push(walker.currentNode);
  let index = 0;
  for (const node of nodes) {
    if (node.parentElement.closest('[aria-hidden="true"]')) continue;
    const pieces = byLetter ? Array.from(node.textContent) : node.textContent.split(/(\s+)/);
    const fragment = document.createDocumentFragment();
    for (const text of pieces) {
      if (!text.trim()) {
        fragment.append(document.createTextNode(text));
        continue;
      }
      const mask = document.createElement('span');
      const part = document.createElement('span');
      mask.className = byLetter ? 'cinema-letter' : 'cinema-word';
      mask.setAttribute('aria-hidden', 'true');
      part.textContent = text;
      part.style.setProperty('--cue', (delay + index++ * (byLetter ? motion.wordStaggerMs / 4 : motion.wordStaggerMs)) + 'ms');
      if (node.parentElement.tagName === 'EM') {
        part.dataset.shimmer = text;
        part.style.setProperty('--cue', motion.introMs * .55 + 'ms');
      }
      mask.append(part);
      fragment.append(mask);
    }
    node.replaceWith(fragment);
  }
  const spoken = document.createElement('span');
  spoken.className = 'motion-screen-reader';
  spoken.textContent = original.map(node => node.nodeName === 'BR' ? ' ' : node.textContent).join('');
  element.append(spoken);
  return () => element.replaceChildren(...original);
}

export function createIntro(root, reduced) {
  const veil = document.querySelector('.cinema-veil');
  const login = document.getElementById('login');
  const form = document.getElementById('login-form');
  const title = document.getElementById('login-title');
  const room = document.getElementById('room');
  const submit = document.getElementById('sign-in');
  let restore = [];
  let errorAnimation;

  function finish() {
    if (!root.hasAttribute('data-cinema')) return;
    root.removeAttribute('data-cinema');
    for (const undo of restore) undo();
    restore = [];
  }

  if (root.dataset.cinema === 'waiting' && !reduced.matches) {
    try { sessionStorage.setItem('rowa-cinema-played', '1'); } catch { /* Fall back to one play for this document. */ }
    restore = [
      split(login.querySelector('.route'), true, motion.introMs * .31),
      split(title, false, motion.introMs * .46)
    ];
    root.dataset.cinema = 'playing';
  } else finish();

  login.addEventListener('focusin', finish);
  login.addEventListener('pointerdown', finish, { passive: true });
  document.getElementById('theme-toggle').addEventListener('pointerdown', finish);
  reduced.addEventListener('change', event => { if (event.matches) finish(); });
  veil.addEventListener('animationend', event => {
    if (event.animationName === 'cinema-dissolve') finish();
  });

  return {
    finish,
    async accepted() {
      finish();
      if (reduced.matches || document.hidden) return;
      const button = submit.getBoundingClientRect();
      const bounds = title.getBoundingClientRect();
      const copy = title.cloneNode(true);
      copy.removeAttribute('id');
      copy.className = 'cinema-title-ghost';
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      Object.assign(copy.style, { left: bounds.left + 'px', top: bounds.top + 'px', width: bounds.width + 'px' });
      document.body.append(copy);
      title.style.visibility = 'hidden';
      const wave = document.createElement('span');
      wave.className = 'cinema-sign-in-wave';
      wave.setAttribute('aria-hidden', 'true');
      wave.style.left = button.left + button.width / 2 + 'px';
      wave.style.top = button.top + button.height / 2 + 'px';
      document.body.append(wave);
      wave.addEventListener('animationend', () => wave.remove(), { once: true });
      copy.addEventListener('animationend', () => copy.remove(), { once: true });
      const fade = form.animate([{ opacity: 1 }, { opacity: 0, translate: '0 -6px' }],
        { duration: motion.authExitMs, easing: motion.easing, fill: 'forwards' });
      await Promise.race([fade.finished.catch(() => {}), new Promise(resolve => setTimeout(resolve, motion.authExitMs))]);
      fade.cancel();
      title.style.removeProperty('visibility');
    },
    loginArrival() {
      if (reduced.matches) return;
      login.querySelectorAll('.intro, .login-card').forEach((element, index) => element.animate([
        { opacity: 0, translate: '0 9px' }, { opacity: 1, translate: '0 0' }
      ], { duration: motion.revealMs, delay: index * motion.wordStaggerMs, easing: motion.easing, fill: 'backwards' }));
    },
    roomArrival() {
      finish();
      if (reduced.matches) return;
      room.querySelectorAll('.room-heading, .contact-card, .ringer-row, .conversation-heart, .gallery')
        .forEach((element, index) => element.animate([
          { opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }
        ], { duration: motion.revealMs, delay: index * motion.wordStaggerMs, easing: motion.easing, fill: 'backwards' }));
    },
    wrongPassword() {
      if (reduced.matches || document.hidden) return;
      errorAnimation?.cancel();
      form.classList.add('cinema-password-error');
      errorAnimation = form.animate([
        { translate: '0' }, { translate: '-4px', offset: .22 },
        { translate: '4px', offset: .46 }, { translate: '-2px', offset: .7 }, { translate: '0' }
      ], { duration: motion.errorMs, easing: motion.easing });
      errorAnimation.finished.then(() => form.classList.remove('cinema-password-error')).catch(() => {});
    }
  };
}
