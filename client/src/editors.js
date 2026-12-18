export const editors = [
  [
    "cut",
    "video-trimmer",
    "Video trimmer",
    "Drag the edges to keep your favorite moment.",
    "Use the filmstrip to find a scene, fine-tune the start and end times, or drag the selection itself to slide it without changing its length. Letting go plays the clip from its start on a loop, so you can judge the cut as it repeats. Export an MP4 with the original frame dimensions and sound when available.",
    "One continuous clip as MP4, at the original frame size, with the sound when there is any.",
  ],
  [
    "compress",
    "video-compressor",
    "Video compressor",
    "Shrink a video for sharing while keeping its original shape.",
    "Choose a smaller frame for messaging, or preserve more detail for text and faces. Compare the finished file size with the original before saving. A clip that’s already compressed can grow when encoded again.",
    "Smaller, Balanced and Sharper levels with an estimated size. There is no exact target in megabytes.",
  ],
  [
    "extract",
    "mp4-to-mp3",
    "MP4 to MP3",
    "Turn the soundtrack of a video into a standalone MP3.",
    "Choose 128 kbps for a spoken interview or 192 kbps for mixed speech and music. A higher bitrate takes more space and cannot recover missing detail. Videos with no audio track cannot produce an MP3.",
    "The whole soundtrack at 128, 192 or 320 kbps. A silent video has nothing to extract.",
  ],
  [
    "gif",
    "video-to-gif",
    "Video to GIF",
    "Pick a moment and make a silent, endlessly looping GIF.",
    "Select up to 20 seconds. Lower the frame rate for a smaller animation or raise it for smoother movement. A short loop at 320 pixels wide is a good starting point for chat.",
    "Up to 20 seconds, 240 to 480 pixels wide. Silent, looping, no text or stickers.",
  ],
  [
    "trim",
    "audio-trimmer",
    "Audio trimmer",
    "Cut a recording down to the part you want to keep.",
    "Drag the handles on the waveform, or drag the selection itself to slide it without changing its length. Letting go plays the interval on a loop, so you can judge the cut as it repeats. Add a short fade to soften abrupt cuts. Your excerpt is saved as MP3, leaving the original recording intact.",
    "Hear the interval loop while you judge the cut, then save MP3. An iPhone ringtone still needs M4R, which Drift does not make.",
  ],
  [
    "resize",
    "video-resizer",
    "Video resizer",
    "Reframe a video for vertical stories, square posts or widescreen.",
    "Fit keeps the whole frame and fills empty space with black. Fill crops the center to cover the canvas. Check the edges of the preview before exporting to avoid cutting off captions.",
    "9:16 at 720 by 1280, 1:1 at 1080 by 1080, or 16:9 at 1280 by 720. Fit with black bars, or crop the centre.",
  ],
  [
    "merge",
    "video-merge",
    "Merge videos",
    "Join clips end to end into one MP4.",
    "Add two to ten clips, put them in order, and Drift joins them end to end. The first clip sets the frame size: the rest are scaled to fit inside it with black bars, never stretched, and each clip keeps its own frame rate. A silent clip keeps its place with silence. There are no transitions, titles or music tracks, just the clips in your order.",
    "Two to ten clips, 500 MB together. The first clip sets the frame, the rest fit inside it. No transitions.",
  ],
  [
    "split",
    "video-split",
    "Split video",
    "Cut one video into equal parts.",
    "Slide to two to ten parts, see the whole video as one bar, and tap any piece to watch it before you export. Fast split uses nearby keyframes and may shift the cuts by a few seconds. It starts on for compatible videos at least a minute long. Turn it off for equal parts. Save the MP4 files one by one. For one chosen moment rather than equal pieces, the video trimmer is the right tool.",
    "Two to ten MP4 parts, previewed piece by piece. Saved one by one, no zip.",
  ],
  [
    "convert",
    "video-converter",
    "Video converter",
    "Convert a video to MP4, MOV, MKV or WebM.",
    "Open a video your browser can play and write it as MP4, MOV, MKV or WebM, at the original frame size with the sound when there is any. MP4 plays in the most places. WebM suits a website; on a browser without a native VP8 encoder it is the slowest to encode here, so keep those clips short. Converting cannot add detail the source never had.",
    "MP4, MOV, MKV or WebM from a playable file. WebM can be slow without a native encoder, keep it short.",
  ],
  [
    "speed",
    "video-speed",
    "Video speed changer",
    "Slow a video down or speed it up.",
    "Pick a speed from quarter to four times and watch the preview at that speed before you export. Voices keep their pitch, so speech stays recognisable instead of turning into chipmunks, and you can drop the sound entirely. Slow motion cannot invent frames: a normal recording at quarter speed moves in small steps.",
    "0.25x to 4x, pitch preserved, previewed live. Slow motion adds no new frames.",
  ],
  ["image","image-editor","Image editor","Crop, resize and rotate a photo.","Drag the frame over your photo, then set the output width. Choose PNG for transparency, JPEG for photos or WebP for a smaller web image.","Crop to a square, portrait or landscape and save a PNG, JPEG or WebP."],
].map(([id, slug, title, intro, guide, detail]) => ({
  id,
  path: "/" + slug + "/",
  title,
  intro,
  guide,
  // The real limit, shown on the homepage card. Not a slogan.
  detail,
}));

// One grouping for the menu and the footer, so they can never disagree
// about where a tool lives.
export const editorGroups = [
  ["Edit video", ["cut", "merge", "split", "speed", "resize", "gif"]],
  ["Size and format", ["compress", "convert","image"]],
  ["Audio", ["trim", "extract"]],
];
