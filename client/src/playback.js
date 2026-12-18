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
    cancel() {
      start = null;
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

// The audio selection loops instead of stopping at its end handle, so a
// cut can be judged over and over. Pausing still stops it, and reaching
// the real end of the file starts the interval again.
export function loopSelection(player, start, end) {
  if (player.currentTime < end || (player.paused && !player.ended))
    return false;
  const ended = player.ended;
  player.currentTime = start;
  if (ended) player.play().catch(() => {});
  return true;
}
