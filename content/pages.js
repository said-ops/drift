import { editors } from "../client/src/editors.js";
import { editorCopy, youtubeCopy, socialCopy } from "./tool-copy.js";
import { formats } from "../client/src/formats.js";
import { homeSections, formatSection } from "./home.js";
const posts = [
  {
    slug: "instagram-reels-to-mp4",
    category: "Instagram",
    title: "How to download Instagram Reels as MP4 on your phone",
    intro:
      "Save a public Instagram Reel as an MP4, find the file on iPhone or Android and check that the video plays with sound.",
    platform: "Instagram",
    body: `<h2>Copy a link to one Reel</h2>
    <p>Open a Reel you own or have permission to save. Tap Share, then Copy link. A link to the creator’s Reels tab opens a collection, so check that you can see the individual clip playing before you copy.</p>
    <h2>Choose the right size for your screen</h2>
    <p>Paste the link into Drift and select Fetch video. Check the thumbnail and creator, then choose Video and MP4. For a full-screen portrait clip, 720p often means 720 pixels across and 1280 down. Choose a higher available resolution if you need to read small subtitles. See <a href="/blog/shorts-resolution/">how vertical resolution works</a> for examples.</p>
    <p>Tap Prepare MP4. When the button changes to Download MP4, tap it to save the file. If the preview says Silent video, the available clip has no audio track. Changing the resolution won’t add a soundtrack.</p>
    <h2>Where did the Reel go?</h2>
    <p>In Safari, open Downloads from the page menu and tap the magnifying glass beside the file to locate it in Files. To add a compatible clip to Photos, open the file and choose Share, then Save Video. In Chrome on Android, open the three-dot menu and select Downloads. Look for the title shown in Drift.</p>`,
  },
  {
    slug: "tiktok-to-mp3",
    category: "TikTok",
    title: "How to save TikTok audio as an MP3",
    intro:
      "Turn a TikTok video into an MP3 for offline listening. Learn what happens to voiceovers, background music and sound effects.",
    platform: "TikTok",
    body: `<h2>Start with the video page</h2>
    <p>Suppose you posted a guitar lesson and want to listen to the exercise during practice. Open your video, tap Share and copy its link. The spinning record opens a sound page that can list many other clips. Drift needs the specific video where you demonstrated the exercise.</p>
    <h2>Choose Audio and MP3</h2>
    <p>Paste the video link into Drift and select Fetch video. Check the title and duration. Choose Audio, select MP3 and try 192 kbps for a mix of speech and music. A 90-second clip at that rate takes roughly 2.2 MB. For a longer talk, compare the <a href="/blog/mp3-bitrate/">file sizes at each MP3 bitrate</a>.</p>
    <p>Choose Prepare MP3, then Download MP3 when the file is ready. Play the busiest part of the lesson to check whether you can hear each note.</p>
    <h2>Can I save just the background music?</h2>
    <p>The exported audio contains the mix from the clip. If you spoke over the guitar, both will be audible. For an instrumental practice track, export the guitar track from your original editing project. A higher MP3 bitrate cannot separate two sounds that were mixed together.</p>`,
  },
  {
    slug: "youtube-playlist-timestamp-links",
    category: "YouTube",
    title: "How to download one YouTube video from a playlist",
    intro:
      "Find the video ID in a YouTube playlist link, keep the right episode and see what happens when the URL includes a start time.",
    format: "mp4",
    body: `<h2>Open the episode you want</h2>
    <p>On the playlist page, start playing the individual video you have permission to save. Use Share and Copy link on the player. If you copy the playlist heading instead, you may get a collection URL with no video selected.</p>
    <h2>Which part of the URL matters?</h2>
    <p>Consider a watch link ending in <code>?v=kigP5YBeRBc&amp;list=PLexample&amp;index=3&amp;t=90s</code>. The value after <strong>v=</strong> identifies the video. The list and index describe its place in the queue. Drift can read the full link, so you can leave those extra fields in place.</p>
    <p>Paste the link and select Fetch video. Compare the title and duration with the episode before choosing a quality. If the playlist advanced while you were copying, go back to the episode and copy its own Share link.</p>
    <h2>Does the download start at 90 seconds?</h2>
    <p>The timestamp tells YouTube where to begin playback. Drift prepares the full video. To keep a short excerpt, open the saved MP4 in your editor, set the start to 1 minute 30 seconds and trim the end. If you only need the narration, compare <a href="/blog/mp3-vs-mp4/">MP3 and MP4</a> before preparing the file.</p>`,
  },
  {
    slug: "instagram-carousel-video",
    category: "Instagram",
    title: "How to download one video from an Instagram carousel",
    intro:
      "Use Instagram’s img_index link parameter to select a video slide in a carousel that mixes photos and clips.",
    platform: "Instagram",
    body: `<h2>Count slides from the first photo</h2>
    <p>Imagine your event recap contains a cover photo, a speech, a group picture and a dance clip. The dance clip is slide four, even though it’s only the second video. Instagram links can store that position in a field called <code>img_index</code>.</p>
    <h2>Check the copied address</h2>
    <p>Open the post in a browser, swipe to the dance clip and copy the address. Look for <code>img_index=4</code>. Some share menus copy the same address for every slide. On a full Instagram post URL ending in a slash, you can append <code>?img_index=4</code>. If there’s already a question mark, append <code>&amp;img_index=4</code> instead. Replace an existing index if one is present.</p>
    <h2>Verify the clip before saving</h2>
    <p>Paste the link into Drift and check the preview and duration. A photo slide has no video stream to export. If Instagram only exposes part of the carousel and the preview doesn’t match, use the original clip from your camera roll or request it from the creator.</p>
    <p>For a standalone Reel, skip the index and follow the <a href="/blog/instagram-reels-to-mp4/">mobile MP4 guide</a>.</p>`,
  },
  {
    slug: "tiktok-link-not-working",
    category: "TikTok",
    title: "Why won’t my TikTok link download?",
    intro:
      "Fix a TikTok short link that opens the app, points to a profile or fails to load a video preview in Drift.",
    platform: "TikTok",
    body: `<h2>Check where the short link opens</h2>
    <p>TikTok often shares addresses that start with vm.tiktok.com, vt.tiktok.com or tiktok.com/t/. Drift accepts these links. If one fails, open it in a browser. When the video appears, copy the full address with the creator’s handle and a numeric video ID after <code>/video/</code>.</p>
    <h2>Remove the second link</h2>
    <p>A message from a friend might include the creator’s profile and a clip in the same sentence. Paste only the video address so Drift can identify one post. A profile, a sound page and a photo slideshow each need different handling and cannot be used as a video link here.</p>
    <h2>Does the video play when signed out?</h2>
    <p>Open the address in a private browser window. If the creator removed the post or limited its audience, ask them for a copy. Even a publicly playable post can temporarily fail if TikTok limits requests from the download server. Try again later.</p>
    <h2>What if the preview already loaded?</h2>
    <p>If the prepared file expired, prepare it again and press Download within ten minutes. If you only need a voice recording, you can also <a href="/blog/tiktok-to-mp3/">save the clip’s audio as MP3</a>.</p>`,
  },
  {
    slug: "mp4-vs-webm-vs-mkv",
    category: "Video",
    title: "MP4 vs WebM vs MKV — which video format should you save?",
    intro:
      "Choose a video format for phone playback, browser publishing or desktop viewing and learn why the same resolution can produce different file sizes.",
    format: "mp4",
    body: `<h2>For a phone or a shared folder, try MP4 first</h2>
    <p>If you’re sending a family recording to several people, an MP4 containing H.264 video and AAC audio plays on a wide range of devices. Test a short clip on the oldest device you expect to use. An MP4 filename alone doesn’t tell you which codecs are inside.</p>
    <h2>For a website, test WebM in your target browsers</h2>
    <p>WebM can pair VP9 video with Opus audio. For a looping product demo, compare an MP4 and a WebM at the same dimensions. Check loading time on a mobile connection and inspect fine text during motion. If your visitors use a wide range of devices, offer an MP4 fallback.</p>
    <h2>For desktop playback, consider MKV</h2>
    <p>Matroska can hold several audio tracks and subtitles. A player such as VLC can open many combinations. Saving a clip as MKV won’t create subtitles or language tracks that were missing from the download.</p>
    <h2>Which file will be smallest?</h2>
    <p>Duration and average bitrate give a better estimate than the extension. At a combined 4 megabits per second, a two-minute clip takes about 60 MB. Halving the bitrate brings that to about 30 MB. For a lecture where the slides don’t matter, <a href="/blog/mp3-vs-mp4/">keeping only the audio</a> can save much more space.</p>`,
  },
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
    "YouTube to MP3 Converter, 320 kbps",
    "Convert public YouTube videos and Shorts to MP3 at 128, 192 or 320 kbps. Free online, no sign-up and nothing to install. Check the size first.",
    "How to save YouTube audio as MP3",
    "Choose Audio and MP3, paste a link and fetch the video. Pick a bitrate, then select Prepare MP3. When encoding finishes, select Download MP3 to save your audio.",
    "Which bitrate fits your recording?",
    "Try 128 kbps for speech, 192 kbps for mixed content or 320 kbps to reduce additional compression. A higher bitrate increases the file size and cannot restore missing detail.",
  ],
  webm: [
    "YouTube to WebM Converter Online",
    "Convert a public YouTube video or Short to WebM with VP9 video and Opus audio, for playback in modern browsers. Free online, no sign-up needed.",
    "How to save a WebM video",
    "Fetch your link, choose a resolution and select Prepare WebM. Keep the page open while Drift encodes the video. Click Download WebM when the file is ready.",
    "When should I choose WebM?",
    "WebM works well for playback in modern browsers. Drift converts the picture and sound, so preparation may take longer than MP4. Try a shorter clip first if you need to check player support.",
  ],
  mkv: [
    "YouTube to MKV Converter Online",
    "Save a public YouTube video as MKV, with the available picture and sound copied into a Matroska file and no second compression pass. Free online.",
    "How to save a Matroska video",
    "Paste your link and choose an available resolution. Select Prepare MKV to combine the picture and audio, then Download MKV.",
    "Does MKV change video quality?",
    "Drift copies the tracks into a Matroska container without another compression pass. The player needs to support both MKV and the codecs in the source. Try MP4 for devices with limited format support.",
  ],
  m4a: [
    "YouTube to M4A Converter, AAC Audio",
    "Extract audio from a public YouTube video or Short into an M4A file with AAC sound, for phone and desktop music players. Free, no sign-up needed.",
    "How to save M4A audio",
    "Fetch your video, select Prepare M4A and wait for the download button. Save the file to your music library.",
    "What is inside an M4A file?",
    "Drift uses AAC audio for M4A. If the available audio is already AAC, it can often be copied directly. M4A works in many phone and desktop music players.",
  ],
  opus: [
    "YouTube to Opus Converter Online",
    "Save speech or music from a public YouTube video as an Opus audio file, small for its quality in players that support it. Free online, no sign-up.",
    "How to save Opus audio",
    "Copy your video link and fetch it in Drift. Choose Prepare Opus and download the audio once it is ready.",
    "Will my player open Opus files?",
    "Many modern players support Opus, which is useful for speech and music. If you plan to listen on an older car stereo, check a short file first or choose MP3.",
  ],
  wav: [
    "YouTube to WAV Converter, PCM Audio",
    "Prepare uncompressed WAV audio from a public YouTube video for trimming, waveform editing, sampling or an audio project. Free online, no sign-up.",
    "How to save a WAV file",
    "Paste the video link, fetch it and choose Prepare WAV. Check your free space before downloading a long recording.",
    "Why are WAV files larger?",
    "Drift decodes audio to uncompressed PCM. At 48 kHz, a minute of 16-bit stereo uses about 11.5 MB. This makes editing straightforward but cannot recover detail lost during upload.",
  ],
  mp4: [
    "YouTube to MP4 and Shorts Downloader",
    "Download public YouTube videos and vertical Shorts as MP4 with sound, at a resolution the upload really offers. Free online, no sign-up or install.",
    "How to save a video as MP4",
    "Choose Video and MP4 and paste the link to a single video or Short. Fetch the video, compare available resolutions and select Prepare MP4. Click Download MP4 when the file is ready.",
    "Why do quality options vary?",
    "Available streams depend on the original upload and YouTube’s processing. Drift lists compatible MP4 options with audio. A separate audio track can take a little longer to combine with the picture.",
  ],
};
const cards = (items) =>
  items
    .map(
      (p) =>
        `<a class="story" href="/blog/${p.slug}/"><span>${p.category} ↗</span><h3>${p.title}</h3></a>`,
    )
    .join("");
// One footer for every page, derived from the editors, the YouTube formats
// and the blog posts, so a new tool or guide cannot be missing from it.
// It is written into the generated HTML, never rendered by JavaScript.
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
<p>Download public video and audio, read a transcript, then trim, compress or resize the file on your own device. Free, with no account and nothing to install.</p></div>
${column("Download", [
  ["/", "All platforms"],
  ["/tiktok-downloader/", "TikTok downloader"],
  ["/instagram-downloader/", "Instagram downloader"],
  ["/facebook-downloader/", "Facebook downloader"],
])}
${column(
  "YouTube formats",
  formats.map((f) => [
    "/youtube-to-" + f + "/",
    "YouTube to " + ({ webm: "WebM", opus: "Opus" }[f] || f.toUpperCase()),
  ]),
)}
${column("Edit video", editorLinksFor(["cut", "compress", "resize", "gif"]))}
${column("Audio and text", [
  ...editorLinksFor(["trim", "extract"]),
  ["/youtube-transcript/", "YouTube transcript"],
])}
${column("Drift", [
  ["/blog/", "Blog"],
  ["/#guide", "How it works"],
  ["/#editors-heading", "Editors"],
])}
</div>
<nav class="footer-guides" aria-label="Guides"><h2>Guides</h2><ul>${posts
  .map((p) => `<li><a href="/blog/${p.slug}/">${p.title}</a></li>`)
  .join("")}</ul></nav>
<p class="footer-legal">Only download and use content you own or have permission to use. Private and sign-in-walled videos are unsupported.</p>
</footer>`;
const more = `<div class="more"><h2>From the Drift blog</h2><div class="stories">${cards(posts.slice(0, 3))}</div></div>`;
const blog = "/blog/";
export const pages = {
  "/instagram-downloader/": [
    "Instagram Reels and Video Downloader | Drift",
    "Download public Instagram Reels, video posts and carousel clips as MP4, or save the sound as MP3. Free online with no login and nothing to install.",
    `<div id="guide" tabindex="-1"><h2>How to download Instagram Reels</h2><p>Open your Reel and tap Share, then Copy link. Paste the address above and select Fetch video. Check the creator and preview, choose MP4 and select Prepare MP4. When the file is ready, select Download MP4.</p></div>
 <div class="quality-guide"><h2>Instagram to MP3</h2><p>For a recording with speech or music, choose Audio and MP3. Select a bitrate and prepare the file. A silent post has no audio track to extract, so Drift offers video formats only.</p></div>
 ${socialCopy.instagram}
 <div class="faq"><h2>Instagram download questions</h2>
 <details><summary>Can I download one video from a carousel?</summary><p>Open the slide you want in a browser. Copy the address with its img_index parameter so Drift knows which slide to fetch. Without that parameter Drift requests the first slide. Photo slides are unsupported.</p></details>
 <details><summary>Why did a shared link fail?</summary><p>Shared links can expire or lead to a sign-in screen. Open the post in a browser and copy the full address containing /reel/ or /p/. If the post requires sign-in, Drift cannot fetch it.</p></details>
 <details><summary>Can I save Stories or private posts?</summary><p>Drift supports individual public video posts and Reels. Use media you own or have permission to save. Profiles, Stories and private posts are unsupported.</p></details></div>${more}`,
  ],

  "/tiktok-downloader/": [
    "TikTok Video and Audio Downloader | Drift",
    "Download public TikTok videos as MP4 with sound, or save the TikTok audio as MP3. Short share links work. Free online, no login and no app needed.",
    `<div id="guide" tabindex="-1"><h2>How to download a TikTok video</h2>
 <p>Open a public video in TikTok and choose Share → Copy link. Paste the link above and select Fetch video. Check the creator and preview, choose your format and select Prepare. When the file is ready, click Download.</p></div>
 <div class="quality-guide"><h2>Keep the video or save the sound</h2><p>Choose MP4 for a video that keeps its original orientation. For a voice recording or a clip you want to listen to offline, choose Audio. Drift extracts the sound from the post, including speech and effects mixed into the video.</p></div>
 ${socialCopy.tiktok}
 <div class="faq"><h2>TikTok download questions</h2>
 <details><summary>Can I paste a short TikTok share link?</summary><p>Yes. Drift accepts vm.tiktok.com, vt.tiktok.com and tiktok.com/t/ links. If the link has expired, open the post in your browser and copy its full address.</p></details>
 <details><summary>Which posts are supported?</summary><p>Use individual public videos you own or have permission to save. Profiles, photo slideshows, private posts and live streams are unsupported.</p></details>
 <details><summary>Why is only one resolution available?</summary><p>TikTok may provide a single playable stream for a post. Drift lists the available resolutions without enlarging the picture.</p></details></div>${more}`,
  ],

  "/facebook-downloader/": [
    "Facebook Video and Reels Downloader | Drift",
    "Save public Facebook videos and Reels as MP4, or extract the sound as MP3. Paste a Watch, Reel or fb.watch link, choose a format and save the file.",
    `<div id="guide" tabindex="-1"><h2>How to download a Facebook video</h2>
 <p>Open a public video or Reel and choose Share, then Copy link. Paste the link above and select Fetch video. Check the page name and preview, choose your format and select Prepare. When the file is ready, click Download.</p></div>
 <div class="quality-guide"><h2>Facebook to MP3</h2><p>For an interview, a talk or a clip you want to listen to, choose Audio and MP3, then a bitrate. Drift uses the video's own soundtrack. A silent video has no sound to extract, so only video formats are offered.</p></div>
 ${socialCopy.facebook}
 <div class="faq"><h2>Facebook download questions</h2>
 <details><summary>Which Facebook links work?</summary><p>Watch links, Reels, a page's individual video, a public video post, and share links such as fb.watch or facebook.com/share/v/. Profiles, photos, Stories, live streams and the ads library are unsupported.</p></details>
 <details><summary>Why did a public-looking video fail?</summary><p>Facebook asks many visitors to sign in, even for posts marked public. Open the link in a private browser window: if it asks you to log in there, Drift cannot fetch it either. Drift never asks for your Facebook login or cookies.</p></details>
 <details><summary>Why are there only two qualities?</summary><p>Some videos are only offered as a standard and a high definition file, without a full list of resolutions. Drift lists what Facebook provides for that video and never enlarges the picture.</p></details></div>${more}`,
  ],

  "/youtube-transcript/": [
    "YouTube Transcript Generator, Free | Drift",
    "Get the transcript of a public YouTube video or Short from its captions. Copy the text or download subtitles as TXT, SRT or VTT. Free, no sign-up.",
    `<div id="guide" tabindex="-1"><h2>How to get a YouTube transcript</h2><p>Copy the link to a public video or Short, paste it above and select Get transcript. Drift reads the caption tracks YouTube lists for that video and shows them as lines with timestamps. Select a timestamp to open the video at that moment, copy the whole transcript, or save it as TXT for reading, or SRT or VTT subtitles for a player or editor.</p></div>
 <div class="quality-guide"><h2>Subtitles, auto captions and translations</h2><p>The track list keeps three things separate, because they are not equally trustworthy. Subtitles written by a person come first. Auto captions are YouTube's speech recognition in the video's own language, useful and often wrong about names, numbers and quiet speech. Machine translated tracks are that recognition translated again, so errors stack.</p><p>Drift does not recognise speech itself and never asks for your YouTube login. If YouTube has no captions for a video, there is no transcript here. A lecture you saved can still be <a href="/youtube-to-mp3/">kept as MP3</a>, and a clip can be <a href="/video-trimmer/">trimmed in your browser</a>.</p></div>
 <div class="faq"><h2>YouTube transcript questions</h2>
 <details><summary>Why does this video have no transcript?</summary><p>YouTube has no captions for it, or captions were turned off. New uploads can also take a while to get auto captions. Drift reads caption tracks only, so it cannot invent text from the sound.</p></details>
 <details><summary>How accurate are auto captions?</summary><p>Good enough to search and skim, not good enough to quote without checking. Names, numbers, accents and speech over music are where they fail. Manual subtitles, when a video has them, are the ones to trust.</p></details>
 <details><summary>Can I get subtitles in another language?</summary><p>Yes when YouTube offers them. Written subtitle languages are listed first, then the auto captions, then machine translations of those auto captions, labelled as translations.</p></details>
 <details><summary>What about music, Shorts and live streams?</summary><p>Public Shorts work when they have captions. A music video may hold only a [Music] line or written lyrics. Live and upcoming streams are refused, because their captions usually settle after the stream ends.</p></details>
 <details><summary>Which file should I download?</summary><p>TXT for notes and documents, with timestamps or without. SRT for most players and editors. VTT for the web. Only use transcripts of content you own or have permission to use.</p></details></div>${more}`,
  ],

  [blog]: [
    "Drift blog — Audio and video guides",
    "Learn to save Instagram Reels, troubleshoot TikTok links, select one YouTube video and choose audio and video formats.",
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
    `<div id="guide" tabindex="-1"><h2>How it works</h2><p>Choose a file from your device, adjust the settings and start the export. Preview the result and select Download to save your copy.</p></div><div class="quality-guide"><h2>${tool.title} tips</h2><p>${tool.guide}</p></div>${copy.body}<details><summary>Where does my file go?</summary><p>Your file stays in this tab. Drift downloads the processing engine on first use (about 10 MB compressed). Save the result before leaving the page. For limited device memory, try shorter clips.</p></details>${editorLinks(tool)}`,
  ];
}
for (const [
  format,
  [title, desc, heading, steps, question, answer],
] of Object.entries(tools)) {
  pages["/youtube-to-" + format + "/"] = [
    title + " | Drift",
    desc,
    `<div id="guide" tabindex="-1"><h2>${heading}</h2><p>${steps}</p></div><div class="quality-guide"><h2>${question}</h2><p>${answer}</p></div>${youtubeCopy[format] || ""}${more}`,
  ];
}
for (const p of posts) {
  pages[blog + p.slug + "/"] = [
    p.title + " | Drift",
    p.intro,
    `<div class="reading"><a href="/blog/">← Drift blog</a><h1>${p.title}</h1><p class="lead">${p.intro}</p>${p.body}<a class="cta" href="${p.platform ? "/" + p.platform.toLowerCase() + "-downloader/" : "/youtube-to-" + p.format + "/"}">Open the ${p.platform || p.format.toUpperCase()} downloader →</a></div>`,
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
    ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions }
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
      .replace("<!-- drift-formats -->", formatSection)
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
  const faq =
    !path.startsWith(blog) && faqData(page ? page[2] : html);
  if (faq)
    html = html.replace(
      "</head>",
      `<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, "\\u003c")}</script></head>`,
    );
  return html.replace("</body>", footer + "</body>");
}
