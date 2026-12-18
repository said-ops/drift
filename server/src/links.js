// Shared paste handling. Platform parsers still validate and rebuild every destination.
export function pastedUrl(value) {
  if (typeof value !== "string") return;
  let text = value
    .trim()
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, "")
    .replaceAll("&amp;", "&");
  const markdown = text.match(/^\[[^\]]*\]\((https?:\/\/[^\s]+)\)$/i);
  if (markdown) text = markdown[1];
  if (/^https?%3a%2f%2f/i.test(text)) {
    try {
      text = decodeURIComponent(text);
    } catch {
      return;
    }
  }
  const candidates = text.match(
    /(?<![\w:])(?:https?:\/\/|\/\/)[^\s<>"“”]+|(?<![\w.@/-])(?:[\w-]+\.)*(?:youtube\.com|youtube-nocookie\.com|youtu\.be|instagram\.com|instagr\.am|tiktok\.com|facebook\.com|fb\.watch)\/[^\s<>"“”]+/gi,
  );
  if (candidates?.length !== 1) return;
  text = candidates[0].replace(/[.,;!?'»…。，)\]}]+$/u, "");
  if (text.startsWith("//")) text = "https:" + text;
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;
  try {
    const url = new URL(text);
    if (url.port || url.username || url.password) return;
    return url;
  } catch {
    return;
  }
}
