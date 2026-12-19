import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pages, faqData, indexingHead, analyticsHead, ANALYTICS_ID, footer, render } from "./pages.js";
import { editors } from "../client/src/editors.js";

const tools = Object.entries(pages).filter(([p]) => !p.startsWith("/blog"));
test("every tool page has a title and description a search result can show", () => {
  assert.equal(tools.length, 23);
  for (const [path, [title, desc]] of tools) {
    assert.ok(title.length <= 60, path + " title " + title.length);
    assert.ok(
      desc.length >= 130 && desc.length <= 165,
      path + " meta " + desc.length,
    );
  }
});
test("tool copy never claims what Drift does not do", () => {
  for (const [path, page] of tools) {
    const copy = page.join(" ");
    assert.doesNotMatch(
      copy,
      /\bAI\b|4K|#1|best (?:online|free|video|audio)|unlimited/i,
      path,
    );
    assert.doesNotMatch(
      copy,
      /\d+\s*(?:million|users|downloads)|★|rating/i,
      path,
    );
  }
  // The compressor has levels, not a target size. The resizer's vertical
  // canvas is 720 wide.
  assert.doesNotMatch(
    pages["/video-compressor/"].join(" "),
    /compress(?: a video)? (?:to|under|below) \d+\s*MB|under \d+\s*MB/i,
  );
  assert.match(pages["/video-compressor/"][2], /no target-size box/);
  assert.match(pages["/video-resizer/"][2], /720 by 1280/);
  // Merge and split exist now, so no page may still deny them, and their
  // real limits stay stated.
  for (const [path, page] of tools)
    assert.doesNotMatch(
      page.join(" "),
      /does not join|no video merger|cannot merge/i,
      path,
    );
  assert.match(pages["/video-merge/"][2], /ten clips.*500 MB together/is);
  assert.match(pages["/video-split/"][2], /ten is the maximum/);
  assert.match(
    pages["/video-converter/"][2],
    /cannot preview it, Drift cannot convert it/,
  );
  assert.match(pages["/video-speed/"][2], /cannot invent frames/);
  // No HEIC promise, and a missed photo target is labelled, not hidden.
  assert.match(pages["/photo-converter/"][2], /Most browsers cannot decode HEIC/);
  assert.match(pages["/photo-compressor/"][2], /target not reached/);
  // A watermark discourages, a PDF photo is not text.
  assert.match(pages["/watermark-images/"][2], /does not prevent copying/);
  assert.match(pages["/image-to-pdf/"][2], /not searchable|stay pixels/);
  // No magic sharpening, and a light blur is not called safe.
  assert.match(pages["/photo-filters/"][2], /no sharpening, healing or background removal/i);
  assert.match(pages["/blur-image/"][2], /light blur can sometimes be partly guessed back/);
  assert.match(pages["/blur-image/"][2], /baked into/);
  assert.match(
    pages["/audio-trimmer/"][2],
    /M4R file, which Drift does not make/,
  );
});
test("related search words sit on the page that does that job", () => {
  const wanted = {
    "/video-trimmer/": /cutter.*clip|clip maker/is,
    "/audio-trimmer/": /MP3 cutter.*ringtone/is,
    "/video-compressor/": /Discord.*WhatsApp.*email/is,
    "/video-resizer/": /9:16.*TikTok.*Reels.*Shorts/is,
    "/video-to-gif/": /GIF maker|MP4 to GIF/i,
    "/mp4-to-mp3/": /extract audio|video to MP3/i,
    "/video-merge/": /merge.*join.*combine/is,
    "/video-split/": /split.*equal parts/is,
    "/video-converter/": /convert.*MP4.*MOV.*MKV.*WebM/is,
    "/video-speed/": /slow motion.*speed up/is,
    "/photo-compressor/": /compress.*reduce image size.*100 KB/is,
    "/photo-converter/": /PNG to JPG.*WebP to PNG.*JPG to WebP/is,
    "/watermark-images/": /add a watermark to a photo.*tiled/is,
    "/image-to-pdf/": /JPG to PDF.*images to PDF/is,
    "/color-picker/": /hex color picker.*HEX.*RGB.*HSL/is,
    "/photo-filters/": /photo filter online.*adjust brightness.*contrast/is,
    "/blur-image/": /blur a face in a photo.*pixelate.*black box/is,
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

test("analytics loads only on the real address, pageviews and nothing about files", () => {
  assert.equal(analyticsHead(null), "");
  assert.equal(analyticsHead("https://example.com"), "");
  assert.equal(analyticsHead("http://localhost:5173"), "");
  const live = analyticsHead("https://drifteditor.com");
  assert.match(live, /googletagmanager\.com\/gtag\/js\?id=G-WQTQEFBKXJ/);
  assert.match(live, /<script async /);
  assert.equal(ANALYTICS_ID, "G-WQTQEFBKXJ");
  // No custom events, so no tool can report a file to it.
  assert.doesNotMatch(live, /gtag\('event'/);
});

const template = readFileSync(
  new URL("../client/index.html", import.meta.url),
  "utf8",
);
const hrefs = (html) =>
  [...html.matchAll(/<a\s+[^>]*?href="(\/[^"]*)"/g)].map((m) => m[1]);
test("the footer links every tool, guide and page, and nothing dead", () => {
  const routes = ["/", ...Object.keys(pages)];
  const linked = hrefs(footer).map((h) => h.split("#")[0]);
  for (const route of routes) assert.ok(linked.includes(route), route);
  for (const href of linked) assert.ok(routes.includes(href), href);
  // Derived, not hand typed: a new editor shows up by itself.
  for (const t of editors) assert.ok(linked.includes(t.path), t.path);
  assert.match(footer, /Your files stay on your device/);
  for (const path of routes) {
    const html = render(template, path);
    assert.equal((html.match(/class="site-footer"/g) || []).length, 1, path);
  }
});
test("the homepage links every tool without inventing claims", () => {
  const html = render(template, "/");
  const linked = hrefs(html);
  for (const [path] of tools) assert.ok(linked.includes(path), path);
  assert.match(html, /Free Online Video Editor Tools, No Upload/);
  assert.match(html, /One file, a few small jobs/);
  // Privacy has no exception left, and is stated plainly.
  assert.match(html, /All twenty-three tools never upload your file/);
  assert.match(html, /There is no exception to that/);
  assert.match(html, /no server step to make an exception for/);
  // The fifth route is a real photo job, and the folder's seventh kind
  // of file is the zip the batch tools and the splitter really write.
  assert.match(html, /One PDF, private lines hidden/);
  assert.equal((html.match(/class="route"/g) || []).length, 5);
  assert.equal((html.match(/class="saved-file"/g) || []).length, 7);
  assert.match(html, /7 kinds of file/);
  assert.match(html, /data-ext="ZIP"/);
  // Seven endnotes, and the kicker counts them honestly.
  assert.equal((html.match(/<details>/g) || []).length, 7);
  assert.match(html, /Endnotes · 07/);
  assert.match(html, /What you save at the end/);
  // Homepage cards carry each editor's real limit.
  for (const t of editors) assert.ok(t.detail.length > 40, t.id);
  assert.match(
    editors.find((t) => t.id === "compress").detail,
    /no exact target/,
  );
  assert.match(editors.find((t) => t.id === "resize").detail, /720 by 1280/);
  assert.doesNotMatch(
    html,
    /\bAI\b|4K|#1|unlimited|compress(?: a video)? (?:to|under) \d+\s*MB/i,
  );
  for (const tag of ["section", "div", "details", "ul", "nav", "footer"])
    assert.equal(
      (html.match(new RegExp("<" + tag + "(?:\\s|>)", "g")) || []).length,
      (html.match(new RegExp("</" + tag + ">", "g")) || []).length,
      tag,
    );
});
test("no page offers or promotes downloading streaming video", () => {
  // Saving your own export is a download. Fetching someone else's video
  // from a streaming platform is not something Drift does or advertises,
  // in copy, links, titles or the footer.
  const promotion =
    /downloader|youtube-to-|-downloader\/|download (?:a |an |the |public |your )*(?:youtube|tiktok|instagram|facebook|shorts?|reels?|video from|videos from)|save (?:a |public )+(?:youtube|tiktok|instagram|facebook|reel|short)|fb\.watch|img_index/i;
  for (const path of ["/", ...Object.keys(pages)]) {
    assert.doesNotMatch(path, promotion, path);
    assert.doesNotMatch(render(template, path), promotion, path);
  }
  // Platform names survive only where they are honest: the shape of a
  // vertical post.
  assert.match(pages["/video-resizer/"][2], /TikTok, Reels and Shorts/);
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
  assert.ok(visible.some((q) => /Are my files uploaded/.test(q)));
});
