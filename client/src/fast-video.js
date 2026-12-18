import {
  Input,
  Output,
  BlobSource,
  BufferTarget,
  ALL_FORMATS,
  Mp4OutputFormat,
  Conversion,
} from "mediabunny";

// Prefer the browser's native codecs. Never silently drop an unsupported track.
export async function fastVideo(file, plan, signal, progress) {
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  try {
    signal.throwIfAborted();
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      video: { codec: "avc", fit: "fill", ...plan, forceTranscode: true },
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
