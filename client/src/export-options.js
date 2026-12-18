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
    // per load, a sane CRF and no faststart, because ultrafast CRF 22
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
      "22",
      "-pix_fmt",
      "yuv420p",
      ...(s.mute ? [] : ["-c:a", "aac", "-b:a", "128k"]),
      "-movflags",
      "+faststart",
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
      ...(format === "mp4" || format === "mov"
        ? ["-movflags", "+faststart"]
        : []),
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
    "-movflags",
    "+faststart",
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
    "-crf",
    "22",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    "out.mp4",
  ];
}
