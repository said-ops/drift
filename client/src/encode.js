import { FFmpeg } from "@ffmpeg/ffmpeg";
import core from "@ffmpeg/core?url";
import wasm from "@ffmpeg/core/wasm?url";

export { command, mergeCommand } from "./export-options.js";

// One engine for the whole job: several inputs for a merge, several
// encodes for a split, without loading the WASM again between parts.
// Progress is measured against the total output duration, so part three
// of ten does not restart the bar.
export async function encodeMany(
  inputs,
  jobs,
  duration,
  signal,
  update,
  onOutput,
) {
  const ff = new FFmpeg();
  const stop = () => ff.terminate();
  signal.throwIfAborted();
  signal.addEventListener("abort", stop);
  try {
    const abs = (url) => new URL(url, location.href).href;
    await ff.load({ coreURL: abs(core), wasmURL: abs(wasm) });
    update(0);
    // WORKERFS reads slices from the original Blob on demand, without
    // duplicating all inputs inside the WebAssembly heap.
    await ff.createDir("/media-inputs");
    const mounted = await ff
      .mount(
        "WORKERFS",
        { blobs: inputs.map(({ name, file }) => ({ name, data: file })) },
        "/media-inputs",
      )
      .catch(() => false);
    signal.throwIfAborted();
    if (!mounted)
      for (const { name, file } of inputs) {
        await ff.writeFile(name, new Uint8Array(await file.arrayBuffer()));
        signal.throwIfAborted();
      }
    let silent = false,
      done = 0;
    ff.on("log", ({ message }) => {
      if (message.includes("matches no streams")) silent = true;
    });
    ff.on("progress", ({ time }) =>
      update(
        Math.min(
          99,
          Math.max(0, Math.floor(((done + time / 1e6) / duration) * 100)),
        ),
      ),
    );
    const outputs = [];
    for (const [index, { args, seconds }] of jobs.entries()) {
      signal.throwIfAborted();
      const command = mounted
        ? args.map((arg, i) =>
            args[i - 1] === "-i" && inputs.some((f) => f.name === arg)
              ? "/media-inputs/" + arg
              : arg,
          )
        : args;
      if (await ff.exec(command))
        throw Error(
          silent
            ? "No audio track found. Choose a video with sound."
            : "Could not process this file. Try a shorter clip or a different encoding.",
        );
      if (!mounted && index === jobs.length - 1)
        // The last encode is done, so the inputs are dead weight in
        // WASM memory while the output is copied out. On a long merge
        // that is every clip freed before the joined file is read.
        for (const { name } of inputs)
          await ff.deleteFile(name).catch(() => {});
      const bytes = await ff.readFile(args.at(-1));
      if (!bytes.length)
        throw Error("Empty result. Choose a longer selection.");
      if (onOutput) onOutput(bytes, index);
      else outputs.push(bytes);
      // The bytes are out; the copy in WASM memory is not needed, and
      // on a long job it is the difference between finishing and OOM.
      await ff.deleteFile(args.at(-1)).catch(() => {});
      done += seconds;
      update(Math.min(99, Math.floor((done / duration) * 100)));
    }
    return outputs;
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}

export async function encode(file, args, duration, signal, update) {
  const [bytes] = await encodeMany(
    [{ name: "input", file }],
    [{ args, seconds: duration }],
    duration,
    signal,
    update,
  );
  return bytes;
}
