export function createCallPreview(stage) {
  const frames = stage.querySelectorAll('.video-frame');
  const clamp = value => Math.min(1, Math.max(0, value));
  let preview;
  let drag;
  let x = 1;
  let y = 1;

  function stopDrag() {
    const pointerId = drag?.pointerId;
    drag = undefined;
    if (pointerId !== undefined && preview?.hasPointerCapture(pointerId)) {
      preview.releasePointerCapture(pointerId);
    }
  }

  function move(dx, dy) {
    const gutter = parseFloat(getComputedStyle(stage).getPropertyValue('--preview-gutter'));
    const rangeX = stage.clientWidth - preview.offsetWidth - 2 * gutter;
    const rangeY = stage.clientHeight - preview.offsetHeight - 2 * gutter;
    if (rangeX > 0) x = clamp(x + dx / rangeX);
    if (rangeY > 0) y = clamp(y + dy / rangeY);
    stage.style.setProperty('--preview-x', x);
    stage.style.setProperty('--preview-y', y);
  }

  for (const frame of frames) {
    frame.addEventListener('pointerdown', event => {
      if (frame !== preview || drag || !event.isPrimary || event.button !== 0 ||
          event.target.closest('.video-sticker')) return;
      frame.setPointerCapture(event.pointerId);
      drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      event.preventDefault();
    }, { capture: true });
    frame.addEventListener('keydown', event => {
      if (frame !== preview || event.target !== frame) return;
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      move(direction[0] * 20, direction[1] * 20);
    });
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId) return;
    if (event.pointerType === 'mouse' && !event.buttons) {
      stopDrag();
      return;
    }
    move(event.clientX - drag.x, event.clientY - drag.y);
    drag.x = event.clientX;
    drag.y = event.clientY;
  }, { capture: true, passive: true });

  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, event => {
      if (event.pointerId === drag?.pointerId) stopDrag();
    }, { capture: true });
  }
  window.addEventListener('blur', stopDrag);

  return {
    show(frame) {
      if (preview === frame) return;
      stopDrag();
      if (preview) {
        for (const attribute of ['data-preview', 'tabindex', 'role', 'aria-label']) preview.removeAttribute(attribute);
      }
      preview = frame;
      if (preview) {
        preview.setAttribute('data-preview', '');
        preview.tabIndex = 0;
        preview.setAttribute('role', 'group');
        preview.setAttribute('aria-label', 'Small video preview. Use the arrow keys to move it.');
      }
    },
    reset() {
      stopDrag();
      x = y = 1;
      stage.style.removeProperty('--preview-x');
      stage.style.removeProperty('--preview-y');
    }
  };
}
