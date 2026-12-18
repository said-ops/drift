export async function makeGif(
  file,
  { start, end, width, fps },
  signal,
  progress,
) {
  signal.throwIfAborted();
  const worker = new Worker(new URL("./gif-worker.js", import.meta.url), {
    type: "module",
  });
  let abort;
  try {
    return await new Promise((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      worker.onerror = reject;
      worker.onmessage = ({ data }) => {
        if (data.error) reject(Error(data.error));
        else if (data.blob) resolve(data.blob);
        else progress(data.progress);
      };
      worker.postMessage({ file, start, end, width, fps });
    });
  } finally {
    signal.removeEventListener("abort", abort);
    worker.terminate();
  }
}
