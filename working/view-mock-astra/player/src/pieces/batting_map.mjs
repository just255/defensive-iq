// The two paint maps of the left glove. A map keeps its real size, in meters, so a logo is never stretched; only on a hand
// too big for it does it grow, evenly both ways.
const BACK = [.1143,.2286], STRAP = [.2286,.05715];
export const CUFF = .038;  // the glove ends this far up the arm: 1.5 in

// Corners are looked up by the point itself, not by its place: at a seam one place has a u on either side.
export function mapping() {
  const uv = new Map();
  return { at: (point, value) => { uv.set(point, value); return point; }, of: face => face.map(p => uv.get(p)) };
}

// The back of the hand as seen from behind: u from the thumb side to the little finger, v from the end of the cuff to the fingertips.
// `down` is how far a place is from the wrist along the hand, which on a finger follows its bend.
export function backMap(body) {
  const grow = Math.max(1, body.handGirth, (body.hand+CUFF+.004)/BACK[1]);
  return (z, down) => [.5 - z/(BACK[0]*grow), (CUFF+down)/(BACK[1]*grow)];
}

// Where on the back's map each finger's own part of a design is drawn, from u to u. The painter has the same numbers: the zones
// `fingers` and `thumb` of batting_back in gear/maps.mjs. The thumb has what is left beside them, where the designs of the fingers and of the back do not reach.
export const LANES = { thumb: [0,.132], index: [.14,.355], middle: [.36,.57], ring: [.575,.785], pinky: [.79,1] };

// The strap: u around it from the middle of the back, positive toward the little finger; v up from its middle, toward the hand. It is
// an inch wide, so it shows the middle of the map's height.
export const strapMap = (around, up) => [.5 + around/STRAP[0], .5 + up/STRAP[1]];
