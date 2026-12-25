// The muscle map: every group with its name, its label, the pieces it lies in, where it lies, how much it grows at each place, and
// the numbers of body.mjs that drive it. The pieces keep only the shape at 1; all growth is read from here.
//
// A place is a limb, how far along it, and a direction around it.
//   along      thigh, shin, upperArm, forearm: 0 at the upper joint, 1 at the lower. neck: 0 under the jaw, 1 at its root in the
//              shirt. torso: height above the hip in torsos. pelvis: 0 at the belt, 1 at the hem of the seat.
//   direction  degrees around from the front (0) over the outside (90) and the back (180) to the inside (270).
// `grows` lists, for the four directions of a limb, how much of the group's growth arrives at each place, 1 being its fullest:
// { front: [[along, share] ..] }. Between places the shares run in a smooth curve, between directions they blend. A surface at a
// distance r from the limb's middle comes to stand at r * (1 + the sum over all groups of their growth * share). `lies` lists the
// group's patches for coloring: [from along, to along, from degree, to degree]; the first group that lies at a place has it.
// `part` is the number that moves the whole part, `number` the one that moves this group alone, on top of it.
// What a full slider means is in FULL, who grows along with whom in FOLLOWS.
export const GROUPS = {
  // Thigh. Together their shares follow how thighs grow, a little lower at the back and at the very top.
  quads: { label: 'Quadriceps', pieces: ['thigh','pelvis'], part: 'thighGirth', number: 'quads',
    lies: { thigh: [[-1,.93,-60,118],[.60,.93,-90,-50]], pelvis: [[0,1,20,100]] },
    grows: { thigh: {
      front: [[0,.50],[.09,.66],[.22,.86],[.37,.97],[.52,1],[.66,.86],[.78,.65],[.90,.40],[1,.32]],
      outer: [[0,.62],[.09,.76],[.22,.90],[.37,.95],[.52,1],[.66,.88],[.78,.68],[.90,.44],[1,.34]],
      inner: [[.45,0],[.66,.45],[.78,.46],[.90,.28],[1,.22]] }, pelvis: { front: [[0,.4],[1,.4]] } } },
  innerThigh: { label: 'Inner thigh (adductors)', pieces: ['thigh'], part: 'thighGirth', number: 'innerThigh',
    lies: { thigh: [[-1,.60,242,310]] },
    grows: { thigh: { inner: [[0,.75],[.25,1],[.37,1],[.52,.80],[.66,.38],[.78,.17],[.90,.12],[1,.12]] } } },
  hamstrings: { label: 'Hamstrings', pieces: ['thigh'], part: 'thighGirth', number: 'hamstrings',
    lies: { thigh: [[-1,.93,118,242],[.60,.93,242,282]] },
    grows: { thigh: { back: [[0,.42],[.20,.70],[.30,.85],[.45,.98],[.55,1],[.66,.83],[.78,.62],[.90,.42],[1,.34]] }, pelvis: { back: [[0,.2],[1,.2]] } } },
  glutes: { label: 'Glutes', pieces: ['pelvis'], part: 'buttDepth',
    lies: { pelvis: [[0,1,100,180]] },
    grows: { pelvis: { back: [[0,1],[1,1]] }, thigh: { back: [[.12,.10],[.25,.08],[.40,0]] }, torso: { back: [[.165,.30],[.222,0]] } } },
  // Lower leg. The inner belly is the bigger one and reaches lower.
  calves: { label: 'Calf', pieces: ['shin'], part: 'calfGirth', number: 'calves',
    lies: { shin: [[.05,.88,82,310]] },
    grows: { shin: {
      back: [[0,.42],[.10,.78],[.20,1.12],[.30,1.30],[.40,1.26],[.56,.98],[.76,.52],[.95,.28]],
      inner: [[0,.38],[.10,.66],[.20,.88],[.30,1.00],[.40,1.02],[.56,.80],[.76,.42],[.95,.26]],
      outer: [[0,.38],[.10,.58],[.20,.74],[.30,.82],[.40,.80],[.56,.62],[.76,.34],[.95,.22]] } } },
  shins: { label: 'Shin (tibialis)', pieces: ['shin'], part: 'calfGirth', number: 'shins',
    lies: { shin: [[.05,.88,-50,82]] },
    grows: { shin: {
      front: [[0,.40],[.10,.44],[.30,.52],[.40,.50],[.56,.40],[.76,.30],[.95,.26]],
      outer: [[0,.04],[.20,.14],[.30,.18],[.40,.18],[.56,.12],[.76,.06]] } } },
  // Arm. The biceps are fullest in the middle, the triceps higher.
  delts: { label: 'Shoulders (deltoids)', pieces: ['upper_arm','chest'], part: 'shoulderGirth',
    lies: { upperArm: [[-2,.42,0,360]] },
    grows: { upperArm: {
      front: [[0,.52],[.20,1],[.40,.86],[.62,.32],[.80,0]],
      outer: [[0,.38],[.20,1],[.40,.88],[.62,.34],[.80,.05],[.90,0]],
      back: [[0,.52],[.20,1],[.40,.86],[.62,.32],[.80,0]],
      inner: [[0,.40],[.20,.40],[.50,.20],[.62,.10],[.75,0]] } },
    // How far the cap of the shoulder rises.
    lifts: { cap: .007 } },
  biceps: { label: 'Biceps', pieces: ['upper_arm'], part: 'armGirth', number: 'biceps',
    lies: { upperArm: [[.42,.95,-82,82]] },
    grows: { upperArm: {
      front: [[0,.15],[.20,.55],[.40,.98],[.55,1.12],[.70,.96],[.84,.60],[1,.38]],
      outer: [[0,.05],[.20,.20],[.40,.36],[.55,.38],[.70,.32],[.84,.25],[1,.18]],
      inner: [[0,.05],[.20,.22],[.40,.44],[.55,.50],[.70,.42],[.84,.24],[1,.17]] } } },
  triceps: { label: 'Triceps', pieces: ['upper_arm'], part: 'armGirth', number: 'triceps',
    lies: { upperArm: [[.42,.95,82,278]] },
    grows: { upperArm: {
      back: [[0,.30],[.20,.85],[.35,1.12],[.50,1.08],[.68,.80],[.84,.45],[1,.34]],
      outer: [[0,.10],[.20,.35],[.35,.46],[.50,.40],[.68,.30],[.84,.24],[1,.18]],
      inner: [[0,.05],[.20,.25],[.35,.38],[.50,.38],[.68,.28],[.84,.18],[1,.15]] } } },
  innerForearm: { label: 'Inner forearm (flexors)', pieces: ['forearm'], part: 'forearmGirth', number: 'innerForearm',
    lies: { forearm: [[.05,.80,158,344]] },
    grows: { forearm: {
      inner: [[0,.44],[.10,.72],[.27,1],[.43,.94],[.60,.70],[.80,.36],[1,.20]],
      front: [[0,.18],[.10,.32],[.27,.46],[.43,.42],[.60,.30],[.80,.16],[1,.10]],
      back: [[0,.18],[.10,.34],[.27,.50],[.43,.46],[.60,.32],[.80,.17],[1,.10]] } } },
  outerForearm: { label: 'Outer forearm (extensors)', pieces: ['forearm'], part: 'forearmGirth', number: 'outerForearm',
    lies: { forearm: [[.05,.80,-16,158]] },
    grows: { forearm: {
      outer: [[0,.44],[.10,.72],[.27,1],[.43,.92],[.60,.68],[.80,.35],[1,.20]],
      front: [[0,.22],[.10,.40],[.27,.56],[.43,.50],[.60,.34],[.80,.18],[1,.10]],
      back: [[0,.18],[.10,.30],[.27,.42],[.43,.38],[.60,.26],[.80,.15],[1,.10]] } } },
  // Neck and torso.
  neck: { label: 'Neck', pieces: ['neck'], part: 'neckGirth',
    lies: { neck: [[0,1,0,360]] },
    grows: { neck: {
      front: [[0,.13],[.35,.36],[.7,.44],[1,.42]],
      outer: [[0,.13],[.35,.53],[.7,.91],[1,1]],
      back: [[0,.16],[.35,.53],[.7,.70],[1,.68]] } } },
  traps: { label: 'Traps', pieces: ['chest'], part: 'neckGirth', number: 'traps',
    lies: { torso: [[.92,2,0,180],[.78,2,120,180],[.59,2,165,180]] },
    grows: { neck: { outer: [[.4,0],[.7,.15],[1,.40]], back: [[.35,0],[.7,.30],[1,.40]] },
      torso: { back: [[.59,0],[.70,.25],[.78,.50],[.865,.80],[.97,1],[1,1]] } },
    // How far the shirt's shoulder rises, in meters for a full slider: its crest halfway from collar to tip, its tip, the back's yoke.
    lifts: { crest: .009, tip: .010, yoke: .009 } },
  chest: { label: 'Chest (pectorals)', pieces: ['chest'], part: 'pecDepth',
    lies: { torso: [[.585,.92,0,66]] },
    grows: { torso: {
      front: [[.335,0],[.44,.42],[.59,.82],[.70,1],[.78,.92],[.865,.66]],
      side: [[.44,0],[.59,.15],[.70,.22],[.78,.16],[.865,.16]] }, neck: { front: [[.8,0],[1,.40]] } } },
  lats: { label: 'Lats', pieces: ['chest'], part: 'backDepth', number: 'lats',
    lies: { torso: [[.44,.92,66,180]] },
    grows: { torso: {
      back: [[.25,0],[.335,.12],[.44,.46],[.59,.86],[.70,1],[.78,.98],[.865,.84],[.97,.52],[1,.52]],
      flare: [[.335,0],[.44,.18],[.59,.34],[.70,.34],[.78,.15],[.865,0]],
      side: [[.335,0],[.44,.06],[.59,.15],[.70,.12],[.78,0]] } } },
  abs: { label: 'Abs', pieces: ['abdomen','chest'], number: 'abs',
    lies: { torso: [[0,.585,0,45]] },
    grows: { torso: { front: [[.165,.15],[.222,.30],[.25,.70],[.335,1],[.44,.94],[.59,.35],[.70,0]] } } },
  obliques: { label: 'Obliques', pieces: ['abdomen','chest'], number: 'obliques',
    lies: { torso: [[0,.585,45,118]] },
    grows: { torso: { side: [[.165,.12],[.222,.24],[.25,.66],[.335,1],[.44,.86],[.59,.28],[.70,0]] } } },
  lowerBack: { label: 'Lower back', pieces: ['abdomen'], part: 'backDepth', number: 'lowerBack',
    lies: { torso: [[0,.44,118,180]] },
    grows: { torso: {
      back: [[.165,0],[.222,.45],[.25,.68],[.335,1],[.44,.72],[.59,.20],[.70,0]],
      flare: [[.222,.12],[.335,.25],[.44,.12],[.59,0]] } } },
};

// Bone and belly: numbers that shape the body and are no muscle.
export const FRAME = {
  hipsWidth: { grows: { thigh: { outer: [[-.05,.88],[.08,1],[.37,.98],[.66,.61],[.90,0]] } } },
  waistWidth: { grows: { torso: { side: [[.165,1],[.25,1],[.335,.94],[.44,.56],[.59,.12],[.70,0]] } } },
  chestWidth: { grows: { torso: {
    side: [[.25,0],[.335,.12],[.44,.46],[.59,.85],[.70,1],[.78,.85],[.865,.85]], shoulder: [[.78,.31],[1,.31]],
    front: [[.44,0],[.59,.23],[.70,.31],[.78,.28],[.865,.18]], back: [[.44,0],[.59,.23],[.70,.31],[.78,.31],[.97,.18]] } } },
  bellyDepth: { grows: { torso: { front: [[.165,.7],[.222,.8],[.25,1],[.335,.95],[.44,.65],[.59,.20],[.70,0]] }, pelvis: { front: [[0,.3],[1,.3]] } } },
};

// What a full slider means: how much farther the fullest place stands out at 1.4, and how much less at .7. Between them the change
// is even. 1.4 is a very strong ballplayer, about twice what sets the most muscular men apart; .7 is a
// lean one, about half of that. The calf's own fullest place is behind, so all around it is less.
export const FULL = {
  quads: [.24,.12], innerThigh: [.24,.12], hamstrings: [.24,.12], glutes: [.30,.15], calves: [.18,.09], shins: [.18,.09],
  delts: [.21,.26], biceps: [.24,.30], triceps: [.24,.30], innerForearm: [.16,.26], outerForearm: [.16,.26],
  neck: [.26,.21], traps: [.12,.06], chest: [.15,.08], lats: [.15,.08], lowerBack: [.10,.05], abs: [.10,.05], obliques: [.10,.05],
  hipsWidth: [.15,.075], waistWidth: [.20,.10], chestWidth: [.14,.07], bellyDepth: [.40,.15],
};
// Who grows along: how much of a full slider of its own each neighbor gets from a full slider of a whole part.
const LEG = part => ({ quads: part, innerThigh: part, hamstrings: part }), CALF = part => ({ calves: part, shins: part });
const ARM = part => ({ biceps: part, triceps: part }), FOREARM = part => ({ innerForearm: part, outerForearm: part });
export const FOLLOWS = {
  thighGirth: { glutes: .5, ...CALF(.45) }, calfGirth: { ...LEG(.30) },
  armGirth: { delts: .45, ...FOREARM(.35) }, forearmGirth: { ...ARM(.35) },
  shoulderGirth: { ...ARM(.4), traps: .35, chest: .2 }, neckGirth: { delts: .2 },
  pecDepth: { delts: .3, ...ARM(.15), lats: .2, abs: .25 }, backDepth: { traps: .5, delts: .35, chest: .2 },
};
// A joint is the same for the two parts that meet in it. It has little to grow with, but enough that the outline runs through it as
// one line: this much for a full slider of each group above it and of each below it, DOWN of it downward. The two sides together
// never bring it past MOST.
const JOINTS = {
  knee: [{ quads: .034, hamstrings: .020, innerThigh: .008 }, { calves: .058, shins: .012 }], ankle: [{ calves: .034, shins: .012 }],
  elbow: [{ biceps: .026, triceps: .026 }, { innerForearm: .025, outerForearm: .025 }], wrist: [{ innerForearm: .015, outerForearm: .015 }],
};
const MOST = .10;
const HAND = .40;  // the wrist's share of handGirth
// Shoe size: how much longer and wider the shoe gets from 1 up and from 1 down, for a change of 1.
const SHOE = { up: { length: .375, width: .15 }, down: { length: .40, width: .16 } };

// The middle of each limb, from its joint outward, by place along it.
const AXIS = {
  thigh: [[.05,-.012],[.20,-.019],[.37,-.0145],[.66,-.008],[.90,0]], shin: [[0,.002]], neck: [[0,0]],
  upperArm: [[0,-.045],[.20,-.022],[.40,-.006],[.60,.003],[1,0]], forearm: [[0,.001],[.5,.002],[1,0]],
};

const value = (body, name) => name === undefined ? 1 : body[name] ?? 1;
// A slider's place between 1 (0) and its end, 1.4 (1) or .7 (-1).
const place = (body, name) => { const more = value(body,name)-1; return more/(more > 0 ? .4 : .3); };
// Two pushes the same way bring a group nearer to `most` full sliders but never past it, so each still shows; opposite ones cancel.
const together = (a, b, most) => a*b > 0 ? Math.sign(a)*(Math.abs(a)+Math.abs(b)-Math.abs(a*b)/most) : a+b;

// How far a group is along its slider: its own two numbers, then what its neighbors bring, which counts for less the more it has.
export function level(body, name) {
  if (FRAME[name]) return place(body,name);
  const { part, number } = GROUPS[name], a = place(body,part), b = place(body,number), own = together(a,b,a > 0 ? 1.5 : 2.2);
  const pull = Object.entries(FOLLOWS).reduce((sum,[whole,along]) => along[name] ? together(sum,along[name]*place(body,whole),1) : sum, 0);
  return Math.abs(own) >= 1 && own*pull > 0 ? own : together(own,pull,1);
}
// How much farther than at 1 its fullest place stands out.
export const amount = (body, name) => { const at = level(body,name); return at*FULL[name][at > 0 ? 0 : 1]; };
const drivers = body => [...Object.entries(GROUPS),...Object.entries(FRAME)].map(([name,{ grows }]) => [amount(body,name),grows]).filter(([much]) => much !== 0);

// A smooth line through [place, share], level beyond its ends, that never overshoots.
function curve(line, at) {
  const n = line.length-1;
  if (at <= line[0][0]) return line[0][1];
  if (at >= line[n][0]) return line[n][1];
  const i = line.findIndex(([a]) => a >= at)-1, slope = k => (line[k+1][1]-line[k][1])/(line[k+1][0]-line[k][0]);
  const lean = k => { if (k === 0 || k === n) return 0; const a = slope(k-1), b = slope(k); return a*b <= 0 ? 0 : 2*a*b/(a+b); };
  const h = line[i+1][0]-line[i][0], t = (at-line[i][0])/h;
  return (1+2*t)*(1-t)**2*line[i][1] + t*(1-t)**2*h*lean(i) + t*t*(3-2*t)*line[i+1][1] - t*t*(1-t)*h*lean(i+1);
}

// How many times its size at 1 a limb measures in one direction at one place.
export function growth(body, limb, direction, along) {
  return drivers(body).reduce((sum,[much,grows]) => sum + (grows[limb]?.[direction] ? much*curve(grows[limb][direction],along) : 0), 1);
}

// Where a point on or near a limb comes to stand. It is given in the limb's own frame, x outward and z forward from the joint.
export function grown(body, limb, [x,y,z], along) {
  const middle = curve(AXIS[limb],along), out = x-middle, r2 = out*out+z*z;
  if (r2 === 0) return [x,y,z];
  const k = out*out/r2*growth(body,limb,out > 0 || limb === 'neck' ? 'outer' : 'inner',along) + z*z/r2*growth(body,limb,z > 0 ? 'front' : 'back',along);
  return [middle+k*out,y,k*z];
}

// How much of a change at the hem of the seat has arrived at a place between belt (0) and hem (1): early, so the hip is a curve.
export const hip = along => along*(1.45-.45*along);

// How much of a change arrives at a joint or a lift on the way down. The elbow thins with a thin arm, or it would hide it.
const DOWN = .5, DOWN_AT = { elbow: 1.9 };
const softened = (at, down = DOWN) => at > 0 ? at : at*down;
export function joint(body, name) {
  const [above, below = 0] = JOINTS[name].map(side => Object.entries(side).reduce((sum,[group,share]) => sum+share*softened(level(body,group),DOWN_AT[name]), 0));
  return 1+together(above,below,MOST)+(name === 'wrist' ? HAND*(value(body,'handGirth')-1) : 0);
}
export function lift(body, place) {
  const [name,{ lifts }] = Object.entries(GROUPS).find(([,g]) => g.lifts?.[place]);
  return lifts[place]*softened(level(body,name));
}
// The same body with nothing that would make these groups grow.
export function resting(body, groups) {
  const own = groups.flatMap(g => [GROUPS[g].part,GROUPS[g].number]), pulling = Object.keys(FOLLOWS).filter(whole => groups.some(g => FOLLOWS[whole][g]));
  return { ...body, ...Object.fromEntries([...own,...pulling].filter(Boolean).map(name => [name,1])) };
}
export function shoeSize(body) {
  const more = value(body,'footWidth')-1, { length, width } = more > 0 ? SHOE.up : SHOE.down;
  return { length: 1+length*more, width: 1+width*more };
}

// The group that lies at a place, or null: joints, bone, hands, feet.
export function groupAt(limb, along, degrees) {
  const turn = (degrees%360+360)%360;
  for (const [name,{ lies }] of Object.entries(GROUPS)) {
    for (const [a,b,from,to] of lies[limb] ?? []) {
      if (along >= a && along < b && [turn,turn-360].some(d => d >= from && d <= to)) return name;
    }
  }
  return null;
}
// Mark faces with their group. mirrored() and surface() hand the mark on.
export function tagged(faces, group) {
  if (group) for (const face of faces) face.group = group;
  return faces;
}
