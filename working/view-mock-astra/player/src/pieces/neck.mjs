import { fan, lerp, ringFromHalf, slenderness, surface, tube } from './shapes.mjs';
import { grown, tagged } from './muscles.mjs';

const BASE = [[0, .237], [.24, .224], [.564, .141], [.79, -.045], [.61, -.253], [0, -.337]];
// Parallel edges keep the throat and the two sweeping muscle planes flat.
// The throat widens under the jaw while the side planes narrow.
const WIDTHS = [1.72, .47, .45, 1.18];
// How far up from the root the neck has corners of its own, about as high as the collar: it turns with the head only from there on (motion/blend.mjs).
const COLLAR = .43;

// The neck's two outlines in meters, as wide as BASE says times its slenderness, from its joint, at the root in the shirt and under the jaw, grown each at its place.
export function outlines(body) {
  const scale = [slenderness(body)*body.headWidth / 2, body.neck, body.neckToHead*body.headDepth], base = BASE, upper = [[0, .208]];
  for (let i = 0; i < base.length - 1; i++) {
    const [x, z] = upper[i];
    const width = WIDTHS[i] ?? x / base[i][0];
    upper.push([x + width * (base[i + 1][0] - base[i][0]), z + width * (base[i + 1][1] - base[i][1])]);
  }
  const height = 1 + .32 * body.headHeight / body.neck;
  // Continue the throat into the shirt so the V stays filled when he throws.
  const root = base.map(([x,z]) => [1.12*x, -.73, z*(z > 0 ? 1.42 : 1.12)]), jaw = upper.map(([x, z]) => [x, height, z]);
  return [[root, 1], [jaw, 0]].map(([half, along]) => ringFromHalf(half).map(p => grown(body, 'neck', p.map((v, k) => v*scale[k]), along)));
}

// Its outline that share of the way up from one to the other.
const outlineAt = (low, high, f) => low.map((p, i) => lerp(p, high[i], f));

// How far the neck's skin stands from its middle at the height of a point and in its direction.
export function reach(body, [x, y, z]) {
  const [low, high] = outlines(body), f = (y-low[0][1]) / (high[0][1]-low[0][1]), ring = outlineAt(low, high, f);
  const length = Math.hypot(x, z), u = x/length, w = z/length;
  let far = 0;
  ring.slice(1).forEach((b, i) => {
    const a = ring[i], dx = b[0]-a[0], dz = b[2]-a[2], det = u*dz-w*dx;
    if (Math.abs(det) < 1e-12) return;
    const s = (w*a[0]-u*a[2]) / det, r = (a[0]*dz-a[2]*dx) / det;
    if (s >= -1e-9 && s <= 1+1e-9) far = Math.max(far, r);
  });
  return far;
}

export const neck = {
  name: 'neck', joint: 'neck', group: 'both', slot: 'body',
  build(body, joints) {
    const [low, high] = outlines(body), middle = ring => [0, ring[0][1], -.04*body.headDepth];
    const faces = [...tagged(tube([low, outlineAt(low, high, COLLAR), high]), 'neck'), ...fan(low, middle(low)).map(f => f.reverse()), ...fan(high, middle(high))];
    return [surface('skin', faces, [1, 1, 1], joints.at.neck)];
  },
};
