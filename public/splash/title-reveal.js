import { hourInZone, splashConfig } from './config.js';

export function titleReveal() {
  const root = document.createElement('div');
  root.className = 'splash-title';
  root.setAttribute('aria-hidden', 'true');
  const heading = document.createElement('p');
  heading.className = 'splash-wordmark';
  Array.from('ROWA Calls', (letter, index) => {
    const mask = document.createElement('span');
    const glyph = document.createElement('span');
    glyph.textContent = letter === ' ' ? '\u00a0' : letter;
    glyph.style.setProperty('--glyph-delay', index * splashConfig.titleLetterStaggerMs + 'ms');
    mask.append(glyph);
    heading.append(mask);
  });
  const line = document.createElement('p');
  line.className = 'splash-tagline';
  const quietHeart = document.createElement('span');
  quietHeart.className = 'splash-quiet-heart';
  quietHeart.textContent = '♥';
  root.append(heading, line, quietHeart);

  function showGreeting(identity) {
    const now = new Date();
    const hour = hourInZone(now, identity === 'roha' ? 'Asia/Karachi' : 'Asia/Dubai');
    const greeting = hour < 12 && hour >= 5 ? 'Good morning,' : hour < 17 && hour >= 12 ? 'Good afternoon,' : 'Welcome back,';
    const who = identity === 'roha' ? 'Roha' : 'Waleed';
    const parts = (identity ? greeting : 'My favorite').split(' ').map(text => {
      const part = document.createElement('span');
      part.textContent = text;
      return part;
    });
    const last = document.createElement('em');
    last.textContent = identity ? who : 'hello.';
    last.dataset.shimmer = last.textContent;
    parts.push(last);
    parts.forEach((part, index) => part.style.setProperty('--glyph-delay',
      splashConfig.taglineDelayMs + index * splashConfig.titleLetterStaggerMs + 'ms'));
    line.replaceChildren(...parts);
  }

  showGreeting(null);
  return { root, showGreeting };
}
