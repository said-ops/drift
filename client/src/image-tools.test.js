import test from "node:test";
import assert from "node:assert/strict";
import { markCentre, markSpot, tileCentres, rgbToHex, hexToRgb, rgbToHsl, paletteFrom, shadesOf } from "./image-tools.js";
import { buildPdf, dropTarget, effectivePage, pageDiffers, pageLayout, rotatedSize } from "./pdf.js";

test("a dragged watermark keeps its share of any photo, and stays on it", () => {
  // Same spot, different photos: the centre scales with the picture.
  assert.deepEqual(markCentre(1000, 500, 200, 50, { x: 0.3, y: 0.4 }), { x: 300, y: 200 });
  assert.deepEqual(markCentre(2000, 1000, 400, 100, { x: 0.3, y: 0.4 }), { x: 600, y: 400 });
  // Dragged past an edge, the whole mark stays inside.
  assert.deepEqual(markCentre(1000, 500, 200, 50, { x: 2, y: -1 }), { x: 900, y: 25 });
  assert.deepEqual(markSpot(5000, -50, 1000, 500, 200, 50), { x: 0.9, y: 0.05 });
  assert.deepEqual(markSpot(250, 125, 1000, 500, 200, 50), { x: 0.25, y: 0.25 });
  // A mark wider than the photo can only centre on that axis.
  assert.equal(markCentre(400, 500, 600, 50, { x: 0, y: 0.5 }).x, 200);
  // A spot stored from one photo lands proportionally on a taller one.
  const spot = markSpot(800, 450, 1000, 500, 200, 50);
  assert.deepEqual(markCentre(500, 1000, 100, 40, spot), { x: 400, y: 900 });
});

test("a tiled watermark covers the corners without piling up", () => {
  const centres = tileCentres(1200, 800, 240, 50);
  assert.ok(centres.length >= 12 && centres.length <= 60, centres.length);
  assert.ok(centres.some((c) => c.x < 0 && c.y < 0));
  assert.ok(centres.some((c) => c.x > 1000 && c.y > 650));
});

test("colours round trip between hex, RGB and HSL", () => {
  assert.equal(rgbToHex({ r: 85, g: 73, b: 237 }), "#5549ED");
  assert.deepEqual(hexToRgb("#5549ed"), { r: 85, g: 73, b: 237 });
  assert.equal(hexToRgb("not a colour"), null);
  assert.deepEqual(rgbToHsl({ r: 255, g: 0, b: 0 }), { h: 0, s: 100, l: 50 });
  assert.deepEqual(rgbToHsl({ r: 128, g: 128, b: 128 }), { h: 0, s: 0, l: 50 });
  const shades = shadesOf({ r: 85, g: 73, b: 237 });
  assert.equal(shades.length, 9);
  assert.deepEqual(shades[4], { r: 85, g: 73, b: 237 });
  assert.ok(shades[0].r > 85 && shades[8].b < 237);
});

test("a palette finds the real colours and ignores transparency", () => {
  const pixels = [];
  const add = (r, g, b, a, n) => { for (let i = 0; i < n; i++) pixels.push(r, g, b, a); };
  add(200, 30, 30, 255, 500);
  add(30, 60, 200, 255, 300);
  add(240, 220, 60, 255, 100);
  add(0, 255, 0, 0, 900); // transparent green must not appear
  const palette = paletteFrom(new Uint8ClampedArray(pixels), 8);
  assert.deepEqual(palette.map(rgbToHex), ["#C81E1E", "#1E3CC8", "#F0DC3C"]);
});

test("PDF pages fit paper without stretching, and auto turns the page", () => {
  const wide = pageLayout(2000, 1000, "A4", "auto", 36);
  assert.ok(wide.pageWidth > wide.pageHeight);
  assert.ok(Math.abs(wide.width / wide.height - 2) < 0.001);
  assert.ok(wide.x >= 35 && wide.y > 36);
  const tall = pageLayout(1000, 2000, "A4", "portrait", 0);
  assert.ok(tall.pageHeight > tall.pageWidth);
  const fit = pageLayout(960, 480, "Fit");
  assert.deepEqual([fit.pageWidth, fit.pageHeight, fit.x, fit.y], [720, 360, 0, 0]);
});

test("a hand written PDF parses back: header, pages, xref offsets", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
  const images = [0, 1, 2].map(() => ({
    jpeg, width: 800, height: 600, layout: pageLayout(800, 600, "A4", "auto", 36),
  }));
  const pdf = buildPdf(images);
  const text = new TextDecoder("latin1").decode(pdf);
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.ok(text.trimEnd().endsWith("%%EOF"));
  assert.match(text, /\/Count 3/);
  assert.equal((text.match(/\/Type \/Page[^s]/g) || []).length, 3);
  assert.equal((text.match(/DCTDecode/g) || []).length, 3);
  assert.match(text, /\/MediaBox \[0 0 841\.89 595\.28\]/);
  // Every xref offset must land exactly on its object.
  const xref = Number(/startxref\n(\d+)/.exec(text)[1]);
  assert.equal(text.slice(xref, xref + 4), "xref");
  const rows = [...text.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  assert.equal(rows.length, 11);
  rows.forEach((offset, i) =>
    assert.ok(text.startsWith(`${i + 1} 0 obj`, offset), `object ${i + 1} at ${offset}`));
});

test("a page edited alone survives the batch settings moving", () => {
  const defaults = { size: "A4", orientation: "auto", margin: 36 };
  const own = { orientation: "landscape", margin: 0, rotate: 90 };
  assert.deepEqual(effectivePage(defaults, own),
    { size: "A4", orientation: "landscape", margin: 0, rotate: 90, fill: false });
  assert.deepEqual(effectivePage(defaults),
    { ...defaults, rotate: 0, fill: false });
  // The batch moves to Letter, wide margins: the page takes the new
  // paper it never claimed, and keeps everything it did.
  const moved = { size: "Letter", orientation: "portrait", margin: 72 };
  assert.deepEqual(effectivePage(moved, own),
    { size: "Letter", orientation: "landscape", margin: 0, rotate: 90, fill: false });
  assert.equal(pageDiffers(defaults, own), true);
  assert.equal(pageDiffers(defaults, {}), false);
  assert.equal(pageDiffers(defaults, undefined), false);
  // An override equal to today's default differs only once the batch
  // moves away from it, which is when the badge should appear.
  assert.equal(pageDiffers(defaults, { margin: 36 }), false);
  assert.equal(pageDiffers(moved, { margin: 36 }), true);
  assert.equal(pageDiffers(defaults, { fill: true }), true);
});

test("turning a scan swaps its sides and auto judges the turned shape", () => {
  assert.deepEqual(rotatedSize(2000, 1000, 0), { width: 2000, height: 1000 });
  assert.deepEqual(rotatedSize(2000, 1000, 90), { width: 1000, height: 2000 });
  assert.deepEqual(rotatedSize(2000, 1000, 180), { width: 2000, height: 1000 });
  assert.deepEqual(rotatedSize(2000, 1000, 270), { width: 1000, height: 2000 });
  const t = rotatedSize(2000, 1000, 90);
  const page = pageLayout(t.width, t.height, "A4", "auto", 36);
  assert.ok(page.pageHeight > page.pageWidth, "a turned wide scan prints upright");
  assert.ok(Math.abs(page.width / page.height - 0.5) < 0.001);
  assert.deepEqual(page.crop, { x: 0, y: 0, width: 1000, height: 2000 });
});

test("fill covers inside the margin and crops the centre, never stretches", () => {
  const page = pageLayout(2000, 1000, "A4", "portrait", 36, true);
  assert.deepEqual([page.x, page.y], [36, 36]);
  assert.ok(Math.abs(page.width - (595.28 - 72)) < 0.01);
  assert.ok(Math.abs(page.height - (841.89 - 72)) < 0.01);
  // The crop has the box's shape exactly, sits in the middle, and
  // never leaves the picture.
  assert.ok(Math.abs(page.crop.width / page.crop.height - page.width / page.height) < 0.0001);
  assert.ok(Math.abs(page.crop.x + page.crop.width / 2 - 1000) < 0.01);
  assert.ok(Math.abs(page.crop.y + page.crop.height / 2 - 500) < 0.01);
  assert.ok(page.crop.height === 1000 && page.crop.width < 2000);
  const tall = pageLayout(800, 2400, "A4", "landscape", 0, true);
  assert.deepEqual([tall.x, tall.y, tall.crop.width], [0, 0, 800]);
  assert.ok(tall.crop.height < 2400 && tall.crop.y > 0);
  // A page that fits the picture has nothing to fill.
  assert.deepEqual(pageLayout(960, 480, "Fit", "auto", 0, true).crop,
    { x: 0, y: 0, width: 960, height: 480 });
});

test("one PDF carries mixed page sizes, turns and a filled page", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
  const defaults = { size: "A4", orientation: "auto", margin: 36 };
  const make = (w, h, own) => {
    const s = effectivePage(defaults, own);
    const t = rotatedSize(w, h, s.rotate);
    const layout = pageLayout(t.width, t.height, s.size, s.orientation, s.margin, s.fill);
    return { jpeg, width: Math.round(layout.crop.width),
      height: Math.round(layout.crop.height), layout };
  };
  const pdf = buildPdf([
    make(800, 600),                                    // A4 landscape, auto
    make(800, 600, { size: "Letter", orientation: "portrait", margin: 0, rotate: 90 }),
    make(960, 480, { size: "Fit" }),                   // the picture itself
    make(2000, 1000, { fill: true, orientation: "portrait" }),
  ]);
  const text = new TextDecoder("latin1").decode(pdf);
  const boxes = [...text.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)]
    .map((m) => [Number(m[1]), Number(m[2])]);
  assert.deepEqual(boxes, [
    [841.89, 595.28], [612, 792], [720, 360], [595.28, 841.89],
  ]);
  assert.match(text, /\/Count 4/);
  // The turned page embeds turned pixels, the filled page cropped ones.
  assert.match(text, /\/Width 600 \/Height 800/);
  assert.match(text, /\/Width 680 \/Height 1000/);
  const xref = Number(/startxref\n(\d+)/.exec(text)[1]);
  const rows = [...text.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  rows.forEach((offset, i) =>
    assert.ok(text.startsWith(`${i + 1} 0 obj`, offset), `object ${i + 1}`));
});

test("a dragged PDF page lands on the card under the pointer, gaps included", () => {
  // Two rows of three, 16px gaps, cards of different heights.
  const card = (c, r, h = 200) => ({ left: c * 176, right: c * 176 + 160, top: r * 280, bottom: r * 280 + h });
  const rects = [card(0,0), card(1,0,140), card(2,0), card(0,1), card(1,1), card(2,1,140)];
  assert.equal(dropTarget(rects, 80, 100), 0);
  assert.equal(dropTarget(rects, 430, 100), 2);
  assert.equal(dropTarget(rects, 250, 380), 4);
  // Low inside a tall card stays that card, not the row below.
  assert.equal(dropTarget(rects, 80, 198), 0);
  // Gaps and the space past the ends take the nearest card.
  assert.equal(dropTarget(rects, 170, 70), 1);
  assert.equal(dropTarget(rects, 80, 240), 0);
  assert.equal(dropTarget(rects, 900, 900), 5);
  assert.equal(dropTarget(rects, -200, -200), 0);
});
