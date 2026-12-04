import { speechBubble } from './speech-bubble.js';

export function sealMarkup(side) {
  const left = side === 'left';
  const highlights = left ? ['#e9e1f7', '#a293bf', '#77648d'] : ['#fce0e9', '#c799b2', '#926682'];
  return `<div class="splash-seal splash-seal-${side}">
    ${speechBubble(left ? 'hi!' : 'hello!')}
    <button class="splash-puppet" type="button" aria-label="Wave at the ${left ? 'UAE' : 'Pakistan'} seal" tabindex="-1">
      <svg viewBox="0 0 220 173" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient id="seal-coat-${side}" x2=".65" y2="1">
            <stop stop-color="${highlights[0]}"/><stop offset=".62" stop-color="${highlights[1]}"/><stop offset="1" stop-color="${highlights[2]}"/>
          </linearGradient>
          <radialGradient id="seal-belly-${side}" cx=".64" cy=".28" r=".79">
            <stop stop-color="#fff5f3"/><stop offset="1" stop-color="${highlights[1]}"/>
          </radialGradient>
          <radialGradient id="seal-blush-${side}">
            <stop stop-color="#e689a5" stop-opacity=".85"/><stop offset="1" stop-color="#e689a5" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <g ${left ? '' : 'transform="translate(220) scale(-1 1)"'}>
          <ellipse cx="108" cy="150" rx="82" ry="9" fill="#54314c" opacity=".18"/>
          <path d="M56 118C31 117 21 113 11 100c-8 7 1 19 13 24-10 0-16 2-19 10 15 6 40 3 57-6Z"
            fill="url(#seal-coat-${side})" stroke="${highlights[2]}" stroke-opacity=".22"/>
          <path d="M40 132C27 115 37 87 68 76c18-7 36-3 48-16 8-9 21-22 40-20 23 1 43 23 43 48 0 37-33 61-86 64-31 1-61-6-73-20Z"
            fill="url(#seal-coat-${side})" stroke="${highlights[2]}" stroke-opacity=".28"/>
          <path d="M55 135C70 112 96 115 117 102c29-18 68-18 72 4-12 31-46 44-79 45-23 0-43-6-55-16Z"
            fill="url(#seal-belly-${side})" opacity=".72"/>
          <path d="M112 68c9-15 27-22 44-20" fill="none" stroke="#fff5fb" stroke-width="3" stroke-linecap="round" opacity=".56"/>
          <path d="M68 93c-9 4-16 10-19 18" fill="none" stroke="#fff5fb" stroke-width="3" stroke-linecap="round" opacity=".32"/>
          <g class="splash-flipper">
            <path d="M106 112c-13-1-33 10-37 21-3 10 11 16 21 10 9-5 19-10 25-18 6-7 0-12-9-13Z"
              fill="url(#seal-coat-${side})" stroke="${highlights[2]}" stroke-opacity=".36"/>
            <path d="M78 135c5 2 8-1 11-4" fill="none" stroke="#fff5fb" stroke-width="1.5" opacity=".55"/>
          </g>
          <ellipse cx="137" cy="104" rx="16" ry="12" fill="url(#seal-blush-${side})" class="splash-blush"/>
          <ellipse cx="182" cy="100" rx="15" ry="9" fill="url(#seal-blush-${side})" class="splash-blush"/>
          <g class="splash-seal-eyes">
            <ellipse cx="145" cy="83" rx="9.6" ry="11.5" fill="#372642"/>
            <ellipse cx="178" cy="78" rx="8.7" ry="10.7" fill="#372642"/>
            <circle cx="148" cy="79" r="3.2" fill="#fff7fa"/><circle cx="181" cy="75" r="2.9" fill="#fff7fa"/>
            <circle cx="141" cy="87" r="1.2" fill="#d4bdd9"/><circle cx="174" cy="82" r="1.2" fill="#d4bdd9"/>
          </g>
          <g transform="translate(12 0)">
            <path d="M163 96c-9-10 2-12 9-11 7 0 10 4 2 11-4 4-7 4-11 0Z" fill="#654257"/>
            <path d="M170 97c0 7-5 10-10 8m10-8c1 7 7 9 11 4" fill="none" stroke="#77536a" stroke-width="1.8" stroke-linecap="round"/>
          </g>
          <path d="m153 99-16-3m16 8-18 2m48-10 15-6m-13 10 17-1" fill="none" stroke="#77536a"
            stroke-opacity=".72" stroke-width="1.25" stroke-linecap="round"/>
          <path d="M154 60c2-3 5-3 8-2m16-1c2 0 5 1 6 3" fill="none" stroke="${highlights[2]}" stroke-linecap="round" opacity=".63"/>
        </g>
      </svg>
    </button>
  </div>`;
}
