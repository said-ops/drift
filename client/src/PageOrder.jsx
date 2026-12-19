import { floatPage } from "./pdf-drag.js";
import { Trash2, Check } from "lucide-react";
import { useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  RotateCcw,
  ZoomIn,
  Undo2,
  X,
} from "lucide-react";
import { Sheet } from "./PdfPreview.jsx";

export default function PageOrder({ marked, mark, doc, order, change }) {
  const [pos, pick] = useState(0),
    [history, remember] = useState([]),
    [drag, lift] = useState(null),
    [zoom, show] = useState(false);
  const dialog = useRef(),
    original = useRef(order);
  const count = order.length,
    start = Math.floor(pos / 6) * 6,
    page = order[pos];
  function apply(next, to = pos) {
    remember([...history.slice(-19), { order, pos }]);
    change(next);
    pick(to);
  }
  function rotate(amount, all = false) {
    apply(
      order.map((p, i) =>
        all || i === pos ? { ...p, turn: (p.turn + amount + 360) % 360 } : p,
      ),
    );
  }
  function move(from, to) {
    if (from === to || to < 0 || to >= count || !Number.isInteger(to)) return;
    const next = order.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    apply(next, to);
  }
  const turns = (
    <>
      <button aria-label="Rotate left" onClick={() => rotate(-90)}>
        <RotateCcw size={18} />
        Left
      </button>
      <button aria-label="Rotate right" onClick={() => rotate(90)}>
        <RotateCw size={18} />
        Right
      </button>
    </>
  );
  return (
    <div className="sheets arrange">
      <div className="sheetline">
        <strong>
          Page {pos + 1} of {count}
        </strong>
        <button
          disabled={!!marked || !history.length}
          onClick={() => {
            const last = history.at(-1);
            change(last.order);
            pick(last.pos);
            remember(history.slice(0, -1));
          }}
        >
          <Undo2 size={16} />
          Undo
        </button>
        <button
          disabled={!!marked || order === original.current}
          onClick={() => apply(original.current, 0)}
        >
          Reset
        </button>
      </div>
      {marked ? (
        <>
          <div className="sheetline">
            <button onClick={() => mark(null)}>Cancel</button>
            <button
              className="remove-pages"
              disabled={!marked.size || marked.size === count}
              onClick={() => {
                const kept = order.filter((p) => !marked.has(p.index));
                if (!kept.length) return;
                const before = order
                  .slice(0, pos)
                  .filter((p) => !marked.has(p.index)).length;
                apply(kept, Math.min(before, kept.length - 1));
                mark(null);
              }}
            >
              <Trash2 size={16} />
              Delete selected ({marked.size})
            </button>
          </div>
          <small role="status">
            {marked.size === count
              ? "Keep at least one page."
              : "Tap pages to mark them for deletion."}
          </small>
        </>
      ) : (
        <div className="sheetline">
          <small>Drag to reorder. Tap to rotate.</small>
          <button
            disabled={count === 1}
            className="remove-pages"
            onClick={() => mark(new Set())}
          >
            <Trash2 size={16} />
            Delete pages
          </button>
        </div>
      )}
      <div className="pagegrid">
        {order.slice(start, start + 6).map((p, n) => {
          const i = start + n;
          return (
            <button
              key={p.index}
              className={
                "paper " +
                (drag?.from === i
                  ? "lifted"
                  : drag?.to === i
                    ? drag.from < i
                      ? "insertAfter"
                      : "insertBefore"
                    : "")
              }
              data-slot={i}
              aria-pressed={marked ? marked.has(p.index) : pos === i}
              data-removing={!!marked}
              aria-label={
                "Position " + (i + 1) + ", original page " + (p.index + 1)
              }
              onClick={(e) => {
                if (marked) {
                  const next = new Set(marked);
                  if (next.has(p.index)) next.delete(p.index);
                  else next.add(p.index);
                  mark(next);
                } else if (!e.detail) pick(i);
              }}
              onPointerDown={(e) => {
                if (marked || e.button !== 0 || !e.isPrimary) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                floatPage(e);
                lift({ from: i, to: i });
              }}
              onPointerMove={(e) => {
                if (drag?.from !== i || !e.isPrimary) return;
                const target = document
                  .elementFromPoint(e.clientX, e.clientY)
                  ?.closest("[data-slot]");
                if (target) lift({ from: i, to: Number(target.dataset.slot) });
              }}
              onLostPointerCapture={() => lift(null)}
              onPointerUp={(e) => {
                if (!e.isPrimary || drag?.from !== i) return;
                pick(i);
                move(i, drag.to);
                lift(null);
              }}
            >
              {marked?.has(p.index) && (
                <i className="delete-check">
                  <Check size={16} />
                </i>
              )}
              <Sheet doc={doc} index={p.index} turn={p.turn} />
              <div className="page-id">
                <b>{i + 1}</b>
                <small>
                  From {p.index + 1}
                  {p.turn ? " · " + p.turn + "°" : ""}
                </small>
              </div>
            </button>
          );
        })}
      </div>
      {count > 6 && (
        <div className="sheetline">
          <button disabled={!start} onClick={() => pick(start - 6)}>
            <ChevronLeft />
            Back
          </button>
          {start + 1}–{Math.min(count, start + 6)}
          <button disabled={start + 6 >= count} onClick={() => pick(start + 6)}>
            Next
            <ChevronRight />
          </button>
        </div>
      )}
      {!marked && (
        <>
          <div className="sheetline">
            {turns}
            <button onClick={() => rotate(90, true)}>
              <RotateCw size={16} />
              All
            </button>
            <button
              aria-label="Enlarge selected page"
              onClick={() => {
                show(true);
                dialog.current.showModal();
              }}
            >
              <ZoomIn size={19} />
            </button>
          </div>
          {count > 1 && (
            <form
              key={pos}
              onSubmit={(e) => {
                e.preventDefault();
                move(pos, Number(e.currentTarget.elements.place.value) - 1);
              }}
            >
              <label>
                Move to
                <input
                  name="place"
                  required
                  type="number"
                  min="1"
                  max={count}
                  defaultValue={pos + 1}
                />
              </label>
              <button>Move</button>
            </form>
          )}
        </>
      )}
      <dialog
        ref={dialog}
        onClose={() => show(false)}
        aria-label="Page preview"
      >
        <div className="sheetline">
          <strong>
            Page {pos + 1} of {count}
          </strong>
          <button
            aria-label="Close preview"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
        </div>
        <div className="bigpage">
          {zoom && (
            <Sheet
              key={page.index}
              doc={doc}
              index={page.index}
              turn={page.turn}
              large
            />
          )}
        </div>
        <div className="sheetline">
          <button
            disabled={!pos}
            aria-label="Previous page"
            onClick={() => pick(pos - 1)}
          >
            <ChevronLeft />
          </button>
          {turns}
          <button
            disabled={pos === count - 1}
            aria-label="Next page"
            onClick={() => pick(pos + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </dialog>
    </div>
  );
}
