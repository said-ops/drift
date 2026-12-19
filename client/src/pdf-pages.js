export function ranges(value, count) {
  if (!value.trim()) return [Array.from({ length: count }, (_, i) => i)];
  let total = 0;
  return value.split(",").map((part) => {
    const match = part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!match) throw Error("Use page numbers or ranges like 1-3, 5.");
    const start = Number(match[1]),
      end = Number(match[2] ?? start);
    if (start < 1 || end < start || end > count)
      throw Error("Choose ascending ranges from 1 to " + count + ".");
    total += end - start + 1;
    if (total > count * 2) throw Error("Too many repeated pages.");
    return Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
  });
}
import { finish } from "./pdf-finish.js";
export async function combine(parts, numbers, mark) {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const output = await PDFDocument.create();
  for (const { doc, pages, turns } of parts) {
    const copies = await output.copyPages(doc, pages ?? doc.getPageIndices());
    copies.forEach((p, i) => {
      if (turns?.[i])
        p.setRotation(degrees((p.getRotation().angle + turns[i] + 360) % 360));
      output.addPage(p);
    });
  }
  await finish(output, numbers, mark);
  return new Blob([await output.save()], { type: "application/pdf" });
}
export async function openJpg(file) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  });
  return task.promise;
}
export async function renderImage(doc, index, dpi, quality, format) {
  const page = await doc.getPage(index + 1),
    canvas = document.createElement("canvas");
  try {
    const { width, height } = page.getViewport({ scale: 1 });
    const scale = Math.min(
      dpi / 72,
      Math.sqrt(24000000 / (width * height)),
      16384 / Math.max(width, height),
    );
    const viewport = page.getViewport({ scale });
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    await page.render({
      canvas,
      canvasContext: canvas.getContext("2d"),
      viewport,
    }).promise;
    const mime =
      format === "JPG" ? "image/jpeg" : "image/" + format.toLowerCase();
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, mime, quality / 100),
    );
    if (blob && blob.type !== mime) throw Error("Unsupported format");
    if (!blob) throw Error("Rendering failed");
    return blob;
  } finally {
    canvas.width = 0;
    page.cleanup();
  }
}

// Keep only the small cover after opening a document for merging.
export async function cover(file) {
  let doc;
  try {
    doc = await openJpg(file);
    const page = await doc.getPage(1);
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: 180 / Math.max(size.width, size.height),
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({
      canvas,
      canvasContext: canvas.getContext("2d"),
      viewport,
    }).promise;
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  } finally {
    await doc?.destroy();
  }
}
