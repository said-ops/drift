import { parseTikTok } from "../server/src/tiktok.js";
import { mediaEnv } from "../server/src/tools.js";
import { app } from "../server/src/app.js";
import { once } from "node:events";
import { execFileSync } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const link = process.argv[2];
if (!link)
  throw new Error(
    "Supply a quoted YouTube or TikTok URL as the first argument.",
  );
const dir = await mkdtemp(join(tmpdir(), "drift-check-"));
process.env.TMPDIR = dir;
process.env.TEMP = dir;
process.env.TMP = dir;
const server = app.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  async function post(route, body) {
    const r = await fetch(base + "/api/" + route, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error((await r.json()).error);
    return r;
  }
  const platform = parseTikTok(link) ? "tiktok" : "youtube";
  const { options, key } = await (
    await post("video", { link, platform })
  ).json();
  if (!options.length)
    throw new Error("No video resolutions were available for the MP4 check.");
  const height = options.at(-1).height;
  console.log("Testing lowest resolution:", height);
  const result = await post("prepare", { key, height });
  const last = JSON.parse((await result.text()).trim().split("\n").at(-1));
  if (last.error) throw new Error(last.error);
  const file = await fetch(base + last.file);
  assert.equal(file.status, 200);
  const path = join(dir, "check.mp4");
  await pipeline(file.body, createWriteStream(path));
  const { streams, format } = JSON.parse(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-show_streams", "-show_format", "-of", "json", path],
      { env: mediaEnv() },
    ),
  );
  assert(format.format_name.split(",").includes("mp4"));
  assert(streams.some((s) => s.codec_type === "audio"));
  assert(
    streams.some(
      (s) => s.codec_type === "video" && Math.min(s.width, s.height) === height,
    ),
  );
  console.log("Verified MP4 with audio and selected resolution.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  server.close();
  await rm(dir, { recursive: true, force: true });
}
