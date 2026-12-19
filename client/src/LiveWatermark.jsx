import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { stampBox, numberBox, stampCanvas } from "./pdf-finish.js";

// Render the original once per page. Only the transparent overlay changes
// while editing, so moving a slider never serializes or parses the PDF.
export default function LiveWatermark({ doc, pages, stamp, numbers }) {
  const [current, set] = useState(0),
    [base, ready] = useState(null),
    [logo, decoded] = useState(null);
  const index = pages.includes(current) ? current : (pages[0] ?? 0);
  const at = pages.indexOf(index);
  const overlay = useRef();
  useEffect(() => {
    let cancelled = false,
      task,
      page;
    ready(null);
    async function read() {
      page = await doc.getPage(index + 1);
      if (cancelled) return;
      const { width, height } = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: 1400 / Math.max(width, height),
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
  }, [doc, index]);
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
    if (stamp.logo && logo?.file !== stamp.logo) return null;
    return stampCanvas({ text, angle, color }, stamp.logo ? logo.bitmap : null);
  }, [logo, stamp.logo, text, angle, color]);
  useEffect(() => {
    if (!base?.canvas || base.index !== index) return;
    const { canvas, width, height } = base,
      node = overlay.current;
    const ctx = node.getContext("2d");
    ctx.drawImage(canvas, 0, 0);
    ctx.save();
    ctx.scale(node.width / width, node.height / height);
    if (art && at >= 0) {
      const { x, y, w, h } = stampBox(width, height, art, stamp);
      ctx.globalAlpha = stamp.opacity / 100;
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
  }, [art, base, index, at, stamp, numbers, doc]);
  return (
    <div className="live-mark">
      <div className="sheetline">
        <button
          aria-label="Previous selected page"
          disabled={at <= 0}
          onClick={() => set(pages[at - 1])}
        >
          <ChevronLeft />
        </button>
        <strong aria-live="polite">
          {at < 0
            ? "Select pages"
            : "Live · Page " + (index + 1) + " of " + doc.numPages}
        </strong>
        <button
          aria-label="Next selected page"
          disabled={at < 0 || at >= pages.length - 1}
          onClick={() => set(pages[at + 1])}
        >
          <ChevronRight />
        </button>
      </div>
      {logo?.error && (
        <small role="alert">Choose a readable PNG or JPG logo.</small>
      )}
      <div className="live-paper">
        {base?.error ? (
          "Preview unavailable"
        ) : base?.canvas && base.index === index ? (
          <canvas
            ref={overlay}
            width={base.canvas.width}
            height={base.canvas.height}
            aria-label="Live watermark preview"
          />
        ) : (
          "Rendering page…"
        )}
      </div>
    </div>
  );
}
