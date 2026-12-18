import { editors } from "../client/src/editors.js";

// Homepage sections below the downloaders. Editor cards are derived from
// the editors themselves, so a new tool cannot be missing here. The detail
// line is the real limit of each tool, not a slogan: no target file size,
// no 1080 by 1920, no M4R.
const detail = {
  cut: "One continuous clip as MP4, at the original frame size, with the sound when there is any.",
  compress:
    "Smaller, Balanced and Sharper levels with an estimated size. There is no exact target in megabytes.",
  extract: "The whole soundtrack at 128, 192 or 320 kbps. A silent video has nothing to extract.",
  gif: "Up to 10 seconds, 240 to 480 pixels wide. Silent, looping, no text or stickers.",
  trim: "Hear the interval loop while you judge the cut, then save MP3. An iPhone ringtone still needs M4R, which Drift does not make.",
  resize:
    "9:16 at 720 by 1280, 1:1 at 1080 by 1080, or 16:9 at 1280 by 720. Fit with black bars, or crop the centre.",
};

export const homeSections = `<section class="home-section" aria-labelledby="editors-heading">
<h2 id="editors-heading">Trim, cut and compress video on your device</h2>
<p class="section-lead">Six free editors that run in this tab. A playable file up to 100 MB stays on your device: no upload, no watermark and no sign-up. The processing engine downloads on first use, then your own phone or computer does the work.</p>
<div class="tool-grid">${editors
  .map(
    (t) =>
      `<a href="${t.path}"><span>On your device</span><h3>${t.title}</h3><p>${t.intro}</p><p>${detail[t.id] || ""}</p><strong>Open ${t.title} →</strong></a>`,
  )
  .join("")}</div>
<div class="transcript-callout"><div><h3>Only need the words?</h3><p>The YouTube transcript tool reads a public video's captions, keeps subtitles written by a person separate from auto captions and machine translations, and saves the text as TXT, SRT or VTT. No captions on the video means no transcript. Drift does not recognise speech itself.</p></div><a href="/youtube-transcript/">Get a YouTube transcript →</a></div>
</section>
<section class="home-section" aria-labelledby="workflows-heading">
<h2 id="workflows-heading">Download it, then finish the job</h2>
<p class="section-lead">Most files need one more step after they land. These are the paths people actually take through Drift.</p>
<div class="workflow-grid">
<div><h3>A clip that fits in chat</h3><p>Save a public video as <a href="/youtube-to-mp4/">MP4</a>, <a href="/video-trimmer/">trim the part you mean</a>, then <a href="/video-compressor/">compress it for Discord, WhatsApp or email</a> and check the estimated size against the limit you are trying to meet.</p></div>
<div><h3>A vertical post</h3><p>Cut the moment first, then open the <a href="/video-resizer/">video resizer</a> and choose 9:16 for TikTok, Reels or Shorts. Preview the edges: a centre crop is where captions and faces get lost.</p></div>
<div><h3>A ringtone or a sample</h3><p>Turn a video into sound with <a href="/mp4-to-mp3/">MP4 to MP3</a>, or start from a link on the <a href="/youtube-to-mp3/">YouTube to MP3</a> page. Then cut the chorus on the waveform in the <a href="/audio-trimmer/">audio trimmer and MP3 cutter</a> and listen to it loop.</p></div>
<div><h3>Notes from a lecture</h3><p>Read the <a href="/youtube-transcript/">transcript</a> with timestamps, save the talk as <a href="/youtube-to-mp3/">MP3</a> for the train, and turn one diagram or reaction into a <a href="/video-to-gif/">looping GIF</a> for your notes.</p></div>
</div>
</section>
<div class="quality-guide home-section"><h2>What stays on your device, and what does not</h2>
<p>Honesty is easier than a privacy slogan. The six editors never upload your file. Trimming, compressing, resizing, GIF making and audio cutting all happen in your browser, which is also why a long export depends on your device and why files stop at 100 MB.</p>
<p>The downloaders and the transcript tool work differently. A public link has to be fetched, so Drift's server reads that link, prepares the file or the captions, and holds a download for about 10 minutes. There are no accounts, and Drift never asks for your YouTube, TikTok, Instagram or Facebook login or cookies. Private, members-only and sign-in-walled videos stay where they are.</p></div>`;

export const formatSection = `<section class="home-section" aria-labelledby="formats-heading">
<h2 id="formats-heading">MP4, WebM, MKV, MP3 and the rest</h2>
<p class="section-lead">Pick by where the file has to play, not by which name sounds best. No format restores detail the upload never had.</p>
<dl class="format-list">
<dt><a href="/youtube-to-mp4/">MP4</a></dt><dd>The safe default for phones, TVs, editors and chat.</dd>
<dt><a href="/youtube-to-webm/">WebM</a></dt><dd>VP9 and Opus, often smaller on a website, slower to encode.</dd>
<dt><a href="/youtube-to-mkv/">MKV</a></dt><dd>At home in desktop players such as VLC, less welcome on phones.</dd>
<dt><a href="/youtube-to-mp3/">MP3</a></dt><dd>Audio that plays almost anywhere, at 128, 192 or 320 kbps.</dd>
<dt><a href="/youtube-to-m4a/">M4A</a></dt><dd>AAC audio for Apple devices and most modern players.</dd>
<dt><a href="/youtube-to-opus/">Opus</a></dt><dd>Small, clear speech and music where the player supports it.</dd>
<dt><a href="/youtube-to-wav/">WAV</a></dt><dd>Uncompressed and large, for trimming or mixing, not for sharing.</dd>
</dl>
<p>Still torn? The blog compares <a href="/blog/mp4-vs-webm-vs-mkv/">MP4, WebM and MKV</a> and works through <a href="/blog/mp3-bitrate/">MP3 bitrates</a> with real file sizes.</p>
</section>`;
