import { useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Clipboard,
  Clock,
  Copy,
  Download,
  Link2,
  LoaderCircle,
  Play,
  X,
} from "lucide-react";
import { transcript, transcriptTrack } from "./features/download/api";
import Headline from "./components/Headline";
import {
  clock,
  transcriptName,
  transcriptSrt,
  transcriptText,
  transcriptVtt,
  wordCount,
} from "./transcript.js";

const groups = [
  ["manual", "Subtitles written by a person"],
  ["auto", "Auto captions"],
  ["translated", "Machine translated auto captions"],
];
const labels = { manual: "Manual", auto: "Auto", translated: "Translated" };

export default function Transcript() {
  const [link, setLink] = useState("");
  const [video, show] = useState(null);
  const [error, fail] = useState("");
  const [busy, setBusy] = useState("");
  const [stamps, setStamps] = useState(true);
  const [copied, setCopied] = useState(false);
  const controller = useRef(),
    input = useRef();

  function change(value) {
    controller.current?.abort();
    setLink(value);
    setBusy("");
    fail("");
    show(null);
    setCopied(false);
  }

  async function fetchTranscript() {
    if (busy) return;
    if (!link.trim()) {
      input.current.focus();
      return fail("Paste a public YouTube video or Short link.");
    }
    const job = new AbortController();
    controller.current = job;
    setBusy("fetch");
    fail("");
    show(null);
    try {
      const info = await transcript(link.trim(), job.signal);
      if (!job.signal.aborted) show(info);
    } catch (e) {
      if (!job.signal.aborted)
        fail(
          e instanceof TypeError
            ? "Could not connect. Check your connection and retry."
            : e.message,
        );
    } finally {
      if (!job.signal.aborted) setBusy("");
    }
  }

  async function switchTrack(id) {
    const job = new AbortController();
    controller.current = job;
    setBusy("track");
    fail("");
    setCopied(false);
    try {
      const next = await transcriptTrack(video.key, id, job.signal);
      if (!job.signal.aborted) show({ ...video, ...next });
    } catch (e) {
      if (!job.signal.aborted) fail(e.message);
    } finally {
      if (!job.signal.aborted) setBusy("");
    }
  }

  const track = video?.tracks.find((t) => t.id === video.track);
  function save(extension, body) {
    const url = URL.createObjectURL(
      new Blob([body], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = transcriptName(video.title, track?.code, extension);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main>
      <Headline path="/youtube-transcript/" format="mp4" />
      <p className="intro">
        Read the captions of a public YouTube video or Short, then copy them or
        save TXT, SRT or VTT.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchTranscript();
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
            placeholder="Paste a link from YouTube"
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
          {busy === "fetch" ? (
            <>
              Fetching…
              <LoaderCircle className="animate-spin" />
            </>
          ) : (
            <>
              Get transcript <ArrowRight />
            </>
          )}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {video && (
        <section className="transcript" key={video.key}>
          <div className={video.portrait ? "details portrait" : "details"}>
            <div className="thumb">
              <Play className="cover-icon" aria-hidden="true" />
              <img
                src={video.image}
                referrerPolicy="no-referrer"
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
              {video.seconds > 0 && <small>{clock(video.seconds)}</small>}
            </div>
            <div>
              <div className="tag">
                <Play size={18} fill="currentColor" />
                {video.short ? "YouTube Short" : "YouTube video"}
              </div>
              <h2 dir="auto">{video.title}</h2>
              <div className="channel">
                <b>{video.channel?.[0]}</b>
                {video.channel}
              </div>
            </div>
          </div>

          <div className="transcript-tools">
            <label>
              Captions
              <select
                value={video.track}
                disabled={!!busy}
                onChange={(e) => switchTrack(e.target.value)}
              >
                {groups.map(
                  ([kind, title]) =>
                    video.tracks.some((t) => t.kind === kind) && (
                      <optgroup key={kind} label={title}>
                        {video.tracks
                          .filter((t) => t.kind === kind)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({labels[t.kind]})
                            </option>
                          ))}
                      </optgroup>
                    ),
                )}
              </select>
            </label>
            <button
              type="button"
              aria-pressed={stamps}
              onClick={() => setStamps(!stamps)}
            >
              <Clock size={16} /> Timestamps
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    transcriptText(video.segments, stamps),
                  );
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  fail(
                    "Copying was refused by the browser. Download the TXT instead.",
                  );
                }
              }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copied" : "Copy"}
            </button>
            <span className="transcript-files">
              {[
                ["txt", () => transcriptText(video.segments, stamps)],
                ["srt", () => transcriptSrt(video.segments)],
                ["vtt", () => transcriptVtt(video.segments)],
              ].map(([extension, body]) => (
                <button
                  key={extension}
                  type="button"
                  onClick={() => save(extension, body())}
                >
                  <Download size={15} /> {extension.toUpperCase()}
                </button>
              ))}
            </span>
          </div>
          <p className="transcript-count" role="status">
            {busy === "track"
              ? "Loading that track…"
              : video.segments.length +
                " lines · " +
                wordCount(video.segments).toLocaleString() +
                " words" +
                (track?.kind === "auto"
                  ? " · YouTube auto captions, so names and numbers can be wrong"
                  : track?.kind === "translated"
                    ? " · machine translated from the auto captions"
                    : "")}
          </p>
          <div
            className="transcript-lines"
            tabIndex="0"
            aria-label="Transcript"
          >
            {video.segments.map((s, i) =>
              stamps ? (
                <p key={i}>
                  <a
                    href={
                      "https://www.youtube.com/watch?v=" +
                      video.id +
                      "&t=" +
                      Math.floor(s.start) +
                      "s"
                    }
                    target="_blank"
                    rel="noreferrer"
                    title="Open the video at this moment"
                  >
                    {clock(s.start)}
                  </a>
                  <span dir="auto">{s.text}</span>
                </p>
              ) : (
                <p key={i} className="plain" dir="auto">
                  {s.text}
                </p>
              ),
            )}
          </div>
        </section>
      )}
      <footer>Only use content you own or have permission to use.</footer>
    </main>
  );
}
