# Drift

A Vite and React app for downloading authorized public Instagram Reels, Instagram video posts, TikTok videos, public Facebook videos and Reels, YouTube videos and Shorts as MP4, WebM or MKV video and MP3, M4A, Opus or WAV audio. Use only for media you own or have permission to download. Respect platform terms.

## Run locally

### Windows x64

Use Node 24 x64. Stop any running Drift server, then run these commands in the repository folder.

```powershell
npm ci --include=optional
npm run setup
npm run dev
```

Setup downloads the official standalone yt-dlp executable, checks its SHA-256 against the release manifest and saves it under .tools. Run setup again to update yt-dlp. npm supplies FFmpeg and ffprobe on Windows x64. Other Windows architectures require FFmpeg and ffprobe on PATH. Setup prints a version for each working tool. No Python activation is needed.

### macOS and Linux

Use Node 24, npm, Python 3.11+ with venv, and FFmpeg with ffprobe on PATH. From the repository root on macOS or Linux run

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -U 'yt-dlp[default]'
npm run dev
```

### Running Drift

Open the Vite URL. Express listens on 127.0.0.1 port 3000. For a production build run `npm run build` then `npm start` and visit http://127.0.0.1:3000. Run `npm test` for server tests.

Live requests need outbound access to the selected platform. Restricted videos and live broadcasts are unsupported. Update yt-dlp if extraction stops working.

## Structure

- client/src contains the React UI, Tailwind styles and streaming progress client.
- server/src contains the Express routes, yt-dlp process and format selection.
- .agents/skills contains the Drift frontend and UI review skills.

Quality selections expire after 15 minutes. Preparation reuses the fetched formats and shows estimated combined progress inside the action button. Click Download within 10 minutes of completion to save the file. An interrupted server can leave drift-* directories in the system temp folder. This is a local app. Before public hosting add access controls, resource quotas, rate limiting and scheduled cleanup.

## YouTube links and live verification

Paste a watch, Shorts, youtu.be, embed, or archived live video URL. Mobile, Music, privacy-enhanced embeds and Markdown links are supported. Drift downloads the full selected video from the beginning, ignoring timestamps, playlist context and sharing parameters. For a playlist-only URL, open a video first.

After installing the dependencies above, run `npm run check-video -- "YOUR_VIDEO_URL"` on a network with access to the selected platform. Keep the quotes around links containing ampersands. This uses the app's API to download the entire lowest-resolution option and checks the MP4 container, audio and resolution with ffprobe. It removes the temporary files after the check.

## Download formats

Open Our Tools to jump to a format page, or use the format selector next to Video and Audio. MKV repackages MP4 tracks without re-encoding. WebM encodes VP9 and Opus and can take longer than the 10-minute processing timeout for large files. M4A and Opus use the available source audio or convert it as needed. WAV is uncompressed and needs more disk space.

Select Audio and MP3 on the homepage or visit `/youtube-to-mp3/`. Choose 128, 192 or 320 kbps and prepare the audio. Drift prefers an audio-only stream and uses FFmpeg to encode the MP3. Bitrates are output settings. File sizes are estimates based on duration. Save the file before switching formats. Visit `/youtube-to-mp4/` to start in video mode.

## Blog and indexing

Edit the guides in `content/pages.js`. The Vite plugin serves the pages in development and writes static HTML for every route under `client/dist` during builds. Set the environment variable `SITE_URL` to the final public origin (including https) before running `npm run build` to include canonical links, sitemap.xml and robots.txt. Leave it unset for local builds. Public hosting still requires the server safeguards listed above.

## TikTok

Open **Our Tools → TikTok Downloader** or visit `/tiktok-downloader/`. Paste a public video URL or a short link from TikTok's Share menu. If a share link expires, use the full post URL. Profiles, photo posts, live streams and private content are unsupported.

The page sends `platform: "tiktok"` to the shared lookup endpoint. YouTube remains the default. Each platform validates its own links. TikTok uses the clip's mixed audio for audio exports, excluding standalone backing tracks. The shared preparation service handles conversion, progress and temporary files.

## Instagram and automatic detection

The homepage detects a single YouTube, Instagram, TikTok or Facebook link in pasted text. Each dedicated tool accepts its own platform. Open **Our Tools → Instagram Downloader** at `/instagram-downloader/` for public Reels and video posts. For a carousel, copy the video slide link including `img_index`. If a share redirect fails, use the full post URL. Stories, photos and login-required content are unsupported. Silent videos have no audio export.

## Facebook

Open **Our Tools → Facebook Downloader** at `/facebook-downloader/`. Watch links, Reels, a page's individual video, public video posts and `fb.watch` or `/share/` links are validated and rebuilt before yt-dlp sees them; share redirects are followed only while they still parse as a public Facebook video. Profiles, photos, Stories, live streams and the ads library are unsupported. Facebook puts many public-looking videos behind a sign-in wall: if a link asks for a login in a private window, Drift cannot fetch it, and it never asks for a Facebook login or cookies. Measured DASH streams are preferred over the unmeasured sd/hd copies of the same video.

## YouTube transcript

Open **Our Tools → YouTube Transcript** at `/youtube-transcript/`. Paste a public YouTube video or Short link and Drift reads the caption tracks yt-dlp lists for it: subtitles written by a person first, then YouTube's auto captions in the video's own language, then machine translations of those auto captions, labelled as such and never the default. Drift does not recognise speech, so a video with no captions has no transcript, and live, upcoming, private and sign-in videos are refused. Caption addresses stay on the server behind a 15 minute key and are checked against YouTube's timedtext endpoint before any fetch, redirects included. json3 is preferred, with VTT as a fallback whose rolling repeated lines are dropped. The page copies the text or saves TXT, SRT or VTT in the browser. Only use content you own or have permission to use.

The browser receives the media title with unsafe filename characters removed and the selected extension. The media ID is the fallback. Browser settings control the save location.
