// Pure maths for the watermark and colour picker: where a mark sits,
// how a tiled mark repeats, and colour conversions. Canvas work lives
// in ImageTools.jsx; everything decidable without a browser is here.

// A single mark is dragged, not picked from a grid. Its centre is kept
// as a share of the photo, so one spot means the same place on every
// photo in a batch, whatever their sizes. Clamping keeps the whole
// mark on the picture; a mark wider than the photo can only centre.
export function markCentre(width, height, w, h, spot = { x: 0.5, y: 0.5 }) {
  const fit = (share, room, mark) =>
    mark >= room ? room / 2
    : Math.min(room - mark / 2, Math.max(mark / 2, share * room));
  return { x: fit(spot.x, width, w), y: fit(spot.y, height, h) };
}

// A dragged point in canvas pixels, back to a clamped share to store.
export function markSpot(x, y, width, height, w, h) {
  const c = markCentre(width, height, w, h, { x: x / width, y: y / height });
  return { x: c.x / width, y: c.y / height };
}

// Centres for a repeated mark. The grid starts off the edge so a rotated
// tile still covers the corners, and spacing follows the mark itself,
// so a bigger mark repeats fewer times rather than piling up.
export function tileCentres(width, height, w, h) {
  const stepX = Math.max(w * 1.7, width / 5),
    stepY = Math.max(h * 3.2, height / 5),
    centres = [];
  for (let y = -stepY / 2, row = 0; y < height + stepY; y += stepY, row++)
    for (let x = -stepX / 2 + (row % 2) * stepX / 2; x < width + stepX; x += stepX)
      centres.push({ x, y });
  return centres;
}

export const clampByte = (n) => Math.min(255, Math.max(0, Math.round(n)));

export function rgbToHex({ r, g, b }) {
  return (
    "#" +
    [r, g, b].map((n) => clampByte(n).toString(16).padStart(2, "0")).join("")
  ).toUpperCase();
}

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h =
    max === r ? (g - b) / d + (g < b ? 6 : 0)
    : max === g ? (b - r) / d + 2
    : (r - g) / d + 4;
  return { h: Math.round(h * 60) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

// A palette from raw RGBA pixels: bucket by the top four bits of each
// channel, average inside the bucket, then take the busiest buckets
// that are actually different colours. Transparent pixels do not vote.
export function paletteFrom(pixels, count = 8) {
  const buckets = new Map();
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const key = ((pixels[i] >> 4) << 8) | ((pixels[i + 1] >> 4) << 4) | (pixels[i + 2] >> 4);
    const b = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    b.r += pixels[i]; b.g += pixels[i + 1]; b.b += pixels[i + 2]; b.n++;
    buckets.set(key, b);
  }
  const ranked = [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .map((b) => ({ r: Math.round(b.r / b.n), g: Math.round(b.g / b.n), b: Math.round(b.b / b.n) }));
  const chosen = [];
  for (const c of ranked) {
    if (chosen.every((o) => Math.hypot(c.r - o.r, c.g - o.g, c.b - o.b) > 48))
      chosen.push(c);
    if (chosen.length === count) break;
  }
  // A nearly flat photo still deserves its few real colours.
  for (const c of ranked) {
    if (chosen.length === count) break;
    if (!chosen.some((o) => rgbToHex(o) === rgbToHex(c))) chosen.push(c);
  }
  return chosen;
}

// Tints toward white, shades toward black, the colour itself in middle.
export function shadesOf({ r, g, b }) {
  const mix = (target, t) => ({
    r: clampByte(r + (target - r) * t),
    g: clampByte(g + (target - g) * t),
    b: clampByte(b + (target - b) * t),
  });
  return [
    ...[0.8, 0.6, 0.4, 0.2].map((t) => mix(255, t)),
    { r, g, b },
    ...[0.2, 0.4, 0.6, 0.8].map((t) => mix(0, t)),
  ];
}
