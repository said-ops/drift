import { execFileSync } from "node:child_process";
import { mkdir, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { root, resolveYtDlp } from "../server/src/tools.js";
import { windowsRelease } from "./release.js";

// yt-dlp only, for listing caption tracks. Editing encodes in the
// browser, so there is no FFmpeg to install for the server.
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
try {
  const output = execFileSync(resolveYtDlp(), ["--version"], {
    windowsHide: true,
    timeout: 30000,
    encoding: "utf8",
  });
  console.log("yt-dlp OK", output.split("\n")[0].trim());
} catch {
  console.error("Cannot launch yt-dlp. See README for yt-dlp installation.");
  process.exitCode = 1;
}
