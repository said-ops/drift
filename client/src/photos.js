// Shared maths for the photo compressor and converter. The canvas work
// lives in Photos.jsx; everything that can be decided without a browser
// (sizes, scaling, names, the target-size search) lives here and is
// tested.

export const photoFormats = {
  JPEG: { mime: "image/jpeg", ext: "jpg", lossy: true },
  PNG: { mime: "image/png", ext: "png", lossy: false },
  WebP: { mime: "image/webp", ext: "webp", lossy: true },
  AVIF: { mime: "image/avif", ext: "avif", lossy: true },
};

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1000) return Math.round(bytes) + " B";
  if (bytes < 1e6) return (bytes / 1e3).toFixed(bytes < 1e5 ? 1 : 0) + " KB";
  return (bytes / 1e6).toFixed(bytes < 1e7 ? 2 : 1) + " MB";
}

// Scale the long edge down to max, never up, never to zero, shape kept.
export function fitDimensions(width, height, max) {
  const scale = max ? Math.min(1, max / Math.max(width, height)) : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function savedPercent(before, after) {
  if (!before) return 0;
  return Math.round((1 - after / before) * 100);
}

// The original name with the new extension, made unique inside the batch:
// holiday.jpg and holiday.png both becoming WebP must not save over
// each other. A name that is only an extension keeps a usable stem.
export function uniqueNames(names, format, suffix = "") {
  const used = new Set();
  return names.map((name) => {
    const stem =
      name.replace(/\.[^.]+$/, "").trim().replace(/[\\/:*?"<>|]+/g, "-") ||
      "photo";
    let candidate = stem + suffix + "." + photoFormats[format].ext;
    for (let n = 2; used.has(candidate.toLowerCase()); n++)
      candidate = stem + suffix + "-" + n + "." + photoFormats[format].ext;
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

// Find the best quality that fits a target size, by encoding. Canvas
// quality to bytes is not a formula, it depends on the photo, so the
// only honest way is to try: the top quality first, then the floor,
// then a short binary search between them. Returns the encoded result
// and whether the target was actually met, because a detailed photo at
// full size may never fit 100 KB and the page should say so rather than
// quietly hand back a bigger file.
export async function qualityForTarget(encode, target, min = 0.25, max = 0.95) {
  const top = await encode(max);
  if (top.size <= target) return { result: top, quality: max, reached: true };
  const floor = await encode(min);
  if (floor.size > target)
    return { result: floor, quality: min, reached: false };
  let low = min,
    high = max,
    best = { result: floor, quality: min, reached: true };
  for (let i = 0; i < 7; i++) {
    const quality = (low + high) / 2;
    const result = await encode(quality);
    if (result.size <= target) {
      best = { result, quality, reached: true };
      low = quality;
    } else high = quality;
  }
  return best;
}
