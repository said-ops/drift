import { test } from "node:test";
import assert from "node:assert/strict";
import { command, compressionPlan, convertPlan, reorder, wasmMergeTooBig } from "./export-options.js";
import { editors } from "./editors.js";
import { pages } from "../../content/pages.js";
const settings = {
  start: 1,
  rate: 192,
  fade: true,
  width: 320,
  fps: 12,
  level: { max: 1280, crf: 27 },
  fit: "Fit",
  size: "720x1280",
};
test("each editor has a distinct landing page and local export", () => {
  assert.equal(new Set(editors.map((t) => t.path)).size, 22);
  for (const tool of editors) {
    const page = pages[tool.path];
    assert.ok(page[0].toLowerCase().includes(tool.title.toLowerCase()));
    assert.match(page[2], /id="guide"/);
    if (tool.id.startsWith("pdf") || tool.id.startsWith("photo") || tool.id === "image" || tool.id === "merge" || tool.id === "split" || ["watermark","imagepdf","colorpicker","filters","blur"].includes(tool.id)) continue;
    const args = command(
      tool.id,
      { ...settings, format: "MP4", speed: 2, quality: "Balanced" },
      2,
    );
    assert.equal(args[args.indexOf("-i") + 1], "input");
    assert.match(args.at(-1), /^out\.(mp3|gif|mp4)$/);
  }
});
test("video exports keep optional audio and apply framing", () => {
  for (const fit of ["Fit", "Fill"]) {
    const args = command("resize", { ...settings, fit }, 3);
    assert.ok(args.includes("0:a:0?"));
    assert.match(
      args.join(" "),
      fit === "Fit" ? /pad=720:1280/ : /crop=720:1280/,
    );
  }
  assert.ok(command("compress", settings, 3).includes("27"));
});
test("selection length applies to the GIF palette and trim fades", () => {
  assert.match(command("gif", settings, 2).join(" "), /trim=duration=2,fps=12/);
  assert.match(command("trim", settings, 2).join(" "), /afade=t=out:st=1.75/);
  assert.ok(command("extract", settings, 3).includes("192k"));
});
test("video cuts use the chosen interval, with optional audio", () => {
  const args = command("cut", settings, 1.5);
  assert.equal(args[args.indexOf("-ss") + 1], "1");
  assert.equal(args[args.indexOf("-t") + 1], "1.5");
  assert.ok(args.includes("0:a:0?"));
  assert.equal(args.at(-1), "out.mp4");
});
test("compression fits portrait video within even dimensions and limits bitrate", () => {
  const level = { max: 1280, ratio: 0.55, bpp: 2.3 };
  const plan = compressionPlan(
    { width: 1080, height: 1920, duration: 10 },
    2000000,
    level,
  );
  assert.deepEqual(plan, { width: 720, height: 1280, bitrate: 752000 });
  assert.ok(command("compress", { ...settings, plan }, 10).includes("752000"));
});
test("video trim quality and fades apply to the selected interval", () => {
  const args = command("cut", { ...settings, quality: "Compact" }, 1.5);
  assert.equal(args[args.indexOf("-crf") + 1], "29");
  assert.match(args[args.indexOf("-vf") + 1], /fade=t=out:st=1.25/);
  assert.match(args[args.indexOf("-af") + 1], /afade=t=out:st=1.25/);
  assert.ok(!command("cut", { ...settings, fade: false }, 1.5).includes("-af"));
});
test("fast fallback caps frame rate only for compact compression presets", () => {
  for (const max of [854, 1280, 1920]) {
    const args = command(
      "compress",
      { ...settings, level: { max, crf: 25 } },
      20,
    );
    assert.ok(args.includes("ultrafast"));
    assert.equal(args.includes("-fpsmax"), max <= 1280);
  }
});

import {
  atempoChain,
  maxParts,
  mergeCommand,
  splitParts,
} from "./export-options.js";
test("merge keeps the first frame, pads the rest and silences the silent", () => {
  const args = mergeCommand([
    { width: 426, height: 239, duration: 3, hasAudio: true },
    { width: 320, height: 240, duration: 2.5, hasAudio: false },
    { width: 1280, height: 720, duration: 4, hasAudio: true },
  ]);
  const graph = args[args.indexOf("-filter_complex") + 1];
  // Odd heights become even, and every clip lands in the first frame.
  assert.match(graph, /scale=426:240:force_original_aspect_ratio=decrease/);
  assert.equal((graph.match(/pad=426:240/g) || []).length, 3);
  assert.match(graph, /setsar=1,fps=30/);
  assert.match(
    graph,
    /anullsrc=channel_layout=stereo:sample_rate=48000,atrim=0:2\.5\[a1\]/,
  );
  assert.match(graph, /\[0:a:0\].*apad,atrim=0:3\[a0\]/);
  assert.match(graph, /\[v0\]\[a0\]\[v1\]\[a1\]\[v2\]\[a2\]concat=n=3:v=1:a=1/);
  assert.deepEqual(
    args.filter((a) => a.startsWith("input")),
    ["input0", "input1", "input2"],
  );
  assert.equal(args.at(-1), "out.mp4");
  // Every clip and the joined output share WASM memory: no faststart
  // second copy, and CRF 25 rather than the ultrafast CRF 22 balloon
  // that killed the long split.
  assert.ok(!args.includes("+faststart"));
  assert.equal(args[args.indexOf("-crf") + 1], "25");
});
test("split parts share boundaries and the last one ends the file", () => {
  assert.deepEqual(splitParts(10, 3), [
    { index: 1, start: 0, end: 3.33 },
    { index: 2, start: 3.33, end: 6.67 },
    { index: 3, start: 6.67, end: 10 },
  ]);
  assert.equal(splitParts(600, 99).length, 10);
  // No part under half a second, however many were asked for.
  assert.equal(maxParts(2.4), 4);
  assert.equal(splitParts(2.4, 10).length, 4);
  assert.equal(maxParts(0.8), 1);
  const args = command(
    "split",
    { part: { index: 2, start: 3.33, end: 6.67 } },
    10,
  );
  assert.equal(args[args.indexOf("-ss") + 1], "3.33");
  assert.equal(args[args.indexOf("-t") + 1], "3.34");
  assert.ok(args.includes("libx264"));
  assert.equal(args.at(-1), "part-2.mp4");
  // The WASM fallback must stay small in memory: no faststart copy of a
  // long part, and no ultrafast CRF 22 balloon. That pair killed a
  // 4:57 split.
  assert.ok(!args.includes("+faststart"));
  assert.equal(args[args.indexOf("-crf") + 1], "25");
});
test("the converter writes each format with a codec that belongs in it", () => {
  for (const format of ["MP4", "MOV", "MKV"]) {
    const args = command("convert", { format, quality: "Balanced" }, 5);
    assert.ok(args.includes("libx264"), format);
    assert.ok(args.includes("aac"), format);
    assert.equal(args.at(-1), "out." + format.toLowerCase());
    // The WASM fallback holds input and output together, so no
    // faststart second copy in any container.
    assert.ok(!args.includes("+faststart"), format);
  }
  const webm = command("convert", { format: "WebM", quality: "Compact" }, 5);
  assert.ok(webm.includes("libvpx"));
  assert.ok(!webm.includes("libvpx-vp9"));
  assert.ok(webm.includes("libopus"));
  assert.equal(webm[webm.indexOf("-crf") + 1], "32");
  assert.equal(webm.at(-1), "out.webm");
  assert.ok(!webm.includes("+faststart"));
  // Quality still means what it meant before the native path existed.
  for (const [quality, crf] of [
    ["Compact", "29"],
    ["Balanced", "24"],
    ["High", "20"],
  ]) {
    const args = command("convert", { format: "MP4", quality }, 5);
    assert.equal(args[args.indexOf("-crf") + 1], crf, quality);
  }
});
test("the native converter plan matches the WASM codecs and quality", () => {
  assert.deepEqual(convertPlan("MP4", "Balanced"), {
    format: "MP4",
    video: "avc",
    audio: "aac",
    quality: "medium",
  });
  assert.deepEqual(convertPlan("MOV", "High"), {
    format: "MOV",
    video: "avc",
    audio: "aac",
    quality: "high",
  });
  assert.deepEqual(convertPlan("MKV", "Compact"), {
    format: "MKV",
    video: "avc",
    audio: "aac",
    quality: "low",
  });
  assert.deepEqual(convertPlan("WebM", "Balanced"), {
    format: "WEBM",
    video: "vp8",
    audio: "opus",
    quality: "medium",
  });
});
test("speed preserves pitch, chaining atempo below half speed", () => {
  assert.equal(atempoChain(0.25), "atempo=0.5,atempo=0.5");
  assert.equal(atempoChain(0.5), "atempo=0.5");
  assert.equal(atempoChain(4), "atempo=4");
  const slow = command("speed", { speed: 0.25, mute: false }, 8);
  assert.match(slow[slow.indexOf("-vf") + 1], /setpts=PTS\/0\.25/);
  assert.equal(slow[slow.indexOf("-af") + 1], "atempo=0.5,atempo=0.5");
  assert.ok(slow.includes("0:a:0?"));
  const muted = command("speed", { speed: 2, mute: true }, 8);
  assert.ok(muted.includes("-an"));
  assert.ok(!muted.includes("-af"));
  // A slowed-down export is longer than its input and shares WASM
  // memory with it: CRF 25, and no faststart copy at any speed.
  for (const args of [slow, muted]) {
    assert.ok(!args.includes("+faststart"));
    assert.equal(args[args.indexOf("-crf") + 1], "25");
  }
  assert.equal(slow[slow.indexOf("-b:a") + 1], "128k");
});
test("no whole-file WASM export pays for a faststart copy", () => {
  // Resize and the compressor fallback re-encode whole files in WASM
  // too, beside the input. Same trap, same answer.
  for (const id of ["resize", "compress"]) {
    const args = command(id, settings, 300);
    assert.ok(!args.includes("+faststart"), id);
    assert.equal(args.at(-1), "out.mp4", id);
  }
});

test("dragging a clip keeps everyone else in order", () => {
  assert.deepEqual(reorder(["a","b","c","d"], 0, 2), ["b","c","a","d"]);
  assert.deepEqual(reorder(["a","b","c","d"], 3, 0), ["d","a","b","c"]);
  assert.deepEqual(reorder(["a","b"], 1, 1), ["a","b"]);
  // A pointer leaving the list clamps, it does not throw or lose a clip.
  assert.deepEqual(reorder(["a","b","c"], 0, 99), ["b","c","a"]);
  assert.deepEqual(reorder(["a","b","c"], 2, -5), ["c","a","b"]);
});
test("the WASM merge refuses long large jobs before it crashes", () => {
  const clip=(duration,width=1280,height=720)=>({duration,width,height});
  assert.equal(wasmMergeTooBig([clip(297)]), true);
  assert.equal(wasmMergeTooBig([clip(60),clip(60)]), false);
  // A long small video is fine: pixels times seconds fills the heap.
  assert.equal(wasmMergeTooBig([clip(300,640,360)]), false);
  assert.equal(wasmMergeTooBig([clip(700,320,240)]), true);
});
