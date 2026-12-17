import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { mediaEnv, resolveDownloader, root } from "./tools.js";

test("Windows finds local yt-dlp, then unactivated virtualenv, then PATH", () => {
  assert.equal(
    resolveDownloader("win32", () => true),
    join(root, ".tools", "yt-dlp.exe"),
  );
  const venv = join(root, ".venv", "Scripts", "yt-dlp.exe");
  assert.equal(
    resolveDownloader("win32", (path) => path === venv),
    venv,
  );
  assert.equal(
    resolveDownloader("win32", () => false),
    "yt-dlp.exe",
  );
});
test("Windows preserves Path casing and adds both npm tools", () => {
  const env = mediaEnv({ Path: "existing" }, "win32");
  assert.deepEqual(env.Path.split(";"), [
    "existing",
    ...["ffmpeg", "ffprobe"].map((name) =>
      join(root, "node_modules", "@" + name + "-installer", "win32-x64"),
    ),
  ]);
});
test("Unix keeps virtual environment discovery", () => {
  assert.equal(
    resolveDownloader("linux", (p) => p.includes(".venv")),
    join(root, ".venv", "bin", "yt-dlp"),
  );
});
