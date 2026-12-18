// The only server calls Drift makes. Editors never touch the network with
// a file; captions are read by the server because a browser cannot ask
// YouTube for them directly.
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
  return response.json();
}

export function transcript(link, signal) {
  return post("transcript", { link }, signal);
}

export function transcriptTrack(key, track, signal) {
  return post("transcript/track", { key, track }, signal);
}
