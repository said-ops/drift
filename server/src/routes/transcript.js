import { Router } from "express";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { parseLink } from "../youtube.js";
import { youtubeError } from "../youtube-error.js";
import { resolveYtDlp } from "../tools.js";
import { captionTracks, defaultTrack, fetchCaptions } from "../transcript.js";

// The whole server-side job: ask yt-dlp which caption tracks a public
// video has, then read one caption file. No media is fetched, converted
// or stored. Editors run in the browser and never send a file here.
export const transcript = Router();
let busy = 0;

function run(args, signal, onLine) {
  return new Promise((resolve, reject) => {
    const p = spawn(resolveYtDlp(), args, {
      windowsHide: true,
      signal,
      timeout: 120000,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let error = "";
    p.stderr.on("data", (chunk) => (error = (error + chunk).slice(-2000)));
    createInterface({ input: p.stdout }).on("line", onLine);
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(error)),
    );
  });
}

function task(handler) {
  return async (req, res) => {
    if (busy >= 3)
      return res
        .status(429)
        .json({ error: "Drift is busy. Try again shortly." });
    busy++;
    const abort = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) abort.abort();
    });
    try {
      await handler(req.body || {}, res, abort.signal);
    } catch (e) {
      const message = e.message || "";
      const error =
        youtubeError(message) ||
        (e.code === "ENOENT" && e.syscall?.startsWith("spawn")
          ? "Cannot start yt-dlp. Run npm run setup in the Drift folder and restart the server."
          : /Tunnel connection failed|Unable to connect to proxy/i.test(message)
            ? "This server’s network blocked YouTube. Try a network with access."
            : /sign in|logged|login|bot|403|blocked|private/i.test(message)
              ? "Cannot access this YouTube video. Try the full link to a public video."
              : "Could not read this video’s captions. Check availability and try again.");
      if (!res.headersSent) res.status(502).json({ error });
    } finally {
      busy--;
    }
  };
}

// Caption addresses stay on the server. The browser holds a short-lived
// key and the track names, so switching language is one small fetch
// instead of asking YouTube about the video all over again.
const transcripts = new Map();
const publicTrack = ({ id, code, name, kind }) => ({ id, code, name, kind });

transcript.post(
  "/transcript",
  task(async ({ link }, res, signal) => {
    const parsed = parseLink(link);
    if (!parsed)
      return res.status(400).json({
        error:
          "Paste one public YouTube video or Short link. For a playlist, open the specific video first.",
      });
    let raw;
    await run(
      [
        "--ignore-config",
        "--no-playlist",
        "--js-runtimes",
        "node",
        "--extractor-retries",
        "1",
        "--retries",
        "2",
        "--socket-timeout",
        "15",
        "--skip-download",
        "--dump-single-json",
        parsed.url,
      ],
      signal,
      (line) => (raw = line),
    );
    const info = JSON.parse(raw);
    if (info.id !== parsed.url.split("=")[1])
      throw new Error("Unexpected video");
    if (info.is_live || ["is_live", "is_upcoming"].includes(info.live_status))
      return res.status(422).json({
        error:
          "This video is live or has not started yet. Captions usually appear after the stream ends.",
      });
    const tracks = captionTracks(info);
    if (!tracks.length)
      return res.status(422).json({
        error:
          "YouTube has no captions for this video, so there is no transcript to read. Drift reads captions, it does not recognise speech itself.",
      });
    const chosen = defaultTrack(tracks, info);
    const segments = await fetchCaptions(chosen, signal);
    const key = randomUUID();
    transcripts.set(key, tracks);
    setTimeout(() => transcripts.delete(key), 900000).unref();
    res.json({
      key,
      id: info.id,
      title: info.title?.trim() || info.id,
      channel: info.uploader || info.creator || info.uploader_id,
      seconds: info.duration,
      short: !!parsed.short,
      portrait: info.width ? info.height > info.width : !!parsed.short,
      image: "https://i.ytimg.com/vi/" + info.id + "/hqdefault.jpg",
      tracks: tracks.map(publicTrack),
      track: chosen.id,
      segments,
    });
  }),
);

transcript.post(
  "/transcript/track",
  task(async ({ key, track }, res, signal) => {
    const chosen = transcripts.get(key)?.find((t) => t.id === track);
    if (!chosen)
      return res.status(400).json({
        error: "Fetch the video again to refresh its caption tracks.",
      });
    res.json({
      track: chosen.id,
      segments: await fetchCaptions(chosen, signal),
    });
  }),
);
