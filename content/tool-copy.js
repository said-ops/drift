// Search-facing copy for the tool pages. Related words people really use
// (cut, clip, cutter, converter, no upload) belong here only when the tool
// actually does that job. Limits come from the editors themselves: a 500 MB
// playable file, the real presets, and no target file size anywhere.
export const editorCopy = {
 image:{title:"Image Editor Online | Crop, Resize and Rotate | Drift",desc:"Crop, rotate and resize a photo online. Choose a square, portrait or landscape crop and save a JPEG, PNG or WebP directly in your browser.",
 body:`<div class="quality-guide"><h2>One photo, framed properly</h2><p>This editor is for the picture itself: the crop, the turn, the exact width. For weight and format across a batch, the <a href="/photo-compressor/">photo compressor</a> shrinks twenty photos at once and the <a href="/photo-converter/">photo converter</a> writes them as PNG, JPEG or WebP.</p></div><div class="faq"><h2>Editing photos</h2><details><summary>Can I resize without stretching?</summary><p>Yes. Width and height stay linked to the crop. Change the crop shape to adjust the proportions.</p></details><details><summary>Can I keep a transparent background?</summary><p>Choose PNG or WebP to keep transparency. JPEG fills transparent areas with white.</p></details></div>`},
  cut: {
    title: "Video Trimmer and Cutter Online, Free | Drift",
    desc: "Cut a clip from a video online for free. Trim the start and end on a filmstrip, preview the cut and save an MP4. No upload, no watermark, no sign-up.",
    body: `<div class="quality-guide"><h2>Cut, clip or shorten a video</h2><p>Trimmer, cutter and clip maker usually mean the same job: keep one part of a recording and leave the rest behind. Drift keeps a single interval, so it suits trimming the dead air off a screen recording, clipping the best moment from a match, or shortening a video before you send it. Letting go of a handle plays the selected clip from its start on a loop, so the cut can be judged as it repeats. To join clips use <a href="/video-merge/">merge videos</a>, and for equal pieces the <a href="/video-split/">video splitter</a>.</p><p>The export is an MP4 at the original frame size, with the sound when the source has any. Compact, Balanced and High trade file size against detail, and an optional fade softens the first and last moment. To make the finished clip vertical, open the <a href="/video-resizer/">video resizer</a> next. To shrink it further, use the <a href="/video-compressor/">video compressor</a>.</p></div>
 <div class="faq"><h2>Video cutter questions</h2>
 <details><summary>How do I trim a video without uploading it?</summary><p>Choose a video your browser can play, up to 500 MB, and drag the handles on the filmstrip. Cutting happens in this tab, so the file is never uploaded and no account is needed.</p></details>
 <details><summary>Can I cut out the middle or merge clips?</summary><p>The trimmer exports one continuous clip. To remove a middle, export the part before it and the part after it, then join them with merge videos. There is still no timeline.</p></details>
 <details><summary>Does trimming reduce quality?</summary><p>The picture is encoded again, so High keeps the most detail and Compact makes the smallest file. The frame size stays the same and Drift adds no watermark.</p></details></div>`,
  },
  compress: {
    title: "Video Compressor Online Free, No Upload | Drift",
    desc: "Reduce a video file size for Discord, WhatsApp or email. Compare Smaller, Balanced and Sharper, check the estimated size, no upload or watermark.",
    body: `<div class="quality-guide"><h2>Make a video smaller for Discord, WhatsApp or email</h2><p>Chat apps and mailboxes reject files over their upload limit, and those limits change. Drift does not take an exact target in megabytes. Instead each level shows its frame size and an estimated result before you export, so you can compare that estimate with the limit you are trying to meet.</p><p>Smaller caps the long edge at 854 pixels, Balanced at 1280 and Sharper at 1920. Smaller and Balanced also cap the frame rate at 30 fps. A long recording may still be too big at every level. <a href="/video-trimmer/">Trimming the video</a> first usually saves more than squeezing the picture harder.</p></div>
 <div class="faq"><h2>Video compressor questions</h2>
 <details><summary>Can I compress a video to an exact size in MB?</summary><p>No. There is no target-size box. Pick a level, read the estimated size, export, and check the finished file. The real size varies with the encoder and the audio track.</p></details>
 <details><summary>Why did my compressed video get bigger?</summary><p>A clip that was already compressed hard can grow when encoded again. Drift says so after the export. Try Smaller, or keep the original if it already fits.</p></details>
 <details><summary>Is my video uploaded to a server?</summary><p>No. Compression runs in your browser on a playable file up to 500 MB, with no sign-up and no watermark on the MP4.</p></details></div>`,
  },
  extract: {
    title: "MP4 to MP3 Converter Online, Free | Drift",
    desc: "Extract audio from a video and convert it to MP3 at 128, 192 or 320 kbps. Free in your browser, with no upload, no sign-up and nothing to install.",
    body: `<div class="quality-guide"><h2>Extract the audio, keep only the sound</h2><p>A video to MP3 converter drops the picture and writes the soundtrack as a listening file. That is the right tool for a lecture, an interview, a rehearsal or a screen recording where nobody needs the screen. Drift converts the whole first audio track of a playable video up to 500 MB.</p><p>Want one song or one answer rather than the full recording? Convert first, then cut the part you need in the <a href="/audio-trimmer/">audio trimmer and MP3 cutter</a>.</p></div>
 <div class="faq"><h2>MP4 to MP3 questions</h2>
 <details><summary>Which MP3 bitrate should I choose?</summary><p>128 kbps for speech, 192 kbps for most listening, 320 kbps to add as little extra compression as MP3 allows. A higher rate cannot restore detail the video never had.</p></details>
 <details><summary>Can I convert MOV or WebM video to MP3?</summary><p>If your browser can play the file, Drift can usually read its soundtrack. MP4 and WebM are the safest bets. A silent video has no audio track to extract.</p></details>
 <details><summary>Do I need to install a converter?</summary><p>No. The conversion runs in this tab and the video stays on your device.</p></details></div>`,
  },
  gif: {
    title: "Video to GIF Maker Online, Free | Drift",
    desc: "Make a looping animated GIF from an MP4 or other playable video. Trim up to 20 seconds, pick width and frame rate. No upload, watermark or sign-up.",
    body: `<div class="quality-guide"><h2>An MP4 to GIF converter for chat and docs</h2><p>GIFs earn their place where video will not autoplay: a chat thread, a README, a help page or an email. Pick the moment, and Drift writes a silent animation that loops forever. There is no text, caption or sticker editor here, just the clip itself.</p><p>Size grows fast. Ten seconds at 480 pixels wide and 16 frames per second is a heavy file, while three seconds at 320 pixels and 12 fps stays friendly. If the moment needs sound, it is not a GIF job. <a href="/video-trimmer/">Cut an MP4 clip</a> instead.</p></div>
 <div class="faq"><h2>GIF maker questions</h2>
 <details><summary>How long can the GIF be?</summary><p>Up to 20 seconds from a playable video of 500 MB or less. Widths are 240, 320 or 480 pixels, at 8, 12 or 16 frames per second.</p></details>
 <details><summary>Why does my GIF look banded or grainy?</summary><p>GIF holds at most 256 colours, so skies and shadows can show bands. A shorter clip with less camera movement usually looks cleaner and weighs less.</p></details>
 <details><summary>Is there a watermark on the GIF?</summary><p>No watermark, no sign-up and no upload. The video is read and encoded in your browser.</p></details></div>`,
  },
  trim: {
    title: "Audio Trimmer and MP3 Cutter Online | Drift",
    desc: "Cut MP3 and other audio on a waveform, hear the interval loop, add a fade and save the excerpt. A free MP3 cutter with no upload and no sign-up.",
    body: `<div class="quality-guide"><h2>An MP3 cutter you can hear while you work</h2><p>Trimming audio blind is how you lose the first word. Drag a handle here and the selection plays from its start on a loop when you let go, so a ringtone, a sample, a voice note or the chorus of a song can be judged as it repeats.</p><p>The excerpt saves as MP3 at 128, 192 or 320 kbps, with an optional fade in and out. An MP3 ringtone works on Android. An iPhone ringtone needs an M4R file, which Drift does not make, so you would still need a converter or GarageBand for that last step.</p></div>
 <div class="faq"><h2>Audio cutter questions</h2>
 <details><summary>How do I make a ringtone from a song?</summary><p>Open the recording, drag the waveform handles around the part you want, and listen to the loop before exporting. Short excerpts with a fade rarely startle anyone. Only use music you have the rights to use.</p></details>
 <details><summary>Can I cut a piece out of the middle?</summary><p>Drift keeps one continuous interval. It does not delete a section and join the ends, and there is no audio merger.</p></details>
 <details><summary>What audio files can I trim?</summary><p>A playable audio file up to 500 MB, such as MP3, M4A, WAV or Ogg where your browser supports it. The result is always MP3 and the original stays untouched.</p></details></div>`,
  },
  resize: {
    title: "Video Resizer for TikTok and Reels | Drift",
    desc: "Change a video aspect ratio to 9:16, 1:1 or 16:9 for TikTok, Reels, Shorts or square posts. Fit or crop in your browser, no upload or watermark.",
    body: `<div class="quality-guide"><h2>Aspect ratios for TikTok, Reels and Shorts</h2><p>Vertical feeds want 9:16, square posts want 1:1 and a normal player wants 16:9. Drift offers exactly those three canvases: 720 by 1280 vertical, 1080 by 1080 square and 1280 by 720 widescreen. There is no 4:5, no custom size and no 1080 by 1920 export, so check that 720 wide is enough for your post.</p><p>Fit keeps the whole picture with black bars. Fill crops the centre to cover the frame, which is where captions and faces at the edge get lost. The crop does not follow anyone, so preview the edges. <a href="/video-trimmer/">Trim the clip</a> first if only part of it belongs in the post.</p></div>
 <div class="faq"><h2>Video resizer questions</h2>
 <details><summary>How do I make a horizontal video vertical?</summary><p>Choose 9:16, then Fit to keep everything with black bars or Fill to crop the centre. A wide group shot rarely survives a centre crop, so look at the preview before exporting.</p></details>
 <details><summary>Does resizing make the file smaller?</summary><p>Not reliably. Resizing changes the shape and encodes the picture again. For a smaller file in the same shape, use the video compressor.</p></details>
 <details><summary>Is the video uploaded?</summary><p>No. A playable file up to 500 MB is reframed in your browser, with no sign-up and no watermark.</p></details></div>`,
  },

  merge: {
    title: "Merge Videos Online Free, No Upload | Drift",
    desc: "Join two to ten video clips end to end into one MP4, in your order. A free video combiner in your browser, no upload, no watermark, no sign-up.",
    body: `<div class="quality-guide"><h2>Join clips into one video</h2><p>Merge, join and combine usually mean the same small job: several clips, one file, in the right order. Add two to ten recordings, drag them into order, and Drift writes a single MP4. The first clip sets the frame size, so put the shape you want first. The rest are scaled to fit inside it with black bars rather than stretched, each clip keeps its own frame rate, and a silent clip keeps its place with silence.</p><p>There are no transitions, titles, music tracks or timeline here. If a clip needs its dead air gone first, <a href="/video-trimmer/">trim it</a> before merging. If the joined file is too big to send, <a href="/video-compressor/">compress it</a> after.</p></div>
 <div class="faq"><h2>Video merger questions</h2>
 <details><summary>How many videos can I merge?</summary><p>Two to ten clips, up to 500 MB together, because your own device does the encoding. A recent Chrome or Edge merges long clips frame by frame; an older browser is limited to shorter jobs and says so instead of failing.</p></details>
 <details><summary>What if my clips are different sizes?</summary><p>The first clip sets the frame. A vertical clip in a horizontal merge keeps its shape with black bars at the sides. Nothing is stretched or cropped.</p></details>
 <details><summary>Are my videos uploaded?</summary><p>No. The clips are read and joined in this tab, with no sign-up and no watermark on the MP4.</p></details></div>`,
  },
  split: {
    title: "Split Video into Parts Online, Free | Drift",
    desc: "Split a video into two to ten equal MP4 parts and preview each piece first. Free in your browser with no upload, no watermark and no sign-up.",
    body: `<div class="quality-guide"><h2>Cut a long video into equal pieces</h2><p>Splitting helps when a recording is too long for an upload limit, a lesson belongs in chapters, or a match should travel in pieces. Slide to two to ten parts and Drift shows the whole video as one bar; tap any piece to watch just that piece, then export each part as its own MP4 with the sound.</p><p>Fast split uses nearby keyframes and may shift the cuts by a few seconds. It starts on for compatible videos at least a minute long. Turn it off for equal parts. For one chosen moment instead of equal pieces, use the <a href="/video-trimmer/">video trimmer</a>. To put pieces back together, use <a href="/video-merge/">merge videos</a>.</p></div>
 <div class="faq"><h2>Video splitter questions</h2>
 <details><summary>Can I split a video into 10 parts?</summary><p>Yes, ten is the maximum, and no part is under half a second. A very short clip offers fewer parts rather than empty files.</p></details>
 <details><summary>Do I get a zip file?</summary><p>Yes, if you want one. Download all saves every part in a single zip, made on your device, and each MP4 part also has its own save button with its range and size shown.</p></details>
 <details><summary>Can I choose my own cut points?</summary><p>Not here. Turn off Fast split to make equal parts. The trimmer cuts one exact interval, as many times as you need.</p></details></div>`,
  },
  convert: {
    title: "Video Converter Online Free, No Upload | Drift",
    desc: "Convert a playable video to MP4, MOV, MKV or WebM at the original frame size, sound included. Free in your browser, no upload or sign-up.",
    body: `<div class="quality-guide"><h2>MP4, MOV, MKV or WebM, honestly</h2><p>MP4 plays on the most phones, TVs, editors and chat apps, so it is the safe default. MOV suits Apple editors. MKV belongs on a desktop with a player like VLC, and phones often refuse it. WebM suits a website. Drift writes VP8 WebM rather than VP9, and your browser's own engine does the writing when it can; on a browser without a native VP8 encoder WebM is the slowest format here, so keep those clips short.</p><p>The frame size stays the same and the sound comes along when there is any. High copies compatible video directly. Balanced and Compact encode it again, which can take longer. For a smaller file in the same shape, the <a href="/video-compressor/">video compressor</a> is the better tool.</p></div>
 <div class="faq"><h2>Video converter questions</h2>
 <details><summary>Which files can I convert?</summary><p>A video your browser can play, up to 500 MB. MP4, MOV and WebM are the safest bets. If the browser cannot preview it, Drift cannot convert it, which rules out most AVI and some HEVC files.</p></details>
 <details><summary>Why can WebM be slower than MP4?</summary><p>Where the browser has no native VP8 encoder, Drift falls back to a software encoder in the tab, and your own device pays for every frame. A short clip is fine. A long one is a coffee break, so MP4 is usually the sensible export.</p></details>
 <details><summary>Can I convert MP4 to MP4?</summary><p>Yes. Choose Balanced or Compact to re-encode the video. It will not make the picture better than the original.</p></details></div>`,
  },
  speed: {
    title: "Video Speed Changer Online, Free | Drift",
    desc: "Speed up or slow down a video from 0.25x to 4x, with pitch preserved and a live preview. Free slow motion in your browser, no upload or sign-up.",
    body: `<div class="quality-guide"><h2>Slow motion and speed up, previewed first</h2><p>Pick a speed from quarter to four times and the preview plays at that speed before you commit. Two times tightens a screen recording, four times makes a timelapse of a slow job, and half speed shows where a guitar fingering or a skateboard trick actually goes wrong. Voices keep their pitch at every speed, so speech stays recognisable, and you can remove the sound instead.</p><p>Slow motion cannot invent frames. A recording shot at 30 frames per second, played at quarter speed, shows about seven frames a second and moves in small steps. Real slow motion is recorded that way. <a href="/video-trimmer/">Trim the moment</a> first and the export is much quicker.</p></div>
 <div class="faq"><h2>Video speed questions</h2>
 <details><summary>Will voices sound like chipmunks?</summary><p>No. The sound is time stretched with its pitch preserved. Very slow speech still sounds stretched, because it is.</p></details>
 <details><summary>How slow and how fast can I go?</summary><p>0.25x, 0.5x, 0.75x, 1.25x, 1.5x, 2x, 3x and 4x, from a playable file up to 500 MB. The new duration is shown before you export.</p></details>
 <details><summary>Is my video uploaded?</summary><p>No. The speed change runs in your browser and the MP4 has no watermark.</p></details></div>`,
  },

  photocompress: {
    title: "Photo Compressor Online Free, No Upload | Drift",
    desc: "Compress up to 20 photos at once. Reduce image size by quality or to under 500, 200 or 100 KB, as JPEG or WebP. No upload, no sign-up.",
    body: `<div class="quality-guide"><h2>An image compressor that shows its work</h2><p>Drop in up to twenty photos and every size is shown before and after, live. Pick Smaller, Balanced or Sharper, fine tune the quality, or ask for a target: under 500, 200 or 100 KB per photo. Drift searches the quality by actually encoding, because bytes per quality point depend on the photo, and a detailed picture that cannot reach the target is labelled instead of quietly handed back bigger.</p><p>Reducing image size is mostly about pixels. Capping the long edge at 1920 or 1280 saves far more than squeezing quality alone, and a photo for chat or a web page rarely needs more. Results are JPEG or WebP. There is no PNG here, because a PNG photograph barely shrinks by being written again. To crop one photo first, use the <a href="/image-editor/">image editor</a>. To only change format, the <a href="/photo-converter/">photo converter</a>.</p></div>
 <div class="faq"><h2>Photo compressor questions</h2>
 <details><summary>Can I compress a photo to under 100 KB?</summary><p>Often. Choose the 100 KB target and Drift lowers quality until the file fits. A busy full-size photo may not get there at any quality worth keeping, so it is labelled target not reached. Capping the long edge at 1280 pixels usually finishes the job.</p></details>
 <details><summary>Does compressing lose quality?</summary><p>Yes, that is the trade. Balanced is hard to tell from the original at normal sizes, Smaller shows softness in skies and text. Keep your originals; the compressed copy is for sending.</p></details>
 <details><summary>Are my photos uploaded, and what about location data?</summary><p>Nothing is uploaded. Compression runs in this tab, and writing the picture again strips location and camera metadata, so the copy you send does not say where it was taken.</p></details>
 <details><summary>Why did a photo get bigger?</summary><p>An already squeezed image can grow when written again at high quality, and a flat PNG screenshot can grow as JPEG. The before and after sizes are shown per photo, so keep the original when it already fits.</p></details></div>`,
  },
  photoconvert: {
    title: "Photo Converter Online Free, No Upload | Drift",
    desc: "Convert PNG to JPG, WebP to PNG or JPG to WebP, up to 20 images at once. A free image converter in your browser, with no upload or sign-up.",
    body: `<div class="quality-guide"><h2>PNG to JPG, WebP to PNG, JPG to WebP</h2><p>Formats are about where the picture is going. PNG keeps transparency and every pixel, right for screenshots, logos and anything with text. JPEG is smallest for photographs and accepted everywhere, at the cost of transparency, which becomes white or black here, your choice. WebP keeps transparency and usually weighs less than both, which is why websites like it. AVIF appears only when your browser really encodes it, not as a button that secretly writes PNG.</p><p>Up to twenty images convert in one batch, names keep their stem, and two files that would collide are numbered. Converting cannot add detail: a squeezed JPEG saved as PNG is a bigger file of the same picture. For smaller files rather than a different extension, use the <a href="/photo-compressor/">photo compressor</a>. For a crop, the <a href="/image-editor/">image editor</a>.</p></div>
 <div class="faq"><h2>Image converter questions</h2>
 <details><summary>Can I convert HEIC photos from an iPhone?</summary><p>Usually not here. Most browsers cannot decode HEIC, and Drift only converts what your browser opens. On the phone, share or export the photo as JPEG first, or set the camera to Most Compatible.</p></details>
 <details><summary>Which images can I open?</summary><p>Whatever this browser decodes: JPEG, PNG and WebP everywhere, often AVIF, BMP and GIF too. An animated GIF or WebP keeps its first frame, because a still format has nowhere to put the rest.</p></details>
 <details><summary>Does converting remove location metadata?</summary><p>Yes. The picture is drawn and written again in your browser, so location and camera metadata do not carry over, and nothing is uploaded in the first place.</p></details>
 <details><summary>Why is my PNG so much bigger than the JPG?</summary><p>PNG stores photographs almost pixel by pixel. That is right for text and transparency, wasteful for a holiday photo. JPEG or WebP is the smaller copy.</p></details></div>`,
  },
  watermark: {
    title: "Watermark Images Online Free, No Upload | Drift",
    desc: "Add a text or logo watermark to up to 20 photos at once. Drag it into place or tile it, opacity and tilt, one zip. No upload, no sign-up, nothing to install.",
    body: `<div class="quality-guide"><h2>Your name on your photos, in one batch</h2><p>To add a watermark to a photo, open the batch, type a name or choose a logo, and drag the mark itself to the spot you want on the live preview. A corner mark with a soft shadow suits a portfolio. A tiled mark repeated across the picture at a tilt is the one that survives cropping, right for proofs and listings. Sizes are shares of each photo, so a phone picture and a small screenshot get a mark that matches.</p><p>A watermark discourages casual reuse and says whose picture it is. It does not make a photo impossible to copy, and anyone determined can paint over a corner. Keep the unwatermarked originals. To shrink the batch afterwards, use the <a href="/photo-compressor/">photo compressor</a>.</p></div>
 <div class="faq"><h2>Watermark questions</h2>
 <details><summary>Can I watermark twenty photos at once?</summary><p>Yes. Set the mark once, preview it on any photo in the batch, then download all of them in one zip. The preview and the export are drawn by the same code.</p></details>
 <details><summary>What logo works best?</summary><p>A PNG with transparency. Drift scales it as a share of each photo width and respects the opacity you set, so one logo fits the whole batch.</p></details>
 <details><summary>Does a watermark protect my photo?</summary><p>It discourages casual reuse and identifies the picture. It does not prevent copying, and a corner mark can be cropped off, which is what the tiled option is for.</p></details>
 <details><summary>Are my photos uploaded?</summary><p>No. The mark is drawn in this tab, and writing the copy again removes location and camera metadata.</p></details></div>`,
  },
  pdfsplit: {title:"Split PDF Online Free | Drift",desc:"Split PDF online by page range or extract individual pages into a new PDF. Save multiple files as a ZIP, directly in your browser with no upload.",body:`<div class="faq"><h2>Split PDF questions</h2><details><summary>Does the text stay selectable?</summary><p>Yes. Drift copies PDF pages directly, so selectable text stays selectable. Scanned images remain images.</p></details></div>`},
  pdfjpg: {title:"PDF to JPG Online Free | Drift",desc:"Convert PDF pages to JPG images online. Choose page ranges, resolution and JPEG quality, then save numbered images in a ZIP without uploading your PDF.",body:`<div class="faq"><h2>PDF to JPG questions</h2><details><summary>Which images are included?</summary><p>Each JPG shows a full page including its text and graphics. Multiple pages are packaged together in a ZIP.</p></details></div>`},
  pdfmerge: {title:"Merge PDF Online Free | Drift",desc:"Merge PDF files online in your browser. Drag documents into order and combine pages in one PDF while keeping original page sizes. No upload or account needed.",body:`<div class="faq"><h2>Merge PDF questions</h2><details><summary>Can I merge signed forms?</summary><p>Use ordinary unlocked PDFs. Signatures, interactive forms and bookmarks may no longer work in a combined file.</p></details></div>`},
  pdforder: {title:"Reorder and Rotate PDF Pages Online | Drift",desc:"Reorder PDF pages and rotate sideways scans online. Drag page previews, turn one page or the whole document, and save a new PDF without uploading it.",body:`<div class="faq"><h2>Organizing PDF pages</h2><details><summary>Will text stay selectable?</summary><p>Selectable text stays selectable. Drift copies pages without converting them to images. Use unlocked documents and keep the original for forms, signatures and bookmarks, which may not carry over.</p></details></div>`},
  imagepdf: {
    title: "Image to PDF Online Free, JPG to PDF | Drift",
    desc: "Turn JPG, PNG or WebP images into one PDF, a page each. A4, Letter or fit to image, in your order. No upload, no sign-up, nothing to install.",
    body: `<div class="quality-guide"><h2>JPG to PDF, images to PDF, one page each</h2><p>Receipts, scanned pages, ID photos and homework usually need to arrive as one document. Drag up to fifty images into order, choose A4 or Letter for printing or a page that fits each picture exactly, watch the page preview change as you edit, and save one PDF. Auto orientation turns the paper for wide photos, and margins are yours to keep or drop.</p><p>The PDF is written in your browser with no library and no server, which matters most for exactly the documents people make PDFs of. Pictures are JPEG inside, so keep quality high for small text. To lighten photos first, the <a href="/photo-compressor/">photo compressor</a> helps.</p></div>
 <div class="faq"><h2>Image to PDF questions</h2>
 <details><summary>Is the text in my scan searchable?</summary><p>No. Each page is a photo, so words stay pixels. Drift does no text recognition, and a searchable scan needs a tool that does.</p></details>
 <details><summary>Which page size should I choose?</summary><p>A4 or Letter when someone may print it or a form asks for it. Fit image when the PDF only needs to be looked at, because no picture is shrunk into paper it never meets.</p></details>
 <details><summary>Can one page be different from the rest?</summary><p>Yes. Click a page in the preview and the settings change that page alone: paper, orientation, margin, turning a sideways scan upright, or filling the page with a centre crop. Changing the batch settings afterwards never wipes a page you edited, and one PDF can mix A4, Letter and fitted pages.</p></details>
 <details><summary>Why is my PDF large?</summary><p>Fifty full size photos are fifty full size photos. Lower the photo quality here, or compress the batch first and cap the long edge.</p></details>
 <details><summary>Are my documents uploaded?</summary><p>No. The PDF is built in this tab from your files, and nothing is sent anywhere.</p></details></div>`,
  },
  colorpicker: {
    title: "Color Picker from Image, HEX and RGB | Drift",
    desc: "Pick a colour from an image and copy its HEX, RGB or HSL code. A free hex color picker with a palette, shades and tints. No upload, no sign-up.",
    body: `<div class="quality-guide"><h2>The exact colour, not a guess at it</h2><p>Open a photo, a screenshot or a logo and click the pixel you mean. The hex color picker shows HEX for the web, RGB for most editors and HSL for adjusting, each with a copy button. The palette pulls the colours the image is mostly made of, and shades and tints give you the family around the one you picked, which is usually what a design needs next.</p><p>Where the browser supports an eyedropper, Drift can also pick from anywhere on your screen. The image itself is never uploaded; it is read in this tab and forgotten when you leave.</p></div>
 <div class="faq"><h2>Color picker questions</h2>
 <details><summary>How exact is the colour?</summary><p>It is the pixel you clicked, as your browser decoded it. JPEG photos vary pixel to pixel, so click a flat area, or take the palette colour, which averages a region.</p></details>
 <details><summary>What is the difference between HEX, RGB and HSL?</summary><p>Same colour, three spellings. HEX is the web habit, RGB is what editors ask for, and HSL separates hue from lightness, which makes it the easiest to adjust by hand.</p></details>
 <details><summary>Can I pick a colour outside the image?</summary><p>Where the browser offers an eyedropper, yes: the Pick from screen button appears and samples anywhere. Where it does not, a screenshot opened here does the same job.</p></details></div>`,
  },
  filters: {
    title: "Filters and Adjustments, Photo Filter | Drift",
    desc: "Add a photo filter online or adjust brightness, contrast, saturation and warmth yourself. Eight looks, vignette and grain, full size, no upload.",
    body: `<div class="quality-guide"><h2>A photo filter you can argue with</h2><p>Most photo filter tools hand you a look and keep the recipe. Here a look only moves the sliders: pick Golden or Noir, read what it did to warmth, contrast and grain, then pull any of it back. To adjust brightness and contrast on a dull phone photo, a little of each plus saturation is usually the whole job. Warmth fixes the blue of shade and the orange of indoor light, tint takes out a green cast, and vignette and grain are taste, best used less than feels right.</p><p>The chips are your actual photo drawn small, the preview and the full size download come from the same code, and holding the compare button shows the original, because eyes adapt to an edit in seconds and everything starts to look normal. For the frame itself, the <a href="/image-editor/">image editor</a> crops and resizes.</p></div>
 <div class="faq"><h2>Photo filter questions</h2>
 <details><summary>Does the filter shrink my photo?</summary><p>No. The preview on screen is smaller so sliders stay quick, and the download is the original size, drawn the same way. JPEG is written again, so choose PNG when you want no new compression at all.</p></details>
 <details><summary>Can it sharpen a blurry photo or remove the background?</summary><p>No. There is no sharpening, healing or background removal here. Contrast can make a soft photo look firmer, but detail the camera missed is not in the file to bring back.</p></details>
 <details><summary>What do warmth and tint actually do?</summary><p>Warmth moves the light between blue and orange, tint between green and magenta. Together they correct most of what indoor bulbs and shade do to skin and white walls.</p></details>
 <details><summary>Are my photos uploaded?</summary><p>No. The edit happens in this tab, and writing the copy again removes location and camera metadata.</p></details></div>`,
  },
  blur: {
    title: "Blur and Pixelate a Photo Online, Free | Drift",
    desc: "Blur a face in a photo, pixelate a plate or black out a document line. Boxes baked into the pixels, metadata removed, never uploaded.",
    body: `<div class="quality-guide"><h2>Blur part of an image before it leaves your hands</h2><p>To blur a face in a photo, drag a box over it. Draw as many as the picture needs, in any mix: blur for the people in the background, pixelate for a number plate, a solid black box for an address, an account number or a line of a document. The whole photo can be covered too, for a screenshot that is only meant to show the shape of something.</p><p>This is the tool where uploading would defeat the purpose, so nothing is uploaded. The boxes are baked into the pixels of the copy, not laid over them as a layer someone can peel off, and location and camera metadata are removed. Strength is a share of the photo, so a face hidden in the preview is still hidden at full size.</p></div>
 <div class="faq"><h2>Blur and pixelate questions</h2>
 <details><summary>Can a blurred face be unblurred?</summary><p>A light blur can sometimes be partly guessed back by reconstruction software, and small pixels can be read more often than people expect. Go strong, make the box bigger than the face, and use a black box for anything that really matters, because black leaves nothing to guess.</p></details>
 <details><summary>Is the cover a layer someone can remove?</summary><p>No. The download is one flat picture with the boxes baked into its pixels. The original on your device is untouched, so keep that somewhere private.</p></details>
 <details><summary>Does Drift find faces by itself?</summary><p>No. You drag the boxes, which is slower and more reliable: reflections, badges, plates and the name on a screen are all things a face finder would walk past.</p></details>
 <details><summary>What about the location inside the photo?</summary><p>Writing the copy again removes location and camera metadata, so the shared file does not say where it was taken.</p></details></div>`,
  },
};
