import LiveWatermark from "./LiveWatermark.jsx";
import Tray from "./Tray.jsx";
import { floatPage } from "./pdf-drag.js";
import { Numbering, Stamp, OutputPreview } from "./PdfFinish.jsx";
import PageOrder from "./PageOrder.jsx";
import PdfPreview from "./PdfPreview.jsx";
import { useState, useRef, useEffect } from "react";
import { ChevronUp, ChevronDown, X, Download, Plus } from "lucide-react";
import { ToolHead } from "./Bench.jsx";
import { EmptyTable } from "./LightTable.jsx";
import { zipBlob } from "./zip.js";
import { ranges, openJpg, combine, renderImage, cover } from "./pdf-pages.js";
import "./pdf-tools.css";

export default function PdfTools({ tool }) {
  const [formats] = useState(() =>
    tool.id === "pdfjpg" &&
    typeof document !== "undefined" &&
    document
      .createElement("canvas")
      .toDataURL("image/webp")
      .startsWith("data:image/webp")
      ? ["JPG", "PNG", "WebP"]
      : ["JPG", "PNG"],
  );
  const [numbers, setNumbers] = useState(null),
    [format, setFormat] = useState("JPG"),
    [proof, preview] = useState(null),
    watermark = tool.id === "pdfwatermark",
    [stamp, setStamp] = useState({
      text: "CONFIDENTIAL",
      color: "#213251",
      size: 65,
      angle: -30,
      opacity: 30,
      position: "Center",
    });
  const organize = tool.id === "pdforder",
    [order, setOrder] = useState([]),
    [marked, mark] = useState(null);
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
    total = organize ? order.length : files.reduce((n, f) => n + f.count, 0);
  useEffect(
    () => () => {
      if (!merge) first?.doc.destroy();
    },
    [first, merge],
  );
  useEffect(() => {
    if (first && matchMedia("(max-width:760px)").matches)
      desk.current?.scrollIntoView({ block: "start" });
  }, [!!first]);
  let groups = [],
    invalid = "";
  if (first && !merge && !organize)
    try {
      if (range === "none") invalid = "Select a page to export.";
      else groups = ranges(range, total);
    } catch (e) {
      invalid = e.message;
    }
  const pages = groups.flat();
  const pagePicker = first && !merge && !organize && (
    <div className="pdf-page-picker">
      <PdfPreview doc={first.doc} groups={groups} select={select} />
      <label>
        Pages
        <input
          type="text"
          value={range === "none" ? "" : range}
          placeholder={range === "none" ? "No pages selected" : "All pages"}
          onChange={(e) => select(e.target.value)}
        />
      </label>
      <small>
        {invalid || "Leave blank for all pages or enter ranges like 1-3, 5."}
      </small>
    </div>
  );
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
        const doc = !merge
          ? await openJpg(file)
          : await (
              await import("pdf-lib")
            ).PDFDocument.load(await file.arrayBuffer());
        const count = !merge ? doc.numPages : doc.getPageCount();
        if (!count) throw Error();
        next.push({
          name: file.name,
          count,
          doc,
          file,
          thumbnail: merge ? await cover(file) : null,
        });
      }
      if (organize)
        setOrder(
          Array.from({ length: next[0].count }, (_, index) => ({
            index,
            turn: 0,
          })),
        );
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
  const blocked =
    !!marked ||
    !!invalid ||
    (merge && files.length < 2) ||
    (watermark && (stamp.logoMode ? !stamp.logo : !stamp.text.trim()));
  async function save(view = false) {
    warn("");
    status("Preparing…");
    try {
      const base = first.name.replace(/\.pdf$/i, "") || "document";
      const results = [];
      if (watermark) {
        const doc = await (
          await import("pdf-lib")
        ).PDFDocument.load(await first.file.arrayBuffer());
        results.push({
          name: base + "-watermarked.pdf",
          blob: await combine([{ doc }], numbers, {
            ...stamp,
            selected: new Set(pages),
          }),
        });
      } else if (organize) {
        const doc = await (
          await import("pdf-lib")
        ).PDFDocument.load(await first.file.arrayBuffer());
        results.push({
          name: base + "-organized.pdf",
          blob: await combine(
            [
              {
                doc,
                pages: order.map((p) => p.index),
                turns: order.map((p) => p.turn),
              },
            ],
            numbers,
          ),
        });
      } else if (merge)
        results.push({
          name: "merged.pdf",
          blob: await combine(files, numbers),
        });
      else if (images) {
        for (const i of pages) {
          status("Rendering " + (results.length + 1) + " of " + pages.length);
          results.push({
            name:
              base +
              "-page-" +
              String(i + 1).padStart(String(total).length, "0") +
              "." +
              format.toLowerCase(),
            ...(view
              ? {
                  render: () => renderImage(first.doc, i, dpi, quality, format),
                }
              : {
                  blob: await renderImage(first.doc, i, dpi, quality, format),
                }),
          });
        }
      } else {
        const source = await (
          await import("pdf-lib")
        ).PDFDocument.load(await first.file.arrayBuffer());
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
            ...(view
              ? {
                  render: () =>
                    combine([{ doc: source, pages: batch }], numbers),
                }
              : {
                  blob: await combine([{ doc: source, pages: batch }], numbers),
                }),
          });
        }
      }
      if (view) return preview(results);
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
        <section
          className={"desk pdfdesk" + (watermark ? " stamp-desk" : "")}
          ref={desk}
        >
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
                  mark(null);
                  select("");
                  warn("");
                }}
                aria-label="Clear files"
              >
                <X />
              </button>
            </div>
            {watermark ? (
              <div className="stamp-workspace">
                <LiveWatermark
                  doc={first.doc}
                  pages={[...new Set(pages)]}
                  stamp={stamp}
                  numbers={numbers}
                />
                <Tray labels={["Watermark", "Pages", "Numbers"]} ready={false}>
                  <Stamp value={stamp} set={setStamp} />
                  <>
                    {pagePicker}
                    <small>
                      Only selected pages receive the watermark. All pages stay
                      in the PDF.
                    </small>
                  </>
                  <Numbering value={numbers} set={setNumbers} />
                </Tray>
              </div>
            ) : organize ? (
              <PageOrder
                marked={marked}
                mark={mark}
                doc={first.doc}
                order={order}
                change={setOrder}
              />
            ) : merge ? (
              <>
                <small>Drag a document into place or use the arrows.</small>
                <div className="pdfstack" {...drop}>
                  {files.map((f, i) => (
                    <div
                      key={i}
                      data-pos={i}
                      className={
                        moving?.from === i
                          ? "moving"
                          : moving?.to === i
                            ? moving.from < i
                              ? "land-after"
                              : "land-before"
                            : ""
                      }
                      onPointerDown={(e) => {
                        if (
                          busy ||
                          files.length < 2 ||
                          !e.isPrimary ||
                          e.button !== 0 ||
                          e.target.closest("button")
                        )
                          return;
                        const row = e.currentTarget;
                        row.setPointerCapture(e.pointerId);
                        floatPage(e);
                        move({
                          from: i,
                          to: i,
                        });
                      }}
                      onPointerMove={(e) => {
                        const row = e.currentTarget;
                        if (
                          moving?.from !== i ||
                          !row.hasPointerCapture(e.pointerId)
                        )
                          return;
                        const stack = row.parentNode,
                          box = stack.getBoundingClientRect();
                        if (e.clientY < box.top + 22) stack.scrollTop -= 12;
                        if (e.clientY > box.bottom - 22) stack.scrollTop += 12;
                        let to = i;
                        for (const [n, other] of Array.from(
                          stack.children,
                        ).entries()) {
                          if (n === i) continue;
                          const r = other.getBoundingClientRect(),
                            mid = n < i ? r.bottom - 8 : r.top + 8;
                          if (n < i && e.clientY < mid) to = Math.min(n, to);
                          if (n > i && e.clientY > mid) to = Math.max(n, to);
                        }
                        if (to !== moving.to) move({ ...moving, to });
                      }}
                      onPointerUp={(e) => {
                        if (moving?.from === i && e.isPrimary) {
                          reorder(i, moving.to);
                          move(null);
                        }
                      }}
                      onLostPointerCapture={() => move(null)}
                    >
                      <div className="doccover">
                        {f.thumbnail && (
                          <img draggable={false} src={f.thumbnail} alt="" />
                        )}
                        <b>{i + 1}</b>
                      </div>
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
                {pagePicker}
                {images ? (
                  <>
                    <div className="choices">
                      <strong>Format</strong>
                      <div>
                        {formats.map((f) => (
                          <button
                            key={f}
                            aria-pressed={format === f}
                            onClick={() => setFormat(f)}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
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
                    {format !== "PNG" && (
                      <label>
                        {format} quality · {quality}%
                        <input
                          type="range"
                          min="40"
                          max="100"
                          value={quality}
                          onChange={(e) => change(+e.target.value)}
                        />
                      </label>
                    )}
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
            {!images && !watermark && (
              <Numbering value={numbers} set={setNumbers} />
            )}
            {numbers && tool.id === "pdfsplit" && mode !== "one" && (
              <small>Numbering restarts in each PDF.</small>
            )}
            <button
              className="proof-btn"
              disabled={blocked}
              onClick={() => save(true)}
            >
              {watermark ? "Inspect full PDF" : "Preview output"}
            </button>
            <button
              className="primary"
              disabled={blocked}
              onClick={() => save()}
            >
              <Download size={19} />
              {busy ||
                (watermark
                  ? "Download PDF"
                  : organize
                    ? "Download PDF"
                    : merge
                      ? files.length < 2
                        ? "Add another PDF"
                        : "Merge PDF"
                      : images
                        ? pages.length > 1
                          ? "Download " +
                            pages.length +
                            " " +
                            format +
                            "s (ZIP)"
                          : "Download " + format
                        : mode === "one"
                          ? "Extract pages"
                          : (mode === "ranges" ? groups : pages).length > 1
                            ? "Download PDFs (ZIP)"
                            : "Download PDF")}
            </button>
          </fieldset>
        </section>
      )}
      {proof && <OutputPreview results={proof} close={() => preview(null)} />}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
