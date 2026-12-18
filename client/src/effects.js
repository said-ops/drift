// Pure maths for the filters and the blur tool: what a slider means,
// what a preset sets, and how big a blur or a pixel is as a share of
// the photo. Canvas work lives in PhotoEffects.jsx; everything here is
// decidable without a browser and tested, so the preview at 1100
// pixels and the export at full size agree by construction.

export const noAdjustments = {
  brightness: 0, contrast: 0, saturation: 0, warmth: 0, tint: 0,
  vignette: 0, grain: 0,
};

export const adjustmentRanges = {
  brightness: [-60, 60], contrast: [-60, 60], saturation: [-100, 100],
  warmth: [-100, 100], tint: [-100, 100], vignette: [0, 100], grain: [0, 100],
};

const clamp = (n, [low, high]) => Math.min(high, Math.max(low, Math.round(n || 0)));

// Any partial set of sliders, completed from zero and held inside the
// ranges the sliders actually offer.
export function adjustments(patch = {}) {
  const out = { ...noAdjustments };
  for (const key of Object.keys(noAdjustments))
    if (key in patch) out[key] = clamp(patch[key], adjustmentRanges[key]);
  return out;
}

// A preset is only slider positions, never a hidden pass, so picking
// one and then moving a slider is an ordinary edit and Reset is zero.
export const presets = [
  ["Vivid", { saturation: 45, contrast: 14, brightness: 4 }],
  ["Warm", { warmth: 55, saturation: 12, brightness: 3, contrast: 6 }],
  ["Cool", { warmth: -55, tint: -10, saturation: 8, contrast: 10 }],
  ["Mono", { saturation: -100, contrast: 12 }],
  ["Noir", { saturation: -100, contrast: 42, brightness: -8, vignette: 55, grain: 35 }],
  ["Faded", { saturation: -38, contrast: -24, brightness: 12, warmth: 18, grain: 22 }],
  ["Golden", { warmth: 78, saturation: 20, brightness: 6, contrast: 4, vignette: 28 }],
  ["Clean", { brightness: 8, contrast: 8, saturation: 10, warmth: -8 }],
].map(([name, patch]) => ({ name, settings: adjustments(patch) }));

// The part the browser's own filter does well. Warmth, tint, vignette
// and grain are extra passes in the component, because a hue rotation
// is not a white balance and sepia is not warmth.
export function filterString(s) {
  const part = (name, value) => `${name}(${+(1 + value / 100).toFixed(3)})`;
  return [
    part("brightness", s.brightness),
    part("contrast", s.contrast),
    part("saturate", s.saturation),
  ].join(" ");
}

// Warmth and tint as a colour laid over the photo in overlay blend:
// orange against blue, magenta against green, strength as opacity.
// Null at zero, so an untouched photo gets no pass at all.
export function castOf(value, positive, negative, most) {
  if (!value) return null;
  return {
    colour: value > 0 ? positive : negative,
    alpha: +((Math.abs(value) / 100) * most).toFixed(3),
  };
}
export const warmthCast = (s) => castOf(s.warmth, "#ff7a1a", "#2a6bff", 0.72);
export const tintCast = (s) => castOf(s.tint, "#ff3ac8", "#2ecc71", 0.36);

// Grain from a fixed seed, so the preview and the export are the same
// speckle rather than a new shuffle, and a cell sized from the photo,
// so full size grain is not four times finer than what was judged.
export function grainCells(count, seed = 0x64726966) {
  let state = seed >>> 0;
  return Array.from({ length: count }, () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state >>> 24;
  });
}
export const grainCell = (longEdge) => Math.max(1, Math.round(longEdge / 1100));

/* ---------------- Blur and pixelate ---------------- */

// A region is shares of the photo, whichever way it was dragged, held
// inside the picture. Too small to mean anything is not a region: a
// stray tap should not leave an invisible box in the list.
export function regionFrom(a, b, mode, strength) {
  const share = (n) => Math.min(1, Math.max(0, n));
  const x = share(Math.min(a.x, b.x)), y = share(Math.min(a.y, b.y));
  const w = share(Math.max(a.x, b.x)) - x, h = share(Math.max(a.y, b.y)) - y;
  if (w < 0.008 || h < 0.008) return null;
  return { x, y, w, h, mode, strength };
}
export const wholeRegion = (mode, strength) =>
  ({ x: 0, y: 0, w: 1, h: 1, mode, strength });

// Strength is a share of the long edge, never fixed pixels: the same
// 60 hides a face in the 1100 pixel preview and in a 4000 pixel
// export, instead of shrinking to a smudge at full size.
export const blurRadius = (strength, longEdge) =>
  Math.max(1, ((0.002 + (strength / 100) * 0.028) * longEdge));
export const pixelCell = (strength, longEdge) =>
  Math.max(2, ((0.004 + (strength / 100) * 0.046) * longEdge));

// How many blocks a pixelated region keeps. At least one each way, and
// never more blocks than pixels, so a small box at low strength still
// pixelates instead of copying itself.
export function pixelGrid(width, height, cell) {
  return {
    cols: Math.min(Math.max(1, Math.round(width)), Math.max(1, Math.round(width / cell))),
    rows: Math.min(Math.max(1, Math.round(height)), Math.max(1, Math.round(height / cell))),
  };
}
