import { bothSides, level, needsHead } from './lay.mjs';

// Each brow is one or more convex outlines, counterclockwise: how far along from the head's inner end of a brow to its outer
// one, and how far up from the foot of its brows, in heads.
const wedge = .09 / .57; // the outer end is cut back this far
const SHAPES = {
  straight: [[[0, 0], [1, -.008], [1 - wedge, .048], [0, .056]]],
  arched: [[[0, -.006], [.58, .02], [.58, .057], [0, .032]], [[.58, .02], [1.02, -.014], [.97, .008], [.58, .057]]],
  angled: [[[0, -.012], [1, .026], [.9, .062], [0, .032]]],
  thick: [[[-.03, -.006], [1.04, -.01], [.94, .058], [.8, .066], [-.03, .066]]],
  thin: [[[0, 0], [1, .01], [.425 / .515, .041], [.355 / .515, .0397], [0, .031]]],
  low: [[[-.14, -.044], [1.06, -.036], [1, -.014], [-.14, -.004]]],
};
const CLEAR = .008; // from the lid line up to a brow, in heads

const height = (line, x) => { // of a line that goes outward, at x; nothing past its ends
  for (let i = 1; i < line.length; i++) {
    const [[a, up], [b, on]] = [line[i - 1], line[i]];
    if (x >= a && x <= b && b > a) return up + (on - up) * (x - a) / (b - a);
  }
};

export const brows = Object.entries(SHAPES).map(([name, outlines]) => ({
  name: 'brows_' + name, joint: 'head', group: 'both', slot: 'brows',
  // On this head, over these eyes: a brow that would come too near a lid moves up as a whole.
  outlines(head, eyes) {
    const [inner, outer, foot] = head.place.brows;
    const placed = outlines.map(outline => outline.map(([along, up]) => level([inner + along * (outer - inner), foot + up])));
    if (!eyes) return placed;
    const lid = eyes.lid(head), under = placed.map(([a, b]) => [a, b]);
    const spots = [...lid, ...under.flat()].map(([x]) => x);
    const lift = Math.max(0, ...spots.flatMap(x => under.map(line => (height(lid, x) ?? -1) + CLEAR - (height(line, x) ?? 9))));
    return placed.map(outline => outline.map(([x, y]) => [x, y + lift]));
  },
  build(body, joints, { head, eyes, nose } = {}) {
    needsHead(this, head);
    return [bothSides('hair', this.outlines(head, eyes), head.planes(body, nose), .6, body, joints)];
  },
}));
