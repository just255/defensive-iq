import { BEND, knuckle, rearOf, toeOf } from './shoe_last.mjs';
import { aroundBack, aroundFront, bothSides, flatLid, mirrorPoint, panel, panels } from './shapes.mjs';

// The white line between sole and upper.
export function midsoleToe(b, { seam, welt }) {
  return [...panels(aroundFront(toeOf(seam)), aroundFront(toeOf(welt))), ...flatLid([welt[BEND],seam[BEND]])];
}

export function midsoleRear(b, { seam, welt }) {
  const a = seam[BEND], c = welt[BEND], a1 = knuckle(b,a), c1 = knuckle(b,c);
  return [...panels(aroundBack(rearOf(seam)), aroundBack(rearOf(welt))),
    ...bothSides(panel(a1,a,c,c1)), [mirrorPoint(a1),a1,c1,mirrorPoint(c1)]];
}
