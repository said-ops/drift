import test from "node:test";
import assert from "node:assert/strict";
import { pages, faqData, indexingHead } from "./pages.js";

const tools = Object.entries(pages).filter(([p]) => !p.startsWith("/blog"));
test("every tool page has a title and description a search result can show", () => {
  assert.equal(tools.length, 17);
  for (const [path, [title, desc]] of tools) {
    assert.ok(title.length <= 60, path + " title " + title.length);
    assert.ok(desc.length >= 130 && desc.length <= 165, path + " meta " + desc.length);
  }
});
test("tool copy never claims what Drift does not do", () => {
  for (const [path, page] of tools) {
    const copy = page.join(" ");
    assert.doesNotMatch(copy, /\bAI\b|4K|#1|best (?:online|free|video|audio)|unlimited/i, path);
    assert.doesNotMatch(copy, /\d+\s*(?:million|users|downloads)|★|rating/i, path);
  }
  // The compressor has levels, not a target size. TikTok may serve a
  // watermark burned in. The resizer's vertical canvas is 720 wide.
  assert.doesNotMatch(pages["/video-compressor/"].join(" "), /compress(?: a video)? (?:to|under|below) \d+\s*MB|under \d+\s*MB/i);
  assert.match(pages["/video-compressor/"][2], /no target-size box/);
  assert.doesNotMatch(pages["/tiktok-downloader/"].join(" "), /without (?:a )?watermark|watermark-free|no watermark/i);
  assert.match(pages["/video-resizer/"][2], /720 by 1280/);
  assert.match(pages["/audio-trimmer/"][2], /M4R file, which Drift does not make/);
  assert.match(pages["/facebook-downloader/"][2], /asks you to log in there, Drift cannot fetch it/);
  // Captions are read, speech is never recognised, and translations are labelled.
  assert.match(pages["/youtube-transcript/"][2], /does not recognise speech/);
  assert.doesNotMatch(pages["/youtube-transcript/"].join(" "), /any video|speech to text|accurate transcript/i);
});
test("related search words sit on the page that does that job", () => {
  const wanted = {
    "/video-trimmer/": /cutter.*clip|clip maker/is,
    "/audio-trimmer/": /MP3 cutter.*ringtone/is,
    "/video-compressor/": /Discord.*WhatsApp.*email/is,
    "/video-resizer/": /9:16.*TikTok.*Reels.*Shorts/is,
    "/video-to-gif/": /GIF maker|MP4 to GIF/i,
    "/mp4-to-mp3/": /extract audio|video to MP3/i,
    "/youtube-to-mp3/": /320 kbps.*Shorts/is,
    "/youtube-to-mp4/": /Shorts downloader/i,
    "/youtube-transcript/": /transcript.*captions.*SRT.*VTT/is,
  };
  for (const [path, pattern] of Object.entries(wanted))
    assert.match(pages[path].join(" "), pattern, path);
});
test("FAQ structured data is the questions already on the page", () => {
  for (const [path, [, , body]] of tools) {
    const faq = faqData(body);
    assert.ok(faq?.mainEntity.length >= 2, path);
    for (const q of faq.mainEntity) {
      assert.ok(q.name.endsWith("?"), path + " " + q.name);
      assert.ok(q.acceptedAnswer.text.length > 40);
      assert.doesNotMatch(q.acceptedAnswer.text, /<|>/);
    }
  }
  assert.equal(faqData("<p>No questions here.</p>"), null);
});
test("tool page markup closes what it opens", () => {
  for (const [path, [, , body]] of tools)
    for (const tag of ["div", "details", "p", "h2", "a"])
      assert.equal(
        (body.match(new RegExp("<" + tag + "(?:\\s|>)", "g")) || []).length,
        (body.match(new RegExp("</" + tag + ">", "g")) || []).length,
        path + " " + tag,
      );
});

test("a deployment without SITE_URL stays out of search results", () => {
  assert.equal(
    indexingHead(null, "/video-trimmer/"),
    '<meta name="robots" content="noindex, nofollow">',
  );
  const live = indexingHead("https://example.com", "/video-trimmer/");
  assert.equal(
    live,
    '<link rel="canonical" href="https://example.com/video-trimmer/">',
  );
  assert.doesNotMatch(live, /noindex/);
});
