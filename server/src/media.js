import { Router } from "express";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

export const media = Router();
const binary = existsSync(".venv/bin/yt-dlp") ? ".venv/bin/yt-dlp" : "yt-dlp";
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
const sessions = new Map(),
  files = new Map();
let busy = 0;

export function parseLink(value) {
  try {
    const u = new URL(/^https?:\/\//i.test(value) ? value : "https://" + value);
    const short = u.pathname.startsWith("/shorts/");
    let id;
    if (u.hostname === "youtu.be") id = u.pathname.slice(1).replace(/\/$/, "");
    else if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
      ].includes(u.hostname)
    ) {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else id = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)\/?$/)?.[1];
    }
    if (id && /^[\w-]{11}$/.test(id))
      return { url: "https://www.youtube.com/watch?v=" + id, short };
  } catch {}
}

export function choices(formats) {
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
    if (extra && !audio) continue;
    const height = Math.min(f.width || f.height, f.height);
    const size = f.filesize || f.filesize_approx;
    const sound = extra ? audio.filesize || audio.filesize_approx : 0;
    options.set(height, {
      height,
      selector: f.format_id + (extra ? "+" + audio.format_id : ""),
      bytes: size && sound != null ? size + sound : null,
    });
  }
  return [...options.values()].sort((a, b) => b.height - a.height);
}

function run(command, args, signal, onLine) {
  return new Promise((resolve, reject) => {
    const p = spawn(command, args, {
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
      const error =
        e.code === "ENOENT"
          ? "The server needs yt-dlp and FFmpeg installed."
          : /sign in|bot|403/i.test(e.message)
            ? "The server could not access YouTube. Try another public video or the sample."
            : "Could not process this video. Check availability and try again.";
      if (!res.headersSent) res.status(502).json({ error });
      else res.end(JSON.stringify({ error }) + "\n");
    } finally {
      busy--;
    }
  };
}

media.post(
  "/video",
  task(async ({ link }, res, signal) => {
    const parsed = parseLink(link);
    if (!parsed)
      return res
        .status(400)
        .json({ error: "Paste a valid YouTube video or Shorts link." });
    let raw;
    await run(
      binary,
      [...base, "--dump-single-json", parsed.url],
      signal,
      (line) => (raw = line),
    );
    const info = JSON.parse(raw);
    const options = choices(info.formats || []);
    if (info.is_live || !options.length)
      return res
        .status(422)
        .json({
          error: "No downloadable MP4 qualities with audio were found.",
        });
    const key = randomUUID();
    sessions.set(key, { url: parsed.url, options });
    setTimeout(() => sessions.delete(key), 900000).unref();
    res.json({
      key,
      title: info.title,
      channel: info.uploader,
      seconds: info.duration,
      short: parsed.short,
      image: "https://i.ytimg.com/vi/" + info.id + "/hqdefault.jpg",
      options: options.map(({ height, bytes }) => ({ height, bytes })),
    });
  }),
);

media.post(
  "/prepare",
  task(async ({ key, height }, res, signal) => {
    const item = sessions.get(key);
    const choice = item?.options.find((o) => o.height === height);
    if (!choice)
      return res
        .status(400)
        .json({
          error: "Fetch the video again to refresh the available qualities.",
        });
    const dir = await mkdtemp(join(tmpdir(), "drift-"));
    const path = join(dir, "video.mp4");
    const clean = () =>
      rm(dir, { recursive: true, force: true }).catch(() => {});
    try {
      res.type("application/x-ndjson");
      const send = (data) => res.write(JSON.stringify(data) + "\n");
      send({ stage: "Preparing MP4" });
      await run(
        binary,
        [
          ...base,
          "--newline",
          "--progress-template",
          "download:%(info.format_id)s %(progress._percent_str)s",
          "--no-simulate",
          "--merge-output-format",
          "mp4",
          "-f",
          choice.selector,
          "-o",
          path,
          item.url,
        ],
        signal,
        (line) => {
          const match = line.match(/^(\S+)\s+([\d.]+)%/);
          if (match)
            send({
              stage:
                match[1] === choice.selector.split("+")[1] ? "Audio" : "Video",
              percent: Number(match[2]),
            });
        },
      );
      await stat(path);
      signal.throwIfAborted();
      const id = randomUUID();
      files.set(id, path);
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
  const path = files.get(req.params.id);
  if (!path) return res.sendStatus(404);
  res.download(path, "Drift.mp4");
});
