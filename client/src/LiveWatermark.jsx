import { useState, useRef, useEffect, useMemo } from "react";
import { stampBoxes, numberBox, stampCanvas } from "./pdf-finish.js";

// Render the original once per page. Only the transparent overlay changes
// while editing, so moving a slider never serializes or parses the PDF.
export default function LiveWatermark({ doc, pages, stamp, numbers }) {
  const [logo, decoded] = useState(null);
  const selected = useMemo(() => new Set(pages), [pages]);
  useEffect(() => {
    let cancelled = false,
      bitmap;
    decoded(null);
    if (!stamp.logo) return;
    createImageBitmap(stamp.logo)
      .then((image) => {
        if (cancelled) return image.close();
        bitmap = image;
        decoded({ file: stamp.logo, bitmap });
      })
      .catch(() => {
        if (!cancelled) decoded({ error: true });
      });
    return () => {
      cancelled = true;
      bitmap?.close();
    };
  }, [stamp.logo]);
  const { text, angle, color } = stamp;
  const art = useMemo(() => {
    if (stamp.logoMode && (!stamp.logo || logo?.file !== stamp.logo))
      return null;
    return stampCanvas({ text, angle, color }, stamp.logo ? logo.bitmap : null);
  }, [logo, stamp.logoMode, stamp.logo, text, angle, color]);
  return (
    <div className="live-mark">
      {logo?.error && (
        <small role="alert">Choose a readable PNG or JPG logo.</small>
      )}
      <PdfScroll
        doc={doc}
        live
        selected={selected}
        art={art}
        stamp={stamp}
        numbers={numbers}
      />
    </div>
  );
}

// Keep each page's place in the scroll track, but only allocate canvases
// for pages close to the viewport.
export function PdfScroll({
  doc,
  live = false,
  selected,
  art,
  stamp,
  numbers,
  zoom = false,
}) {
  const root = useRef(),
    [current, set] = useState(0);
  const [visible, update] = useState(() => new Set([0]));
  const lastZoom = useRef(zoom);
  useEffect(() => {
    if (lastZoom.current === zoom) return;
    lastZoom.current = zoom;
    root.current.scrollTop = root.current.children[current]?.offsetTop || 0;
  }, [zoom, current]);
  const first = selected?.values().next().value;
  useEffect(() => {
    const node = root.current;
    const observer = new IntersectionObserver(
      (entries) => {
        update((old) => {
          const next = new Set(old);
          for (const entry of entries) {
            const i = Number(entry.target.dataset.index);
            if (entry.isIntersecting) next.add(i);
            else next.delete(i);
          }
          return next;
        });
      },
      { root: node, rootMargin: "250px 0px" },
    );
    for (const child of node.children) observer.observe(child);
    return () => observer.disconnect();
  }, [doc]);
  useEffect(() => {
    if (first !== undefined)
      root.current.scrollTop = root.current.children[first]?.offsetTop || 0;
  }, [first]);
  return (
    <>
      <div className="sheetline">
        <strong>
          {live ? "Live · " : ""}Page {current + 1} of {doc.numPages}
        </strong>
        <small>
          {live && !selected.has(current) ? "No watermark" : "Scroll to read"}
        </small>
      </div>
      <div
        className={
          "pdf-scroll" + (live ? " live-paper" : "") + (zoom ? " expanded" : "")
        }
        ref={root}
        tabIndex={0}
        aria-label="Continuous PDF preview"
        onScroll={(e) => {
          const node = e.currentTarget;
          // Locate the page even when fast scrolling outruns the renderer.
          let low = 0,
            high = node.children.length - 1;
          const middle = node.scrollTop + node.clientHeight / 2;
          while (low < high) {
            const mid = Math.ceil((low + high) / 2);
            if (node.children[mid].offsetTop <= middle) low = mid;
            else high = mid - 1;
          }
          set(
            node.scrollTop < 12
              ? 0
              : node.scrollTop + node.clientHeight >= node.scrollHeight - 1
                ? node.children.length - 1
                : low,
          );
        }}
      >
        {Array.from({ length: doc.numPages }, (_, i) => (
          <div className="pdf-leaf" key={i} data-index={i}>
            {visible.has(i) && (
              <Page
                doc={doc}
                index={i}
                live={live}
                art={selected?.has(i) ? art : null}
                stamp={stamp}
                numbers={numbers}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
function Page({ doc, index, art, stamp, numbers, live }) {
  const [base, ready] = useState(null);
  const overlay = useRef(),
    slot = useRef();
  useEffect(() => {
    let cancelled = false,
      task,
      page;
    ready(null);
    async function read() {
      page = await doc.getPage(index + 1);
      if (cancelled) return;
      const { width, height } = page.getViewport({ scale: 1 });
      slot.current.parentElement.style.aspectRatio = width + "/" + height;
      const viewport = page.getViewport({
        scale: (live ? 1200 : 2000) / Math.max(width, height),
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      task = page.render({
        canvas,
        canvasContext: canvas.getContext("2d"),
        viewport,
      });
      await task.promise;
      if (!cancelled) ready({ canvas, width, height, index });
    }
    read()
      .catch(() => {
        if (!cancelled) ready({ error: true });
      })
      .finally(() => page?.cleanup());
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, index, live]);
  useEffect(() => {
    if (!base?.canvas || base.index !== index) return;
    const { canvas, width, height } = base,
      node = overlay.current;
    const ctx = node.getContext("2d");
    ctx.drawImage(canvas, 0, 0);
    ctx.save();
    ctx.scale(node.width / width, node.height / height);
    if (art) {
      ctx.globalAlpha = stamp.opacity / 100;
      for (const { x, y, w, h } of stampBoxes(width, height, art, stamp))
        ctx.drawImage(art, x, height - y - h, w, h);
      ctx.globalAlpha = 1;
    }
    if (numbers) {
      const font = {
        widthOfTextAtSize: (v, size) => {
          ctx.font = "bold 100px Arial";
          return (ctx.measureText(v).width * size) / 100;
        },
      };
      const n = numberBox(width, height, index, doc.numPages, numbers, font);
      ctx.fillStyle = "rgba(255,255,255,.86)";
      ctx.fillRect(
        n.x - n.size * 0.3,
        height - n.y - n.size,
        n.length + n.size * 0.6,
        n.size * 1.25,
      );
      ctx.fillStyle = "#1a1a26";
      ctx.font = "bold " + n.size + "px Arial";
      ctx.fillText(n.text, n.x, height - n.y);
    }
    ctx.restore();
  }, [art, base, index, stamp, numbers, doc]);
  return (
    <div ref={slot} className="rendered-page">
      {" "}
      {base?.error ? (
        "Preview unavailable"
      ) : base?.canvas && base.index === index ? (
        <canvas
          ref={overlay}
          width={base.canvas.width}
          height={base.canvas.height}
          aria-label={"PDF page " + (index + 1)}
        />
      ) : (
        "Rendering page…"
      )}
    </div>
  );
}
