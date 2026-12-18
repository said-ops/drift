import { test } from "node:test";
import assert from "node:assert/strict";
import { timestamp, parseTime } from "./time.js";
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
