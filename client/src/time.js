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
