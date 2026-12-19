import { useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { PdfScroll } from "./LiveWatermark.jsx";
import { openJpg } from "./pdf-pages.js";

export function Numbering({ value, set }) {
  const field = (key, label, options) => (
    <label>
      {label}
      <select
        value={value[key]}
        onChange={(e) => set({ ...value, [key]: e.target.value })}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="folio">
      <label className="tick">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) =>
            set(
              e.target.checked
                ? { align: "Center", edge: "Bottom", start: 1, total: false }
                : null,
            )
          }
        />
        Number pages
      </label>
      {value && (
        <div className="folio-options">
          {field("edge", "Position", ["Bottom", "Top"])}
          {field("align", "Alignment", ["Left", "Center", "Right"])}
          <label>
            Start at
            <input
              type="number"
              min={1}
              max={99999}
              value={value.start}
              onChange={(e) => set({ ...value, start: e.target.value })}
              onBlur={() =>
                set({
                  ...value,
                  start: Math.min(
                    99999,
                    Math.max(1, Math.floor(+value.start) || 1),
                  ),
                })
              }
            />
          </label>
          <label className="tick">
            <input
              type="checkbox"
              checked={value.total}
              onChange={(e) => set({ ...value, total: e.target.checked })}
            />
            Show last number
          </label>
        </div>
      )}
    </div>
  );
}
export function Stamp({ value, set }) {
  const update = (key, v) => set({ ...value, [key]: v });
  return (
    <div className="folio">
      <div className="choices">
        <div>
          <button
            aria-pressed={!value.logoMode}
            onClick={() => set({ ...value, logo: null, logoMode: false })}
          >
            Text
          </button>
          <button
            aria-pressed={!!value.logoMode}
            onClick={() => update("logoMode", true)}
          >
            Logo
          </button>
        </div>
      </div>
      {value.logoMode ? (
        <label>
          PNG or JPG logo
          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => update("logo", e.target.files[0])}
          />
        </label>
      ) : (
        <label>
          Watermark text
          <input
            type="text"
            maxLength={90}
            value={value.text}
            onChange={(e) => update("text", e.target.value)}
          />
        </label>
      )}
      <label className="tick">
        <input
          type="checkbox"
          checked={!!value.repeat}
          onChange={(e) => update("repeat", e.target.checked)}
        />
        Repeat across page
      </label>
      <div className="folio-options">
        {!value.logoMode && (
          <label>
            Text color
            <input
              type="color"
              value={value.color}
              onChange={(e) => update("color", e.target.value)}
            />
          </label>
        )}
        {value.repeat ? (
          <label>
            Density
            <select
              value={value.columns || 3}
              onChange={(e) => update("columns", Number(e.target.value))}
            >
              <option value={2}>Sparse</option>
              <option value={3}>Medium</option>
              <option value={5}>Dense</option>
            </select>
          </label>
        ) : (
          <label>
            Position
            <select
              value={value.position}
              onChange={(e) => update("position", e.target.value)}
            >
              {["Center", "Top", "Bottom"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        )}
        <div className="stamp-sliders">
          {["size", "opacity", "angle"].map((k) => (
            <label key={k}>
              {k[0].toUpperCase() + k.slice(1)} · {value[k]}
              {k === "angle" ? "°" : "%"}
              <input
                type="range"
                min={k === "angle" ? -90 : 5}
                max={k === "opacity" ? 100 : 90}
                value={value[k]}
                onChange={(e) => update(k, +e.target.value)}
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
export function OutputPreview({ results, close }) {
  const ref = useRef(),
    [zoom, setZoom] = useState(false),
    [file, choose] = useState(0),
    [source, load] = useState(null);
  const item = results[file];
  useEffect(() => {
    ref.current.showModal();
  }, []);
  useEffect(() => {
    let gone = false,
      doc,
      url;
    load(null);
    async function render() {
      const blob = item.render ? await item.render() : item.blob;
      if (gone) return;
      if (blob.type === "application/pdf") {
        url = URL.createObjectURL(blob);
        doc = await openJpg(blob);
        if (gone) doc.destroy();
        else load({ doc, url });
      } else {
        url = URL.createObjectURL(blob);
        load({ url });
      }
    }
    render().catch(() => {
      if (!gone) load({ error: true });
    });
    return () => {
      gone = true;
      doc?.destroy();
      if (url) URL.revokeObjectURL(url);
    };
  }, [item]);

  return (
    <div className="sheets">
      <dialog
        ref={ref}
        onClose={close}
        className="proof"
        aria-label="Output preview"
      >
        <div className="sheetline">
          <strong>{results[file].name}</strong>
          <button
            aria-label="Zoom preview"
            aria-pressed={zoom}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? "Fit" : "2×"}
          </button>
          <button
            aria-label="Close preview"
            onClick={() => ref.current.close()}
          >
            <X />
          </button>
        </div>
        {source?.doc ? (
          <PdfScroll key={file} doc={source.doc} zoom={zoom} />
        ) : (
          <div className={"bigpage" + (zoom ? " magnified" : "")}>
            {source?.url ? (
              <img src={source.url} alt="Export preview" />
            ) : source?.error ? (
              "Preview unavailable"
            ) : (
              "Rendering…"
            )}
          </div>
        )}
        <div className="sheetline">
          {results.length > 1 && (
            <>
              <button
                disabled={!file}
                aria-label="Previous file"
                onClick={() => choose(file - 1)}
              >
                <ChevronLeft />
              </button>
              <span>
                File {file + 1}/{results.length}
              </span>
              <button
                disabled={file === results.length - 1}
                aria-label="Next file"
                onClick={() => choose(file + 1)}
              >
                <ChevronRight />
              </button>
            </>
          )}
          {source?.doc && (
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              Open PDF ↗
            </a>
          )}
        </div>
      </dialog>
    </div>
  );
}
