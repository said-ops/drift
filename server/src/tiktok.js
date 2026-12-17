// Pass only individual post URLs or TikTok's own share codes to yt-dlp.
export function parseTikTok(value) {
  if (typeof value !== "string") return;
  let text = value.trim();
  const links = text.match(/https?:\/\/[^\s<>()]+/gi);
  if (links?.length === 1) text = links[0].replace(/[.,!]+$/, "");
  else if (links?.length) return;
  else text = "https://" + text.replace(/^\/\//, "");
  let url;
  try {
    url = new URL(text);
  } catch {
    return;
  }
  if (
    url.username ||
    url.password ||
    url.port ||
    !["https:", "http:"].includes(url.protocol)
  )
    return;
  const host = url.hostname;
  const path = url.pathname.replace(/\/$/, "");
  if (
    ["vm.tiktok.com", "vt.tiktok.com"].includes(host) &&
    /^\/[\w]{5,40}$/.test(path)
  )
    return { url: "https://" + host + path + "/" };
  if (!["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host)) return;
  if (/^\/t\/\w{5,40}$/.test(path))
    return { url: "https://www.tiktok.com" + path + "/" };
  const match = path.match(
    /^\/(?:@([\w.]+)\/video|share\/video|v|embed(?:\/v2)?|player\/v1)\/(\d{10,22})(?:\.html)?$/,
  );
  if (!match) return;
  const [, handle, id] = match;
  return {
    id,
    url:
      "https://www.tiktok.com/" +
      (handle ? "@" + handle : "share") +
      "/video/" +
      id,
  };
}

export function tikTokStreams(info, parsed) {
  if (
    info.extractor_key !== "TikTok" ||
    !/^\d{10,22}$/.test(info.id) ||
    (parsed.id && info.id !== parsed.id) ||
    info._type === "playlist" ||
    info.entries
  )
    throw new Error("Unexpected TikTok post");
  // Music-only formats may point at the full backing song rather than the post.
  const formats = (info.formats ?? []).filter(
    (f) =>
      f.ext === "mp4" &&
      f.vcodec !== "none" &&
      f.acodec !== "none" &&
      !f.has_drm &&
      f.vcodec !== "bytevc2",
  );
  return formats.map((f) => ({
    ...f,
    width: f.width || info.width,
    height: f.height || info.height,
  }));
}
