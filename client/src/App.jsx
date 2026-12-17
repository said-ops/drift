import { useState, useRef, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Link2,
  X,
  ArrowRight,
  Volume2,
  Music2,
  Film,
  Download,
  Check,
  Play,
  LoaderCircle,
  Clipboard,
} from "lucide-react";
import { lookup, prepare } from "./features/download/api";
import "@fontsource-variable/inter";
import Navigation from "./components/Navigation";
import Headline from "./components/Headline";
import { navigateQuality } from "./features/download/keyboard";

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
  const [video, show] = useState(null);
  const blog = location.pathname.startsWith("/blog");
  const [format, setFormat] = useState(
    location.pathname.startsWith("/youtube-to-mp3") ? "mp3" : "mp4",
  );
  const [bitrate, setBitrate] = useState(192);
  const mp3 = format === "mp3";
  const name = format.toUpperCase();
  const [height, select] = useState(1080);
  const [error, fail] = useState("");
  const [busy, status] = useState(null);
  const [ready, save] = useState("");
  const controller = useRef(),
    input = useRef();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!ready) return;
    const expire = () => {
      if (Date.now() >= ready.expires) {
        save("");
        fail("Your file expired. Prepare it again to download.");
      }
    };
    const timer = setTimeout(
      expire,
      Math.max(0, ready.expires - Date.now()) + 10,
    );
    window.addEventListener("focus", expire);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", expire);
    };
  }, [ready]);
  function change(value) {
    controller.current?.abort();
    setLink(value);
    status(null);
    fail("");
    save("");
    select(1080);
    show(null);
  }
  const quality = useRef(null),
    focusQuality = useRef(false);
  useEffect(() => {
    if (video && focusQuality.current) {
      focusQuality.current = false;
      if (
        document.activeElement === input.current ||
        document.activeElement === document.body
      )
        quality.current?.querySelector("input:checked")?.focus();
    }
  }, [video]);
  async function perform(fetching) {
    if (busy) return;
    if (fetching && !link.trim()) {
      input.current.focus();
      fail("Paste a YouTube video or Shorts link first.");
      return;
    }
    const job = new AbortController();
    controller.current = job;
    status({ stage: fetching ? "Fetching video" : "Preparing " + name });
    fail("");
    save("");
    try {
      if (fetching) {
        show(null);
        const info = await lookup(link.trim(), job.signal);
        if (job.signal.aborted) return;
        show(info);
        if (!info.options.length) setFormat("mp3");
        else if (!info.audioRates.length) setFormat("mp4");
        select(
          info.options.find((o) => o.height <= 1080)?.height ||
            info.options[0]?.height,
        );
      } else {
        const url = await prepare(
          video.key,
          { height, format, bitrate },
          job.signal,
          (event) => {
            if (!job.signal.aborted) status(event);
          },
        );
        if (job.signal.aborted) return;
        save({ url, expires: Date.now() + 599000 });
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
      <Navigation dark={dark} theme={theme} blog={blog} />
      {!blog && (
        <>
          <Waves />
          <main>
            <Headline format={format} />
            <p className="intro">
              {mp3
                ? "Save audio from YouTube videos and Shorts as MP3."
                : "Download YouTube videos and Shorts in MP4."}
            </p>
            <div className="formats" role="group" aria-label="Output format">
              {["mp4", "mp3"].map((f) => (
                <button
                  key={f}
                  aria-pressed={format === f}
                  disabled={
                    !!busy ||
                    (!!video &&
                      !(f === "mp3" ? video.audioRates : video.options).length)
                  }
                  onClick={() => {
                    if (format !== f) {
                      setFormat(f);
                      save("");
                      fail("");
                    }
                  }}
                >
                  {f === "mp3" ? (
                    <>
                      <Music2 size={17} />
                      MP3 Audio
                    </>
                  ) : (
                    <>
                      <Film size={17} />
                      MP4 Video
                    </>
                  )}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                focusQuality.current =
                  e.nativeEvent.submitter?.matches(":focus-visible") ||
                  document.activeElement === input.current;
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
                key={video.key}
                transition={{
                  duration: reduce ? 0 : 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div
                  className={
                    video.short || video.portrait
                      ? "details portrait"
                      : "details"
                  }
                >
                  <div className="thumb">
                    <img src={video.image} alt="" />
                    {video.seconds > 0 && (
                      <small>{duration(video.seconds)}</small>
                    )}
                  </div>
                  <div>
                    <div className="tag">
                      <Play size={18} fill="currentColor" />
                      {video.short ? "YouTube Short" : "YouTube video"}
                    </div>
                    <h2>{video.title}</h2>
                    <div className="channel">
                      <b>{video.channel?.[0]}</b>
                      {video.channel}
                    </div>
                  </div>
                </div>
                <fieldset disabled={!!busy}>
                  <legend>{mp3 ? "Audio bitrate" : "Video quality"}</legend>
                  <span className="audio">
                    <Volume2 size={18} />{" "}
                    {mp3 ? "MP3 · Audio only" : "MP4 · Audio included"}
                  </span>
                  <div
                    className="options"
                    onKeyDown={navigateQuality}
                    ref={quality}
                  >
                    {mp3
                      ? video.audioRates.map((rate) => (
                          <label key={rate}>
                            <input
                              className="sr-only"
                              type="radio"
                              name="quality"
                              checked={bitrate === rate}
                              onChange={() => {
                                setBitrate(rate);
                                save("");
                                fail("");
                              }}
                            />
                            {rate} kbps
                            <span>
                              {video.seconds
                                ? "≈ " +
                                  ((video.seconds * rate) / 8000).toFixed(1) +
                                  " MB"
                                : "MP3"}
                            </span>
                            {bitrate === rate && <Check size={18} />}
                          </label>
                        ))
                      : video.options.map((o) => (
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
                {busy ? (
                  <div
                    className="primary download preparing"
                    role="progressbar"
                    aria-label={"Preparing " + name}
                    aria-valuenow={busy.percent}
                    aria-valuetext={
                      busy.stage +
                      (busy.percent == null ? "" : " " + busy.percent + "%")
                    }
                  >
                    <span
                      className={busy.percent == null ? "fill pending" : "fill"}
                      style={{ width: (busy.percent ?? 35) + "%" }}
                    />
                    <strong>
                      {busy.stage}
                      {busy.percent == null ? "…" : " · " + busy.percent + "%"}
                    </strong>
                  </div>
                ) : ready ? (
                  <a className="primary download" href={ready.url} download>
                    <Download />
                    Download {name}
                  </a>
                ) : (
                  <button
                    className="primary download"
                    onClick={() => perform(false)}
                  >
                    <Download />
                    Prepare {name}
                  </button>
                )}
                <div role="status">
                  {ready && (
                    <p>
                      {name} ready. Your download link is valid for 10 minutes.
                    </p>
                  )}
                </div>
              </motion.section>
            )}
            <footer>
              Only download content you own or have permission to use.
            </footer>
          </main>
        </>
      )}
    </div>
  );
}
