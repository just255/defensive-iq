import { head_long } from './head.mjs';
import { carry, clearSkin, closed, dressed, needsHead, skinOf } from './lay.mjs';
import { cornerNormals, headScale, mirrored, panel } from './shapes.mjs';
import { nearest, reach, triangles } from './head-shapes.mjs';

const RAISED = .003; // meters from the skin out to the beard's face
const ROOM = .0006;  // and the least of it where a fold of the skin comes near
const UNDER = .0004; // how far below the hair's face it stays there
const CENTER = [0, .055, 0];
const TUCK = [.0035, .002]; // how far the sideburn goes up under the hair's, and how far behind its front edge it stays

// It is drawn on head_long, and lay.mjs carries it to any other. Corners on the skin: a plane of it, by three landmarks, and the place on that plane, as [x, y] seen from
// the front or [z, y] seen from the side. They ride with the plane as the jaw widens. Other corners are landmarks.
const FRONT = [0, 1], SIDE = [2, 1];
const broad = ['wing', 'chin', 'chinSide'], cheek = ['cheek', 'chinSide', 'jaw'],
  flank = ['cheekbone', 'jaw', 'side'], corner = ['jaw', 'hinge', 'side'];
const ON_SKIN = {
  // The mustache: its top and bottom from the middle outward, and where it meets the beard below the clear cheek.
  lipTop: [['septum', 'chin', 'wing'], FRONT, .1425, .288], lipBottom: [['septum', 'chin', 'wing'], FRONT, .153, .239],
  lipEnd: [broad, FRONT, .37, .272], notch: [broad, FRONT, .47, .222],
  // The skin around the mouth: its upper and lower outer corners, and the patch under the lip.
  mouthTop: [broad, FRONT, .35, .224], mouthLow: [broad, FRONT, .355, .142],
  patchSide: [broad, FRONT, .235, .128], patchTop: [['septum', 'chin', 'wing'], FRONT, .167, .166],
  // Up the edge of the cheek to the sideburn, and down in front of the ear.
  cheekLine: [cheek, SIDE, .235, .25], sideburnLow: [flank, SIDE, .03, .285],
  sideburnTop: [flank, SIDE, .01, .415], earTop: [flank, SIDE, -.075, .415],
};
const MIDDLE = [['lipBottom', 'lipTop'], ['chin', 'patchTop'], ['chinUnder', 'chin'], ['throat', 'chinUnder']]; // left edges, going up
const LEFT = [
  ['lipBottom', 'mouthTop', 'lipEnd', 'lipTop'], ['mouthTop', 'mouthLow', 'notch', 'lipEnd'],
  ['patchTop', 'chin', 'patchSide'], ['patchSide', 'chin', 'chinSide', 'mouthLow'], ['mouthLow', 'chinSide', 'cheekLine', 'notch'],
  ['cheekLine', 'chinSide', 'jaw', 'sideburnLow'], ['sideburnLow', 'jaw', 'hinge'], ['sideburnLow', 'hinge', 'earTop', 'sideburnTop'],
  ['chin', 'chinUnder', 'chinSideUnder', 'chinSide'], ['chinSide', 'chinSideUnder', 'jaw'],
  ['chinUnder', 'throat', 'chinSideUnder'], ['chinSideUnder', 'throat', 'jaw'],
];

// The shares of three points that make up a place seen along one axis.
function shares([a, b, c], [i, j], u, v) {
  const area = (p, q, r) => (q[0]-p[0])*(r[1]-p[1]) - (r[0]-p[0])*(q[1]-p[1]);
  const [p, q, r] = [a, b, c].map(point => [point[i], point[j]]), whole = area(p, q, r), at = [u, v];
  return [area(at, q, r) / whole, area(p, at, r) / whole, area(p, q, at) / whole];
}

export const beard_short = {
  name: 'beard_short', joint: 'head', group: 'both', slot: 'beard',
  // `hair` is the cut worn with it, if any: the beard's sideburns run up under that cut's, wherever they end.
  // It goes by the nose and the mouth it is worn with too.
  build(body, joints, { head, hair, nose, mouth } = {}) {
    needsHead(this, head);
    const still = head_long.points({ ...body, jawGirth: 1 }), drawn = head_long.points(body), scale = headScale(body);
    for (const [name, [plane, view, u, v]] of Object.entries(ON_SKIN)) {
      const parts = shares(plane.map(p => still[p]), view, u, v);
      drawn[name] = [0, 1, 2].map(k => plane.reduce((sum, p, n) => sum + parts[n] * drawn[p][k], 0));
    }
    const marks = head.points(body, nose), jut = ['tip', 'bulb'].filter(name => marks[name]).map(name => marks[name].map((v, k) => v * scale[k]));
    const juts = new Set(jut.flatMap(([x, y, z]) => [[x, y, z].join(), [-x, y, z].join()]));
    const skin = head.skin(body, nose).filter(face => !face.some(p => juts.has(p.join()))); // the nose itself stands clear over it
    const way = carry(head_long, head, body, { nose, mouth }), places = {};
    const settle = p => nearest(p, skin).point;
    for (const name of new Set([...LEFT, ...MIDDLE].flat())) {
      const p = way(drawn[name].map((v, k) => v * scale[k]));
      places[name] = ON_SKIN[name] ? settle(p) : p;
    }
    const cut = hair?.lay(body, joints, head), over = new Map();
    if (cut) {
      const [front, back] = cut.burn, hairs = triangles(cut.outer);
      places.sideburnLow = settle([places.sideburnLow[0], places.sideburnLow[1], front[2] + TUCK[1]]); // one line down from the hair
      [['sideburnTop', [front[0], front[1] + TUCK[0], front[2] - TUCK[1]]], ['earTop', [back[0], back[1] + TUCK[0], back[2]]]].forEach(([name, p]) => {
        const { point, out } = nearest(p, skin);
        places[name] = point;
        over.set(point.join(), reach(point, out, hairs) - UNDER); // the hair's face is that far off the skin there
      });
    }
    const at = name => places[name], other = ([x, y, z]) => [-x, y, z];
    const left = LEFT.flatMap(face => face.length === 4 ? panel(...face.map(at)) : [face.map(at)]);
    const faces = [...left, ...mirrored(left), ...MIDDLE.map(([low, high]) => [other(at(low)), at(low), at(high), other(at(high))])];
    const normals = cornerNormals(faces);
    const raise = p => {
      const n = normals.get(p.join()), length = Math.hypot(...n), limit = over.get([Math.abs(p[0]), p[1], p[2]].join());
      const off = Math.min(RAISED, Math.max(ROOM, limit ?? RAISED));
      return p.map((v, k) => v + off * n[k] / length);
    };
    const raised = triangles(faces.map(face => face.map(raise)).flatMap(face => face.length === 4 ? panel(...face) : [face])), clear = clearSkin(raised, skin, CENTER, ROOM);
    const outer = raised.map(face => face.map(clear));
    return dressed('beard', { outer, walls: closed(outer, skinOf(head, body, joints)) }, joints);
  },
};
