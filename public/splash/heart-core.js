export function heartCoreMarkup() {
  return `<button class="splash-heart-core" type="button" aria-label="Make the heart sparkle" tabindex="-1">
    <svg viewBox="0 0 112 104" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="splash-heart-fill" cx=".38" cy=".22" r=".86">
          <stop stop-color="#ffe7ec"/><stop offset=".58" stop-color="#ed9fbb"/><stop offset="1" stop-color="#ae587e"/>
        </radialGradient>
      </defs>
      <path fill="url(#splash-heart-fill)" stroke="#ffe1ec" stroke-width="1.4"
        d="M56 95C47 91 11 64 8 44 4 24 16 13 32 12c11 0 19 5 24 13 5-8 13-13 24-13 16 1 28 12 24 32-3 20-39 47-48 51Z"/>
      <path d="M19 39C20 28 26 23 35 23" fill="none" stroke="#fff8f6" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    </svg>
  </button>`;
}
