import { CanvasSink, Input, ALL_FORMATS, BlobSource } from "mediabunny";
import { GIFEncoder, quantize, applyPalette } from "gifenc";

// Decode just the selected timestamps. Encode each frame before requesting
// another so a 20-second clip doesn't require a stack of full-size frames.
self.onmessage = async ({ data: { file, start, end, width, fps } }) => {
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  try {
    const video = await input.getPrimaryVideoTrack();
    const w = await video.getDisplayWidth(),
      h = await video.getDisplayHeight();
    const scale = Math.min(1, width / w, 640 / h);
    const sink = new CanvasSink(video, {
      width: Math.max(1, Math.round(w * scale)),
      height: Math.max(1, Math.round(h * scale)),
      fit: "fill",
      poolSize: 1,
    });
    const gif = GIFEncoder();
    const count = Math.max(1, Math.ceil((end - start) * fps - 1e-6));
    const times = Array.from({ length: count }, (_, i) => start + i / fps);
    let i = 0,
      elapsed = 0;
    for await (const frame of sink.canvasesAtTimestamps(times)) {
      if (!frame) throw Error("Frame unavailable");
      const { canvas } = frame;
      const rgba = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height).data;
      const palette = quantize(rgba, 256, { format: "rgb444" });
      const next = Math.round(Math.min(++i / fps, end - start) * 100);
      gif.writeFrame(
        applyPalette(rgba, palette, "rgb444"),
        canvas.width,
        canvas.height,
        { palette, delay: Math.max(1, next - elapsed) * 10, repeat: 0 },
      );
      elapsed = next;
      self.postMessage({ progress: Math.floor((i / count) * 99) });
    }
    gif.finish();
    self.postMessage({
      blob: new Blob([gif.bytesView()], { type: "image/gif" }),
    });
  } catch (e) {
    self.postMessage({ error: String(e) });
  } finally {
    input.dispose();
  }
};
