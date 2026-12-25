import { fan, flatRing } from './shapes.mjs';

// The collar edge: from the upper's loop it slopes down and inward into the sock, all around, to a point under the ankle.
export function collarEdge(b, { collar }) {
  return fan(flatRing(collar), [0, -.42*b.ankle, 0]);
}
