import {FILE_LIMIT_MB} from "./export-options.js";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Download,
  Plus,
  GripVertical,
  X,
} from "lucide-react";
import { bytes, clock } from "./Editor.jsx";
import { reorder, wasmMergeTooBig } from "./export-options.js";
import { useErrorToast } from "./Toast.jsx";
import { BenchPrivacy, EmptyBench, FileSheet, ToolHead } from "./Bench.jsx";

// Whether a clip has sound cannot be asked of a video element in every
// browser, and concat needs to know. mediabunny already ships with the
// fast editors, so it answers here too, loaded only when a file arrives.
let probe;
async function hasSound(file) {
  try {
    probe ??= import("mediabunny");
    const { Input, BlobSource, ALL_FORMATS } = await probe;
    const input = new Input({
      source: new BlobSource(file),
      formats: ALL_FORMATS,
    });
    try {
      return !!(await input.getPrimaryAudioTrack());
    } finally {
      input.dispose();
    }
  } catch {
    return true;
  }
}

function readClip(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(Error(file.name + " cannot be played by this browser."));
    };
    video.onerror = fail;
    video.onloadedmetadata = () => {
      const duration = Math.floor(video.duration * 100) / 100;
      if (!Number.isFinite(duration) || duration <= 0 || !video.videoWidth)
        return fail();
      video.currentTime = Math.min(0.5, duration / 2);
      video.onseeked = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 192;
        canvas.height = Math.max(
          2,
          Math.round((192 * video.videoHeight) / video.videoWidth),
        );
        canvas
          .getContext("2d")
          .drawImage(video, 0, 0, canvas.width, canvas.height);
        const clip = {
          key: crypto.randomUUID(),
          file,
          duration,
          width: video.videoWidth,
          height: video.videoHeight,
          thumb: canvas.toDataURL("image/jpeg", 0.7),
          hasAudio: await hasSound(file),
        };
        URL.revokeObjectURL(url);
        resolve(clip);
      };
    };
    video.src = url;
  });
}

export default function Merge({ tool }) {
  const [clips, setClips] = useState([]),
    [result, save] = useState(null),
    [error, fail] = useState(""),
    [drag, setDrag] = useState(false),
    [progress, report] = useState(null);
  const picker = useRef(),
    job = useRef();
  const busy = progress !== null;
  useErrorToast(error);
  const [held, setHeld] = useState(null); // {from, to} while dragging
  const list = useRef();
  const total = clips.reduce((n, c) => n + c.duration, 0);
  const size = clips.reduce((n, c) => n + c.file.size, 0);
  const [out, setOut] = useState("");
  useEffect(() => {
    if (!result) return setOut("");
    const u = URL.createObjectURL(result);
    setOut(u);
    return () => URL.revokeObjectURL(u);
  }, [result]);
  useEffect(() => () => job.current?.abort(), []);

  async function add(files) {
    if (busy || !files.length) return;
    fail("");
    save(null);
    const room = 10 - clips.length;
    if (files.length > room)
      return fail("Ten clips is the maximum. Remove one first.");
    if (size + [...files].reduce((n, f) => n + f.size, 0) > FILE_LIMIT_MB*1e6)
      return fail(
        "Choose clips that total 500 MB or less.",
      );
    try {
      const read = [];
      for (const file of files) {
        if (!file.size) throw Error(file.name + " is empty.");
        read.push(await readClip(file));
      }
      setClips((old) => [...old, ...read]);
    } catch (e) {
      fail(e.message);
    }
  }
  function move(i, by) {
    save(null);
    setClips((old) => {
      const next = [...old];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  }
  // Drag by the grip, mouse or finger. The arrows stay for keyboard
  // and for anyone who would rather tap.
  function dragTo(y) {
    const rows = [...list.current.children];
    const to = rows.findIndex((r) => {
      const b = r.getBoundingClientRect();
      return y <= b.top + b.height / 2;
    });
    return to === -1 ? rows.length - 1 : to;
  }
  const grip = (i) => ({
    onPointerDown: (e) => {
      if (busy) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setHeld({ from: i, to: i });
    },
    onPointerMove: (e) => {
      if (held?.from === i) setHeld({ from: i, to: dragTo(e.clientY) });
    },
    onPointerUp: () => {
      if (held?.from !== i) return;
      save(null);
      setClips((old) => reorder(old, held.from, held.to));
      setHeld(null);
    },
    onPointerCancel: () => setHeld(null),
  });
  async function run() {
    fail("");
    save(null);
    const controller = new AbortController();
    job.current = controller;
    report(-1);
    try {
      // Native engine first: it streams, so long merges do not sit
      // in WASM memory. FFmpeg is only for short jobs it cannot take.
      const { fastMerge } = await import("./fast-video.js");
      let data = await fastMerge(clips, controller.signal, report).catch(
        (e) => { if (controller.signal.aborted) throw e; },
      );
      if (!data?.size && !data?.byteLength) {
        if (wasmMergeTooBig(clips))
          throw Error(
            "This browser cannot merge clips this long. Try a recent Chrome or Edge, or shorter pieces.",
          );
        report(-1);
        const { encodeMany, mergeCommand } = await import("./encode.js");
        [data] = await encodeMany(
          clips.map((c, i) => ({ name: "input" + i, file: c.file })),
          [{ args: mergeCommand(clips), seconds: total }],
          total,
          controller.signal,
          report,
        );
      }
      save(new Blob([data], { type: "video/mp4" }));
    } catch (e) {
      if (!controller.signal.aborted)
        fail(
          e instanceof Error &&
            /^(Could not process|Empty result|This browser)/.test(e.message)
            ? e.message
            : "Merge failed. Try shorter clips in a recent browser.",
        );
    } finally {
      report(null);
      job.current = null;
    }
  }

  return (
    <main className="editor bench">
      <ToolHead tool={tool} />
      <input
        hidden
        ref={picker}
        type="file"
        accept="video/*"
        multiple
        onChange={(e) => {
          add([...e.target.files]);
          e.target.value = "";
        }}
      />
      {!clips.length ? (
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
            add([...e.dataTransfer.files]);
          }}
        >
          <EmptyBench
            tool={tool}
            drag={drag}
            action="Choose videos"
            note="Two to ten clips, in your order. The first one sets the frame, the rest fit inside it."
            formats="MP4, WebM, MOV · 500 MB together"
          />
        </button>
      ) : (
        <section className="desk merge-desk">
          <div className="filebar">
            <span className="bench-kicker">On the bench</span>
            <strong>
              {clips.length} {clips.length === 1 ? "clip" : "clips"} ·{" "}
              {clock(total)} together
            </strong>
            <small>{bytes(size)}</small>
          </div>
          {result && out ? (
            <div className="controls">
              <h2 role="status" className="done-title">Ready <em>to save</em></h2>
              <video controls playsInline src={out} />
              <FileSheet
                name="drift-merged.mp4"
                detail={
                  "MP4 · " +
                  bytes(result.size) +
                  " · " +
                  clock(total) +
                  " · " +
                  clips[0].width +
                  " × " +
                  clips[0].height +
                  " · made on this device"
                }
              />
              <a className="primary" download="drift-merged.mp4" href={out}>
                <Download size={18} /> Download MP4
              </a>
              <button className="ghost" onClick={() => save(null)}>Adjust clips</button>
            </div>
          ) : (
            <div className="controls">
              <ol className="clip-list" ref={list}>
                {clips.map((clip, i) => (
                  <li
                    key={clip.key}
                    className={
                      (held?.from === i ? "held " : "") +
                      (held && held.to === i && held.from !== i
                        ? held.to > held.from ? "drop-after" : "drop-before"
                        : "")
                    }
                  >
                    <span
                      className="clip-grip"
                      role="presentation"
                      title="Drag to reorder"
                      {...grip(i)}
                    >
                      <GripVertical size={17} />
                    </span>
                    <span className="clip-number" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <img src={clip.thumb} alt="" />
                    <span className="clip-name">
                      <b>{clip.file.name}</b>
                      <small>
                        {i + 1} · {clock(clip.duration)} · {clip.width} ×{" "}
                        {clip.height}
                        {clip.hasAudio ? "" : " · silent"}
                        {i === 0 ? " · sets the frame" : ""}
                      </small>
                    </span>
                    <span className="clip-actions">
                      <button
                        aria-label={"Move " + clip.file.name + " earlier"}
                        disabled={busy || i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        aria-label={"Move " + clip.file.name + " later"}
                        disabled={busy || i === clips.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button
                        aria-label={"Remove " + clip.file.name}
                        disabled={busy}
                        onClick={() => {
                          save(null);
                          setClips(clips.filter((c) => c !== clip));
                        }}
                      >
                        <X size={16} />
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
              <button
                className="add-clips"
                disabled={busy || clips.length >= 10}
                onClick={() => picker.current.click()}
              >
                <Plus size={16} /> Add more clips
              </button>
              <small>
                {clips.length} clips · {clock(total)} together · {bytes(size)}.
                The first clip sets the frame, the rest fit inside it with black
                bars, never stretched. Drag the grip to reorder.
              </small>
              <button
                aria-live="polite"
                className="primary"
                disabled={busy || clips.length < 2}
                onClick={run}
                style={
                  progress >= 0 && busy
                    ? {
                        background:
                          "linear-gradient(90deg,var(--export-fill,#dd4206) " +
                          progress +
                          "%,var(--export-track,#74361f) " +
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
                    "Merging " + progress + "%"
                  )
                ) : clips.length < 2 ? (
                  "Add at least one more clip"
                ) : (
                  <>
                    Merge into MP4 <ArrowRight size={18} />
                  </>
                )}
              </button>
              {busy && (
                <>
                  <small className="working-note">
                    Working on this device. Keep this tab open and the file
                    lands in your downloads when it is done.
                  </small>
                  <button className="ghost" onClick={() => job.current.abort()}>
                    Cancel merge
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      )}
      {error && <p className="error-note">{error}</p>}
      <BenchPrivacy>Your files stay on this device</BenchPrivacy>
    </main>
  );
}
