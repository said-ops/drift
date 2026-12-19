import { floatPage } from "./pdf-drag.js";
import Tray from "./Tray.jsx";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  GripVertical,
  Images,
  Pipette,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { formatBytes, photoFormats, uniqueNames } from "./photos.js";
import {
  markCentre,
  markSpot,
  tileCentres,
  rgbToHex,
  hexToRgb,
  rgbToHsl,
  paletteFrom,
  shadesOf,
} from "./image-tools.js";
import {
  buildPdf,
  dropTarget,
  effectivePage,
  pageDiffers,
  pageLayout,
  rotatedSize,
} from "./pdf.js";
import { reorder } from "./export-options.js";
import { toast } from "./Toast.jsx";
import { downloadZip } from "./zip.js";
import { BenchPrivacy, FileSheet, ToolHead } from "./Bench.jsx";
import { EmptyTable, Print } from "./LightTable.jsx";
import "./image-editor.css";

// Watermark, image to PDF and the colour picker. Same promise as the
// other photo tools: the browser's own codecs, nothing uploaded, and
// metadata gone from anything written again.

export async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return createImageBitmap(file);
  }
}
export const blobOf = (canvas, mime, quality) =>
  new Promise((r) => canvas.toBlob(r, mime, quality));
export function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function useImages(max = 20) {
  const [items, setItems] = useState([]);
  async function add(files) {
    const room = max - items.length;
    const incoming = [...files];
    if (incoming.length > room)
      toast(
        `${max} photos at a time. The first ${Math.max(room, 0)} were taken.`,
      );
    const opened = [];
    for (const file of incoming.slice(0, Math.max(room, 0))) {
      if (!file.size || file.size > 500e6) {
        toast(`${file.name} is empty or over 500 MB, so it was skipped.`);
        continue;
      }
      try {
        const bitmap = await decode(file);
        opened.push({
          key: crypto.randomUUID(),
          file,
          width: bitmap.width,
          height: bitmap.height,
          thumb: URL.createObjectURL(file),
        });
        bitmap.close();
      } catch {
        toast(
          `${file.name} could not be opened. This browser cannot decode it; HEIC photos usually need exporting as JPEG first.`,
        );
      }
    }
    if (opened.length) setItems((old) => [...old, ...opened].slice(0, max));
    return opened;
  }
  return [items, setItems, add];
}
export const choices = (label, values, value, set, labelOf = (v) => v) => (
  <div className="choices">
    <strong>{label}</strong>
    <div>
      {values.map((v) => (
        <button key={v} aria-pressed={value === v} onClick={() => set(v)}>
          {labelOf(v)}
        </button>
      ))}
    </div>
  </div>
);
export const slider = (label, value, set, min, max, shown = value) => (
  <label className="photo-quality">
    <span>
      {label} · {shown}
    </span>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      aria-label={label}
      onChange={(e) => set(+e.target.value)}
    />
  </label>
);
export function Dropzone({
  picker,
  add,
  tool,
  title,
  note,
  formats,
  kind,
  multiple = true,
}) {
  const [drag, setDrag] = useState(false);
  return (
    <>
      <input
        type="file"
        hidden
        multiple={multiple}
        ref={picker}
        accept="image/*"
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        className={"dropzone " + (drag ? "drag" : "")}
        onClick={() => picker.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
      >
        <EmptyTable
          tool={tool}
          drag={drag}
          kind={kind}
          action={title}
          note={note}
          formats={formats}
        />
      </button>
    </>
  );
}
export const Privacy = () => (
  <BenchPrivacy>Your photos stay on this device</BenchPrivacy>
);

/* ---------------- Watermark ---------------- */

// One draw for preview and export, so what is judged on screen is what
// is saved. Sizes are shares of the photo, never fixed pixels.
function drawMarked(canvas, bitmap, s, logo) {
  const ctx = canvas.getContext("2d");
  const { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  if (s.format === "JPEG") {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, W, H);
  let w, h, paint;
  if (s.mode === "logo" && !logo) return null;
  if (s.mode === "logo" && logo) {
    w = (s.scale / 100) * W;
    h = (w * logo.height) / logo.width;
    paint = () => ctx.drawImage(logo, -w / 2, -h / 2, w, h);
  } else {
    const size = Math.max(10, (s.size / 100) * Math.min(W, H));
    const font = `700 ${size}px ${s.font === "Serif" ? "Georgia, serif" : s.font === "Mono" ? "monospace" : "Manrope Variable, sans-serif"}`;
    ctx.font = font;
    w = Math.min(W * 0.94, ctx.measureText(s.text || " ").width);
    h = size;
    paint = () => {
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,.55)";
      ctx.shadowBlur = size * 0.12;
      ctx.shadowOffsetY = size * 0.04;
      ctx.fillStyle = s.color;
      ctx.fillText(s.text, 0, 0, W * 0.94);
    };
  }
  ctx.save();
  ctx.globalAlpha = s.opacity / 100;
  const centres = s.tile
    ? tileCentres(W, H, w, h)
    : [markCentre(W, H, w, h, s.spot)];
  for (const c of centres) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate((s.rotation * Math.PI) / 180);
    paint();
    ctx.restore();
  }
  ctx.restore();
  // Where the single mark landed, so the preview can be grabbed.
  return s.tile ? null : { ...centres[0], w, h };
}

function Watermark({ tool }) {
  const picker = useRef(),
    logoPicker = useRef(),
    preview = useRef();
  const [items, setItems, add] = useImages(20);
  const [selected, setSelected] = useState(0),
    [logo, setLogo] = useState(null),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(null),
    [s, setS] = useState({
      mode: "text",
      font: "Sans",
      text: "© Your name",
      size: 6,
      scale: 22,
      opacity: 70,
      color: "#ffffff",
      spot: { x: 0.82, y: 0.9 },
      tile: false,
      rotation: 0,
      format: "JPEG",
    });
  const set = (patch) => {
    setSaved(null);
    setS((old) => ({ ...old, ...patch }));
  };
  useEffect(() => setSaved(null), [items]);
  const item = items[Math.min(selected, items.length - 1)];
  useEffect(() => () => logo?.bitmap.close(), [logo]);

  // The selected photo is decoded once and kept, so dragging the mark
  // redraws from memory instead of decoding the file on every move.
  const [shown, setShown] = useState(null);
  const mark = useRef(null),
    drag = useRef(null);
  useEffect(() => {
    if (!item) return;
    let live = true,
      bitmap;
    decode(item.file)
      .then((b) => {
        if (!live) return b.close();
        bitmap = b;
        setShown({ key: item.key, bitmap: b });
      })
      .catch(() => {});
    return () => {
      live = false;
      bitmap?.close();
    };
  }, [item?.key]);
  useEffect(() => {
    if (!shown || shown.key !== item?.key || !preview.current) return;
    const { bitmap } = shown;
    const scale = Math.min(1, 1100 / Math.max(bitmap.width, bitmap.height));
    preview.current.width = Math.round(bitmap.width * scale);
    preview.current.height = Math.round(bitmap.height * scale);
    mark.current = drawMarked(preview.current, bitmap, s, logo?.bitmap);
  }, [shown, s, logo]);

  // Press the mark and drag it, keeping hold of the part grabbed. Press
  // anywhere else and it comes to that spot, then follows. One gesture
  // for mouse and finger, and the stored spot is a share of the photo.
  const canvasPoint = (e) => {
    const c = preview.current,
      rect = c.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (c.width / rect.width),
      y: (e.clientY - rect.top) * (c.height / rect.height),
      perPixel: c.width / rect.width,
    };
  };
  const place = (x, y) => {
    const c = preview.current,
      m = mark.current;
    if (c && m) set({ spot: markSpot(x, y, c.width, c.height, m.w, m.h) });
  };
  const dragProps = s.tile
    ? {}
    : {
        onPointerDown: (e) => {
          const m = mark.current;
          if (!m) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const at = canvasPoint(e),
            pad = 28 * at.perPixel;
          const grabbed =
            Math.abs(at.x - m.x) <= m.w / 2 + pad &&
            Math.abs(at.y - m.y) <= m.h / 2 + pad;
          drag.current = grabbed
            ? { x: m.x - at.x, y: m.y - at.y }
            : { x: 0, y: 0 };
          place(at.x + drag.current.x, at.y + drag.current.y);
        },
        onPointerMove: (e) => {
          if (!drag.current) return;
          const at = canvasPoint(e);
          place(at.x + drag.current.x, at.y + drag.current.y);
        },
        onPointerUp: () => {
          drag.current = null;
        },
        onPointerCancel: () => {
          drag.current = null;
        },
        onKeyDown: (e) => {
          const step = e.shiftKey ? 0.05 : 0.01;
          const moves = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
          };
          const by = moves[e.key],
            c = preview.current;
          if (!by || !c) return;
          e.preventDefault();
          place((s.spot.x + by[0]) * c.width, (s.spot.y + by[1]) * c.height);
        },
      };

  async function exported(one) {
    const bitmap = await decode(one.file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    drawMarked(canvas, bitmap, s, logo?.bitmap);
    bitmap.close();
    return blobOf(canvas, photoFormats[s.format].mime, 0.92);
  }
  async function downloadAll() {
    if (s.mode === "logo" && !logo)
      return toast("Choose a logo first, or switch to text.");
    if (s.mode === "text" && !s.text.trim())
      return toast("Type the watermark text first.");
    setBusy(true);
    try {
      const names = uniqueNames(
        items.map((i) => i.file.name),
        s.format,
        "-watermarked",
      );
      const files = [];
      for (const [i, one] of items.entries())
        files.push({ name: names[i], blob: await exported(one) });
      if (files.length === 1) save(files[0].blob, files[0].name);
      else await downloadZip(files, "drift-watermarked-photos.zip");
      setSaved(
        files.length === 1
          ? {
              name: files[0].name,
              detail: `saved · ${formatBytes(files[0].blob.size)}`,
            }
          : {
              name: "drift-watermarked-photos.zip",
              detail: `saved · ${files.length} photos`,
            },
      );
    } catch {
      toast("The watermark could not be written. Try fewer or smaller photos.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      {!items.length ? (
        <Dropzone
          picker={picker}
          add={add}
          tool={tool}
          kind="batch"
          title="Choose photos"
          note="Your name or your logo, dragged where you want it, in the same place on every photo."
          formats="up to 20 photos · text or logo · no upload"
        />
      ) : (
        <section className="desk">
          <input
            type="file"
            hidden
            multiple
            ref={picker}
            accept="image/*"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            type="file"
            hidden
            ref={logoPicker}
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (!file) return;
              try {
                setLogo({ bitmap: await decode(file), name: file.name });
                set({ mode: "logo" });
              } catch {
                toast(
                  "That logo could not be opened. A PNG with transparency works best.",
                );
              }
            }}
          />
          <div className="photo-work watermark-work">
            <div>
              <div className="photo-stage">
                <Print
                  name={item?.file.name}
                  detail={item && `${item.width} × ${item.height}`}
                >
                  <canvas
                    ref={preview}
                    {...dragProps}
                    className={s.tile ? "" : "mark-drag"}
                    tabIndex={s.tile ? -1 : 0}
                    aria-label={
                      s.tile
                        ? "Watermark preview"
                        : "Watermark preview. Drag the watermark to move it, or use the arrow keys."
                    }
                  />
                </Print>
              </div>
              {!s.tile && (
                <small className="drag-hint">
                  Drag the watermark where you want it, or tap a spot and it
                  comes there. It keeps that place on every photo.
                </small>
              )}
              <ul className="photo-thumbs">
                {items.map((one, i) => (
                  <li key={one.key}>
                    <button
                      aria-pressed={i === selected}
                      aria-label={"Preview " + one.file.name}
                      onClick={() => setSelected(i)}
                    >
                      <img src={one.thumb} alt="" />
                    </button>
                    <button
                      className="thumb-x"
                      aria-label={"Remove " + one.file.name}
                      onClick={() => {
                        setItems((old) => old.filter((x) => x.key !== one.key));
                        setSelected(0);
                      }}
                    >
                      <X size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <fieldset className="controls">
              <Tray labels={["Mark", "Style", "Place", "Save"]}>
                <>
                  {choices(
                    "Watermark",
                    ["text", "logo"],
                    s.mode,
                    (v) => set({ mode: v }),
                    (v) => (v === "text" ? "Text" : "Logo"),
                  )}
                  {s.mode === "text" ? (
                    <>
                      <label className="photo-quality">
                        <span>Text</span>
                        <input
                          className="text-field"
                          value={s.text}
                          maxLength={80}
                          onChange={(e) => set({ text: e.target.value })}
                        />
                      </label>
                      {slider(
                        "Size",
                        s.size,
                        (v) => set({ size: v }),
                        3,
                        16,
                        s.size + "%",
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        className="sample"
                        onClick={() => logoPicker.current.click()}
                      >
                        <Upload size={17} />{" "}
                        {logo ? logo.name : "Choose a logo (PNG is best)"}
                      </button>
                      {slider(
                        "Logo width",
                        s.scale,
                        (v) => set({ scale: v }),
                        6,
                        60,
                        s.scale + "%",
                      )}
                    </>
                  )}
                </>
                <>
                  {s.mode === "text" &&
                    choices(
                      "Typeface",
                      ["Sans", "Serif", "Mono"],
                      s.font,
                      (v) => set({ font: v }),
                    )}
                  {slider(
                    "Opacity",
                    s.opacity,
                    (v) => set({ opacity: v }),
                    10,
                    100,
                    s.opacity + "%",
                  )}
                  {s.mode === "text" && (
                    <div className="colour-row">
                      <strong>Colour</strong>
                      {["#ffffff", "#000000"].map((c) => (
                        <button
                          key={c}
                          className="swatch"
                          style={{ background: c }}
                          aria-label={c === "#ffffff" ? "White" : "Black"}
                          aria-pressed={s.color === c}
                          onClick={() => set({ color: c })}
                        />
                      ))}
                      <input
                        type="color"
                        value={s.color}
                        aria-label="Custom colour"
                        onChange={(e) => set({ color: e.target.value })}
                      />
                    </div>
                  )}
                  {slider(
                    "Tilt",
                    s.rotation,
                    (v) => set({ rotation: v }),
                    -45,
                    45,
                    s.rotation + "°",
                  )}
                </>
                <>
                  {choices(
                    "Repeat",
                    [false, true],
                    s.tile,
                    (v) => set({ tile: v }),
                    (v) => (v ? "Tiled across" : "Once"),
                  )}
                  {!s.tile && (
                    <div className="anchors">
                      {["↖", "↑", "↗", "←", "•", "→", "↙", "↓", "↘"].map(
                        (icon, i) => {
                          const x = [0.1, 0.5, 0.9][i % 3],
                            y = [0.1, 0.5, 0.9][Math.floor(i / 3)];
                          return (
                            <button
                              key={i}
                              aria-label={
                                [
                                  "Top left",
                                  "Top",
                                  "Top right",
                                  "Left",
                                  "Centre",
                                  "Right",
                                  "Bottom left",
                                  "Bottom",
                                  "Bottom right",
                                ][i]
                              }
                              aria-pressed={s.spot.x === x && s.spot.y === y}
                              onClick={() => set({ spot: { x, y } })}
                            >
                              {icon}
                            </button>
                          );
                        },
                      )}
                    </div>
                  )}
                </>
                <>
                  {choices("Save as", ["JPEG", "PNG"], s.format, (v) =>
                    set({ format: v }),
                  )}
                  <small>
                    The preview is the export, drawn by the same code. Metadata
                    is removed from the copy.
                  </small>
                </>
              </Tray>
              <div className="photo-actions">
                <button
                  className="sample"
                  disabled={items.length >= 20}
                  onClick={() => picker.current.click()}
                >
                  <Plus size={17} /> Add photos
                </button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={downloadAll}
                >
                  <Download size={18} />
                  {busy
                    ? "Working…"
                    : items.length > 1
                      ? `Download all ${items.length} (.zip)`
                      : "Download photo"}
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

/* ---------------- Image to PDF ---------------- */

import { Numbering, OutputPreview } from "./PdfFinish.jsx";
import { finish } from "./pdf-finish.js";
function ImagePdf({ tool }) {
  const [numbers, setNumbers] = useState(null),
    [proof, preview] = useState(null);
  const picker = useRef();
  const [items, setItems, add] = useImages(50);
  // Batch defaults, and per page only what was changed for that page
  // (one.own). Keeping them apart is what stops a batch change wiping
  // a page edited by hand.
  const [filename, setFilename] = useState("");
  const [all, setAll] = useState({
      size: "A4",
      orientation: "auto",
      margin: 36,
    }),
    [chosen, setChosen] = useState(null),
    [quality, setQuality] = useState(88),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  useEffect(() => setResult(null), [items, all, quality, filename, numbers]);
  const at = items.findIndex((one) => one.key === chosen);
  const page = at >= 0 ? items[at] : null;
  const s = page ? effectivePage(all, page.own) : effectivePage(all);
  const set = (key) => (value) =>
    page
      ? setItems((old) =>
          old.map((one) =>
            one.key === page.key
              ? { ...one, own: { ...one.own, [key]: value } }
              : one,
          ),
        )
      : setAll((old) => ({ ...old, [key]: value }));
  const edited = items.filter((one) => pageDiffers(all, one.own)).length;
  const move = (i, by) =>
    setItems((old) => {
      const next = [...old],
        j = i + by;
      if (j < 0 || j >= next.length) return old;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  // Drag a page by its grip, mouse or finger; the arrows stay for
  // keyboard. Card places are taken once, in document coordinates,
  // so the lifted card's own transform and any scrolling mid-drag
  // cannot move the target out from under the pointer. Nothing is
  // reordered until the drop, so page numbers change once, cleanly,
  // and a page's own settings and selection travel with its key.
  const grid = useRef(),
    drag = useRef(null);
  const [held, setHeld] = useState(null);
  const dragged = useRef(false);
  const grip = (i) => ({
    onPointerDown: (e) => {
      if (busy || e.button > 0) return;
      dragged.current = false;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      floatPage(e, grid.current.children[i]);
      drag.current = {
        x: e.clientX,
        y: e.clientY,
        strip: grid.current.scrollLeft,
        rects: [...grid.current.children].map((card) => {
          const r = card.getBoundingClientRect();
          return {
            left: r.left + scrollX,
            right: r.right + scrollX,
            top: r.top + scrollY,
            bottom: r.bottom + scrollY,
          };
        }),
      };
      setHeld({ from: i, to: i });
    },
    onPointerMove: (e) => {
      if (!drag.current || held?.from !== i) return;
      if (
        Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) > 5
      )
        dragged.current = true;
      // Fifty pages do not fit a screen: nudge the page along when
      // the pointer rides an edge.
      const strip = grid.current;
      if (strip.scrollWidth > strip.clientWidth) {
        const bounds = strip.getBoundingClientRect();
        if (e.clientX < bounds.left + 32) strip.scrollLeft -= 12;
        else if (e.clientX > bounds.right - 32) strip.scrollLeft += 12;
      } else if (e.clientY < 130) scrollBy(0, -16);
      else if (e.clientY > innerHeight - 60) scrollBy(0, 16);
      const x = e.clientX + scrollX + strip.scrollLeft - drag.current.strip;
      setHeld({
        from: i,
        to: dropTarget(drag.current.rects, x, e.clientY + scrollY),
      });
    },
    onPointerUp: () => {
      if (!drag.current || held?.from !== i) return;
      drag.current = null;
      setItems((old) => reorder(old, held.from, held.to));
      setHeld(null);
    },
    onPointerCancel: () => {
      drag.current = null;
      setHeld(null);
    },
  });
  // This page's look for the whole document: the paper choices become
  // the defaults, turning and filling go on every page, nothing is
  // left over from an older edit.
  const applyToAll = () => {
    setAll({ size: s.size, orientation: s.orientation, margin: s.margin });
    const own = {
      ...(s.rotate && { rotate: s.rotate }),
      ...(s.fill && { fill: true }),
    };
    setItems((old) => old.map((one) => ({ ...one, own })));
  };
  async function make(view = false) {
    setBusy(true);
    try {
      const images = [];
      for (const one of items) {
        const mine = effectivePage(all, one.own);
        const bitmap = await decode(one.file);
        const turned = rotatedSize(bitmap.width, bitmap.height, mine.rotate);
        const layout = pageLayout(
          turned.width,
          turned.height,
          mine.size,
          mine.orientation,
          mine.margin,
          mine.fill,
        );
        // Turn first, then keep exactly the pixels the layout promised,
        // so a filled page crops here and not by a reader's mercy.
        const canvas = document.createElement("canvas");
        canvas.width = turned.width;
        canvas.height = turned.height;
        let ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((mine.rotate * Math.PI) / 180);
        ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
        bitmap.close();
        const crop = layout.crop;
        const out = document.createElement("canvas");
        out.width = Math.max(1, Math.round(crop.width));
        out.height = Math.max(1, Math.round(crop.height));
        ctx = out.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(
          canvas,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          0,
          0,
          out.width,
          out.height,
        );
        const jpeg = new Uint8Array(
          await (await blobOf(out, "image/jpeg", quality / 100)).arrayBuffer(),
        );
        images.push({ jpeg, width: out.width, height: out.height, layout });
      }
      let bytes = buildPdf(images);
      if (numbers) {
        const doc = await (await import("pdf-lib")).PDFDocument.load(bytes);
        await finish(doc, numbers);
        bytes = await doc.save();
      }
      const blob = new Blob([bytes], { type: "application/pdf" });
      const name = filename.trim()
        ? filename
            .trim()
            .replace(/\.pdf$/i, "")
            .replace(/[\\/:*?"<>|]/g, "-") + ".pdf"
        : items.length === 1
          ? items[0].file.name.replace(/\.[^.]+$/, "") + ".pdf"
          : "drift-photos.pdf";
      if (view) return preview([{ blob, name }]);
      setResult({ blob, name });
      save(blob, name);
    } catch {
      toast("The PDF could not be made. Try fewer or smaller images.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      {!items.length ? (
        <Dropzone
          picker={picker}
          add={add}
          tool={tool}
          kind="pages"
          title="Choose images"
          note="Up to fifty images, one per page. Drag the pages on the glass until the order is right."
          formats="A4, Letter or fit · no upload"
        />
      ) : (
        <section className="desk">
          <input
            type="file"
            hidden
            multiple
            ref={picker}
            accept="image/*"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="photo-batch">
            <fieldset className="controls pdf-settings">
              <div className="pdf-scope">
                <div>
                  <strong>{page ? `Page ${at + 1} only` : "All pages"}</strong>
                  <small>
                    {page
                      ? page.file.name
                      : edited
                        ? edited > 1
                          ? `${edited} pages keep their own settings.`
                          : "1 page keeps its own settings."
                        : "Tap a page to edit it separately."}
                  </small>
                </div>
                {page && (
                  <button className="sample" onClick={() => setChosen(null)}>
                    All pages
                  </button>
                )}
              </div>
              <Tray labels={["Layout", "Options", "Save"]}>
                <>
                  {choices(
                    "Page",
                    ["A4", "Letter", "Fit"],
                    s.size,
                    set("size"),
                    (v) => (v === "Fit" ? "Fit image" : v),
                  )}
                  {s.size !== "Fit" &&
                    choices(
                      "Orientation",
                      ["auto", "portrait", "landscape"],
                      s.orientation,
                      set("orientation"),
                      (v) => v[0].toUpperCase() + v.slice(1),
                    )}
                  {s.size !== "Fit" &&
                    choices(
                      "Margin",
                      [0, 36, 72],
                      s.margin,
                      set("margin"),
                      (v) => (v === 0 ? "None" : v === 36 ? "Small" : "Wide"),
                    )}
                </>
                <>
                  {page &&
                    s.size !== "Fit" &&
                    choices("Photo", [false, true], s.fill, set("fill"), (v) =>
                      v ? "Fill page" : "Whole photo",
                    )}
                  {page &&
                    choices(
                      "Turn image",
                      [0, 90, 180, 270],
                      s.rotate,
                      set("rotate"),
                      (v) => v + "°",
                    )}
                  {page && s.fill && s.size !== "Fit" && (
                    <small>
                      Fill covers the space inside the margin and crops the
                      overflow from the centre. Nothing is stretched.
                    </small>
                  )}
                  {page ? (
                    <div className="pdf-page-actions">
                      <button
                        className="sample"
                        onClick={() =>
                          setItems((old) =>
                            old.map((one) =>
                              one.key === page.key ? { ...one, own: {} } : one,
                            ),
                          )
                        }
                      >
                        Same as all pages
                      </button>
                      {items.length > 1 && (
                        <button className="sample" onClick={applyToAll}>
                          Apply to all
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {slider("Photo quality", quality, setQuality, 50, 96)}
                      <small>
                        Photos are JPEG inside the PDF, so a screenshot with
                        small text wants high quality. Text in a photo is not
                        searchable, it is still a photo.
                      </small>
                    </>
                  )}
                </>
                <>
                  <label className="photo-quality">
                    PDF name
                    <input
                      className="text-field"
                      value={filename}
                      placeholder="drift-photos"
                      maxLength={120}
                      onChange={(e) => setFilename(e.target.value)}
                    />
                  </label>
                  <small>
                    {items.length} pages · {quality}% JPEG quality
                  </small>
                </>
              </Tray>
              <Numbering value={numbers} set={setNumbers} />
              <button
                className="proof-btn"
                disabled={busy}
                onClick={() => make(true)}
              >
                Preview output
              </button>
              {proof && (
                <OutputPreview results={proof} close={() => preview(null)} />
              )}
              <div className="photo-actions">
                <button
                  className="sample"
                  disabled={items.length >= 50}
                  onClick={() => picker.current.click()}
                >
                  <Plus size={17} /> Add images
                </button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => make()}
                >
                  <Download size={18} />
                  {busy
                    ? "Making PDF…"
                    : result
                      ? `Download again · ${formatBytes(result.blob.size)}`
                      : `Make PDF · ${items.length} page${items.length > 1 ? "s" : ""}`}
                </button>
              </div>
              {result && (
                <FileSheet
                  name={result.name}
                  detail={`saved · ${items.length} page${items.length > 1 ? "s" : ""} · ${formatBytes(result.blob.size)}`}
                />
              )}
            </fieldset>
            <div className="pdf-preview">
              <strong>Page order</strong>
              {items.length > 1 && (
                <small className="pdf-drag-hint">
                  Drag a page to reorder it. Tap to edit.
                </small>
              )}
              <ul className="pdf-pages" ref={grid}>
                {items.map((one, i) => {
                  // The very layout the PDF writer is handed, in shares
                  // of the page, so the preview cannot promise a page
                  // the file does not keep. PDF y counts from the bottom.
                  const mine = effectivePage(all, one.own);
                  const turned = rotatedSize(
                    one.width,
                    one.height,
                    mine.rotate,
                  );
                  const L = pageLayout(
                    turned.width,
                    turned.height,
                    mine.size,
                    mine.orientation,
                    mine.margin,
                    mine.fill,
                  );
                  const share = (n, whole) => (n / whole) * 100 + "%";
                  // The picture element keeps the unturned sides and is
                  // turned around the centre of its place on the page,
                  // which is the same turn the export canvas makes.
                  const swap = mine.rotate % 180 !== 0;
                  const w = swap ? L.height : L.width,
                    h = swap ? L.width : L.height;
                  return (
                    <li
                      key={one.key}
                      className={
                        held?.from === i
                          ? "held"
                          : held?.to === i
                            ? "drop-on " + (held.from < i ? "after" : "before")
                            : ""
                      }
                    >
                      <button
                        type="button"
                        className="pdf-page"
                        {...(items.length > 1 ? grip(i) : {})}
                        onClickCapture={(e) => {
                          if (e.detail && dragged.current) {
                            e.stopPropagation();
                            dragged.current = false;
                          }
                        }}
                        aria-pressed={one.key === chosen}
                        aria-label={`Edit page ${i + 1}, ${one.file.name}`}
                        onClick={() =>
                          setChosen(one.key === chosen ? null : one.key)
                        }
                        style={{
                          aspectRatio: `${L.pageWidth} / ${L.pageHeight}`,
                        }}
                      >
                        <img
                          src={one.thumb}
                          alt=""
                          style={{
                            left: share(L.x + L.width / 2 - w / 2, L.pageWidth),
                            bottom: share(
                              L.y + L.height / 2 - h / 2,
                              L.pageHeight,
                            ),
                            width: share(w, L.pageWidth),
                            height: share(h, L.pageHeight),
                            transform: `rotate(${mine.rotate}deg)`,
                            objectFit:
                              mine.fill && mine.size !== "Fit"
                                ? "cover"
                                : "fill",
                          }}
                        />
                      </button>
                      {items.length > 1 && (
                        <button
                          type="button"
                          className="pdf-grip"
                          {...grip(i)}
                          aria-label={
                            "Drag " + one.file.name + " to a new place"
                          }
                          title="Drag to reorder"
                        >
                          <GripVertical size={17} />
                        </button>
                      )}
                      <div className="pdf-caption">
                        <strong>
                          Page {i + 1}
                          {pageDiffers(all, one.own) && (
                            <span className="pdf-own">Own settings</span>
                          )}
                        </strong>
                        <small title={one.file.name}>{one.file.name}</small>
                      </div>
                      <div className="pdf-tools">
                        <button
                          aria-label={"Move " + one.file.name + " earlier"}
                          disabled={!i}
                          onClick={() => move(i, -1)}
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          aria-label={"Move " + one.file.name + " later"}
                          disabled={i === items.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          <ChevronDown size={16} />
                        </button>
                        <button
                          aria-label={"Remove " + one.file.name}
                          onClick={() => {
                            if (one.key === chosen) setChosen(null);
                            setItems((old) =>
                              old.filter((x) => x.key !== one.key),
                            );
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}
      <Privacy />
    </main>
  );
}

/* ---------------- Colour picker ---------------- */

function ColourPicker({ tool }) {
  const picker = useRef(),
    canvas = useRef();
  const [image, setImage] = useState(null),
    [color, setColor] = useState({ r: 85, g: 73, b: 237 }),
    [hover, setHover] = useState(null),
    [recent, setRecent] = useState([]),
    [palette, setPalette] = useState([]),
    [eyedropper, setEyedropper] = useState(false);
  // After hydration only: the server cannot know this browser has one.
  useEffect(() => setEyedropper("EyeDropper" in window), []);
  const pick = (c) => {
    setColor(c);
    setRecent((old) =>
      [c, ...old.filter((o) => rgbToHex(o) !== rgbToHex(c))].slice(0, 12),
    );
  };
  async function open(files) {
    const file = [...files][0];
    if (!file) return;
    try {
      const bitmap = await decode(file);
      setImage({ name: file.name, width: bitmap.width, height: bitmap.height });
      requestAnimationFrame(() => {
        const c = canvas.current;
        if (!c) return;
        const scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
        c.width = Math.round(bitmap.width * scale);
        c.height = Math.round(bitmap.height * scale);
        c.getContext("2d", { willReadFrequently: true }).drawImage(
          bitmap,
          0,
          0,
          c.width,
          c.height,
        );
        const small = document.createElement("canvas");
        const k = Math.min(1, 140 / Math.max(bitmap.width, bitmap.height));
        small.width = Math.max(1, Math.round(bitmap.width * k));
        small.height = Math.max(1, Math.round(bitmap.height * k));
        const ctx = small.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(bitmap, 0, 0, small.width, small.height);
        setPalette(
          paletteFrom(
            ctx.getImageData(0, 0, small.width, small.height).data,
            8,
          ),
        );
        bitmap.close();
      });
    } catch {
      toast(
        `${file.name} could not be opened. This browser cannot decode it; HEIC photos usually need exporting as JPEG first.`,
      );
    }
  }
  function sample(e) {
    const c = canvas.current,
      rect = c.getBoundingClientRect();
    const x = Math.min(
      c.width - 1,
      Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * c.width)),
    );
    const y = Math.min(
      c.height - 1,
      Math.max(
        0,
        Math.floor(((e.clientY - rect.top) / rect.height) * c.height),
      ),
    );
    const [r, g, b] = c
      .getContext("2d", { willReadFrequently: true })
      .getImageData(x, y, 1, 1).data;
    return { r, g, b };
  }
  const hex = rgbToHex(color),
    hsl = rgbToHsl(color);
  const codes = [
    ["HEX", hex],
    ["RGB", `rgb(${color.r}, ${color.g}, ${color.b})`],
    ["HSL", `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
  ];
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(text + " copied.", "success");
    } catch {
      toast(
        "Copying was refused by the browser. The code is on screen to type.",
      );
    }
  };
  const swatches = (label, colours) =>
    colours.length > 0 && (
      <div className="choices">
        <strong>{label}</strong>
        <div className="swatch-row">
          {colours.map((c, i) => (
            <button
              key={i}
              className="swatch big"
              style={{ background: rgbToHex(c) }}
              title={rgbToHex(c)}
              aria-label={rgbToHex(c)}
              onClick={() => pick(c)}
            />
          ))}
        </div>
      </div>
    );
  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      {image && (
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
      )}
      <section className="desk">
        <div className="photo-work colour-work">
          <div>
            {image ? (
              <>
                <div className="photo-stage colour-stage">
                  <Print
                    name={image.name}
                    detail={`${image.width} × ${image.height}`}
                  >
                    <canvas
                      ref={canvas}
                      aria-label="Click the image to pick a colour"

                      onPointerMove={(e) => {
                        const c = sample(e);
                        setHover(c);
                        if (e.buttons === 1) setColor(c);
                      }}
                      onPointerDown={(e) =>
                        e.currentTarget.setPointerCapture(e.pointerId)
                      }
                      onPointerUp={(e) => pick(sample(e))}
                      style={{ touchAction: "none" }}
                      onPointerLeave={() => setHover(null)}
                    />
                  </Print>
                </div>
                <small className="drag-hint">
                  Tap to sample a colour
                  {hover && ` · under the cursor ${rgbToHex(hover)}`}
                </small>
              </>
            ) : (
              <Dropzone
                picker={picker}
                add={open}
                tool={tool}
                kind="colour"
                title="Choose an image"
                note="Click any pixel for its exact code. No image yet? The colour card beside this already works."
                formats="nothing is uploaded"
                multiple={false}
              />
            )}
          </div>
          <fieldset className="controls">
            <div className="colour-hero" style={{ background: hex }}>
              <span>{hex}</span>
            </div>
            <Tray labels={["Codes", "Palette", "History"]} ready={!!image}>
              <>
                {codes.map(([label, text]) => (
                  <div className="code-row" key={label}>
                    <strong>{label}</strong>
                    {label === "HEX" ? (
                      <input
                        className="hex-entry"
                        key={hex}
                        aria-label="HEX value"
                        defaultValue={text}
                        maxLength={7}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.target.blur();
                        }}
                        onBlur={(e) => {
                          const c = hexToRgb(e.target.value);
                          if (c) pick(c);
                          else {
                            e.target.value = hex;
                            toast("Enter six hex digits, for example #5549ED.");
                          }
                        }}
                      />
                    ) : (
                      <code>{text}</code>
                    )}
                    <button
                      aria-label={"Copy " + label}
                      onClick={() => copy(text)}
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                ))}
                <div className="colour-row">
                  <strong>Adjust</strong>
                  <input
                    type="color"
                    value={hex}
                    aria-label="Adjust colour"
                    onChange={(e) => {
                      const c = hexToRgb(e.target.value);
                      if (c) setColor(c);
                    }}
                  />
                  {eyedropper && (
                    <button
                      className="sample screen-pick"
                      onClick={async () => {
                        try {
                          const { sRGBHex } =
                            await new window.EyeDropper().open();
                          const c = hexToRgb(sRGBHex);
                          if (c) pick(c);
                        } catch {
                          /* cancelled */
                        }
                      }}
                    >
                      <Pipette size={16} /> Pick from screen
                    </button>
                  )}
                </div>
                {image && (
                  <button
                    className="sample"
                    onClick={() => picker.current.click()}
                  >
                    <Images size={16} /> Another image
                  </button>
                )}
              </>
              <>
                {palette.length > 0 && (
                  <button
                    className="sample"
                    onClick={() =>
                      copy(palette.map((c) => rgbToHex(c)).join(", "))
                    }
                  >
                    Copy palette
                  </button>
                )}
                {swatches("Palette from the image", palette)}
                {swatches("Shades and tints", shadesOf(color))}
              </>
              <>
                {!recent.length ? (
                  <small>Pick a colour to start your history.</small>
                ) : (
                  <button className="sample" onClick={() => setRecent([])}>
                    Clear history
                  </button>
                )}
                {swatches("Recent", recent)}
              </>
            </Tray>
          </fieldset>
        </div>
      </section>
      <Privacy />
    </main>
  );
}

export default function ImageTools({ tool }) {
  if (tool.id === "watermark") return <Watermark tool={tool} />;
  if (tool.id === "imagepdf") return <ImagePdf tool={tool} />;
  return <ColourPicker tool={tool} />;
}
