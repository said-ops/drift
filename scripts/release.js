import { createHash } from "node:crypto";
const base = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/";
async function get(name) {
  const r = await fetch(base + name, { signal: AbortSignal.timeout(120000) });
  if (!r.ok)
    throw new Error("GitHub returned HTTP " + r.status + " for " + name);
  return r;
}
export async function windowsRelease(name) {
  const sums = await (await get("SHA2-256SUMS")).text();
  const hash = sums
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .find((parts) => parts[1] === name)?.[0];
  if (!hash) throw new Error("No checksum for " + name);
  const bytes = Buffer.from(await (await get(name)).arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== hash)
    throw new Error("Checksum mismatch for " + name);
  return bytes;
}
