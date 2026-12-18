import { FFmpeg } from "@ffmpeg/ffmpeg";
import core from "@ffmpeg/core?url";
import wasm from "@ffmpeg/core/wasm?url";

export { command } from "./export-options.js";
export async function encode(file, args, duration, signal, update) {
  const ff = new FFmpeg();
  const stop = () => ff.terminate();
  signal.throwIfAborted();
  signal.addEventListener("abort", stop);
  try {
    const abs = (url) => new URL(url, location.href).href;
    await ff.load({ coreURL: abs(core), wasmURL: abs(wasm) });
    update(0);
    const data = await file.arrayBuffer();
    signal.throwIfAborted();
    await ff.writeFile("input", new Uint8Array(data));
    let silent = false;
    ff.on("log", ({ message }) => {
      if (message.includes("matches no streams")) silent = true;
    });
    ff.on("progress", ({ time }) =>
      update(Math.min(99, Math.max(0, Math.floor(time / 10000 / duration)))),
    );
    if (await ff.exec(args))
      throw Error(
        silent
          ? "No audio track found. Choose a video with sound."
          : "Could not process this file. Try a shorter clip or a different encoding.",
      );
    const bytes = await ff.readFile(args.at(-1));
    if (!bytes.length) throw Error("Empty result. Choose a longer selection.");
    return bytes;
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
