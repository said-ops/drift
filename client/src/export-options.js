export function command(id, s, duration) {
  const { start, end, width, fps, rate, fade, size, fit, level } = s;
  const clip = id === "trim" || id === "gif" || id === "cut";
  const input = [
    "-protocol_whitelist",
    "file,data",
    ...(clip ? ["-ss", String(start)] : []),
    "-i",
    "input",
    ...(clip ? ["-t", String(duration)] : []),
  ];
  if (id === "extract" || id === "trim") {
    const f = Math.min(0.25, duration / 2);
    return [
      ...input,
      "-map",
      "0:a:0",
      ...(id === "trim" && fade
        ? ["-af", `afade=t=in:d=${f},afade=t=out:st=${duration - f}:d=${f}`]
        : []),
      "-c:a",
      "libmp3lame",
      "-b:a",
      rate + "k",
      "out.mp3",
    ];
  }
  if (id === "gif")
    return [
      ...input,
      "-an",
      "-vf",
      `trim=duration=${duration},fps=${fps},scale=${width}:640:force_original_aspect_ratio=decrease:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer`,
      "-loop",
      "0",
      "out.gif",
    ];
  if (id === "cut") {
    const f = Math.min(0.25, duration / 2);
    const transition = (type) =>
      [
        type + "=t=in:d=" + f,
        type + "=t=out:st=" + (duration - f) + ":d=" + f,
      ].join(",");
    return [
      ...input,
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-vf",
      "pad=ceil(iw/2)*2:ceil(ih/2)*2" + (fade ? "," + transition("fade") : ""),
      ...(fade ? ["-af", transition("afade")] : []),
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      { Compact: "29", Balanced: "24", High: "20" }[s.quality] ?? "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "out.mp4",
    ];
  }

  if (id === "split") {
    // Fallback only: the browser engine cuts parts normally. One part
    // per command, a sane CRF and no faststart, because ultrafast CRF 22
    // plus a faststart copy of five 720p minutes is what ran the WASM
    // heap dry.
    const part = s.part;
    return [
      "-protocol_whitelist",
      "file,data",
      "-ss",
      String(part.start),
      "-i",
      "input",
      "-t",
      String(Number((part.end - part.start).toFixed(2))),
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-vf",
      evenPad,
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "25",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "part-" + part.index + ".mp4",
    ];
  }
  if (id === "speed")
    // No faststart and CRF 25, not 22: this re-encodes the whole file
    // in WASM memory beside the input, and a faststart second copy of
    // a long, slowed-down export is the split OOM all over again.
    // Pitch-preserved sound is why this stays in FFmpeg at all; muted
    // exports go through the browser engine first (fast-video.js).
    return [
      ...input,
      "-map",
      "0:v:0",
      ...(s.mute ? ["-an"] : ["-map", "0:a:0?"]),
      "-vf",
      evenPad + ",setpts=PTS/" + s.speed,
      ...(s.mute ? [] : ["-af", atempoChain(s.speed)]),
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "25",
      "-pix_fmt",
      "yuv420p",
      ...(s.mute ? [] : ["-c:a", "aac", "-b:a", "128k"]),
      "out.mp4",
    ];
  if (id === "convert") {
    const format = (s.format || "MP4").toLowerCase();
    const webm = format === "webm";
    return [
      ...input,
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-vf",
      evenPad,
      // VP8 at realtime deadline, not VP9: in a browser tab VP9 turns a
      // short clip into a long wait, and WebM players accept VP8.
      ...(webm
        ? [
            "-c:v",
            "libvpx",
            "-deadline",
            "realtime",
            "-cpu-used",
            "4",
            "-crf",
            { Compact: "32", Balanced: "26", High: "20" }[s.quality] ?? "26",
            "-b:v",
            "8M",
          ]
        : [
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            { Compact: "29", Balanced: "24", High: "20" }[s.quality] ?? "24",
          ]),
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      webm ? "libopus" : "aac",
      "-b:a",
      "128k",
      // No faststart: the browser engine writes these formats first,
      // and this fallback holds the whole input and output in WASM
      // memory, where a second copy for the moov move can OOM a long
      // conversion. The file still plays; it just starts at the end
      // of the index instead of the front.
      "out." + format,
    ];
  }
  const box = size.replace("x", ":");
  const filter =
    id === "resize"
      ? `scale=${box}:force_original_aspect_ratio=${fit === "Fit" ? "decrease" : "increase"}:force_divisible_by=2,${fit === "Fit" ? "pad=" + box + ":(ow-iw)/2:(oh-ih)/2" : "crop=" + box},setsar=1`
      : `scale=w='min(iw,${level.max})':h='min(ih,${level.max})':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=fast_bilinear`;
  return [
    ...input,
    "-map",
    "0:v:0",
    "-map",
    "0:a:0?",
    "-vf",
    filter,
    "-c:v",
    "libx264",
    "-preset",
    id === "compress" ? "ultrafast" : "veryfast",
    ...(id === "compress" && level.max <= 1280 ? ["-fpsmax", "30"] : []),
    ...(id === "compress" && s.plan
      ? ["-b:v", String(s.plan.bitrate)]
      : ["-crf", String(id === "resize" ? 22 : level.crf)]),
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    // No faststart, same reason as speed/convert/merge: a whole-file
    // WASM export cannot afford a second copy of itself in memory.
    "out.mp4",
  ];
}

export function compressionPlan(meta, fileSize, level) {
  const scale = Math.min(1, level.max / Math.max(meta.width, meta.height));
  const even = (n) => Math.max(2, Math.round((n * scale) / 2) * 2);
  const width = even(meta.width),
    height = even(meta.height);
  const source = (fileSize * 8) / meta.duration;
  const bitrate = Math.round(
    Math.max(
      75000,
      Math.min(width * height * level.bpp, source * level.ratio - 128000),
    ),
  );
  return { width, height, bitrate };
}

// Equal parts, at most ten, and never a part under half a second: a
// shorter piece may hold no frame at all. Boundaries are shared, so no
// moment is lost or repeated between parts, and the last part always
// ends exactly where the file does.
export function maxParts(duration) {
  return Math.min(10, Math.floor(duration / 0.5));
}
export function splitParts(duration, count) {
  const n = Math.max(2, Math.min(count, maxParts(duration) || 2));
  const at = (i) =>
    i === n ? duration : Math.round(((duration * i) / n) * 100) / 100;
  return Array.from({ length: n }, (_, i) => ({
    index: i + 1,
    start: at(i),
    end: at(i + 1),
  }));
}

// One atempo only goes down to 0.5, so quarter speed chains two of them.
// Pitch is preserved at every step: voices stay themselves, not chipmunks.
export function atempoChain(speed) {
  const steps = [];
  let left = speed;
  while (left < 0.5) {
    steps.push(0.5);
    left /= 0.5;
  }
  steps.push(Number(left.toFixed(4)));
  return steps.map((s) => "atempo=" + s).join(",");
}

const evenPad = "pad=ceil(iw/2)*2:ceil(ih/2)*2";

// Join clips in the order given. The first clip sets the frame; the rest
// are scaled to fit inside it and padded, never stretched. A silent clip
// gets silence of its own length, because concat needs sound from every
// input, and a short soundtrack is padded so the next clip starts on time.
export function mergeCommand(clips) {
  const even = (n) => Math.max(2, Math.ceil(n / 2) * 2);
  const w = even(clips[0].width),
    h = even(clips[0].height);
  const chains = clips.flatMap((clip, i) => [
    `[${i}:v:0]scale=${w}:${h}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`,
    clip.hasAudio
      ? `[${i}:a:0]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS,apad,atrim=0:${clip.duration}[a${i}]`
      : `anullsrc=channel_layout=stereo:sample_rate=48000,atrim=0:${clip.duration}[a${i}]`,
  ]);
  const labels = clips.map((_, i) => `[v${i}][a${i}]`).join("");
  return [
    ...clips.flatMap((_, i) => [
      "-protocol_whitelist",
      "file,data",
      "-i",
      "input" + i,
    ]),
    "-filter_complex",
    chains.join(";") + `;${labels}concat=n=${clips.length}:v=1:a=1[v][a]`,
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    // CRF 25 and no faststart: every clip and the joined output sit
    // in WASM memory at once, so the output has to stay lean and
    // single. Ultrafast CRF 22 plus a faststart copy is what killed
    // the long split.
    "-crf",
    "25",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "out.mp4",
  ];
}

// The converter's native plan: the browser engine writes all four
// containers, so FFmpeg WASM is only the fallback for browsers or
// tracks it cannot handle. WebM stays VP8 with Opus, the rest H.264
// with AAC, matching what the WASM command above writes. Quality
// names map onto the engine's levels; the WASM CRFs stay as they are.
export function convertPlan(format, quality) {
  const webm = (format || "MP4").toLowerCase() === "webm";
  return {
    format: (format || "MP4").toUpperCase(),
    video: webm ? "vp8" : "avc",
    audio: webm ? "opus" : "aac",
    quality:
      { Compact: "low", Balanced: "medium", High: "high" }[quality] ?? "medium",
  };
}

// Dragging a clip to a new place: take it out, put it back at the
// target, everyone else keeps their relative order. Out-of-range
// targets clamp instead of throwing, because a pointer can leave
// the list mid-drag.
export function reorder(list, from, to) {
  if (from < 0 || from >= list.length) return list;
  const target = Math.max(0, Math.min(list.length - 1, to));
  if (from === target) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(target, 0, item);
  return next;
}

// The WASM merge holds every clip and the joined output in one heap,
// so it is a fallback for short jobs only. The native engine has no
// such ceiling. Pixels times seconds is what actually fills memory,
// so a long small video passes where a long 720p one is refused
// before it crashes, not after.
export function wasmMergeTooBig(clips) {
  const seconds = clips.reduce((n, c) => n + c.duration, 0);
  const pixels = clips[0].width * clips[0].height;
  return seconds * pixels > 180 * 1280 * 720 || seconds > 600;
}

// Scale only video timestamps. Audio uses the original time base so
// atempo changes its speed exactly once and preserves voice pitch.
export function copySpeedCommand(speed) {
  return [
    "-protocol_whitelist",
    "file,data",
    "-i",
    "input",
    "-map",
    "0:v:0",
    "-map",
    "0:a:0?",
    "-c:v",
    "copy",
    "-bsf:v",
    `setts=pts=PTS/${speed}:dts=DTS/${speed}:duration=DURATION/${speed}`,
    "-af",
    atempoChain(speed),
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "out.mp4",
  ];
}

// Allow wider keyframe spacing on long recordings, capped at 10% of a part.
// Adjacent parts share the exact same timestamp, including fractional frames.
export function alignParts(parts, candidates) {
  const duration = parts.at(-1).end;
  const maxShift = Math.min(
    duration >= 240 ? 5 : 2,
    duration / parts.length / 10,
  );
  let matched = 0;
  const edges = parts.map((part, i) => {
    if (i === 0) return 0;
    let best,
      distance = maxShift;
    for (const time of candidates[i - 1] ?? []) {
      const delta = Math.abs(time - part.start);
      if (Number.isFinite(time) && delta <= distance) {
        distance = delta;
        best = time;
      }
    }
    if (best !== undefined) matched++;
    return best ?? part.start;
  });
  edges.push(parts.at(-1).end);
  const aligned = parts.map((part, i) => ({
    ...part,
    start: edges[i],
    end: edges[i + 1],
  }));
  return aligned.every((p) => p.end - p.start >= 0.5) &&
    (matched === parts.length - 1 ||
      aligned.some((p, i) => Math.abs(p.start - parts[i].start) > 0.000001))
    ? aligned
    : null;
}

export const fileLimitMB = (tool) => (tool === "speed" ? 500 : 100);

export function speedAudioCommand(speed) {
  return [
    "-protocol_whitelist",
    "file,data",
    "-i",
    "input",
    "-map",
    "0:a:0",
    "-vn",
    "-af",
    atempoChain(speed),
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "tempo.m4a",
  ];
}
