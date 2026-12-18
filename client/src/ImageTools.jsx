import { useEffect, useRef, useState } from "react";
import {
  ChevronDown, ChevronUp, Copy, Download, FileText, Images, Pipette,
  Plus, ShieldCheck, Stamp, Upload, X,
} from "lucide-react";
import { formatBytes, photoFormats, uniqueNames } from "./photos.js";
import { watermarkBox, tileCentres, rgbToHex, hexToRgb, rgbToHsl, paletteFrom, shadesOf } from "./image-tools.js";
import { buildPdf, pageLayout } from "./pdf.js";
import { toast } from "./Toast.jsx";
import { downloadZip } from "./zip.js";
import "./image-editor.css";

// Watermark, image to PDF and the colour picker. Same promise as the
// other photo tools: the browser's own codecs, nothing uploaded, and
// metadata gone from anything written again.

async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return createImageBitmap(file);
  }
}
const blobOf = (canvas, mime, quality) =>
  new Promise((r) => canvas.toBlob(r, mime, quality));
function save(blob, name) {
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
      toast(`${max} photos at a time. The first ${Math.max(room, 0)} were taken.`);
    const opened = [];
    for (const file of incoming.slice(0, Math.max(room, 0))) {
      if (!file.size || file.size > 100e6) {
        toast(`${file.name} is empty or over 100 MB, so it was skipped.`);
        continue;
      }
      try {
        const bitmap = await decode(file);
        opened.push({
          key: crypto.randomUUID(), file,
          width: bitmap.width, height: bitmap.height,
          thumb: URL.createObjectURL(file),
        });
        bitmap.close();
      } catch {
        toast(`${file.name} could not be opened. This browser cannot decode it; HEIC photos usually need exporting as JPEG first.`);
      }
    }
    if (opened.length) setItems((old) => [...old, ...opened].slice(0, max));
    return opened;
  }
  return [items, setItems, add];
}
const choices = (label, values, value, set, labelOf = (v) => v) => (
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
const slider = (label, value, set, min, max, shown = value) => (
  <label className="photo-quality">
    <span>{label} · {shown}</span>
    <input type="range" min={min} max={max} value={value} aria-label={label}
      onChange={(e) => set(+e.target.value)} />
  </label>
);
function Dropzone({ picker, add, icon: Icon, title, small, multiple = true }) {
  const [drag, setDrag] = useState(false);
  return (
    <>
      <input type="file" hidden multiple={multiple} ref={picker} accept="image/*"
        onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <button className={"dropzone " + (drag ? "drag" : "")}
        onClick={() => picker.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
        <span className="stack"><Icon size={36} /></span>
        <span className="primary"><Upload size={18} /> {title}</span>
        <span>or drag and drop here</span>
        <small>{small}</small>
      </button>
    </>
  );
}
const Privacy = () => (
  <p className="privacy"><ShieldCheck size={18} /> Your photos stay on your device.</p>
);

/* ---------------- Watermark ---------------- */

// One draw for preview and export, so what is judged on screen is what
// is saved. Sizes are shares of the photo, never fixed pixels.
function drawMarked(canvas, bitmap, s, logo) {
  const ctx = canvas.getContext("2d");
  const { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  if (s.format === "JPEG") { ctx.fillStyle = "white"; ctx.fillRect(0, 0, W, H); }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, W, H);
  let w, h, paint;
  if (s.mode === "logo" && logo) {
    w = (s.scale / 100) * W;
    h = (w * logo.height) / logo.width;
    paint = () => ctx.drawImage(logo, -w / 2, -h / 2, w, h);
  } else {
    const size = Math.max(10, (s.size / 100) * Math.min(W, H));
    ctx.font = `700 ${size}px Manrope, system-ui, sans-serif`;
    w = ctx.measureText(s.text || " ").width;
    h = size;
    paint = () => {
      ctx.font = `700 ${size}px Manrope, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,.55)";
      ctx.shadowBlur = size * 0.12;
      ctx.shadowOffsetY = size * 0.04;
      ctx.fillStyle = s.color;
      ctx.fillText(s.text, 0, 0);
    };
  }
  ctx.save();
  ctx.globalAlpha = s.opacity / 100;
  const centres = s.tile
    ? tileCentres(W, H, w, h)
    : [(() => { const b = watermarkBox(W, H, w, h, s.position); return { x: b.x + w / 2, y: b.y + h / 2 }; })()];
  for (const c of centres) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(((s.tile ? s.rotation || -24 : s.rotation) * Math.PI) / 180);
    paint();
    ctx.restore();
  }
  ctx.restore();
}

function Watermark({ tool }) {
  const picker = useRef(), logoPicker = useRef(), preview = useRef();
  const [items, setItems, add] = useImages(20);
  const [selected, setSelected] = useState(0),
    [logo, setLogo] = useState(null),
    [busy, setBusy] = useState(false),
    [s, setS] = useState({
      mode: "text", text: "© Your name", size: 6, scale: 22, opacity: 70,
      color: "#ffffff", position: 8, tile: false, rotation: 0, format: "JPEG",
    });
  const set = (patch) => setS((old) => ({ ...old, ...patch }));
  const item = items[Math.min(selected, items.length - 1)];

  useEffect(() => {
    if (!item || !preview.current) return;
    let closed = false;
    decode(item.file).then((bitmap) => {
      if (closed || !preview.current) return bitmap.close();
      const scale = Math.min(1, 1100 / Math.max(bitmap.width, bitmap.height));
      preview.current.width = Math.round(bitmap.width * scale);
      preview.current.height = Math.round(bitmap.height * scale);
      drawMarked(preview.current, bitmap, s, logo?.bitmap);
      bitmap.close();
    }).catch(() => {});
    return () => { closed = true; };
  }, [item?.key, s, logo]);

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
    if (s.mode === "logo" && !logo) return toast("Choose a logo first, or switch to text.");
    if (s.mode === "text" && !s.text.trim()) return toast("Type the watermark text first.");
    setBusy(true);
    try {
      const names = uniqueNames(items.map((i) => i.file.name), s.format, "-watermarked");
      const files = [];
      for (const [i, one] of items.entries())
        files.push({ name: names[i], blob: await exported(one) });
      if (files.length === 1) save(files[0].blob, files[0].name);
      else await downloadZip(files, "drift-watermarked-photos.zip");
    } catch {
      toast("The watermark could not be written. Try fewer or smaller photos.");
    } finally { setBusy(false); }
  }
  return (
    <main className="editor">
      <h1>Watermark <em>images</em></h1>
      <p className="intro">{tool.intro}</p>
      {!items.length ? (
        <Dropzone picker={picker} add={add} icon={Stamp} title="Choose photos"
          small="Up to 20 photos · Text or your logo · No upload" />
      ) : (
        <section className="desk">
          <input type="file" hidden multiple ref={picker} accept="image/*"
            onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          <input type="file" hidden ref={logoPicker} accept="image/*"
            onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (!file) return;
              try { setLogo({ bitmap: await decode(file), name: file.name }); set({ mode: "logo" }); }
              catch { toast("That logo could not be opened. A PNG with transparency works best."); }
            }} />
          <div className="photo-work watermark-work">
            <div>
              <div className="photo-stage"><canvas ref={preview} aria-label="Watermark preview" /></div>
              <ul className="photo-thumbs">
                {items.map((one, i) => (
                  <li key={one.key}>
                    <button aria-pressed={i === selected} aria-label={"Preview " + one.file.name}
                      onClick={() => setSelected(i)}><img src={one.thumb} alt="" /></button>
                    <button className="thumb-x" aria-label={"Remove " + one.file.name}
                      onClick={() => { setItems((old) => old.filter((x) => x.key !== one.key)); setSelected(0); }}>
                      <X size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <fieldset className="controls">
              {choices("Watermark", ["text", "logo"], s.mode, (v) => set({ mode: v }),
                (v) => v === "text" ? "Text" : "Logo")}
              {s.mode === "text" ? (
                <>
                  <label className="photo-quality"><span>Text</span>
                    <input className="text-field" value={s.text} maxLength={80}
                      onChange={(e) => set({ text: e.target.value })} /></label>
                  {slider("Size", s.size, (v) => set({ size: v }), 3, 16, s.size + "%")}
                  <div className="colour-row">
                    <strong>Colour</strong>
                    {["#ffffff", "#000000"].map((c) => (
                      <button key={c} className="swatch" style={{ background: c }}
                        aria-label={c === "#ffffff" ? "White" : "Black"}
                        aria-pressed={s.color === c} onClick={() => set({ color: c })} />
                    ))}
                    <input type="color" value={s.color} aria-label="Custom colour"
                      onChange={(e) => set({ color: e.target.value })} />
                  </div>
                </>
              ) : (
                <>
                  <button className="sample" onClick={() => logoPicker.current.click()}>
                    <Upload size={17} /> {logo ? logo.name : "Choose a logo (PNG is best)"}
                  </button>
                  {slider("Logo width", s.scale, (v) => set({ scale: v }), 6, 60, s.scale + "%")}
                </>
              )}
              {slider("Opacity", s.opacity, (v) => set({ opacity: v }), 10, 100, s.opacity + "%")}
              {slider("Tilt", s.rotation, (v) => set({ rotation: v }), -45, 45, s.rotation + "°")}
              {choices("Repeat", [false, true], s.tile, (v) => set({ tile: v }),
                (v) => v ? "Tiled across" : "Once")}
              {!s.tile && (
                <div className="choices"><strong>Position</strong>
                  <div className="position-grid" role="group" aria-label="Watermark position">
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                      <button key={p} aria-pressed={s.position === p}
                        aria-label={["Top left","Top","Top right","Left","Centre","Right","Bottom left","Bottom","Bottom right"][p]}
                        onClick={() => set({ position: p })}><span /></button>
                    ))}
                  </div>
                </div>
              )}
              {choices("Save as", ["JPEG", "PNG"], s.format, (v) => set({ format: v }))}
              <small>The preview is the export, drawn by the same code. Metadata is removed from the copy.</small>
              <div className="photo-actions">
                <button className="sample" disabled={items.length >= 20} onClick={() => picker.current.click()}>
                  <Plus size={17} /> Add photos
                </button>
                <button className="primary" disabled={busy} onClick={downloadAll}>
                  <Download size={18} />
                  {busy ? "Working…" : items.length > 1 ? `Download all ${items.length} (.zip)` : "Download photo"}
                </button>
              </div>
            </fieldset>
          </div>
        </section>
      )}
      <Privacy />
    </main>
  );
}

/* ---------------- Image to PDF ---------------- */

function ImagePdf({ tool }) {
  const picker = useRef();
  const [items, setItems, add] = useImages(50);
  const [size, setSize] = useState("A4"),
    [orientation, setOrientation] = useState("auto"),
    [margin, setMargin] = useState(36),
    [quality, setQuality] = useState(88),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  useEffect(() => setResult(null), [items, size, orientation, margin, quality]);
  const move = (i, by) => setItems((old) => {
    const next = [...old], j = i + by;
    if (j < 0 || j >= next.length) return old;
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  async function make() {
    setBusy(true);
    try {
      const images = [];
      for (const one of items) {
        const bitmap = await decode(one.file);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const jpeg = new Uint8Array(await (await blobOf(canvas, "image/jpeg", quality / 100)).arrayBuffer());
        images.push({
          jpeg, width: canvas.width, height: canvas.height,
          layout: pageLayout(canvas.width, canvas.height, size, orientation, margin),
        });
      }
      const blob = new Blob([buildPdf(images)], { type: "application/pdf" });
      const name = items.length === 1
        ? items[0].file.name.replace(/\.[^.]+$/, "") + ".pdf" : "drift-photos.pdf";
      setResult({ blob, name });
      save(blob, name);
    } catch {
      toast("The PDF could not be made. Try fewer or smaller images.");
    } finally { setBusy(false); }
  }
  return (
    <main className="editor">
      <h1>Image to <em>PDF</em></h1>
      <p className="intro">{tool.intro}</p>
      {!items.length ? (
        <Dropzone picker={picker} add={add} icon={FileText} title="Choose images"
          small="Up to 50 images · One per page, in your order · No upload" />
      ) : (
        <section className="desk">
          <input type="file" hidden multiple ref={picker} accept="image/*"
            onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          <div className="photo-batch">
            <fieldset className="controls">
              {choices("Page", ["A4", "Letter", "Fit"], size, setSize,
                (v) => v === "Fit" ? "Fit image" : v)}
              {size !== "Fit" && choices("Orientation", ["auto", "portrait", "landscape"], orientation, setOrientation,
                (v) => v[0].toUpperCase() + v.slice(1))}
              {size !== "Fit" && choices("Margin", [0, 36, 72], margin, setMargin,
                (v) => v === 0 ? "None" : v === 36 ? "Small" : "Wide")}
              {slider("Photo quality", quality, setQuality, 50, 96)}
              <small>Photos are JPEG inside the PDF, so a screenshot with small text wants high quality. Text in a photo is not searchable, it is still a photo.</small>
              <div className="photo-actions">
                <button className="sample" disabled={items.length >= 50} onClick={() => picker.current.click()}>
                  <Plus size={17} /> Add images
                </button>
                <button className="primary" disabled={busy} onClick={make}>
                  <Download size={18} />
                  {busy ? "Making PDF…" : result ? `Download again · ${formatBytes(result.blob.size)}` : `Make PDF · ${items.length} page${items.length > 1 ? "s" : ""}`}
                </button>
              </div>
              {result && <small>{result.name} · {formatBytes(result.blob.size)}</small>}
            </fieldset>
            <ul className="photo-list">
              {items.map((one, i) => (
                <li key={one.key}>
                  <img src={one.thumb} alt="" />
                  <div><strong title={one.file.name}>{i + 1}. {one.file.name}</strong>
                    <small>{one.width} × {one.height} · {formatBytes(one.file.size)}</small></div>
                  <button aria-label={"Move " + one.file.name + " up"} disabled={!i} onClick={() => move(i, -1)}><ChevronUp size={17} /></button>
                  <button aria-label={"Move " + one.file.name + " down"} disabled={i === items.length - 1} onClick={() => move(i, 1)}><ChevronDown size={17} /></button>
                  <button aria-label={"Remove " + one.file.name}
                    onClick={() => setItems((old) => old.filter((x) => x.key !== one.key))}><X size={17} /></button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <Privacy />
    </main>
  );
}

/* ---------------- Colour picker ---------------- */

function ColourPicker({ tool }) {
  const picker = useRef(), canvas = useRef();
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
    setRecent((old) => [c, ...old.filter((o) => rgbToHex(o) !== rgbToHex(c))].slice(0, 12));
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
        c.getContext("2d", { willReadFrequently: true }).drawImage(bitmap, 0, 0, c.width, c.height);
        const small = document.createElement("canvas");
        const k = Math.min(1, 140 / Math.max(bitmap.width, bitmap.height));
        small.width = Math.max(1, Math.round(bitmap.width * k));
        small.height = Math.max(1, Math.round(bitmap.height * k));
        const ctx = small.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(bitmap, 0, 0, small.width, small.height);
        setPalette(paletteFrom(ctx.getImageData(0, 0, small.width, small.height).data, 8));
        bitmap.close();
      });
    } catch {
      toast(`${file.name} could not be opened. This browser cannot decode it; HEIC photos usually need exporting as JPEG first.`);
    }
  }
  function sample(e) {
    const c = canvas.current, rect = c.getBoundingClientRect();
    const x = Math.min(c.width - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * c.width)));
    const y = Math.min(c.height - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * c.height)));
    const [r, g, b] = c.getContext("2d", { willReadFrequently: true }).getImageData(x, y, 1, 1).data;
    return { r, g, b };
  }
  const hex = rgbToHex(color), hsl = rgbToHsl(color);
  const codes = [
    ["HEX", hex],
    ["RGB", `rgb(${color.r}, ${color.g}, ${color.b})`],
    ["HSL", `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
  ];
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast(text + " copied.", "success"); }
    catch { toast("Copying was refused by the browser. The code is on screen to type."); }
  };
  const swatches = (label, colours) => colours.length > 0 && (
    <div className="choices"><strong>{label}</strong>
      <div className="swatch-row">
        {colours.map((c, i) => (
          <button key={i} className="swatch big" style={{ background: rgbToHex(c) }}
            title={rgbToHex(c)} aria-label={rgbToHex(c)} onClick={() => pick(c)} />
        ))}
      </div>
    </div>
  );
  return (
    <main className="editor">
      <h1>Color <em>picker</em></h1>
      <p className="intro">{tool.intro}</p>
      {image && <input type="file" hidden ref={picker} accept="image/*"
        onChange={(e) => { open(e.target.files); e.target.value = ""; }} />}
      <section className="desk">
        <div className="photo-work colour-work">
          <div>
            {image ? (
              <>
                <div className="photo-stage colour-stage">
                  <canvas ref={canvas} aria-label="Click the image to pick a colour"
                    onClick={(e) => pick(sample(e))}
                    onPointerMove={(e) => setHover(sample(e))}
                    onPointerLeave={() => setHover(null)} />
                </div>
                <small>{image.name} · {image.width} × {image.height} · Click anywhere to pick{hover && ` · under the cursor ${rgbToHex(hover)}`}</small>
              </>
            ) : (
              <Dropzone picker={picker} add={open} icon={Pipette} title="Choose an image"
                small="Pick colours from it here · Nothing is uploaded" multiple={false} />
            )}
          </div>
          <fieldset className="controls">
            <div className="colour-hero" style={{ background: hex }}>
              <span>{hex}</span>
            </div>
            {codes.map(([label, text]) => (
              <div className="code-row" key={label}>
                <strong>{label}</strong><code>{text}</code>
                <button aria-label={"Copy " + label} onClick={() => copy(text)}><Copy size={16} /></button>
              </div>
            ))}
            <div className="colour-row">
              <strong>Adjust</strong>
              <input type="color" value={hex} aria-label="Adjust colour"
                onChange={(e) => { const c = hexToRgb(e.target.value); if (c) setColor(c); }} />
              {eyedropper && (
                <button className="sample" onClick={async () => {
                  try {
                    const { sRGBHex } = await new window.EyeDropper().open();
                    const c = hexToRgb(sRGBHex);
                    if (c) pick(c);
                  } catch { /* cancelled */ }
                }}><Pipette size={16} /> Pick from screen</button>
              )}
            </div>
            {image && <button className="sample" onClick={() => picker.current.click()}><Images size={16} /> Another image</button>}
            {swatches("Palette from the image", palette)}
            {swatches("Shades and tints", shadesOf(color))}
            {swatches("Recent", recent)}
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
