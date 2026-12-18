import { AudioBar } from "./AudioBar.jsx";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

import {
  timestamp,
  parseTime,
  clampTrim,
  trimPercent,
  shiftTrim,
} from "./time.js";
import { handleAutoplay, loopSelection } from "./playback.js";

function TimeInput({ id, value, move, duration }) {
  const [draft, setDraft] = useState(null);
  const display = value >= 60 ? timestamp(value) : String(value);
  const parsed = draft === null ? value : parseTime(draft);
  const bad = parsed === null || parsed > duration;
  return (
    <>
      <input
        id={id}
        type="text"
        aria-label={id + " time"}
        aria-invalid={bad}
        title="Minutes:seconds or total seconds"
        value={draft ?? display}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          const n = parseTime(text);
          if (n !== null && n <= duration) move(id, n);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
            return;
          }
          if (["ArrowUp", "ArrowDown"].includes(e.key)) {
            e.preventDefault();
            setDraft(null);
            move(
              id,
              Math.max(
                0,
                Math.min(
                  duration,
                  Number(
                    (
                      value +
                      (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 1 : 0.01)
                    ).toFixed(2),
                  ),
                ),
              ),
            );
          }
        }}
      />
      {draft === null && value < 60 ? "s" : null}
    </>
  );
}

function Strip({ file, src, trim, duration }) {
  const canvas = useRef();
  const [fallback, set] = useState(false);
  useEffect(() => {
    let closed = false,
      video;
    const context = canvas.current.getContext("2d");
    async function draw() {
      if (trim) {
        // Bound the PCM allocation for long recordings.
        if (duration > 1800) throw Error();
        const decoder = new OfflineAudioContext(1, 1, 8000);
        const audio = await decoder.decodeAudioData(await file.arrayBuffer());
        if (closed) return;
        const samples = audio.getChannelData(0);
        const stride = Math.max(1, Math.floor(samples.length / 200));
        const peaks = Array.from({ length: 200 }, (_, i) => {
          let max = 0;
          for (let j = i * stride; j < (i + 1) * stride; j++)
            max = Math.max(max, Math.abs(samples[j] || 0));
          return max;
        });
        const peak = Math.max(0.01, ...peaks);
        context.fillStyle = "#ff834c";
        peaks.forEach((v, i) => {
          const h = 4 + (120 * v) / peak;
          context.fillRect(i * 6, 72 - h / 2, 4, h);
        });
      } else {
        video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        video.onerror = () => {
          if (!closed) set(true);
        };
        // Match the frame crops to the displayed strip, including narrow phones.
        const strip = canvas.current;
        const ratio = strip.clientWidth / (strip.clientHeight || 1);
        const count = Math.min(12, Math.max(4, Math.round(ratio)));
        const cell = Math.round((144 * ratio) / count) || 100;
        strip.width = cell * count;
        let i = 0;
        const seek = () => {
          video.currentTime = ((i + 0.5) * duration) / count;
        };
        video.onloadedmetadata = seek;
        video.onseeked = () => {
          if (closed) return;
          const w = video.videoWidth,
            h = video.videoHeight,
            scale = Math.max(cell / w, 144 / h);
          context.drawImage(
            video,
            (w - cell / scale) / 2,
            (h - 144 / scale) / 2,
            cell / scale,
            144 / scale,
            i * cell,
            0,
            cell,
            144,
          );
          if (++i < count) seek();
        };
        video.src = src;
      }
    }
    draw().catch(() => {
      if (!closed) set(true);
    });
    return () => {
      closed = true;
      if (video) {
        video.onloadedmetadata = video.onseeked = null;
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [file, src, trim, duration]);
  return (
    <canvas
      className={fallback ? "ticks" : trim ? "waveform" : ""}
      ref={canvas}
      width="1200"
      height="144"
      aria-hidden="true"
    />
  );
}

export default function Timeline({
  file,
  src,
  trim,
  player,
  meta,
  s,
  change,
  preview,
  invalid,
  gif,
  busy,
}) {
  const trimmer = !gif;
  const { duration } = meta;
  const [playing, set] = useState(false);
  const rail = useRef(),
    cursor = useRef(),
    interval = useRef(null),
    autoplay = useRef();
  autoplay.current ??= handleAutoplay();
  const start = Number(s.start),
    end = Number(s.end);
  useEffect(() => {
    const m = player.current;
    let frame;
    function tick() {
      cursor.current.style.left =
        Math.min(100, (m.currentTime / duration) * 100) + "%";
      // Audio loops its interval; video and GIF previews stop at the end.
      if (trim) loopSelection(m, start, end);
      else if ((trimmer || preview.current) && m.currentTime >= end && !m.paused) {
        m.pause();
        preview.current = false;
      }
      if (!m.paused) frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      set(!m.paused);
      tick();
    }
    m.addEventListener("play", sync);
    m.addEventListener("pause", sync);
    m.addEventListener("seeked", sync);
    m.addEventListener("ended", sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      for (const e of ["play", "pause", "seeked", "ended"])
        m.removeEventListener(e, sync);
    };
  }, [duration, start, end, player, preview, trim, trimmer]);
  function move(k, v) {
    const m = player.current;
    m.pause();
    change(k, v);
    const seek = trimmer && k === "end" ? start : v;
    if (seek !== "" && seek >= 0 && seek <= duration) m.currentTime = seek;
  }
  // Audio only: letting go of a handle plays the selection from its start.
  const release = () => autoplay.current.release(player.current, preview);
  // Slide the whole selection, keeping its length. The handles still resize
  // it; this only changes where the interval sits in the file.
  function slide(origin, delta) {
    const [a, b] = shiftTrim(origin.start, origin.end, delta, duration);
    player.current.pause();
    change("start", a);
    change("end", b);
    player.current.currentTime = a;
    if (trim) autoplay.current.moved(a);
    return a;
  }
  const intervalProps = trimmer && {
    role: "slider",
    tabIndex: 0,
    "aria-label": "Move selection",
    "aria-valuemin": 0,
    "aria-valuemax": Number((duration - (end - start)).toFixed(2)),
    "aria-valuenow": start,
    "aria-valuetext":
      timestamp(start) + " to " + timestamp(end),
    title: "Drag to move the selection",
    onPointerDown: (e) => {
      if (busy) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const r = rail.current.getBoundingClientRect();
      interval.current = { x: e.clientX, start, end, left: r.left, width: r.width };
    },
    onPointerMove: (e) => {
      const d = interval.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      // A few pixels of slack, so a click still just seeks.
      if (!d.moved && Math.abs(dx) < 4) return;
      d.moved = true;
      slide(d, (dx / d.width) * duration);
    },
    onPointerUp: (e) => {
      const d = interval.current;
      interval.current = null;
      if (!d) return;
      if (d.moved) release();
      else
        player.current.currentTime = Math.min(
          end,
          Math.max(start, ((e.clientX - d.left) / d.width) * duration),
        );
    },
    onPointerCancel: () => {
      interval.current = null;
      autoplay.current.cancel();
    },
    onKeyDown: (e) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (step) {
        e.preventDefault();
        slide({ start, end }, step * (e.shiftKey ? 1 : 0.01));
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        slide({ start, end }, e.key === "Home" ? -duration : duration);
      }
    },
    onKeyUp: release,
  };
  function reset() {
    move("end", gif ? Math.min(duration, 5) : duration);
    move("start", 0);
  }
  const left = trimPercent(start, duration),
    right = trimPercent(end, duration);
  // Only the GIF editor types exact times. Both trimmers use the shared
  // range selector, with timestamps that follow its handles.
  const times = (
    <div className="time-entries">
      {["start", "end"].map((k) => (
        <label key={k}>
          {k === "start" ? "Start" : "End"}
          <TimeInput id={k} value={s[k]} move={move} duration={duration} />
        </label>
      ))}
    </div>
  );
  return (
    <div className={trimmer ? "timeline sound-cut" : "timeline"}>
      <div className="cut-head">
        <strong>
          {invalid
            ? "Check selection"
            : (trimmer ? "Selection · " : "Keep ") + timestamp(end - start)}
        </strong>
        <button onClick={reset}>
          <RotateCcw size={14} />
          Reset
        </button>
      </div>
      <div
        className="rail"
        ref={rail}
        style={{ "--from": left, "--to": right }}
        onPointerDown={(e) => {
          if (busy || e.target !== e.currentTarget) return;
          const r = rail.current.getBoundingClientRect();
          const time = ((e.clientX - r.left) / r.width) * duration;
          player.current.currentTime = trimmer
            ? Math.min(end, Math.max(start, time))
            : time;
        }}
      >
        <Strip {...{ file, src, trim, duration }} />
        <div className="kept" {...intervalProps} />
        <span ref={cursor} className="playhead" />
        {["start", "end"].map((k) => (
          <input
            key={k}
            type="range"
            aria-label={"Trim " + k}
            aria-valuetext={timestamp(Number(s[k]))}
            min="0"
            max={duration}
            step=".01"
            value={Number(s[k])}
            onChange={(e) => {
              const value = clampTrim(k, +e.target.value, start, end, duration);
              move(k, value);
              if (trim) autoplay.current.moved(k === "start" ? value : start);
            }}
            onPointerUp={release}
            onKeyUp={release}
          />
        ))}
      </div>
      {trimmer ? (
        <div
          className="trim-stamps"
          style={{ "--start": left, "--end": right }}
        >
          <output aria-live="off" aria-label="Start">
            {timestamp(start)}
          </output>
          <output aria-live="off" aria-label="End">
            {timestamp(end)}
          </output>
        </div>
      ) : (
        <div className="ruler">
          {[0, 0.5, 1].map((p) => (
            <span key={p}>{timestamp(p * duration)}</span>
          ))}
        </div>
      )}
      {!trimmer && times}
      {invalid ? (
        <small role="alert">
          Choose a start before the end within this file
          {gif ? " (10 seconds maximum)" : ""}.
        </small>
      ) : trimmer ? (
        <AudioBar {...{ player, start, end, preview }} />
      ) : (
        <button
          className="sample"
          onClick={() => {
            const m = player.current;
            if (playing) {
              m.pause();
              preview.current = false;
              return;
            }
            preview.current = true;
            m.currentTime = start;
            m.play().catch(() => {
              preview.current = false;
            });
          }}
        >
          {playing ? (
            <>
              <Pause size={16} />
              Pause
            </>
          ) : (
            <>
              <Play size={16} />
              Play selection
            </>
          )}
        </button>
      )}
      {!trimmer && (
        <small>
          Drag the handles to keep the highlighted part
          {gif ? " (up to 10 seconds)" : ""}.
        </small>
      )}
    </div>
  );
}
