import { BEND, knuckle, rearOf, toeOf } from './shoe_last.mjs';
import { aroundBack, aroundFront, bothSides, flatLid, mirrorPoint, panel, panels } from './shapes.mjs';

// The upper is a wall from the midsole to the side crease, and a dome from the crease to the laces and the collar.
// The toe cap ends where the dome begins to rise, on one line around the shoe.
export function toeCap(b, { welt, crease, shoulder, top }) {
  const rim = toeOf(crease);
  return [
    ...panels(aroundFront(welt.slice(0,3)), aroundFront(rim.slice(0,3))),
    [mirrorPoint(rim[0]), rim[0], top[0], mirrorPoint(top[0])],
    ...bothSides([[rim[0], rim[1], top[0]], ...panel(rim[1], rim[2], shoulder[0], top[0]), [top[0], shoulder[0], top[1]]]),
    ...flatLid(top.slice(0,2)),
  ];
}

export function upperToe(b, { welt, crease, shoulder, top }) {
  const rim = toeOf(crease);
  return [
    ...bothSides([...panels(toeOf(welt).slice(2), rim.slice(2)), ...panels(rim.slice(2), shoulder), ...panels(shoulder, top.slice(1))]),
    ...flatLid(top.slice(1)),
    ...flatLid([top.at(-1), shoulder.at(-1), rim.at(-1), welt[BEND]]),
  ];
}

export function upperRear(b, parts) {
  return [...quarterWall(b, parts), ...quarters(parts)];
}

// Below the crease. A higher collar or a side panel keeps this as it is.
export function quarterWall(b, { welt, crease }) {
  const low = rearOf(welt), rim = rearOf(crease), a1 = knuckle(b, low[0]);
  return [
    ...panels(aroundBack(low), aroundBack(rim)),
    ...bothSides([[a1, low[0], rim[0]]]),
    [mirrorPoint(a1), a1, rim[0], mirrorPoint(rim[0])],
  ];
}

// From the crease up to the lace bed and the collar's loop.
export function quarters({ crease, shoulder, top, collar }) {
  const rim = rearOf(crease), s = shoulder.at(-1), t = top.at(-1);
  return [
    ...bothSides([...panel(rim[0], rim[1], collar[1], s), [rim[1], rim[2], collar[1]], ...panel(s, collar[1], collar[0], t)]),
    ...panels(aroundBack(rim.slice(2)), aroundBack(collar.slice(1))),
    ...flatLid([t, collar[0]]),
    ...flatLid([rim[0], s, t]),
  ];
}
