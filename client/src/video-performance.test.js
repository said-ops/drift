import test from "node:test";
import assert from "node:assert/strict";
import {
  canCopySpeed,
  sameConfig,
  copyClips,
  needsAudioPadding,
} from "./packet-copy.js";
import {
  speedAudioCommand,
  FILE_LIMIT_MB,
  alignParts,
  splitParts,
  copySpeedCommand,
} from "./export-options.js";

test("packet copying requires matching video and audio configuration bytes", () => {
  const config = {
    codec: "avc1.640028",
    codedWidth: 1920,
    codedHeight: 1080,
    description: new Uint8Array([1, 2, 3]),
  };
  assert.ok(
    sameConfig(config, {
      ...config,
      description: new Uint8Array([0, 1, 2, 3]).subarray(1),
    }),
  );
  for (const changed of [
    { codedWidth: 1280 },
    { description: new Uint8Array([1, 2, 4]) },
    { description: null },
    { codec: "avc1.42001f" },
  ])
    assert.equal(sameConfig(config, { ...config, ...changed }), false);
  const a = {
    codec: "mp4a.40.2",
    sampleRate: 48000,
    numberOfChannels: 2,
    description: new Uint8Array([17, 144]),
  };
  assert.equal(sameConfig(a, { ...a, numberOfChannels: 1 }), false);
  assert.equal(sameConfig(a, { ...a, sampleRate: 44100 }), false);
});
test("an aborted merge stops before reading a clip", async () => {
  await assert.rejects(
    copyClips([{}], AbortSignal.abort(), () => {}),
    { name: "AbortError" },
  );
});
test("fast split uses shared boundaries without mutating equal parts", () => {
  const exact = splitParts(102, 3);
  const fast = alignParts(exact, [
    [33, 36],
    [66, 69],
  ]);
  assert.deepEqual(
    fast.map((p) => [p.start, p.end]),
    [
      [0, 33],
      [33, 69],
      [69, 102],
    ],
  );
  assert.deepEqual(
    exact.map((p) => p.end),
    [34, 68, 102],
  );
  assert.equal(alignParts(exact, [[25, 44], [67.99999999]]), null);
  assert.equal(alignParts(splitParts(1, 2), [[0.49]]), null);
  assert.equal(alignParts(exact, [[undefined], [NaN]]), null);
});
test("packet speed changes scale both clocks and the final frame, preserving audio pitch", () => {
  for (const speed of [0.25, 0.5, 0.75, 1.25, 1.5, 2, 3, 4]) {
    const args = copySpeedCommand(speed);
    assert.equal(args[args.indexOf("-c:v") + 1], "copy");
    assert.equal(
      args[args.indexOf("-bsf:v") + 1],
      `setts=pts=PTS/${speed}:dts=DTS/${speed}:duration=DURATION/${speed}`,
    );
    assert.match(args[args.indexOf("-af") + 1], /^atempo=/);
    assert.ok(args.includes("0:a:0?"));
  }
});

test("short audio tails keep the copy path while larger gaps need a mix", () => {
  assert.equal(needsAudioPadding(-0.023, -0.071), false);
  assert.equal(needsAudioPadding(0.1, 0), true);
  assert.equal(needsAudioPadding(0, -0.15), true);
  assert.equal(needsAudioPadding(0, 0.15), true);
});

test("five-minute videos offer fast split at exact and widely spaced keyframes", () => {
  const parts = splitParts(300, 3);
  assert.deepEqual(alignParts(parts, [[100], [200]]), parts);
  assert.deepEqual(
    alignParts(parts, [
      [96, 108],
      [192, 204],
    ]).map((p) => p.start),
    [0, 96, 204],
  );
  assert.equal(alignParts(parts, [[90], [210]]), null);
});

test("all editors share a 500 MB file limit", () => {
  assert.equal(FILE_LIMIT_MB, 500);
});
test("speed prepares only pitch-preserved sound, leaving video outside WASM", () => {
  const args = speedAudioCommand(0.25);
  assert.ok(args.includes("-vn"));
  assert.equal(args[args.indexOf("-map") + 1], "0:a:0");
  assert.equal(args[args.indexOf("-af") + 1], "atempo=0.5,atempo=0.5");
  assert.equal(args.at(-1), "tempo.m4a");
});

test("speed supports modern MP4 video codecs independently of FFmpeg decoders", () => {
  for (const codec of ["avc", "vp9", "av1", "hevc"])
    assert.equal(canCopySpeed(codec), true);
  for (const codec of [null, undefined, "aac", "unknown"])
    assert.equal(canCopySpeed(codec), false);
});
test("in-band video formats require matching properties across clips", () => {
  const a = { codec: "av01.0.05M.08", codedWidth: 1280, codedHeight: 720 };
  assert.ok(sameConfig(a, { ...a }));
  assert.ok(!sameConfig(a, { ...a, codedHeight: 1080 }));
  assert.ok(!sameConfig(a, { ...a, codec: "vp09.00.31.08" }));
});
