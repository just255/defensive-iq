import { handPiece } from './hang.mjs';
import { bead, bentBlock, ontoPlane, panel, panels, sectionLid, squaredTube } from './shapes.mjs';

// The fielding glove, in inches, looking into the palm of a left hand: x toward the little finger, y toward the
// fingertips, z out of the palm. The middle of the heel's lower edge is the origin.

// Middle of the base and of the tip, width and thickness, how many degrees the front is turned from +z, and how far up
// the digit leaves the hand.
const digits = {
  thumb:  { base:[-2.75,3.7,.55], tip:[-4.0,7.4,-.45], wide:1.66, thick:1.38, facing:71, low:.24, flare:0 },
  first:  { base:[.25,4.9,-1.75], tip:[-.2,9.55,-1.8], wide:1.80, thick:1.34, facing:-14, low:.19, flare:.10 },
  middle: { base:[1.78,4.9,-.94], tip:[1.55,9.65,-.78], wide:1.66, thick:1.28, facing:-43, low:.19, flare:.12 },
  ring:   { base:[2.70,4.7,.34], tip:[2.78,9.35,.62], wide:1.70, thick:1.34, facing:-74, low:.15, flare:.12 },
  little: { base:[2.80,3.9,2.02], tip:[3.36,8.65,2.12], wide:1.70, thick:1.38, facing:-102, low:.24, flare:.08 },
};
export const between = (a, b, t) => a.map((v,i) => v+(b[i]-v)*t);
export const minus = (a, b) => a.map((v,i) => v-b[i]);
const names = ['first','middle','ring','little'];

// Rings of eight corners; the last two round off the tip.
function rings({ base, tip, wide, thick, facing, low, flare }) {
  return [[low,0],[.82,0],[.94,.13],[1,.36]].map(([t,inset]) =>
    squaredTube(between(base,tip,t), minus(tip,base), facing*Math.PI/180, wide/2-inset, thick/2-inset, .20, flare));
}
const tubes = Object.fromEntries(Object.entries(digits).map(([name, digit]) => [name, rings(digit)]));
const [FL,FR,SR,ER,BR,BL,EL,SL] = [0,1,2,3,4,5,6,7];
// Seen from behind, the fingers lie side by side: the edges of their backs almost meet.
names.slice(1).forEach((name, i) => tubes[names[i]].slice(0,2).forEach((ring, row) => {
  const next = tubes[name][row], a = ring[ER], b = next[EL];
  const share = name === 'little' ? [.86,.03] : [.45,.45]; // the little finger keeps its outline
  for (const [own, edge, back, other, far] of [[ring,ER,BR,b,share[0]],[next,EL,BL,a,share[1]]]) {
    const step = minus(between(own[edge], other, far), own[edge]);
    own[edge] = own[edge].map((v,k) => v+step[k]);
    own[back] = own[back].map((v,k) => v+.7*step[k]);
  }
}));

// The forks between the fingers, each as [front, back]: short and blunt, just under the place where two fingers part.
const fork = names.slice(1).map((name, i) => {
  const a = tubes[names[i]][0], b = tubes[name][0], turn = (digits[names[i]].facing+digits[name].facing)/2*Math.PI/180;
  const under = (p, q, out, drop) => between(p,q,.5).map((v,k) => v + [Math.sin(turn)*out, -drop, Math.cos(turn)*out][k]);
  return [under(a[FR], b[FL], [.26,.42,.20][i], [.18,.44,.26][i]), under(a[ER], b[EL], [0,-.07,0][i], .04)];
});
// The web's foot runs from `thumb` to `finger`, front and back.
const foot = { thumb:[[-2.20,4.18,-.24],[-2.76,4.00,-1.55]], finger:[[-.62,5.16,-.90],[-.66,5.22,-2.50]] };

// The heel in rows from its lower edge to the crest of the rim, from the thumb's seam across the front to the little finger's.
const heel = [
  [[-1.84,.05,1.45],[-1.35,.08,2.50],[-.70,.12,3.02],[.75,.12,3.12],[1.42,.05,2.62],[1.92,.04,1.50]],
  [[-2.50,1.42,1.35],[-1.92,1.40,2.40],[-.86,1.35,3.18],[.92,1.35,3.34],[1.92,1.40,2.88],[2.98,1.48,1.55]],
  [[-2.80,2.72,1.80],[-2.28,2.74,2.15],[-.90,2.12,2.98],[1.00,2.12,3.18],[2.05,2.75,3.02],[2.55,2.72,2.92]],
];

// The inside, one soft sweep in bands from the thumb across to the little finger: from the crest of the heel it falls toward
// the web, deepest under the web and the first finger, and runs on into the roots of the fingers.
const sweep = [
  [heel[2][1], heel[2][2], between(heel[2][2], heel[2][3], .5), heel[2][3], heel[2][4]],
  [[-1.96,3.00,1.71],[-0.89,2.73,2.11],[0.08,2.68,2.37],[0.99,2.76,2.50],[1.89,3.11,2.62]],
  [[-1.77,3.33,1.18],[-0.82,3.26,1.39],[0.10,3.27,1.68],[0.98,3.35,1.91],[1.79,3.57,2.19]],
  [[-1.75,3.70,0.64],[-0.77,3.81,0.74],[0.16,3.92,1.04],[1.04,3.96,1.39],[1.79,4.12,1.79]],
  [[-1.90,4.00,0.12],[-0.69,4.40,-0.03],[0.36,4.65,0.22],[1.24,4.57,0.74],[1.93,4.55,1.47]],
  [foot.thumb[0], foot.finger[0], ...fork.map(([front]) => front)],
];

// The back of the hand, from the little finger's side to the thumb's. The strap's upper and lower edge run round the wrist:
const cuff = [
  [heel[1][5],[3.04,1.50,.50],[2.42,1.50,-.32],[1.30,1.50,-.84],[.12,1.50,-1.00],[-1.02,1.50,-.92],[-1.98,1.48,-.36],[-2.47,1.45,.50],heel[1][0]],
  [heel[0][5],[1.92,.05,.80],[1.50,.05,.26],[.80,.05,-.05],[.02,.05,-.14],[-.74,.05,-.09],[-1.42,.05,.28],[-1.86,.05,.84],heel[0][0]],
];
// A place `x` across on the arch that ends the back above the strap: tucked behind the strap at both ends, `rise` higher between; on
// its way up it goes back by `slope` of that.
const archEnds = [2.36,-1.95], rise = .76;
const archOf = slope => x => {
  const top = cuff[0], i = Math.max(1, top.findIndex((p,k) => k > 1 && p[0] <= x)-1), t = (x-top[i][0])/(top[i+1][0]-top[i][0]);
  const [from, to] = archEnds, u = (2*x-from-to)/(from-to), up = rise*(1-u*u);
  return [x, 1.30+up, between(top[i], top[i+1], t)[2]+.09-slope*up];
};
const arch = archOf(.66);
// The seams between the panels, from the root of the fingers down to the arch: outside the ring finger, the middle finger
// and the first finger, then between the first finger and the thumb.
const seams = [
  [fork[2][1], [3.45,3.90,.98], [3.50,2.55,.70], cuff[0][1]],
  [fork[1][1], [2.97,4.60,-.88], [2.90,3.70,-.90], [2.60,2.85,-.95], arch(1.95)],
  [fork[0][1], [1.47,4.55,-2.20], [1.38,3.66,-2.19], [1.16,2.86,-1.74], arch(.74)],
  [foot.finger[1], [-.72,4.50,-2.59], [-.80,3.62,-2.59], [-.92,2.84,-2.02], arch(-1.10)],
];
// The fold where the thumb's panel meets the hand's, from the web's foot to the strap.
const fold = [foot.thumb[1], [-2.24,2.80,-1.12], cuff[0][6]];
// A panel's own two corners in one row, raised over the seams on either side of it.
function ridge(right, left, high) {
  const [dx,,dz] = minus(left, right), n = Math.hypot(dx,dz), out = [-dz/n*high, 0, dx/n*high];
  return [.10,.90].map(t => between(right, left, t).map((v,k) => v+out[k]));
}

// The leather darkens toward the deepest band in steps smaller than those of the light, so that no border shows.
const tones = ['glove_shell','glove_palm_1','glove_palm_2','glove_palm_3','glove_palm_2'];
// Two bands' edges joined, all the diagonals one way, so that the light runs evenly over the sweep.
const band = (row, next) => row.slice(1).flatMap((p, j) => [[row[j],p,next[j]], [p,next[j+1],next[j]]]);

// 1 The front: heel, palm and the palm side of the thumb and of the fingers, one skin.
function front() {
  const [low, high, crest] = heel, { thumb, little } = tubes, [,,middle] = sweep[0];
  const [a, b] = [0,4].map(k => sweep.map(row => row[k])), t = thumb[0], l = little[0]; // the sides of the sweep
  const shell = [...panels(low, high), ...panels(high.slice(1,3), crest.slice(1,3)), ...panels(high.slice(3,5), crest.slice(3,5)),
    [high[2], middle, crest[2]], [high[2], high[3], middle], [high[3], crest[3], middle],
    [high[0], high[1], crest[0]], [high[1], crest[1], crest[0]], [high[4], high[5], crest[5]], [high[4], crest[5], crest[4]],
    ...panel(crest[0], crest[1], t[FL], t[SL]), ...a.slice(1,-2).map((p, i) => [a[i],p,t[FL]]), ...panel(a.at(-3), a.at(-2), t[FR], t[FL]),
    [a.at(-2),a.at(-1),t[FR]], [a.at(-1),t[SR],t[FR]],
    ...panel(crest[4], crest[5], l[SR], l[FR]), ...b.slice(1,-2).map((p, i) => [p,b[i],l[FR]]), ...panel(b.at(-2), b.at(-3), l[FR], l[FL]), [b.at(-1),b.at(-2),l[FL]]];
  names.forEach((name, i) => {
    const root = tubes[name][0], left = (fork[i-1] ?? foot.finger)[0], right = fork[i]?.[0];
    shell.push([left, root[FL], root[SL]]);
    if (right) shell.push(...(name === 'ring' ? [[left, right, root[FL]], [right, root[FR], root[FL]]] : panel(left, right, root[FR], root[FL])), [right, root[SR], root[FR]]);
  });
  for (const tube of Object.values(tubes)) for (let i = 1; i < tube.length; i++)
    shell.push(...panels([SL,FL,FR,SR].map(k => tube[i-1][k]), [SL,FL,FR,SR].map(k => tube[i][k])));
  return [{ glove_shell: shell }, ...sweep.slice(1).map((row, i) => ({ [tones[i]]: band(sweep[i], row) }))];
}

// 2 The back: one long panel for each finger from its tip to the wrist, a thin sunken seam between them, and the thumb's.
function back() {
  const [low, high, crest] = heel, thumb = tubes.thumb[0], little = tubes.little[0], [,kn,mid,end] = seams[0], faces = [];
  // The little finger's panel turns round the side of the hand to the front.
  const edge = [ontoPlane([3.52,3.80,1.36], crest[5], little[BR], [3.60,4.93,1.17]), ontoPlane([3.52,2.45,1.05], crest[5], [3.54,2.52,.06], [3.60,4.93,1.17]), [3.02,1.50,.92]];
  faces.push([crest[5], little[ER], little[SR]], [crest[5], little[BR], little[ER]], ...panel(crest[5], edge[0], little[BL], little[BR]),
    [crest[5], edge[1], edge[0]], ...panel(high[5], edge[2], edge[1], crest[5]),
    ...panels([edge[2],end], [edge[1],mid]), ...panels([edge[1],mid], [edge[0],kn]), ...panel(edge[0], kn, fork[2][1], little[BL]), [fork[2][1], little[EL], little[BL]]);
  // The other three between their seams.
  ['ring','middle','first'].forEach((name, i) => {
    const root = tubes[name][0], [right, left] = [seams[i], seams[i+1]];
    const across = (a, b, high) => [a, ...ridge(a, b, high), b];
    const rows = [across(right.at(-1), left[4], .04), across(right.at(-2), left[3], .17), across(right.at(-3), left[2], .14)];
    if (i === 0) rows[0][1] = arch(archEnds[0]);
    else rows.push(across(right[1], left[1], .14));
    const top = rows.at(-1);
    faces.push(...rows.slice(1).flatMap((row,k) => panels(rows[k], row)),
      ...panel(top[0], top[1], root[BR], right[0]), ...panel(top[1], top[2], root[BL], root[BR]),
      ...(i === 0 ? [...panel(top[2], top[3], left[1], root[BL]), [left[1], left[0], root[BL]]] : panel(top[2], top[3], left[0], root[BL])),
      [right[0], root[BR], root[ER]], [left[0], root[EL], root[BL]]);
  });
  // Between the fingers.
  names.forEach((name, i) => {
    const root = tubes[name][0], l = fork[i-1] ?? foot.finger, r = fork[i];
    faces.push(...panel(l[1], l[0], root[SL], root[EL]));
    if (r) faces.push(...panel(r[0], r[1], root[ER], root[SR]));
  });
  // The hand below the web, and over the fold the thumb.
  const s = seams[3], side = [-2.80,2.45,-.15];
  faces.push([s[0], s[1], fold[0]], [s[1], s[2], fold[0]], ...panel(s[2], s[3], fold[1], fold[0]), ...panel(s[4], arch(-1.5), fold[1], s[3]), [arch(-1.5), fold[2], fold[1]],
    ...panel(fold[1], side, thumb[BR], fold[0]), ...panel(fold[2], cuff[0][7], side, fold[1]), ...panel(cuff[0][7], high[0], crest[0], side),
    ...panel(side, crest[0], thumb[BL], thumb[BR]), [crest[0], thumb[EL], thumb[BL]], [crest[0], thumb[SL], thumb[EL]], [fold[0], thumb[BR], thumb[ER]],
    ...panel(foot.thumb[0], foot.thumb[1], thumb[ER], thumb[SR]), ...panel(foot.thumb[0], foot.finger[0], foot.finger[1], foot.thumb[1]));
  // Under the loose end of the strap the shell goes on to the lower edge.
  faces.push(...panels(cuff[1].slice(6), cuff[0].slice(6)));
  for (const tube of Object.values(tubes)) {
    for (let i = 1; i < tube.length; i++)
      faces.push(...panels([SR,ER,BR,BL,EL,SL].map(k => tube[i-1][k]), [SR,ER,BR,BL,EL,SL].map(k => tube[i][k])));
    faces.push(...sectionLid([...tube.at(-1), tube.at(-1)[0]]));
  }
  return faces;
}

// 3 The web. Every web hangs on one line: down the back of the thumb, across the crotch and up the first finger.
// `webAt(u, v, off)` is a place on it: u from the thumb to the finger, v from the crotch to the top, `off` toward the ball.
const line = { thumbLow:[-2.62,3.98,-.62], thumbHigh:[-3.92,6.98,-.50], fingerLow:[-.55,4.45,-1.60], fingerHigh:[-.80,8.72,-1.90] };
export function webAt(u, v, off = 0) {
  const p = between(between(line.thumbLow, line.thumbHigh, v), between(line.fingerLow, line.fingerHigh, v), u);
  const bow = 4*u*(1-u);
  return [p[0] + .35*off - .12*bow*v, p[1] + .17*off + .45*bow*v, p[2] + .92*off - .30*bow*Math.min(1, .2+1.6*v)];
}

// An H: a broad bar on top, a crossbar and an upright, with four gaps to see through.
export function openWeb() {
  const us = [0,.40,.66,1], vs = [0,.34,.53,.80,1], thick = .21;
  const solid = (i, j) => i >= 0 && i < 3 && j >= 0 && j < 4 && (j % 2 === 1 || i === 1);
  const at = (i, j, side) => webAt(us[i], vs[j], side*thick);
  const faces = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    if (!solid(i,j)) continue;
    const corners = [[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
    faces.push(...panel(...corners.map(([a,b]) => at(a,b,1))), ...panel(...corners.map(([a,b]) => at(a,b,-1)).reverse()));
    [[i,j-1],[i+1,j],[i,j+1],[i-1,j]].forEach((next, k) => {
      const p = corners[k], q = corners[(k+1)%4];
      if (!solid(...next)) faces.push(...panel(at(...q,1), at(...p,1), at(...p,-1), at(...q,-1)));
    });
  }
  return faces;
}

// 4 The strap: it grows out of the shell on the little finger's side, lies round the back of the wrist, and its loose end
// lies on the shell on the thumb's side. Each column has its rolled upper edge, the top and the foot of its face.
const away = (p, d) => { const [x,z] = [p[0]-.1, p[2]-1.5], n = Math.hypot(x,z); return [p[0]+x/n*d, p[1], p[2]+z/n*d]; };
const looseEnd = .62; // how far it reaches past the arch toward the thumb
const columns = [...cuff[0].slice(0,7).map((top, i) => [top, cuff[1][i]]), [0,1].map(k => between(cuff[k][6], cuff[k][7], looseEnd))]
  .map(([top, foot], i) => { const d = [0,.07,.08,.10,.10,.11,.13,.13][i];
    return [away([top[0], top[1]+.03, top[2]], i ? d-.07 : .01), away(between(top, foot, i ? .07 : 0), d), away(foot, d)]; });
function strap() {
  const row = k => columns.map(column => column[k]), last = columns.at(-1), under = [0,1].map(k => between(cuff[k][6], cuff[k][7], looseEnd));
  return [...panels(row(2), row(1)), ...panels(row(1), row(0)), ...panel(cuff[1][6], under[1], last[2], columns[6][2]), ...panel(last[2], under[1], under[0], last[1]), [last[1], under[0], last[0]]];
}
const onStrap = (a, b, t) => between(between(a[1], a[2], .5), between(b[1], b[2], .5), t);
const past = between(between(cuff[0][6], cuff[1][6], .5), between(cuff[0][7], cuff[1][7], .5), .96);
const tie = [onStrap(columns[5], columns[6], .45), onStrap(columns[6], columns[7], 0), onStrap(columns[6], columns[7], 1), past], tieAlong = minus(cuff[0][7], cuff[1][7]);

// 5 The laces, thick blocks seated in the leather.
const outer = { // the outer edge of the thumb and of the little finger in rows of four corners, from the heel to the tip
  thumb: [[between(heel[2][0], [-2.80,2.45,-.15], .4), heel[2][0], heel[2][1], [-1.69541,3.35949,1.06666]], ...tubes.thumb.map(ring => [EL,SL,FL,FR].map(k => ring[k]))],
  little: [[[1.45373,3.63322,2.41299], heel[2][4], heel[2][5], between(heel[2][5], [3.54,2.52,.06], .4)], ...tubes.little.map(ring => [FL,FR,SR,ER].map(k => ring[k]))],
};
function laces() {
  const on = (name, corner, y) => { // the place at height y on an edge of a digit
    const [a,b] = tubes[name].map(ring => ring[corner]);
    return between(a, b, (y-a[1])/(b[1]-a[1]));
  };
  const blocks = [];
  // Across the gaps between the fingers, dipping into them.
  for (const [a,b,y] of [['first','middle',8.35],['middle','ring',8.15],['ring','little',7.50]]) {
    const p = on(a,FR,y), q = on(b,FL,y), low = between(on(a,SR,y), on(b,SL,y), .5);
    blocks.push(bentBlock([between(p, on(a,FL,y), .30), between(between(p,q,.5), low, .25), between(q, on(b,FR,y), .30)], [0,1,0], .52, .20, true));
  }
  // Around the edge of the first finger, where the web is tied on.
  blocks.push(bentBlock([between(on('first',SL,8.0), on('first',EL,8.0), .3), on('first',FL,8.0), between(on('first',FL,8.0), on('first',FR,8.0), .30)], [0,1,0], .46, .17));
  // Over the outer edge of the little finger and of the thumb: which row, how far to the next one.
  for (const [name, row, t] of [['little',0,.10],['little',0,.62],['little',1,.10],['little',1,.50],['thumb',0,.22],['thumb',0,.80]]) {
    const [low, high] = outer[name].slice(row, row+2), along = minus(high[1], low[1]).map((v,i) => v+high[2][i]-low[2][i]);
    const dot = p => p.reduce((sum,v,i) => sum+v*along[i], 0), level = dot(between(between(low[1],low[2],.5), between(high[1],high[2],.5), t));
    // The four edges of the leather, all cut at right angles to the block.
    const [a,b,c,d] = low.map((p,i) => between(p, high[i], (level-dot(p))/(dot(high[i])-dot(p))));
    const middle = between(b,c,.5).map((v,i) => v + .22*(v-between(a,d,.5)[i]));
    blocks.push(bentBlock([between(b,a,.24), middle, between(c,d,.24)], along, .48, .20, true));
  }
  // Over the top of the web.
  for (const u of [.30,.70])
    blocks.push(bentBlock([webAt(u,.84,.21), webAt(u,1,.21), webAt(u,1,-.21), webAt(u,.84,-.21)], minus(webAt(u-.05,1), webAt(u+.05,1)), .52, .13, true));
  return [...blocks.flat(), ...strapLace()];
}
// The one that holds the loose end of the strap.
const strapLace = () => bentBlock(tie, tieAlong, .34, .10);

// 6 The piping, narrow rolls of leather: along the arch over the wrist, and right round the lower edge.
const rollOn = ({ arch, slope }) => [0,.17,.34,.5,.66,.83,1].map(t => arch(between([archEnds[0]], [archEnds[1]], t)[0])).map(p => [[.20,-.06],[.12,.12],[-.05,.10]].map(([up, out]) => away([p[0], p[1]+.85*up, p[2]-Math.max(.07, slope-.13)*up], out)));
const hem = [...heel[0], ...columns.slice(1,7).map(c => c[2]), cuff[1][7]].map(([x,y,z]) => [x, y+.05, z]);
const hemRoll = bead([...hem, hem[0]], [...hem, hem[0]].map(([x,,z]) => [x, -.4, z-1.5]), .13, .08);
function piping(over = { arch, slope:.66 }) {
  const roll = rollOn(over), row = k => roll.map(r => r[k]);
  return [...[1,0].flatMap(k => panels(row(k+1), row(k))), roll[0].slice().reverse(), roll.at(-1), ...hemRoll.slice(1).flatMap((next, i) => panels(hemRoll[i], next))];
}

// 7 The lining: from every edge around the wrist straight in to the forearm, so that one never looks into the glove.
function lining(over = { arch, slope:.66 }) {
  const roll = rollOn(over);
  const fan = (row, middle) => row.slice(1).map((p,i) => [row[i], p, middle]); // to a place inside the wrist
  const top = columns.map(c => c[0]), under = roll.map(r => r[2]), foot = hemRoll.map(r => r[2]);
  const low = [-.10,1.08,.75], high = [0,2.22,.50];
  return [...fan(top, low), ...fan(under.slice().reverse(), high),
    ...panel(columns[2][0], under[0], high, low).map(f => f.slice().reverse()), ...panel(columns[6][0], under.at(-1), high, low), ...fan(foot.reverse(), [-.20,.34,1.75])];
}

// Everything around the wrist, for the mitts too: the lower edge, the strap's two edges, the arch above it, and the parts on them.
export function wristWith(slope) {
  const arch = archOf(slope), over = { arch, slope };
  return { hem:heel[0], seam:[heel[1][0], heel[1][5]], cuff, arch, archEnds, strap, strapLace, piping:() => piping(over), lining:() => lining(over) };
}

// A whole glove around the given web.
export function fieldingGlove(name, group, webbing) {
  return handPiece(name, group, 'glove', () => [...front(), { glove_shell: back() }, { glove_web: webbing() },
    { glove_shell: strap() }, { leather: laces() }, { glove_piping: piping() }, { glove_lining: lining() }]);
}

export const glove = fieldingGlove('glove', 'pitcher', openWeb);
