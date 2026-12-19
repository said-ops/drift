import Tray from "./Tray.jsx";
import { useEffect, useRef, useState } from "react";
import {
  Download,
  Eye,
  EyeOff,
  Images,
  RotateCcw,
  Undo2,
  X,
} from "lucide-react";
import { formatBytes, photoFormats, uniqueNames } from "./photos.js";
import {
  adjustments,
  blurRadius,
  filterString,
  grainCell,
  grainCells,
  noAdjustments,
  pixelCell,
  pixelGrid,
  presets,
  regionFrom,
  tintCast,
  warmthCast,
  wholeRegion,
} from "./effects.js";
import {
  Dropzone,
  Privacy,
  blobOf,
  choices,
  decode,
  save,
  slider,
} from "./ImageTools.jsx";
import { toast } from "./Toast.jsx";
import { FileSheet, ToolHead } from "./Bench.jsx";
import { Print } from "./LightTable.jsx";
import "./image-editor.css";

// Filters and blur. One draw per tool for preview and export, at
// different sizes, with every strength a share of the photo, so what
// was judged on screen is what is saved at full size.

// Canvas filters are missing from older Safari. Blur has a fallback;
// brightness and friends say so instead of silently doing nothing.
const filtersWork = () => {
  if (typeof document === "undefined") return true;
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.filter = "blur(2px)";
  return ctx.filter === "blur(2px)";
};

function usePhoto() {
  const [image, setImage] = useState(null);
  async function open(files) {
    const file = [...files][0];
    if (!file) return;
    if (!file.size || file.size > 500e6)
      return toast(`${file.name} is empty or over 500 MB.`);
    try {
      const bitmap = await decode(file);
      setImage((old) => {
        old?.bitmap.close();
        return { file, bitmap };
      });
    } catch {
      toast(
        `${file.name} could not be opened. This browser cannot decode it; HEIC photos usually need exporting as JPEG first.`,
      );
    }
  }
  return [image, open];
}

function sized(canvas, bitmap, most) {
  const scale = most
    ? Math.min(1, most / Math.max(bitmap.width, bitmap.height))
    : 1;
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  return canvas;
}

async function download(image, format, suffix, draw, setBusy, setSaved) {
  setBusy(true);
  try {
    const canvas = sized(document.createElement("canvas"), image.bitmap);
    draw(canvas);
    const blob = await blobOf(canvas, photoFormats[format].mime, 0.92);
    if (!blob) throw new Error("encode");
    const name = uniqueNames([image.file.name], format, suffix)[0];
    save(blob, name);
    setSaved({ name, detail: `saved · full size · ${formatBytes(blob.size)}` });
  } catch {
    toast(
      "That photo could not be written. A smaller photo may fit this device's memory.",
    );
  } finally {
    setBusy(false);
  }
}

const another = (picker) => (
  <button className="sample" onClick={() => picker.current.click()}>
    <Images size={16} /> Another photo
  </button>
);
const reopen = (picker, open) => (
  <input
    type="file"
    hidden
    ref={picker}
    accept="image/*"
    onChange={(e) => {
      open(e.target.files);
      e.target.value = "";
    }}
  />
);

/* ---------------- Filters and adjustments ---------------- */

const grainTiles = new Map();
function grainTile(cell) {
  if (grainTiles.has(cell)) return grainTiles.get(cell);
  const side = 256,
    small = document.createElement("canvas");
  small.width = small.height = side;
  const ctx = small.getContext("2d"),
    data = ctx.createImageData(side, side);
  grainCells(side * side).forEach((n, i) => {
    data.data.set([n, n, n, 255], i * 4);
  });
  ctx.putImageData(data, 0, 0);
  const tile = document.createElement("canvas");
  tile.width = tile.height = side * cell;
  const up = tile.getContext("2d");
  up.imageSmoothingEnabled = false;
  up.drawImage(small, 0, 0, tile.width, tile.height);
  grainTiles.set(cell, tile);
  return tile;
}

function drawAdjusted(canvas, bitmap, s, format) {
  const ctx = canvas.getContext("2d"),
    { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";
  ctx.filter = filterString(s);
  ctx.drawImage(bitmap, 0, 0, W, H);
  ctx.filter = "none";
  for (const cast of [warmthCast(s), tintCast(s)]) {
    if (!cast) continue;
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = cast.alpha;
    ctx.fillStyle = cast.colour;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (s.vignette) {
    const glow = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.38,
      W / 2,
      H / 2,
      Math.hypot(W, H) / 2,
    );
    glow.addColorStop(0, "rgba(0,0,0,0)");
    glow.addColorStop(1, `rgba(0,0,0,${(s.vignette / 100) * 0.78})`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  if (s.grain) {
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = (s.grain / 100) * 0.42;
    ctx.fillStyle = ctx.createPattern(
      grainTile(grainCell(Math.max(W, H))),
      "repeat",
    );
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  // The overlays would paint where the photo is transparent. The
  // photo's own shape comes back, then JPEG gets its white behind it.
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(bitmap, 0, 0, W, H);
  if (format === "JPEG") {
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = "source-over";
}

function Filters({ tool }) {
  const picker = useRef(),
    preview = useRef();
  const [image, open] = usePhoto();
  const [s, setS] = useState(noAdjustments),
    [format, setFormat] = useState("JPEG"),
    [comparing, setComparing] = useState(false),
    [thumbs, setThumbs] = useState([]),
    [saved, setSaved] = useState(null),
    [busy, setBusy] = useState(false),
    [canFilter] = useState(filtersWork);
  const set = (key) => (value) =>
    setS((old) => adjustments({ ...old, [key]: value }));
  useEffect(() => setSaved(null), [image, s, format]);

  useEffect(() => {
    if (!image || !preview.current) return;
    sized(preview.current, image.bitmap, 1100);
    drawAdjusted(
      preview.current,
      image.bitmap,
      comparing ? noAdjustments : s,
      format,
    );
  }, [image, s, format, comparing]);

  // Preset chips are the actual photo, drawn small by the same code.
  useEffect(() => {
    if (!image) return;
    setThumbs(
      presets.map(({ settings }) => {
        const canvas = sized(
          document.createElement("canvas"),
          image.bitmap,
          180,
        );
        drawAdjusted(canvas, image.bitmap, settings, "JPEG");
        return canvas.toDataURL("image/jpeg", 0.8);
      }),
    );
  }, [image]);

  const signed = (n) => (n > 0 ? "+" + n : String(n));
  const sliders = [
    ["Brightness", "brightness", -60, 60, signed],
    ["Contrast", "contrast", -60, 60, signed],
    ["Saturation", "saturation", -100, 100, signed],
    [
      "Warmth",
      "warmth",
      -100,
      100,
      (n) => (n === 0 ? "0" : n > 0 ? "warm " + n : "cool " + -n),
    ],
    ["Tint", "tint", -100, 100, signed],
    ["Vignette", "vignette", 0, 100, (n) => n + "%"],
    ["Grain", "grain", 0, 100, (n) => n + "%"],
  ];
  const adjusters = (list) =>
    list.map(([label, key, min, max, shown]) => (
      <div className="tune" key={key}>
        {slider(label, s[key], set(key), min, max, shown(s[key]))}
        <button
          className="reset-tone"
          aria-label={"Reset " + label}
          disabled={s[key] === noAdjustments[key]}
          onClick={() => set(key)(noAdjustments[key])}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    ));
  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      {!image ? (
        <Dropzone
          picker={picker}
          add={open}
          tool={tool}
          title="Choose a photo"
          note="Eight looks that only move the sliders, so anything can be pulled back afterwards."
          formats="full size out · no upload"
          multiple={false}
        />
      ) : (
        <section className="desk">
          {reopen(picker, open)}
          <div className="photo-work watermark-work">
            <div>
              <div className="photo-stage">
                <Print
                  name={image.file.name}
                  detail={`${image.bitmap.width} × ${image.bitmap.height}`}
                >
                  <canvas
                    ref={preview}
                    aria-label="Photo preview with your adjustments"
                  />
                </Print>
              </div>
              <small className="drag-hint">
                The preview is smaller; the download is full size, drawn the
                same way.
              </small>
              <div className="effect-actions">
                <button
                  className="sample"
                  aria-pressed={comparing}
                  onPointerDown={() => setComparing(true)}
                  onPointerUp={() => setComparing(false)}
                  onPointerLeave={() => setComparing(false)}
                  onPointerCancel={() => setComparing(false)}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") setComparing(true);
                  }}
                  onKeyUp={() => setComparing(false)}
                  onBlur={() => setComparing(false)}
                >
                  <Eye size={16} /> Hold original
                </button>
                <button className="sample" onClick={() => setS(noAdjustments)}>
                  <RotateCcw size={16} /> Reset
                </button>
              </div>
            </div>
            <fieldset className="controls">
              <Tray labels={["Looks", "Tone", "Effects", "Save"]}>
                <>
                  <div className="choices">
                    <div className="preset-grid">
                      {presets.map((preset, i) => (
                        <button
                          key={preset.name}
                          aria-pressed={
                            JSON.stringify(s) ===
                            JSON.stringify(preset.settings)
                          }
                          onClick={() => setS(preset.settings)}
                        >
                          {thumbs[i] && <img src={thumbs[i]} alt="" />}
                          <span>{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
                <>
                  {!canFilter && (
                    <small>
                      This browser has no canvas filters, so brightness,
                      contrast and saturation cannot be applied here. Warmth,
                      vignette and grain still work.
                    </small>
                  )}
                  {adjusters(sliders.slice(0, 3))}
                </>
                <>{adjusters(sliders.slice(3))}</>
                <>
                  {choices("Save as", ["JPEG", "PNG"], format, setFormat)}
                  <small>
                    A look is only slider positions, so tweak anything after
                    picking one. No sharpening or healing here, and metadata is
                    removed from the copy.
                  </small>
                </>
              </Tray>
              <div className="photo-actions">
                {another(picker)}
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    download(
                      image,
                      format,
                      "-edited",
                      (canvas) => drawAdjusted(canvas, image.bitmap, s, format),
                      setBusy,
                      setSaved,
                    )
                  }
                >
                  <Download size={18} /> {busy ? "Working…" : "Download photo"}
                </button>
              </div>
              {saved && <FileSheet name={saved.name} detail={saved.detail} />}
            </fieldset>
          </div>
        </section>
      )}
      <Privacy />
    </main>
  );
}

/* ---------------- Blur and pixelate ---------------- */

// The whole photo blurred once per radius, edges stretched outward
// first so a box at the border does not fade to transparent. Without
// canvas filters, shrinking and stretching back is the same idea.
function blurredCopy(bitmap, W, H, radius) {
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (!filtersWork()) {
    const k = Math.max(2, radius * 1.6),
      small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(W / k));
    small.height = Math.max(1, Math.round(H / k));
    small.getContext("2d").drawImage(bitmap, 0, 0, small.width, small.height);
    ctx.drawImage(small, 0, 0, W, H);
    return out;
  }
  const pad = Math.ceil(radius * 2) + 2,
    bw = bitmap.width,
    bh = bitmap.height;
  const padded = document.createElement("canvas");
  padded.width = W + pad * 2;
  padded.height = H + pad * 2;
  const p = padded.getContext("2d");
  p.imageSmoothingQuality = "high";
  p.drawImage(bitmap, pad, pad, W, H);
  p.drawImage(bitmap, 0, 0, 1, bh, 0, pad, pad, H);
  p.drawImage(bitmap, bw - 1, 0, 1, bh, pad + W, pad, pad, H);
  p.drawImage(bitmap, 0, 0, bw, 1, pad, 0, W, pad);
  p.drawImage(bitmap, 0, bh - 1, bw, 1, pad, pad + H, W, pad);
  for (const [sx, sy, x, y] of [
    [0, 0, 0, 0],
    [bw - 1, 0, pad + W, 0],
    [0, bh - 1, 0, pad + H],
    [bw - 1, bh - 1, pad + W, pad + H],
  ])
    p.drawImage(bitmap, sx, sy, 1, 1, x, y, pad, pad);
  ctx.filter = `blur(${radius}px)`;
  ctx.drawImage(padded, -pad, -pad);
  return out;
}

function drawCovered(canvas, bitmap, regions, format, outline) {
  const ctx = canvas.getContext("2d"),
    { width: W, height: H } = canvas;
  const longEdge = Math.max(W, H),
    blurred = new Map();
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, W, H);
  for (const region of regions) {
    const x = Math.round(region.x * W),
      y = Math.round(region.y * H);
    const w = Math.max(1, Math.round(region.w * W)),
      h = Math.max(1, Math.round(region.h * H));
    if (region.mode === "box") {
      ctx.fillStyle = "#000";
      ctx.fillRect(x, y, w, h);
    } else if (region.mode === "blur") {
      const radius =
        Math.round(blurRadius(region.strength, longEdge) * 10) / 10;
      if (!blurred.has(radius))
        blurred.set(radius, blurredCopy(bitmap, W, H, radius));
      // Clipping the already blurred photo keeps the box edge clean.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(blurred.get(radius), 0, 0);
      ctx.restore();
    } else {
      const { cols, rows } = pixelGrid(
        w,
        h,
        pixelCell(region.strength, longEdge),
      );
      const small = document.createElement("canvas");
      small.width = cols;
      small.height = rows;
      const down = small.getContext("2d");
      down.imageSmoothingQuality = "high";
      down.drawImage(
        bitmap,
        region.x * bitmap.width,
        region.y * bitmap.height,
        region.w * bitmap.width,
        region.h * bitmap.height,
        0,
        0,
        cols,
        rows,
      );
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, x, y, w, h);
      ctx.restore();
    }
  }
  if (format === "JPEG") {
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }
  // Preview only, never in the file: where the box being drawn ends.
  if (outline) {
    const x = outline.x * W,
      y = outline.y * H;
    ctx.lineWidth = Math.max(2, longEdge / 500);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "rgba(0,0,0,.8)";
    ctx.strokeRect(x, y, outline.w * W, outline.h * H);
    ctx.strokeStyle = "white";
    ctx.lineDashOffset = 7;
    ctx.strokeRect(x, y, outline.w * W, outline.h * H);
  }
}

const modeNames = { blur: "Blur", pixel: "Pixelate", box: "Black box" };

function Blur({ tool }) {
  const picker = useRef(),
    preview = useRef(),
    start = useRef(null);
  const [image, openPhoto] = usePhoto();
  const [mode, setMode] = useState("blur"),
    [strength, setStrengthState] = useState({ blur: 65, pixel: 65 }),
    [regions, setRegions] = useState([]),
    [whole, setWhole] = useState(false),
    [draft, setDraft] = useState(null),
    [format, setFormat] = useState("JPEG"),
    [saved, setSaved] = useState(null),
    [busy, setBusy] = useState(false);
  const open = (files) => {
    setRegions([]);
    setWhole(false);
    setSaved(null);
    openPhoto(files);
  };
  // One strength per kind, live on every box of that kind, so a face
  // that is still readable is one slider move from hidden.
  const setStrength = (value) => {
    setStrengthState((old) => ({ ...old, [mode]: value }));
    setRegions((old) =>
      old.map((r) => (r.mode === mode ? { ...r, strength: value } : r)),
    );
  };
  useEffect(() => setSaved(null), [regions, whole, format, mode, strength]);
  const shown = [
    ...(whole ? [wholeRegion(mode, strength[mode] || 65)] : []),
    ...regions,
    ...(draft ? [draft] : []),
  ];

  useEffect(() => {
    if (!image || !preview.current) return;
    sized(preview.current, image.bitmap, 1100);
    drawCovered(preview.current, image.bitmap, shown, format, draft);
  }, [image, regions, whole, mode, strength, draft, format]);

  const share = (e) => {
    const rect = preview.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  };
  const drawProps = {
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = share(e);
    },
    onPointerMove: (e) => {
      if (start.current)
        setDraft(
          regionFrom(start.current, share(e), mode, strength[mode] || 65),
        );
    },
    onPointerUp: (e) => {
      if (!start.current) return;
      const region = regionFrom(
        start.current,
        share(e),
        mode,
        strength[mode] || 65,
      );
      start.current = null;
      setDraft(null);
      if (region) setRegions((old) => [...old, region]);
    },
    onPointerCancel: () => {
      start.current = null;
      setDraft(null);
    },
  };
  const undo = () =>
    regions.length ? setRegions((old) => old.slice(0, -1)) : setWhole(false);

  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      {!image ? (
        <Dropzone
          picker={picker}
          add={open}
          tool={tool}
          title="Choose a photo"
          note="Drag boxes over faces, plates and document lines. Baked into the pixels, metadata removed."
          formats="faces, plates, documents · never uploaded"
          multiple={false}
        />
      ) : (
        <section className="desk">
          {reopen(picker, open)}
          <div className="photo-work watermark-work">
            <div>
              <div className="photo-stage">
                <Print
                  name={image.file.name}
                  detail={`${image.bitmap.width} × ${image.bitmap.height}`}
                >
                  <canvas
                    ref={preview}
                    {...drawProps}
                    className="cover-draw"
                    aria-label="Photo. Drag a box over anything that should not be readable."
                  />
                </Print>
              </div>
              <small className="drag-hint">
                Drag a box over a face, a plate or a line of a document. Draw as
                many as you need, in any mix.
              </small>
            </div>
            <fieldset className="controls">
              <Tray labels={["Cover", "Areas", "Save"]}>
                <>
                  <small>
                    Drag over a detail to cover it. Use black for private text.
                  </small>
                  {choices(
                    "Cover with",
                    ["blur", "pixel", "box"],
                    mode,
                    setMode,
                    (v) => modeNames[v],
                  )}
                  {mode !== "box" &&
                    slider(
                      "Strength",
                      strength[mode],
                      setStrength,
                      10,
                      100,
                      strength[mode] + "%",
                    )}
                  <div className="effect-actions">
                    <button
                      className="sample"
                      aria-pressed={whole}
                      onClick={() => setWhole(!whole)}
                    >
                      <EyeOff size={16} /> Whole photo
                    </button>
                    <button
                      className="sample"
                      disabled={!regions.length && !whole}
                      onClick={undo}
                    >
                      <Undo2 size={16} /> Undo
                    </button>
                  </div>
                </>
                <>
                  {(regions.length > 0 || whole) && (
                    <ul className="region-list">
                      {whole && (
                        <li>
                          Whole photo · {modeNames[mode]}
                          <button
                            aria-label="Remove whole photo cover"
                            onClick={() => setWhole(false)}
                          >
                            <X size={14} />
                          </button>
                        </li>
                      )}
                      {regions.map((region, i) => (
                        <li key={i}>
                          {modeNames[region.mode]} {i + 1}
                          <button
                            aria-label={`Remove ${modeNames[region.mode]} ${i + 1}`}
                            onClick={() =>
                              setRegions((old) => old.filter((_, j) => j !== i))
                            }
                          >
                            <X size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    className="sample"
                    disabled={!regions.length && !whole}
                    onClick={() => {
                      setRegions([]);
                      setWhole(false);
                    }}
                  >
                    Clear all areas
                  </button>
                  <small>
                    For sensitive details use solid black. Blur and pixels can
                    leave clues.
                  </small>
                </>
                <>{choices("Save as", ["JPEG", "PNG"], format, setFormat)}</>
              </Tray>
              <div className="photo-actions">
                {another(picker)}
                <button
                  className="primary"
                  disabled={busy || (!regions.length && !whole)}
                  onClick={() =>
                    download(
                      image,
                      format,
                      "-covered",
                      (canvas) =>
                        drawCovered(
                          canvas,
                          image.bitmap,
                          [
                            ...(whole
                              ? [wholeRegion(mode, strength[mode] || 65)]
                              : []),
                            ...regions,
                          ],
                          format,
                        ),
                      setBusy,
                      setSaved,
                    )
                  }
                >
                  <Download size={18} /> {busy ? "Working…" : "Download photo"}
                </button>
              </div>
              {saved && <FileSheet name={saved.name} detail={saved.detail} />}
            </fieldset>
          </div>
        </section>
      )}
      <Privacy />
    </main>
  );
}

export default function PhotoEffects({ tool }) {
  return tool.id === "filters" ? <Filters tool={tool} /> : <Blur tool={tool} />;
}
