---
name: drift-ui-review
description: Use for visual QA, keyboard accessibility and responsive testing of Drift before merging UI changes.
---

Run npm run dev. Inspect the rendered page at 320, 360, 768 and 1280 CSS pixels, light and dark. Check overflow at 200% zoom, long filenames, long titles and long language names in selects.

Navigate with Tab, Shift+Tab, arrow keys, Enter and Space. Verify visible focus, accessible names, sufficient text contrast and status announcements. Check reduced motion and each implemented color theme.

For editors, load a real file and test handles, interval dragging, looping preview, invalid selections, exports and duplicate clicks. For the transcript tool, test invalid links, no captions, language switching and downloads with a mocked API. Confirm errors are plain and progress never indicates success prematurely.

Report issues with reproduction steps, viewport and expected behavior. Distinguish tested states from unimplemented or unverified states.
