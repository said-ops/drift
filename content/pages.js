import { editors, editorGroups } from "../client/src/editors.js";
import { editorCopy } from "./tool-copy.js";
import { homeSections, exportSection } from "./home.js";
const posts = [
  {
    slug: "mp4-vs-webm-vs-mkv",
    category: "Video",
    title: "MP4 vs WebM vs MKV, and which one to export",
    intro:
      "Three containers, different homes. What each one is good for, why the same resolution can produce very different file sizes, and why WebM is slow to encode in a browser tab.",
    tool: ["/video-converter/", "Open the video converter"],
    body: `<h2>For a phone or a shared folder, try MP4 first</h2>
    <p>If you are sending a family recording to several people, an MP4 containing H.264 video and AAC audio plays on a wide range of devices. Test a short clip on the oldest device you expect to use. An MP4 filename alone does not tell you which codecs are inside, which is why two MP4 files can behave differently.</p>
    <h2>For a website, test WebM in your target browsers</h2>
    <p>WebM can pair VP9 video with Opus audio. For a looping product demo, compare an MP4 and a WebM at the same dimensions. Check loading time on a mobile connection and inspect fine text during motion. If your visitors use a wide range of devices, offer an MP4 fallback.</p>
    <h2>For desktop playback, consider MKV</h2>
    <p>Matroska can hold several audio tracks and subtitles, and a player such as VLC can open many combinations. Putting a clip in an MKV will not create subtitles or language tracks that were missing from the recording, and phones and chat apps often refuse the file.</p>
    <h2>Which file will be smallest?</h2>
    <p>Duration and average bitrate give a better estimate than the extension. At a combined 4 megabits per second, a two-minute clip takes about 60 MB. Halving the bitrate brings that to about 30 MB. For a lecture where the slides do not matter, <a href="/blog/mp3-vs-mp4/">keeping only the audio</a> can save much more space.</p>
    <h2>What Drift reads and writes</h2>
    <p>The editors open a file your browser can play, up to 500 MB, and write MP4 by default, because MP4 is the file the next phone, TV, editor or chat app is most likely to accept. The <a href="/video-converter/">video converter</a> also writes MOV, MKV and WebM. Encoding happens on your device, where a slow format is your battery paying for it: WebM is VP8 here rather than VP9; where the browser has no native VP8 encoder it is the slowest export on the site, so keep those clips short. If a recording will not open here, check whether your browser plays it at all before blaming the extension.</p>`,
  },
  {
    slug: "mp3-bitrate",
    category: "Audio",
    title: "128, 192 or 320 kbps? Choosing an MP3 bitrate",
    intro:
      "A ten-minute recording can take about 10 MB or 24 MB. The difference matters more for some recordings than others.",
    tool: ["/mp4-to-mp3/", "Open MP4 to MP3"],
    body: `<h2>Start with what you hear</h2>
 <p>For a spoken interview, try 128 kbps first. Listen to the ends of words, especially sharp sounds like “s” and “sh”. If they sound watery or brittle, try 192 kbps. That is also a useful starting point for a talk that mixes speech with music.</p>
 <p>For a recording of your band, compare a busy chorus at 192 and 320 kbps. Cymbals, room ambience and the decay of a piano chord can reveal differences. Play the same passage at the same volume on the headphones you normally use.</p>
 <h2>Estimate the space you will need</h2>
 <p>Multiply seconds by kilobits per second, then divide by 8,000 to get decimal megabytes. A ten-minute file at 192 kbps is about 600 × 192 ÷ 8,000 = 14.4 MB. Artwork, tags and encoder settings can change the final size slightly.</p>
 <table><thead><tr><th>Bitrate</th><th>10 minutes</th><th>1 hour</th></tr></thead><tbody><tr><td>128 kbps</td><td>9.6 MB</td><td>57.6 MB</td></tr><tr><td>192 kbps</td><td>14.4 MB</td><td>86.4 MB</td></tr><tr><td>320 kbps</td><td>24 MB</td><td>144 MB</td></tr></tbody></table>
 <h2>Know the limits of the source</h2>
 <p>A phone video or an old MP3 was already compressed once. Writing a new MP3 adds another round, and a higher bitrate can limit further loss without recovering missing detail. 320 kbps is a ceiling, not a promise: a thin phone recording stays thin at every setting. Keep the original for editing and use the MP3 as a listening copy. To keep one part of a recording, <a href="/audio-trimmer/">cut it on the waveform</a> after converting.</p>`,
  },
  {
    slug: "mp3-vs-mp4",
    category: "Formats",
    title: "MP3 or MP4? What to keep from a video",
    intro:
      "Try listening to a minute with your eyes closed. If the speaker says “click here” or points to a diagram, you will probably want the picture too.",
    tool: ["/mp4-to-mp3/", "Open MP4 to MP3"],
    body: `<h2>When audio tells the whole story</h2>
 <p>A podcast filmed with a fixed camera often works well as MP3. You can replay the conversation in a music player without storing the video. For an hour of speech, a 128 kbps MP3 takes about 58 MB. Try a higher bitrate if music or sound design matters, and see <a href="/blog/mp3-bitrate/">what each bitrate costs</a>.</p>
 <h2>When the picture carries information</h2>
 <p>For a guitar lesson, watching the fretting hand can matter as much as hearing the notes. Keep the MP4 for demonstrations, slides or on-screen text, and <a href="/video-trimmer/">trim it to the part you will actually rewatch</a>. A shorter clip at the original frame size beats a long one squeezed until the finger positions blur.</p>
 <p>MP4 is a container. Drift puts a video track and an audio track together in the file. Some older players support fewer video codecs, so test playback on the device you plan to use.</p>
 <h2>Make both copies from one recording</h2>
 <p>Nothing stops you keeping both. Trim the video you want to watch, then open the same recording in <a href="/mp4-to-mp3/">MP4 to MP3</a> and take the soundtrack for the train. Both exports happen in your browser, so the recording is never uploaded, and the original stays untouched either way.</p>`,
  },
  {
    slug: "vertical-video-resolution",
    category: "Video",
    title: "Why a 1080p vertical video is 1080 pixels wide",
    intro:
      "Turn a landscape frame on its side and the long edge changes direction. How 9:16, 1:1 and 16:9 really measure up, and what a centre crop costs you.",
    tool: ["/video-resizer/", "Open the video resizer"],
    body: `<h2>Read the dimensions in order</h2>
 <p>Dimensions are written width first. A typical landscape 1080p recording is 1920 × 1080. A vertical video at the same resolution is 1080 × 1920. Both contain 2,073,600 pixels per frame. The letter p follows the shorter edge, so a tall preview does not mean the file has been cropped or downgraded.</p>
 <h2>Check the smallest detail</h2>
 <p>For a recipe clip, pause where the ingredient amounts appear. If you can read them at 720 × 1280 on your phone, that may be enough for a feed where nobody watches full screen for long. For a screen recording with tiny menus, keep every pixel you have.</p>
 <p>A 1080 × 1920 frame has 2.25 times the pixels of a 720 × 1280 frame. The actual file size also depends on motion, codec and frame rate, so resolution alone never tells you what a file will weigh.</p>
 <h2>Fit or crop, honestly</h2>
 <p>Turning a wide recording vertical means choosing a loss. Fit keeps the whole picture with black bars above and below. Fill crops the centre to cover the frame, and a centre crop does not follow anyone: captions, a second person and anything near the edge are what disappear. A wide group shot rarely survives it, so look at the preview before exporting.</p>
 <p>Drift offers exactly three canvases, 720 × 1280 vertical, 1080 × 1080 square and 1280 × 720 widescreen. There is no 4:5, no custom size and no 1080 × 1920 export, so check that 720 wide is enough for your post before you start.</p>`,
  },
];
const cards = (items) =>
  items
    .map(
      (p) =>
        `<a class="story" href="/blog/${p.slug}/"><span>${p.category} ↗</span><h3>${p.title}</h3></a>`,
    )
    .join("");
// One footer for every page, derived from the editors and the blog posts,
// so a new tool or guide cannot be missing from it. It is written into the
// generated HTML, never rendered by JavaScript.
const column = (title, items) =>
  `<nav aria-label="${title}"><h2>${title}</h2><ul>${items
    .map(([href, label]) => `<li><a href="${href}">${label}</a></li>`)
    .join("")}</ul></nav>`;
const editorLinksFor = (ids) =>
  ids.map((id) => {
    const t = editors.find((e) => e.id === id);
    return [t.path, t.title];
  });
export const footer = `<footer class="site-footer">
<div class="footer-grid">
<div class="footer-brand"><a class="brand" href="/"><img src="/drift.svg" width="48" height="40" alt="">Drift</a>
<p>Trim, merge, split, compress and convert video, cut audio and make GIFs in your browser, with no upload and no watermark. Free, with no account and nothing to install.</p></div>
${editorGroups.map(([title, ids]) => column(title, editorLinksFor(ids))).join("")}
${column("Text", [["/youtube-transcript/", "YouTube transcript"]])}
${column("Drift", [
  ["/", "All tools"],
  ["/blog/", "Blog"],
  ["/#guide", "How it works"],
])}
</div>
<nav class="footer-guides" aria-label="Guides"><h2>Guides</h2><ul>${posts
  .map((p) => `<li><a href="/blog/${p.slug}/">${p.title}</a></li>`)
  .join("")}</ul></nav>
<p class="footer-legal">Your files stay on your device. Only use content you own or have permission to use.</p>
</footer>`;
const more = `<div class="more"><h2>From the Drift blog</h2><div class="stories">${cards(posts.slice(0, 3))}</div></div>`;
const blog = "/blog/";
export const pages = {
  "/youtube-transcript/": [
    "YouTube Transcript Generator, Free | Drift",
    "Get the transcript of a public YouTube video or Short from its captions. Copy the text or download subtitles as TXT, SRT or VTT. Free, no sign-up.",
    `<div id="guide" tabindex="-1"><h2>How to get a YouTube transcript</h2><p>Copy the link to a public video or Short, paste it above and select Get transcript. Drift reads the caption tracks YouTube lists for that video and shows them as lines with timestamps. Select a timestamp to open the video at that moment, copy the whole transcript, or save it as TXT for reading, or SRT or VTT subtitles for a player or editor.</p></div>
 <div class="quality-guide"><h2>Subtitles, auto captions and translations</h2><p>The track list keeps three things separate, because they are not equally trustworthy. Subtitles written by a person come first. Auto captions are YouTube's speech recognition in the video's own language, useful and often wrong about names, numbers and quiet speech. Machine translated tracks are that recognition translated again, so errors stack.</p><p>Drift does not recognise speech itself and never asks for your YouTube login. If YouTube has no captions for a video, there is no transcript here. A recording of your own can still be <a href="/video-trimmer/">trimmed in your browser</a> or <a href="/mp4-to-mp3/">turned into MP3</a>, without the file ever being uploaded.</p></div>
 <div class="faq"><h2>YouTube transcript questions</h2>
 <details><summary>Why does this video have no transcript?</summary><p>YouTube has no captions for it, or captions were turned off. New uploads can also take a while to get auto captions. Drift reads caption tracks only, so it cannot invent text from the sound.</p></details>
 <details><summary>How accurate are auto captions?</summary><p>Good enough to search and skim, not good enough to quote without checking. Names, numbers, accents and speech over music are where they fail. Manual subtitles, when a video has them, are the ones to trust.</p></details>
 <details><summary>Can I get subtitles in another language?</summary><p>Yes when YouTube offers them. Written subtitle languages are listed first, then the auto captions, then machine translations of those auto captions, labelled as translations.</p></details>
 <details><summary>What about music, Shorts and live streams?</summary><p>Public Shorts work when they have captions. A music video may hold only a [Music] line or written lyrics. Live and upcoming streams are refused, because their captions usually settle after the stream ends.</p></details>
 <details><summary>Which file should I download?</summary><p>TXT for notes and documents, with timestamps or without. SRT for most players and editors. VTT for the web. Only use transcripts of content you own or have permission to use.</p></details></div>${more}`,
  ],

  [blog]: [
    "Drift blog, audio and video guides",
    "Guides to video formats, MP3 bitrates, vertical resolution and file sizes, for editing recordings in your browser without uploading them.",
    `<div class="reading"><h1>The Drift <em>blog.</em></h1><p>Practical guides to video, sound and file sizes.</p></div><div class="stories">${cards(posts)}</div>`,
  ],
};
const editorLinks = (current) =>
  `<div class="more"><h2>More media tools</h2><div class="stories">${editors
    .filter((t) => t !== current)
    .map(
      (t) =>
        `<a class="story" href="${t.path}"><span>On your device ↗</span><h3>${t.title}</h3></a>`,
    )
    .join("")}</div></div>`;
for (const tool of editors) {
  const copy = editorCopy[tool.id];
  pages[tool.path] = [
    copy.title,
    copy.desc,
    `<div id="guide" tabindex="-1"><h2>How it works</h2><p>Choose a file from your device, adjust the settings and start the export. Then save your copy before leaving the page.</p></div><div class="quality-guide"><h2>${tool.title} tips</h2><p>${tool.guide}</p></div>${copy.body}<details><summary>Where does my file go?</summary><p>Your file stays in this tab.${["image","photocompress","photoconvert","watermark","imagepdf","colorpicker","filters","blur"].includes(tool.id) ? " Photos use the browser's own image codecs, so there is no engine to download, and location and camera metadata are removed from the copy." : " Drift downloads the processing engine on first use (about 10 MB compressed). For limited device memory, try shorter clips."} Save the result before leaving the page.</p></details>${editorLinks(tool)}`,
  ];
}
for (const p of posts) {
  pages[blog + p.slug + "/"] = [
    p.title + " | Drift",
    p.intro,
    `<div class="reading"><a href="/blog/">← Drift blog</a><h1>${p.title}</h1><p class="lead">${p.intro}</p>${p.body}<a class="cta" href="${p.tool[0]}">${p.tool[1]} →</a></div>`,
  ];
}
// FAQ structured data read back out of the copy above, so the schema can
// never promise something the page does not say.
export function faqData(body) {
  const text = (part) =>
    part
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  const questions = [
    ...body.matchAll(
      /<details>\s*<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>\s*<\/details>/g,
    ),
  ].map(([, q, a]) => ({
    "@type": "Question",
    name: text(q),
    acceptedAnswer: { "@type": "Answer", text: text(a) },
  }));
  return questions.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: questions,
      }
    : null;
}
// A deployment without SITE_URL is a test address, so it stays out of
// search results. Setting SITE_URL on the real domain is the one switch
// that makes Drift indexable, with canonicals, sitemap and robots.
export function indexingHead(origin, path) {
  return origin
    ? '<link rel="canonical" href="' + origin + path + '">'
    : '<meta name="robots" content="noindex, nofollow">';
}
export function render(html, path) {
  const page = pages[path];
  if (page) {
    html = html
      .replace(/<title>.*?<\/title>/s, "<title>" + page[0] + "</title>")
      .replace(
        /<meta\s+name="description"[^>]*>/,
        '<meta name="description" content="' + page[1] + '">',
      )
      .replace(
        /<article class="learn">[\s\S]*?<\/article>/,
        '<article class="learn">' + page[2] + "</article>",
      );
  } else
    html = html
      .replace("<!-- drift-sections -->", homeSections)
      .replace("<!-- drift-exports -->", exportSection)
      .replace("</article>", more + "</article>");
  if (path.startsWith(blog) && path !== blog && page) {
    const data = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: page[0].replace(/ \| Drift$/, ""),
      description: page[1],
      inLanguage: "en",
    };
    html = html.replace(
      "</head>",
      `<script type="application/ld+json">${JSON.stringify(data)}</script></head>`,
    );
  }
  const faq = !path.startsWith(blog) && faqData(page ? page[2] : html);
  if (faq)
    html = html.replace(
      "</head>",
      `<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, "\\u003c")}</script></head>`,
    );
  return html.replace("</body>", footer + "</body>");
}
