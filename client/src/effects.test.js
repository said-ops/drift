import test from "node:test";
import assert from "node:assert/strict";
import {
  adjustments, blurRadius, filterString, grainCell, grainCells,
  noAdjustments, pixelCell, pixelGrid, presets, regionFrom, tintCast,
  warmthCast, wholeRegion,
} from "./effects.js";

test("zero sliders are the photo itself, and ranges hold", () => {
  assert.deepEqual(adjustments(), noAdjustments);
  assert.equal(filterString(noAdjustments), "brightness(1) contrast(1) saturate(1)");
  assert.equal(warmthCast(noAdjustments), null);
  assert.equal(tintCast(noAdjustments), null);
  const wild = adjustments({ brightness: 500, saturation: -500, grain: -4, nonsense: 9 });
  assert.equal(wild.brightness, 60);
  assert.equal(wild.saturation, -100);
  assert.equal(wild.grain, 0);
  assert.equal("nonsense" in wild, false);
  assert.equal(
    filterString(adjustments({ brightness: 10, contrast: -20, saturation: -100 })),
    "brightness(1.1) contrast(0.8) saturate(0)",
  );
});

test("a preset is only slider positions, so it can be tweaked and reset", () => {
  assert.equal(presets.length, 8);
  for (const { name, settings } of presets) {
    assert.deepEqual(Object.keys(settings).sort(), Object.keys(noAdjustments).sort(), name);
    assert.deepEqual(adjustments(settings), settings, name + " inside the sliders");
    assert.notDeepEqual(settings, noAdjustments, name + " does something");
  }
  const mono = presets.find((p) => p.name === "Mono").settings;
  assert.match(filterString(mono), /saturate\(0\)/);
  // Tweaking after a preset keeps the rest of the look.
  assert.equal(adjustments({ ...mono, brightness: 20 }).saturation, -100);
});

test("warmth and tint pull opposite ways, strength as opacity", () => {
  assert.notEqual(warmthCast(adjustments({ warmth: 50 })).colour,
    warmthCast(adjustments({ warmth: -50 })).colour);
  assert.ok(warmthCast(adjustments({ warmth: 100 })).alpha >
    warmthCast(adjustments({ warmth: 25 })).alpha);
  assert.ok(tintCast(adjustments({ tint: 100 })).alpha <= 0.36);
});

test("grain is the same speckle every time, sized from the photo", () => {
  assert.deepEqual(grainCells(64), grainCells(64));
  assert.notDeepEqual(grainCells(64), grainCells(64, 7));
  assert.ok(grainCells(500).every((n) => n >= 0 && n <= 255));
  assert.equal(grainCell(1100), 1);
  assert.equal(grainCell(4000), 4);
});

test("a dragged box is shares of the photo, any direction, inside it", () => {
  const one = regionFrom({ x: 0.2, y: 0.3 }, { x: 0.6, y: 0.7 }, "blur", 60);
  assert.deepEqual(regionFrom({ x: 0.6, y: 0.7 }, { x: 0.2, y: 0.3 }, "blur", 60), one);
  const past = regionFrom({ x: -0.5, y: 0.5 }, { x: 1.4, y: 2 }, "box", 60);
  assert.deepEqual([past.x, past.y, past.w, past.h], [0, 0.5, 1, 0.5]);
  assert.equal(regionFrom({ x: 0.5, y: 0.5 }, { x: 0.503, y: 0.9 }, "blur", 60), null);
  assert.deepEqual(wholeRegion("pixel", 40),
    { x: 0, y: 0, w: 1, h: 1, mode: "pixel", strength: 40 });
});

test("blur and pixels keep their strength from preview to full size", () => {
  for (const strength of [10, 60, 100]) {
    assert.ok(Math.abs(blurRadius(strength, 4000) / blurRadius(strength, 1000) - 4) < 0.01);
    assert.ok(Math.abs(pixelCell(strength, 4000) / pixelCell(strength, 1000) - 4) < 0.01);
  }
  assert.ok(blurRadius(100, 1100) > blurRadius(20, 1100));
  // The same region keeps about the same number of blocks at both sizes.
  const small = pixelGrid(300, 200, pixelCell(60, 1100));
  const large = pixelGrid(1200, 800, pixelCell(60, 4400));
  assert.deepEqual(large, small);
  assert.deepEqual(pixelGrid(3, 2, 90), { cols: 1, rows: 1 });
  assert.ok(pixelGrid(50, 50, 1).cols <= 50);
});
