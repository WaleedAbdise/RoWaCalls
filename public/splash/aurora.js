import { hourInZone } from './config.js';

function atmosphere(hour) {
  if (hour < 6 || hour >= 19) return '#626daa';
  if (hour < 9 || hour >= 16) return '#eca278';
  return '#cf8cb8';
}

export function auroraMarkup() {
  return '<span class="splash-aurora splash-aurora-rose"></span><span class="splash-aurora splash-aurora-plum"></span>';
}

export function tintAurora(root) {
  const now = new Date();
  root.style.setProperty('--splash-dubai', atmosphere(hourInZone(now, 'Asia/Dubai')));
  root.style.setProperty('--splash-karachi', atmosphere(hourInZone(now, 'Asia/Karachi')));
}
