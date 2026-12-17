import test from "node:test";
import assert from "node:assert/strict";
import {
  parseInstagram,
  resolveInstagram,
  instagramVideo,
} from "./instagram.js";
import { parseTikTok } from "./tiktok.js";
import { parseLink, choices } from "./media.js";
import { downloadName } from "./filename.js";

test("save dialog gets a safe title and the chosen extension", () => {
  assert.equal(
    downloadName("🚀 My: video? / demo.mp4", "id", "mp3"),
    "🚀 My video demo.mp3",
  );
  assert.equal(downloadName("CON", "id", "webm"), "_CON.webm");
  assert.equal(downloadName("../", "abc", "mp4"), "abc.mp4");
  assert.ok(
    Buffer.byteLength(downloadName("🎵".repeat(120), "id", "wav")) <= 184,
  );
});
test("share captions, embeds, redirects and tracking parameters", () => {
  assert.equal(
    parseLink(
      "Try https://youtube.com/redirect?q=https%3A%2F%2Fyoutu.be%2FkigP5YBeRBc%3Ft%3D1 !",
    ).url,
    "https://www.youtube.com/watch?v=kigP5YBeRBc",
  );
  assert.equal(
    parseTikTok("Look! m.tiktok.com/video/123456789012345?lang=en.").id,
    "123456789012345",
  );
  assert.equal(
    parseInstagram(
      "Watch (https://instagram.com/creator/reels/Chunk8-jurw/?igsh=x).",
    ).url,
    "https://www.instagram.com/reel/Chunk8-jurw/",
  );
  assert.equal(
    parseInstagram(
      encodeURIComponent("https://instagr.am/p/aye83DjauH/embed/?img_index=2"),
    ).index,
    2,
  );
});
test("reject non-posts, ambiguous and untrusted links", () => {
  for (const url of [
    "ftp://instagram.com/p/abcdef",
    "https://instagram.com.example.com/p/abcdef",
    "instagram.com/p/abcdef?img_index=0",
    "instagram.com/stories/abcde/123456",
    "instagram.com/reels/audio/123456",
    "instagram.com/p/abcdef youtube.com/watch?v=kigP5YBeRBc",
  ])
    assert.equal(parseInstagram(url), undefined);
});
test("Instagram shares stay on Instagram", async () => {
  const resolve = (location) =>
    resolveInstagram(
      parseInstagram("instagram.com/share/reel/abcdef"),
      new AbortController().signal,
      async () => new Response(null, { status: 302, headers: { location } }),
    );
  assert.equal((await resolve("/reel/abcdef/")).id, "abcdef");
  assert.equal(await resolve("https://example.org/p/abcdef"), undefined);
});
test("select requested carousel video and allow silent video", () => {
  const info = {
    extractor_key: "Instagram",
    id: "abcdef",
    entries: [
      {
        playlist_index: 2,
        formats: [{ ext: "mp4", vcodec: "avc1", acodec: "none", height: 720 }],
      },
    ],
  };
  assert.equal(instagramVideo(info, { id: "abcdef", index: 1 }), null);
  assert.equal(
    choices(instagramVideo(info, { id: "abcdef", index: 2 }).formats, true)[0]
      .height,
    720,
  );
});

import { youtubeError } from "./youtube-error.js";
test("YouTube share tracking does not change the selected video", () => {
  const full = "https://www.youtube.com/watch?v=hFLgyZfNDA8";
  const share = "https://youtu.be/hFLgyZfNDA8?si=pEWPfhv7nYZ3_4YG";
  assert.equal(parseLink(share).url, full);
  assert.deepEqual(parseLink(share + "&t=60&list=RD"), parseLink(full));
});
test("YouTube reports the final access error without exposing stderr", () => {
  assert.match(
    youtubeError(
      "WARNING: HTTP 403\nERROR: Sign in to confirm you’re not a bot",
    ),
    /human verification/,
  );
  assert.match(youtubeError("Private video. Sign in"), /private/);
  assert.match(youtubeError("HTTP Error 429"), /limiting/);
  assert.match(youtubeError("HTTP Error 403: Forbidden"), /denied/);
  assert.equal(youtubeError("unknown"), undefined);
});
