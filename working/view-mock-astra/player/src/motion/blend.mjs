// The pieces that bend. The shirt's belly hangs between the belt and the chest, and each sleeve between the chest and the arm, so
// that both ends of them stay where they join on, however far he turns. The lower edge of the seat goes with each thigh, and
// the cuff of a batting glove stays around the forearm. The neck stands in the collar and leans with the head from there up; its own joint
// carries none of it, because the clip bends that one back where the head goes ahead, and a middle that followed it would be pinched.
// Every other piece hangs on one joint.
import { SIDES } from './clip-map.mjs';
import { after, back, clamp, minus, partTurn } from './turns.mjs';

// A joint of our own between chest and upper arm, turned half as far as the arm: a sleeve that turned the whole way at once would fold.
export const CAP = side => `cap.${side}`;
// The assembler's joints at rest, with these two, which rest in the shoulders.
export const withCaps = at => ({ ...at, ...Object.fromEntries(SIDES.map(side => [CAP(side), at[`shoulder.${side}`]])) });
// And one between forearm and hand, for a figure whose wrists bend: it points along the forearm, and is turned about it as the hand is.
export const CUFF = side => `cuff.${side}`;
export const withCuffs = at => ({ ...at, ...Object.fromEntries(SIDES.map(side => [CUFF(side), at[`wrist.${side}`]])) });
// And one where the head sits, for the top of the neck: it leans on the chest as far as the head does, but turns about the neck's length only by the
// share TWIST of what the head turns. The head turns by up to 63 degrees, and skin that went along would fold like a wrung cloth.
export const THROAT = 'throat';
const TWIST = .05;   // of 0 to .45 the one with the shallowest folds
export const withThroat = at => ({ ...at, [THROAT]: at.head });
// Where it is in a pose that has chest and head, with the joints at rest `at`.
export const throatIn = ({ chest, head }, at) => ({ at: head.at, turn: after(chest.turn, partTurn(minus(at.head, at.chest), after(back(chest.turn), head.turn), 1, TWIST)) });

// Each piece's stops, from one end to the other: a joint, and the line through the piece, seen from the front, where it is carried by
// that joint alone; between two lines, by both. Only its surfaces of that `color` bend, or all when it names none. A line is two places from the piece's `origin`, outward in meters and up in shares
// of the way to `end`. Where the joints have none that it `needs`, the piece does not bend: the runner's wrists are straight.
const BENDS = {
  abdomen: () => ({ color: 'cloth', origin: 'pelvis', end: 'neck', stops: [['pelvis', [0,.25], [-.1,.25]], ['chest', [0,.44], [-.1,.44]]] }),
  neck: () => ({ origin: 'neck', end: 'head', stops: [['chest', [0,.5], [-.1,.5]], [THROAT, [0,1.95], [-.1,1.95]]] }),
  upper_arm: side => ({ color: 'cloth', origin: `shoulder.${side}`, end: `elbow.${side}`, stops: [
    [`shoulder.${side}`, [.050,.200], [-.066,.585]], [CAP(side), [-.050,-.128], [-.090,.490]], ['chest', [-.125,-.090], [-.130,.440]]] }),
  pelvis: side => ({ color: 'ivory', origin: `hip.${side}`, end: `knee.${side}`, stops: [['pelvis', [-.090,.280], [.050,0]], [`hip.${side}`, [-.045,.250], [.050,.130]]] }),
  batting_glove: side => ({ needs: CUFF(side), origin: `wrist.${side}`, end: `middle1.${side}`, stops: [[CUFF(side), [-.1,0], [.1,0]], [`wrist.${side}`, [-.1,.43], [.1,.43]]] }),
};

// For a surface of a piece and the joints at rest: point -> [joint, other joint, the other's share]. A piece in the middle of him has
// a left and a right half.
export function carriersOf({ name, joint }, color, at) {
  const [kind, side] = name.split('.'), bendOf = BENDS[kind], bend = bendOf?.(side ?? 'L');
  if (!bend || (bend.color ?? color) !== color || (bend.needs && !at[bend.needs])) return () => [joint, joint, 0];
  const halves = Object.fromEntries(['L', 'R'].map(half => [half, carriedBy(bendOf(half), half, at)]));
  return point => halves[side ?? (point[0] < 0 ? 'R' : 'L')](point);
}
function carriedBy({ origin: from, end, stops }, side, at) {
  const origin = at[from], up = at[end][1] - origin[1], out = side === 'R' ? -1 : 1;
  const lines = stops.map(([, ...ends]) => ends.map(([x, share]) => [x, share*up]));
  // How far beyond a line a point is, toward the next stop.
  const beyond = ([[ax,ay],[bx,by]], x, y) => ((y-ay)*(ax-bx) - (x-ax)*(ay-by))/Math.hypot(bx-ax, by-ay);
  return point => {
    const [x, y] = minus(point, origin), past = lines.map(line => beyond(line, out*x, y));
    let i = 0;
    while (i < past.length-2 && past[i+1] > 0) i++;
    return [stops[i][0], stops[i+1][0], clamp(past[i]/(past[i]-past[i+1]), 0, 1)];
  };
}
