---
name: drift-frontend
description: Use when building or changing Drift's React components, styles, download flow or animations.
---

Read client/src/App.jsx and the affected feature before editing. Use JSX and plain JavaScript. Keep reusable controls in components and download state in features/download. Use Tailwind and define shared tokens in styles/global.css.

Follow the Drift mockup. Use a warm ivory canvas, heavy black headings, orange accents, a centered link form and a result panel below it. Keep decorative waves behind controls and hidden from assistive technology. Stack metadata on narrow screens and use a two-column quality grid when four choices cannot fit.

Model idle, fetching, ready, downloading, complete and error states. Clear stale results when the link changes and ignore responses from superseded requests. Render available qualities from API data. Use native radio inputs with a legend. Show estimated sizes only when available. Use a labeled progress element with no value for unknown totals.

Use motion/react for short opacity and transform transitions. Respect reduced motion and retain visible focus. Run npm test and npm run build after changes.
