import { closeHand } from './bat_grip.mjs';
import { DIGITS, bareForearm, bareHand } from './batting_hand.mjs';
import { cuffLeather } from './batting_cuff.mjs';
import { digitLeather } from './batting_fingers.mjs';
import { LANES, backMap, mapping } from './batting_map.mjs';
import { handLeather, knucklePads } from './batting_palm.mjs';
import { mirrored, surface } from './shapes.mjs';

// The batting gloves: a skin of leather over the bare hand, worn instead of it. Each glove is a palm with its cuff on the wrist joint and
// fifteen finger parts on the bare fingers' own joints; closed around the bat it is one piece on the wrist.
const covers = 'hands';
const FINGER_ZONES = { back: 'batting_fingers', breaks: 'batting_trim', side: 'batting_fingers', palm: 'batting_palm' };

// The left glove, open, from the wrist: patches { color, map, faces, uv } of the palm and of each finger part.
function leather(body) {
  const map = mapping(), back = backMap(body), bare = bareHand(body);
  const palm = handLeather(bare, map, back), pads = knucklePads(body, palm.back, map, back), cuff = cuffLeather(bareForearm(body), palm.wrist, map, back);
  const patch = (color, faces, name) => ({ color, map: name, faces, uv: name && faces.map(map.of) });
  const digits = Object.fromEntries(DIGITS.map(digit => [digit, digitLeather(bare.digits[digit], map, back, LANES[digit], digit === 'thumb')
    .map(part => Object.entries(part).filter(([,faces]) => faces.length).map(([zone, faces]) => patch(FINGER_ZONES[zone], faces, zone === 'palm' ? undefined : 'batting_back')))]));
  return { centers: Object.fromEntries(DIGITS.map(digit => [digit, bare.digits[digit].centers])), digits, palm: [
    patch('batting_back', [...palm.back, ...cuff.back], 'batting_back'), patch('batting_knuckles', pads, 'batting_back'),
    patch('batting_palm', [...palm.palm, ...cuff.palm]), patch('batting_fingers', palm.end), patch('batting_trim', [...cuff.trim, ...cuff.tabEdge]),
    patch('batting_strap', cuff.strap, 'batting_strap'), patch('batting_strap', cuff.strapEdge)] };
}

// Patches on a side's wrist. The canvas has to be flipped on the left hand for a word to read, since its thumb is on the other side.
function worn(patches, side, joints) {
  return patches.map(({ color, map, faces, uv }) => {
    const right = side === 'R';
    const made = surface(color, right ? mirrored(faces) : faces, [1,1,1], joints.at['wrist.'+side]);
    return map ? { ...made, map, mirror: !right, uv: right ? uv.map(face => face.slice().reverse()) : uv } : made;
  });
}

function closed(body, joints) {
  const { palm, digits, centers } = leather(body), facesOf = patches => patches.flatMap(p => p.faces);
  // closeHand() takes every finger part from its own joint, and gives back the same faces in the same order, the thumb last.
  const bent = closeHand(body, joints, facesOf(palm), Object.fromEntries(DIGITS.map(digit => [digit, { centers: centers[digit],
    parts: digits[digit].map((part, i) => facesOf(part).map(face => face.map(p => p.map((v,k) => v-centers[digit][i][k])))) }])));
  return [palm, ...[...DIGITS.slice(1), DIGITS[0]].flatMap(digit => digits[digit])].flatMap((patches, i) => {
    let from = 0;
    return patches.map(patch => ({ ...patch, faces: bent[i].slice(from, from += patch.faces.length) }));
  });
}

const piece = (name, joint, side, build, group = 'option') => ({ name: name+'.'+side, joint: joint+'.'+side, group, slot: 'battinggloves', covers, build });

export function battingGlove(side) {
  return [
    piece('batting_glove', 'wrist', side, (body, joints) => worn(leather(body).palm, side, joints)),
    ...DIGITS.flatMap(digit => [0,1,2].map(i => piece('batting_'+digit+(i+1), digit+(i+1), side, (body, joints) => worn(leather(body).digits[digit][i], side, joints)))),
  ];
}

// Closed around the bat where it hangs at ease, for the hand that bat_hold.mjs hangs it from.
export const battingGrip = side => piece('batting_grip', 'wrist', side, (body, joints) => worn(closed(body, joints), side, joints));
