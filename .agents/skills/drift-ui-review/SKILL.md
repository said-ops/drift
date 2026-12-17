---
name: drift-ui-review
description: Use for visual QA, keyboard accessibility and responsive testing of Drift before merging UI changes.
---

Run npm run dev. Inspect the rendered page at 360, 768 and 1440 CSS pixels. Compare against the latest supplied design. Check overflow at 200% zoom, long URLs, long titles and portrait Shorts thumbnails.

Navigate with Tab, Shift+Tab, arrow keys, Enter and Space. Verify visible focus, accessible names, sufficient text contrast and status announcements. Check reduced motion and each implemented color theme.

For implemented download controls, test invalid links, slow responses, replacing a pending link, missing file sizes, one available resolution, retries and duplicate clicks. Use controlled fixtures or authorized media. Confirm errors preserve the link and progress never indicates success prematurely.

Report issues with reproduction steps, viewport and expected behavior. Distinguish tested states from unimplemented or unverified states.
