import test from "node:test";
import assert from "node:assert/strict";
import { parseLink, choices, trackProgress } from "./media.js";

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
test("lists portrait resolution with separate audio and skips protected streams", () => {
  const video = {
    ext: "mp4",
    vcodec: "avc1",
    acodec: "none",
    width: 720,
    height: 1280,
    format_id: "136",
    filesize: 80,
  };
  const audio = {
    ext: "m4a",
    vcodec: "none",
    acodec: "aac",
    format_id: "140",
    filesize: 20,
  };
  assert.deepEqual(choices([video]), []);
  assert.deepEqual(
    choices([audio, video, { ...video, format_id: "999", has_drm: true }]),
    [{ height: 720, selector: "136+140", bytes: 100 }],
  );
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

test("audio and video progress share one increasing scale until the file is ready", () => {
  const events = [];
  const report = trackProgress("136+140", (event) => events.push(event));
  for (const line of [
    "136 50.0%",
    "136 28%",
    "136 100%",
    "140 0%",
    "140 50%",
    "140 100%",
  ])
    report(line);
  assert.deepEqual(
    events.map((e) => e.percent),
    [44, 88, 93, 98],
  );
  assert.equal(events.at(-1).stage, "Finalizing MP4");
});
test("single stream leaves room for finalization", () => {
  const events = [];
  const report = trackProgress("18", (event) => events.push(event.percent));
  report("18 N/A");
  report("18 50%");
  report("18 100%");
  assert.deepEqual(events, [49, 98]);
});
