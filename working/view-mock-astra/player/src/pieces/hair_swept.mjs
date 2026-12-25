import { head_long } from './head.mjs';
import { dressed, layHair, needsHead } from './lay.mjs';
import { panel } from './shapes.mjs';

// Fractions like the head's landmarks. The short sides mirror each other; the long top and the fringe do not: they
// sweep from his right (-x) forward and across to his left.
const onSide = (y, z) => [.79 + .08 * (y - .48) - .25 * z, y, z]; // the flat plane over the temple and the ear
const BEND = .62; // of the way down from the back to the nape
const SIDE = {
  temple: onSide(.585, .015), burnFront: onSide(.4, .02), burnBack: onSide(.4, -.075), earFront: onSide(.51, -.07),
  earTop: onSide(.568, -.105), earBack: onSide(.55, -.205), behindEar: [.71, .38, -.235], nape: [.42, .225, -.262],
  low: onSide(.7, .02), lowBack: onSide(.655, -.22), back: [.52, .69, -.424],
  bend: [.52 - .1 * BEND, .69 - .465 * BEND, -.424 + .162 * BEND], // on the flat back, which bends here over a fuller skull
  wide: [.8, .775, .06], wideBack: [.872, .806, -.225],
};
const POINTS = {
  ...Object.fromEntries(Object.entries(SIDE).flatMap(([name, [x, y, z]]) => [[name + 'L', [x, y, z]], [name + 'R', [-x, y, z]]])),
  // The lower edge of the fringe, from his right to its tip and the notch behind it, and the crest above that edge.
  hem0: [-.64, .757, .235], hem1: [-.08, .72, .398], hem2: [.3, .66, .366], tip: [.6, .645, .232], notch: [.47, .688, .305], hem3: [.69, .685, .15],
  crest0: [-.63, .835, .27], crest1: [-.05, .805, .424], crest2: [.56, .738, .285],
  // The sweep over the forehead, the ridges along the top, and the flat crown.
  sweep0: [-.41, .89, .3], sweep1: [.08, .935, .275], sweep2: [.43, .84, .31],
  ridgeL: [.51, .9, .19], ridgeR: [-.47, .945, .17], ridgeBackL: [.66, .94, -.18], ridgeBackR: [-.6, .955, -.18],
  crownL: [.36, 1.015, .09], crownR: [-.3, 1.018, .09], crownBackL: [.36, 1.018, -.19], crownBackR: [-.3, 1.02, -.19],
  topBackL: [.3, .915, -.372], topBackR: [-.5, .9, -.36],
};
const SIDES = [
  ['temple', 'burnFront', 'burnBack'], ['temple', 'burnBack', 'earFront'], ['temple', 'earFront', 'low'], ['low', 'earFront', 'earTop'],
  ['low', 'earTop', 'lowBack'], ['earTop', 'earBack', 'lowBack'],
  ['lowBack', 'earBack', 'behindEar'], ['lowBack', 'behindEar', 'back'], ['behindEar', 'nape', 'bend'], ['behindEar', 'bend', 'back'],
  ['low', 'lowBack', 'wideBack', 'wide'], ['lowBack', 'back', 'wideBack'],
  ['wideBack', 'back', 'topBack'], ['wideBack', 'topBack', 'ridgeBack'], ['wide', 'wideBack', 'ridgeBack', 'ridge'],
  ['ridgeBack', 'topBack', 'crownBack'], ['ridge', 'ridgeBack', 'crownBack', 'crown'],
];
const TOP = [
  ['backL', 'bendL', 'bendR', 'backR'], ['bendL', 'napeL', 'napeR', 'bendR'], ['backR', 'topBackR', 'topBackL', 'backL'],
  ['topBackL', 'topBackR', 'crownBackR', 'crownBackL'], ['crownL', 'crownBackL', 'crownBackR', 'crownR'],
  // His left: the fringe ends in the tip.
  ['hem3', 'templeL', 'lowL'], ['hem3', 'lowL', 'wideL'], ['notch', 'hem3', 'crest2'], ['hem3', 'wideL', 'crest2'], ['hem2', 'tip', 'notch'],
  ['hem2', 'notch', 'crest2'], ['hem1', 'hem2', 'crest2'], ['hem1', 'crest2', 'crest1'],
  ['crest1', 'crest2', 'sweep2'], ['crest1', 'sweep2', 'sweep1'], ['crest2', 'wideL', 'sweep2'], ['sweep2', 'wideL', 'ridgeL'], ['sweep1', 'sweep2', 'ridgeL'],
  // His right: the sweep starts.
  ['templeR', 'hem0', 'lowR'], ['lowR', 'hem0', 'wideR'], ['hem0', 'crest0', 'wideR'], ['hem0', 'hem1', 'crest1', 'crest0'],
  ['crest0', 'crest1', 'sweep0'], ['crest1', 'sweep1', 'sweep0'], ['wideR', 'crest0', 'sweep0'], ['wideR', 'sweep0', 'ridgeR'],
  ['sweep0', 'sweep1', 'ridgeR'], ['ridgeR', 'sweep1', 'crownR'], ['sweep1', 'crownL', 'crownR'], ['sweep1', 'ridgeL', 'crownL'],
];

export const hair_swept = {
  name: 'hair_swept', joint: 'head', group: 'both', slot: 'hair',
  build(body, joints, { head } = {}) {
    needsHead(this, head);
    return dressed('hair', this.lay(body, joints, head), joints);
  },
  // The cut on this head: see layHair().
  lay(body, joints, head, over) {
    const names = [...SIDES.map(face => face.map(name => name + 'L')), ...SIDES.map(face => face.map(name => name + 'R').reverse()), ...TOP];
    const at = Object.fromEntries(Object.entries(POINTS).map(([name, [x, y, z]]) =>
      // The sideburns end on the beard, over the jaw, and widen with it.
      [name, [name.startsWith('burn') ? x * (1 + .3 * (body.jawGirth - 1)) : x, y, z]]));
    const faces = names.flatMap(face => face.length === 4 ? panel(...face.map(name => at[name])) : [face.map(name => at[name])]);
    return layHair(faces, [at.burnFrontL, at.burnBackL], head_long, head, body, joints, over);
  },
};
