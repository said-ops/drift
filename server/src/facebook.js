import { pastedUrl } from "./links.js";

// Pass only individual public videos, Reels and video posts to yt-dlp, with
// every destination rebuilt here. No login, cookies, profiles or tracking.
const digits = /^\d{5,22}$/;
const postId = /^(?:pfbid[\w]+|\d{5,22})$/;
const name = /^[\w.-]+$/;
const reserved = new Set([
  "watch",
  "reel",
  "reels",
  "share",
  "groups",
  "events",
  "plugins",
  "ads",
  "story",
  "stories",
  "profile.php",
  "login",
  "photo",
  "photos",
  "media",
  "live",
]);

export function parseFacebook(value) {
  const url = pastedUrl(value);
  if (!url) return;
  const host = url.hostname;
  const path = url.pathname.replace(/\/+$/, "");
  if (["fb.watch", "www.fb.watch"].includes(host))
    return /^\/[\w-]{5,40}$/.test(path)
      ? { share: "https://fb.watch" + path + "/" }
      : undefined;
  if (
    ![
      "facebook.com",
      "www.facebook.com",
      "m.facebook.com",
      "web.facebook.com",
      "mbasic.facebook.com",
      "touch.facebook.com",
    ].includes(host)
  )
    return;
  // An embed names the real video in its href; validate that, not the shell.
  if (path === "/plugins/video.php")
    return parseFacebook(url.searchParams.get("href"));
  if (/^\/share\/(?:[vrp]\/)?[\w-]{5,40}$/.test(path))
    return { share: "https://www.facebook.com" + path + "/" };

  const video = (id, at) =>
    digits.test(id || "") ? { id, url: at(id) } : undefined;
  let match = path.match(/^\/reels?\/(\d+)$/);
  if (match) {
    const reel = video(match[1], (id) => "https://www.facebook.com/reel/" + id);
    return reel && { ...reel, reel: true };
  }
  if (["/watch", "/watch/live", "/video.php", "/video/video.php", "/video/embed"].includes(path))
    return video(
      url.searchParams.get("v") || url.searchParams.get("video_id"),
      (id) => "https://www.facebook.com/watch/?v=" + id,
    );
  if (["/permalink.php", "/story.php"].includes(path)) {
    const story = url.searchParams.get("story_fbid");
    const owner = url.searchParams.get("id");
    return postId.test(story || "") && digits.test(owner || "")
      ? {
          url:
            "https://www.facebook.com/permalink.php?story_fbid=" +
            story +
            "&id=" +
            owner,
        }
      : undefined;
  }
  match = path.match(
    /^\/groups\/([\w.-]+)\/(?:posts|permalink)\/(?:[\da-f]+\/)?(pfbid[\w]+|\d+)$/,
  );
  if (match && postId.test(match[2]))
    return {
      url:
        "https://www.facebook.com/groups/" +
        match[1] +
        "/posts/" +
        match[2] +
        "/",
    };
  match = path.match(/^\/([\w.-]+)\/videos\/(?:[\w.-]+\/)?(\d+)$/);
  if (match && name.test(match[1]) && !reserved.has(match[1]))
    return video(
      match[2],
      (id) => "https://www.facebook.com/" + match[1] + "/videos/" + id + "/",
    );
  match = path.match(/^\/([\w.-]+)\/posts\/(pfbid[\w]+|\d+)$/);
  if (match && !reserved.has(match[1]) && postId.test(match[2]))
    return {
      url: "https://www.facebook.com/" + match[1] + "/posts/" + match[2],
    };
}

// Follow only redirects that parse as another Facebook share or public video.
// A sign-in wall redirects to /login, which never parses, so it stops here.
export async function resolveFacebook(parsed, signal, request = fetch) {
  for (let n = 0; parsed?.share && n < 4; n++) {
    const response = await request(parsed.share, {
      redirect: "manual",
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    });
    await response.body?.cancel();
    const next = response.headers.get("location");
    if (!next || response.status < 300 || response.status >= 400) return;
    parsed = parseFacebook(new URL(next, parsed.share).href);
  }
  return parsed?.url ? parsed : undefined;
}

export function facebookStreams(info, parsed) {
  if (
    info.extractor_key !== "Facebook" ||
    info._type === "playlist" ||
    info.entries ||
    (parsed.id && info.id !== parsed.id)
  )
    throw new Error("Unexpected Facebook post");
  const formats = (info.formats ?? []).filter(
    (f) => /^[\w-]+$/.test(f.format_id || "") && !f.has_drm,
  );
  // DASH and HLS carry real dimensions and a separate soundtrack. The
  // progressive sd/hd copies of the same video carry neither, so they would
  // only overwrite a measured option with a guessed one.
  if (formats.some((f) => f.height && f.vcodec && f.vcodec !== "none"))
    return formats.filter((f) => f.height || f.vcodec === "none");
  // Progressive only. One copy per quality, sound included, labelled by the
  // file's own size when Facebook gave one and by sd/hd when it did not.
  const seen = new Set();
  return formats
    .filter((f) => !seen.has(f.format_id) && seen.add(f.format_id))
    .map((f) => ({
      ...f,
      ext: f.ext || "mp4",
      vcodec: f.vcodec || "unknown",
      acodec: f.acodec || "unknown",
      width: f.width || (f.format_id.includes("hd") ? info.width : undefined),
      height:
        f.height ||
        (f.format_id.includes("hd") ? info.height || 720 : 360),
    }));
}
