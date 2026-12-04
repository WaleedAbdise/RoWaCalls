(() => {
  const preferenceKey = 'rowa-theme';
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(dark, button) {
    root.dataset.theme = dark ? 'dark' : 'light';
    themeColor.content = dark ? '#19131c' : '#fff8f5';
    button?.setAttribute('aria-pressed', String(dark));
  }

  let dark = false;
  try {
    dark = localStorage.getItem(preferenceKey) === 'dark';
  } catch {
    // The toggle still works for this page when storage is denied.
  }
  applyTheme(dark);
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    const stage = document.getElementById('stage');
    const camera = document.getElementById('test-video');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let transition;
    let cleanup;
    let revision = 0;

    applyTheme(dark, button);
    button.addEventListener('click', () => {
      dark = !dark;
      const request = ++revision;
      const previous = transition;
      previous?.skipTransition();
      transition = undefined;
      clearTimeout(cleanup);
      delete root.dataset.themeChange;

      function update() {
        if (request !== revision) return;
        applyTheme(dark, button);
        try {
          localStorage.setItem(preferenceKey, root.dataset.theme);
        } catch {
          // Keep the active theme without persisting it.
        }
      }

      if (reducedMotion.matches) {
        update();
        return;
      }

      if (!previous && stage.hidden && camera.hidden && document.startViewTransition) {
        root.dataset.themeChange = 'fade';
        transition = document.startViewTransition(update);
        void transition.finished.finally(() => {
          if (request !== revision) return;
          transition = undefined;
          delete root.dataset.themeChange;
        });
        return;
      }

      root.dataset.themeChange = 'palette';
      update();
      cleanup = setTimeout(() => { delete root.dataset.themeChange; }, 520);
    });
  });
})();
