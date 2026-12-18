import { useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, Volume2, VolumeX } from "lucide-react";

function clock(time) {
  const n = Math.floor(time * 100);
  return (
    Math.floor(n / 6000) +
    ":" +
    String(Math.floor(n / 100) % 60).padStart(2, "0") +
    "." +
    String(n % 100).padStart(2, "0")
  );
}

export function AudioBar({ player, start = 0, end, preview }) {
  const [playing, setPlaying] = useState(false),
    [muted, mute] = useState(false),
    [length, setLength] = useState(0);
  const progress = useRef(),
    label = useRef();
  useEffect(() => {
    const m = player.current;
    let frame;
    function draw() {
      const total = end || m.duration;
      if (Number.isFinite(total)) {
        setLength(total - start);
        const elapsed = Math.max(0, Math.min(total, m.currentTime) - start);
        progress.current.value = elapsed;
        label.current.textContent = clock(elapsed);
      }
      if (!m.paused) frame = requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(frame);
      setPlaying(!m.paused);
      mute(m.muted);
      draw();
    }
    const events = [
      "play",
      "pause",
      "seeked",
      "volumechange",
      "loadedmetadata",
    ];
    events.forEach((e) => m.addEventListener(e, sync));
    sync();
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((e) => m.removeEventListener(e, sync));
    };
  }, [player, start, end]);
  function toggle() {
    const m = player.current;
    if (!m.paused) {
      m.pause();
      return;
    }
    if (m.currentTime < start || m.currentTime >= (end || m.duration) - 0.005)
      m.currentTime = start;
    if (preview) preview.current = true;
    m.play().catch(() => {
      if (preview) preview.current = false;
    });
  }
  return (
    <div className="audio-bar">
      <button
        className="listen"
        aria-label={playing ? "Pause" : end ? "Play selection" : "Play result"}
        onClick={toggle}
      >
        {playing ? (
          <Pause size={18} fill="currentColor" />
        ) : (
          <Play size={18} fill="currentColor" />
        )}
      </button>
      <button
        aria-label="Back to start"
        title="Back to start"
        onClick={() => (player.current.currentTime = start)}
      >
        <SkipBack size={17} />
      </button>
      <span>
        <b ref={label}>0:00.00</b> / {clock(length)}
      </span>
      <input
        ref={progress}
        type="range"
        aria-label="Playback position"
        min={0}
        step=".01"
        max={length}
        defaultValue="0"
        onInput={(e) =>
          (player.current.currentTime = start + Number(e.target.value))
        }
      />
      <button
        aria-label={muted ? "Unmute" : "Mute"}
        onClick={() => (player.current.muted = !muted)}
      >
        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
    </div>
  );
}
export function AudioResult({ src, video = false }) {
  const Media = video ? "video" : "audio";
  const player = useRef();
  return (
    <>
      <Media playsInline ref={player} src={src} preload="metadata" />
      <AudioBar player={player} />
    </>
  );
}
