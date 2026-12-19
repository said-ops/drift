// The geometry of the homepage's curved tool carousel, kept pure so the
// arc can be tested without a browser.
//
// Long groups wrap around: with eight tools the card opposite the centre
// is faded out completely, so it can change sides unseen and the arc is
// always full on both sides. A group of three to five would show that
// trick, because every card is visible, so it clamps at the ends with a
// little rubber band instead. Two cards are not a carousel at all: audio
// shows its whole group side by side, with nothing to spin.
export const wraps = (count) => count >= 6;
export const showsWholeGroup = (count) => count <= 2;

// How far a card sits from the centre, in cards. Wrapping takes the
// shorter way round, so the last tool stands left of the first.
export function cardOffset(index, position, count) {
  let offset = index - position;
  if (wraps(count)) {
    offset = ((offset % count) + count) % count;
    if (offset > count / 2) offset -= count;
  }
  return offset;
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// One card's place on the arc. x is in card steps (the stylesheet owns
// how wide a step is at each screen size); the rest are pixels and
// degrees. Neighbours crowd closer than a full step and turn to face the
// centre, sink as they leave, and fade out before the back of the arc.
export function cardPose(offset) {
  const away = Math.abs(offset);
  const side = Math.sign(offset);
  return {
    x: side * away ** 0.92,
    y: 15 * away ** 1.5,
    z: -95 * away + 0,
    // A card on the right turns its face back toward the centre.
    rotate: clamp(-offset * 32, -50, 50) + 0,
    scale: 1 - 0.035 * Math.min(away, 3),
    opacity: away <= 2 ? 1 - 0.09 * away : clamp(0.82 - 0.66 * (away - 2), 0, 1),
    // The centre card is always on top, whichever side is mid-drag.
    layer: Math.round(100 - away * 10),
  };
}

// Dragging past the end of a clamped group meets resistance rather than
// a wall, and letting go settles back inside.
export function rubberBand(position, count) {
  if (wraps(count)) return position;
  const last = count - 1;
  if (position < 0) return position * 0.32;
  if (position > last) return last + (position - last) * 0.32;
  return position;
}

// Where a released drag lands: the nearest card, carried a little
// further by a flick. Velocity is in cards per second.
export function snapTarget(position, velocity, count) {
  const carried = clamp(velocity * 0.16, -1.4, 1.4);
  const target = Math.round(position + carried);
  return wraps(count)
    ? ((target % count) + count) % count
    : clamp(target, 0, count - 1);
}

// The position that brings a card to the centre by the shorter way,
// used by side-card clicks, dots and keyboard focus alike.
export function centreOn(index, position, count) {
  return snapTarget(position + cardOffset(index, position, count), 0, count);
}
