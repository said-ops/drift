import { test } from "node:test";
import assert from "node:assert/strict";
import { command, compressionPlan } from "./export-options.js";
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
  assert.equal(new Set(editors.map((t) => t.path)).size, 6);
  for (const tool of editors) {
    const page = pages[tool.path];
    assert.ok(page[0].toLowerCase().includes(tool.title.toLowerCase()));
    assert.match(page[2], /id="guide"/);
    const args = command(tool.id, settings, 2);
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
