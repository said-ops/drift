// The queue behind the toast messages, kept free of React and timers so
// its rules can be tested on their own: Toast.jsx owns the clock and the
// rendering, this file only decides what is showing. Times are plain
// numbers (Date.now() in the browser), and every function returns a new
// queue, or the same one when nothing changed.
export const toastLimit = 3;
export const toastDuration = 6000;

// A repeat of a message already showing is the same news told again, so
// it keeps its place and its id and only earns a fresh deadline instead
// of stacking a twin. That also makes a double-fired effect harmless.
// Past the limit the oldest toast makes room: the newest error is the
// one the visitor just caused, and the inline message still holds the
// rest. Blank messages never show.
export function addToast(queue, { id, message, type = "error", now }) {
  const text = String(message ?? "").trim();
  if (!text) return queue;
  const showing = queue.find((t) => t.message === text && t.type === type);
  if (showing)
    return queue.map((t) =>
      t === showing && t.expiresAt !== Infinity
        ? { ...t, expiresAt: now + toastDuration }
        : t,
    );
  return [
    ...queue,
    { id, message: text, type, expiresAt: now + toastDuration },
  ].slice(-toastLimit);
}

export function dismissToast(queue, id) {
  const next = queue.filter((t) => t.id !== id);
  return next.length === queue.length ? queue : next;
}

// A toast being read (hovered or holding focus) gets no deadline at
// all; letting go starts its clock again from the full duration, so a
// long error never vanishes mid-sentence.
export function holdToast(queue, id) {
  return queue.map((t) => (t.id === id ? { ...t, expiresAt: Infinity } : t));
}

export function releaseToast(queue, id, now) {
  return queue.map((t) =>
    t.id === id && t.expiresAt === Infinity
      ? { ...t, expiresAt: now + toastDuration }
      : t,
  );
}

export function expireToasts(queue, now) {
  const next = queue.filter((t) => t.expiresAt > now);
  return next.length === queue.length ? queue : next;
}
