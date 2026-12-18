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
