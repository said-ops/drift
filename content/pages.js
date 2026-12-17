const posts = [
  {
    slug: "mp3-bitrate",
    category: "Audio",
    title: "128, 192 or 320 kbps? Choosing an MP3 bitrate",
    intro:
      "A ten-minute recording can take about 10 MB or 24 MB. The difference matters more for some recordings than others.",
    body: `<h2>Start with what you hear</h2>
 <p>For a spoken interview, try 128 kbps first. Listen to the ends of words, especially sharp sounds like “s” and “sh”. If they sound watery or brittle, try 192 kbps. That’s also a useful starting point for a talk that mixes speech with music.</p>
 <p>For a recording of your band, compare a busy chorus at 192 and 320 kbps. Cymbals, room ambience and the decay of a piano chord can reveal differences. Play the same passage at the same volume on the headphones you normally use.</p>
 <h2>Estimate the space you’ll need</h2>
 <p>Multiply seconds by kilobits per second, then divide by 8,000 to get decimal megabytes. A ten-minute file at 192 kbps is about 600 × 192 ÷ 8,000 = 14.4 MB. Artwork, tags and encoder settings can change the final size slightly.</p>
 <table><thead><tr><th>Bitrate</th><th>10 minutes</th><th>1 hour</th></tr></thead><tbody><tr><td>128 kbps</td><td>9.6 MB</td><td>57.6 MB</td></tr><tr><td>192 kbps</td><td>14.4 MB</td><td>86.4 MB</td></tr><tr><td>320 kbps</td><td>24 MB</td><td>144 MB</td></tr></tbody></table>
 <h2>Know the limits of the source</h2>
 <p>YouTube already compresses its audio. Converting that stream to MP3 adds another round of compression. A higher bitrate can limit further loss, but it cannot recover missing detail. Keep the original recording for editing and use the MP3 as a listening copy.</p>`,
    format: "mp3",
  },
  {
    slug: "mp3-vs-mp4",
    category: "Formats",
    title: "MP3 or MP4? What to keep from a video",
    intro:
      "Try listening to a minute with your eyes closed. If the speaker says “click here” or points to a diagram, you’ll probably want the picture too.",
    body: `<h2>When audio tells the whole story</h2>
 <p>A podcast filmed with a fixed camera often works well as MP3. You can replay the conversation in a music player without storing the video. For an hour of speech, a 128 kbps MP3 takes about 58 MB. Try a higher bitrate if music or sound design matters.</p>
 <h2>When the picture carries information</h2>
 <p>For a guitar lesson, watching the fretting hand can matter as much as hearing the notes. Choose MP4 for demonstrations, slides or on-screen text. Start with 720p on a small screen and move up if finger positions or small labels are hard to see.</p>
 <p>MP4 is a container. Drift puts a video track and an audio track together in the file. Some older players support fewer video codecs, so test playback on the device you plan to use.</p>
 <h2>Make both copies from one link</h2>
 <p>Fetch a video you own, prepare the MP4 and save it. Then switch to MP3 Audio and choose a bitrate. Save the first file before switching because a format change clears the current download button. For a lecture, keep the MP4 for diagrams and the MP3 for review on the go.</p>`,
    format: "mp4",
  },
  {
    slug: "shorts-resolution",
    category: "Video",
    title: "Why a 1080p Short is 1080 pixels wide",
    intro:
      "Turn a landscape frame on its side and the long edge changes direction. Drift uses the shorter edge to label video quality.",
    body: `<h2>Read the dimensions in order</h2>
 <p>Dimensions are written width first. A typical landscape 1080p recording is 1920 × 1080. A vertical Short at the same resolution is 1080 × 1920. Both contain 2,073,600 pixels per frame. A tall preview does not mean the file has been cropped.</p>
 <h2>Check the smallest detail</h2>
 <p>For a recipe clip, pause where the ingredient amounts appear. If you can read them at 720 × 1280 on your phone, that may be enough. For a screen recording with tiny menus, choose the highest useful resolution the source offers.</p>
 <p>A 1080 × 1920 frame has 2.25 times the pixels of a 720 × 1280 frame. The actual file size also depends on motion, codec and frame rate. Compare the size estimates shown beside each option.</p>
 <h2>Keep the original framing</h2>
 <p>Use Share and Copy link on your Short, then fetch it in Drift. Choose Video and MP4 to keep the picture. If a player shows black bars on a wide display, try rotating your phone to portrait before cropping the file.</p>`,
    format: "mp4",
  },
];
const tools = {
  mp3: [
    "YouTube to MP3 — Audio Downloader",
    "Save the audio from your videos and Shorts as MP3. Compare 128, 192 and 320 kbps and estimate the size before preparing your file.",
    "How to save YouTube audio as MP3",
    "Choose Audio and MP3, paste a link and fetch the video. Pick a bitrate, then select Prepare MP3. When encoding finishes, select Download MP3 to save your audio.",
    "Which bitrate fits your recording?",
    "Try 128 kbps for speech, 192 kbps for mixed content or 320 kbps to reduce additional compression. A higher bitrate increases the file size and cannot restore missing detail.",
  ],
  webm: [
    "YouTube to WebM — VP9 video",
    "Prepare YouTube videos and Shorts as WebM with VP9 video and Opus audio.",
    "How to save a WebM video",
    "Fetch your link, choose a resolution and select Prepare WebM. Keep the page open while Drift encodes the video. Click Download WebM when the file is ready.",
    "When should I choose WebM?",
    "WebM works well for playback in modern browsers. Drift converts the picture and sound, so preparation may take longer than MP4. Try a shorter clip first if you need to check player support.",
  ],
  mkv: [
    "YouTube to MKV — Matroska video",
    "Save an available video and audio pair in an MKV file without re-encoding the tracks.",
    "How to save a Matroska video",
    "Paste your link and choose an available resolution. Select Prepare MKV to combine the picture and audio, then Download MKV.",
    "Does MKV change video quality?",
    "Drift copies the tracks into a Matroska container without another compression pass. The player needs to support both MKV and the codecs in the source. Try MP4 for devices with limited format support.",
  ],
  m4a: [
    "YouTube to M4A — AAC audio",
    "Extract audio from your YouTube videos into an M4A file for listening on compatible devices.",
    "How to save M4A audio",
    "Fetch your video, select Prepare M4A and wait for the download button. Save the file to your music library.",
    "What is inside an M4A file?",
    "Drift uses AAC audio for M4A. If the available audio is already AAC, it can often be copied directly. M4A works in many phone and desktop music players.",
  ],
  opus: [
    "YouTube to Opus — Audio downloader",
    "Save a voice recording or music track from YouTube as an Opus audio file.",
    "How to save Opus audio",
    "Copy your video link and fetch it in Drift. Choose Prepare Opus and download the audio once it is ready.",
    "Will my player open Opus files?",
    "Many modern players support Opus, which is useful for speech and music. If you plan to listen on an older car stereo, check a short file first or choose MP3.",
  ],
  wav: [
    "YouTube to WAV — PCM audio",
    "Prepare a WAV file from your video for trimming, waveform editing or use in an audio project.",
    "How to save a WAV file",
    "Paste the video link, fetch it and choose Prepare WAV. Check your free space before downloading a long recording.",
    "Why are WAV files larger?",
    "Drift decodes audio to uncompressed PCM. At 48 kHz, a minute of 16-bit stereo uses about 11.5 MB. This makes editing straightforward but cannot recover detail lost during upload.",
  ],
  mp4: [
    "YouTube to MP4 — Video Downloader",
    "Download your YouTube videos and vertical Shorts with audio. Choose a resolution and save the complete MP4 when ready.",
    "How to save a video as MP4",
    "Choose Video and MP4 and paste the link to a single video or Short. Fetch the video, compare available resolutions and select Prepare MP4. Click Download MP4 when the file is ready.",
    "Why do quality options vary?",
    "Available streams depend on the original upload and YouTube’s processing. Drift lists compatible MP4 options with audio. A separate audio track can take a little longer to combine with the picture.",
  ],
};
const cards = posts
  .map(
    (p) =>
      `<a class="story" href="/blog/${p.slug}/"><span>${p.category} ↗</span><h3>${p.title}</h3></a>`,
  )
  .join("");
const links =
  '<nav class="site-links"><a href="/">Drift</a><a href="/youtube-to-mp3/">YouTube to MP3</a><a href="/youtube-to-mp4/">YouTube to MP4</a><a href="/tiktok-downloader/">TikTok Downloader</a><a href="/instagram-downloader/">Instagram Downloader</a><a href="/blog/">Blog</a></nav>';
const more = `<div class="more"><h2>From the Drift blog</h2><div class="stories">${cards}</div></div>`;
const blog = "/blog/";
export const pages = {
  "/instagram-downloader/": [
    "Instagram Reels and Video Downloader | Drift",
    "Save public Instagram Reels and video posts as MP4, or extract sound as MP3. Paste a post link, choose a format and save the prepared file.",
    `<div id="guide" tabindex="-1"><h2>How to download Instagram Reels</h2><p>Open your Reel and tap Share, then Copy link. Paste the address above and select Fetch video. Check the creator and preview, choose MP4 and select Prepare MP4. When the file is ready, select Download MP4.</p></div>
 <div class="quality-guide"><h2>Instagram to MP3</h2><p>For a recording with speech or music, choose Audio and MP3. Select a bitrate and prepare the file. A silent post has no audio track to extract, so Drift offers video formats only.</p></div>
 <div class="faq"><h2>Instagram download questions</h2>
 <details><summary>Can I download one video from a carousel?</summary><p>Open the slide you want in a browser. Copy the address with its img_index parameter so Drift knows which slide to fetch. Without that parameter Drift requests the first slide. Photo slides are unsupported.</p></details>
 <details><summary>Why did a shared link fail?</summary><p>Shared links can expire or lead to a sign-in screen. Open the post in a browser and copy the full address containing /reel/ or /p/. If the post requires sign-in, Drift cannot fetch it.</p></details>
 <details><summary>Can I save Stories or private posts?</summary><p>Drift supports individual public video posts and Reels. Use media you own or have permission to save. Profiles, Stories and private posts are unsupported.</p></details></div>${more}`,
  ],

  "/tiktok-downloader/": [
    "TikTok Video and Audio Downloader | Drift",
    "Save your TikTok videos in MP4, MKV or WebM, or extract the audio. Paste a public post link, choose a format and download when ready.",
    `<div id="guide" tabindex="-1"><h2>How to download a TikTok video</h2>
 <p>Open a public video in TikTok and choose Share → Copy link. Paste the link above and select Fetch video. Check the creator and preview, choose your format and select Prepare. When the file is ready, click Download.</p></div>
 <div class="quality-guide"><h2>Keep the video or save the sound</h2><p>Choose MP4 for a video that keeps its original orientation. For a voice recording or a clip you want to listen to offline, choose Audio. Drift extracts the sound from the post, including speech and effects mixed into the video.</p></div>
 <div class="faq"><h2>TikTok download questions</h2>
 <details><summary>Can I paste a short TikTok share link?</summary><p>Yes. Drift accepts vm.tiktok.com, vt.tiktok.com and tiktok.com/t/ links. If the link has expired, open the post in your browser and copy its full address.</p></details>
 <details><summary>Which posts are supported?</summary><p>Use individual public videos you own or have permission to save. Profiles, photo slideshows, private posts and live streams are unsupported.</p></details>
 <details><summary>Why is only one resolution available?</summary><p>TikTok may provide a single playable stream for a post. Drift lists the available resolutions without enlarging the picture.</p></details></div>${more}`,
  ],

  [blog]: [
    "Drift blog — Audio and video guides",
    "Learn how to choose MP3 bitrates, compare MP4 resolutions and save vertical Shorts for offline playback.",
    `<div class="reading"><h1>The Drift <em>blog.</em></h1><p>Practical guides to video, sound and file sizes.</p></div><div class="stories">${cards}</div>`,
  ],
};
for (const [
  format,
  [title, desc, heading, steps, question, answer],
] of Object.entries(tools)) {
  pages["/youtube-to-" + format + "/"] = [
    title + " | Drift",
    desc,
    `<div id="guide" tabindex="-1"><h2>${heading}</h2><p>${steps}</p></div><div class="quality-guide"><h2>${question}</h2><p>${answer}</p></div>${more}`,
  ];
}
for (const p of posts) {
  pages[blog + p.slug + "/"] = [
    p.title + " | Drift",
    p.intro,
    `<div class="reading"><a href="/blog/">← Drift blog</a><h1>${p.title}</h1><p class="lead">${p.intro}</p>${p.body}<a class="cta" href="/youtube-to-${p.format}/">Open the ${p.format.toUpperCase()} downloader →</a></div>`,
  ];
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
  } else html = html.replace("</article>", more + "</article>");
  return html.replace("</body>", links + "</body>");
}
