import test from "node:test";
import assert from "node:assert/strict";
import {
  parseFacebook,
  resolveFacebook,
  facebookStreams,
} from "./facebook.js";
import { parseLink, choices, audioSource } from "./media.js";

const id = "1195289147628387";
test("Facebook video links discard tracking and keep the page they came from", () => {
  assert.deepEqual(
    parseFacebook(
      "https://www.facebook.com/cnn/videos/10155529876156509/?ref=share&mibextid=x",
    ),
    {
      id: "10155529876156509",
      url: "https://www.facebook.com/cnn/videos/10155529876156509/",
    },
  );
  for (const link of [
    "https://www.facebook.com/watch/?v=" + id + "&ref=sharing",
    "https://m.facebook.com/watch?v=" + id,
    "https://www.facebook.com/video.php?v=" + id + "&fref=nf",
    "facebook.com/video/video.php?v=" + id,
  ])
    assert.deepEqual(parseFacebook(link), {
      id,
      url: "https://www.facebook.com/watch/?v=" + id,
    });
  assert.deepEqual(
    parseFacebook("Look at this https://www.facebook.com/reel/" + id + "?s=y"),
    { id, reel: true, url: "https://www.facebook.com/reel/" + id },
  );
  // A slugged video and an embed both name the same individual video.
  assert.equal(
    parseFacebook(
      "https://www.facebook.com/ChristyClarkForBC/videos/vb.22819070941/10153870694020942/?type=2",
    ).id,
    "10153870694020942",
  );
  assert.equal(
    parseFacebook(
      "https://www.facebook.com/plugins/video.php?href=" +
        encodeURIComponent("https://www.facebook.com/cnn/videos/" + id + "/"),
    ).id,
    id,
  );
});
test("video posts keep their own address, because the video id lives inside", () => {
  for (const link of [
    "https://www.facebook.com/attn/posts/pfbid0j1Czf2gGDVqeQ8KiMLFm3pWN8GxsQmeRrVhimWDzMuKQoR8r4b1knNsejELmUgyhl",
    "https://www.facebook.com/groups/1645456212344334/posts/3737828833107051/",
    "https://www.facebook.com/permalink.php?story_fbid=pfbid0fqQuVEQyXRa9&id=100068861234290",
  ]) {
    const parsed = parseFacebook(link + (link.includes("?") ? "&" : "?") + "ref=x");
    assert.ok(parsed.url.startsWith("https://www.facebook.com/"), link);
    assert.equal(parsed.id, undefined);
    assert.ok(!parsed.url.includes("ref="));
  }
});
test("share links resolve only to another public Facebook video", async () => {
  const share = parseFacebook("https://fb.watch/xY12-abC/");
  assert.deepEqual(share, { share: "https://fb.watch/xY12-abC/" });
  assert.deepEqual(parseFacebook("https://www.facebook.com/share/v/16AbCdEf/"), {
    share: "https://www.facebook.com/share/v/16AbCdEf/",
  });
  const hop = (location) => async () => ({
    status: 302,
    headers: { get: () => location },
    body: { cancel: async () => {} },
  });
  const signal = new AbortController().signal;
  assert.equal(
    (
      await resolveFacebook(
        share,
        signal,
        hop("https://www.facebook.com/watch/?v=" + id + "&rdid=x"),
      )
    ).id,
    id,
  );
  // A sign-in wall, and a redirect off Facebook, both end the chase.
  for (const at of [
    "https://www.facebook.com/login/?next=%2Fwatch",
    "https://example.com/watch/?v=" + id,
  ])
    assert.equal(await resolveFacebook(share, signal, hop(at)), undefined);
});
test("rejects profiles, photos, stories, live tabs and lookalike hosts", () => {
  for (const bad of [
    "https://www.facebook.com/cnn",
    "https://www.facebook.com/cnn/videos/",
    "https://www.facebook.com/photo/?fbid=" + id,
    "https://www.facebook.com/stories/123456789/",
    "https://www.facebook.com/watch/",
    "https://www.facebook.com/ads/library/?id=" + id,
    "https://www.facebook.com.fake/watch/?v=" + id,
    "https://user@www.facebook.com/watch/?v=" + id,
    "https://youtu.be/BaW_jenozKc",
    null,
  ])
    assert.equal(parseFacebook(bad), undefined, String(bad));
  assert.equal(parseLink("https://www.facebook.com/reel/" + id), undefined);
});
test("measured DASH streams win over the unmeasured sd and hd copies", () => {
  const info = {
    id,
    extractor_key: "Facebook",
    width: 720,
    height: 1280,
    formats: [
      { format_id: "sd", ext: "mp4" },
      { format_id: "hd", ext: "mp4" },
      {
        format_id: "dash-360",
        ext: "mp4",
        vcodec: "h264",
        acodec: "none",
        width: 360,
        height: 640,
      },
      {
        format_id: "dash-720",
        ext: "mp4",
        vcodec: "h264",
        acodec: "none",
        width: 720,
        height: 1280,
      },
      { format_id: "dash-audio", ext: "m4a", vcodec: "none", acodec: "aac" },
    ],
  };
  const streams = facebookStreams(info, { id });
  assert.deepEqual(
    choices(streams).map((o) => [o.height, o.selector]),
    [
      [720, "dash-720+dash-audio"],
      [360, "dash-360+dash-audio"],
    ],
  );
  assert.equal(audioSource(streams), "dash-audio");
  assert.throws(() => facebookStreams(info, { id: "1" }));
  assert.throws(() =>
    facebookStreams({ ...info, extractor_key: "Youtube" }, {}),
  );
  assert.throws(() => facebookStreams({ ...info, entries: [{}] }, {}));
});
test("a progressive-only video still offers its sd and hd files with sound", () => {
  const streams = facebookStreams(
    {
      id,
      extractor_key: "Facebook",
      formats: [
        { format_id: "sd", ext: "mp4" },
        { format_id: "hd", ext: "mp4" },
        { format_id: "hd", ext: "mp4" },
        { format_id: "", ext: "mp4" },
      ],
    },
    { id },
  );
  assert.deepEqual(
    choices(streams).map((o) => o.height),
    [720, 360],
  );
  assert.ok(audioSource(streams));
});
