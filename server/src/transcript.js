// YouTube captions, read from the tracks yt-dlp already lists. Drift does
// not recognise speech itself: no captions on the video, no transcript.
//
// json3 is the cleanest format YouTube serves. The VTT of an auto-caption
// track rolls, repeating the line on screen in the next cue, so VTT is
// only a fallback and its repeated lines are dropped below.

const captionHosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
]);

// Caption addresses come from the extractor, never from the visitor, but
// they are still checked before the server fetches anything.
export function captionUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      captionHosts.has(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname === "/api/timedtext"
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

const formatsOf = (entries) =>
  (entries || [])
    .filter((f) => ["json3", "vtt"].includes(f.ext) && captionUrl(f.url))
    .sort((a, b) => (a.ext === "json3" ? -1 : 1) - (b.ext === "json3" ? -1 : 1))
    .map(({ ext, url }) => ({ ext, url }));

const translated = (entries) =>
  (entries || []).some((f) => {
    try {
      return new URL(f.url).searchParams.has("tlang");
    } catch {
      return false;
    }
  });

// Three honest groups. Manual subtitles were written by a person. Auto
// captions are YouTube's speech recognition in the video's own language.
// Everything else yt-dlp lists is that recognition machine translated,
// dozens of languages deep, so it is labelled as such and never default.
export function captionTracks(info) {
  const tracks = [];
  const add = (code, entries, kind) => {
    const formats = formatsOf(entries);
    if (!formats.length) return;
    const name = entries.find((f) => f.name)?.name || code;
    tracks.push({
      id: kind + ":" + code,
      code: code.replace(/-orig$/, ""),
      name: name.replace(/\s*\((?:Original|auto-generated)\)$/i, ""),
      kind,
      formats,
    });
  };
  for (const [code, entries] of Object.entries(info.subtitles || {}))
    add(code, entries, "manual");

  const automatic = Object.entries(info.automatic_captions || {});
  const originals = automatic.filter(([code]) => code.endsWith("-orig"));
  for (const [code, entries] of originals.length
    ? originals
    : automatic.filter(([, entries]) => !translated(entries)))
    add(code, entries, "auto");
  for (const [code, entries] of automatic)
    if (!code.endsWith("-orig") && translated(entries))
      add(code, entries, "translated");
  return tracks;
}

// A person's subtitles in the video's own language first, then any manual
// track, then the auto captions. A translation is only ever a choice.
export function defaultTrack(tracks, info = {}) {
  const own =
    tracks.find((t) => t.kind === "auto")?.code || info.language || "";
  const base = own.split("-")[0];
  return (
    tracks.find((t) => t.kind === "manual" && t.code === own) ||
    tracks.find(
      (t) => t.kind === "manual" && base && t.code.split("-")[0] === base,
    ) ||
    tracks.find((t) => t.kind === "manual") ||
    tracks.find((t) => t.kind === "auto") ||
    tracks[0]
  );
}

const entities = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
export function cleanText(value) {
  return String(value ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, body) => {
      if (body[0] === "#") {
        const point = parseInt(
          body.slice(body[1] === "x" ? 2 : 1),
          body[1] === "x" ? 16 : 10,
        );
        return point > 0 && point <= 0x10ffff
          ? String.fromCodePoint(point)
          : "";
      }
      return entities[body.toLowerCase()] ?? whole;
    })
    .replace(/\s+/g, " ")
    .trim();
}

// One line per moment: sorted, no rolling repeats, and a cue never runs
// past the next one, which is what makes the SRT readable in a player.
function tidy(segments) {
  const lines = [];
  for (const segment of segments
    .filter((s) => s.text && Number.isFinite(s.start))
    .sort((a, b) => a.start - b.start)) {
    const last = lines.at(-1);
    if (last?.text === segment.text) continue;
    // A rolling cue carries the previous line with the new words appended.
    if (
      last &&
      segment.start < last.end &&
      segment.text.startsWith(last.text + " ")
    )
      segment.text = segment.text.slice(last.text.length + 1);
    if (!segment.text || last?.text === segment.text) continue;
    lines.push(segment);
  }
  return lines.map((s, i) => {
    const next = lines[i + 1]?.start;
    let end = s.end > s.start ? s.end : s.start + 2;
    if (next > s.start) end = Math.min(end, next);
    return {
      start: Math.round(s.start * 1000) / 1000,
      end: Math.round(Math.max(end, s.start + 0.1) * 1000) / 1000,
      text: s.text,
    };
  });
}

export function parseJson3(body) {
  const data = JSON.parse(body);
  return tidy(
    (data.events || []).map((event) => ({
      start: (event.tStartMs || 0) / 1000,
      end: ((event.tStartMs || 0) + (event.dDurationMs || 0)) / 1000,
      text: cleanText((event.segs || []).map((s) => s.utf8 || "").join("")),
    })),
  );
}

const cueTime = (value) => {
  const parts = value.trim().replace(",", ".").split(":").map(Number);
  return parts.reduce((total, part) => total * 60 + part, 0);
};

export function parseVtt(body) {
  const segments = [];
  let shown = [];
  for (const block of String(body)
    .replace(/\r/g, "")
    .split(/\n{2,}/)) {
    const lines = block.split("\n");
    const at = lines.findIndex((line) => line.includes("-->"));
    if (at < 0) continue;
    const [start, end] = lines[at]
      .split("-->")
      .map((v) => cueTime(v.trim().split(" ")[0]));
    // Auto cues keep the previous line on screen above the new one.
    const text = lines
      .slice(at + 1)
      .map(cleanText)
      .filter(Boolean);
    const fresh = text.filter((line) => !shown.includes(line));
    shown = text;
    if (fresh.length) segments.push({ start, end, text: fresh.join(" ") });
  }
  return tidy(segments);
}

export function parseCaptions(body, ext) {
  return ext === "json3" ? parseJson3(body) : parseVtt(body);
}

// Fetch one caption file, following only redirects that still point at
// YouTube's timedtext endpoint. A transcript is text, so a few megabytes
// is already a very long video.
export async function fetchCaptions(track, signal, request = fetch) {
  let failure;
  for (const format of track.formats) {
    try {
      let url = captionUrl(format.url);
      for (let hop = 0; url && hop < 4; hop++) {
        const response = await request(url, {
          redirect: "manual",
          signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
            "Accept-Language": "en",
          },
        });
        if (response.status >= 300 && response.status < 400) {
          await response.body?.cancel();
          const next = response.headers.get("location");
          url = next && captionUrl(new URL(next, url).href);
          continue;
        }
        if (!response.ok) throw new Error("Captions " + response.status);
        const body = await response.text();
        if (body.length > 8_000_000) throw new Error("Captions too large");
        const segments = parseCaptions(body, format.ext);
        if (segments.length) return segments;
        throw new Error("Empty captions");
      }
      throw new Error("Caption redirect left YouTube");
    } catch (e) {
      if (signal.aborted) throw e;
      failure = e;
    }
  }
  throw failure || new Error("No caption format");
}
