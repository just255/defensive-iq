// Two-bone reach, for arms and legs, as the game's arm-reach.js does it.
import { clamp, dot, long, minus, plus, times, unit } from './turns.mjs';

// The middle joint of a limb from `root` toward `target`, bent toward `pole`; and where the limb's end really comes to, which is
// short of the target when that is farther than `most` of the limb's length.
export function reach(root, target, pole, upper, lower, most) {
  const to = minus(target, root), far = long(to), way = times(to, 1/far);
  const d = clamp(far, Math.abs(upper-lower) + .001, (upper+lower)*most);
  const along = (upper*upper + d*d - lower*lower) / (2*d), aside = Math.sqrt(Math.max(0, upper*upper - along*along));
  const side = unit(plus(pole, way, -dot(pole, way)));
  return { middle: plus(plus(root, way, along), side, aside), end: plus(root, way, d), short: Math.max(0, far-d) };
}
