import { execFileSync } from "node:child_process";
import { mkdir, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { root, mediaEnv, resolveDownloader } from "../server/src/tools.js";
import { windowsRelease } from "./release.js";

if (process.platform === "win32") {
  const name = {
    x64: "yt-dlp.exe",
    arm64: "yt-dlp_arm64.exe",
    ia32: "yt-dlp_x86.exe",
  }[process.arch];
  console.log(
    "Downloading and verifying " + name + " from the official yt-dlp release…",
  );
  const bytes = await windowsRelease(name);
  const dir = join(root, ".tools");
  await mkdir(dir, { recursive: true });
  const tmp = join(dir, "yt-dlp-" + process.pid + ".tmp");
  await writeFile(tmp, bytes, { flag: "wx" });
  await rename(tmp, join(dir, "yt-dlp.exe"));
}
for (const tool of ["yt-dlp", "ffmpeg", "ffprobe"]) {
  const downloader = tool === "yt-dlp";
  try {
    const output = execFileSync(
      downloader ? resolveDownloader() : tool,
      [downloader ? "--version" : "-version"],
      { env: mediaEnv(), windowsHide: true, timeout: 30000, encoding: "utf8" },
    );
    console.log(tool + " OK", output.split("\n")[0].trim());
  } catch {
    console.error(
      "Cannot launch " +
        tool +
        ". " +
        (downloader
          ? "See README for yt-dlp installation."
          : "Run npm ci --include=optional on Windows x64 or install FFmpeg with ffprobe on PATH."),
    );
    process.exitCode = 1;
  }
}
