import {
  Input,
  BlobSource,
  ALL_FORMATS,
  BufferTarget,
  Output,
  Mp4OutputFormat,
  EncodedPacketSink,
  EncodedVideoPacketSource,
  EncodedAudioPacketSource,
} from "mediabunny";

export function openInput(file) {
  return new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
}

// A single MP4 sample description must decode every clip. Comparing codec
// names alone misses profile, reference frame and AAC layout differences.
export function sameConfig(a, b) {
  if (!a || !b || !a.description || !b.description) return false;
  const keys = [
    "codec",
    "codedWidth",
    "codedHeight",
    "displayAspectWidth",
    "displayAspectHeight",
    "sampleRate",
    "numberOfChannels",
  ];
  if (!keys.every((key) => a[key] === b[key])) return false;
  const bytes = (d) =>
    ArrayBuffer.isView(d)
      ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength)
      : new Uint8Array(d);
  const x = bytes(a.description),
    y = bytes(b.description);
  return x.length > 0 && x.length === y.length && x.every((v, i) => v === y[i]);
}

export async function isAvc(file) {
  const input = openInput(file);
  try {
    return (await (await input.getPrimaryVideoTrack())?.getCodec()) === "avc";
  } finally {
    input.dispose();
  }
}

// Short AAC tails are common at video frame boundaries. Keep each clip's
// absolute offset so a small tail difference never accumulates across joins.
export function needsAudioPadding(startDelta, endDelta) {
  return Math.abs(startDelta) > 0.04 || endDelta < -0.1 || endDelta > 0.04;
}

// Copy compatible video even when the soundtrack needs a separate mix.
export async function copyClips(
  clips,
  signal,
  progress,
  mutedSpeed,
  createMixer,
) {
  const inputs = [],
    parts = [];
  let output;
  try {
    let total = 0,
      mix = false;
    for (const clip of clips) {
      signal.throwIfAborted();
      const input = openInput(clip.file);
      inputs.push(input);
      const v = await input.getPrimaryVideoTrack();
      const a = mutedSpeed ? null : await input.getPrimaryAudioTrack();
      if (!v || (await v.getCodec()) !== "avc" || (await v.getFlip())) return;
      const rotation = await v.getRotation();
      const vc = await v.getDecoderConfig(),
        ac = await a?.getDecoderConfig();
      if (!vc || (a && !ac) || vc.codedWidth % 2 || vc.codedHeight % 2) return;
      const first = parts[0];
      if (first && (rotation !== first.rotation || !sameConfig(first.vc, vc)))
        return;
      // Audio layout, missing sound and priming offsets should not
      // force decoding and re-encoding thousands of compatible frames.
      if (first && (!!a !== !!first.a || (a && !sameConfig(first.ac, ac))))
        mix = true;
      if (a && (await a.getCodec()) !== "aac") mix = true;
      const start = await v.getFirstTimestamp(),
        end = await v.computeDuration();
      if (
        start < -0.001 ||
        start > 0.04 ||
        !(end > start) ||
        (
          await new EncodedPacketSink(v).getFirstPacket({
            verifyKeyPackets: true,
          })
        )?.type !== "key"
      )
        return;
      if (
        a &&
        needsAudioPadding(
          (await a.getFirstTimestamp()) - start,
          (await a.computeDuration()) - end,
        )
      )
        mix = true;
      parts.push({ v, a, vc, ac, start, end, rotation, offset: total });
      total += end - start;
    }
    const target = new BufferTarget();
    output = new Output({ format: new Mp4OutputFormat(), target });
    const video = new EncodedVideoPacketSource("avc");
    output.addVideoTrack(video, { rotation: parts[0].rotation });
    if (
      mix &&
      (!createMixer ||
        !(await Promise.all(parts.map((p) => p.a?.canDecode() ?? true))).every(
          Boolean,
        ))
    )
      return;
    const mixer = mix ? await createMixer(output, signal) : null;
    const audio =
      !mix && parts[0].a ? new EncodedAudioPacketSource("aac") : null;
    if (audio) output.addAudioTrack(audio);
    await output.start();
    const speed = mutedSpeed || 1;
    let last = -1;
    for (const { v, a, vc, ac, start, end, offset } of parts) {
      async function pump(track, source, config) {
        let meta = { decoderConfig: config };
        for await (const packet of new EncodedPacketSink(track).packets()) {
          signal.throwIfAborted();
          if (
            packet.timestamp >= end ||
            packet.timestamp + packet.duration <= start
          )
            continue;
          const at = offset + Math.max(0, packet.timestamp - start);
          const duration =
            Math.min(end, packet.timestamp + packet.duration) -
            Math.max(start, packet.timestamp);
          await source.add(
            packet.clone({ timestamp: at / speed, duration: duration / speed }),
            meta,
          );
          meta = undefined;
          const value = Math.min(99, Math.floor((at * 100) / total));
          if (value > last) {
            progress(value);
            last = value;
          }
        }
      }
      await Promise.all([
        pump(v, video, vc),
        mixer
          ? mixer.addClip(a, start, offset, end - start)
          : audio && pump(a, audio, ac),
      ]);
    }
    video.close();
    audio?.close();
    mixer?.close();
    await output.finalize();
    return target.buffer;
  } catch (e) {
    await output?.cancel().catch(() => {});
    signal.throwIfAborted();
  } finally {
    for (const input of inputs) input.dispose();
  }
}
