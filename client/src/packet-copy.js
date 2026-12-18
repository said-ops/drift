import { speedAudioCommand } from "./export-options.js";
import {
  Input,
  BlobSource,
  ALL_FORMATS,
  StreamTarget,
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
  if (!a || !b) return false;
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
  // WebCodecs reports VP9 and AV1 sequence information in-band.
  // Still require matching codec strings, coded and display dimensions.
  if (!a.description || !b.description)
    return (
      !a.description &&
      !b.description &&
      !!a.codedWidth &&
      !!a.codedHeight &&
      /^(av01|vp09)\./.test(a.codec)
    );
  const bytes = (d) =>
    ArrayBuffer.isView(d)
      ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength)
      : new Uint8Array(d);
  const x = bytes(a.description),
    y = bytes(b.description);
  return x.length > 0 && x.length === y.length && x.every((v, i) => v === y[i]);
}

// Speed changes rewrite timestamps without decoding the picture. Keep
// the original MP4 sample entry even when WASM lacks its decoder.
export function canCopySpeed(codec) {
  return ["avc", "av1", "vp9", "hevc"].includes(codec);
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
  speedOptions,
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
      const a = speedOptions ? null : await input.getPrimaryAudioTrack();
      const codec = await v?.getCodec();
      if (!canCopySpeed(codec) || (await v.getFlip())) return;
      const rotation = await v.getRotation();
      const vc = await v.getDecoderConfig(),
        ac = await a?.getDecoderConfig();
      if (!vc || (a && !ac) || vc.codedWidth % 2 || vc.codedHeight % 2) return;
      const first = parts[0];
      if (
        first &&
        (codec !== first.codec ||
          rotation !== first.rotation ||
          !sameConfig(first.vc, vc))
      )
        return;
      // Audio layout, missing sound and priming offsets should not
      // force decoding and re-encoding thousands of compatible frames.
      if (first && (!!a !== !!first.a || (a && !sameConfig(first.ac, ac))))
        mix = true;
      if (a && !["aac", "opus"].includes(await a.getCodec())) mix = true;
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
      parts.push({ codec, v, a, vc, ac, start, end, rotation, offset: total });
      total += end - start;
    }
    const speed = speedOptions?.speed || 1;
    const streamed = blobTarget();
    const target = streamed.target;
    output = new Output({
      format: new Mp4OutputFormat({ fastStart: false }),
      target,
    });
    const video = new EncodedVideoPacketSource(parts[0].codec);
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
    const tempo = speedOptions?.audio;
    const audio =
      !mix && (tempo || parts[0].a)
        ? new EncodedAudioPacketSource(
            tempo ? "aac" : await parts[0].a.getCodec(),
          )
        : null;
    if (audio) output.addAudioTrack(audio);
    await output.start();

    let last = -1;
    for (const { v, a, vc, ac, start, end, offset } of parts) {
      async function pump(track, source, config) {
        // The tempo track is already on the output clock.
        const scale = track === tempo ? 1 : speed;
        const from = track === tempo ? 0 : start;
        const to = track === tempo ? (end - start) / speed : end;
        let meta = { decoderConfig: config };
        for await (const packet of new EncodedPacketSink(track).packets()) {
          signal.throwIfAborted();
          if (
            packet.timestamp >= to ||
            packet.timestamp + packet.duration <= from
          )
            continue;
          const at = offset + Math.max(0, packet.timestamp - from);
          const duration =
            Math.min(to, packet.timestamp + packet.duration) -
            Math.max(from, packet.timestamp);
          await source.add(
            packet.clone({ timestamp: at / scale, duration: duration / scale }),
            meta,
          );
          meta = undefined;
          if (track === tempo) continue;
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
          : tempo
            ? pump(tempo, audio, await tempo.getDecoderConfig())
            : audio && pump(a, audio, ac),
      ]);
    }
    video.close();
    audio?.close();
    mixer?.close();
    await output.finalize();
    return streamed.finish();
  } catch (e) {
    await output?.cancel().catch(() => {});
    signal.throwIfAborted();
  } finally {
    for (const input of inputs) input.dispose();
  }
}

// MP4 writes the media first and patches its header at finalization.
// Blob slices keep those patches from copying the whole output buffer.
export function blobTarget() {
  let file = new Blob();
  const target = new StreamTarget(
    new WritableStream({
      write({ position, data }) {
        if (position > file.size) throw Error("Unexpected gap in MP4 output");
        file = new Blob(
          [
            file.slice(0, position),
            data,
            file.slice(position + data.byteLength),
          ],
          { type: "video/mp4" },
        );
      },
    }),
    { chunked: true, chunkSize: 4 * 1024 * 1024 },
  );
  return { target, finish: () => file };
}

export async function streamSpeed(file, speed, mute, signal, progress) {
  const input = openInput(file);
  let soundtrack;
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!canCopySpeed(await video?.getCodec())) return;
    const original = !mute && (await input.getPrimaryAudioTrack());
    let audio;
    if (original) {
      const duration = await video.computeDuration();
      const { encode } = await import("./encode.js");
      const bytes = await encode(
        file,
        speedAudioCommand(speed),
        duration / speed,
        signal,
        (p) => progress(Math.floor(p * 0.7)),
      );
      signal.throwIfAborted();
      soundtrack = openInput(new Blob([bytes], { type: "audio/mp4" }));
      audio = await soundtrack.getPrimaryAudioTrack();
      if ((await audio?.getCodec()) !== "aac") return;
    }
    return await copyClips(
      [{ file }],
      signal,
      audio ? (p) => progress(70 + Math.floor(p * 0.3)) : progress,
      { speed, audio },
    );
  } finally {
    input.dispose();
    soundtrack?.dispose();
  }
}
