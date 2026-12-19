import Tray from "./Tray.jsx";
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
const targets = [0, 50, 100, 200, 500];
const edges = [0, 2560, 1920, 1280, 800, 640];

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
  const [compare, inspect] = useState(null);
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
    Promise.all(
      ["WebP", "AVIF"].map(async (f) => (await canWrite(f)) && f),
    ).then((found) => setWritable(["JPEG", "PNG", ...found.filter(Boolean)]));
  }, []);
  const offered = (
    compress ? ["JPEG", "WebP"] : ["PNG", "JPEG", "WebP", "AVIF"]
  ).filter((f) => writable.includes(f));
  const chosen = offered.includes(format) ? format : offered[0];

  async function add(files) {
    const room = MAX - items.length;
    const incoming = [...files];
    if (incoming.length > room)
      toast(
        `Twenty photos at a time. The first ${Math.max(room, 0)} were taken.`,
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
    if (opened.length) setItems((old) => [...old, ...opened].slice(0, MAX));
  }

  const batch = items.map((i) => i.key).join();
  const settings = JSON.stringify([
    batch,
    chosen,
    quality,
    target,
    edge,
    background,
  ]);
  // Results follow the settings: change a slider and the batch is written
  // again, one photo at a time so twenty large bitmaps never sit in memory
  // together. A newer change abandons the older run where it stands.
  useEffect(() => {
    if (!items.length) return;
    const mine = ++run.current;
    setSaved(null);
    setBusy(true);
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
            edge,
          );
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (chosen === "JPEG") {
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, width, height);
          }
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(bitmap, 0, 0, width, height);
          bitmap.close();
          const encode = async (q) => {
            if (run.current !== mine) throw Error("Superseded");
            const blob = await new Promise((r) =>
              canvas.toBlob(r, photoFormats[chosen].mime, q),
            );
            if (!blob || blob.type !== photoFormats[chosen].mime)
              throw Error("encode");
            return blob;
          };
          let blob,
            missed = false;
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
                  settings,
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
            toast(
              `${item.file.name} could not be written at this size. Try a smaller long edge.`,
            );
        }
      }
      if (run.current === mine) setBusy(false);
    }, 300);
    return () => {
      run.current++;
      clearTimeout(timer);
      setBusy(false);
    };
    // Items are read for their files; results written back must not loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const done = items.filter((i) => i.result?.settings === settings);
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
              <Tray
                labels={
                  compress
                    ? ["Quality", "Target", "Resize"]
                    : ["Format", "Resize"]
                }
              >
                <>
                  {choices(
                    compress ? "Save as" : "Convert to",
                    offered,
                    chosen,
                    setFormat,
                  )}
                  {photoFormats[chosen].lossy && !(compress && target) && (
                    <>
                      {compress &&
                        choices(
                          "Quality",
                          [60, 78, 90],
                          quality,
                          setQuality,
                          (v) =>
                            v === 60
                              ? "Smaller"
                              : v === 78
                                ? "Balanced"
                                : "Sharper",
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
                    <button className="sample" onClick={() => setTarget(0)}>
                      Under {target} KB · Switch to manual
                    </button>
                  )}

                  {!compress &&
                    chosen === "JPEG" &&
                    choices(
                      "Transparency",
                      ["white", "black"],
                      background,
                      setBackground,
                      (v) => (v === "white" ? "White" : "Black"),
                    )}
                  {chosen === "PNG" && (
                    <small>
                      Lossless with transparency. Choose JPEG or WebP for
                      smaller photos.
                    </small>
                  )}
                </>
                {compress && (
                  <>
                    {choices("Maximum size", targets, target, setTarget, (v) =>
                      v ? v + " KB" : "Off",
                    )}
                    <label className="field-pair">
                      Custom KB
                      <input
                        type="number"
                        className="text-field"
                        min="1"
                        max="100000"
                        placeholder="Off"
                        value={target || ""}
                        onChange={(e) =>
                          setTarget(
                            Math.max(
                              0,
                              Math.min(100000, Math.round(+e.target.value)),
                            ),
                          )
                        }
                      />
                    </label>
                    <small>
                      Quality adapts to each photo. If a target is missed,
                      reduce its dimensions under Resize.
                    </small>
                  </>
                )}
                <>
                  {choices("Long edge", edges, edge, setEdge, (v) =>
                    v ? v + " px" : "Original",
                  )}
                  <label className="field-pair">
                    Custom px
                    <input
                      className="text-field"
                      type="number"
                      min="1"
                      max="16384"
                      placeholder="Original"
                      value={edge || ""}
                      onChange={(e) =>
                        setEdge(
                          Math.max(
                            0,
                            Math.min(16384, Math.round(+e.target.value)),
                          ),
                        )
                      }
                    />
                  </label>
                  {compress &&
                    chosen === "JPEG" &&
                    choices(
                      "Transparency",
                      ["white", "black"],
                      background,
                      setBackground,
                      (v) => (v === "white" ? "White" : "Black"),
                    )}
                  <small>
                    Smaller photos keep their original size. Camera and location
                    data are removed.
                  </small>
                </>
              </Tray>
              <div className="photo-actions">
                <button
                  className="sample"
                  disabled={items.length >= MAX}
                  onClick={() => picker.current.click()}
                >
                  <Plus size={17} /> Add photos
                </button>
                <button
                  className="primary"
                  disabled={!done.length || busy || zipping !== null}
                  onClick={downloadAll}
                >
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
                      {item.width} × {item.height} ·{" "}
                      {formatBytes(item.file.size)}
                      {item.result?.settings === settings && (
                        <>
                          {" → "}
                          <b>{formatBytes(item.result.blob.size)}</b>
                          {item.result.width !== item.width &&
                            ` · ${item.result.width} × ${item.result.height}`}
                          {item.file.size < item.result.blob.size &&
                            " · larger than original"}
                          {item.file.size > item.result.blob.size &&
                            ` · ${savedPercent(item.file.size, item.result.blob.size)}% smaller`}
                          {item.result.missed && " · target not reached"}
                        </>
                      )}
                    </small>
                  </div>
                  <div className="photo-card-actions">
                    {item.result?.settings === settings && (
                      <button
                        className="compare-open"
                        onClick={() => inspect(item)}
                      >
                        Compare
                      </button>
                    )}
                    {item.result?.settings === settings && (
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
                      onClick={() => {
                        URL.revokeObjectURL(item.thumb);
                        if (item.result) URL.revokeObjectURL(item.result.url);
                        setItems((old) =>
                          old.filter((i) => i.key !== item.key),
                        );
                      }}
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
      {compare && <Comparison item={compare} close={() => inspect(null)} />}
      <BenchPrivacy>Your photos stay on this device</BenchPrivacy>
    </main>
  );
}

function Comparison({ item, close }) {
  const dialog = useRef();
  const [split, setSplit] = useState(50);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      className="compare-sheet"
      ref={dialog}
      aria-label="Compare images"
      onClose={close}
    >
      <div className="compare-caption">
        <strong>Before & after</strong>
        <button
          aria-label="Close comparison"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
      </div>
      <div className="compare-frame">
        <img src={item.thumb} alt="Original" />
        <img
          src={item.result.url}
          alt="Export"
          style={{ clipPath: "inset(0 0 0 " + split + "%)" }}
        />
        <span style={{ left: split + "%" }} />
        <input
          aria-label="Comparison divider"
          type="range"
          value={split}
          onChange={(e) => setSplit(+e.target.value)}
        />
      </div>
      <div className="compare-caption">
        <small>Original · {formatBytes(item.file.size)}</small>
        <small>
          {item.result.format} · {formatBytes(item.result.blob.size)}
        </small>
      </div>
    </dialog>
  );
}
