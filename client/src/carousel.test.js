import assert from "node:assert/strict";
import test from "node:test";
import {
  cardOffset,
  cardPose,
  centreOn,
  rubberBand,
  showsWholeGroup,
  snapTarget,
  wraps,
} from "./carousel.js";

test("long groups wrap so the arc is full on both sides, short ones clamp", () => {
  assert.equal(wraps(8), true);
  assert.equal(wraps(3), false);
  // The last video tool stands left of the first, not seven cards away.
  assert.equal(cardOffset(7, 0, 8), -1);
  assert.equal(cardOffset(0, 7, 8), 1);
  assert.equal(cardOffset(4, 0, 8), 4);
  assert.equal(cardOffset(2, 0, 3), 2);
  // Mid-drag offsets stay continuous.
  assert.ok(Math.abs(cardOffset(7, 0.4, 8) + 1.4) < 1e-9);
});

test("the centre card faces you and neighbours turn, sink and fade", () => {
  assert.deepEqual(cardPose(0), {
    x: 0,
    y: 0,
    z: 0,
    rotate: 0,
    scale: 1,
    opacity: 1,
    layer: 100,
  });
  const right = cardPose(1);
  const left = cardPose(-1);
  // A card on the right turns its face back toward the centre.
  assert.ok(right.rotate < 0 && left.rotate > 0);
  assert.equal(right.x, -left.x);
  assert.equal(right.y, left.y);
  // Cards crowd closer than a full step as they leave.
  assert.ok(cardPose(2).x < 2);
  assert.ok(cardPose(2).y > right.y);
  assert.ok(cardPose(2).z < right.z);
  assert.ok(cardPose(2).opacity < right.opacity);
  assert.ok(cardPose(2).layer < right.layer);
  // The back of an eight-card arc is invisible, so a card can change
  // sides there without anyone seeing it jump.
  assert.equal(cardPose(4).opacity, 0);
  assert.equal(cardPose(-4).opacity, 0);
  // But the far card of a clamped group is still plainly there.
  assert.ok(cardPose(2).opacity > 0.7);
});

test("two tools are shown whole, three or more still get a carousel", () => {
  assert.equal(showsWholeGroup(2), true);
  assert.equal(showsWholeGroup(1), true);
  assert.equal(showsWholeGroup(3), false);
  assert.equal(showsWholeGroup(8), false);
});

test("a clamped group resists past its ends and settles back inside", () => {
  assert.equal(rubberBand(1, 3), 1);
  assert.ok(rubberBand(-1, 3) > -1 && rubberBand(-1, 3) < 0);
  assert.ok(rubberBand(3, 3) < 3 && rubberBand(3, 3) > 2);
  assert.equal(rubberBand(9, 8), 9);
  assert.equal(snapTarget(-0.3, -3, 3), 0);
  assert.equal(snapTarget(2.3, 3, 3), 2);
});

test("a flick carries the carousel, a slow drag snaps to the nearest card", () => {
  assert.equal(snapTarget(2.2, 0, 8), 2);
  assert.equal(snapTarget(2.2, 4, 8), 3);
  assert.equal(snapTarget(2.8, -4, 8), 2);
  // Even a wild flick cannot skip half the tools.
  assert.ok(snapTarget(2, 40, 8) <= 4);
  // Wrapping lands on a real card, never past the end.
  assert.equal(snapTarget(7.6, 2, 8), 0);
  assert.equal(snapTarget(-0.6, 0, 8), 7);
});

test("clicking a side card centres it by the shorter way round", () => {
  assert.equal(centreOn(7, 0, 8), 7);
  assert.equal(centreOn(1, 7, 8), 1);
  assert.equal(centreOn(2, 0, 3), 2);
  assert.equal(centreOn(0, 0, 8), 0);
});
