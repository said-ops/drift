import { blobTarget, copyClips, openInput } from "./packet-copy.js";
import {
  Input,
  EncodedPacketSink,
  Output,
  Mp4OutputFormat,
  MovOutputFormat,
  MkvOutputFormat,
  WebMOutputFormat,
  Conversion,
  Quality,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  QUALITY_HIGH,
} from "mediabunny";
import { convertPlan } from "./export-options.js";

// One conversion, run to a buffer. Returns undefined when the browser
// engine cannot take the job whole; the caller falls back to FFmpeg
// WASM. Never silently drop an unsupported track.
async function convert(file, format, options, signal, progress) {
  const input = file instanceof Input ? file : openInput(file);
  const { target, finish } = blobTarget();
  const output = new Output({ format, target });
  try {
    signal.throwIfAborted();
    if (options.audio?.codec === "aac") {
      const audio = await input.getPrimaryAudioTrack();
      if (audio && (await audio.getCodec()) !== "aac") await ensureAac();
    }
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      ...options,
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
      return finish();
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  } finally {
    if (input !== file) input.dispose();
  }
}

let aacReady;
async function ensureAac() {
  const { canEncodeAudio } = await import("mediabunny");
  if (await canEncodeAudio("aac")) return;
  aacReady ??= import("@mediabunny/aac-encoder").then((m) =>
    m.registerAacEncoder(),
  );
  await aacReady;
}

// Prefer the browser's native codecs.
export async function fastVideo(file, plan, signal, progress, cut) {
  const input = file instanceof Input ? file : openInput(file);
  try {
    const video = { codec: "avc" };
    if (cut) {
      if (cut.preserveCodec)
        video.codec = await (await input.getPrimaryVideoTrack()).getCodec();
      if (cut.quality !== "High")
        video.quality =
          cut.quality === "Compact" ? QUALITY_LOW : QUALITY_MEDIUM;
      else if (cut.start > 0) {
        // A shrink-copy with no keyframe left in the selection can
        // otherwise finalize an apparently valid audio-only MP4.
        const track = await input.getPrimaryVideoTrack();
        const key = await new EncodedPacketSink(track).getKeyPacket(cut.start, {
          verifyKeyPackets: true,
        });
        if (!key || Math.abs(key.timestamp - cut.start) > 0.000001)
          video.forceTranscode = true;
      }
    } else if (plan.resize) {
      const [width, height] = plan.size.split("x").map(Number);
      Object.assign(video, {
        width,
        height,
        fit: plan.fit === "Fit" ? "contain" : "cover",
      });
    } else {
      const { capFrames, width, height, bitrate } = plan;
      Object.assign(video, {
        width,
        height,
        bitrate,
        fit: "fill",
        forceTranscode: true,
      });
      if (capFrames) {
        const track = await input.getPrimaryVideoTrack();
        const stats = await track.computePacketStats(60);
        if (stats.averagePacketRate > 31) {
          video.frameRate = 30;
          // Conversion normally scales every decoded frame before decimation.
          // Defer scaling to the post-rate hook for ordinary square-pixel video.
          const w = await track.getCodedWidth(),
            h = await track.getCodedHeight();
          if (
            (w !== width || h !== height) &&
            !(await track.getRotation()) &&
            !(await track.getFlip()) &&
            w === (await track.getDisplayWidth()) &&
            h === (await track.getDisplayHeight())
          ) {
            delete video.width;
            delete video.height;
            video.processedWidth = width;
            video.processedHeight = height;
            video.process = (sample) =>
              sample.transform({
                width,
                height,
                fit: "fill",
                alpha: "discard",
              });
          }
        }
      }
    }
    return await convert(
      input,
      new Mp4OutputFormat({ fastStart: false }),
      {
        video,
        ...(cut && {
          trim: { start: cut.start, end: cut.end },
          copy: {
            boundaryPolicy: "shrink",
            boundaryTolerance: Math.min(0.025, (cut.end - cut.start) / 4),
          },
        }),
        audio: { codec: "aac" },
      },
      signal,
      progress,
    );
  } finally {
    if (input !== file) input.dispose();
  }
}

const containers = {
  MP4: () => new Mp4OutputFormat({ fastStart: false }),
  MOV: () => new MovOutputFormat({ fastStart: false }),
  MKV: () => new MkvOutputFormat(),
  WEBM: () => new WebMOutputFormat(),
};

// The converter through the browser engine: it writes all four
// containers and streams, so a long file never sits whole in WASM
// memory beside its own output. High can preserve compatible streams;
// Compact and Balanced still encode to their quality targets. Odd frame
// sizes pad to even, the way the WASM pad filter does.
export async function fastConvert(
  file,
  format,
  quality,
  meta,
  signal,
  progress,
) {
  const plan = convertPlan(format, quality);
  const even = (n) => Math.max(2, Math.ceil(n / 2) * 2);
  const odd = meta && (meta.width % 2 || meta.height % 2);
  return convert(
    file,
    containers[plan.format](),
    {
      video: {
        codec: plan.video,
        ...(quality !== "High" && {
          quality: new Quality(plan.quality),
          forceTranscode: true,
        }),
        ...(odd && {
          width: even(meta.width),
          height: even(meta.height),
          fit: "contain",
        }),
      },
      // Matroska cannot represent negative AAC priming timestamps.
      // Shift both tracks together by at most one short preroll.
      ...(plan.format === "MKV" && { copy: { shiftTolerance: 0.05 } }),
      audio: { codec: plan.audio },
    },
    signal,
    progress,
  );
}

// Muted speed through the browser engine: retimestamp every frame and
// drop the sound. With sound, pitch-preserved stretching stays in
// FFmpeg (atempo), because a hand-rolled stretcher here would trade
// the memory trap for worse voices and drifting sync.
export async function fastMutedSpeed(file, speed, signal, progress) {
  const input = openInput(file);
  let first = 0;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return;
    first = await track.getFirstTimestamp();
  } finally {
    input.dispose();
  }
  return convert(
    file,
    new Mp4OutputFormat({ fastStart: false }),
    {
      video: {
        codec: "avc",
        quality: QUALITY_HIGH,
        forceTranscode: true,
        process: (sample) => {
          sample.setTimestamp((sample.timestamp - first) / speed);
          sample.setDuration(sample.duration / speed);
          return sample;
        },
      },
      audio: { discard: true },
      copy: false,
    },
    signal,
    progress,
  );
}

// Merge through the browser engine. The WASM concat held every clip
// and the joined output in one heap and died on a five-minute 720p
// job; here each clip is decoded, fitted into the first clip's frame
// and encoded a frame at a time, so memory stays flat however long
// the result is. Returns undefined when this browser or a track
// cannot do it, and the caller decides if the WASM fallback is safe.
export async function fastMerge(clips, signal, progress) {
  const copied = await copyClips(clips, signal, progress, null, createMixer);
  if (copied?.size) return copied;
  const mb = await import("mediabunny");
  const { VideoSampleSink, VideoSampleSource, canEncodeVideo } = mb;
  const even = (n) => Math.max(2, Math.ceil(n / 2) * 2);
  const width = even(clips[0].width),
    height = even(clips[0].height);
  if (!(await canEncodeVideo("avc", { width, height }).catch(() => false)))
    return;
  const sound = clips.some((c) => c.hasAudio);

  const total = clips.reduce((n, c) => n + c.duration, 0);
  const { target, finish } = blobTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: false }),
    target,
  });
  // Pass matching frames straight to the encoder. Different sizes and
  // rotations need one fitted render, without an intermediate canvas.
  const video = new VideoSampleSource({
    codec: "avc",
    quality: QUALITY_HIGH,
    keyFrameInterval: 2,
  });
  output.addVideoTrack(video);
  const mixer = sound ? await createMixer(output, signal) : null;
  let offset = 0;
  try {
    await output.start();
    for (const clip of clips) {
      signal.throwIfAborted();
      const input = openInput(clip.file);
      try {
        const track = await input.getPrimaryVideoTrack();
        const ears = sound ? await input.getPrimaryAudioTrack() : null;
        if (
          !track ||
          !(await track.canDecode()) ||
          (ears && !(await ears.canDecode()))
        ) {
          console.warn("Native merge cannot decode", clip.file.name, !!track);
          await output.cancel().catch(() => {});
          return;
        }
        // One zero point per clip, so its sound and picture keep the
        // sync they arrived with.
        const first = Math.max(0, await input.getFirstTimestamp());
        const span = clip.duration;
        const frames = async () => {
          const sink = new VideoSampleSink(track);
          let last = -1;
          for await (const frame of sink.samples(first)) {
            let fitted;
            try {
              signal.throwIfAborted();
              if (
                frame.timestamp + frame.duration <= first ||
                frame.timestamp >= first + span
              )
                continue;
              const at = offset + Math.max(0, frame.timestamp - first);
              if (at <= last) continue;
              last = at;
              if (
                frame.codedWidth !== width ||
                frame.codedHeight !== height ||
                frame.displayWidth !== width ||
                frame.displayHeight !== height ||
                frame.rotation ||
                frame.flip
              ) {
                fitted = await frame.transform({
                  width,
                  height,
                  fit: "contain",
                  alpha: "discard",
                });
              }
              const sample = fitted ?? frame;
              sample.setTimestamp(at);
              if (!sample.duration) sample.setDuration(1 / 30);
              await video.add(sample);
              progress(Math.min(99, Math.floor((at / total) * 100)));
            } finally {
              fitted?.close();
              frame.close();
            }
          }
        };
        // Together, not one after the other: the writer interleaves
        // them instead of buffering a whole clip of picture.
        await Promise.all([
          frames(),
          mixer?.addClip(ears, first, offset, span),
        ]);
        offset += span;
      } finally {
        input.dispose();
      }
    }
    video.close();
    mixer?.close();
    await output.finalize();
    return finish();
  } catch (e) {
    await output.cancel().catch(() => {});
    if (signal.aborted) throw e;
    console.warn("Native merge unavailable:", e);
    return;
  }
}

// Both packet-copy and rendered merges use the same audio timeline.
async function createMixer(output, signal) {
  await ensureAac();
  const { AudioSampleSink, AudioSampleSource, AudioSample } =
    await import("mediabunny");
  const audio = new AudioSampleSource({
    codec: "aac",
    quality: QUALITY_HIGH,
    transform: { sampleRate: 48000, numberOfChannels: 2 },
  });
  output.addAudioTrack(audio);
  let heard = 0;
  // The encoder wants one set of audio parameters for the whole file,
  // and clips arrive mono, stereo, 44.1 or 48 kHz. Everything becomes
  // stereo 48 kHz here, linear interpolation, a sample at a time.
  function stereo(sample) {
    const ch = sample.numberOfChannels,
      rate = sample.sampleRate;
    if (ch === 2 && rate === 48000) return sample;
    const from = new Float32Array(sample.numberOfFrames * ch);
    sample.copyTo(from, { planeIndex: 0, format: "f32" });
    const frames = Math.max(
      1,
      Math.round((sample.numberOfFrames * 48000) / rate),
    );
    const out = new Float32Array(frames * 2);
    for (let i = 0; i < frames; i++) {
      const at = (i * rate) / 48000,
        a = Math.floor(at),
        f = at - a;
      const b = Math.min(sample.numberOfFrames - 1, a + 1);
      for (let c = 0; c < 2; c++) {
        const k = Math.min(c, ch - 1);
        out[i * 2 + c] = from[a * ch + k] * (1 - f) + from[b * ch + k] * f;
      }
    }
    const made = new AudioSample({
      data: out,
      format: "f32",
      numberOfChannels: 2,
      sampleRate: 48000,
      timestamp: sample.timestamp,
    });
    sample.close();
    return made;
  }
  // Silence in one-second pieces, so a silent clip or a soundtrack
  // that ends early never pulls the next clip's sound forward.
  async function silence(until) {
    while (heard < until - 0.02) {
      const seconds = Math.min(1, until - heard);
      const frames = Math.round(seconds * 48000);
      const quiet = new AudioSample({
        data: new Float32Array(frames * 2),
        format: "f32",
        numberOfChannels: 2,
        sampleRate: 48000,
        timestamp: heard,
      });
      await audio.add(quiet);
      quiet.close();
      heard += frames / 48000;
    }
  }
  const addClip = async (ears, first, offset, span) => {
    if (ears) {
      for await (const sample of new AudioSampleSink(ears).samples()) {
        signal.throwIfAborted();
        const at = offset + Math.max(0, sample.timestamp - first);
        if (
          sample.timestamp + sample.duration <= first ||
          at >= offset + span ||
          at + sample.duration <= heard
        ) {
          sample.close();
          continue;
        }
        await silence(at);
        const even = stereo(sample);
        even.setTimestamp(Math.max(at, heard));
        heard = even.timestamp + even.duration;
        await audio.add(even);
        even.close();
      }
    }
    await silence(offset + span);
  };

  return { addClip, close: () => audio.close() };
}
