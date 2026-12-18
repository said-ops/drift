import test from "node:test";
import assert from "node:assert/strict";
import { parseLink } from "./youtube.js";
import { youtubeError } from "./youtube-error.js";

test("normalizes shared links, watch links and Shorts to a single video", () => {
  const id = "BaW_jenozKc";
  const url = "https://www.youtube.com/watch?v=" + id;
  for (const link of [
    "youtu.be/" + id + "?t=15",
    url + "&list=abc",
    "https://m.youtube.com/shorts/" + id,
  ]) {
    assert.equal(parseLink(link).url, url);
  }
  assert.equal(parseLink("youtube.com/shorts/" + id).short, true);
});
test("rejects unrelated hosts, incomplete links and playlists", () => {
  for (const bad of [
    "youtube.com.example.org/watch?v=BaW_jenozKc",
    "https://example.com",
    "youtu.be/x",
    "youtube.com/playlist?list=abc",
  ])
    assert.equal(parseLink(bad), undefined);
});
const videoId = "BaW_jenozKc";
const canonical = "https://www.youtube.com/watch?v=" + videoId;
for (const link of [
  canonical + "&list=PL123&index=3&t=72s&si=abc",
  "https://youtube.com/watch?list=RD123&t=1m5s&v=" + videoId + "#t=8",
  " https://music.youtube.com/watch?list=123&amp;v=" + videoId + " ",
  "m.youtube.com/watch/?v=" + videoId + "&start=30&end=50",
  "//youtu.be/" + videoId + "?si=asdf&t=90",
  "https://www.youtube-nocookie.com/embed/" + videoId + "?start=9",
  "youtube.com/attribution_link?u=" +
    encodeURIComponent("/watch?v=" + videoId + "&list=PL1"),
  "[video](" + canonical + ")",
  "<" + canonical + ">",
  ...["shorts", "live", "embed", "v", "e", "watch"].map(
    (kind) => "youtube.com/" + kind + "/" + videoId + "/?list=example&t=20",
  ),
])
  test("selects just the full video from " + link, () =>
    assert.deepEqual(parseLink(link), {
      url: canonical,
      short: link.includes("/shorts/"),
    }),
  );
test("rejects ambiguous links and malformed input", () => {
  for (const bad of [
    null,
    {},
    [canonical],
    canonical + "&v=abcdef12345",
    "https://youtube.com@other.example/watch?v=" + videoId,
    "youtube.com/shorts/%",
    "youtube.com/attribution_link?u=https://example.org/watch?v=" + videoId,
    "youtube.com/watch?list=" + videoId,
  ])
    assert.equal(parseLink(bad), undefined);
});

test("a link to another platform is not a transcript link", () => {
  for (const bad of [
    "https://www.tiktok.com/@a/video/123456789012345",
    "https://www.instagram.com/reel/Chunk8-jurw/",
    "https://www.facebook.com/watch/?v=123",
    "tiktok.com/@a/video/123456789012345",
  ])
    assert.equal(parseLink(bad), undefined, bad);
});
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
