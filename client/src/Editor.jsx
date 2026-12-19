import { AudioResult } from "./AudioBar.jsx";
import Timeline from "./Timeline.jsx";
import SplitBar from "./SplitBar.jsx";
import { toast, useErrorToast } from "./Toast.jsx";
import { BenchPrivacy, EmptyBench, FileSheet, ToolHead } from "./Bench.jsx";
import { downloadZip } from "./zip.js";
import {
  compressionPlan,
  copySpeedCommand,
  FILE_LIMIT_MB,
  maxParts,
} from "./export-options.js";
import { timestamp } from "./time.js";
import { useEffect, useRef, useState } from "react";
import {
  FileVideo,
  Download,
  Scissors,
  Minimize2,
  X,
  ArrowRight,
} from "lucide-react";
const levels = [
  { name: "Smaller", max: 854, crf: 33, bpp: 1.5, ratio: 0.32 },
  { name: "Balanced", max: 1280, crf: 29, bpp: 2.3, ratio: 0.55 },
  { name: "Sharper", max: 1920, crf: 24, bpp: 3.3, ratio: 0.8 },
];
export const bytes = (n) =>
  n < 1e6 ? Math.ceil(n / 1000) + " KB" : (n / 1e6).toFixed(1) + " MB";
export const clock = (n) =>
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
  const { id } = tool;
  const trim = id === "trim",
    gif = id === "gif",
    resize = id === "resize",
    trimmer = trim || id === "cut",
    clip = trimmer || gif,
    audio = trim || id === "extract";

  const Player = trim ? "audio" : "video",
    Output = audio ? "audio" : gif ? "img" : "video",
    Icon = id === "compress" ? Minimize2 : clip ? Scissors : FileVideo;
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
  const [pieces, setPieces] = useState(null);
  const [stage, setStage] = useState("");
  const [zipping, setZipping] = useState(null);
  useErrorToast(error);
  const src = useURL(file),
    out = useURL(result),
    busy = progress !== null;
  const ext = audio
    ? "mp3"
    : gif
      ? "gif"
      : id === "convert"
        ? (s.format || "MP4").toLowerCase()
        : "mp4";
  const [pieceURLs, setPieceURLs] = useState([]);
  useEffect(() => {
    const urls = (pieces || []).map((piece) => URL.createObjectURL(piece.blob));
    setPieceURLs(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [pieces]);
  // The preview runs at the chosen speed, pitch preserved by the browser,
  // so the export holds no surprises.
  useEffect(() => {
    if (id === "speed" && player.current && s.speed)
      player.current.playbackRate = s.speed;
  }, [id, s.speed, meta]);
  useEffect(() => () => job.current?.abort(), []);
  function clear() {
    save(null);
    setPieces(null);
    fail("");
    preview.current = false;
  }
  // All the split parts as one zip. The parts are stored, not squeezed
  // again, and the checksum pass streams them, so a large split shows a
  // percent instead of freezing on a dead button.
  async function zipPieces() {
    setZipping(0);
    try {
      await downloadZip(
        pieces.map((piece) => ({
          name: base + "-part-" + piece.index + ".mp4",
          blob: piece.blob,
        })),
        "drift-split-" + base + ".zip",
        setZipping,
      );
    } catch (e) {
      toast(
        e instanceof Error && /over 4 GB/.test(e.message)
          ? e.message
          : "The zip could not be made. Save the parts individually instead.",
      );
    } finally {
      setZipping(null);
    }
  }
  function change(k, v) {
    // Export preferences leave the current selection preview running.
    if (trimmer && ["fade", "rate", "quality"].includes(k)) {
      save(null);
      fail("");
    } else clear();
    settings((old) => ({
      ...old,
      ...(k === "parts" && { cuts: undefined }),
      [k]: v,
    }));
  }
  function select(f) {
    if (busy || !f) return;
    clear();
    if (!f.size || f.size > FILE_LIMIT_MB * 1e6)
      return fail(`Choose a nonempty file up to ${FILE_LIMIT_MB} MB.`);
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
      quality: "High",
      fastSplit: d >= 60,
      parts: 3,
      format: "MP4",
      speed: 2,
      mute: false,
      size: "720x1280",
      fit: "Fit",
      level: levels[1],
    });
  }
  // Analyze each selection once, before enabling export. Preview and
  // export always use the same cuts, even if the user clicks immediately.
  useEffect(() => {
    if (
      id !== "split" ||
      !file ||
      !meta ||
      maxParts(meta.duration) < 2 ||
      s.cuts !== undefined
    )
      return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let cuts = null;
      try {
        const { suggestCuts } = await import("./split-video.js");
        cuts = await suggestCuts(
          file,
          meta.duration,
          s.parts,
          controller.signal,
        );
      } catch {
        /* Keep equal parts for unsupported containers. */
      }
      if (!controller.signal.aborted) settings((old) => ({ ...old, cuts }));
    }, 100);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, file, meta, s.parts, s.cuts]);
  const analyzing =
    id === "split" &&
    meta &&
    maxParts(meta.duration) >= 2 &&
    s.cuts === undefined;
  const aligned = s.fastSplit ? s.cuts : null;
  const duration = clip ? s.end - s.start : meta?.duration;
  const invalid =
    (clip &&
      (s.start === "" ||
        s.end === "" ||
        s.start < 0 ||
        s.end > meta?.duration ||
        duration <= 0 ||
        (gif && duration > 20.000001))) ||
    (id === "split" && meta && maxParts(meta.duration) < 2);
  const plan =
    meta && id === "compress"
      ? compressionPlan(meta, file.size, s.level)
      : null;
  async function run() {
    player.current.pause();
    clear();
    const controller = new AbortController();
    job.current = controller;
    report(-1);
    try {
      const cut =
        id === "cut" && !s.fade
          ? { start: s.start, end: s.end, quality: s.quality }
          : null;
      if (gif) {
        const result = await import("./gif.js")
          .then((m) => m.makeGif(file, s, controller.signal, report))
          .catch(() => null);
        controller.signal.throwIfAborted();
        if (result?.size) {
          save(result);
          return;
        }
      }
      if (cut || resize || (plan && window.VideoEncoder)) {
        const { fastVideo } = await import("./fast-video.js");
        const buffer = await fastVideo(
          file,
          resize
            ? { resize: true, size: s.size, fit: s.fit }
            : plan && { ...plan, capFrames: s.level !== levels[2] },
          controller.signal,
          report,
          cut,
        ).catch(() => null);
        controller.signal.throwIfAborted();
        if (buffer?.size || buffer?.byteLength) {
          save(new Blob([buffer], { type: "video/mp4" }));
          return;
        }
        report(-1);
      }
      if (id === "speed") {
        const { streamSpeed } = await import("./packet-copy.js");
        const result = await streamSpeed(
          file,
          s.speed,
          s.mute,
          controller.signal,
          report,
        ).catch(() => null);
        controller.signal.throwIfAborted();
        if (result?.size) {
          save(result);
          return;
        }
        report(-1);
      }
      if (id === "convert" || (id === "speed" && s.mute)) {
        // The browser engine first: it streams, so a long conversion
        // or muted speed change never holds the whole input and
        // output in FFmpeg WASM memory. Speed with sound keeps the
        // WASM path, where atempo preserves pitch.
        const { fastConvert, fastMutedSpeed } = await import("./fast-video.js");
        const buffer = await (
          id === "convert"
            ? fastConvert(
                file,
                s.format,
                s.quality,
                meta,
                controller.signal,
                report,
              )
            : fastMutedSpeed(file, s.speed, controller.signal, report)
        ).catch(() => null);
        controller.signal.throwIfAborted();
        if (buffer?.size || buffer?.byteLength) {
          save(
            new Blob([buffer], {
              type: {
                mp4: "video/mp4",
                mov: "video/quicktime",
                mkv: "video/x-matroska",
                webm: "video/webm",
              }[ext],
            }),
          );
          return;
        }
        report(-1);
      }
      if (id === "split") {
        const { splitVideo } = await import("./split-video.js");
        const parts = await splitVideo(
          file,
          meta,
          s.parts,
          controller.signal,
          report,
          setStage,
          aligned,
        );
        controller.signal.throwIfAborted();
        setPieces(parts);
        return;
      }
      const { encode, command } = await import("./encode.js");
      // Speed progress is measured in output seconds: four times faster
      // is a quarter as much video to write.
      const written = id === "speed" ? duration / s.speed : duration;
      if (id === "speed" && !s.mute) {
        const { isAvc } = await import("./packet-copy.js");
        if (await isAvc(file).catch(() => false)) {
          const copied = await encode(
            file,
            copySpeedCommand(s.speed),
            written,
            controller.signal,
            report,
          ).catch(() => null);
          controller.signal.throwIfAborted();
          if (copied?.length) {
            save(new Blob([copied], { type: "video/mp4" }));
            return;
          }
        }
      }
      const data = await encode(
        file,
        command(id, { ...s, plan }, duration),
        written,
        controller.signal,
        report,
      );
      save(
        new Blob([data], {
          type: audio
            ? "audio/mpeg"
            : gif
              ? "image/gif"
              : {
                  mp4: "video/mp4",
                  mov: "video/quicktime",
                  mkv: "video/x-matroska",
                  webm: "video/webm",
                }[ext],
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
      setStage("");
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
  const base = file?.name.replace(/\.[^.]+$/, "");
  const name = base + "-" + (id === "speed" ? s.speed + "x" : id) + "." + ext;
  return (
    <main className="editor bench">
      <ToolHead tool={tool} />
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
          <EmptyBench
            tool={tool}
            drag={drag}
            action={"Choose " + (trim ? "audio" : "video")}
            note={
              trim
                ? "It opens on this device and stays here. Cut it, hear the loop, save the piece you kept."
                : "It opens on this device and stays here. Nothing is uploaded, whatever the size."
            }
            formats={
              (trim
                ? "MP3, WAV, M4A"
                : id === "extract"
                  ? "MP4, MOV, WebM"
                  : "MP4, WebM, MOV") +
              " · up to " +
              FILE_LIMIT_MB +
              " MB"
            }
          />
        </button>
      ) : (
        <section
          className={
            (id === "cut" || gif) && !result ? "desk video-desk" : "desk"
          }
          onPointerDownCapture={
            clip
              ? (event) => {
                  event.currentTarget.dataset.pointer = "true";
                }
              : undefined
          }
          onKeyDownCapture={
            clip
              ? (event) => {
                  delete event.currentTarget.dataset.pointer;
                }
              : undefined
          }
          onBlurCapture={
            clip
              ? (event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    delete event.currentTarget.dataset.pointer;
                }
              : undefined
          }
        >
          <div className="filebar">
            <span className="bench-kicker">On the bench</span>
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
          <div
            className={
              "workarea " +
              (clip && !result
                ? "cut-layout sound-desk"
                : id === "split"
                  ? "split-layout"
                  : "")
            }
          >
            <div className="viewer" hidden={trim || (clip && !!result)}>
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
                  controls={!clip}
                  disablePictureInPicture={gif}
                  onContextMenu={gif ? (e) => e.preventDefault() : undefined}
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
                {pieces ? (
                  <>
                    <h2 role="status" className="done-title">{pieces.length} parts <em>ready</em></h2>
                    <button
                      className="primary"
                      disabled={zipping !== null}
                      onClick={zipPieces}
                    >
                      <Download size={18} />
                      {zipping !== null
                        ? `Zipping ${zipping}%…`
                        : `Download all (.zip) · ${bytes(pieces.reduce((n, p) => n + p.blob.size, 0))}`}
                    </button>
                    <ol className="part-list">
                      {pieces.map((piece, i) => (
                        <li key={piece.index}>
                          <span>
                            <b>Part {piece.index}</b>
                            <small>
                              {timestamp(piece.start)} to {timestamp(piece.end)}
                              {" · "}
                              {bytes(piece.blob.size)}
                            </small>
                          </span>
                          <a
                            download={base + "-part-" + piece.index + ".mp4"}
                            href={pieceURLs[i]}
                          >
                            <Download size={16} /> Save
                          </a>
                        </li>
                      ))}
                    </ol>
                    <small>
                      Save the zip, or each part on its own, before leaving
                      the page. Nothing is kept anywhere else.
                    </small>
                    <button className="ghost" onClick={clear}>Adjust settings</button>
                  </>
                ) : result && out ? (
                  <>
                    <h2 role="status" className="done-title">Ready <em>to save</em></h2>
                    {trimmer ? (
                      <AudioResult video={!trim} src={out} />
                    ) : ext === "mkv" || ext === "mov" ? (
                      <p>
                        This browser may not preview {ext.toUpperCase()}, so
                        there is no player here. The file itself is ready.
                      </p>
                    ) : (
                      <Output
                        controls={!gif}
                        playsInline
                        src={out}
                        alt="Exported loop"
                      />
                    )}
                    <FileSheet
                      name={name}
                      detail={
                        ext.toUpperCase() +
                        " · " +
                        bytes(result.size) +
                        (id === "compress"
                          ? result.size < file.size
                            ? " · " +
                              Math.round((1 - result.size / file.size) * 100) +
                              "% smaller"
                            : " · No size saving. Try Smaller."
                          : "") +
                        " · made on this device"
                      }
                    />
                    <a className="primary" download={name} href={out}>
                      <Download size={18} />
                      Download {ext.toUpperCase()}
                    </a>
                    <button className="ghost" onClick={clear}>Adjust settings</button>
                  </>
                ) : (
                  <>
                    <fieldset disabled={busy}>
                      {clip && (
                        <Timeline
                          {...{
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
                          }}
                        />
                      )}
                      {id === "cut" &&
                        choices("Export quality", "quality", [
                          "Compact",
                          "Balanced",
                          "High",
                        ])}
                      {trimmer && (
                        <label>
                          <input
                            type="checkbox"
                            checked={s.fade}
                            onChange={(e) => change("fade", e.target.checked)}
                          />{" "}
                          Fade in and out{!trim && " on export"}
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
                      {plan && (
                        <div className="compression">
                          <div className="size-comparison">
                            <span>
                              Original<strong>{bytes(file.size)}</strong>
                            </span>
                            <ArrowRight />
                            <span>
                              Target
                              <strong>
                                ≈{" "}
                                {bytes(
                                  ((plan.bitrate + 128000) * duration) / 8,
                                )}
                              </strong>
                            </span>
                          </div>
                          {levels.map((v, i) => (
                            <button
                              key={v.name}
                              aria-pressed={s.level === v}
                              onClick={() => change("level", v)}
                            >
                              <span className="quality-bars">
                                {[0, 1, 2].map((n) => (
                                  <i
                                    key={n}
                                    style={{
                                      height: 8 + n * 6,
                                      opacity: n <= i ? 1 : 0.24,
                                    }}
                                  />
                                ))}
                              </span>
                              <span>
                                <b>{v.name}</b>
                                <small>
                                  {
                                    [
                                      "Quick · up to 30 fps",
                                      "Everyday · up to 30 fps",
                                      "More detail",
                                    ][i]
                                  }
                                </small>
                              </span>
                              <small>
                                {compressionPlan(meta, file.size, v).width} ×{" "}
                                {compressionPlan(meta, file.size, v).height}
                              </small>
                            </button>
                          ))}
                          <small>
                            Target size varies by encoder and audio track
                          </small>
                        </div>
                      )}

                      {id === "split" &&
                        (maxParts(meta.duration) < 2 ? (
                          <p>This video is too short to split.</p>
                        ) : (
                          <SplitBar
                            {...{
                              meta,
                              parts: s.parts,
                              change,
                              player,
                              suggestion: s.cuts,
                              aligned,
                            }}
                          />
                        ))}
                      {id === "convert" && (
                        <>
                          {choices("Convert to", "format", [
                            "MP4",
                            "MOV",
                            "MKV",
                            "WebM",
                          ])}
                          {choices("Export quality", "quality", [
                            "Compact",
                            "Balanced",
                            "High",
                          ])}
                          <small>
                            {s.format === "WebM"
                              ? "WebM for a website. On a browser without a native VP8 encoder it is the slowest format here, so keep the clip short."
                              : s.format === "MKV"
                                ? "MKV for desktop players like VLC. Phones and chat apps often refuse it."
                                : s.format === "MOV"
                                  ? "MOV for Apple editors and players."
                                  : "MP4 plays in the most places."}{" "}
                            {s.quality === "High"
                              ? "High reuses compatible video without re-encoding."
                              : "Changing quality re-encodes the entire video."}
                          </small>
                        </>
                      )}
                      {id === "speed" && (
                        <>
                          {choices(
                            "Speed",
                            "speed",
                            [0.25, 0.5, 0.75, 1.25, 1.5, 2, 3, 4],
                            (v) => v + "x",
                          )}
                          <small>
                            {clock(meta.duration)} becomes{" "}
                            {clock(meta.duration / s.speed)}. The preview
                            already plays at {s.speed}x, with voices at their
                            own pitch.
                            {s.speed < 1 &&
                              " Slow motion adds no new frames, so a normal recording moves in small steps."}
                          </small>
                          <label>
                            <input
                              type="checkbox"
                              checked={s.mute}
                              onChange={(e) => change("mute", e.target.checked)}
                            />{" "}
                            Remove the sound
                          </label>
                        </>
                      )}
                    </fieldset>
                    <button
                      aria-live="polite"
                      className="primary"
                      disabled={busy || invalid || !!analyzing}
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
                          stage + "Exporting " + progress + "%"
                        )
                      ) : (
                        <>
                          {id === "split"
                            ? analyzing
                              ? "Checking cut points…"
                              : "Export " + s.parts + " parts"
                            : "Export " + ext.toUpperCase()}
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>
                    {busy && (
                      <>
                        <small className="working-note">
                          Working on this device. Keep this tab open and the
                          file lands in your downloads when it is done.
                        </small>
                        <button
                          className="ghost"
                          onClick={() => job.current.abort()}
                        >
                          Cancel export
                        </button>
                      </>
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
      {error && <p className="error-note">{error}</p>}
      <BenchPrivacy>Your file stays on this device</BenchPrivacy>
    </main>
  );
}
