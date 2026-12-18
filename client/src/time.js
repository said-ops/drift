export function timestamp(t) {
  const n = Math.round(t * 100);
  return (
    Math.floor(n / 6000) +
    ":" +
    String(Math.floor(n / 100) % 60).padStart(2, "0") +
    "." +
    String(n % 100).padStart(2, "0")
  );
}

export function parseTime(text) {
  const match = text.trim().match(/^(?:(\d+):)?(\d+)(?:[.,](\d{1,2}))?$/);
  if (!match || (match[1] !== undefined && Number(match[2]) >= 60)) return null;
  return (
    Number(match[1] || 0) * 60 +
    Number(match[2]) +
    Number(match[3]?.padEnd(2, "0") || 0) / 100
  );
}

// Both trimmers share one range selector: handles stay inside the file,
// keep a hundredth between them, and report clamped rail positions.
export function clampTrim(key, value, start, end, duration, limit = duration) {
  return Number(
    (key === "start"
      ? Math.max(0, end - limit, Math.min(value, end - 0.01))
      : Math.min(duration, start + limit, Math.max(value, start + 0.01))
    ).toFixed(2),
  );
}

export function trimPercent(value, duration) {
  return Math.min(100, Math.max(0, (value / duration) * 100)) + "%";
}

// Dragging the selection itself slides the whole interval: its length never
// changes, and it stops at either end of the file instead of shrinking.
export function shiftTrim(start, end, delta, duration) {
  const length = end - start;
  const next = Number(
    Math.max(0, Math.min(start + delta, duration - length)).toFixed(2),
  );
  return [next, Number((next + length).toFixed(2))];
}

// "about 1:39 each", not "99.18 seconds": the splitter readout speaks
// like a player, and short pieces stay in plain seconds.
export function friendly(seconds) {
  if (seconds < 10) return Number(seconds.toFixed(1)) + "s";
  const n = Math.round(seconds);
  return n < 60
    ? n + "s"
    : Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
