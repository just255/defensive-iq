// How a running man holds his legs, arms and trunk after any distance: numbers only, no mesh and no clock. The same distance always gives the same
// pose. While a foot is down, its ball stays where it is on the ground and the hips go over it; between the steps both feet are off the ground.

// Lengths here are shares of thigh and shin together; a phase is a share of one stride, two steps, counted for each leg from where it lands.
const STRIDE = 4.1;                      // how far he gets in one stride, or near it: see fitted()
const FIT = .09;                         // how much longer or shorter a fitted stride may be, a share of STRIDE: much longer, and no foot is down at distance 0
const LANDS = .38, LEAVES = -.52;        // how far ahead of the hips the ball of the foot is, landing and leaving
const HIPS = .925, SINKS = .028;         // how high the hips are over a flat foot's ankle, and how far they go up and down about that: lowest in the middle of a step
const HEEL_UP = 62;                      // how far the heel has turned up as the foot leaves, degrees
const START = .70;                       // the left leg's phase at distance 0: its knee is up, and the right leg pushes off
const KNEE_UP = .74;                     // the phase in which a knee is farthest ahead, and the other side's arm with it
const EASE = .001;                       // the step in phase by which the speed of a joint is measured where a foot leaves and lands

// Degrees, as runner-figure.mjs turns the joints: about x, a limb goes ahead with less than 0 and back with more, and the trunk leans ahead with more.
// A leg in the air, between how it leaves and how it lands: the phase, then the thigh from straight down, the knee, the ankle and the toes.
const IN_THE_AIR = [
  [.30, 25, 54, 20, -14],
  [.47, -14, 116, 8, 0],
  [.68, -66, 104, -6, 0],
  [.85, -45, 32, -6, 0],
];
// The trunk: how far each joint leans ahead, and how far it turns about y as the right arm goes ahead, the other way with the left one. The head turns back
// by as much and looks ahead.
const TRUNK = { pelvis: [9, 0], spine: [3, 5], chest: [5, 9], neck: [-5, -8], head: [-10, -6] };
const ARM_BACK = { shoulder: [40, 0, 14], elbow: [-82, 0, 0] }, ARM_AHEAD = { shoulder: [-44, -6, 8], elbow: [-96, 0, 0] };

const degrees = radians => radians*180/Math.PI, share = value => value - Math.floor(value);
const mixed = (a, b, f) => a.map((value, i) => value + f*(b[i] - value));

// `leg` with its `stride`, and `down`, the phase in which its foot leaves the ground. The way between two bases, `path` meters, is a whole number of steps,
// with the stride as near to STRIDE as that allows: so at every base he is as he was at distance 0, or the mirror image of it, with a foot on the ground.
// With no `path` there are no bases to fit, and the stride is STRIDE.
function fitted(leg, path) {
  const long = leg.thigh + leg.shin, strideOf = steps => 2*path/(steps*long), off = stride => Math.abs(stride - STRIDE);
  let stride = STRIDE;
  if (path !== undefined) {
    const steps = 2*path/(STRIDE*long), fewer = strideOf(Math.floor(steps)), more = strideOf(Math.ceil(steps));
    stride = off(fewer) < off(more) ? fewer : more;
    if (!(path > 0 && off(stride) <= FIT*STRIDE)) throw new Error(`No whole number of steps fits a path of ${path} m between two bases`);
  }
  return { ...leg, stride, down: (LANDS - LEAVES)/stride };
}

const hipsAt = (phase, { thigh, shin, foot, ball, down }) => ball + foot.down + (thigh + shin)*(HIPS - SINKS*Math.cos(4*Math.PI*(phase - down/2)));

// The thigh, knee, ankle and toes of a leg whose foot is down: the ball of the foot is where the ground is, and the knee bends as much as that needs.
function onTheGround(phase, leg) {
  const { thigh, shin, foot, ball, stride, down } = leg, heel = HEEL_UP*(phase/down)**2, turn = heel*Math.PI/180;
  const ahead = (thigh + shin)*(LANDS - stride*phase) + foot.down*Math.sin(turn) - foot.ahead*Math.cos(turn);
  const under = hipsAt(phase, leg) - ball - foot.down*Math.cos(turn) - foot.ahead*Math.sin(turn), far = Math.hypot(ahead, under);
  if (far >= thigh + shin) throw new Error(`A leg of ${thigh} and ${shin} m does not reach the ground ${far} m away`);
  const knee = Math.PI - Math.acos((thigh**2 + shin**2 - far**2)/(2*thigh*shin));
  const hip = -Math.atan2(ahead, under) - Math.asin(shin*Math.sin(knee)/far), shinTurn = degrees(hip + knee);
  return [degrees(hip), degrees(knee), heel - shinTurn, -heel];
}

// Between two rows of [phase, ...angles], `from` and `to`, with the speeds that the angles have at each.
function between(from, to, speeds, phase) {
  const long = to[0] - from[0], f = (phase - from[0])/long, g = 1 - f;
  return from.slice(1).map((a, i) => a*g*g*(1 + 2*f) + to[i+1]*f*f*(3 - 2*f) + long*f*g*(speeds[0][i]*g - speeds[1][i]*f));
}
const speed = (a, b) => a.slice(1).map((value, i) => (b[i+1] - value)/(b[0] - a[0]));

function legAt(phase, leg) {
  const { down } = leg;
  if (phase <= down) return onTheGround(phase, leg);
  const row = at => [at, ...onTheGround(at, leg)], rows = [row(down), ...IN_THE_AIR, [1, ...onTheGround(0, leg)]];
  const speeds = rows.map((_, i) => i === 0 ? speed(row(down - EASE), rows[0]) : i === rows.length-1 ? speed(row(0), row(EASE)) : speed(rows[i-1], rows[i+1]));
  const i = rows.findIndex(([at]) => at >= phase);
  return between(rows[i-1], rows[i], [speeds[i-1], speeds[i]], phase);
}

// After `meters`, for `leg` = { thigh, shin, foot: { ahead, down }, ball }, meters: `foot` is from the ankle to the ball of the foot, and `ball` how high that
// is over the ground when the foot is flat; `path` is how far one base is from the next, as fitted() takes it.
// Gives { hips, turns }: how high the hips are, and { joint: [x, y, z] } in degrees, from the joint each hangs from.
export function strideAt(meters, leg, path) {
  if (!Number.isFinite(meters)) throw new Error(`No distance: ${meters}`);
  const his = fitted(leg, path), left = share(meters/(his.stride*(leg.thigh + leg.shin)) + START), phases = { L: left, R: share(left + .5) };
  const twist = Math.cos(2*Math.PI*(left - KNEE_UP)), turns = {};   // 1 with the right arm farthest ahead, -1 with the left one
  for (const [joint, [lean, turn]] of Object.entries(TRUNK)) turns[joint] = [lean, twist*turn, 0];
  for (const [side, phase] of Object.entries(phases)) {
    const [thigh, knee, ankle, toe] = legAt(phase, his), ahead = (1 + (side === 'R' ? twist : -twist))/2;
    Object.assign(turns, { [`hip.${side}`]: [thigh - TRUNK.pelvis[0], 0, 0], [`knee.${side}`]: [knee, 0, 0], [`ankle.${side}`]: [ankle, 0, 0], [`toe.${side}`]: [toe, 0, 0], [`wrist.${side}`]: [0, 0, 0] });
    for (const part of Object.keys(ARM_BACK)) turns[`${part}.${side}`] = mixed(ARM_BACK[part], ARM_AHEAD[part], ahead);
  }
  return { hips: hipsAt(left, his), turns };
}
