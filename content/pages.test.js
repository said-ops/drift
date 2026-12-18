import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pages, faqData, indexingHead, footer, render } from "./pages.js";
import { editors } from "../client/src/editors.js";
import { formats } from "../client/src/formats.js";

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


const template = readFileSync(
  new URL("../client/index.html", import.meta.url),
  "utf8",
);
const hrefs = (html) => [...html.matchAll(/<a\s+[^>]*?href="(\/[^"]*)"/g)].map((m) => m[1]);
test("the footer links every tool, format, guide and page, and nothing dead", () => {
  const routes = ["/", ...Object.keys(pages)];
  const linked = hrefs(footer).map((h) => h.split("#")[0]);
  for (const route of routes) assert.ok(linked.includes(route), route);
  for (const href of linked) assert.ok(routes.includes(href), href);
  // Derived, not hand typed: a new editor or format shows up by itself.
  for (const t of editors) assert.ok(linked.includes(t.path), t.path);
  for (const f of formats)
    assert.ok(linked.includes("/youtube-to-" + f + "/"), f);
  assert.match(footer, /Only download and use content you own/);
  for (const path of routes) {
    const html = render(template, path);
    assert.equal((html.match(/class="site-footer"/g) || []).length, 1, path);
  }
});
test("the homepage shows every editor and tool without inventing claims", () => {
  const html = render(template, "/");
  const linked = hrefs(html);
  for (const [path] of tools) assert.ok(linked.includes(path), path);
  assert.match(html, /Trim, cut and compress video on your device/);
  assert.match(html, /no upload, no watermark and no sign-up/);
  // The split is stated plainly: editors on device, downloaders fetched.
  assert.match(html, /six editors never upload your file/);
  assert.match(html, /Drift's server reads that link/);
  assert.match(html, /There is no exact target in megabytes/);
  assert.match(html, /720 by 1280/);
  assert.doesNotMatch(
    html,
    /\bAI\b|4K|#1|unlimited|without (?:a )?watermark on TikTok|compress(?: a video)? (?:to|under) \d+\s*MB/i,
  );
  for (const tag of ["section", "div", "details", "ul", "nav", "footer"])
    assert.equal(
      (html.match(new RegExp("<" + tag + "(?:\\s|>)", "g")) || []).length,
      (html.match(new RegExp("</" + tag + ">", "g")) || []).length,
      tag,
    );
});
test("homepage FAQ structured data is the questions already on the page", () => {
  const html = render(template, "/");
  const data = JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  );
  assert.equal(data["@type"], "FAQPage");
  const visible = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map(
    (m) => m[1].replace(/\s+/g, " ").trim(),
  );
  assert.deepEqual(
    data.mainEntity.map((q) => q.name),
    visible,
  );
  assert.ok(visible.some((q) => /Is Drift free/.test(q)));
  assert.ok(visible.some((q) => /private videos/.test(q)));
});
