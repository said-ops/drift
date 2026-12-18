import test from "node:test";
import assert from "node:assert/strict";
import { markCentre, markSpot, tileCentres, rgbToHex, hexToRgb, rgbToHsl, paletteFrom, shadesOf } from "./image-tools.js";
import { buildPdf, pageLayout } from "./pdf.js";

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
