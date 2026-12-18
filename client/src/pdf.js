// A PDF written by hand, no library. Every page is one JPEG: PDF readers
// decode JPEG bytes natively (DCTDecode), so the file is headers, the
// pictures themselves, and an xref table pointing at each object.
// Images arrive here already decoded and re-encoded by the canvas, which
// is what makes EXIF orientation and PNG transparency safe.

export const pageSizes = {
  A4: { width: 595.28, height: 841.89 },
  Letter: { width: 612, height: 792 },
};

// The settings one page is really made with. The batch choices are
// defaults, a page keeps only what was changed for it alone, so moving
// a batch setting later can never wipe a page edited by hand. Turning
// and filling are per page ideas, off unless that page says otherwise.
export function effectivePage(defaults, own = {}) {
  return { rotate: 0, fill: false, ...defaults, ...own };
}

// Whether a page currently comes out different from the batch defaults.
// An override set to today's default is not different yet; it becomes
// different the moment the batch moves and the page stays put.
export function pageDiffers(defaults, own = {}) {
  const page = effectivePage(defaults, own),
    plain = effectivePage(defaults);
  return Object.keys(plain).some((key) => page[key] !== plain[key]);
}

// A quarter turn swaps the sides. Layout and export both work on the
// turned picture, so auto orientation judges the shape it will print.
export function rotatedSize(width, height, rotate = 0) {
  return ((rotate % 180) + 180) % 180
    ? { width: height, height: width }
    : { width, height };
}

// Where one image sits on its page, in PDF points with y from the
// bottom. Fit makes the page the picture (at 96 pixels per inch, capped
// under the format's own limit); paper sizes centre the picture inside
// the margin, never stretching it. Auto turns the paper to match.
// Fill is the honest opposite of whole: the picture covers the space
// inside the margin and the overflow is cropped from the centre, so
// crop says exactly which pixels survive, for preview and file alike.
export function pageLayout(imageWidth, imageHeight, size = "A4", orientation = "auto", margin = 0, fill = false) {
  const whole = { x: 0, y: 0, width: imageWidth, height: imageHeight };
  if (size === "Fit") {
    const scale = Math.min(72 / 96, 14000 / Math.max(imageWidth, imageHeight));
    const width = imageWidth * scale, height = imageHeight * scale;
    return { pageWidth: width, pageHeight: height, x: 0, y: 0, width, height, crop: whole };
  }
  let { width: pageWidth, height: pageHeight } = pageSizes[size] || pageSizes.A4;
  const landscape =
    orientation === "landscape" ||
    (orientation === "auto" && imageWidth > imageHeight);
  if (landscape) [pageWidth, pageHeight] = [pageHeight, pageWidth];
  const room = Math.max(0, Math.min(margin, pageWidth / 3, pageHeight / 3));
  if (fill) {
    const width = pageWidth - room * 2, height = pageHeight - room * 2;
    const scale = Math.min(imageWidth / width, imageHeight / height);
    const crop = {
      width: Math.min(imageWidth, width * scale),
      height: Math.min(imageHeight, height * scale),
    };
    crop.x = (imageWidth - crop.width) / 2;
    crop.y = (imageHeight - crop.height) / 2;
    return { pageWidth, pageHeight, x: room, y: room, width, height, crop };
  }
  const scale = Math.min(
    (pageWidth - room * 2) / imageWidth,
    (pageHeight - room * 2) / imageHeight,
  );
  const width = imageWidth * scale, height = imageHeight * scale;
  return {
    pageWidth, pageHeight, width, height, crop: whole,
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
  };
}

// Which page a dragged page is over, in a grid where cards have
// different heights: the card the pointer is inside wins outright,
// otherwise the nearest centre, so gaps and the space past the last
// page still land somewhere sensible instead of nowhere.
export function dropTarget(rects, x, y) {
  const inside = rects.findIndex((r) =>
    x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
  if (inside >= 0) return inside;
  let best = 0, near = Infinity;
  rects.forEach((r, i) => {
    const d = (x - (r.left + r.right) / 2) ** 2 + (y - (r.top + r.bottom) / 2) ** 2;
    if (d < near) { near = d; best = i; }
  });
  return best;
}

const num = (n) => String(Math.round(n * 100) / 100);

// images: [{ jpeg: Uint8Array, width, height, layout }]
export function buildPdf(images) {
  const encoder = new TextEncoder();
  const chunks = [];
  let length = 0;
  const push = (part) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const offsets = [0];
  const object = (id, body) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    if (Array.isArray(body)) body.forEach(push);
    else push(body);
    push("\nendobj\n");
  };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const pageIds = images.map((_, i) => 3 + i * 3);
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${pageIds.map((id) => id + " 0 R").join(" ")}] /Count ${images.length} >>`);
  images.forEach((image, i) => {
    const page = pageIds[i], content = page + 1, picture = page + 2;
    const { pageWidth, pageHeight, x, y, width, height } = image.layout;
    object(page,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pageWidth)} ${num(pageHeight)}] ` +
      `/Resources << /XObject << /Im${i} ${picture} 0 R >> >> /Contents ${content} 0 R >>`);
    const draw = `q ${num(width)} 0 0 ${num(height)} ${num(x)} ${num(y)} cm /Im${i} Do Q`;
    object(content, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    object(picture, [
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.jpeg.length} >>\nstream\n`,
      image.jpeg,
      "\nendstream",
    ]);
  });
  const xref = length;
  const count = 3 + images.length * 3;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++)
    push(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  return out;
}
