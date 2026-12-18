import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

function timestamp(t) {
  const hundredths = Math.round(t * 100);
  return (
    Math.floor(hundredths / 6000) +
    ":" +
    String(Math.floor(hundredths / 100) % 60).padStart(2, "0") +
    "." +
    String(hundredths % 100).padStart(2, "0")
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
        let i = 0;
        const seek = () => {
          video.currentTime = ((i + 0.5) * duration) / 12;
        };
        video.onloadedmetadata = seek;
        video.onseeked = () => {
          if (closed) return;
          const w = video.videoWidth,
            h = video.videoHeight,
            scale = Math.max(100 / w, 144 / h);
          context.drawImage(
            video,
            (w - 100 / scale) / 2,
            (h - 144 / scale) / 2,
            100 / scale,
            144 / scale,
            i * 100,
            0,
            100,
            144,
          );
          if (++i < 12) seek();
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
      className={fallback ? "ticks" : ""}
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
  const { duration } = meta;
  const [playing, set] = useState(false);
  const rail = useRef(),
    cursor = useRef();
  const start = Number(s.start),
    end = Number(s.end);
  useEffect(() => {
    const m = player.current;
    let frame;
    function tick() {
      cursor.current.style.left =
        Math.min(100, (m.currentTime / duration) * 100) + "%";
      if (preview.current && m.currentTime >= end) {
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
    sync();
    return () => {
      cancelAnimationFrame(frame);
      for (const e of ["play", "pause", "seeked"])
        m.removeEventListener(e, sync);
    };
  }, [duration, end, player, preview]);
  function move(k, v) {
    const m = player.current;
    m.pause();
    change(k, v);
    if (v !== "" && v >= 0 && v <= duration) m.currentTime = v;
  }
  function reset() {
    move("end", gif ? Math.min(duration, 5) : duration);
    move("start", 0);
  }
  const pct = (v) => Math.min(100, Math.max(0, (v / duration) * 100)) + "%";
  const left = pct(start),
    right = pct(end);
  return (
    <div className="timeline">
      <div className="cut-head">
        <strong>
          {invalid ? "Check selection" : "Keep " + timestamp(end - start)}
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
          player.current.currentTime =
            ((e.clientX - r.left) / r.width) * duration;
        }}
      >
        <Strip {...{ file, src, trim, duration }} />
        <div className="kept" />
        <span ref={cursor} className="playhead" />
        {["start", "end"].map((k) => (
          <input
            key={k}
            type="range"
            aria-label={"Trim " + k}
            min="0"
            max={duration}
            step=".01"
            value={Number(s[k])}
            onChange={(e) => {
              const value = +e.target.value;
              move(
                k,
                Number(
                  (k === "start"
                    ? Math.max(0, Math.min(value, end - 0.01))
                    : Math.min(duration, Math.max(value, start + 0.01))
                  ).toFixed(2),
                ),
              );
            }}
          />
        ))}
      </div>
      <div className="ruler">
        {[0, 0.5, 1].map((p) => (
          <span key={p}>{timestamp(p * duration)}</span>
        ))}
      </div>
      <div className="time-entries">
        {["start", "end"].map((k) => (
          <label key={k}>
            {k === "start" ? "Start" : "End"}
            <input
              type="number"
              id={k}
              min="0"
              max={duration}
              step=".01"
              value={s[k]}
              onChange={(e) =>
                move(k, e.target.value === "" ? "" : +e.target.value)
              }
            />
            s
          </label>
        ))}
      </div>
      {invalid ? (
        <small role="alert">
          Choose a start before the end within this file
          {gif ? " (10 seconds maximum)" : ""}.
        </small>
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
      <small>
        Drag the orange handles to keep the highlighted part
        {gif ? " (up to 10 seconds)" : ""}.
      </small>
    </div>
  );
}
