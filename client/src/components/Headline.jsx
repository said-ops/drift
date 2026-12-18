import { audioFormats } from "../formats.js";
// Reserve the whole title from the first frame so wrapping stays stable.
export default function Headline({ format, path }) {
  const dedicated = path.startsWith("/youtube-to-");
  const transcript = path === "/youtube-transcript/";
  const social =
    path === "/tiktok-downloader/"
      ? "TikTok"
      : path === "/instagram-downloader/"
        ? "Instagram"
        : path === "/facebook-downloader/"
          ? "Facebook"
          : null;
  const prefix = transcript
    ? "YouTube "
    : social
      ? social + " "
      : dedicated
        ? "YouTube to "
        : audioFormats.includes(format)
          ? "Save audio in a "
          : "Save videos in a ";
  const accent = transcript
    ? "transcript"
    : social
      ? "downloader"
      : dedicated
        ? format.toUpperCase()
        : "snap.";
  function letters(text, start) {
    return [...text].map((letter, i) =>
      letter === " " ? (
        " "
      ) : (
        <span key={i} style={{ "--step": start + i }}>
          {letter}
        </span>
      ),
    );
  }
  return (
    <h1 className="typing" key={format} aria-label={prefix + accent}>
      <span aria-hidden="true">
        {letters(prefix, 0)}
        <em>{letters(accent, prefix.length)}</em>
      </span>
    </h1>
  );
}
