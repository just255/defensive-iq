import { head_square } from './head.mjs';
import { backedPatch, gatheredStrip, headScale, loopPanels, mirrored, panel, surface } from './shapes.mjs';
import { HAT_ROUND, across, buckle, dome, sections, sweep } from './head-shapes.mjs';
import { fitHat } from './wear.mjs';

const other = ([x, y, z]) => [-x, y, z];
const both = half => [...half, ...mirrored(half)];
const whole = half => [...half.map(other).reverse(), ...half.filter(([x]) => x)]; // a path from his right, by its left half
const STRAP = 'pupil';

// The skull cap: round, over the ears, and down over the nape.
const CREST = [0, 1.108, -.03];
const rings = sections(HAT_ROUND, [
  [.72, 1.08, .448, .49, .05], [.94, .96, .385, .425, .02], [1.07, .58, .215, .255],
]);
const low = rings[0].slice(0, HAT_ROUND.length);
const hem = [
  [.432, .7, .45], [.865, .68, .29], [1.08, .64, .055], [1.07, .63, -.17],
  [1.04, .56, -.3], [.94, .43, -.365], [.8, .365, -.4], [.42, .335, -.475],
];
function skullCap() {
  const edge = [...hem, ...hem.map(other).reverse()];
  const inner = edge.map(([x, y, z]) => [.5 * x, y + .06, .5 * z]);
  return [...dome(rings, CREST), ...both(gatheredStrip(hem, low, [0, 1, 2, 3, 3, 4, 4, 5])), across(hem[0], low[0]),
    across(other(hem.at(-1)), other(low[5])), ...loopPanels(inner, edge)];
}

// The cage: one frame around the face, and the bars it carries.
const TOP = [0, .905, .455], TEMPLE = [1.16, .65, .21], CHEEK = [1.1, .41, .19], JAW = [.93, .195, .25];
const LIP = [.36, .125, .56], CHIN = [0, -.165, .47];
const TOP_SIDE = [.5, .875, .47];
const frame = (top, side) => [CHIN, ...whole([top, side, TEMPLE, CHEEK, JAW, [.42, -.15, .425]]), CHIN];
const SIDE_BARS = [[TEMPLE, [.76, .668, .385]], [CHEEK, [.66, .41, .435], [.46, .137, .54]]];
const middleBars = top => [[top, [0, .8, .55], [0, .668, .553]], [[0, .125, .56], CHIN]];
const LIP_BAR = whole([LIP, [.72, .155, .44], JAW]);
const BAR = Array.from({ length: 5 }, (_, i) => [.0064 * Math.cos((.4 * i - .1) * Math.PI), .0064 * Math.sin((.4 * i - .1) * Math.PI)]);

// A pad's profile: rounded in front, flat behind.
const cushion = (half, front, back) => [[half, -back], [half, .45 * front], [.6 * half, front], [-.6 * half, front], [-half, .45 * front], [-half, -back]];

// The cheek pad runs down along the jaw to the chin pad, behind the bars, and widens with the jaw.
// It lies beside the cheek: seen from the front or from over the other shoulder, no part of it stands before the mouth. Its inside and
// its edges are as dark as the straps, whatever the colors of the uniform.
const PAD = { top: [1.06, .395, .10], inner: [.86, .395, .29], mouth: [.72, .175, .37], chin: [.52, .05, .43], under: [.71, .005, .31], jaw: [.94, .195, .17] };
function cheekPad(girth) {
  const wider = ([x, y, z]) => [x + .65 * Math.max(0, girth - 1), y, z];
  const { top, inner, mouth, chin } = PAD, under = wider(PAD.under), jaw = wider(PAD.jaw);
  const front = [...panel(inner, mouth, jaw, top), ...panel(mouth, chin, under, jaw)];
  const back = ([x, y, z]) => [x - .05, y, z - .10];
  return { navy: front, [STRAP]: backedPatch(front, back) };
}

export const mask = {
  name: 'mask', joint: 'head', group: 'catcher', slot: 'headwear',
  size: { side: 1.08, front: .448, back: .485, wall: .001, deep: true, from: .72, rise: .6 },
  edge: hem,
  build(body, joints, { skull = head_square.skull } = {}) {
    // The skull cap and its straps fit the skull; the cage and the pads keep their place before the face.
    // Only the top of the cage and the back of the brow pad follow the skull cap's front as it moves back.
    const scale = headScale(body), origin = joints.at.head, fit = fitHat(mask, skull, body);
    const back = .39 - fit([0, 0, .39])[2], follow = ([x, y, z]) => [x, y, z - back], top = follow(TOP);
    const metric = p => p.map((v, k) => v * scale[k]);
    const parts = { navy: [...skullCap().map(face => face.map(p => metric(fit(p))))], trim: [], steel: [], [STRAP]: [] };
    const add = (color, half) => parts[color].push(...both(half));

    const bar = path => {
      const { walls, ends } = sweep(path.map(metric), BAR, ([x, , z]) => [x, 0, z + .05]);
      return [...walls.flat(), ...ends];
    };
    for (const path of SIDE_BARS) add('steel', bar(path));
    for (const path of [frame(top, follow(TOP_SIDE)), LIP_BAR, ...middleBars(top)]) parts.steel.push(...bar(path));

    // The pads: the underside of the brow pad shows its lining.
    const pad = (half, profile) => sweep(whole(half).map(metric), profile, ([x, , z]) => [.35 * x, 0, z]);
    const brow = pad([[.3, .74, .455], [.6, .738, .41], [.84, .728, .29]], cushion(.0175, .017, .006 + back * scale[2]));
    const chin = pad([[.26, .035, .475], [.5, .045, .395]], [[.0225, -.008], [.016, .01], [-.013, .01], [-.0225, .002], [-.0225, -.008]]);
    parts.navy.push(...brow.walls.slice(0, 4).flat(), ...brow.walls[5], ...brow.ends, ...chin.walls.flat(), ...chin.ends);
    parts.trim.push(...brow.walls[4]);
    for (const [color, faces] of Object.entries(cheekPad(body.jawGirth))) add(color, faces.map(face => face.map(metric)));

    const strap = (path, half, out) => {
      const { walls, ends } = sweep(path.map(metric), [[half, 0], [half, .0035], [-half, .0035], [-half, 0]], out);
      parts[STRAP].push(...walls.flat(), ...ends);
    };
    const buckles = (a, b, place, out, half, twice) => {
      const { frame, inside } = buckle(metric(a), metric(b), place, out, .0105, half + .002, .0065);
      parts.steel.push(...(twice ? both(frame) : frame));
      parts[STRAP].push(...(twice ? both(inside) : inside));
    };
    const around = ([x, , z]) => [x, 0, z + .01];
    // Over the top, down to the strap around the head.
    const [, middle, high] = rings, onTop = (ring, i) => fit([0, ring[i][1], ring[i][2]]);
    const over = [follow([0, .87, .422]), onTop(middle, 0), onTop(high, 0), fit(CREST), onTop(high, 5), onTop(middle, 5), onTop(rings[0], 5)];
    strap(over, .0135, ([, y, z]) => [0, y - .15, z]);
    buckles(over[1], over[2], .3, [0, 1, 1], .0135);
    // Around the head above the ears, from one temple of the cage to the other.
    const band = [[1.13, .672, .2], ...low.slice(2).map(([x, , z]) => fit([x, .69, z]))];
    strap([...band, ...band.map(other).reverse()], .0135, around);
    buckles(band[1], band[2], .5, [1, 0, 0], .0135, true);
    buckles(band.at(-1), other(band.at(-1)), .5, [0, 0, -1], .0135);
    // Around the neck below the ears and the hair, clear of a wide jaw and a thick neck.
    const jaw = Math.max(.94, .84 * body.jawGirth + .065), girth = body.neckGirth;
    const nape = -Math.max(.32, .188 * girth + .13);
    const collar = [[.9, .215, .2], [jaw, .222, -.08], [.36 * girth + .27, .185, nape + .03], [.25, .18, nape]];
    strap([...collar, ...collar.map(other).reverse()], .0125, around);
    buckles(collar[0], collar[1], .68, [1, 0, 0], .0125, true);
    buckles(collar.at(-1), other(collar.at(-1)), .5, [0, 0, -1], .0125);

    return Object.entries(parts).map(([color, faces]) => surface(color, faces, [1, 1, 1], origin));
  },
};
