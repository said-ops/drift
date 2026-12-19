import { useState, useEffect, useRef } from "react";
import { Check, ZoomIn, X, ChevronLeft, ChevronRight } from "lucide-react";

export function Sheet({ doc, index, large = false, turn = 0 }) {
  const canvas = useRef(null);
  const [state, set] = useState("Loading…");
  useEffect(() => {
    let cancelled = false,
      task,
      page;
    const node = canvas.current;
    async function draw() {
      try {
        page = await doc.getPage(index + 1);
        if (cancelled) return;
        const size = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          rotation: (page.rotate + turn) % 360,
          scale: (large ? 1800 : 260) / Math.max(size.width, size.height),
        });
        node.width = Math.ceil(viewport.width);
        node.height = Math.ceil(viewport.height);
        task = page.render({
          canvas: node,
          canvasContext: node.getContext("2d"),
          viewport,
        });
        await task.promise;
        if (!cancelled) set("");
      } catch {
        if (!cancelled) set("No preview");
      } finally {
        page?.cleanup();
      }
    }
    draw();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, index, large, turn]);
  return (
    <>
      {state && <small>{state}</small>}
      <canvas
        ref={canvas}
        hidden={!!state}
        aria-label={"Page " + (index + 1)}
      />
    </>
  );
}

export default function PdfPreview({ doc, groups, select }) {
  const total = doc.numPages;
  const [start, show] = useState(0),
    [focus, zoom] = useState(null);
  const dialog = useRef(),
    strip = useRef();
  const selected = new Set(groups.flat());
  const end = Math.min(total, start + 8);
  function toggle(i) {
    // Keep manually entered groups distinct for one-file-per-range exports.
    const parts = [];
    for (const group of groups) {
      let run = [];
      function flush() {
        if (run.length)
          parts.push(
            run.length === 1
              ? String(run[0] + 1)
              : [run[0] + 1, run.at(-1) + 1].join("-"),
          );
        run = [];
      }
      for (const n of group) {
        if (n === i) flush();
        else run.push(n);
      }
      flush();
    }
    if (!selected.has(i)) parts.push(String(i + 1));
    select(parts.join(", ") || "none");
  }
  const step = (offset) => {
    show(start + offset);
    strip.current.scrollLeft = 0;
  };
  return (
    <div className="sheets">
      <div className="sheetline">
        <strong aria-live="polite">
          {selected.size} of {total} selected
        </strong>
        <button onClick={() => select("")}>All</button>
        <button onClick={() => select("none")}>None</button>
      </div>
      <div className="sheetstrip" ref={strip}>
        {Array.from({ length: end - start }, (_, n) => start + n).map((i) => (
          <div key={i} className="sheet">
            <button
              className="paper"
              aria-label={"Select page " + (i + 1)}
              aria-pressed={selected.has(i)}
              onClick={() => toggle(i)}
            >
              <Sheet doc={doc} index={i} />
              <span>{selected.has(i) && <Check size={15} />}</span>
            </button>
            <button
              aria-label={"Enlarge page " + (i + 1)}
              onClick={() => {
                zoom(i);
                dialog.current.showModal();
              }}
            >
              {i + 1}
              <ZoomIn size={16} />
            </button>
          </div>
        ))}
      </div>
      {total > 8 && (
        <div className="sheetline">
          <button disabled={!start} onClick={() => step(-8)}>
            Previous
          </button>
          {start + 1}–{end}
          <button disabled={end === total} onClick={() => step(8)}>
            Next
          </button>
        </div>
      )}
      <dialog ref={dialog} aria-label="Page preview" onClose={() => zoom(null)}>
        {focus !== null && (
          <>
            <div className="sheetline">
              <strong>
                Page {focus + 1} / {total}
              </strong>
              <button
                aria-label="Close preview"
                onClick={() => dialog.current.close()}
              >
                <X />
              </button>
            </div>
            <div className="bigpage">
              <Sheet key={focus} doc={doc} index={focus} large />
            </div>
            <div className="sheetline">
              <button
                aria-label="Previous page"
                disabled={!focus}
                onClick={() => zoom(focus - 1)}
              >
                <ChevronLeft />
              </button>
              <button onClick={() => toggle(focus)}>
                {selected.has(focus) ? "Deselect page" : "Select page"}
              </button>
              <button
                aria-label="Next page"
                disabled={focus === total - 1}
                onClick={() => zoom(focus + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
