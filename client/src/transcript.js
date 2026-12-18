// Turning caption segments into files people can keep. Pure, so the exact
// SRT and VTT shapes are tested rather than hoped for.

export function clock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const parts = [
    Math.floor(whole / 3600),
    Math.floor(whole / 60) % 60,
    whole % 60,
  ];
  return (parts[0] ? parts : parts.slice(1))
    .map((part, i) => (i ? String(part).padStart(2, "0") : part))
    .join(":");
}

function stamp(seconds, mark) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const pad = (n, size = 2) => String(n).padStart(size, "0");
  return (
    pad(Math.floor(ms / 3600000)) +
    ":" +
    pad(Math.floor(ms / 60000) % 60) +
    ":" +
    pad(Math.floor(ms / 1000) % 60) +
    mark +
    pad(ms % 1000, 3)
  );
}

export const transcriptText = (segments, timestamps = true) =>
  segments
    .map((s) => (timestamps ? "[" + clock(s.start) + "] " : "") + s.text)
    .join("\n") + "\n";

export const transcriptSrt = (segments) =>
  segments
    .map(
      (s, i) =>
        i +
        1 +
        "\n" +
        stamp(s.start, ",") +
        " --> " +
        stamp(s.end, ",") +
        "\n" +
        s.text,
    )
    .join("\n\n") + "\n";

export const transcriptVtt = (segments) =>
  "WEBVTT\n\n" +
  segments
    .map(
      (s) => stamp(s.start, ".") + " --> " + stamp(s.end, ".") + "\n" + s.text,
    )
    .join("\n\n") +
  "\n";

export const wordCount = (segments) =>
  segments.reduce(
    (total, s) => total + s.text.split(/\s+/).filter(Boolean).length,
    0,
  );

// A file name a person recognises later, without the characters Windows
// and friends refuse.
export function transcriptName(title, code, extension) {
  const clean = String(title || "YouTube transcript")
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90)
    .replace(/[. ]+$/, "");
  return (
    (clean || "YouTube transcript") +
    (code ? " (" + code + ")" : "") +
    "." +
    extension
  );
}
