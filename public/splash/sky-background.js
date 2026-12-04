import { auroraMarkup, tintAurora } from './aurora.js';

export function skyBackground(root) {
  const sky = document.createElement('div');
  sky.className = 'splash-sky';
  sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML = `
    ${auroraMarkup()}
    <span class="splash-haze splash-haze-left"></span>
    <span class="splash-haze splash-haze-right"></span>
    <span class="splash-cloud splash-cloud-one"></span>
    <span class="splash-cloud splash-cloud-two"></span>
    <span class="splash-spark"></span>
    <span class="splash-cursor"></span>
    <span class="splash-grain"></span>`;
  tintAurora(root);
  return sky;
}
