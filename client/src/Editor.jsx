import { useEffect, useRef, useState } from "react";
import {
  FileVideo,
  FileAudio,
  ArrowUp,
  Download,
  ShieldCheck,
  Play,
  X,
  ArrowRight,
} from "lucide-react";
import "./editor.css";
const levels = [
  { name: "Smaller", max: 854, crf: 32 },
  { name: "Balanced", max: 1280, crf: 27 },
  { name: "Sharper", max: 1920, crf: 23 },
];
const bytes = (n) =>
  n < 1e6 ? Math.ceil(n / 1000) + " KB" : (n / 1e6).toFixed(1) + " MB";
const clock = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
function useURL(blob) {
  const [url, set] = useState("");
  useEffect(() => {
    if (!blob) {
      set("");
      return;
    }
    const u = URL.createObjectURL(blob);
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}
export default function Editor({ tool }) {
  const { id, title, intro } = tool;
  const trim = id === "trim",
    gif = id === "gif",
    resize = id === "resize",
    clip = trim || gif,
    audio = trim || id === "extract";
  const ext = audio ? "mp3" : gif ? "gif" : "mp4";
  const Player = trim ? "audio" : "video",
    Output = audio ? "audio" : gif ? "img" : "video",
    Icon = trim ? FileAudio : FileVideo;
  const [file, setFile] = useState(),
    [result, save] = useState(),
    [error, fail] = useState(""),
    [drag, setDrag] = useState(false),
    [progress, report] = useState(null);
  const [meta, read] = useState(),
    [s, settings] = useState({});
  const picker = useRef(),
    player = useRef(),
    job = useRef(),
    preview = useRef(false);
  const src = useURL(file),
    out = useURL(result),
    busy = progress !== null;
  useEffect(() => () => job.current?.abort(), []);
  function clear() {
    save(null);
    fail("");
    preview.current = false;
  }
  function change(k, v) {
    clear();
    settings((old) => ({ ...old, [k]: v }));
  }
  function select(f) {
    if (busy || !f) return;
    clear();
    if (!f.size || f.size > 100e6)
      return fail("Choose a nonempty file up to 100 MB.");
    setFile(f);
    read(null);
  }
  function loaded(e) {
    const m = e.currentTarget,
      d = Math.floor(m.duration * 100) / 100;
    if (!Number.isFinite(d) || d <= 0 || (!trim && !m.videoWidth)) {
      setFile(null);
      return fail("Choose a playable " + (trim ? "audio" : "video") + " file.");
    }
    read({ duration: d, width: m.videoWidth, height: m.videoHeight });
    settings({
      start: 0,
      end: Math.min(gif ? 5 : d, d),
      width: 320,
      fps: 12,
      rate: 192,
      fade: false,
      size: "720x1280",
      fit: "Fit",
      level: levels[1],
    });
  }
  const duration = clip ? s.end - s.start : meta?.duration;
  const invalid =
    clip &&
    (s.start === "" ||
      s.end === "" ||
      s.start < 0 ||
      s.end > meta?.duration ||
      duration <= 0 ||
      (gif && duration > 10));
  async function run() {
    player.current.pause();
    clear();
    const controller = new AbortController();
    job.current = controller;
    report(-1);
    try {
      const { encode, command } = await import("./encode.js");
      const data = await encode(
        file,
        command(id, s, duration),
        duration,
        controller.signal,
        report,
      );
      save(
        new Blob([data], {
          type: audio ? "audio/mpeg" : gif ? "image/gif" : "video/mp4",
        }),
      );
    } catch (e) {
      if (!controller.signal.aborted)
        fail(
          e instanceof Error &&
            /^(No audio|Could not process|Empty result)/.test(e.message)
            ? e.message
            : "Export failed. Check your connection or try a shorter file in a recent browser.",
        );
    } finally {
      report(null);
      job.current = null;
    }
  }
  function choices(label, k, values, display = (v) => v) {
    return (
      <div className="choices" role="group" aria-label={label}>
        <b>{label}</b>
        <div>
          {values.map((v) => (
            <button
              key={display(v)}
              aria-pressed={s[k] === v}
              onClick={() => change(k, v)}
            >
              {display(v)}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const name = file?.name.replace(/\.[^.]+$/, "") + "-" + id + "." + ext;
  const words = title.split(" "),
    last = words.pop();
  return (
    <main className="editor">
      <h1>
        {words.join(" ")} <em>{last}</em>
      </h1>
      <p className="intro">{intro}</p>
      <input
        hidden
        ref={picker}
        type="file"
        accept={trim ? "audio/*" : "video/*"}
        onChange={(e) => {
          select(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {!file ? (
        <button
          className={"dropzone " + (drag ? "drag" : "")}
          onClick={() => picker.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            select(e.dataTransfer.files[0]);
          }}
        >
          <span className="stack">
            <Icon size={36} />
          </span>
          <span className="primary">
            <ArrowUp size={20} /> Choose {trim ? "audio" : "video"}
          </span>
          <span>{drag ? "Drop to open" : "or drag and drop here"}</span>
          <small>
            {trim
              ? "MP3, WAV, M4A"
              : id === "extract"
                ? "MP4, MOV, WebM"
                : "MP4, WebM, MOV"}{" "}
            · Up to 100 MB
          </small>
        </button>
      ) : (
        <section className="desk">
          <div className="filebar">
            <Icon />
            <strong>{file.name}</strong>
            <small>{bytes(file.size)}</small>
            <button
              aria-label="Remove file"
              disabled={busy}
              onClick={() => {
                clear();
                setFile(null);
                read(null);
              }}
            >
              <X />
            </button>
          </div>
          <div className="workarea">
            <div className="viewer">
              <div
                className={resize ? "screen framed" : "screen"}
                style={
                  resize && meta
                    ? {
                        aspectRatio: s.size.replace("x", "/"),
                        maxWidth: s.size === "720x1280" ? 190 : undefined,
                      }
                    : {}
                }
              >
                <Player
                  ref={player}
                  controls
                  playsInline
                  src={src || undefined}
                  style={{
                    objectFit: resize && s.fit === "Fill" ? "cover" : "contain",
                  }}
                  onLoadedMetadata={loaded}
                  onError={() => {
                    if (src) {
                      setFile(null);
                      read(null);
                      fail(
                        "This browser cannot preview that file. Try a different format.",
                      );
                    }
                  }}
                  onTimeUpdate={(e) => {
                    if (preview.current && e.target.currentTime >= s.end) {
                      e.target.pause();
                      preview.current = false;
                    }
                  }}
                />
              </div>
              {meta && (
                <small>
                  Original · {clock(meta.duration)}{" "}
                  {!trim && " · " + meta.width + " × " + meta.height}
                </small>
              )}
            </div>
            {meta ? (
              <div className="controls">
                {result && out ? (
                  <>
                    <h2 role="status">Ready to save</h2>
                    <Output
                      controls={!gif}
                      playsInline
                      src={out}
                      alt="Exported loop"
                    />
                    <p>
                      {ext.toUpperCase()} · {bytes(result.size)}{" "}
                      {id === "compress" &&
                        (result.size < file.size
                          ? " · " +
                            Math.round((1 - result.size / file.size) * 100) +
                            "% smaller"
                          : " · No size saving. Try Smaller.")}
                    </p>
                    <a className="primary" download={name} href={out}>
                      <Download size={18} />
                      Download {ext.toUpperCase()}
                    </a>
                    <button onClick={clear}>Adjust settings</button>
                  </>
                ) : (
                  <>
                    <fieldset disabled={busy}>
                      {clip && (
                        <>
                          <b>
                            Selection ·{" "}
                            {invalid
                              ? "Check times"
                              : duration.toFixed(2) + " s"}
                          </b>
                          {["start", "end"].map((k) => (
                            <div className="cut" key={k}>
                              <label htmlFor={k}>{k} (s)</label>
                              {["range", "number"].map((type) => (
                                <input
                                  key={type}
                                  type={type}
                                  id={type === "number" ? k : undefined}
                                  aria-label={k + " seconds " + type}
                                  min="0"
                                  max={meta.duration}
                                  step="0.01"
                                  value={s[k]}
                                  onChange={(e) => {
                                    const v =
                                      e.target.value === ""
                                        ? ""
                                        : +e.target.value;
                                    change(k, v);
                                    if (
                                      v !== "" &&
                                      v >= 0 &&
                                      v <= meta.duration
                                    )
                                      player.current.currentTime = v;
                                  }}
                                />
                              ))}
                            </div>
                          ))}
                          {invalid ? (
                            <small role="alert">
                              Select a valid range within the file
                              {gif ? " of up to 10 seconds" : ""}.
                            </small>
                          ) : (
                            <button
                              className="sample"
                              onClick={() => {
                                preview.current = true;
                                player.current.currentTime = s.start;
                                player.current
                                  .play()
                                  .catch(() =>
                                    fail("Press play in the preview."),
                                  );
                              }}
                            >
                              <Play size={14} />
                              Play selection
                            </button>
                          )}
                        </>
                      )}
                      {trim && (
                        <label>
                          <input
                            type="checkbox"
                            checked={s.fade}
                            onChange={(e) => change("fade", e.target.checked)}
                          />{" "}
                          Fade in and out
                        </label>
                      )}
                      {audio && (
                        <>
                          {choices(
                            "MP3 bitrate",
                            "rate",
                            [128, 192, 320],
                            (v) => v + " kbps",
                          )}
                          <small>
                            Estimated size ·{" "}
                            {invalid ? "—" : bytes(duration * s.rate * 125)}
                          </small>
                        </>
                      )}
                      {gif && (
                        <>
                          {choices(
                            "Max width",
                            "width",
                            [240, 320, 480],
                            (v) => v + " px",
                          )}
                          {choices("Frames per second", "fps", [8, 12, 16])}
                        </>
                      )}
                      {resize && (
                        <>
                          {choices(
                            "Canvas",
                            "size",
                            ["720x1280", "1080x1080", "1280x720"],
                            (v) =>
                              ({
                                "720x1280": "9:16",
                                "1080x1080": "1:1",
                                "1280x720": "16:9",
                              })[v],
                          )}
                          {choices("Framing", "fit", ["Fit", "Fill"])}
                          <small>
                            {s.size.replace("x", " × ")} px ·{" "}
                            {s.fit === "Fit"
                              ? "Keep full frame"
                              : "Crop to center"}
                          </small>
                        </>
                      )}
                      {id === "compress" && (
                        <>
                          {choices(
                            "Compression",
                            "level",
                            levels,
                            (v) => v.name,
                          )}
                          <small>
                            Longest edge up to {s.level.max}px ·{" "}
                            {
                              [
                                "For quick sharing",
                                "For everyday viewing",
                                "For finer details",
                              ][levels.indexOf(s.level)]
                            }
                          </small>
                        </>
                      )}
                    </fieldset>
                    <button
                      aria-live="polite"
                      className="primary"
                      disabled={busy || invalid}
                      onClick={run}
                      style={
                        progress >= 0 && busy
                          ? {
                              background:
                                "linear-gradient(90deg,#dd4206 " +
                                progress +
                                "%,#74361f " +
                                progress +
                                "%)",
                            }
                          : {}
                      }
                    >
                      {busy ? (
                        progress < 0 ? (
                          "Loading editor…"
                        ) : (
                          "Exporting " + progress + "%"
                        )
                      ) : (
                        <>
                          Export {ext.toUpperCase()}
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>
                    {busy && (
                      <button onClick={() => job.current.abort()}>
                        Cancel export
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : (
              <p>Reading file…</p>
            )}
          </div>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      <p className="privacy">
        <ShieldCheck size={17} />
        Your file stays on this device
      </p>
    </main>
  );
}
