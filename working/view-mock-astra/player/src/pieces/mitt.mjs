import { bentBlock, gatheredStrip, ontoPlane, panel, panels, sectionLid, turned } from './shapes.mjs';
import { handPiece } from './hang.mjs';
import { between, minus, wristWith } from './glove.mjs';

// The catcher's mitt, in the glove's own frame and on the glove's own wrist: inches, looking into the palm of a left hand,
// x toward the little finger, y toward the fingertips, z out of the palm.

const wrist = wristWith(.04); // its back runs on nearly flat from the strap

// The rim in columns, from the thumb's crotch down its side, along the heel, up the little finger's side and over the crown to
// the web. Each has its outermost corner, the height of its crest, and its corner on the edge of the bowl; `turn` tells how far
// across its shoulder and its crest lie, where that is not the usual place. At 3 and 8 it starts from the strap's upper corners.
const columns = [
  { out:[-5.30,6.00,1.90], crest:3.95, lip:[-2.95,6.15,1.75] }, // 0 the crotch
  { out:[-4.70,4.60,1.70], crest:3.80, lip:[-2.75,5.05,1.75] },
  { out:[-3.60,2.95,1.45], crest:3.60, lip:[-2.25,4.10,1.80] },
  { out:wrist.seam[0], crest:3.54, lip:[-1.92,3.82,1.82], turn:[.17,.42] },
  { out:[-2.08, .90,2.42], crest:3.50, lip:[-1.38,3.42,1.85], turn:[.28,.50] }, // 4 the heel
  { out:[ -.80, .75,3.24], crest:3.56, lip:[ -.65,3.15,1.90], turn:[.28,.50] },
  { out:[  .86, .75,3.32], crest:3.58, lip:[  .30,3.18,1.90], turn:[.28,.50] },
  { out:[ 2.14, .90,2.55], crest:3.46, lip:[ 1.02,3.50,1.85], turn:[.28,.50] },
  { out:wrist.seam[1], crest:3.40, lip:[ 1.52,3.94,1.82], turn:[.17,.42] },
  { out:[ 3.62,2.85,1.40], crest:3.35, lip:[ 1.94,4.52,1.80] }, // 9 the little finger's side
  { out:[ 4.40,5.00,1.40], crest:3.40, lip:[ 2.22,5.35,1.75] },
  { out:[ 4.60,6.90,1.45], crest:3.50, lip:[ 2.22,6.40,1.70] },
  { out:[ 4.20,8.70,1.55], crest:3.52, lip:[ 1.88,7.38,1.70] },
  { out:[ 2.95,10.50,1.75], crest:3.50, lip:[ 1.25,8.08,1.65] },
  { out:[ 1.25,11.50,1.95], crest:3.45, lip:[ .45,8.48,1.60] }, // 14 the crown
  { out:[  .05,11.70,2.00], crest:3.42, lip:[ -.15,8.60,1.55] },
  { out:[-1.15,11.55,1.95], crest:3.38, lip:[ -.75,8.60,1.52] },
  { out:[-2.40,10.95,1.85], crest:3.25, lip:[-1.25,8.45,1.50] },
  { out:[-2.90,10.25,1.70], crest:2.95, lip:[-1.60,8.15,1.50] }, // 18 where the web begins
];
const last = columns.length-1;
// The thumb goes on alone past the crotch; the last section rounds off its tip.
const thumbTop = [
  { out:[-5.60,7.35,2.00], crest:3.95, lip:[-3.40,7.35,1.90] },
  { out:[-5.45,8.20,2.10], crest:3.78, lip:[-3.78,8.20,2.00] },
  { out:[-5.00,8.85,2.25], crest:3.12, lip:[-4.32,8.85,2.15] },
];
// From the outermost corner over the crest to the bowl: how far across, and how far up from the corner on either side.
const usual = [.11,.34], roll = [[0,0,0],[0,.66,0],[0,1,0],[.62,1,1],[.84,.64,1],[1,0,1]];
const section = ({ out, crest, lip, turn = usual }) => roll.map(([across, up, end], k) => {
  const [x,y] = between(out, lip, turn[k-1] ?? across), low = [out,lip][end][2];
  return [x, y, low+(crest-low)*up];
});
const GROOVE = { half:.13, deep:.19 };
const OUT = 0, SHOULDER = 1, CREST = 2, INNER = 3, LIP = 5;

// The rim at any place along the columns, below zero on the thumb, swollen or shrunk about the middle of the padding; the
// bowl's edge stays where it is.
function rimAt(place, swell = 1) {
  const i = Math.min(last-1, Math.floor(place)), [a,b] = [i, i+1].map(k => section(columns[k] ?? thumbTop[-1-k]));
  const points = a.map((p,k) => between(p, b[k], place-i)), core = between(points[OUT], points[LIP], .5);
  core[2] = 1.7;
  return points.map((p,k) => between(core, p, k === LIP ? 1 : swell));
}

// The bowl: from its edge in rings of 20, 20, 20, 10 and 5 corners down to the deepest point, a little toward the web. Each ring is
// `size` of the edge and `high` over that point; the rings grow rounder on the way down, and every plane turns a little.
// Along the web's straight foot the first two rings lie a little higher, by `web`.
const webFoot = between(columns[last].lip, columns[0].lip, .5);
const bowl = { middle:[-.50,5.90,.64], rings:[[.822,.60],[.732,.425],[.55,.187],[.36,.068],[.18,.017]], round:[.76,1,1,1,1], start:164, wide:[2.61,2.90], center:[-.26,6.02],
  web:[[.01,.035,.145],[.03,.07,.05]] };
const bowlEdge = [...columns.map(c => c.lip), webFoot];
const bowlRings = () => bowl.rings.map(([size, high], k) => {
  const { middle:[mx,my,mz], wide, center } = bowl, count = [20,20,20,10,5][k];
  return Array.from({ length:count }, (_, i) => {
    const at = i*20/count, lip = bowlEdge[at], turn = (bowl.start+at*18)*Math.PI/180;
    const even = [center[0]+wide[0]*Math.cos(turn), center[1]+wide[1]*Math.sin(turn)], [x,y] = between(lip, even, bowl.round[k]);
    return [mx+(x-mx)*size, my+(y-my)*size, mz+high+(bowl.web[k]?.[(at-18+20)%20] ?? 0)];
  });
});

// A panel of the rim, folded along the diagonal that lies farther from the middle of the padding, so that it never dents.
function fullPanel(a, b, c, d, core) {
  const far = (p, q) => Math.hypot(...minus(between(p, q, .5), core));
  return panel(a, b, c, d).length === 1 ? [[a,b,c,d]] : far(a,c) > far(b,d) ? [[a,b,c],[a,c,d]] : [[a,b,d],[b,c,d]];
}

// 1 The front: the rim with the thumb's front and the bowl inside it, one skin. A groove lies between the two edges of a cut
// column, as wide and as deep at the pocket as on the outside, and is closed at both ends.
function front(grooves) {
  const toCore = (points, by) => { // sink a column into the padding
    const core = between(points[OUT], points[LIP], .5); core[2] = 1.7;
    return points.map((p,k) => between(p, core, (k === LIP ? by/3 : by)/Math.hypot(...minus(core, p))));
  };
  const cuts = [], rim = columns.map((_, i) => {
    const own = rimAt(i);
    if (!grooves.length) return [own];
    if (!grooves.includes(i)) {
      const padded = rimAt(i, i === last ? 1 : 1.04);
      if (i === 3 || i === 8) padded[OUT] = own[OUT]; // the strap's corner
      return [padded];
    }
    const edges = [-1,1].map(way => { const next = rimAt(i+way); return own.map((p,k) => between(p, next[k], GROOVE.half/Math.hypot(...minus(next[k], p)))); });
    cuts.push([edges[0], toCore(own, GROOVE.deep), edges[1]]);
    return edges;
  });
  const row = k => rim.flatMap(column => column.map(points => points[k]));
  const owner = rim.flatMap((column, i) => column.map(() => i));
  const shell = [], pocket = [], all = rim.flat();
  all.slice(1).forEach((next, i) => {
    if (owner[i] === owner[i+1]) return;
    const own = all[i], core = between(between(own[OUT], own[LIP], .5), between(next[OUT], next[LIP], .5), .5);
    for (let k = 1; k <= LIP; k++) shell.push(...fullPanel(own[k-1], next[k-1], next[k], own[k], core));
  });
  for (const [a, floor, b] of cuts) {
    for (let k = 1; k <= LIP; k++) shell.push(...panel(a[k-1], floor[k-1], floor[k], a[k]), ...panel(floor[k-1], b[k-1], b[k], floor[k]));
    shell.push([a[OUT], b[OUT], floor[OUT]], [b[LIP], a[LIP], floor[LIP]]);
  }
  // The heel's face, from the edge around the wrist up to the rim.
  const heel = rim.slice(3,9).map(column => column.map(points => points[OUT]));
  shell.push(...gatheredStrip(heel.flat().reverse(), wrist.hem.slice().reverse(), heel.flatMap((c,i) => c.map(() => 5-i)).reverse()));
  const ring = points => [...points, points[0]], rings = bowlRings();
  const halved = (outer, inner) => inner.flatMap((p,i) => { // two planes of the outer ring to one of the inner
    const [a,b,c] = [0,1,2].map(k => outer[(2*i+k)%outer.length]), next = inner[(i+1)%inner.length];
    return [[a,b,p], [b,next,p], [b,c,next]];
  });
  pocket.push(...gatheredStrip([...row(LIP), webFoot, row(LIP)[0]], ring(rings[0]), [...owner, last+1, last+2]),
    ...rings.slice(1).flatMap((inner, i) => inner.length < rings[i].length ? halved(rings[i], inner) : panels(ring(rings[i]), ring(inner))),
    ...ring(rings.at(-1)).slice(1).map((p,i) => [rings.at(-1)[i], p, bowl.middle]));
  const arm = [rim[0][0], ...thumbTop.map(section)];
  arm.slice(1).forEach((points, i) => shell.push(...points.slice(1).flatMap((p,k) => panel(points[k], arm[i][k], arm[i][k+1], p))));
  return { shell, pocket, rim, arm, owner, outs:row(OUT) };
}

// The back is one long low curve, about an inch behind the pocket's floor: `spine` is its height along the middle, from the strap to
// the fingertips, and it rises evenly to `edge` on both sides, `left` and `right` of the middle.
const along = (table, y) => table.reduce((sum, [at, v]) => // the smooth line through [y, value], ...
  sum + v*table.reduce((t, [other]) => other === at ? t : t*(y-other)/(at-other), 1), 0);
const spine = y => -1.10 + .05*(y-2) + .028*(y-2)**2;
const edge = y => along([[2,.05],[5,.60],[8,1.05],[11.2,1.62]], y);
const left = y => along([[2,-2.40],[5,-4.30],[8,-3.60],[11.2,-2.20]], y), right = y => along([[2,2.60],[5,4.10],[8,3.95],[11.2,2.30]], y);
function padded([x, y]) {
  const middle = .1, t = (x-middle)/((x < middle ? left(y) : right(y))-middle);
  return [x, y, spine(y)+(edge(y)-spine(y))*Math.abs(t)**2.2];
}
// Its corners behind the rim, column by column, then those of its broad middle from right to left.
const behind = Object.fromEntries(Object.entries({ 0:[-4.75,6.00], 1:[-4.15,4.70], 2:[-3.05,2.85],
  9:[3.45,2.90], 10:[4.05,5.00], 11:[4.22,6.88], 12:[3.85,8.42],
  13:[2.70,10.05], 14:[1.15,10.98], 15:[.02,11.18], 16:[-1.08,11.03], 17:[-2.12,10.48], 18:[-2.55,9.80] }).map(([k, p]) => [k, padded(p)]));
const middle = [ // over the wrist, the knuckles and the fingers, then past their tips
  [[2.35,2.98],[1.26,2.98],[.15,2.98],[-.98,2.95],[-2.02,2.88]],
  [[2.50,4.05],[1.32,4.02],[.10,3.95],[-1.12,3.92],[-2.42,3.85]],
  [[2.68,5.35],[1.38,5.30],[.12,5.20],[-1.20,5.10],[-2.75,4.90]],
  [[2.70,6.95],[1.40,6.85],[.05,6.75],[-1.22,6.65],[-2.45,6.45]],
  [[2.42,8.45],[1.25,8.48],[-.02,8.45],[-1.22,8.35]],
].map(row => row.map(padded));
const under = [[1.78,9.62],[.80,9.92],[-.05,10.00],[-1.10,9.75]].map(padded);
const webBack = { thumb:padded([-3.30,6.55]), crown:padded([-2.05,8.85]) };
const thumbBack = [[[-3.66,7.45,.70],[-5.05,7.40,.95]],[[-4.00,8.20,1.00],[-5.05,8.20,1.15]],[[-4.40,8.80,1.62],[-4.90,8.80,1.62]]]; // inside, outside

// The same for the panels between two rows of the back, seen from inside the hand.
const palm = [-.1,6,3];
const fullPanels = (lower, upper) => lower.slice(1).flatMap((p,i) => fullPanel(lower[i], p, upper[i+1], upper[i], palm));

// 2 The back: one padded sweep from the crown down to the arch over the wrist, and the back of the thumb.
function back({ rim, arm, owner, outs }) {
  const [low, high] = wrist.cuff, faces = [], h = behind;
  const side = (from, to) => { // the turn from the rim's outermost corners to the back
    const own = owner.map((o,i) => i).filter(i => owner[i] >= from && owner[i] <= to), upper = [];
    for (let i = from; i <= to; i++) upper.push(h[i]);
    faces.push(...turned(gatheredStrip(own.map(i => outs[i]), upper, own.map(i => owner[i]-from))));
  };
  side(0,2); side(9,last);
  const [right, left] = wrist.archEnds, feet = [low[2], ...[.10,.28,.5,.72,.90].map(t => wrist.arch(right+(left-right)*t)), low[6]];
  const [heel, knuckle, fingers, m, top] = middle;
  faces.push(...gatheredStrip([low[0], low[1], ...feet], [outs[owner.indexOf(9)], h[9], ...heel], [0,1,2,2,3,4,5,6,6]),
    ...panels(low.slice(6), [heel[4], h[2], outs[owner.indexOf(2)]]), ...panels(high.slice(6), low.slice(6)),
    ...fullPanels(heel, knuckle), ...fullPanels(knuckle, fingers), ...fullPanels([h[10], ...fingers], [h[11], ...m]),
    [h[9], heel[0], knuckle[0]], [h[9], knuckle[0], h[10]], [knuckle[0], fingers[0], h[10]],
    [heel[4], h[2], knuckle[4]], [h[2], h[1], knuckle[4]], [h[1], fingers[4], knuckle[4]]);
  // Around the foot of the web.
  faces.push(...panel(fingers[4], h[1], h[0], webBack.thumb), [fingers[4], webBack.thumb, m[4]],
    ...fullPanels([h[11], ...m.slice(0,4)], [h[12], ...top]), ...fullPanel(m[3], m[4], webBack.crown, top[3], palm), [m[4], webBack.thumb, webBack.crown],
    ...fullPanel(h[12], top[0], under[0], h[13], palm), ...fullPanels([...top, webBack.crown], [...under, h[17]]), [webBack.crown, h[18], h[17]],
    ...fullPanels(under, [h[13],h[14],h[15],h[16]]), [under[3], h[17], h[16]]);
  // The end of the crown beside the web, and the thumb.
  const end = rim[last][0];
  faces.push(...turned(sectionLid([...end, webBack.crown, h[18], end[0]])));
  const rings = arm.map((points, i) => [points[LIP], ...(i ? thumbBack[i-1] : [webBack.thumb, h[0]]), points[OUT]]);
  rings.slice(1).forEach((ring, i) => faces.push(...panels(rings[i].slice().reverse(), ring.slice().reverse()).map(f => f.slice().reverse())));
  const tip = [...arm.at(-1), ...thumbBack.at(-1), arm.at(-1)[0]];
  faces.push(...sectionLid(tip));
  return faces;
}

// 3 The web: one closed panel from the edge of the bowl to a rolled edge on top, both sides inside the leather.
const webTop = { thumb:[-4.20,8.10,1.70], crown:[-2.20,10.18,1.45] };
function web() {
  const foot = [columns[0].lip, columns[last].lip];
  const top = [ontoPlane(webTop.thumb, ...foot, webTop.crown), webTop.crown];
  const at = (t, out) => foot.map((p,i) => between(p, top[i], t).map((v,k) => v + out*[.35,.17,.92][k]));
  const rows = [foot, at(.13,-.16), at(.74,-.12), at(1,-.38), at(.97,-.55), [webBack.thumb, webBack.crown]];
  return [...rows.slice(1).flatMap((row, i) => panels(rows[i], row)), ...[0,1].flatMap(side => {
    const edge = sectionLid([...rows.map(row => row[side]), rows[0][side]]);
    return side ? turned(edge) : edge;
  })];
}

// 4 The laces, thick blocks over the outer half of the crest, where `places` along the rim has them.
function laces(places) {
  return [...places.flatMap(place => {
    const p = rimAt(place), along = minus(rimAt(Math.min(last,place+.3))[SHOULDER], rimAt(place-.3)[SHOULDER]);
    return bentBlock([between(p[CREST], p[INNER], .45), p[CREST], between(p[CREST], p[SHOULDER], .92)], along, .76, .24, true);
  }), ...wrist.strapLace()];
}

// A whole mitt: `grooves` names the columns that are cut in, `lacing` the places of the blocks.
export function catcherMitt(name, group, { grooves = [], lacing }) {
  return handPiece(name, group, 'mitt', () => {
    const { shell, pocket, ...rest } = front(grooves);
    return [{ glove_shell: shell }, { glove_pocket: pocket }, { glove_shell: back(rest) }, { glove_web: web() }, { glove_shell: wrist.strap() },
      { leather: laces(lacing) }, { glove_piping: wrist.piping() }, { glove_lining: wrist.lining() }];
  });
}

export const mitt = catcherMitt('mitt', 'catcher', { lacing:[.85,2.2,8.4,10.2,11.6,12.7,14.4,16.2] });
