// SHEET-21 rev 2: pads and signs against the rounded wall, from the page's own curve. node fit.mjs build-21/round-play.html (cwd J)
import { loadTL, argPage } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], argPage()), P = TL.Park, D = 180 / Math.PI, FT = 0.3048;
const share = (b) => P.round_at(b * D) / P.round_at(0), at = (x, z) => { const k = share(Math.atan2(x, -z)); return [x * k, z * k]; };
const E = 0.05;
function pad(i) { // the main pad box: local center z -.13, width 1.958, inside face at z 0
  const a = i * 0.02, C = [Math.sin(a) * 100.13, -Math.cos(a) * 100.13];
  const [x0, z0] = at(...C), [xx, zx] = at(C[0] + E, C[1]), [xz, zz] = at(C[0], C[1] + E);
  const J = [(xx - x0) / E, (xz - x0) / E, (zx - z0) / E, (zz - z0) / E];
  const face = (u) => { const X = Math.sin(a) * 100 + u * Math.cos(a), Z = -Math.cos(a) * 100 + u * Math.sin(a), dx = X - C[0], dz = Z - C[1];
    return [x0 + J[0] * dx + J[1] * dz, z0 + J[2] * dx + J[3] * dz]; };
  return face;
}
const inside = (q) => 100 * share(Math.atan2(q[0], -q[1])) - Math.hypot(q[0], q[1]); // + = in front of the curve
for (const [name, w] of [["Youth", 225], ["13U", 300], ["HS", 380], ["MLB", 400]]) {
  const s = w * FT / 100; let worst = 0, gap = 0, fair = 0, at45 = "";
  for (let i = -39; i <= 39; i++) { const f = pad(i); for (let u = -0.979; u <= 0.98; u += 0.0979) { const o = Math.abs(inside(f(u))) * s; worst = Math.max(worst, o); if (Math.abs(i) <= 38) fair = Math.max(fair, o); }
    if (i < 39) { const a = f(0.979), b = pad(i + 1)(-0.979); gap = Math.max(gap, Math.hypot(a[0] - b[0], a[1] - b[1]) * s); } }
  for (const side of [-1, 1]) {
    const ang = side * (name === "Youth" ? 0.242 : 0.216), k = (d) => share(ang + d) * 100 - 0.18, Q = (d) => [k(d) * Math.sin(ang + d), -k(d) * Math.cos(ang + d)];
    const [ax, az] = Q(-0.005), [bx, bz] = Q(0.005), [cx, cz] = Q(0), L = Math.hypot(bx - ax, bz - az), t = [(bx - ax) / L, (bz - az) / L];
    let lo = 9, hi = -9; for (let u = -4.175; u <= 4.176; u += 0.0835) { const c = inside([cx + t[0] * u, cz + t[1] * u]) * s * 100; lo = Math.min(lo, c); hi = Math.max(hi, c); }
    console.log(name, "sign", side < 0 ? "left" : "right", "at", (ang * D).toFixed(1), "deg: in front of the curve", lo.toFixed(1), "to", hi.toFixed(1), "cm");
  }
  console.log(name, "pads within 43.5 deg off the curve at most", (fair * 100).toFixed(2), "cm;", "all pads' inside face off the curve at most", (worst * 100).toFixed(2), "cm; gap between neighbors at most", (gap * 100).toFixed(1), "cm");
}
const park = TL.PlayCount.park_of({ baseFt: 90, wallFt: 400, fenceH: 3, backstopFt: 60 });
for (const b of [-45, -30, 0, 30, 45]) { const a = b / D, R = park.radius_at(b), n = park.wall_normal(new TL.Vec2(R * Math.sin(a), -R * Math.cos(a)));
  console.log("MLB normal at", b, "deg turned", (Math.atan2(n.x * Math.cos(a) + n.z * Math.sin(a), -(n.x * Math.sin(a) - n.z * Math.cos(a))) * D).toFixed(2), "deg from the line to home"); }
