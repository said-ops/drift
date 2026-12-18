// Moving a trim handle pauses the file while it drags, so the waveform
// does not stutter through every position. Letting go plays the selection
// from its start, without reaching for the play button each time. A handle
// that was only touched, or a reset, stays silent.
export function handleAutoplay() {
  let start = null;
  return {
    moved(next) {
      start = next;
    },
    release(player, preview) {
      if (start === null) return false;
      player.currentTime = start;
      start = null;
      preview.current = true;
      player.play().catch(() => {
        preview.current = false;
      });
      return true;
    },
  };
}
