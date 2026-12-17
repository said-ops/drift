import test from "node:test";
import assert from "node:assert/strict";
import { parseLink, choices } from "./media.js";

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
