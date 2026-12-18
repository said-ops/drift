import { EncodedPacketSink } from "mediabunny";
import { fastVideo } from "./fast-video.js";
import { canCopySpeed, openInput } from "./packet-copy.js";
import { command, splitParts, alignParts } from "./export-options.js";

// Only offer the optional fast mode when nearby keyframes exist.
export async function suggestCuts(file, duration, count, signal) {
  const input = openInput(file);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !canCopySpeed(await track.getCodec())) return null;
    const sink = new EncodedPacketSink(track);
    const parts = splitParts(duration, count),
      candidates = [];
    for (const part of parts.slice(1)) {
      signal.throwIfAborted();
      const key = await sink.getKeyPacket(part.start, {
        verifyKeyPackets: true,
      });
      const next =
        key && key.timestamp !== part.start
          ? await sink.getNextKeyPacket(key, { verifyKeyPackets: true })
          : null;
      candidates.push([key?.timestamp, next?.timestamp]);
    }
    return alignParts(parts, candidates);
  } finally {
    input.dispose();
  }
}

export async function splitVideo(
  file,
  meta,
  count,
  signal,
  progress,
  setStage,
  aligned,
) {
  const parts = aligned
    ? aligned.map((part) => ({ ...part }))
    : splitParts(meta.duration, count);
  const input = openInput(file);
  const pending = [];
  const fractions = parts.map(() => 0);
  let complete = 0;
  const update = (index, p) => {
    if (fractions[index] === p) return;
    fractions[index] = p;
    progress(
      Math.min(
        99,
        Math.floor(fractions.reduce((sum, n) => sum + n, 0) / parts.length),
      ),
    );
  };
  function finish(part, bytes) {
    part.blob = new Blob([bytes], { type: "video/mp4" });
    update(part.index - 1, 100);
    setStage(++complete + " of " + parts.length + " ready · ");
  }
  // Keep just one frame queue alive, including on memory-limited phones.
  try {
    setStage("Splitting · ");
    for (const part of parts) {
      signal.throwIfAborted();

      const bytes = await fastVideo(
        input,
        null,
        signal,
        (p) => update(part.index - 1, p),
        {
          start: part.start,
          end: part.end,
          quality: "High",
          preserveCodec: !!aligned,
        },
      ).catch(() => null);
      signal.throwIfAborted();
      if (bytes?.size || bytes?.byteLength) finish(part, bytes);
      else pending.push(part);
    }
  } finally {
    input.dispose();
  }
  if (pending.length) {
    // One WASM instance and one input mount for every unsupported part.
    const { encodeMany } = await import("./encode.js");
    const jobs = pending.map((part) => ({
      args: command("split", { part }, meta.duration),
      seconds: part.end - part.start,
    }));
    const done = complete;
    await encodeMany(
      [{ name: "input", file }],
      jobs,
      jobs.reduce((n, j) => n + j.seconds, 0),
      signal,
      (p) =>
        progress(
          Math.min(
            99,
            Math.floor((100 * done + p * pending.length) / parts.length),
          ),
        ),
      (bytes, i) => finish(pending[i], bytes),
    );
  }
  return parts;
}
