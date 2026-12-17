import { useState, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Link2,
  X,
  ArrowRight,
  Moon,
  Sun,
  Volume2,
  Download,
  Check,
  Play,
  LoaderCircle,
  Clipboard,
} from "lucide-react";
import { lookup, prepare } from "./features/download/api";
import "@fontsource-variable/inter";

const sample = {
  title: "Sunset over the Pines",
  channel: "Drift Studio",
  image: "/sunset.jpg",
  seconds: 6,
  options: [1080, 720, 480, 360].map((height, i) => ({
    height,
    bytes: [800073, 383311, 226559, 162717][i],
  })),
};
function duration(n) {
  return [
    Math.floor(n / 3600) || null,
    Math.floor(n / 60) % 60,
    Math.floor(n % 60),
  ]
    .filter((v) => v !== null)
    .map((v, i) => (i ? String(v).padStart(2, "0") : v))
    .join(":");
}
function Waves() {
  return (
    <svg
      className="waves"
      aria-hidden="true"
      viewBox="0 0 1440 340"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={`M-30 ${50 + i * 12} C105 ${-42 + i * 14} 120 ${294 - i * 4} 284 ${171 + i * 4} S520 230 720 204 S936 140 1110 ${185 + i * 4} S1330 ${-53 + i * 14} 1470 ${42 + i * 12}`}
        />
      ))}
    </svg>
  );
}
export default function App() {
  const [dark, theme] = useState(() => localStorage.theme === "dark");
  const [link, setLink] = useState("");
  const [video, show] = useState(sample);
  const [height, select] = useState(1080);
  const [error, fail] = useState("");
  const [busy, status] = useState(null);
  const [ready, save] = useState("");
  const controller = useRef(),
    input = useRef(),
    help = useRef();
  const reduce = useReducedMotion();
  function change(value) {
    controller.current?.abort();
    setLink(value);
    status(null);
    fail("");
    save("");
    select(1080);
    show(value ? null : sample);
  }
  async function perform(fetching) {
    if (busy) return;
    if (fetching && !link.trim()) {
      input.current.focus();
      fail("Paste a YouTube video or Shorts link first.");
      return;
    }
    const job = new AbortController();
    controller.current = job;
    status({ stage: fetching ? "Fetching video" : "Preparing MP4" });
    fail("");
    save("");
    try {
      if (fetching) {
        const info = await lookup(link.trim(), job.signal);
        if (job.signal.aborted) return;
        show(info);
        select(
          info.options.find((o) => o.height <= 1080)?.height ||
            info.options[0].height,
        );
      } else {
        const url =
          video === sample
            ? "/sunset" + (height === 1080 ? "" : "-" + height) + ".mp4"
            : await prepare(video.key, height, job.signal, (event) => {
                if (!job.signal.aborted) status(event);
              });
        if (job.signal.aborted) return;
        save(url);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "Drift-" + height + "p.mp4";
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
      }
    } catch (e) {
      if (!job.signal.aborted)
        fail(
          e instanceof TypeError
            ? "Could not connect. Check your connection and retry."
            : e.message,
        );
    } finally {
      if (!job.signal.aborted) status(null);
    }
  }
  return (
    <div className={dark ? "page dark" : "page"}>
      <header>
        <div className="brand">
          <span aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Drift
        </div>
        <button onClick={() => help.current.showModal()}>How it works</button>
        <button
          className="theme"
          aria-label={dark ? "Use light mode" : "Use dark mode"}
          onClick={() => {
            localStorage.theme = dark ? "light" : "dark";
            theme(!dark);
          }}
        >
          {dark ? <Moon /> : <Sun />}
        </button>
      </header>
      <Waves />
      <main>
        <h1>
          Save videos in a <em>snap.</em>
        </h1>
        <p className="intro">Download YouTube videos and Shorts in MP4.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            perform(true);
          }}
        >
          <div className="field">
            <Link2 />
            <input
              ref={input}
              aria-label="YouTube link"
              inputMode="url"
              value={link}
              onChange={(e) => change(e.target.value)}
              placeholder="Paste a YouTube link here"
            />
            {link ? (
              <button
                type="button"
                aria-label="Clear link"
                onClick={() => {
                  change("");
                  input.current.focus();
                }}
              >
                <X />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Paste link"
                title="Paste link"
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    if (!input.current.value) change(text.trim());
                  } catch {
                    fail("Paste directly into the link field.");
                    input.current.focus();
                  }
                }}
              >
                <Clipboard />
              </button>
            )}
          </div>
          <button className="primary" disabled={!!busy}>
            {busy && !video ? (
              <>
                Fetching…
                <LoaderCircle className="animate-spin" />
              </>
            ) : (
              <>
                Fetch video <ArrowRight />
              </>
            )}
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        {video && (
          <motion.section
            key={video.key || "sample"}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="details">
              <div className="thumb">
                {video === sample ? (
                  <video
                    controls
                    preload="metadata"
                    playsInline
                    poster={video.image}
                    src="/sunset.mp4"
                    aria-label="Sunset over the Pines"
                  />
                ) : (
                  <img src={video.image} alt="" />
                )}
                {video.seconds > 0 && <small>{duration(video.seconds)}</small>}
              </div>
              <div>
                <div className="tag">
                  <Play size={18} fill="currentColor" />
                  {video === sample
                    ? "Sample video"
                    : video.short
                      ? "YouTube Short"
                      : "YouTube video"}
                </div>
                <h2>{video.title}</h2>
                <div className="channel">
                  <b>{video.channel?.[0]}</b>
                  {video.channel}
                </div>
              </div>
            </div>
            <fieldset disabled={!!busy}>
              <legend>Video quality</legend>
              <span className="audio">
                <Volume2 size={18} /> MP4 · Audio included
              </span>
              <div className="options">
                {video.options.map((o) => (
                  <label key={o.height}>
                    <input
                      className="sr-only"
                      type="radio"
                      name="quality"
                      checked={height === o.height}
                      onChange={() => {
                        select(o.height);
                        save("");
                        fail("");
                      }}
                    />
                    {o.height}p
                    {o.bytes > 0 && (
                      <span>
                        {o.bytes < 1e6
                          ? Math.round(o.bytes / 1000) + " KB"
                          : "≈ " + (o.bytes / 1e6).toFixed(1) + " MB"}
                      </span>
                    )}
                    {height === o.height && <Check size={18} />}
                  </label>
                ))}
              </div>
            </fieldset>
            <button
              className="primary download"
              disabled={!!busy}
              onClick={() => perform(false)}
            >
              {busy ? (
                <>
                  {busy.stage} {busy.percent != null ? busy.percent + "%" : "…"}
                </>
              ) : (
                <>
                  <Download />
                  Download MP4
                </>
              )}
            </button>
            <div role="status">
              {busy && (
                <progress
                  aria-label={busy.stage}
                  max="100"
                  value={busy.percent}
                />
              )}{" "}
              {ready && (
                <p>
                  MP4 ready.{" "}
                  <a href={ready} download={"Drift-" + height + "p.mp4"}>
                    Save again
                  </a>
                </p>
              )}
            </div>
          </motion.section>
        )}
        <footer>
          Only download content you own or have permission to use.
        </footer>
      </main>
      <dialog ref={help} aria-labelledby="guide">
        <button aria-label="Close" onClick={() => help.current.close()}>
          <X />
        </button>
        <h2 id="guide">How it works</h2>
        <ol>
          <li>
            Paste a public YouTube video or Shorts link and select Fetch video.
          </li>
          <li>
            Choose an available MP4 quality. Higher resolutions usually mean
            larger files.
          </li>
          <li>
            Select Download MP4 and keep this page open while Drift prepares
            your file.
          </li>
        </ol>
        <p>Clear the link to try the sample clip.</p>
      </dialog>
    </div>
  );
}
