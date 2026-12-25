// How far a ray goes through a surface. The surface's triangles are kept in boxes inside boxes, so that a ray tries only those it can meet.
const FEW = 4;           // triangles in a box that is not divided any more
const ROOM = 1e-6;       // a box is this much larger than what is in it: more than all the rounding below

// The boxes of these faces, for reach(): each { low, high } with either two `halves` or the `triangles` in it, every one of these its
// first corner and its two sides from there, nine numbers.
export function boxed(faces) {
  const triangles = faces.flatMap(face => face.slice(2).map((c,i) => {
    const a = face[0], b = face[i+1], ways = [0,1,2];
    return { low: ways.map(k => Math.min(a[k],b[k],c[k])), high: ways.map(k => Math.max(a[k],b[k],c[k])), middle: ways.map(k => a[k]+b[k]+c[k]),
      numbers: [...a, ...ways.map(k => b[k]-a[k]), ...ways.map(k => c[k]-a[k])] };
  }));
  return triangles.length ? box(triangles) : null;
}

function box(triangles) {
  const low = [Infinity,Infinity,Infinity], high = [-Infinity,-Infinity,-Infinity];
  for (const one of triangles) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k],one.low[k]-ROOM); high[k] = Math.max(high[k],one.high[k]+ROOM); }
  if (triangles.length <= FEW) return { low, high, triangles: triangles.map(({ numbers }) => numbers), halves: null };
  const sizes = high.map((v,k) => v-low[k]), long = sizes.indexOf(Math.max(...sizes)), half = triangles.length >> 1;
  const inOrder = triangles.slice().sort((a,b) => a.middle[long]-b.middle[long]);
  return { low, high, triangles: null, halves: [box(inOrder.slice(0,half)),box(inOrder.slice(half))] };
}

// How far from `center` a ray leaves the last of the triangles it goes through; 0 if it meets none.
// Written out in numbers: this runs some ten thousand times for one pad.
export function reach([cx,cy,cz], [wx,wy,wz], boxes) {
  const ix = 1/wx, iy = 1/wy, iz = 1/wz, open = boxes ? [boxes] : [];
  let far = 0;
  while (open.length) {
    const { low, high, triangles, halves } = open.pop();
    // Where the ray comes into the box and where it leaves. A ray along a side gives no number there, and that side then rules nothing out.
    let from = 0, to = Infinity, a = (low[0]-cx)*ix, b = (high[0]-cx)*ix;
    if (a > b) { const c = a; a = b; b = c; }
    if (a > from) from = a;
    if (b < to) to = b;
    a = (low[1]-cy)*iy; b = (high[1]-cy)*iy;
    if (a > b) { const c = a; a = b; b = c; }
    if (a > from) from = a;
    if (b < to) to = b;
    a = (low[2]-cz)*iz; b = (high[2]-cz)*iz;
    if (a > b) { const c = a; a = b; b = c; }
    if (a > from) from = a;
    if (b < to) to = b;
    // What ends before the farthest place met so far cannot be farther.
    if (from > to || to < far) continue;
    if (halves) { open.push(halves[0],halves[1]); continue; }
    for (const t of triangles) {
      const ux = t[3], uy = t[4], uz = t[5], vx = t[6], vy = t[7], vz = t[8];
      const px = wy*vz-wz*vy, py = wz*vx-wx*vz, pz = wx*vy-wy*vx, det = ux*px+uy*py+uz*pz;
      if (Math.abs(det) < 1e-14) continue;
      const tx = cx-t[0], ty = cy-t[1], tz = cz-t[2], s = (tx*px+ty*py+tz*pz)/det;
      if (s < -1e-9 || s > 1+1e-9) continue;
      const qx = ty*uz-tz*uy, qy = tz*ux-tx*uz, qz = tx*uy-ty*ux, w = (wx*qx+wy*qy+wz*qz)/det;
      if (w >= -1e-9 && s+w <= 1+1e-9) far = Math.max(far,(vx*qx+vy*qy+vz*qz)/det);
    }
  }
  return far;
}
