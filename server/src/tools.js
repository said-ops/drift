import { existsSync } from "node:fs";
import { join, delimiter } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export function resolveDownloader(
  platform = process.platform,
  exists = existsSync,
) {
  const windows = platform === "win32";
  const name = windows ? "yt-dlp.exe" : "yt-dlp";
  const paths = [
    join(root, ".tools", name),
    join(root, ".venv", windows ? "Scripts" : "bin", name),
  ];
  return paths.find(exists) ?? name;
}

// Prefer existing system tools. Only the child process needs these fallback paths.
export function mediaEnv(env = process.env, platform = process.platform) {
  if (platform !== "win32") return env;
  const key =
    Object.keys(env).find((k) => k.toLowerCase() === "path") || "Path";
  const dirs = ["ffmpeg", "ffprobe"].map((tool) =>
    join(root, "node_modules", "@" + tool + "-installer", "win32-x64"),
  );
  return {
    ...env,
    [key]: [env[key], ...dirs]
      .filter(Boolean)
      .join(platform === process.platform ? delimiter : ";"),
  };
}
