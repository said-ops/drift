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
