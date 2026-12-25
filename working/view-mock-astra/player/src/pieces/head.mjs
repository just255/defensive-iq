import { headScale, mirrored, surface } from './shapes.mjs';
import { across, reach, triangles } from './head-shapes.mjs';

// How much of the jaw's girth each landmark takes; the rest take none.
const JAW = { cheek: .6, chin: 1, chinSide: 1, jaw: 1, hinge: .4, chinUnder: 1, chinSideUnder: 1, throat: .5, jawInside: .5, earLobeFront: .4 };

// A head is its own table of landmarks under the shared faces: the left half, as fractions of the half-width, the height
// and the full depth about the head joint.
//   list    its faces, by name in FACES
//   turn    how fast the broad plane, which carries the eye, the cheek and the side of the chin, falls back toward the ear
//   onFace  a point of that plane
//   onEar   a point of the flat plane of the ear's rim, which stands out from the skull toward the back and tapers in to the lobe
//   place   where its features go: eyes, the inner and outer end and the top; brows, the inner and outer end, the foot and the
//           top; mouth, the half-width, bottom and top of its line
//   own     the features it has unless others are chosen, by the names of their pieces
//   jaw     where its landmarks take another share of the jaw's girth than JAW says, so the cheek stays full on every body
//   girth   how much of the jaw's girth it takes, against head_square; a narrow jaw that takes it all lets the neck through
const broad = (turn, front, slope) => (x, y) => [x, y, front - turn * x - slope * y];
const HEADS = {
  // Full cheeks: from the outer end of the brow and the cheek the face turns back to the ear by small steps.
  square: head('square', .34, broad(.34, .537, .12), (y, z) => [.905 - 1.2 * (z + .055) + .25 * (y - .5), y, z],
    { place: { eyes: [.22, .62, .535], brows: [.13, .7, .592, .648], mouth: [.33, .2, .222] },
      own: { eyes: 'eyes_calm', brows: 'brows_straight', mouth: 'mouth_flat', nose: 'nose_regular' } }, 1, (onFace, onEar) => ({
    // The crown and the back of the skull.
    crownFront: [.45, .922, .14], crownBack: [.45, .935, -.17], backTop: [.46, .815, -.318], backSide: [.77, .62, -.27],
    back: [.44, .56, -.412], backLow: [.77, .44, -.262], backUnder: [.47, .39, -.38], nape: [.4, .17, -.17],
    sideTop: [.845, .785, -.16], side: [.887, .5, -.1],
    // The forehead and the brow ridge, one soft ledge just under the brows.
    hairline: [.45, .805, .295], temple: [.799, .72, .065], brow: [.19, .575, .408], browEnd: onFace(.735, .55),
    // The nose.
    root: [.115, .55, .412], socket: onFace(.19, .55), tip: [.12, .355, .478], wing: onFace(.23, .325), septum: [.12, .295, .4195],
    // The face and the jaw.
    cheekbone: [.883, .482, .035], cheek: onFace(.678, .341), chin: onFace(.34, .03), chinSide: onFace(.5, .03),
    jaw: [.84, .135, -.08], hinge: [.87, .33, -.115], mastoid: [.56, .24, -.15],
    // Under the jaw, closed inside the neck.
    chinUnder: [.31, -.018, .385], chinSideUnder: [.45, -.018, .315], throat: [.4, .06, .1], jawInside: [.42, .2, -.1],
    // The ear: its rim, its hollow and its root inside the skull.
    earFront: onEar(.5, -.055), earTopFront: onEar(.595, -.11), earTopBack: onEar(.595, -.225), earBack: onEar(.52, -.28),
    earLow: onEar(.365, -.25), earLobe: onEar(.31, -.145), earLobeFront: onEar(.325, -.075),
    hollowFront: onEar(.48, -.095), hollowTop: onEar(.545, -.135), hollowBack: onEar(.505, -.235), hollowLow: onEar(.375, -.165),
    hollowDeep: [.93, .465, -.18], rootTop: [.82, .53, -.15], rootLow: [.76, .36, -.16],
  }), { cheekbone: .266, cheek: .227, hinge: .433 }),
  // Longer and narrower: a rounded chin, a long nose with a full tip, and small ears close to the skull.
  long: head('long', .36, broad(.36, .47, .124), (y, z) => [.735 - .95 * (z + .064) + .25 * (y - .5), y, z],
    { place: { eyes: [.172, .55, .546], brows: [.115, .63, .579, .617], mouth: [.285, .199, .213] },
      own: { eyes: 'eyes_long', brows: 'brows_thin', mouth: 'mouth_flat', nose: 'nose_regular' } }, .6, (onFace, onEar) => ({
    crownFront: [.36, .9, .12], crownBack: [.36, .915, -.18], backTop: [.42, .8, -.335], backSide: [.64, .69, -.27],
    back: [.4, .5, -.35], backLow: [.62, .43, -.22], nape: [.4, .26, -.2],
    sideTop: [.7, .76, -.14], side: [.74, .5, -.1],
    hairline: [.36, .79, .275], temple: [.66, .71, .09], brow: [.19, .588, .342], browEnd: onFace(.69, .56),
    root: [.105, .556, .357], socket: onFace(.18, .56), bulb: [.115, .39, .474], tip: [.14, .338, .478], wing: onFace(.255, .33), septum: [.14, .298, .393],
    cheekbone: onFace(.72, .47), cheek: onFace(.61, .35), chin: onFace(.2, .042), chinSide: onFace(.475, .087),
    jaw: [.75, .185, -.025], hinge: [.735, .33, -.105], mastoid: [.64, .3, -.2],
    chinUnder: [.17, .01, .31], chinSideUnder: [.4, .058, .19], throat: [.33, .035, .1], jawInside: [.45, .24, -.13],
    earFront: onEar(.505, -.064), earTopFront: onEar(.552, -.105), earTopBack: onEar(.552, -.19), earBack: onEar(.5, -.233),
    earLow: onEar(.385, -.206), earLobe: onEar(.342, -.142), earLobeFront: onEar(.352, -.072),
    hollowFront: onEar(.48, -.095), hollowTop: onEar(.518, -.135), hollowBack: onEar(.488, -.2), hollowLow: onEar(.4, -.15),
    hollowDeep: [.76, .465, -.15], rootTop: [.7, .52, -.14], rootLow: [.66, .37, -.14],
  })),
};
function head(list, turn, onFace, onEar, features, girth, landmarks, jaw) {
  return { list, turn, onFace, ...features, girth, points: landmarks(onFace, onEar), jaw: { ...JAW, ...jaw } };
}
const ON_FACE = ['cheek', 'chin', 'chinSide']; // these slide along the broad plane as they widen, so it stays flat

// Faces across the middle: each is its left edge, going up. The first is under the chin, the next five are the front.
const MIDDLE = [
  ['chinUnder', 'chin'], ['chin', 'septum'], ['septum', 'tip'], ['tip', 'root'], ['root', 'brow'], ['brow', 'hairline'],
  ['hairline', 'crownFront'], ['crownFront', 'crownBack'], ['crownBack', 'backTop'], ['backTop', 'back'], ['back', 'nape'],
  ['nape', 'throat'], ['throat', 'chinUnder'],
];
const FOREHEAD = [['hairline', 'brow', 'browEnd'], ['hairline', 'browEnd', 'temple'], ['brow', 'root', 'socket'], ['brow', 'socket', 'browEnd']];
const NOSE = [['root', 'tip', 'wing'], ['root', 'wing', 'socket'], ['tip', 'septum', 'wing'], ['chin', 'wing', 'septum']];
const CHIN = [['wing', 'chin', 'chinSide'], ['wing', 'chinSide', 'cheek']];
const UNDER = [
  ['chin', 'chinUnder', 'chinSideUnder'], ['chin', 'chinSideUnder', 'chinSide'], ['chinSide', 'chinSideUnder', 'jaw'],
  ['chinUnder', 'throat', 'chinSideUnder'], ['chinSideUnder', 'throat', 'jaw'], ['throat', 'jawInside', 'jaw'],
  ['jaw', 'jawInside', 'hinge'], ['hinge', 'jawInside', 'mastoid'], ['jawInside', 'nape', 'mastoid'], ['throat', 'nape', 'jawInside'],
];
const SKULL = [
  ['browEnd', 'cheekbone', 'temple'], ['temple', 'cheekbone', 'side'], ['temple', 'side', 'sideTop'],
  ['side', 'backLow', 'backSide'], ['side', 'backSide', 'sideTop'], ['side', 'hinge', 'mastoid'], ['side', 'mastoid', 'backLow'],
];
const CROWN = [
  ['backLow', 'back', 'backSide'], ['backSide', 'back', 'backTop'],
  ['crownFront', 'hairline', 'temple'], ['crownFront', 'temple', 'sideTop'], ['crownFront', 'sideTop', 'crownBack'],
  ];
// The ear: the rim, the hollow and the back.
const EAR = [
  ['earFront', 'earLobeFront', 'hollowFront'], ['earLobeFront', 'hollowLow', 'hollowFront'], ['earLobeFront', 'earLobe', 'hollowLow'],
  ['earLobe', 'earLow', 'hollowLow'], ['earLow', 'hollowBack', 'hollowLow'], ['earLow', 'earBack', 'hollowBack'],
  ['earBack', 'earTopBack', 'hollowBack'], ['earTopBack', 'hollowTop', 'hollowBack'], ['earTopBack', 'earTopFront', 'hollowTop'],
  ['earTopFront', 'hollowFront', 'hollowTop'], ['earTopFront', 'earFront', 'hollowFront'],
  ['hollowFront', 'hollowLow', 'hollowDeep'], ['hollowLow', 'hollowBack', 'hollowDeep'],
  ['hollowBack', 'hollowTop', 'hollowDeep'], ['hollowTop', 'hollowFront', 'hollowDeep'],
  ['earFront', 'earTopFront', 'rootTop'], ['earTopFront', 'earTopBack', 'rootTop'], ['earTopBack', 'earBack', 'rootTop'],
  ['earBack', 'rootLow', 'rootTop'], ['earBack', 'earLow', 'rootLow'], ['earLow', 'earLobe', 'rootLow'],
  ['earLobe', 'earLobeFront', 'rootLow'], ['earLobeFront', 'earFront', 'rootLow'], ['earFront', 'rootTop', 'rootLow'],
];
// The left half of each head: `front` is what is seen from the front and carries the eyes and the mouth.
const FACES = {
  square: {
    middle: MIDDLE.flatMap(face => face.join() === 'back,nape' ? [['back', 'backUnder'], ['backUnder', 'nape']] : [face]),
    front: [
      ...FOREHEAD, ...NOSE, ['socket', 'wing', 'cheek', 'browEnd'], ...CHIN, ['browEnd', 'cheek', 'cheekbone'],
    ],
    rest: [
      ['cheek', 'chinSide', 'jaw'], ['cheek', 'jaw', 'cheekbone'], ['cheekbone', 'jaw', 'hinge'], ['cheekbone', 'hinge', 'side'], ...UNDER, ...SKULL,
      ['mastoid', 'nape', 'backUnder'], ['mastoid', 'backUnder', 'backLow'], ['backLow', 'backUnder', 'back'], ...CROWN, ['crownBack', 'sideTop', 'backTop'], ['sideTop', 'backSide', 'backTop'], ...EAR,
    ],
  },
  // A full tip to the nose has a landmark more, and the bridge ends on it.
  long: {
    middle: MIDDLE.flatMap(face => face.join() === 'tip,root' ? [['tip', 'bulb'], ['bulb', 'root']] : [face]),
    front: [
      ...FOREHEAD, ['root', 'bulb', 'wing'], ['bulb', 'tip', 'wing'], ...NOSE.slice(1),
      ['socket', 'wing', 'cheekbone', 'browEnd'], ...CHIN, ['wing', 'cheek', 'cheekbone'],
    ],
    rest: [
      ['cheekbone', 'cheek', 'jaw'], ['cheek', 'chinSide', 'jaw'], ['cheekbone', 'jaw', 'side'], ['jaw', 'hinge', 'side'], ...UNDER, ...SKULL,
      ['mastoid', 'nape', 'backLow'], ['backLow', 'nape', 'back'], ...CROWN, ['crownBack', 'sideTop', 'backSide'], ['crownBack', 'backSide', 'backTop'], ...EAR,
    ],
  },
};

// The landmarks of a head on this body. A `nose` of nose.mjs reshapes the one the head has, on the planes it stands on:
//   wide  how many times as wide;  low  how much lower its tip and wings lie;  out  how much farther the tip stands out
export function headPoints(body, name, nose) {
  const { turn, girth, onFace, jaw } = HEADS[name], points = { ...HEADS[name].points };
  if (nose?.shape) {
    const { wide, low, out } = nose.shape, part = (share, [x, y, z]) => [x * wide, y - share * low, z + share * out];
    const { root, bulb, tip, septum, wing } = points;
    Object.assign(points, { tip: part(1, tip), septum: [septum[0] * wide, septum[1] - low, septum[2]],
      wing: onFace(wing[0] * (1 + .5 * (wide - 1)), wing[1] - low), root: [root[0] * (1 + .5 * (wide - 1)), root[1], root[2]] });
    if (bulb) points.bulb = part(.8, bulb);
  }
  return Object.fromEntries(Object.entries(points).map(([landmark, [x, y, z]]) => {
    const wider = x * (body.jawGirth - 1) * (jaw[landmark] ?? 0) * girth;
    return [landmark, [x + wider, y, ON_FACE.includes(landmark) ? z - turn * wider : z]];
  }));
}

function headFaces(body, name, nose) {
  const at = headPoints(body, name, nose), { middle, front, rest } = FACES[HEADS[name].list];
  const place = faces => faces.map(face => face.map(landmark => at[landmark]));
  return { middle: middle.map(([low, high]) => across(at[low], at[high])), front: place(front), rest: place(rest) };
}

// The planes of the middle that are seen from the front: those above the chin, up to the hairline.
const frontMiddle = middle => middle.slice(1, middle.length - MIDDLE.length + 6);

// The planes seen from the front, for what lies on them: the eyes, the brows and the mouth.
function facePlanes(body, name, nose) {
  const { middle, front } = headFaces(body, name, nose);
  return [...frontMiddle(middle), ...front];
}

// What hair and beards are laid on, in meters about the head joint.
// The skin without the ears, as triangles.
function headSkin(body, name, nose) {
  const { front, rest, middle } = headFaces(body, name, nose), left = [...front, ...rest.slice(0, -EAR.length)], scale = headScale(body);
  return triangles([...middle, ...left, ...mirrored(left)]).map(face => face.map(p => p.map((v, k) => v * scale[k])));
}

// Places that mean the same on every head, always in this order: the landmarks of the face and the ears, the ends of the
// mouth, the top of the brows, the neck, and where the skull is met in fixed directions, given as how far around from the front and how far up, in degrees.
const SAME = ['hairline', 'temple', 'brow', 'browEnd', 'root', 'socket', 'wing', 'septum', 'cheek', 'chin', 'chinSide', 'jaw', 'chinUnder',
  'chinSideUnder', 'throat', 'earFront', 'earTopFront', 'earTopBack', 'earBack', 'earLow', 'earLobe', 'earLobeFront'];
const AROUND = [[110, 40], [110, 65], [140, -25], [140, 10], [140, 40], [155, 65], [180, -10], [180, 15], [180, 40], [180, 65], [40, 65], [0, 90]];
const MIDST = [0, .11, -.01];
// The back of the neck, the same under every head.
const NECK = [[0, .2, -.3], [.42, .2, -.22]];
// With a `face` they go by its nose and the room its mouth takes, for a beard.
function headGuides(body, name, face) {
  const at = headPoints(body, name, face?.nose), scale = headScale(body), skin = headSkin(body, name, face?.nose), { place } = HEADS[name];
  const [half, low, high] = place.mouth, brow = place.brows[3], room = face?.mouth?.room(place.mouth) ?? { half, ends: [low, high], middle: [low, high] };
  const meters = p => p.map((v, k) => v * scale[k]);
  const seen = [...room.ends.map(y => [room.half, y]), [.3, brow], [.55, brow], ...(face ? room.middle.map(y => [0, y]) : [])].map(([x, y]) => {
    const from = meters([x, y, 0]);
    return [from[0], from[1], reach(from, [0, 0, 1], skin)];
  });
  const skull = AROUND.map(([around, up]) => {
    const [a, b] = [around, up].map(v => v * Math.PI / 180), way = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    const far = reach(MIDST, way, skin);
    return MIDST.map((v, k) => v + far * way[k]).map((v, k) => k || Math.abs(v) > 1e-9 ? v : 0);
  });
  const left = [...SAME.map(landmark => meters(at[landmark])), ...seen, ...skull, ...NECK.map(meters)];
  return [...left, ...left.filter(([x]) => x).map(([x, y, z]) => [-x, y, z])];
}

// The build is the skin alone, with the nose that is chosen; eyes, brows and mouth are pieces of their own.
const headPiece = name => ({
  points: (body, nose) => headPoints(body, name, nose), skin: (body, nose) => headSkin(body, name, nose),
  planes: (body, nose) => facePlanes(body, name, nose), guides: (body, face) => headGuides(body, name, face),
  place: HEADS[name].place, own: HEADS[name].own,
  name: 'head_' + name, joint: 'head', group: 'both', slot: 'head',
  build(body, joints, { nose } = {}) {
    const { middle, front, rest } = headFaces(body, name, nose), left = [...front, ...rest];
    return [surface('skin', [...middle, ...left, ...mirrored(left)], headScale(body), joints.at.head)];
  },
});
// The skull a hat is sized from, in the head's own fractions: its half-width, front and back at the height of a hat's band,
// how far back it goes lower down, and the outermost place of the ear, [across, forward].
export const head_square = { ...headPiece('square'), skull: { side: .875, front: .365, back: .395, low: .421, ear: [1.18, -.28] } };
export const head_long = { ...headPiece('long'), skull: { side: .72, front: .315, back: .355, low: .38, ear: [.9, -.233] } };
