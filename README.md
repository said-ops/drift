# Drift

A Vite and React app for downloading authorized public YouTube videos and Shorts as MP4 files with audio. Use only for media you own or have permission to download. Respect platform terms.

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

The bundled original sample works without YouTube or Python. Clear the input to restore it. Live requests need outbound YouTube access. Restricted videos and live broadcasts are unsupported. Update yt-dlp if extraction stops working.

## Structure

- client/src contains the React UI, Tailwind styles and streaming progress client.
- server/src contains the Express routes, yt-dlp process and format selection.
- .agents/skills contains the Drift frontend and UI review skills.

Quality selections expire after 15 minutes. Preparation streams per-track progress, then provides a temporary file URL for 10 minutes. An interrupted server can leave drift-* directories in the system temp folder. This is a local app. Before public hosting add access controls, resource quotas, rate limiting and scheduled cleanup.

## YouTube links and live verification

Paste a watch, Shorts, youtu.be, embed, or archived live video URL. Mobile, Music, privacy-enhanced embeds and Markdown links are supported. Drift downloads the full selected video from the beginning, ignoring timestamps, playlist context and sharing parameters. For a playlist-only URL, open a video first.

After installing the dependencies above, run `npm run check-video -- "YOUR_VIDEO_URL"` on a network with YouTube access. Keep the quotes around links containing ampersands. This uses the app's API to download the entire lowest-resolution option and checks the MP4 container, audio and resolution with ffprobe. It removes the temporary files after the check.
