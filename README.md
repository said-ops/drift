# Drift

Free video and audio tools that run in the browser. Trim, merge, split, compress, convert and resize video, change its speed, make a GIF, cut audio or turn a video soundtrack into MP3, with no upload, no watermark and no sign-up. A playable file up to 500 MB stays on the visitor's device. The one server job is the YouTube transcript tool, which reads the caption tracks of a public video.

Only use content you own or have permission to use.

## Run locally

### Windows

Use Node 24. Stop any running Drift server, then run these commands in the repository folder.

```powershell
npm ci
npm run setup
npm run dev
```

Setup downloads the official standalone yt-dlp executable, checks its SHA-256 against the release manifest and saves it under .tools. Run setup again to update yt-dlp. That is the only external tool: the editors encode in the browser, so the server needs no FFmpeg. No Python activation is needed.

### macOS and Linux

Use Node 24, npm and Python 3.11+ with venv. From the repository root run

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -U 'yt-dlp[default]'
npm run dev
```

### Running Drift

Open the Vite URL. Express listens on 127.0.0.1 port 3000. For a production build run `npm run build` then `npm start` and visit http://127.0.0.1:3000. Run `npm test` for the test suite.

The transcript tool needs outbound access to YouTube. Private, live and sign-in videos are unsupported. Update yt-dlp if caption listing stops working.

## Structure

- client/src contains the React UI, the eighteen browser tools and the transcript page.
- server/src contains Express, the caption endpoints and static serving. No media is fetched, converted or stored there.
- content contains the generated SEO pages, homepage sections, footer and blog guides.
- .agents/skills contains the Drift frontend and UI review skills.

Editing depends on the visitor's device, which is why files stop at 500 MB and a long export on a phone may run out of memory. Before public hosting add rate limiting for the caption endpoints and access controls as needed.

## Editors

- Image editor: crop, rotate and resize locally and save JPEG, WebP or PNG.
- Photo compressor: up to twenty photos, quality presets or a searched target under 500, 200 or 100 KB, optional long-edge cap, JPEG or WebP. Missed targets are labelled. The batch downloads as one zip.
- Watermark images: up to twenty photos, text or logo, dragged into place or tiled, opacity and tilt, preview and export drawn by the same code, one zip. Discourages reuse, does not prevent it.
- Image to PDF: up to fifty images, one per page, A4, Letter or fit, auto orientation, margins, and per page overrides (paper, orientation, margin, turn, fill) that batch changes never wipe. PDF written by hand in client/src/pdf.js, JPEG pages, text not searchable.
- Color picker: click a pixel for HEX, RGB and HSL with copy buttons, palette from the image, shades and tints, recent colours, screen eyedropper where the browser offers one.
- Filters and adjustments: eight looks that are only slider positions, brightness, contrast, saturation, warmth, tint, vignette and seeded grain, hold to compare, preview and full size export drawn by the same code. No sharpening or healing.
- Blur and pixelate: dragged boxes or the whole photo in blur, pixels or solid black, strength as a share of the photo so preview and export match, boxes baked into the pixels, metadata removed. A light blur can be partly guessed back, and the page says so.
- Photo converter: up to twenty images the browser can decode, to PNG, JPEG or WebP, plus AVIF only where the browser really encodes it. No HEIC in most browsers, animated files keep one frame, metadata removed, one zip for the batch.

- Video trimmer: one continuous clip as MP4 at the original frame size, with the selection looping while the cut is judged.
- Video compressor: Smaller, Balanced and Sharper levels with an estimated size. There is no exact target in megabytes.
- Video resizer: 9:16 at 720 by 1280, 1:1 at 1080 by 1080 or 16:9 at 1280 by 720, Fit with black bars or a centre crop.
- Video to GIF: up to 20 seconds, 240 to 480 pixels wide, silent and looping.
- Audio trimmer: one interval on a waveform, looping on release, optional fade, saved as MP3. No M4R.
- MP4 to MP3: the whole soundtrack at 128, 192 or 320 kbps.
- Merge videos: two to ten clips, 500 MB together, joined directly for compatible media, rendered otherwise. The first clip sets the frame, the rest fit inside it with black bars, silent clips get silence. No transitions.
- Split video: two to ten equal MP4 parts on one visual bar, each piece previewable, cut part by part with the browser's native engine (FFmpeg WASM fallback), downloaded as one zip or saved one by one.
- Video converter: a playable file to MP4, MOV, MKV or WebM (VP8) at the original frame size, written by the browser's native engine when it supports the format and tracks, FFmpeg WASM fallback.
- Video speed changer: 0.25x to 4x with pitch preserved and a live preview. Slow motion adds no new frames. Muted exports use the browser's native engine; pitch-preserved sound stays in FFmpeg WASM at CRF 25 with no faststart copy, as does merge, so long exports do not hold a second copy of themselves in WASM memory.

FFmpeg WASM and mediabunny do the work in the tab. The processing engine downloads on first use, about 10 MB compressed.

## YouTube transcript

Open **Our Tools → YouTube Transcript** at `/youtube-transcript/`. Paste a public YouTube video or Short link and Drift reads the caption tracks yt-dlp lists for it: subtitles written by a person first, then YouTube's auto captions in the video's own language, then machine translations of those auto captions, labelled as such and never the default. Drift does not recognise speech, so a video with no captions has no transcript, and live, upcoming, private and sign-in videos are refused. Caption addresses stay on the server behind a 15 minute key and are checked against YouTube's timedtext endpoint before any fetch, redirects included. json3 is preferred, with VTT as a fallback whose rolling repeated lines are dropped. The page copies the text or saves TXT, SRT or VTT in the browser.

## Blog and indexing

Edit the guides in `content/pages.js`. The Vite plugin serves the pages in development and writes static HTML for every route under `client/dist` during builds. Set the environment variable `SITE_URL` to the final public origin (including https) before running `npm run build` to include canonical links, sitemap.xml and robots.txt. Leave it unset for local and test builds, which stay noindexed.
