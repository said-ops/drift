import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { ranges, combine } from "./pdf-pages.js";

test("page selection keeps range boundaries and input order", () => {
  assert.deepEqual(ranges("4, 1–2", 4), [[3], [0, 1]]);
  assert.deepEqual(ranges("", 2), [[0, 1]]);
  for (const invalid of ["0", "3-1", "1,", "-2", "5", "1-10000000"]) {
    assert.throws(() => ranges(invalid, 4));
  }
});

test("PDF export preserves page sizes and document order", async () => {
  const a = await PDFDocument.create();
  const b = await PDFDocument.create();
  a.addPage([100, 200]);
  a.addPage([200, 100]);
  b.addPage([300, 400]);
  const blob = await combine([{ doc: b }, { doc: a, pages: [1] }]);
  const output = await PDFDocument.load(await blob.arrayBuffer());
  assert.deepEqual(
    output.getPages().map((p) => p.getWidth()),
    [300, 200],
  );
});

test("page turns follow reordered pages and respect existing rotation", async () => {
  const { degrees } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.addPage([100, 200]).setRotation(degrees(270));
  doc.addPage([300, 200]).setRotation(degrees(90));
  const blob = await combine([{ doc, pages: [1, 0], turns: [90, 90] }]);
  const out = await PDFDocument.load(await blob.arrayBuffer());
  assert.deepEqual(
    out.getPages().map((p) => [p.getWidth(), p.getRotation().angle]),
    [
      [300, 180],
      [100, 0],
    ],
  );
});

test("numbering respects all four rotations and offset crop boxes", async () => {
  const { finish } = await import("./pdf-finish.js");
  const calls = [];
  const pages = [0, 90, 180, 270].map((angle) => ({
    getRotation: () => ({ angle }),
    getCropBox: () => ({ x: 20, y: 30, width: 400, height: 600 }),
    drawRectangle() {},
    drawText(text, { x, y, rotate }) {
      calls.push([text, +x.toFixed(6), +y.toFixed(6), rotate.angle]);
    },
  }));
  await finish(
    {
      getPages: () => pages,
      embedFont: async () => ({ widthOfTextAtSize: (_, size) => size * 2 }),
    },
    { edge: "Bottom", align: "Left", start: 7, total: true },
  );
  assert.deepEqual(calls, [
    ["7 / 10", 40, 54, 0],
    ["8 / 10", 404, 60, 90],
    ["9 / 10", 400, 606, 180],
    ["10 / 10", 36, 600, 270],
  ]);
});

test("repeated watermark tiles stay inside rotated and portrait page bounds", async () => {
  const { stampBoxes } = await import("./pdf-finish.js");
  for (const [width, height] of [
    [390, 260],
    [260, 390],
  ]) {
    const art = { width: 600, height: 220 };
    const options = { position: "Center", size: 90 };
    assert.equal(stampBoxes(width, height, art, options).length, 1);
    for (const columns of [2, 3, 5]) {
      const boxes = stampBoxes(width, height, art, {
        ...options,
        repeat: true,
        columns,
      });
      assert.ok(boxes.length >= columns * 2);
      for (const { x, y, w, h } of boxes)
        assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height);
    }
  }
});
