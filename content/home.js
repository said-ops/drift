// Homepage sections below the tool cards. Limits are stated as they are:
// no target file size, no 1080 by 1920, no M4R, and a playable file up to
// 500 MB because the visitor's own device does the encoding.
export const homeSections = `<section class="home-section" aria-labelledby="workflows-heading">
<h2 id="workflows-heading">One file, a few small jobs</h2>
<p class="section-lead">Most recordings need more than one step. These are the paths people actually take through Drift, and the file stays on your device for every editor step.</p>
<div class="workflow-grid">
<div><h3>A clip that fits in chat</h3><p><a href="/video-trimmer/">Trim the part you mean</a> first, then <a href="/video-compressor/">compress it for Discord, WhatsApp or email</a> and check the estimated size against the limit you are trying to meet. Cutting a long video down usually saves more than squeezing the picture harder.</p></div>
<div><h3>A vertical post</h3><p>Cut the moment first, then open the <a href="/video-resizer/">video resizer</a> and choose 9:16 for TikTok, Reels or Shorts. Preview the edges: a centre crop is where captions and faces get lost.</p></div>
<div><h3>A ringtone or a sample</h3><p>Turn a video of your own into sound with <a href="/mp4-to-mp3/">MP4 to MP3</a>, then cut the chorus on the waveform in the <a href="/audio-trimmer/">audio trimmer and MP3 cutter</a> and listen to it loop before you save it.</p></div>
<div><h3>Several clips, one file</h3><p><a href="/video-trimmer/">Trim each clip</a> to the part that matters, then <a href="/video-merge/">merge them in order</a>. The first clip sets the frame, so put the shape you want first. Too long instead? <a href="/video-split/">Split it into equal parts</a>.</p></div>
<div><h3>Notes from a lecture</h3><p>Read the <a href="/youtube-transcript/">transcript</a> with timestamps, save it as TXT for your notes, and turn one diagram or reaction from your own recording into a <a href="/video-to-gif/">looping GIF</a>.</p></div>
</div>
</section>
<div class="quality-guide home-section"><h2>Your file never leaves your device</h2>
<p>The eighteen tools never upload your file. Trimming, merging, splitting, compressing, converting, resizing, GIF making, photo compressing, converting, watermarking, filtering and blurring, image PDFs, colour picking and audio cutting all happen in your browser, which is also why a long export depends on your phone or computer and why files stop at 500 MB. The processing engine downloads on first use, about 10 MB compressed. After that, your recording is nobody's business but yours.</p>
<p>The transcript tool is the one exception, and it holds no file of yours. Drift's server reads the caption tracks of the public YouTube link you paste and sends the text back. There are no accounts anywhere on Drift, and nothing asks for your login or cookies.</p></div>`;

export const exportSection = `<section class="home-section" aria-labelledby="exports-heading">
<h2 id="exports-heading">What you save at the end</h2>
<p class="section-lead">Few formats, on purpose. Each tool writes the file that plays in the most places, with no Drift watermark added.</p>
<dl class="format-list">
<dt>MP4</dt><dd>Trimmed, merged, split, compressed, resized and speed changed video, with the sound when the source has any. The safe default for phones, TVs, editors and chat.</dd>
<dt>MOV, MKV, WebM</dt><dd>From the <a href="/video-converter/">video converter</a>. MOV for Apple editors, MKV for desktop players, WebM for a website, slow to encode where the browser has no native VP8 encoder.</dd>
<dt>MP3</dt><dd>Audio cut from a recording, or the soundtrack of a video, at 128, 192 or 320 kbps.</dd>
<dt>GIF</dt><dd>A silent looping animation up to 20 seconds, for chat, a README or a help page.</dd>
<dt>JPEG, PNG, WebP</dt><dd>Cropped, compressed, converted, watermarked, filtered and blurred photos, with location and camera metadata removed. AVIF too, where the browser really encodes it.</dd>
<dt>PDF</dt><dd>Images a page each, A4, Letter or fitted, built in the tab. Photos inside, so text is not searchable.</dd>
<dt>TXT, SRT, VTT</dt><dd>A transcript for reading, or subtitles for a player, an editor or the web.</dd>
</dl>
<p>Choosing between them? The blog compares <a href="/blog/mp3-vs-mp4/">MP3 and MP4</a>, works through <a href="/blog/mp3-bitrate/">MP3 bitrates</a> with real file sizes, and explains <a href="/blog/mp4-vs-webm-vs-mkv/">MP4, WebM and MKV</a> without pretending one extension is magic.</p>
</section>`;
