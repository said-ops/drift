import test from "node:test";
import assert from "node:assert/strict";
import {
  captionTracks,
  captionUrl,
  cleanText,
  defaultTrack,
  fetchCaptions,
  parseJson3,
  parseVtt,
} from "./transcript.js";

const at = (query) => [
  {
    ext: "vtt",
    url: "https://www.youtube.com/api/timedtext?v=x&fmt=vtt&" + query,
    name: query,
  },
  {
    ext: "json3",
    url: "https://www.youtube.com/api/timedtext?v=x&fmt=json3&" + query,
    name: query,
  },
  {
    ext: "srv3",
    url: "https://www.youtube.com/api/timedtext?v=x&fmt=srv3&" + query,
  },
];
const named = (entries, name) => entries.map((e) => ({ ...e, name }));

test("manual, auto and machine translated tracks stay separate", () => {
  const info = {
    subtitles: {
      fr: named(at("lang=fr"), "French"),
      en: named(at("lang=en"), "English"),
    },
    automatic_captions: {
      "en-orig": named(at("lang=en&kind=asr"), "English (Original)"),
      en: named(at("lang=en&kind=asr"), "English"),
      fr: named(at("lang=en&kind=asr&tlang=fr"), "French"),
      ar: named(at("lang=en&kind=asr&tlang=ar"), "Arabic"),
    },
  };
  const tracks = captionTracks(info);
  assert.deepEqual(
    tracks.map((t) => [t.id, t.code, t.name]),
    [
      ["manual:fr", "fr", "French"],
      ["manual:en", "en", "English"],
      ["auto:en-orig", "en", "English"],
      ["translated:fr", "fr", "French"],
      ["translated:ar", "ar", "Arabic"],
    ],
  );
  // json3 first, VTT as the fallback, and nothing else is ever fetched.
  assert.deepEqual(
    tracks[0].formats.map((f) => f.ext),
    ["json3", "vtt"],
  );
  // A person's subtitles in the video's own language win by default.
  assert.equal(defaultTrack(tracks, info).id, "manual:en");
});

test("the default is never a machine translation", () => {
  const auto = captionTracks({
    automatic_captions: {
      fr: named(at("lang=en&tlang=fr"), "French"),
      "en-orig": named(at("lang=en"), "English (Original)"),
    },
  });
  assert.equal(defaultTrack(auto).kind, "auto");
  // No -orig marker: the track without tlang is the original.
  const plain = captionTracks({
    automatic_captions: {
      yue: named(at("lang=yue"), "Cantonese"),
      en: named(at("lang=yue&tlang=en"), "English"),
    },
  });
  assert.equal(defaultTrack(plain).id, "auto:yue");
  assert.deepEqual(captionTracks({}), []);
  assert.deepEqual(
    captionTracks({ subtitles: {}, automatic_captions: {} }),
    [],
  );
});

test("caption addresses must be YouTube timedtext over https", () => {
  assert.ok(captionUrl("https://www.youtube.com/api/timedtext?v=x&fmt=json3"));
  for (const bad of [
    "http://www.youtube.com/api/timedtext?v=x",
    "https://www.youtube.com.evil.example/api/timedtext?v=x",
    "https://169.254.169.254/api/timedtext",
    "https://www.youtube.com/watch?v=x",
    "https://user@www.youtube.com/api/timedtext?v=x",
    "not a url",
    undefined,
  ])
    assert.equal(captionUrl(bad), undefined, String(bad));
});

test("json3 becomes clean lines without rolling repeats", () => {
  const body = JSON.stringify({
    events: [
      { tStartMs: 0, dDurationMs: 5000, segs: [{ utf8: "[Music]" }] },
      {
        tStartMs: 1200,
        dDurationMs: 4000,
        segs: [{ utf8: "Hello &amp; " }, { utf8: "welcome" }],
      },
      // Rolling auto captions repeat the line on screen, then append.
      {
        tStartMs: 2400,
        dDurationMs: 4000,
        segs: [{ utf8: "Hello & welcome back to the show" }],
      },
      { tStartMs: 3000, dDurationMs: 1000, aAppend: 1, segs: [{ utf8: "\n" }] },
      {
        tStartMs: 6500,
        dDurationMs: 2000,
        segs: [{ utf8: "It&#39;s <b>fine</b>  now" }],
      },
      { tStartMs: 9000, segs: [{ utf8: "No duration given" }] },
    ],
  });
  assert.deepEqual(parseJson3(body), [
    { start: 0, end: 1.2, text: "[Music]" },
    { start: 1.2, end: 2.4, text: "Hello & welcome" },
    { start: 2.4, end: 6.4, text: "back to the show" },
    { start: 6.5, end: 8.5, text: "It's fine now" },
    { start: 9, end: 11, text: "No duration given" },
  ]);
  assert.deepEqual(parseJson3('{"events":[]}'), []);
});

test("VTT fallback drops the line already on screen", () => {
  const vtt = `WEBVTT
Kind: captions
Language: en

00:00:01.000 --> 00:00:03.000 align:start position:0%
first line here

00:00:03.000 --> 00:00:05.500 align:start position:0%
first line here
<00:00:03.500><c> second</c> line &quot;quoted&quot;

00:00:05.500 --> 00:00:07.000
second line "quoted"
third &amp; last

00:01:02.250 --> 00:01:04.000
[Music]
`;
  assert.deepEqual(parseVtt(vtt), [
    { start: 1, end: 3, text: "first line here" },
    { start: 3, end: 5.5, text: 'second line "quoted"' },
    { start: 5.5, end: 7, text: "third & last" },
    { start: 62.25, end: 64, text: "[Music]" },
  ]);
});

test("entities and caption markup never reach the reader", () => {
  assert.equal(
    cleanText("a &amp; b &#39;c&#x27; <c.color> d </c> &nbsp; e"),
    "a & b 'c' d e",
  );
  assert.equal(cleanText("&unknown; stays"), "&unknown; stays");
});

test("a caption redirect off YouTube is refused, and VTT covers json3", async () => {
  const track = {
    formats: [
      {
        ext: "json3",
        url: "https://www.youtube.com/api/timedtext?v=x&fmt=json3",
      },
      { ext: "vtt", url: "https://www.youtube.com/api/timedtext?v=x&fmt=vtt" },
    ],
  };
  const signal = new AbortController().signal;
  const segments = await fetchCaptions(track, signal, async (url) =>
    String(url).includes("json3")
      ? {
          status: 302,
          ok: false,
          headers: { get: () => "https://169.254.169.254/latest/meta-data" },
          body: { cancel: async () => {} },
        }
      : {
          status: 200,
          ok: true,
          headers: { get: () => null },
          text: async () =>
            "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nstill here\n",
        },
  );
  assert.deepEqual(segments, [{ start: 1, end: 2, text: "still here" }]);
  await assert.rejects(
    fetchCaptions(track, signal, async () => ({
      status: 403,
      ok: false,
      headers: { get: () => null },
      text: async () => "",
    })),
  );
});
