import test from "node:test";
import assert from "node:assert/strict";
import { parseTikTok, tikTokStreams } from "./tiktok.js";
import { parseLink, choices, audioSource } from "./media.js";

const id = "7170520270497680683";
const url = "https://www.tiktok.com/@sample.user/video/" + id;
test("TikTok post links discard tracking and support mobile and share URLs", () => {
  assert.deepEqual(parseTikTok(url + "?is_from_webapp=1"), { url, id });
  assert.deepEqual(parseTikTok(url.replace("www", "m")), { url, id });
  for (const host of ["vm.tiktok.com", "vt.tiktok.com", "www.tiktok.com/t"]) {
    const share = "https://" + host + "/ZTRC5xgJp/";
    assert.deepEqual(
      parseTikTok("Check out this video " + share + "?lang=en"),
      { url: share },
    );
  }
});
test("rejects other platforms, profiles, photo posts and lookalike hosts", () => {
  for (const bad of [
    "tiktok.com/@sample",
    "tiktok.com/@sample/photo/" + id,
    url.replace(".com", ".com.fake"),
    url.replace("www", "user@www"),
    "https://youtu.be/BaW_jenozKc",
    null,
  ])
    assert.equal(parseTikTok(bad), undefined);
  assert.equal(parseLink(url), undefined);
});
test("selects the clip soundtrack and preserves vertical resolution", () => {
  const info = {
    id,
    extractor_key: "TikTok",
    width: 720,
    height: 1280,
    formats: [
      { format_id: "play", vcodec: "h264", acodec: "aac", ext: "mp4" },
      { format_id: "audio", vcodec: "none", acodec: "aac", ext: "m4a" },
    ],
  };
  const streams = tikTokStreams(info, { id });
  assert.equal(audioSource(streams), "play");
  assert.equal(choices(streams)[0].height, 720);
  assert.throws(() => tikTokStreams(info, { id: "7170520270497680684" }));
  assert.throws(() => tikTokStreams({ ...info, extractor_key: "Youtube" }, {}));
});
