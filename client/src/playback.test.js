import { test } from "node:test";
import assert from "node:assert/strict";
import { handleAutoplay } from "./playback.js";

const fake = (play = () => Promise.resolve()) => ({
  currentTime: 30,
  plays: 0,
  play() {
    this.plays++;
    return play();
  },
});

test("releasing a moved trim handle plays the selection from its start", () => {
  const player = fake(),
    preview = { current: false },
    autoplay = handleAutoplay();
  // Dragging reports every position; only the last start matters.
  autoplay.moved(2);
  autoplay.moved(5.25);
  assert.equal(autoplay.release(player, preview), true);
  assert.equal(player.currentTime, 5.25);
  assert.equal(player.plays, 1);
  assert.equal(preview.current, true);
});

test("a handle that never moved, or was already released, stays silent", () => {
  const player = fake(),
    preview = { current: false },
    autoplay = handleAutoplay();
  assert.equal(autoplay.release(player, preview), false);
  autoplay.moved(0);
  assert.equal(autoplay.release(player, preview), true);
  // A stray keyup after the drag must not restart the audio.
  assert.equal(autoplay.release(player, preview), false);
  assert.equal(player.plays, 1);
  assert.equal(player.currentTime, 0);
});

test("a refused play clears the preview flag", async () => {
  const player = fake(() => Promise.reject(Error("not allowed"))),
    preview = { current: false },
    autoplay = handleAutoplay();
  autoplay.moved(3);
  autoplay.release(player, preview);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(preview.current, false);
});
