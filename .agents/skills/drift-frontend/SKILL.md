---
name: drift-frontend
description: Use when building or changing Drift's React components, styles, browser editors or animations.
---

Read client/src/App.jsx and the affected feature before editing. Use JSX and plain JavaScript. Keep reusable controls in components, pure logic in client/src or server/src with node:test coverage, and shared tokens in styles/global.css.

Drift is eighteen browser tools: eight video, eight images, two audio. Files never leave the device, with no exception; the server is static only, plus a health check. Do not add or promote downloading streaming video. Honest claims only: no target video file size, no 1080 by 1920, no M4R, no AI.

Keep the current design: pale blue-white light theme with navy ink and indigo accent, orange accents in dark, Fraunces and Manrope, decorative waves behind controls and hidden from assistive technology. The homepage hero is the tool cards.

Model idle, busy, ready and error states. Clear stale results when the file changes and ignore work from superseded exports. Show estimated sizes only when available.

Short opacity and transform transitions. Respect reduced motion and retain visible focus. Run npm test and npm run build after changes, and verify UI by rendering it.
