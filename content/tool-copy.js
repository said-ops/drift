// Search-facing copy for the tool pages. Related words people really use
// (cut, clip, cutter, converter, no upload) belong here only when the tool
// actually does that job. Limits come from the editors themselves: a 100 MB
// playable file, the real presets, and no target file size anywhere.
export const editorCopy = {
  cut: {
    title: "Video Trimmer and Cutter Online, Free | Drift",
    desc: "Cut a clip from a video online for free. Trim the start and end on a filmstrip, preview the cut and save an MP4. No upload, no watermark, no sign-up.",
    body: `<div class="quality-guide"><h2>Cut, clip or shorten a video</h2><p>Trimmer, cutter and clip maker usually mean the same job: keep one part of a recording and leave the rest behind. Drift keeps a single interval, so it suits trimming the dead air off a screen recording, clipping the best moment from a match, or shortening a video before you send it. Letting go of a handle plays the selected clip from its start on a loop, so the cut can be judged as it repeats. It does not join several clips, split a file into pieces or remove a section from the middle.</p><p>The export is an MP4 at the original frame size, with the sound when the source has any. Compact, Balanced and High trade file size against detail, and an optional fade softens the first and last moment. To make the finished clip vertical, open the <a href="/video-resizer/">video resizer</a> next. To shrink it further, use the <a href="/video-compressor/">video compressor</a>.</p></div>
 <div class="faq"><h2>Video cutter questions</h2>
 <details><summary>How do I trim a video without uploading it?</summary><p>Choose a video your browser can play, up to 100 MB, and drag the handles on the filmstrip. Cutting happens in this tab, so the file is never uploaded and no account is needed.</p></details>
 <details><summary>Can I cut out the middle or merge clips?</summary><p>No. Drift exports one continuous clip between a start and an end. Export each part separately if you need several, then join them in an editor that has a timeline.</p></details>
 <details><summary>Does trimming reduce quality?</summary><p>The picture is encoded again, so High keeps the most detail and Compact makes the smallest file. The frame size stays the same and Drift adds no watermark.</p></details></div>`,
  },
  compress: {
    title: "Video Compressor Online Free, No Upload | Drift",
    desc: "Reduce a video file size for Discord, WhatsApp or email. Compare Smaller, Balanced and Sharper, check the estimated size, no upload or watermark.",
    body: `<div class="quality-guide"><h2>Make a video smaller for Discord, WhatsApp or email</h2><p>Chat apps and mailboxes reject files over their upload limit, and those limits change. Drift does not take an exact target in megabytes. Instead each level shows its frame size and an estimated result before you export, so you can compare that estimate with the limit you are trying to meet.</p><p>Smaller caps the long edge at 854 pixels, Balanced at 1280 and Sharper at 1920. Smaller and Balanced also cap the frame rate at 30 fps. A long recording may still be too big at every level. <a href="/video-trimmer/">Trimming the video</a> first usually saves more than squeezing the picture harder.</p></div>
 <div class="faq"><h2>Video compressor questions</h2>
 <details><summary>Can I compress a video to an exact size in MB?</summary><p>No. There is no target-size box. Pick a level, read the estimated size, export, and check the finished file. The real size varies with the encoder and the audio track.</p></details>
 <details><summary>Why did my compressed video get bigger?</summary><p>A clip that was already compressed hard can grow when encoded again. Drift says so after the export. Try Smaller, or keep the original if it already fits.</p></details>
 <details><summary>Is my video uploaded to a server?</summary><p>No. Compression runs in your browser on a playable file up to 100 MB, with no sign-up and no watermark on the MP4.</p></details></div>`,
  },
  extract: {
    title: "MP4 to MP3 Converter Online, Free | Drift",
    desc: "Extract audio from a video and convert it to MP3 at 128, 192 or 320 kbps. Free in your browser, with no upload, no sign-up and nothing to install.",
    body: `<div class="quality-guide"><h2>Extract the audio, keep only the sound</h2><p>A video to MP3 converter drops the picture and writes the soundtrack as a listening file. That is the right tool for a lecture, an interview, a rehearsal or a screen recording where nobody needs the screen. Drift converts the whole first audio track of a playable video up to 100 MB.</p><p>Want one song or one answer rather than the full recording? Convert first, then cut the part you need in the <a href="/audio-trimmer/">audio trimmer and MP3 cutter</a>. If your starting point is a link rather than a file, the <a href="/youtube-to-mp3/">YouTube to MP3</a> page handles public videos.</p></div>
 <div class="faq"><h2>MP4 to MP3 questions</h2>
 <details><summary>Which MP3 bitrate should I choose?</summary><p>128 kbps for speech, 192 kbps for most listening, 320 kbps to add as little extra compression as MP3 allows. A higher rate cannot restore detail the video never had.</p></details>
 <details><summary>Can I convert MOV or WebM video to MP3?</summary><p>If your browser can play the file, Drift can usually read its soundtrack. MP4 and WebM are the safest bets. A silent video has no audio track to extract.</p></details>
 <details><summary>Do I need to install a converter?</summary><p>No. The conversion runs in this tab and the video stays on your device.</p></details></div>`,
  },
  gif: {
    title: "Video to GIF Maker Online, Free | Drift",
    desc: "Make a looping animated GIF from an MP4 or other playable video. Trim up to 10 seconds, pick width and frame rate. No upload, watermark or sign-up.",
    body: `<div class="quality-guide"><h2>An MP4 to GIF converter for chat and docs</h2><p>GIFs earn their place where video will not autoplay: a chat thread, a README, a help page or an email. Pick the moment, and Drift writes a silent animation that loops forever. There is no text, caption or sticker editor here, just the clip itself.</p><p>Size grows fast. Ten seconds at 480 pixels wide and 16 frames per second is a heavy file, while three seconds at 320 pixels and 12 fps stays friendly. If the moment needs sound, it is not a GIF job. <a href="/video-trimmer/">Cut an MP4 clip</a> instead.</p></div>
 <div class="faq"><h2>GIF maker questions</h2>
 <details><summary>How long can the GIF be?</summary><p>Up to 10 seconds from a playable video of 100 MB or less. Widths are 240, 320 or 480 pixels, at 8, 12 or 16 frames per second.</p></details>
 <details><summary>Why does my GIF look banded or grainy?</summary><p>GIF holds at most 256 colours, so skies and shadows can show bands. A shorter clip with less camera movement usually looks cleaner and weighs less.</p></details>
 <details><summary>Is there a watermark on the GIF?</summary><p>No watermark, no sign-up and no upload. The video is read and encoded in your browser.</p></details></div>`,
  },
  trim: {
    title: "Audio Trimmer and MP3 Cutter Online | Drift",
    desc: "Cut MP3 and other audio on a waveform, hear the interval loop, add a fade and save the excerpt. A free MP3 cutter with no upload and no sign-up.",
    body: `<div class="quality-guide"><h2>An MP3 cutter you can hear while you work</h2><p>Trimming audio blind is how you lose the first word. Drag a handle here and the selection plays from its start on a loop when you let go, so a ringtone, a sample, a voice note or the chorus of a song can be judged as it repeats.</p><p>The excerpt saves as MP3 at 128, 192 or 320 kbps, with an optional fade in and out. An MP3 ringtone works on Android. An iPhone ringtone needs an M4R file, which Drift does not make, so you would still need a converter or GarageBand for that last step.</p></div>
 <div class="faq"><h2>Audio cutter questions</h2>
 <details><summary>How do I make a ringtone from a song?</summary><p>Open the recording, drag the waveform handles around the part you want, and listen to the loop before exporting. Short excerpts with a fade rarely startle anyone. Only use music you have the rights to use.</p></details>
 <details><summary>Can I cut a piece out of the middle?</summary><p>Drift keeps one continuous interval. It does not delete a section and join the ends, and it does not merge several files.</p></details>
 <details><summary>What audio files can I trim?</summary><p>A playable audio file up to 100 MB, such as MP3, M4A, WAV or Ogg where your browser supports it. The result is always MP3 and the original stays untouched.</p></details></div>`,
  },
  resize: {
    title: "Video Resizer for TikTok and Reels | Drift",
    desc: "Change a video aspect ratio to 9:16, 1:1 or 16:9 for TikTok, Reels, Shorts or square posts. Fit or crop in your browser, no upload or watermark.",
    body: `<div class="quality-guide"><h2>Aspect ratios for TikTok, Reels and Shorts</h2><p>Vertical feeds want 9:16, square posts want 1:1 and a normal player wants 16:9. Drift offers exactly those three canvases: 720 by 1280 vertical, 1080 by 1080 square and 1280 by 720 widescreen. There is no 4:5, no custom size and no 1080 by 1920 export, so check that 720 wide is enough for your post.</p><p>Fit keeps the whole picture with black bars. Fill crops the centre to cover the frame, which is where captions and faces at the edge get lost. The crop does not follow anyone, so preview the edges. <a href="/video-trimmer/">Trim the clip</a> first if only part of it belongs in the post.</p></div>
 <div class="faq"><h2>Video resizer questions</h2>
 <details><summary>How do I make a horizontal video vertical?</summary><p>Choose 9:16, then Fit to keep everything with black bars or Fill to crop the centre. A wide group shot rarely survives a centre crop, so look at the preview before exporting.</p></details>
 <details><summary>Does resizing make the file smaller?</summary><p>Not reliably. Resizing changes the shape and encodes the picture again. For a smaller file in the same shape, use the video compressor.</p></details>
 <details><summary>Is the video uploaded?</summary><p>No. A playable file up to 100 MB is reframed in your browser, with no sign-up and no watermark.</p></details></div>`,
  },
};

// Extra sections for the generated YouTube format pages.
export const youtubeCopy = {
  mp3: `<div class="quality-guide"><h2>YouTube to MP3, Shorts included</h2><p>Watch pages, youtu.be links, Shorts, embeds and YouTube Music links all point at one video, and Drift reads the video out of a playlist or timestamp link too. The MP3 is the full soundtrack at 128, 192 or 320 kbps, for offline listening in a music player or car stereo. Nothing to install and no account to make.</p><p>320 kbps is a ceiling, not a promise. YouTube already compressed the audio, so the highest rate only avoids adding much more damage. To keep one part of the recording, open the saved file in the <a href="/audio-trimmer/">MP3 cutter</a>.</p></div>
 <div class="faq"><h2>YouTube MP3 converter questions</h2>
 <details><summary>Can I convert a YouTube Short to MP3?</summary><p>Yes, if the Short is public and has sound. Paste its own Share link rather than a channel or playlist page.</p></details>
 <details><summary>Why is there no 320 kbps detail in my file?</summary><p>The bitrate describes the MP3 you saved, not the stream YouTube served. A thin phone recording stays thin at every setting.</p></details>
 <details><summary>Which videos cannot be converted?</summary><p>Private, members-only, age-restricted and live videos, and anything that needs a sign-in. Use media you own or have permission to save.</p></details></div>`,
  mp4: `<div class="quality-guide"><h2>A Shorts downloader that keeps the shape</h2><p>A vertical Short stays vertical, with its sound joined to the picture in one MP4. Quality is labelled by the shorter edge, so 720p on a Short usually means 720 by 1280. Drift lists the resolutions the upload really offers and never enlarges a small source to dress it up as HD.</p><p>After saving, <a href="/video-trimmer/">cut a clip</a>, <a href="/video-compressor/">compress it for chat</a> or <a href="/video-to-gif/">turn a moment into a GIF</a>, all on your own device.</p></div>
 <div class="faq"><h2>YouTube MP4 downloader questions</h2>
 <details><summary>Does the MP4 include sound?</summary><p>Yes when the video has an audio track. Higher resolutions often arrive as separate picture and sound, and Drift combines them before you download.</p></details>
 <details><summary>Why is a resolution missing?</summary><p>It depends on the original upload and what YouTube has processed. A new video may gain options later. Drift shows compatible MP4 streams only.</p></details>
 <details><summary>Can I download a whole playlist?</summary><p>No. Open the one video you want and copy its link. A timestamp is ignored, so the full video is prepared.</p></details></div>`,
  webm: `<div class="faq"><h2>YouTube to WebM questions</h2>
 <details><summary>WebM or MP4 for a website?</summary><p>WebM with VP9 and Opus can be smaller in modern browsers. Keep an MP4 fallback for older devices, and compare both at the same size before publishing.</p></details>
 <details><summary>Why does WebM take longer?</summary><p>Drift encodes the picture again instead of copying it. Shorter clips and lower resolutions finish sooner.</p></details></div>`,
  mkv: `<div class="faq"><h2>YouTube to MKV questions</h2>
 <details><summary>Will MKV play on my phone or TV?</summary><p>Maybe not. Matroska is at home in desktop players such as VLC. Choose MP4 when the file has to play everywhere.</p></details>
 <details><summary>Does MKV add subtitles or extra languages?</summary><p>No. Drift puts the available picture and sound in an MKV container. Tracks that were not in the download do not appear.</p></details></div>`,
  m4a: `<div class="faq"><h2>YouTube to M4A questions</h2>
 <details><summary>M4A or MP3?</summary><p>M4A carries AAC audio and suits Apple and many Android music players. MP3 still wins in old car stereos and simple players.</p></details>
 <details><summary>Can I trim the audio afterwards?</summary><p>Yes. Open the saved file in the audio trimmer and export the part you want as MP3.</p></details></div>`,
  opus: `<div class="faq"><h2>YouTube to Opus questions</h2>
 <details><summary>What is Opus good for?</summary><p>Speech and music at modest file sizes, in players and browsers that support it. Check a short file before saving a long lecture.</p></details>
 <details><summary>Why will my player not open it?</summary><p>Older hardware often knows MP3 and AAC only. Save MP3 or M4A for those devices.</p></details></div>`,
  wav: `<div class="faq"><h2>YouTube to WAV questions</h2>
 <details><summary>Is WAV higher quality than the video?</summary><p>No. WAV is uncompressed PCM decoded from a compressed stream. It is handy for editing, not a way to recover lost detail.</p></details>
 <details><summary>When is WAV worth the space?</summary><p>When the audio is going into an editor, a sampler or a project that will process it again. For listening, MP3 or M4A is far smaller.</p></details></div>`,
};

// Added sections for the three social downloaders.
export const socialCopy = {
  instagram: `<div class="quality-guide"><h2>Reels, video posts and carousels, no login</h2><p>Drift never asks for your Instagram password and there is nothing to install. Paste a public /reel/ or /p/ link, keep the vertical shape as MP4, or take only the sound as MP3. Resolutions are the ones Instagram serves for that post, never enlarged.</p><p>Once the file is yours, <a href="/video-trimmer/">trim the clip</a>, <a href="/video-to-gif/">make a GIF</a> or <a href="/audio-trimmer/">cut the audio</a> in your browser.</p></div>`,
  tiktok: `<div class="quality-guide"><h2>TikTok to MP4 or MP3, sound included</h2><p>Choose MP4 to keep the vertical video with its voice, music and effects, or Audio to save that same mix as an MP3 for offline listening. The MP3 is the sound of the post, not the clean backing track from a sound page.</p><p>About watermarks, plainly: Drift adds none, and it cannot remove one that is already burned into the file TikTok serves. Any page promising a clean copy of every video is guessing.</p></div>`,
  facebook: `<div class="quality-guide"><h2>FB video downloader for Watch and Reels</h2><p>Public Watch videos, Facebook Reels, a page's individual video and fb.watch share links all work the same way: paste, fetch, pick a quality, save the MP4 with sound or the audio as MP3. No login, no cookies, no extension to install.</p><p>HD means whatever that video really offers. Some posts list a full set of resolutions, others only a standard and a high definition file. Drift shows the real options and never upscales.</p></div>`,
};
