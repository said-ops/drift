export const editors = [
  [
    "compress",
    "video-compressor",
    "Video compressor",
    "Shrink a video for sharing while keeping its original shape.",
    "Choose a smaller frame for messaging, or preserve more detail for text and faces. Compare the finished file size with the original before saving. A clip that’s already compressed can grow when encoded again.",
  ],
  [
    "extract",
    "mp4-to-mp3",
    "MP4 to MP3",
    "Turn the soundtrack of a video into a standalone MP3.",
    "Choose 128 kbps for a spoken interview or 192 kbps for mixed speech and music. A higher bitrate takes more space and cannot recover missing detail. Videos with no audio track cannot produce an MP3.",
  ],
  [
    "gif",
    "video-to-gif",
    "Video to GIF",
    "Pick a moment and make a silent, endlessly looping GIF.",
    "Select up to 10 seconds. Lower the frame rate for a smaller animation or raise it for smoother movement. A short loop at 320 pixels wide is a good starting point for chat.",
  ],
  [
    "trim",
    "audio-trimmer",
    "Audio trimmer",
    "Cut a recording down to the part you want to keep.",
    "Set the start and end in seconds, then listen to the selection. Add a short fade to soften abrupt cuts. Your excerpt is saved as MP3, leaving the original recording intact.",
  ],
  [
    "resize",
    "video-resizer",
    "Video resizer",
    "Reframe a video for vertical stories, square posts or widescreen.",
    "Fit keeps the whole frame and fills empty space with black. Fill crops the center to cover the canvas. Check the edges of the preview before exporting to avoid cutting off captions.",
  ],
].map(([id, slug, title, intro, guide]) => ({
  id,
  path: "/" + slug + "/",
  title,
  intro,
  guide,
}));
