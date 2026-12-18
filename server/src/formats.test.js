import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { audioSource, trackProgress, selectStream } from "./media.js";
import { pages, render } from "../../content/pages.js";

test("audio extraction prefers separate audio and skips protected tracks", () => {
  const audio = { format_id: "140", acodec: "aac", vcodec: "none" };
  const video = { ...audio, format_id: "18", vcodec: "avc1" };
  assert.equal(
    audioSource([audio, video, { ...audio, format_id: "251", has_drm: true }]),
    "140",
  );
  assert.equal(audioSource([video]), "18");
  assert.equal(audioSource([{ ...video, acodec: "none" }]), undefined);
});
test("MP3 progress reserves time for encoding", () => {
  const events = [];
  const report = trackProgress("140", (event) => events.push(event), true);
  report("140 50%");
  report("140 100%");
  assert.equal(events[0].stage, "Preparing audio");
  assert.deepEqual(events[1], { stage: "Encoding MP3", percent: 85 });
});
test("every internal destination is built with a distinct title and description", () => {
  const template = readFileSync(
    new URL("../../client/index.html", import.meta.url),
    "utf8",
  );
  const routes = ["/", ...Object.keys(pages)];
  const titles = new Set(),
    descriptions = new Set();
  for (const path of routes) {
    const html = render(template, path);
    titles.add(html.match(/<title>(.*?)<\/title>/s)[1].trim());
    descriptions.add(html.match(/name="description"\s+content="([^"]+)"/)[1]);
    for (const [, url] of html.matchAll(/<a\s+[^>]*?href="(\/[^"]*)"/g))
      assert(routes.includes(url.split("#")[0]), url);
  }
  assert.equal(titles.size, routes.length);
  assert.equal(descriptions.size, routes.length);
});
test("the favicon references the shared SVG logo", () => {
  const client = new URL("../../client/", import.meta.url);
  const html = readFileSync(new URL("index.html", client), "utf8");
  assert.match(html, /rel="icon" href="\/drift.svg"/);
  assert.match(
    readFileSync(new URL("public/drift.svg", client), "utf8"),
    /<svg /,
  );
});

test("all pages request styles and restore the theme before the body", () => {
  const template = readFileSync(
    new URL("../../client/index.html", import.meta.url),
    "utf8",
  );
  for (const path of ["/", ...Object.keys(pages)]) {
    const [head] = render(template, path).split("</head>");
    assert.match(
      head,
      /<link rel="stylesheet" href="\/src\/styles\/global.css"/,
    );
    assert.match(head, /localStorage\.theme/);
    // The editor sheet too: imported from JavaScript it arrives after the
    // server HTML paints, and the editors flash unstyled.
    assert.match(head, /<link rel="stylesheet" href="\/src\/editor.css"/);
  }
});

import {
  audioFormats,
  videoFormats,
  formatFromPath,
} from "../../client/src/formats.js";
test("each tool opens its matching page and selects the right streams", () => {
  const session = {
    options: [{ height: 720, selector: "136+140" }],
    audio: "140",
  };
  for (const format of [...audioFormats, ...videoFormats]) {
    const path = "/youtube-to-" + format + "/";
    assert.ok(pages[path]);
    assert.equal(formatFromPath(path), format);
    assert.equal(
      selectStream(session, format, 720, 192).selector,
      audioFormats.includes(format) ? "140" : "136+140",
    );
  }
  assert.equal(selectStream(session, "other", 720, 192), undefined);
  assert.equal(selectStream(session, "mp3", 720, 50), undefined);
  assert.equal(selectStream(session, "webm", 480), undefined);
});
test("WebM reserves progress for encoding", () => {
  const events = [];
  trackProgress("136+140", (e) => events.push(e), false, "webm")("140 100%");
  assert.ok(events[0].percent < 59);
});
