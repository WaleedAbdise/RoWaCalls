export const portalMarkup = '<div class="splash-portal" aria-hidden="true"><i></i></div>';

export function portalTransition(root, skip, [x, y]) {
  root.style.setProperty('--splash-portal-x', x + 'px');
  root.style.setProperty('--splash-portal-y', y + 'px');
  root.toggleAttribute('data-skip', skip);
  root.setAttribute('data-leaving', '');
}
