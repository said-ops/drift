import { useEffect, useRef, useState } from "react";
import { Minus, Play, Plus, Scissors } from "lucide-react";
import { maxParts, splitParts } from "./export-options.js";
import { friendly, timestamp } from "./time.js";

// One bar is the whole video. Slide to choose how many pieces, tap a
// piece to watch just that piece. No wall of number buttons, no tall
// list of cards saying the same thing ten times.
export default function SplitBar({
  meta,
  parts,
  change,
  player,
  suggestion,
  aligned,
}) {
  const most = maxParts(meta.duration);
  const exact = splitParts(meta.duration, parts);
  const list = aligned || exact;
  const shift =
    suggestion &&
    Math.max(...suggestion.map((p, i) => Math.abs(p.start - exact[i].start)));
  const [picked, pick] = useState(1);
  const stopAt = useRef(null);
  const part = list.find((p) => p.index === picked) || list[0];

  // A tapped piece plays to its own end, then stops, so the cut can be
  // judged without watching the rest of the file.
  useEffect(() => {
    const m = player.current;
    if (!m) return;
    const tick = () => {
      if (stopAt.current !== null && m.currentTime >= stopAt.current) {
        m.pause();
        stopAt.current = null;
      }
    };
    m.addEventListener("timeupdate", tick);
    return () => m.removeEventListener("timeupdate", tick);
  }, [player]);

  function set(n) {
    stopAt.current = null;
    pick(1);
    const count = Math.max(2, Math.min(most, n));
    if (count === parts) return;

    change("parts", count);
  }
  function preview(p) {
    pick(p.index);
    const m = player.current;
    if (!m) return;
    stopAt.current = p.end;
    m.currentTime = p.start;
    m.play().catch(() => {});
  }

  return (
    <div className="splitter">
      <div className="split-readout" aria-live="polite">
        <strong>
          {list.length} <em>parts</em>
        </strong>
        <span>about {friendly(meta.duration / list.length)} each</span>
      </div>

      <div
        className="split-bar"
        role="group"
        aria-label="The video, cut into parts. Tap a part to preview it."
      >
        {list.map((p, i) => (
          <button
            key={p.index}
            type="button"
            aria-pressed={part.index === p.index}
            aria-label={
              "Preview part " +
              p.index +
              ", " +
              timestamp(p.start) +
              " to " +
              timestamp(p.end)
            }
            title={timestamp(p.start) + " to " + timestamp(p.end)}
            style={{
              flexGrow: p.end - p.start,
              "--fill":
                16 + (list.length > 1 ? (i / (list.length - 1)) * 46 : 0) + "%",
            }}
            onClick={() => preview(p)}
          >
            {p.index}
          </button>
        ))}
        {list.slice(1).map((p) => (
          <Scissors
            key={"cut" + p.index}
            aria-hidden="true"
            className="split-cut"
            size={13}
            style={{ left: (p.start / meta.duration) * 100 + "%" }}
          />
        ))}
      </div>
      <div className="split-ends" aria-hidden="true">
        <span>0:00</span>
        <span>{timestamp(meta.duration)}</span>
      </div>

      <div className="split-slider">
        <button
          type="button"
          aria-label="One part fewer"
          disabled={list.length <= 2}
          onClick={() => set(list.length - 1)}
        >
          <Minus size={17} />
        </button>
        <input
          type="range"
          min="2"
          max={most}
          step="1"
          value={list.length}
          aria-label="Number of parts"
          aria-valuetext={
            list.length +
            " parts, about " +
            friendly(meta.duration / list.length) +
            " each"
          }
          onChange={(e) => set(+e.target.value)}
        />
        <button
          type="button"
          aria-label="One part more"
          disabled={list.length >= most}
          onClick={() => set(list.length + 1)}
        >
          <Plus size={17} />
        </button>
      </div>

      <label className="quick-split">
        <input
          type="checkbox"
          disabled={!suggestion}
          checked={!!aligned}
          onChange={(e) => {
            player.current?.pause();
            stopAt.current = null;
            change("fastSplit", e.target.checked);
          }}
        />
        <span>
          Fast split{" "}
          <small aria-live="polite">
            {suggestion === undefined
              ? "Checking keyframes…"
              : !suggestion
                ? "Unavailable for these cuts. Try a different part count or use equal parts."
                : shift < 0.000001
                  ? "Equal cuts already line up with keyframes."
                  : `Cuts can shift by up to ${(Math.ceil(shift * 100) / 100).toFixed(2)} s. Turn off for equal parts.`}
          </small>
        </span>
      </label>
      <p className="split-note">
        <Play size={14} aria-hidden="true" /> Part {part.index} ·{" "}
        {timestamp(part.start)} to {timestamp(part.end)}. Tap any piece to watch
        it.
      </p>
    </div>
  );
}
