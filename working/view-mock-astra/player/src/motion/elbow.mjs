// Where the elbow of the top hand on a bat goes once that hand is across his chest. The page's hidden skeleton bends that arm toward its hip, and on a drawn
// chest the upper arm then lies inside it. So the arm is swung about the line from shoulder to wrist, both of which stay, until the elbow is ahead of the chest.
import { about, back, cross, dot, oneWay, plus, smooth, times, turned, unit } from './turns.mjs';

export const TOP_HAND = 'R';      // as hold.mjs has it
// Degrees. How far around from straight ahead of his chest the hand is where the elbow starts to swing, and where it is all the way. It is 36 at most up to the
// contact and just after, and past 58 before the hidden elbow is pulled in to the hip, in one frame.
const ACROSS = [38, 58];
const UP = 30;                    // degrees the elbow is over straight ahead: higher, it nears the head and frees the arm by 4 parts in 100 at most
const DEG = Math.PI/180;
const MOST_BACK = 90*DEG;         // the elbow always goes around by the front; only from past its place, by up to this much, does it go back. No body's gets near it

// For an arm along the unit vector `line`, its elbow out toward `pole`, on a chest turned as `chest`: { turn, share }, the turn that swings it and the share
// of the whole way that this is; null where the arm stays as it is.
export function elbowSwing(chest, line, pole) {
  const [x,,z] = turned(back(chest), line), share = smooth(Math.atan2(x, z)/DEG, ...ACROSS);
  if (!share) return null;
  const aside = way => unit(plus(way, line, -dot(way, line))), out = aside(pole), ahead = aside(turned(chest, [0,0,1]));
  const wanted = plus(times(ahead, Math.cos(UP*DEG)), cross(ahead, line), Math.sin(UP*DEG));
  const around = Math.atan2(dot(cross(out, wanted), line), dot(out, wanted));
  return { turn: about(line, share*oneWay(around, MOST_BACK)), share };
}
