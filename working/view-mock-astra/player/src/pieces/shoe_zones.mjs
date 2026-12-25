import { lerp } from './shapes.mjs';

// Part faces along the plane where `side` is 0, into [color, faces] behind it (above 0) and before it. Shapes stay: a face that the
// border crosses becomes two, with new corners on its edges.
export function split(faces, side, behind, before) {
  const parts = [[],[]];
  for (const face of faces) {
    [1,-1].forEach((way, k) => {
      const part = [];
      face.forEach((p, i) => {
        const q = face[(i+1)%face.length], s = near(side(p)*way), t = near(side(q)*way);
        if (s >= 0) part.push(p);
        if (s*t < 0) part.push(border(p,q,side));
      });
      if (part.length > 2 && part.some(p => near(side(p)*way) > 0)) parts[k].push(part);
    });
  }
  return [[behind,parts[0]],[before,parts[1]]];
}
const near = v => Math.abs(v) < 1e-9 ? 0 : v;
// Reckoned from the same end for both faces that share the edge, so that they get the very same corner.
function border(p, q, side) {
  const [a,b] = [p,q].sort((u,v) => u[0]-v[0] || u[1]-v[1] || u[2]-v[2]), s = side(a);
  return lerp(a,b,s/(s-side(b)));
}
