import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addToast,
  dismissToast,
  expireToasts,
  holdToast,
  releaseToast,
  toastDuration,
} from "./toast-queue.js";

const refused = "Choose a nonempty file up to 100 MB.";
const failed =
  "Export failed. Check your connection or try a shorter file in a recent browser.";

test("a new error shows for six seconds, and a blank one never shows", () => {
  const queue = addToast([], { id: 1, message: `  ${refused}  `, now: 1000 });
  assert.deepEqual(queue, [
    { id: 1, message: refused, type: "error", expiresAt: 1000 + toastDuration },
  ]);
  assert.equal(toastDuration, 6000);
  // Clearing an editor's error state must not raise an empty toast.
  for (const blank of ["", "   ", null, undefined])
    assert.equal(addToast(queue, { id: 2, message: blank, now: 2000 }), queue);
});

test("the same message again refreshes its toast instead of stacking a twin", () => {
  let queue = addToast([], { id: 1, message: refused, now: 0 });
  queue = addToast(queue, { id: 2, message: failed, now: 1000 });
  // The refused file is dropped again four seconds in: same toast, same
  // place in the stack, a full six seconds from now. A double-fired
  // effect lands here too.
  queue = addToast(queue, { id: 3, message: refused, now: 4000 });
  assert.deepEqual(
    queue.map((t) => [t.id, t.expiresAt]),
    [
      [1, 10000],
      [2, 7000],
    ],
  );
  // The same words as a success are different news.
  queue = addToast(queue, {
    id: 4,
    message: refused,
    type: "success",
    now: 4000,
  });
  assert.equal(queue.length, 3);
  assert.equal(queue[2].type, "success");
});

test("a fourth toast makes room by dropping the oldest, never the newest", () => {
  let queue = [];
  ["one", "two", "three", "four"].forEach((message, i) => {
    queue = addToast(queue, { id: i + 1, message, now: i * 100 });
  });
  assert.deepEqual(
    queue.map((t) => t.message),
    ["two", "three", "four"],
  );
});

test("toasts leave at their own deadline, and not a moment before", () => {
  let queue = addToast([], { id: 1, message: refused, now: 0 });
  queue = addToast(queue, { id: 2, message: failed, now: 2500 });
  assert.equal(expireToasts(queue, 5999), queue);
  queue = expireToasts(queue, 6000);
  assert.deepEqual(
    queue.map((t) => t.id),
    [2],
  );
  assert.deepEqual(expireToasts(queue, 8500), []);
});

test("dismissing takes out that toast only, and a stale id changes nothing", () => {
  let queue = addToast([], { id: 1, message: refused, now: 0 });
  queue = addToast(queue, { id: 2, message: failed, now: 0 });
  assert.equal(dismissToast(queue, 99), queue);
  assert.deepEqual(
    dismissToast(queue, 1).map((t) => t.id),
    [2],
  );
});

test("a toast being read does not expire, and letting go restarts its clock", () => {
  let queue = addToast([], { id: 1, message: failed, now: 0 });
  queue = holdToast(queue, 1);
  // Hovered well past the deadline, and the same failure raised again
  // while it is held must not quietly rearm the timer under the reader.
  queue = addToast(queue, { id: 2, message: failed, now: 20000 });
  assert.equal(expireToasts(queue, 60000), queue);
  queue = releaseToast(queue, 1, 60000);
  assert.equal(queue[0].expiresAt, 66000);
  // Releasing a toast nobody was holding earns it no extra time.
  assert.equal(releaseToast(queue, 1, 63000)[0].expiresAt, 66000);
});
