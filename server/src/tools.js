import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));

// yt-dlp lists the caption tracks, and that is all the server runs. The
// editors encode in the browser, so no FFmpeg is needed here.
export function resolveYtDlp(platform = process.platform, exists = existsSync) {
  const windows = platform === "win32";
  const name = windows ? "yt-dlp.exe" : "yt-dlp";
  const paths = [
    join(root, ".tools", name),
    join(root, ".venv", windows ? "Scripts" : "bin", name),
  ];
  return paths.find(exists) ?? name;
}
