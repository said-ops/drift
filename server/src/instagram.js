import { pastedUrl } from "./links.js";

export function parseInstagram(value) {
  const url = pastedUrl(value);
  if (!url) return;
  if (
    ![
      "instagram.com",
      "www.instagram.com",
      "m.instagram.com",
      "instagr.am",
      "www.instagr.am",
    ].includes(url.hostname)
  )
    return;
  const path = url.pathname.replace(/\/+$/, "");
  if (/^\/share\/(?:(?:reel|p|tv)\/)?[\w-]{5,40}$/.test(path))
    return { share: "https://www.instagram.com" + path + "/" };
  const match = path.match(
    /^\/(?:([\w.]+)\/)?(p|reels?|tv)\/([\w-]{5,40})(?:\/embed(?:\/captioned)?)?$/,
  );
  if (
    !match ||
    ["share", "stories", "explore"].includes(match[1]) ||
    match[3] === "audio"
  )
    return;
  const reel = match[2].startsWith("reel");
  const index = url.searchParams.get("img_index");
  if (index !== null && !/^(?:[1-9]|1\d|20)$/.test(index)) return;
  return {
    id: match[3],
    reel,
    index: Number(index) || 1,
    url:
      "https://www.instagram.com/" +
      (reel ? "reel" : match[2]) +
      "/" +
      match[3] +
      "/",
  };
}

// Follow only redirects that parse as another Instagram share or public post.
export async function resolveInstagram(parsed, signal, request = fetch) {
  for (let n = 0; parsed?.share && n < 4; n++) {
    const response = await request(parsed.share, {
      redirect: "manual",
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    });
    await response.body?.cancel();
    const next = response.headers.get("location");
    if (!next || response.status < 300 || response.status >= 400) return;
    parsed = parseInstagram(new URL(next, parsed.share).href);
  }
  return parsed?.url ? parsed : undefined;
}

export function instagramVideo(info, parsed) {
  if (info.extractor_key !== "Instagram" || info.id !== parsed.id)
    throw new Error("Unexpected Instagram response");
  if (!info.entries) return info;
  const entry = info.entries.find((e) => e?.playlist_index === parsed.index);
  if (!entry) return null;
  return { ...info, ...entry, entries: undefined, formats: entry.formats };
}
