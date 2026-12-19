import { useState, useRef, useEffect } from "react";
import {
  ChevronUp,
  ChevronDown,
  GripVertical,
  X,
  Download,
  Plus,
} from "lucide-react";
import { ToolHead } from "./Bench.jsx";
import { EmptyTable } from "./LightTable.jsx";
import { zipBlob } from "./zip.js";
import { ranges, openJpg, combine, jpg } from "./pdf-pages.js";
import "./pdf-tools.css";

export default function PdfTools({ tool }) {
  const merge = tool.id === "pdfmerge",
    images = tool.id === "pdfjpg";
  const [files, list] = useState([]),
    [busy, status] = useState(""),
    [error, warn] = useState(""),
    [range, select] = useState(""),
    [mode, choose] = useState("one"),
    [dpi, resolution] = useState(150),
    [quality, change] = useState(90),
    [drag, setDrag] = useState(false),
    [moving, move] = useState(null);
  const picker = useRef(),
    desk = useRef(),
    first = files[0],
    total = files.reduce((n, f) => n + f.count, 0);
  useEffect(
    () => () => {
      if (images) first?.doc.destroy();
    },
    [first, images],
  );
  useEffect(() => {
    if (first && matchMedia("(max-width:760px)").matches)
      desk.current?.scrollIntoView({ block: "start" });
  }, [!!first]);
  let groups = [],
    invalid = "";
  if (first && !merge)
    try {
      groups = ranges(range, total);
    } catch (e) {
      invalid = e.message;
    }
  const pages = groups.flat();
  async function add(input) {
    if (busy || !input.length) return;
    warn("");
    const incoming = Array.from(input);
    if (!merge && incoming.length > 1) return warn("Choose one PDF at a time.");
    if (
      incoming.reduce(
        (n, f) => n + f.size,
        files.reduce((n, f) => n + f.size, 0),
      ) > 500e6
    )
      return warn("Choose up to 500 MB in total.");
    const next = [...files];
    try {
      for (const file of incoming) {
        status("Opening " + file.name + "…");
        const doc = images
          ? await openJpg(file)
          : await (
              await import("pdf-lib")
            ).PDFDocument.load(await file.arrayBuffer());
        const count = images ? doc.numPages : doc.getPageCount();
        if (!count) throw Error();
        next.push({ name: file.name, count, doc });
      }
      list(next);
    } catch {
      warn("Could not open the PDF. Choose a valid, unlocked document.");
    } finally {
      status("");
    }
  }
  function reorder(from, to) {
    if (to < 0 || to >= files.length || to === from) return;
    const next = [...files];
    next.splice(to, 0, ...next.splice(from, 1));
    list(next);
  }
  async function save() {
    warn("");
    status("Preparing…");
    try {
      const base = first.name.replace(/\.pdf$/i, "") || "document";
      const results = [];
      if (merge)
        results.push({ name: "merged.pdf", blob: await combine(files) });
      else if (images) {
        for (const i of pages) {
          status("Rendering " + (results.length + 1) + " of " + pages.length);
          results.push({
            name:
              base +
              "-page-" +
              String(i + 1).padStart(String(total).length, "0") +
              ".jpg",
            blob: await jpg(first.doc, i, dpi, quality),
          });
        }
      } else {
        const batches =
          mode === "one"
            ? [pages]
            : mode === "each"
              ? pages.map((i) => [i])
              : groups;
        for (const batch of batches) {
          status(
            "Extracting " + (results.length + 1) + " of " + batches.length,
          );
          results.push({
            name:
              base +
              "-" +
              (mode === "one" ? "extracted" : "part-" + (results.length + 1)) +
              ".pdf",
            blob: await combine([{ doc: first.doc, pages: batch }]),
          });
        }
      }
      status("Saving…");
      const result =
        results.length === 1
          ? results[0]
          : {
              name: base + "-" + (images ? "images" : "pages") + ".zip",
              blob: await zipBlob(results),
            };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(result.blob);
      a.download = result.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch {
      warn("Export failed. Try fewer pages or smaller documents.");
    } finally {
      status("");
    }
  }
  const drop = {
    onDragOver: (e) => {
      e.preventDefault();
      setDrag(true);
    },
    onDragLeave: () => setDrag(false),
    onDrop: (e) => {
      e.preventDefault();
      setDrag(false);
      add(e.dataTransfer.files);
    },
  };
  return (
    <main className="editor light-table">
      <ToolHead tool={tool} />
      <input
        hidden
        type="file"
        accept="application/pdf,.pdf"
        multiple={merge}
        ref={picker}
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      {!first ? (
        <button
          {...drop}
          className={"dropzone " + (drag ? "drag" : "")}
          disabled={!!busy}
          onClick={() => picker.current.click()}
        >
          <EmptyTable
            kind="pages"
            tool={tool}
            drag={drag}
            action={busy || (merge ? "Choose PDFs" : "Choose PDF")}
            note="Your documents stay on this device."
            formats="Unlocked PDFs · 500 MB total"
          />
        </button>
      ) : (
        <section className="desk pdfdesk" ref={desk}>
          <fieldset disabled={!!busy}>
            <div className="pdfhead">
              <strong>
                {merge ? files.length + " documents" : first.name}
              </strong>
              <span>
                {total} {total === 1 ? "page" : "pages"}
              </span>
              <button
                onClick={() => {
                  list([]);
                  select("");
                  warn("");
                }}
                aria-label="Clear files"
              >
                <X />
              </button>
            </div>
            {merge ? (
              <>
                <div className="pdfstack" {...drop}>
                  {files.map((f, i) => (
                    <div
                      key={i}
                      data-pos={i}
                      className={moving === i ? "moving" : ""}
                    >
                      <button
                        className="grip"
                        aria-label={"Drag document " + (i + 1)}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          move(i);
                        }}
                        onLostPointerCapture={() => move(null)}
                        onPointerMove={(e) => {
                          if (moving === null) return;
                          const stack = e.currentTarget.parentNode.parentNode,
                            box = stack.getBoundingClientRect();
                          if (e.clientY < box.top + 26) stack.scrollTop -= 16;
                          if (e.clientY > box.bottom - 26)
                            stack.scrollTop += 16;
                          const row = document
                            .elementFromPoint(e.clientX, e.clientY)
                            ?.closest("[data-pos]");
                          if (row && stack.contains(row)) {
                            const target = Number(row.dataset.pos);
                            reorder(moving, target);
                            move(target);
                          }
                        }}
                      >
                        <GripVertical size={19} />
                        {i + 1}
                      </button>
                      <span>
                        <strong>{f.name}</strong>
                        <small>
                          {f.count} {f.count === 1 ? "page" : "pages"}
                        </small>
                      </span>
                      <button
                        disabled={!i}
                        aria-label={"Move up " + f.name}
                        onClick={() => reorder(i, i - 1)}
                      >
                        <ChevronUp />
                      </button>
                      <button
                        disabled={i === files.length - 1}
                        aria-label={"Move down " + f.name}
                        onClick={() => reorder(i, i + 1)}
                      >
                        <ChevronDown />
                      </button>
                      <button
                        aria-label={"Remove " + f.name}
                        onClick={() => list(files.filter((x) => x !== f))}
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="pdfadd"
                  onClick={() => picker.current.click()}
                >
                  <Plus size={18} /> Add PDF
                </button>
              </>
            ) : (
              <>
                <label>
                  Pages
                  <input
                    type="text"
                    value={range}
                    placeholder="All pages"
                    onChange={(e) => select(e.target.value)}
                  />
                </label>
                <small>
                  {invalid ||
                    "Leave blank for all pages or enter ranges like 1-3, 5."}
                </small>
                {images ? (
                  <>
                    <div className="choices">
                      <strong>Resolution</strong>
                      <div>
                        {[72, 150, 300].map((n) => (
                          <button
                            key={n}
                            aria-pressed={dpi === n}
                            onClick={() => resolution(n)}
                          >
                            {n} DPI
                          </button>
                        ))}
                      </div>
                    </div>
                    <label>
                      JPG quality · {quality}%
                      <input
                        type="range"
                        min="40"
                        max="100"
                        value={quality}
                        onChange={(e) => change(+e.target.value)}
                      />
                    </label>
                  </>
                ) : (
                  <label>
                    Save as
                    <select
                      value={mode}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="one">One PDF with selected pages</option>
                      <option value="ranges">One PDF per range</option>
                      <option value="each">One PDF per page</option>
                    </select>
                  </label>
                )}
              </>
            )}
            <button
              className="primary"
              disabled={!!invalid || (merge && files.length < 2)}
              onClick={save}
            >
              <Download size={19} />
              {busy ||
                (merge
                  ? files.length < 2
                    ? "Add another PDF"
                    : "Merge PDF"
                  : images
                    ? pages.length > 1
                      ? "Download " + pages.length + " JPGs (ZIP)"
                      : "Download JPG"
                    : mode === "one"
                      ? "Extract pages"
                      : (mode === "ranges" ? groups : pages).length > 1
                        ? "Download PDFs (ZIP)"
                        : "Download PDF")}
            </button>
          </fieldset>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
