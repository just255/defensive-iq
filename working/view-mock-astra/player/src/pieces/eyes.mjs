import { head_long, head_square } from './head.mjs';
import { bothSides, level, needsHead } from './lay.mjs';
import { cut } from './shapes.mjs';

// Each is drawn in the fractions of the head it is `on`, and goes to the same place on any other: its ends and its top.
//   eye    inner end, outer end, bottom, top
//   round  how far the two ends sit below the top; 0 is a flat lid
//   iris   middle across, middle up, half-width, half-height; the lids cut off what is outside the eye
//   lid    thickness of the upper lid line
//   lash   color of the upper lid line, if it is not the hair's
//   hood   how far a lid that hangs down reaches up from its line, which falls by `droop` toward the outer end
// The color of the iris is the page's: the surface is called 'iris', as skin is 'skin' and hair 'hair'.
const SETS = {
  calm: { on: head_square, eye: [.22, .62, .455, .535], round: 0, iris: [.36, .5, .082, .056], lid: .013 },
  focused: { on: head_square, eye: [.22, .62, .455, .512], round: 0, iris: [.36, .487, .078, .045], lid: .012 },
  sleepy: { on: head_square, eye: [.22, .63, .440, .486], round: 0, iris: [.37, .486, .084, .050], lid: .015, hood: .040, droop: .008 },
  round: { on: head_square, eye: [.22, .63, .434, .534], round: .036, iris: [.38, .495, .092, .052], lid: .016 },
  long: { on: head_long, eye: [.172, .55, .506, .546], round: 0, iris: [.31, .534, .08, .034], lid: .018, lash: 'web' },
};

const ring = ([x, y, across, up], corners) => Array.from({ length: corners }, (_, i) => {
  const turn = (i + .5) * 2 * Math.PI / corners;
  return [x + across * Math.cos(turn), y + up * Math.sin(turn)];
});
const inside = (outline, border) => border.reduce((part, p, i) => cut(part, p, border[(i + 1) % border.length]), outline);

// The flat shapes of his left eye on a head, seen from the front, with how many times LIFT each stands off the skin.
function drawing({ on, eye: [inner, outer, low, high], round, iris, lid, lash = 'hair', hood = 0, droop = 0 }, head) {
  const [a, b, up] = on.place.eyes, [c, d, top] = head.place.eyes;
  const place = ([x, y]) => level([c + (x - a) * (d - c) / (b - a), y + top - up]);
  const upper = round
    ? [[outer, high - round], [outer - .12, high], [inner + .1, high], [inner, high - round]]
    : [[outer, high - droop], [inner, high]];
  const white = [[inner + .02 + round, low], [outer - .1, low], ...upper];
  const lidLine = upper.slice(1).map((p, i) => {
    const q = upper[i];
    return [p, q, [q[0], q[1] + lid], [p[0], p[1] + lid]];
  });
  const hung = hood ? [[[inner, high], [outer, high - droop], [outer - .06, high + lid + hood - droop], [inner + .05, high + lid + hood]]] : [];
  const pupil = [iris[0], iris[1], iris[2] * .5, iris[3] * .5];
  return [
    ['eye', 1, [white]],
    ['iris', 1.4, [inside(ring(iris, 8), white)]],
    ['pupil', 1.8, [inside(ring(pupil, 8), white)]],
    [lash, 1.8, lidLine],
    ...(hung.length ? [['eyelid', 1.2, hung]] : []),
  ].map(([color, layer, outlines]) => [color, layer, outlines.map(outline => outline.map(place))]);
}

export const eyes = Object.entries(SETS).map(([name, numbers]) => ({
  name: 'eyes_' + name, joint: 'head', group: 'both', slot: 'eyes',
  // The upper edge of the lid line on this head, from the inner end outward, for the brows to keep clear of.
  lid(head) {
    const [, , , lids] = drawing(numbers, head);
    return lids[2].flatMap(([p, q, r, s]) => [r, s]).sort((p, q) => p[0] - q[0]);
  },
  build(body, joints, { head, nose } = {}) {
    needsHead(this, head);
    return drawing(numbers, head).map(([color, layer, outlines]) => bothSides(color, outlines, head.planes(body, nose), layer, body, joints));
  },
}));
