---
name: drift-frontend
description: Use when building or changing Drift's React components, styles, browser editors, transcript tool or animations.
---

Read client/src/App.jsx and the affected feature before editing. Use JSX and plain JavaScript. Keep reusable controls in components, pure logic in client/src or server/src with node:test coverage, and shared tokens in styles/global.css.

Drift is six browser editors (video trimmer, compressor, resizer, GIF, audio trimmer, MP4 to MP3) plus a YouTube transcript tool. Files never leave the device; the server only reads caption tracks. Do not add or promote downloading streaming video. Honest claims only: no target file size, no 1080 by 1920, no M4R, no AI, no speech recognition.

Keep the current design: pale blue-white light theme with navy ink and indigo accent, orange accents in dark, Fraunces and Manrope, decorative waves behind controls and hidden from assistive technology. The homepage hero is the tool cards.

Model idle, busy, ready and error states. Clear stale results when the file or link changes and ignore responses from superseded requests. Show estimated sizes only when available.

Short opacity and transform transitions. Respect reduced motion and retain visible focus. Run npm test and npm run build after changes, and verify UI by rendering it.
