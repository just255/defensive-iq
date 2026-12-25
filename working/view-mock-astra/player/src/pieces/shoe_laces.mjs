import { aroundFront, bar, lerp } from './shapes.mjs';

// Where each bar crosses the middle of the lace bed, 0 at the bend and 1 at the throat, toe side first.
const BARS = [.11,.33,.55,.77];
const WIDTH = .105, SLANT = .13, RAISED = .0062;

// Four bars across the lace bed, bent over its two edges, their ends swept back.
export function laces(b, { shoulder, top, collar }) {
  const inner = [top.at(-1), collar[0]], outer = [shoulder.at(-1), collar[1]];
  const bed = (t, side) => side ? lerp(lerp(...inner, t), lerp(...outer, t+SLANT), .98) : lerp(...inner, t);
  return BARS.flatMap(t => {
    const lift = ([x,y,z], side, d) => [x + d*(side ? .62 : .25), y + d*(side ? .75 : .88), z + d*.4];
    const lines = [[0,-.0006],[.24,RAISED],[.78,RAISED],[1,-.0006]]
      .map(([across, height]) => aroundFront([0,1].map(side => lift(bed(t + (across-.5)*WIDTH, side), side, height))));
    return bar(lines[0].map((_,k) => lines.map(line => line[k])));
  });
}
