import { pastedUrl } from "./links.js";

// One public YouTube video, rebuilt from its id. A supplied host, playlist,
// timestamp or tracking parameter is never forwarded anywhere.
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
