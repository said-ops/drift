export const videoFormats = ["mp4", "webm", "mkv"];
export const audioFormats = ["mp3", "m4a", "opus", "wav"];
export const formats = [...videoFormats, ...audioFormats];
export function formatFromPath(path) {
  return formats.find((f) => path === "/youtube-to-" + f + "/") ?? "mp4";
}
