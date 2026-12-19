import Tray from "./Tray.jsx";
import { useState, useRef, useEffect } from "react";
import ReactCrop from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { RotateCcw, RotateCw, X, Download, Link2 } from "lucide-react";
import { FILE_LIMIT_MB } from "./export-options.js";
import { useErrorToast } from "./Toast.jsx";
import { BenchPrivacy, FileSheet, ToolHead } from "./Bench.jsx";
import { EmptyTable, Print } from "./LightTable.jsx";
import { formatBytes } from "./photos.js";
import "./image-editor.css";

const full = { unit: "%", x: 0, y: 0, width: 100, height: 100 };
const ratios = {
  Free: undefined,
  "1:1": 1,
  "4:5": 4 / 5,
  "16:9": 16 / 9,
  "9:16": 9 / 16,
};
function paint(canvas, img, turn, w, h, crop, flip) {
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(
    canvas.width / ((w * crop.width) / 100),
    canvas.height / ((h * crop.height) / 100),
  );
  ctx.translate(w * (0.5 - crop.x / 100), h * (0.5 - crop.y / 100));
  if (flip) ctx.scale(-1, 1);
  ctx.rotate((turn * Math.PI) / 2);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
}

export default function ImageEditor({ tool }) {
  const [quality, setQuality] = useState(93),
    [flip, setFlip] = useState(false);
  const picker = useRef(),
    preview = useRef();
  const [photo, setPhoto] = useState(null),
    [turn, rotate] = useState(0),
    [crop, setCrop] = useState(full),
    [shape, setShape] = useState("Free"),
    [width, setWidth] = useState(null),
    [format, setFormat] = useState("PNG"),
    [error, fail] = useState(""),
    [drag, setDrag] = useState(false),
    [saved, setSaved] = useState(null),
    [busy, setBusy] = useState(false);
  useErrorToast(error);

  const img = photo?.img,
    w = turn % 2 ? img?.height : img?.width,
    h = turn % 2 ? img?.width : img?.height;
  const [panel, setPanel] = useState(0),
    [useCrop, setUseCrop] = useState(true);
  const frame = useCrop ? crop : full;
  useEffect(() => setSaved(null), [quality, flip, turn, frame, width, format]);
  const sourceWidth = Math.max(1, Math.round((w * frame.width) / 100)),
    sourceHeight = Math.max(1, Math.round((h * frame.height) / 100));
  const outW = width ?? sourceWidth,
    outH = Math.max(1, Math.round((outW * sourceHeight) / sourceWidth));
  useEffect(() => () => img?.close(), [img]);
  useEffect(() => {
    if (!img) return;
    const canvas = preview.current,
      pw = panel ? Number(outW) || sourceWidth : w,
      ph = panel && outW ? outH : h,
      scale = Math.min(1, 1400 / pw, 1050 / ph);
    canvas.width = Math.max(1, Math.round(pw * scale));
    canvas.height = Math.max(1, Math.round(ph * scale));
    paint(canvas, img, turn, w, h, panel ? frame : full, flip);
  }, [img, turn, w, h, flip, panel, frame, outW, outH, sourceWidth]);
  function reset(next = 0) {
    rotate(next);
    setFlip(false);
    setQuality(93);
    setCrop(full);
    setWidth(null);
    setShape("Free");
    fail("");
  }
  function turnPhoto(right) {
    const clockwise = flip ? !right : right;
    rotate((turn + (clockwise ? 1 : 3)) % 4);
    const { x, y, width, height } = crop;
    setCrop({
      unit: "%",
      x: right ? 100 - y - height : y,
      y: right ? x : 100 - x - width,
      width: height,
      height: width,
    });
    setShape({ "16:9": "9:16", "9:16": "16:9", "1:1": "1:1" }[shape] ?? "Free");
    setWidth((widthValue) => (widthValue === null ? null : outH));
  }
  async function open(f) {
    if (!f || busy) return;
    if (
      !f.size ||
      f.size > FILE_LIMIT_MB * 1e6 ||
      !/^image\/(jpeg|png|webp)$/.test(f.type)
    )
      return fail("Choose a PNG, JPEG or WebP up to 500 MB.");
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(f);
      reset();
      setSaved(null);
      setPanel(0);
      setUseCrop(true);
      setPhoto({ img: bitmap, name: f.name });
      setFormat(f.type.split("/")[1].toUpperCase());
    } catch {
      fail(
        "This image could not be opened. Try a smaller image or another format.",
      );
    } finally {
      setBusy(false);
    }
  }
  function choose(key) {
    const r = ratios[key];
    const width = r ? Math.min(100, (100 * r * h) / w) : 100,
      height = r ? Math.min(100, (100 * w) / h / r) : 100;
    setShape(key);
    setCrop({
      unit: "%",
      width,
      height,
      x: (100 - width) / 2,
      y: (100 - height) / 2,
    });
    setWidth(null);
  }
  async function download() {
    setBusy(true);
    fail("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      if (format === "JPEG") {
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, outW, outH);
      }
      paint(canvas, img, turn, w, h, frame, flip);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/" + format.toLowerCase(), quality / 100),
      );
      if (!blob) throw Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        photo.name.replace(/\.[^.]+$/, "") +
        "-edited." +
        blob.type.split("/")[1];
      a.click();
      setSaved({
        name: a.download,
        detail: `saved · ${outW} × ${outH} · ${formatBytes(blob.size)}`,
      });
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch {
      fail("Unable to save this size. Reduce the width and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      <input
        type="file"
        hidden
        ref={picker}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          open(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {!photo ? (
        <button
          className={"dropzone " + (drag ? "drag" : "")}
          disabled={busy}
          onClick={() => picker.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            open(e.dataTransfer.files[0]);
          }}
        >
          <EmptyTable
            tool={tool}
            drag={drag}
            action={busy ? "Opening…" : "Choose image"}
            note="Crop with the frame, turn it, set the exact pixels. The original never leaves this device."
            formats="JPEG, PNG, WebP · up to 500 MB"
          />
        </button>
      ) : (
        <section className="desk">
          <div className="filebar">
            <span className="table-kicker">On the table</span>
            <strong>{photo.name}</strong>
            <small>
              {w} × {h}
            </small>
            <button
              aria-label="Remove image"
              disabled={busy}
              onClick={() => {
                reset();
                setPhoto(null);
              }}
            >
              <X />
            </button>
          </div>
          <div className="photo-work">
            <div className="photo-stage">
              <Print name={photo.name} detail={`${w} × ${h}`}>
                {panel ? (
                  <canvas ref={preview} aria-label="Export preview" />
                ) : (
                  <ReactCrop
                    crop={crop}
                    aspect={ratios[shape]}
                    disabled={busy}
                    keepSelection
                    ruleOfThirds
                    onChange={(_, c) => {
                      if (c.width && c.height) {
                        setCrop(c);
                        setWidth(null);
                      }
                    }}
                  >
                    <canvas ref={preview} aria-label="Photo crop preview" />
                  </ReactCrop>
                )}
              </Print>
            </div>
            <fieldset disabled={busy} className="controls">
              <Tray
                onSelect={(i) => {
                  setPanel(i);
                  if (i === 0 && !useCrop) {
                    setUseCrop(true);
                    setWidth(null);
                  }
                  if (i === 1 && panel === 0) {
                    setUseCrop(false);
                    setWidth(null);
                  }
                }}
                labels={["Crop", "Resize", "Export"]}
              >
                <>
                  <div className="choices">
                    <div>
                      {Object.keys(ratios).map((key) => (
                        <button
                          key={key}
                          aria-pressed={shape === key}
                          onClick={() => choose(key)}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="choices">
                    <div>
                      <button
                        aria-label="Rotate left"
                        onClick={() => turnPhoto(false)}
                      >
                        <RotateCcw size={17} /> Left
                      </button>
                      <button
                        aria-label="Rotate right"
                        onClick={() => turnPhoto(true)}
                      >
                        <RotateCw size={17} /> Right
                      </button>
                      <button
                        aria-pressed={flip}
                        onClick={() => {
                          setFlip(!flip);
                          setCrop({ ...crop, x: 100 - crop.x - crop.width });
                        }}
                      >
                        Flip
                      </button>
                      <button onClick={() => reset()}>Reset</button>
                    </div>
                  </div>
                  <small>
                    Drag a corner to crop. Drag inside the frame to move it.
                  </small>
                </>
                <>
                  {(crop.width < 100 || crop.height < 100) && (
                    <label>
                      <input
                        type="checkbox"
                        checked={useCrop}
                        onChange={(e) => {
                          setUseCrop(e.target.checked);
                          setWidth(null);
                        }}
                      />{" "}
                      Resize cropped area only
                    </label>
                  )}
                  <div className="pixels">
                    <label>
                      Width
                      <input
                        type="number"
                        min="1"
                        value={outW}
                        onChange={(e) => setWidth(e.target.value)}
                      />
                    </label>
                    <Link2 size={17} />
                    <label>
                      Height
                      <input
                        type="number"
                        min="1"
                        value={outW ? outH : ""}
                        onChange={(e) =>
                          setWidth(
                            e.target.value
                              ? Math.max(
                                  1,
                                  Math.round(
                                    (e.target.value * sourceWidth) /
                                      sourceHeight,
                                  ),
                                )
                              : "",
                          )
                        }
                      />
                    </label>
                  </div>
                  <div className="choices">
                    <div>
                      {[0.25, 0.5, 0.75, 1].map((n) => (
                        <button
                          key={n}
                          onClick={() =>
                            setWidth(Math.max(1, Math.round(sourceWidth * n)))
                          }
                        >
                          {n * 100}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <small>Pixels · Proportions locked</small>
                </>
                <>
                  <div className="choices">
                    <strong>Save as</strong>
                    <div>
                      {["JPEG", "PNG", "WEBP"].map((f) => (
                        <button
                          key={f}
                          aria-pressed={format === f}
                          onClick={() => setFormat(f)}
                        >
                          {f === "WEBP" ? "WebP" : f}
                        </button>
                      ))}
                    </div>
                  </div>
                  {format !== "PNG" && (
                    <label className="photo-quality">
                      Quality · {quality}%
                      <input
                        type="range"
                        min="25"
                        max="100"
                        value={quality}
                        onChange={(e) => setQuality(+e.target.value)}
                      />
                    </label>
                  )}
                  <small>
                    {outW} × {outH} px ·{" "}
                    {format === "JPEG"
                      ? "White background"
                      : "Transparency preserved"}
                  </small>
                </>
              </Tray>
              <button
                className="primary"
                disabled={
                  !(
                    outW > 0 &&
                    Number.isInteger(+outW) &&
                    outW * outH <= 64000000 &&
                    Math.max(outW, outH) <= 16384
                  )
                }
                onClick={download}
              >
                <Download size={18} />
                Download {format}
              </button>
              {outW * outH > 64000000 || Math.max(outW, outH) > 16384 ? (
                <small>
                  Use up to 64 megapixels and 16,384 pixels per side.
                </small>
              ) : null}
              {saved && <FileSheet name={saved.name} detail={saved.detail} />}
            </fieldset>
          </div>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      <BenchPrivacy>Your image stays on this device</BenchPrivacy>
    </main>
  );
}
