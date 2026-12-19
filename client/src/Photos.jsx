import { useEffect, useRef, useState } from "react";
import { Download, Plus, X } from "lucide-react";
import {
  fitDimensions,
  formatBytes,
  photoFormats,
  qualityForTarget,
  savedPercent,
  uniqueNames,
} from "./photos.js";
import { toast } from "./Toast.jsx";
import { downloadZip } from "./zip.js";
import { BenchPrivacy, FileSheet, ToolHead } from "./Bench.jsx";
import { EmptyTable } from "./LightTable.jsx";
import "./image-editor.css";

// The batch photo tools. The image editor crops one photo; these take up
// to twenty and change only weight or format, in the browser's own image
// codecs. No engine to download: a canvas re-encode is the whole job,
// which is also why location and camera metadata never survive it.
const MAX = 20;
const targets = [0, 500, 200, 100];
const edges = [0, 2560, 1920, 1280, 800];

async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return createImageBitmap(file);
  }
}

// WebP and AVIF encoding are not everywhere, and a canvas that cannot
// write a format quietly writes PNG instead. Ask once, hide what lies.
async function canWrite(format) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2;
  const blob = await new Promise((r) =>
    canvas.toBlob(r, photoFormats[format].mime, 0.8),
  );
  return blob?.type === photoFormats[format].mime;
}

export default function Photos({ tool }) {
  const compress = tool.id === "photocompress";
  const picker = useRef(),
    run = useRef(0);
  const [items, setItems] = useState([]),
    [format, setFormat] = useState(compress ? "JPEG" : "PNG"),
    [quality, setQuality] = useState(78),
    [target, setTarget] = useState(0),
    [edge, setEdge] = useState(0),
    [background, setBackground] = useState("white"),
    [writable, setWritable] = useState(["JPEG", "PNG", "WebP"]),
    [busy, setBusy] = useState(false),
    [zipping, setZipping] = useState(null),
    [saved, setSaved] = useState(null),
    [drag, setDrag] = useState(false);

  useEffect(() => {
    Promise.all(["WebP", "AVIF"].map(async (f) => (await canWrite(f)) && f)).then(
      (found) => setWritable(["JPEG", "PNG", ...found.filter(Boolean)]),
    );
  }, []);
  const offered = (compress ? ["JPEG", "WebP"] : ["PNG", "JPEG", "WebP", "AVIF"])
    .filter((f) => writable.includes(f));
  const chosen = offered.includes(format) ? format : offered[0];

  async function add(files) {
    const room = MAX - items.length;
    const incoming = [...files];
    if (incoming.length > room)
      toast(`Twenty photos at a time. The first ${Math.max(room, 0)} were taken.`);
    const opened = [];
    for (const file of incoming.slice(0, Math.max(room, 0))) {
      if (!file.size || file.size > 100e6) {
        toast(`${file.name} is empty or over 100 MB, so it was skipped.`);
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
    if (opened.length) setItems((old) => [...old, ...opened].slice(0, MAX));
  }

  // Results follow the settings: change a slider and the batch is written
  // again, one photo at a time so twenty large bitmaps never sit in memory
  // together. A newer change abandons the older run where it stands.
  useEffect(() => {
    if (!items.length) return;
    const mine = ++run.current;
    const timer = setTimeout(async () => {
      setBusy(true);
      const names = uniqueNames(
        items.map((i) => i.file.name),
        chosen,
        compress ? "-compressed" : "",
      );
      for (const [index, item] of items.entries()) {
        if (run.current !== mine) return;
        try {
          const bitmap = await decode(item.file);
          const { width, height } = fitDimensions(
            bitmap.width,
            bitmap.height,
            compress ? edge : 0,
          );
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (chosen === "JPEG") {
            ctx.fillStyle = compress ? "white" : background;
            ctx.fillRect(0, 0, width, height);
          }
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(bitmap, 0, 0, width, height);
          bitmap.close();
          const encode = async (q) => {
            const blob = await new Promise((r) =>
              canvas.toBlob(r, photoFormats[chosen].mime, q),
            );
            if (!blob || blob.type !== photoFormats[chosen].mime)
              throw Error("encode");
            return blob;
          };
          let blob, missed = false;
          if (compress && target) {
            // Never grow a photo just because the target allows it.
            const found = await qualityForTarget(
              encode,
              Math.min(target * 1000, item.file.size),
            );
            blob = found.result;
            missed = blob.size > target * 1000;
          } else blob = await encode(quality / 100);
          if (run.current !== mine) return;
          setItems((old) =>
            old.map((i) => {
              if (i.key !== item.key) return i;
              if (i.result) URL.revokeObjectURL(i.result.url);
              return {
                ...i,
                result: {
                  blob,
                  url: URL.createObjectURL(blob),
                  name: names[index],
                  width,
                  height,
                  missed,
                  format: chosen,
                },
              };
            }),
          );
        } catch {
          if (run.current === mine)
            toast(`${item.file.name} could not be written at this size. Try a smaller long edge.`);
        }
      }
      if (run.current === mine) setBusy(false);
    }, 300);
    return () => clearTimeout(timer);
    // Items are read for their files; results written back must not loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((i) => i.key).join(), chosen, quality, target, edge, background]);

  const done = items.filter((i) => i.result?.format === chosen);
  const before = done.reduce((n, i) => n + i.file.size, 0),
    after = done.reduce((n, i) => n + i.result.blob.size, 0);
  // One zip, not twenty downloads and a permission prompt. A single
  // photo skips the wrapping and saves as itself.
  async function downloadAll() {
    if (done.length === 1) {
      const a = document.createElement("a");
      a.href = done[0].result.url;
      a.download = done[0].result.name;
      a.click();
      setSaved({ name: a.download, detail: `saved · ${formatBytes(after)}` });
      return;
    }
    setZipping(0);
    try {
      const name = compress
        ? "drift-compressed-photos.zip"
        : "drift-converted-photos.zip";
      await downloadZip(
        done.map((i) => ({ name: i.result.name, blob: i.result.blob })),
        name,
        setZipping,
      );
      setSaved({
        name,
        detail: `saved · ${done.length} photos · ${formatBytes(after)}`,
      });
    } catch (e) {
      toast(
        e instanceof Error && /over 4 GB/.test(e.message)
          ? e.message
          : "The zip could not be made. Download the photos individually instead.",
      );
    } finally {
      setZipping(null);
    }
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

  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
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
      {!items.length ? (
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
            kind="batch"
            action="Choose photos"
            note={
              compress
                ? "Up to twenty at once. Pick a quality or a target in kilobytes and watch every size change."
                : "Up to twenty at once, written as PNG, JPEG or WebP, with their names kept."
            }
            formats="JPEG, PNG, WebP and whatever else this browser opens"
          />
        </button>
      ) : (
        <section className="desk">
          <div className="filebar">
            <span className="table-kicker">On the table</span>
            <strong>
              {items.length} photo{items.length > 1 ? "s" : ""}
            </strong>
            {done.length > 0 && (
              <small>
                {formatBytes(before)} → {formatBytes(after)}
                {before > after && ` · ${savedPercent(before, after)}% smaller`}
              </small>
            )}
            <button
              aria-label="Remove all photos"
              onClick={() => {
                run.current++;
                items.forEach((i) => {
                  URL.revokeObjectURL(i.thumb);
                  if (i.result) URL.revokeObjectURL(i.result.url);
                });
                setItems([]);
                setBusy(false);
              }}
            >
              <X />
            </button>
          </div>
          <div className="photo-batch">
            <fieldset className="controls">
              {choices(compress ? "Save as" : "Convert to", offered, chosen, setFormat)}
              {compress &&
                choices("Target size", targets, target, setTarget, (v) =>
                  v ? `Under ${v} KB` : "Off",
                )}
              {photoFormats[chosen].lossy && !(compress && target) && (
                <>
                  {compress &&
                    choices("Quality", [60, 78, 90], quality, setQuality, (v) =>
                      v === 60 ? "Smaller" : v === 78 ? "Balanced" : "Sharper",
                    )}
                  <label className="photo-quality">
                    <span>
                      {compress ? "Fine tune" : "Quality"} · {quality}
                    </span>
                    <input
                      type="range"
                      min="25"
                      max="95"
                      value={quality}
                      aria-label="Quality"
                      onChange={(e) => setQuality(+e.target.value)}
                    />
                  </label>
                </>
              )}
              {compress && target > 0 && (
                <small>
                  Quality is searched per photo until it fits. A detailed
                  photo at full size may not reach it; that one is labelled,
                  and a smaller long edge usually gets there.
                </small>
              )}
              {compress &&
                choices("Long edge", edges, edge, setEdge, (v) =>
                  v ? v + " px" : "Original",
                )}
              {!compress && chosen === "JPEG" &&
                choices("Transparency becomes", ["white", "black"], background, setBackground, (v) =>
                  v === "white" ? "White" : "Black",
                )}
              <small>
                {compress
                  ? "JPEG fills transparency with white. WebP keeps it and usually weighs less."
                  : "PNG keeps every pixel and transparency. JPEG is smallest for photographs. Animated files keep their first frame."}{" "}
                Location and camera metadata are removed either way.
              </small>
              <div className="photo-actions">
                <button
                  className="sample"
                  disabled={items.length >= MAX}
                  onClick={() => picker.current.click()}
                >
                  <Plus size={17} /> Add photos
                </button>
                <button className="primary" disabled={!done.length || busy || zipping !== null} onClick={downloadAll}>
                  <Download size={18} />
                  {busy
                    ? "Working…"
                    : zipping !== null
                      ? `Zipping ${zipping}%…`
                      : done.length > 1
                        ? `Download all ${done.length} (.zip) · ${formatBytes(after)}`
                        : `Download ${chosen}`}
                </button>
              </div>
              {saved && <FileSheet name={saved.name} detail={saved.detail} />}
            </fieldset>
            <ul className="photo-list" aria-busy={busy}>
              {items.map((item) => (
                <li key={item.key}>
                  <img src={item.thumb} alt="" />
                  <div>
                    <strong title={item.file.name}>{item.file.name}</strong>
                    <small>
                      {item.width} × {item.height} · {formatBytes(item.file.size)}
                      {item.result?.format === chosen && (
                        <>
                          {" → "}
                          <b>{formatBytes(item.result.blob.size)}</b>
                          {item.result.width !== item.width &&
                            ` · ${item.result.width} × ${item.result.height}`}
                          {item.file.size > item.result.blob.size &&
                            ` · ${savedPercent(item.file.size, item.result.blob.size)}% smaller`}
                          {item.result.missed && " · target not reached"}
                        </>
                      )}
                    </small>
                  </div>
                  <div className="photo-card-actions">
                  {item.result?.format === chosen && (
                    <a
                      className="photo-save"
                      href={item.result.url}
                      download={item.result.name}
                      aria-label={"Download " + item.result.name}
                    >
                      <Download size={17} />
                    </a>
                  )}
                  <button
                    aria-label={"Remove " + item.file.name}
                    onClick={() =>
                      setItems((old) => old.filter((i) => i.key !== item.key))
                    }
                  >
                    <X size={17} />
                  </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <BenchPrivacy>Your photos stay on this device</BenchPrivacy>
    </main>
  );
}
