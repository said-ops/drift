import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fitDimensions,
  formatBytes,
  qualityForTarget,
  savedPercent,
  uniqueNames,
} from "./photos.js";

test("photo sizes read in bytes, kilobytes and megabytes", () => {
  assert.equal(formatBytes(940), "940 B");
  assert.equal(formatBytes(48_200), "48.2 KB");
  assert.equal(formatBytes(512_000), "512 KB");
  assert.equal(formatBytes(3_420_000), "3.42 MB");
  assert.equal(formatBytes(24_000_000), "24.0 MB");
  assert.equal(savedPercent(1_000_000, 250_000), 75);
  assert.equal(savedPercent(100_000, 130_000), -30);
});

test("the long edge scales down to the cap and never up", () => {
  assert.deepEqual(fitDimensions(4000, 3000, 1920), {
    width: 1920,
    height: 1440,
  });
  assert.deepEqual(fitDimensions(3000, 4000, 800), { width: 600, height: 800 });
  // A small photo keeps its size, and no cap means no change.
  assert.deepEqual(fitDimensions(640, 480, 1920), { width: 640, height: 480 });
  assert.deepEqual(fitDimensions(4000, 3000, 0), { width: 4000, height: 3000 });
  assert.deepEqual(fitDimensions(10000, 10, 800), { width: 800, height: 1 });
});

test("converted names keep their stem and never collide in a batch", () => {
  assert.deepEqual(
    uniqueNames(["holiday.jpg", "holiday.png", "Holiday.webp", "scan"], "WebP"),
    ["holiday.webp", "holiday-2.webp", "Holiday-3.webp", "scan.webp"],
  );
  assert.deepEqual(uniqueNames(["a.b.c.png", ".png"], "JPEG", "-compressed"), [
    "a.b.c-compressed.jpg",
    "photo-compressed.jpg",
  ]);
});

test("a target size is searched by encoding, and missed targets say so", async () => {
  // A photo whose bytes grow with quality, like a real canvas encode.
  const encode = async (q) => ({ size: Math.round(20_000 + q * q * 900_000), q });
  const fit = await qualityForTarget(encode, 200_000);
  assert.equal(fit.reached, true);
  assert.ok(fit.result.size <= 200_000);
  assert.ok(fit.quality > 0.4, "keeps as much quality as fits");
  // Already small enough: one encode at the top, no search.
  let tries = 0;
  const small = await qualityForTarget(async (q) => {
    tries++;
    return { size: 50_000, q };
  }, 500_000);
  assert.equal(small.quality, 0.95);
  assert.equal(tries, 1);
  // A detailed photo that cannot fit: the floor, honestly labelled.
  const missed = await qualityForTarget(encode, 30_000);
  assert.equal(missed.reached, false);
  assert.equal(missed.quality, 0.25);
});
