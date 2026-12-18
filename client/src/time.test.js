import { test } from "node:test";
import assert from "node:assert/strict";
import { timestamp, parseTime, clampTrim, trimPercent, shiftTrim, friendly } from "./time.js";
test("minutes roll over at sixty seconds and preserve hundredths", () => {
  for (const [time, text] of [
    [59.99, "0:59.99"],
    [60, "1:00.00"],
    [82.09, "1:22.09"],
    [154.93, "2:34.93"],
    [3600, "60:00.00"],
  ]) {
    assert.equal(timestamp(time), text);
    assert.equal(parseTime(text), time);
  }
});
test("accept raw seconds and decimal commas, reject invalid time fields", () => {
  assert.equal(parseTime("82,09"), 82.09);
  assert.equal(parseTime("2:01.5"), 121.5);
  for (const bad of ["1:60", "-1", "1:", ""])
    assert.equal(parseTime(bad), null);
});

test("trim handles stay inside the file and keep a hundredth between them", () => {
  // A 44.49s recording trimmed to 0-23.30, the audio and video selectors alike.
  assert.equal(clampTrim("start", -2, 0, 23.3, 44.49), 0);
  assert.equal(clampTrim("end", 90, 0, 23.3, 44.49), 44.49);
  assert.equal(clampTrim("start", 30, 0, 23.3, 44.49), 23.29);
  assert.equal(clampTrim("end", 1, 5, 23.3, 44.49), 5.01);
  assert.equal(clampTrim("start", 5.004, 0, 23.3, 44.49), 5);
  assert.equal(clampTrim("end", 23.306, 0, 23.3, 44.49), 23.31);
});
test("rail and stamp positions clamp to the ends of the strip", () => {
  assert.equal(trimPercent(0, 44.49), "0%");
  assert.equal(trimPercent(44.49, 44.49), "100%");
  assert.equal(trimPercent(-1, 44.49), "0%");
  assert.equal(trimPercent(60, 44.49), "100%");
  assert.equal(trimPercent(22.245, 44.49), "50%");
});

test("dragging the selection slides the interval without changing its length", () => {
  // 18.10-28.07 in a 44.49s file, slid right, left and into both ends.
  assert.deepEqual(shiftTrim(18.1, 28.07, 5, 44.49), [23.1, 33.07]);
  assert.deepEqual(shiftTrim(18.1, 28.07, -5.25, 44.49), [12.85, 22.82]);
  assert.deepEqual(shiftTrim(18.1, 28.07, 90, 44.49), [34.52, 44.49]);
  assert.deepEqual(shiftTrim(18.1, 28.07, -90, 44.49), [0, 9.97]);
  assert.deepEqual(shiftTrim(0, 44.49, 10, 44.49), [0, 44.49]);
  assert.deepEqual(shiftTrim(18.1, 28.07, 0.006, 44.49), [18.11, 28.08]);
});

test("the splitter readout speaks like a player, not a stopwatch", () => {
  assert.equal(friendly(297.53 / 3), "1:39");
  assert.equal(friendly(297.53 / 10), "30s");
  assert.equal(friendly(6 / 3), "2s");
  assert.equal(friendly(2.4 / 4), "0.6s");
  assert.equal(friendly(600), "10:00");
});
test("GIF handles cap the interval at 20 seconds and slide as a unit",()=>{
 assert.equal(clampTrim("end",99,8,10,120,20),28);
 assert.equal(clampTrim("start",1,12,30,120,20),10);
 assert.deepEqual(shiftTrim(10,30,99,120),[100,120]);
});
