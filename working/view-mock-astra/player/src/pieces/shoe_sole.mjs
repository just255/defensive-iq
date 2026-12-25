import { BEND, knuckle, rearOf, toeOf } from './shoe_last.mjs';
import { aroundFront, bothSides, flatLid, gatheredPanels, mirrorPoint, panel, panels } from './shapes.mjs';

const bottom = half => flatLid(half).map(face => face.reverse());

// The dark outsole: its flat underside and the thin edge below the midsole line.
export function soleToe(b, { under, seam }) {
  const low = toeOf(under), high = toeOf(seam), back = [low.at(-1), high.at(-1)];
  return [...bottom(low), ...panels(aroundFront(low), aroundFront(high)), ...bottom(back)];
}

export function soleRear(b, { under, seam }) {
  const low = rearOf(under), high = rearOf(seam);
  const a = under[BEND], c = seam[BEND], a1 = knuckle(b,a), c1 = knuckle(b,c);
  return [
    ...bottom([a1,...low]), ...bothSides(gatheredPanels(high, low, [0,1,1,2,3,4]).map(f => f.reverse())),
    [low.at(-1), mirrorPoint(low.at(-1)), mirrorPoint(high.at(-1)), high.at(-1)],
    ...bothSides(panel(a1,a,c,c1)), [mirrorPoint(a1),a1,c1,mirrorPoint(c1)],
  ];
}
