import { youtubeError } from "./youtube-error.js";
import { pastedUrl } from "./links.js";
import {
  parseInstagram,
  resolveInstagram,
  instagramVideo,
} from "./instagram.js";
import { downloadName } from "./filename.js";
import { captionTracks, defaultTrack, fetchCaptions } from "./transcript.js";
import { parseTikTok, tikTokStreams } from "./tiktok.js";
import { parseFacebook, resolveFacebook, facebookStreams } from "./facebook.js";
import { videoFormats, audioFormats } from "../../client/src/formats.js";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { resolveDownloader, mediaEnv } from "./tools.js";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

export const media = Router();
const base = [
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
];
const services = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
};
const sessions = new Map(),
  files = new Map();
let busy = 0;

const hosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "gaming.youtube.com",
]);
const idPattern = /^[A-Za-z0-9_-]{11}$/;

export function parseLink(value) {
  let u = pastedUrl(value);
  if (!u) return;
  try {
    if (
      hosts.has(u.hostname) &&
      ["/attribution_link", "/redirect"].includes(u.pathname)
    ) {
      const target = u.searchParams.get("u") || u.searchParams.get("q");
      if (!target) return;
      u = new URL(target, u);
    }
    if (
      !["http:", "https:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.port
    )
      return;
    const path = decodeURIComponent(u.pathname).replace(/\/$/, "");
    let id,
      short = false;
    if (["youtu.be", "www.youtu.be"].includes(u.hostname)) id = path.slice(1);
    else if (
      ["youtube-nocookie.com", "www.youtube-nocookie.com"].includes(u.hostname)
    )
      id = path.match(/^\/embed\/([^/]+)$/)?.[1];
    else if (hosts.has(u.hostname)) {
      if (path === "/watch" || path === "/watch_popup") {
        const ids = new Set(u.searchParams.getAll("v"));
        if (ids.size !== 1) return;
        id = u.searchParams.get("v");
      } else {
        short = path.startsWith("/shorts/");
        id = path.match(/^\/(?:shorts|embed|live|v|e|watch)\/([^/]+)$/)?.[1];
      }
    }
    // Never forward a supplied host, playlist, timestamp or tracking parameter.
    if (id && idPattern.test(id))
      return { url: "https://www.youtube.com/watch?v=" + id, short };
  } catch {
    return;
  }
}

export function choices(formats, allowSilent = false) {
  const usable = formats.filter(
    (f) => !f.has_drm && /^[\w-]+$/.test(f.format_id),
  );
  const audio = usable
    .filter(
      (f) => f.ext === "m4a" && f.vcodec === "none" && f.acodec !== "none",
    )
    .at(-1);
  const options = new Map();
  for (const f of usable) {
    if (f.ext !== "mp4" || !f.vcodec || f.vcodec === "none" || !f.height)
      continue;
    const extra = !f.acodec || f.acodec === "none";
    if (extra && !audio && !allowSilent) continue;
    const height = Math.min(f.width || f.height, f.height);
    const size = f.filesize || f.filesize_approx;
    const sound = extra && audio ? audio.filesize || audio.filesize_approx : 0;
    options.set(height, {
      height,
      selector: f.format_id + (extra && audio ? "+" + audio.format_id : ""),
      bytes: size && sound != null ? size + sound : null,
    });
  }
  return [...options.values()].sort((a, b) => b.height - a.height);
}

function run(command, args, signal, onLine) {
  return new Promise((resolve, reject) => {
    const p = spawn(command, args, {
      env: mediaEnv(),
      windowsHide: true,
      signal,
      timeout: 600000,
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
      const service =
        res.locals.service ||
        services[sessions.get(req.body?.key)?.platform] ||
        "YouTube";
      const error =
        (service === "YouTube" && youtubeError(e.message || "")) ||
        (e.code === "ENOENT" && e.syscall?.startsWith("spawn")
          ? e.path === "ffmpeg"
            ? "Cannot start FFmpeg. Run npm run setup."
            : "Cannot start yt-dlp. Run npm run setup in the Drift folder and restart the server."
          : /ffmpeg.*(not found|not installed|unavailable)|merging.*ffmpeg/i.test(
                e.message,
              )
            ? "FFmpeg is missing. Run npm run setup in the Drift folder."
            : /Tunnel connection failed|Unable to connect to proxy/i.test(
                  e.message,
                )
              ? "This server’s network blocked " +
                service +
                ". Try a network with access."
              : /sign in|logged|login|no video found|bot|403|blocked|private|no suitable extractor/i.test(
                    e.message,
                  )
                ? "Cannot access this " +
                  service +
                  " post. Try the full link to a public video."
                : "Could not process this video. Check availability and try again.");
      if (!res.headersSent) res.status(502).json({ error });
      else res.end(JSON.stringify({ error }) + "\n");
    } finally {
      busy--;
    }
  };
}

export function audioSource(formats) {
  const available = formats.filter(
    (f) =>
      f.acodec &&
      f.acodec !== "none" &&
      !f.has_drm &&
      /^[\w-]+$/.test(f.format_id),
  );
  return (
    available.filter((f) => f.vcodec === "none").at(-1) ?? available.at(-1)
  )?.format_id;
}
export const bitrates = [128, 192, 320];

media.post(
  "/video",
  task(async ({ link, platform = "youtube" }, res, signal) => {
    const ig = parseInstagram(link);
    const tt = parseTikTok(link);
    const fb = parseFacebook(link);
    if (platform === "auto")
      platform = ig ? "instagram" : tt ? "tiktok" : fb ? "facebook" : "youtube";
    const instagram = platform === "instagram",
      tiktok = platform === "tiktok",
      facebook = platform === "facebook";
    const parsed = instagram
      ? await resolveInstagram(ig, signal)
      : facebook
        ? await resolveFacebook(fb, signal)
        : tiktok
          ? tt
          : platform === "youtube"
            ? parseLink(link)
            : null;
    res.locals.service = services[platform];
    if (!parsed)
      return res.status(400).json({
        error: instagram
          ? "Paste the full link to a public Instagram Reel or video post."
          : tiktok
            ? "Paste a TikTok video link or a TikTok share link."
            : facebook
              ? "Paste the link to a public Facebook video, Reel or video post."
              : "Paste one video link. For a playlist, open the specific video first.",
      });
    let raw;
    await run(
      resolveDownloader(),
      [
        ...base,
        ...(tiktok ? ["--use-extractors", "vm.tiktok,tiktok"] : []),
        ...(facebook ? ["--use-extractors", "facebook,facebook:reel"] : []),
        ...(instagram
          ? [
              "--use-extractors",
              "instagram",
              "--playlist-items",
              String(parsed.index),
            ]
          : []),
        "--dump-single-json",
        parsed.url,
      ],
      signal,
      (line) => (raw = line),
    );
    const result = JSON.parse(raw);
    const info = instagram ? instagramVideo(result, parsed) : result;
    if (!info)
      return res.status(422).json({
        error: "Choose a video slide in the Instagram post and copy its link.",
      });
    if (platform === "youtube" && info.id !== parsed.url.split("=")[1])
      throw new Error("Unexpected video");
    const formats = tiktok
      ? tikTokStreams(info, parsed)
      : facebook
        ? facebookStreams(info, parsed)
        : info.formats || [];
    if (instagram)
      for (const f of formats) {
        if (f.ext === "mp4" && f.vcodec !== "none") {
          f.vcodec ??= "unknown";
          f.acodec ??= "unknown";
          f.height ??= info.height;
          f.width ??= info.width;
        }
      }
    const title =
      info.title?.trim() || info.description?.split("\n")[0] || info.id;
    const options = choices(formats, instagram || facebook);
    const audio = audioSource(formats);
    if (info.is_live || (!options.length && !audio))
      return res.status(422).json({
        error: "No supported audio or video streams were found.",
      });
    const key = randomUUID();
    sessions.set(key, {
      title,
      id: info.id,
      platform,
      duration: info.duration,
      audio,
      options,
      metadata: JSON.stringify({
        id: info.id,
        title,
        webpage_url: parsed.url,
        extractor: info.extractor,
        extractor_key: info.extractor_key,
        formats,
        duration: info.duration,
        http_headers: info.http_headers,
      }),
    });
    setTimeout(() => sessions.delete(key), 900000).unref();
    res.json({
      key,
      service: services[platform],
      reel: !!parsed.reel,
      audioRates: audio ? bitrates : [],
      title,
      channel: info.uploader || info.creator || info.uploader_id,
      seconds: info.duration,
      short: !!parsed.short,
      portrait: info.width ? info.height > info.width : !!parsed.reel,
      image:
        tiktok || instagram || facebook
          ? info.thumbnail?.startsWith("https://")
            ? info.thumbnail
            : null
          : "https://i.ytimg.com/vi/" + info.id + "/hqdefault.jpg",
      options: options.map(({ height, bytes }) => ({ height, bytes })),
    });
  }),
);

// Reserve the last few percent for muxing. Stage weights are estimates.
export function trackProgress(
  selector,
  send,
  audioOnly = false,
  format = audioOnly ? "mp3" : "mp4",
) {
  const [, audio] = selector.split("+");
  let last = -1;
  return (line) => {
    const match = line.match(/^(\S+)\s+([\d.]+)%/);
    if (!match) return;
    const sound = audio === match[1];
    const value = Math.min(100, Number(match[2]));
    const rawPercent = audioOnly
      ? Math.floor(value * 0.85)
      : Math.floor(sound ? 88 + value * 0.1 : value * (audio ? 0.88 : 0.98));
    const percent =
      format === "webm" ? Math.floor(rawPercent * 0.6) : rawPercent;
    if (!Number.isFinite(percent) || percent <= last) return;
    last = percent;
    send({
      stage: audioOnly
        ? percent >= 85
          ? "Encoding " + format.toUpperCase()
          : "Preparing audio"
        : percent >= 98
          ? "Finalizing " + format.toUpperCase()
          : sound
            ? "Adding audio"
            : "Preparing video",
      percent,
    });
  };
}

export function selectStream(item, format, height, bitrate) {
  if (!item) return;
  if (videoFormats.includes(format))
    return item.options.find((o) => o.height === height);
  if (!audioFormats.includes(format) || !item.audio) return;
  if (format === "mp3" && !bitrates.includes(bitrate)) return;
  return { selector: item.audio };
}

async function convertVideo(source, path, format, signal, send, duration) {
  const webm = format === "webm";
  const codecs = webm
    ? [
        "-c:v",
        "libvpx-vp9",
        "-deadline",
        "realtime",
        "-cpu-used",
        "5",
        "-row-mt",
        "1",
        "-threads",
        "4",
        "-crf",
        "31",
        "-b:v",
        "0",
        "-c:a",
        "libopus",
        "-b:a",
        "128k",
      ]
    : ["-c", "copy"];
  const stage = webm ? "Encoding WebM" : "Packaging MKV";
  send({ stage, percent: webm ? 59 : 99 });
  await run(
    "ffmpeg",
    [
      "-nostdin",
      "-loglevel",
      "error",
      "-progress",
      "pipe:1",
      "-i",
      source,
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      ...codecs,
      path,
    ],
    signal,
    (line) => {
      const match = line.match(/^out_time_us=(\d+)$/);
      if (webm && duration > 0 && match)
        send({
          stage,
          percent: Math.min(
            99,
            59 + Math.floor((40 * Number(match[1])) / 1e6 / duration),
          ),
        });
    },
  );
  await rm(source);
}

media.post(
  "/prepare",
  task(async ({ key, height, format = "mp4", bitrate }, res, signal) => {
    const item = sessions.get(key);
    const audioOnly = audioFormats.includes(format);
    const choice = selectStream(item, format, height, bitrate);
    if (!choice)
      return res.status(400).json({
        error: "Fetch the video again to refresh the available qualities.",
      });
    const dir = await mkdtemp(join(tmpdir(), "drift-"));
    const path = join(dir, (audioOnly ? "audio." : "video.") + format);
    const source = join(dir, "video.mp4");
    const clean = () =>
      rm(dir, { recursive: true, force: true }).catch(() => {});
    try {
      res.type("application/x-ndjson");
      const send = (data) => res.write(JSON.stringify(data) + "\n");
      send({ stage: "Preparing " + format.toUpperCase() });
      const metadata = join(dir, "source.json");
      await writeFile(metadata, item.metadata, { mode: 0o600 });
      const report = trackProgress(choice.selector, send, audioOnly, format);
      await run(
        resolveDownloader(),
        [
          ...base,
          "--newline",
          "--progress-template",
          "download:%(info.format_id)s %(progress._percent_str)s",
          "--no-simulate",
          ...(audioOnly
            ? [
                "--extract-audio",
                "--audio-format",
                format,
                ...(format === "mp3" ? ["--audio-quality", bitrate + "K"] : []),
              ]
            : ["--merge-output-format", "mp4"]),
          "-f",
          choice.selector,
          "-o",
          audioOnly ? join(dir, "audio.%(ext)s") : source,
          "--concurrent-fragments",
          "4",
          "--load-info-json",
          metadata,
        ],
        signal,
        report,
      );
      await rm(metadata);
      if (!audioOnly && format !== "mp4")
        await convertVideo(source, path, format, signal, send, item.duration);
      await stat(path);
      signal.throwIfAborted();
      const id = randomUUID();
      files.set(id, { path, name: downloadName(item.title, item.id, format) });
      setTimeout(() => {
        files.delete(id);
        clean();
      }, 600000).unref();
      send({ file: "/api/file/" + id });
      res.end();
    } catch (e) {
      await clean();
      throw e;
    }
  }),
);
media.get("/file/:id", (req, res) => {
  const file = files.get(req.params.id);
  if (!file) return res.sendStatus(404);
  res.download(file.path, file.name);
});

// Caption addresses stay on the server. The browser holds a short-lived
// key and the track names, so switching language is one small fetch
// instead of asking YouTube about the video all over again.
const transcripts = new Map();
const publicTrack = ({ id, code, name, kind }) => ({ id, code, name, kind });

media.post(
  "/transcript",
  task(async ({ link }, res, signal) => {
    res.locals.service = "YouTube";
    const parsed = parseLink(link);
    if (!parsed)
      return res.status(400).json({
        error:
          "Paste one public YouTube video or Short link. For a playlist, open the specific video first.",
      });
    let raw;
    await run(
      resolveDownloader(),
      [...base, "--skip-download", "--dump-single-json", parsed.url],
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

media.post(
  "/transcript/track",
  task(async ({ key, track }, res, signal) => {
    res.locals.service = "YouTube";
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
