// Use the visible crop box in reading orientation, including rotated scans.
export async function finish(doc, numbers, mark) {
  if (!numbers && !mark) return;
  const { degrees, StandardFonts, rgb } = await import("pdf-lib");
  const font = numbers && (await doc.embedFont(StandardFonts.HelveticaBold));
  const stamp = mark && (await makeStamp(doc, mark));
  const pages = doc.getPages();
  for (const [index, page] of pages.entries()) {
    const box = page.getCropBox(),
      angle = ((page.getRotation().angle % 360) + 360) % 360;
    const width = angle % 180 ? box.height : box.width,
      height = angle % 180 ? box.width : box.height;
    const origin = {
      0: [0, 0],
      90: [box.width, 0],
      180: [box.width, box.height],
      270: [0, box.height],
    }[angle];
    const rad = (angle * Math.PI) / 180;
    function point(x, y) {
      return {
        x: box.x + origin[0] + x * Math.cos(rad) - y * Math.sin(rad),
        y: box.y + origin[1] + x * Math.sin(rad) + y * Math.cos(rad),
        rotate: degrees(angle),
      };
    }
    if (stamp && mark.selected.has(index)) {
      for (const { x, y, w, h } of stampBoxes(width, height, stamp, mark))
        page.drawImage(stamp, {
          ...point(x, y),
          width: w,
          height: h,
          opacity: mark.opacity / 100,
        });
    }
    if (numbers) {
      const { text, size, length, x, y } = numberBox(
        width,
        height,
        index,
        pages.length,
        numbers,
        font,
      );
      page.drawRectangle({
        ...point(x - size * 0.3, y - size * 0.25),
        width: length + size * 0.6,
        height: size * 1.25,
        color: rgb(1, 1, 1),
        opacity: 0.86,
      });
      page.drawText(text, {
        ...point(x, y),
        font,
        size,
        color: rgb(0.1, 0.1, 0.15),
      });
    }
  }
}
export function stampBoxes(width, height, stamp, mark) {
  if (!mark.repeat) return [stampBox(width, height, stamp, mark)];
  const columns = Number(mark.columns || 3);
  const rows = Math.min(
    12,
    Math.max(2, Math.round((columns * height) / width)),
  );
  const cw = width / columns,
    ch = height / rows;
  const { w, h } = stampBox(cw, ch, stamp, mark);
  return Array.from({ length: columns * rows }, (_, i) => ({
    x: ((i % columns) + 0.5) * cw - w / 2,
    y: (Math.floor(i / columns) + 0.5) * ch - h / 2,
    w,
    h,
  }));
}
function stampBox(width, height, stamp, mark) {
  const scale =
    (Math.min(width / stamp.width, height / stamp.height) * mark.size) / 100;
  const w = stamp.width * scale,
    h = stamp.height * scale;
  const cy =
    mark.position === "Center"
      ? height / 2
      : mark.position === "Top"
        ? height - h / 2 - height * 0.04
        : h / 2 + height * 0.04;
  return { x: (width - w) / 2, y: cy - h / 2, w, h };
}
export function numberBox(width, height, index, count, numbers, font) {
  const value = Number(numbers.start) + index;
  const text = numbers.total
    ? value + " / " + (Number(numbers.start) + count - 1)
    : String(value);
  const size = Math.min(
    13,
    height * 0.035,
    (width * 0.65) / font.widthOfTextAtSize(text, 1),
  );
  const length = font.widthOfTextAtSize(text, size);
  const x =
    numbers.align === "Center"
      ? (width - length) / 2
      : numbers.align === "Left"
        ? width * 0.05
        : width * 0.95 - length;
  const y = numbers.edge === "Top" ? height * 0.96 - size : height * 0.04;
  return { text, size, length, x, y };
}
export function stampCanvas(mark, bitmap) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");

  const font = "bold 180px sans-serif";
  ctx.font = font;
  const width =
      bitmap?.width || Math.ceil(ctx.measureText(mark.text).width + 40),
    height = bitmap?.height || 260;
  const rad = (mark.angle * Math.PI) / 180,
    c = Math.abs(Math.cos(rad)),
    s = Math.abs(Math.sin(rad));
  const scale = Math.min(
    2048 / (width * c + height * s),
    2048 / (width * s + height * c),
    bitmap ? 1 : 2,
  );
  canvas.width = Math.ceil((width * c + height * s) * scale);
  canvas.height = Math.ceil((width * s + height * c) * scale);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.rotate(rad);
  if (bitmap) {
    ctx.drawImage(bitmap, -width / 2, -height / 2);
  } else {
    ctx.font = font;
    ctx.fillStyle = mark.color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mark.text, 0, 0);
  }
  return canvas;
}
async function makeStamp(doc, mark) {
  const bitmap = mark.logo ? await createImageBitmap(mark.logo) : null;
  const canvas = stampCanvas(mark, bitmap);
  bitmap?.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve));
  return doc.embedPng(await blob.arrayBuffer());
}
