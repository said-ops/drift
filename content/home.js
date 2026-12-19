// Homepage sections below the tool cards. Limits are stated as they are:
// no target file size, no 1080 by 1920, no M4R, and a playable file up to
// 500 MB because the visitor's own device does the encoding.
export const homeSections = `<section class="home-section" aria-labelledby="workflows-heading">
<h2 id="workflows-heading">One file, a few small jobs</h2>
<p class="section-lead">Most files need more than one step. These are the paths people actually take through Drift, and the file stays on your device for every step of every one. There is no server step.</p>
<div class="route-map">
<div class="route">
<svg class="route-line" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 30 C70 6 125 6 190 30 C285 54 365 54 460 30 C575 4 665 4 775 30"/></svg>
<span class="route-file" aria-hidden="true">MP4</span>
<ol>
<li class="stop start"><i aria-hidden="true"></i><b>Your recording</b><span>Long, and too big to send.</span></li>
<li class="stop meet"><i aria-hidden="true"></i><a href="/video-trimmer/">Trim the part you mean</a><span>Cutting a long video down usually saves more than squeezing the picture harder.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/video-compressor/">Compress it for Discord, WhatsApp or email</a><span>Check the estimated size against the limit you are trying to meet.</span></li>
<li class="stop end"><i aria-hidden="true"></i><h3>A clip that fits in chat</h3></li>
</ol>
</div>
<div class="route">
<svg class="route-line" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 30 C70 54 125 54 190 30 C285 6 365 6 460 30 C575 56 665 56 775 30"/></svg>
<span class="route-file" aria-hidden="true">MP4</span>
<ol>
<li class="stop start"><i aria-hidden="true"></i><b>Your recording</b><span>One moment worth posting.</span></li>
<li class="stop meet"><i aria-hidden="true"></i><a href="/video-trimmer/">Trim the moment first</a><span>Keep the seconds people will actually watch.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/video-resizer/">Video resizer, 9:16</a><span>For TikTok, Reels or Shorts. Preview the edges: a centre crop is where captions and faces get lost.</span></li>
<li class="stop end"><i aria-hidden="true"></i><h3>A vertical post</h3></li>
</ol>
</div>
<div class="route">
<svg class="route-line" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 30 C70 10 125 10 190 30 C285 50 365 50 460 30 C575 8 665 8 775 30"/></svg>
<span class="route-file" aria-hidden="true">MP4</span>
<ol>
<li class="stop start"><i aria-hidden="true"></i><b>A video of your own</b><span>The song is in there somewhere.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/mp4-to-mp3/">MP4 to MP3</a><span>Turn it into sound, nothing else.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/audio-trimmer/">Audio trimmer and MP3 cutter</a><span>Cut the chorus on the waveform, and listen to it loop before you save it.</span></li>
<li class="stop end"><i aria-hidden="true"></i><h3>A ringtone or a sample</h3></li>
</ol>
</div>
<div class="route">
<svg class="route-line" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 30 C70 52 125 52 190 30 C285 8 365 8 460 30 C575 54 665 54 775 30"/></svg>
<span class="route-file" aria-hidden="true">Clips</span>
<ol>
<li class="stop start"><i aria-hidden="true"></i><b>Several clips</b><span>Or one that runs too long.</span></li>
<li class="stop meet"><i aria-hidden="true"></i><a href="/video-trimmer/">Trim each clip</a><span>To the part that matters, one by one.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/video-merge/">Merge them in order</a><span>The first clip sets the frame, so put the shape you want first. Too long instead? <a href="/video-split/">Split it into equal parts</a>.</span></li>
<li class="stop end"><i aria-hidden="true"></i><h3>One file</h3></li>
</ol>
</div>
<div class="route">
<svg class="route-line" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 30 C70 8 125 8 190 30 C285 52 365 52 460 30 C575 6 665 6 775 30"/></svg>
<span class="route-file" aria-hidden="true">Photo</span>
<ol>
<li class="stop start"><i aria-hidden="true"></i><b>A document someone asked for</b><span>An ID, a receipt, a screenshot.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/blur-image/">Blur what they do not need</a><span>Faces, plates and document lines, baked into the pixels, with location and camera metadata removed.</span></li>
<li class="stop"><i aria-hidden="true"></i><a href="/image-to-pdf/">Turn it into one PDF</a><span>A page each, in your order, A4, Letter or fitted to the picture.</span></li>
<li class="stop end"><i aria-hidden="true"></i><h3>One PDF, private lines hidden</h3></li>
</ol>
</div>
<p class="route-legend"><i class="legend-stop" aria-hidden="true"></i> a tool <i class="legend-meet" aria-hidden="true"></i> the trimmer, where three routes meet <i class="legend-end" aria-hidden="true"></i> what you save</p>
</div>
</section>
<div class="quality-guide home-section"><h2>Your file never leaves your device</h2>
<p>All twenty-three tools never upload your file. Trimming, merging, splitting, compressing, converting, resizing, GIF making, photo compressing, converting, watermarking, filtering and blurring, image PDFs, colour picking and audio cutting all happen in your browser, which is also why a long export depends on your phone or computer and why there are size limits at all. The video engine downloads on first use, about 10 MB compressed; photos use your browser's own codecs. After that, your recording is nobody's business but yours.</p>
<p>There is no exception to that. Every tool on Drift works on your device, and the server only sends you the page itself. There are no accounts anywhere on Drift, and nothing asks for your login. The one outside thing on the page is Google Analytics, counting visits with its own cookies: it sees which pages are opened, and no tool ever tells it a file name or anything about what you edit.</p></div>`;

export const exportSection = `<section class="home-section" aria-labelledby="exports-heading">
<h2 id="exports-heading">What you save at the end</h2>
<p class="section-lead">Few formats, on purpose. Each tool writes the file that plays in the most places, with no Drift watermark added. This is the folder they land in.</p>
<div class="folder">
<div class="folder-bar" aria-hidden="true"><i></i><i></i><i></i><b>Downloads</b><span>This device, not a server</span></div>
<div class="folder-body">
<div class="folder-side" aria-hidden="true"><b>This device</b><span class="side-on"><i></i>Downloads</span><span><i></i>Your recordings</span><span><i></i>Your photos</span><b>Drift's server</b><span class="side-none"><i></i>Your files<em>0</em></span><span class="side-none"><i></i>Accounts<em>0</em></span><p class="side-stamp">no watermark</p><p class="side-space">Your files on Drift<i></i><em>0 MB</em></p></div>
<div class="folder-main">
<div class="folder-cols" aria-hidden="true"><span>File</span><span>What is in it</span><span>Kind</span></div>
<dl class="saved-files">
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="MP4"></i></span>MP4</dt><dd>Trimmed, merged, split, compressed, resized and speed changed video, with the sound when the source has any. The safe default for phones, TVs, editors and chat.</dd><dd class="file-kind">Video</dd></div>
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="MOV"></i><i data-ext="MKV"></i><i data-ext="WebM"></i></span>MOV, MKV, WebM</dt><dd>From the <a href="/video-converter/">video converter</a>. MOV for Apple editors, MKV for desktop players, WebM for a website, slow to encode where the browser has no native VP8 encoder.</dd><dd class="file-kind">Video</dd></div>
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="MP3"></i></span>MP3</dt><dd>Audio cut from a recording, or the soundtrack of a video, at 128, 192 or 320 kbps.</dd><dd class="file-kind">Sound</dd></div>
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="GIF"></i></span>GIF</dt><dd>A silent looping animation up to 20 seconds, for chat, a README or a help page.</dd><dd class="file-kind">Loop</dd></div>
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="JPEG"></i><i data-ext="PNG"></i><i data-ext="WebP"></i></span>JPEG, PNG, WebP</dt><dd>Cropped, compressed, converted, watermarked, filtered and blurred photos, with location and camera metadata removed. AVIF too, where the browser really encodes it.</dd><dd class="file-kind">Photos</dd></div>
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="PDF"></i></span>PDF</dt><dd>Images a page each, A4, Letter or fitted, built in the tab. Photos inside, so text is not searchable.</dd><dd class="file-kind">Pages</dd></div>
<div class="saved-file"><dt><span class="file-icons" aria-hidden="true"><i data-ext="ZIP"></i></span>ZIP</dt><dd>Several results in one file: every part of a <a href="/video-split/">split video</a>, or a batch of compressed, converted or watermarked photos, instead of twenty downloads.</dd><dd class="file-kind">Bundle</dd></div>
</dl>
<p class="folder-readme"><b aria-hidden="true">README</b><span>Choosing between them? The blog compares <a href="/blog/mp3-vs-mp4/">MP3 and MP4</a>, works through <a href="/blog/mp3-bitrate/">MP3 bitrates</a> with real file sizes, and explains <a href="/blog/mp4-vs-webm-vs-mkv/">MP4, WebM and MKV</a> without pretending one extension is magic.</span></p>
</div>
</div>
<p class="folder-status">7 kinds of file <i aria-hidden="true">·</i> 0 files uploaded <i aria-hidden="true">·</i> no Drift watermark <i aria-hidden="true">·</i> no account</p>
</div>
</section>`;
