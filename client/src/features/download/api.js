async function post(route, body, signal) {
  const response = await fetch("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.error ||
        "Server unavailable. Please retry.",
    );
  return response;
}
export async function lookup(link, signal, platform) {
  return (await post("video", { link, platform }, signal)).json();
}

export async function prepare(key, selection, signal, update) {
  const response = await post("prepare", { key, ...selection }, signal);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) throw new Error("Connection lost. Please retry.");
    const lines = (buffer + value).split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.error) throw new Error(event.error);
      if (event.file) return event.file;
      update(event);
    }
  }
}

export async function transcript(link, signal) {
  return (await post("transcript", { link }, signal)).json();
}

export async function transcriptTrack(key, track, signal) {
  return (await post("transcript/track", { key, track }, signal)).json();
}
