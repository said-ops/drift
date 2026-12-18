import {
  Input,
  Output,
  BlobSource,
  BufferTarget,
  ALL_FORMATS,
  Mp4OutputFormat,
  Conversion,
  QUALITY_LOW,
  QUALITY_MEDIUM,
} from "mediabunny";

// Prefer the browser's native codecs. Never silently drop an unsupported track.
export async function fastVideo(file, plan, signal, progress, cut) {
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  try {
    signal.throwIfAborted();
    const video = { codec: "avc" };
    if (cut) {
      // Preserve compressed frames at clean cuts. Re-encode off-keyframe starts.
      if (cut.quality !== "High")
        video.quality =
          cut.quality === "Compact" ? QUALITY_LOW : QUALITY_MEDIUM;
    } else {
      const { capFrames, ...dimensions } = plan;
      Object.assign(video, dimensions, { fit: "fill", forceTranscode: true });
      if (capFrames) {
        const track = await input.getPrimaryVideoTrack();
        const stats = await track.computePacketStats(60);
        if (stats.averagePacketRate > 31) video.frameRate = 30;
      }
    }
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      video,
      ...(cut && {
        trim: { start: cut.start, end: cut.end },
        copy: {
          boundaryPolicy: "shrink",
          boundaryTolerance: Math.min(0.025, (cut.end - cut.start) / 4),
        },
      }),
      audio: { codec: "aac" },
      showWarnings: false,
    });
    if (
      !conversion.isValid ||
      conversion.discardedTracks.length ||
      !conversion.utilizedTracks.some((t) => t.type === "video")
    )
      return;
    conversion.onProgress = (p) => progress(Math.min(99, Math.round(p * 100)));
    signal.throwIfAborted();
    const cancel = () => conversion.cancel().catch(() => {});
    signal.addEventListener("abort", cancel);
    try {
      await conversion.execute();
      return target.buffer;
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  } finally {
    input.dispose();
  }
}
