export function downloadName(title, id, extension) {
  const clean = (value) =>
    String(value ?? "")
      .normalize("NFC")
      .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069<>:"/\\|?*]+/gu, " ")
      .replace(/\s+/g, " ")
      .replace(/^[. ]+|[. ]+$/g, "")
      .replace(/\.(?:webm|mkv|mp4|mp3|m4a|wav|opus)$/i, "")
      .trim();
  let base = clean(title) || clean(id) || "Media";
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(base))
    base = "_" + base;
  let result = "";
  for (const char of base) {
    if (Buffer.byteLength(result + char) > 180) break;
    result += char;
  }
  return result.replace(/[. ]+$/, "") + "." + extension;
}
