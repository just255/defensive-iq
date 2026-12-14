// Multiplier search (bb-1496 Q3): helper code copied from hr_walls.mjs (same sampling); main below. Run: node hr_walls_mult.mjs POWER|NORMAL
// Walls study (bb-1496): candidate A = TL-sim POWER (+4 mph, attack 13) and NORMAL, glancing penalty halved, power rating spread
// over each level's Blast range (as hr_q6.mjs). Helper code copied from hr_q6.mjs (seed 12345, 20000 draws, same oval/timing sampling).
// Each fly ball is flown ONCE and its path stored; every wall profile is then read off the stored path (the flight does not depend on the wall).
// Run: node hr_walls.mjs  (single thread). Writes walls_output.txt via redirect by the caller.
import { TL, LEVELS, setVariant, swingType, batterFor, pitchFor, sha } from "./hr_sim.mjs";

const N = 20000;
const FOULCHK = process.env.NOFOUL ? 999 : 45; // NOFOUL=1 reproduces hr_q5/q6 (launch-spray filter only)
const M2FT = TL.Units.M_TO_FT;
const factor = (mode, phi) => mode === "full" ? Math.cos(phi) : mode === "half" ? 1 - 0.5 * (1 - Math.cos(phi)) : 1;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
class ShiftedPitch {
  constructor(p, dx, dy) { this.p = p; this.dx = dx; this.dy = dy; }
  time_at_z(z) { return this.p.time_at_z(z); }
  position_at(t) { const q = this.p.position_at(t); return new TL.Vec3(q.x + this.dx, q.y + this.dy, q.z); }
  velocity_at(t) { return this.p.velocity_at(t); }
  plate_speed() { return this.p.plate_speed(); }
  descent_deg() { return this.p.descent_deg(); }
  spin_in() { return this.p.spin_in(); }
}

// ---- wall profiles (radius in m by bearing deg; negative = LF) ----
const TLPTS = [[-70.045998, -70.045998], [-62.777914, -81.81377], [-53.594, -92.827531], [-42.574297, -102.783446], [-29.583017, -110.405322], [-15.316988, -116.344072], [0.0, -120.396], [15.356772, -116.646264], [29.740793, -110.99415], [42.924223, -103.628241], [54.1528, -93.795401], [63.581966, -82.861631], [71.123628, -71.123628]];
function rayRadius(pts, b) {
  const dx = Math.sin(b * Math.PI / 180), dz = -Math.cos(b * Math.PI / 180);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
    const ex = x2 - x1, ez = z2 - z1, den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (x1 * dz - z1 * dx) / den * -1; // segment param
    // solve s*d = p1 + t*e  ->  s*dx - t*ex = x1 ; s*dz - t*ez = z1
    const det = dx * (-ez) - (-ex) * dz;
    const s = (x1 * (-ez) - (-ex) * z1) / det, tt = (dx * z1 - dz * x1) / det;
    if (s > 0 && tt >= -1e-9 && tt <= 1 + 1e-9) return s;
  }
  return null;
}
const TL_R = (b) => rayRadius(TLPTS, Math.max(-45, Math.min(45, b)));
const TL_LINE_L = TL_R(-45), TL_LINE_R = TL_R(45), TL_CF = TL_R(0);
// profile builders: return (bearing)->radius m, or -1 outside the poles (foul)
const FT = 1 / M2FT;
export const profileCircle = (ft) => () => ft * FT;
export const profileTLScaled = (cfFt) => (b) => TL_R(b) * (cfFt * FT / TL_CF);
// lines/center, TL's normalized shape (INFERRED shape: published rules give no gap number)
export const profileShaped = (lineFt, cfFt) => (b) => {
  const lineTL = b < 0 ? TL_LINE_L : TL_LINE_R;
  const g = (TL_R(b) - lineTL) / (TL_CF - lineTL);
  return (lineFt + (cfFt - lineFt) * g) * FT;
};
const PROFILES = {
  "i today circle": (L) => profileCircle(L.wallFt),
  "ii TL scaled (CF=wallFt)": (L) => profileTLScaled(L.wallFt),
  "iii published": (L) => ({ youth: profileCircle(200), "13u": profileCircle(300), hs: profileShaped(300, 350), mlb: profileShaped(325, 400) })[L.key],
};
for (const k of Object.keys(LEVELS)) LEVELS[k].key = k;
const PUB_NOTE = { youth: "LL 200 flat", "13u": "LL Jr/Sr 300 flat", hs: "NFHS 300 lines / 350 CF", mlb: "OBR 325 lines / 400 CF" };

// ---- crossing of a stored path with a profile ----
// path = {x:Float32Array,z,y,n}. returns {y, bearing} at first step where hypot >= R(bearing) or null (lands short / foul pole)
function cross(path, prof) {
  let prevD = Math.hypot(path.x[0], path.z[0]), prevR = null;
  for (let i = 1; i < path.n; i++) {
    const d = Math.hypot(path.x[i], path.z[i]);
    const b = Math.atan2(path.x[i], -path.z[i]) * 180 / Math.PI;
    const R = prof(b);
    if (d >= R) {
      const d0 = Math.hypot(path.x[i - 1], path.z[i - 1]);
      const f = d1(d0, d, R);
      return { y: path.y[i - 1] + (path.y[i] - path.y[i - 1]) * f, bearing: b, R };
    }
  }
  return null;
}
function d1(d0, d, R) { return d === d0 ? 1 : Math.max(0, Math.min(1, (R - d0) / (d - d0))); }

function flyPath(st, maxR) {
  const xs = [], zs = [], ys = [];
  let p = st.contact_at, v = st.velocity;
  xs.push(p.x); zs.push(p.z); ys.push(p.y);
  for (let i = 0; i < 2500; i++) {
    const r = TL.Flight.step(p, v, TL.Flight.STEP, st.spin, 1.0, TL.Vec3.ZERO);
    xs.push(r[0].x); zs.push(r[0].z); ys.push(r[0].y);
    if (r[0].y <= TL.Flight.GROUND_Y && r[1].y < 0) break;
    p = r[0]; v = r[1];
    if (Math.hypot(p.x, p.z) > maxR) break;
  }
  return { x: Float32Array.from(xs), z: Float32Array.from(zs), y: Float32Array.from(ys), n: xs.length };
}

// ---- level + swing setup ----
const TOP = { youth: 52, "13u": 62, hs: 70 };
function setup(L, power, swingName) {
  const mid = L.bat ? L.bat.mph : 70;
  const shift = power === 99 && TOP[L.key] !== undefined ? (TOP[L.key] - 4) - mid : 0;
  const v = swingName === "POWER" ? { batMphAdd: 4, attack: 13 } : {};
  setVariant({ ...v, batMphAdd: (v.batMphAdd ?? 0) + shift, power });
  const type = swingType(L), batter = batterFor(L), pitch = pitchFor(L);
  return { type, batter, pitch, bat: mid + (v.batMphAdd ?? 0) + shift - 4 + 8 * power / 99 };
}

// cache of resolve outputs for one (level,power,swing): FB balls with their pitch, u, spray, launch, dt, taper
function sample(L, S, mode, seed) {
  const { type, batter, pitch } = S;
  const oval = TL.HitOval.of_hitter(TL.HitOval.AVERAGE);
  const ax = oval.rx * TL.HitOval.TAPER_X, ay = oval.ry;
  const zone = { half_width: 0.108, bottom: L.zone[0], top: L.zone[1] };
  const ymid = (L.zone[0] + L.zone[1]) / 2;
  const cross0 = pitch.crossing(), tcross = pitch.time_at_z(TL.Field.FRONT_Z);
  const rnd = rng(seed);
  let contacts = 0, bip = 0; const fbs = [];
  for (let i = 0; i < N; i++) {
    let ox, oy; do { ox = (2 * rnd() - 1) * ax; oy = (2 * rnd() - 1) * ay; } while ((ox / ax) ** 2 + (oy / ay) ** 2 > 1);
    const dt = (2 * rnd() - 1) * TL.Contact.WINDOW_FOUL;
    const aim = new TL.Vec2(0, ymid);
    const sp = new ShiftedPitch(pitch, aim.x + ox - cross0.x, aim.y + oy - cross0.y);
    const out = TL.Contact.resolve(sp, { type, click_t: tcross - TL.Swing.swing_time(type) + dt, aim, zone }, batter);
    if (!out.contact) continue;
    contacts++;
    if (out.kind !== "in_play" || Math.abs(out.spray_deg) > 45) continue;
    bip++;
    if (out.launch_deg < 25 || out.launch_deg > 50) continue;
    fbs.push({ sp, u: out.u, taper: out.oval.taper, spray: out.spray_deg, la: out.launch_deg, dtms: out.dt_ms });
  }
  return { contacts, bip, fbs };
}
// fly the cached fly balls with type/batter (bat speed may differ from the one used to resolve); returns paths
function flyAll(fbs, type, batter, mode, maxR) {
  const paths = []; let evSum = 0;
  for (const b of fbs) {
    const phi = Math.asin(Math.max(-1, Math.min(1, b.u.y)));
    const head = TL.Contact._head_on(type, batter, b.u.x, b.sp.plate_speed());
    const exit = TL.Contact.taper_exit(TL.Units.mph(head * factor(mode, phi)), b.taper);
    evSum += exit;
    const st = TL.Contact.in_play_state(exit, b.la, b.spray, b.u.y, b.sp, TL.Swing.attack_deg(type), b.dtms / 1000, "R");
    paths.push(flyPath(st, maxR));
  }
  return { paths, ev: fbs.length ? evSum / fbs.length : 0 };
}
function hrStats(paths, prof, fenceH) {
  let hr = 0; const where = { pull: 0, center: 0, oppo: 0 };
  for (const p of paths) {
    const c = cross(p, prof);
    if (!c || Math.abs(c.bearing) > FOULCHK) continue;
    if (c.y - TL.Bat.BALL_R >= fenceH) { hr++; if (c.bearing < -15) where.pull++; else if (c.bearing > 15) where.oppo++; else where.center++; }
  }
  return { hr, where };
}

// best-carry ball (grid as hr_q6) flown at several bearings
function bestGrid(L, S, mode) {
  const { type, batter, pitch } = S;
  let top = null;
  for (let ux = -1; ux <= 1.0001; ux += 0.1) {
    const head = TL.Contact._head_on(type, batter, ux, pitch.plate_speed());
    for (let uy = -0.75; uy <= 0.7501; uy += 0.025) {
      const phi = Math.asin(uy);
      const exit = TL.Units.mph(head * factor(mode, phi));
      const la = TL.Swing.attack_deg(type) + TL.Contact.LAUNCH_PER_PHI * TL.Builtins.rad_to_deg(phi);
      const c = flyBest(pitch, type, exit, la, 0, uy);
      if (!top || c.dist_ft > top.dist_ft) top = { ...c, ux, uy, exit, la };
    }
  }
  return top;
}
function stateFor(pitch, type, exit, la, spray, uy) {
  const outcome = { pitch_ms: pitch.plate_speed(), attack_deg: TL.Swing.attack_deg(type), descent_deg: pitch.descent_deg(), spin_in: pitch.spin_in(), bat_tilt: TL.Launch.VBA_LEAGUE * -TL.Field.batter_side("R") };
  const st = TL.Launch.launch_state(exit, la, spray, outcome, new TL.Vec2(0, uy));
  st.contact_at = TL.Contact.at_plate(pitch).p;
  return st;
}
function flyBest(pitch, type, exit, la, spray, uy) {
  const st = stateFor(pitch, type, exit, la, spray, uy);
  const pred = TL.Flight.predict(st.contact_at, st.velocity, 12.0, st.spin);
  return { dist_ft: pred.distance * M2FT };
}
function bestAtBearing(pitch, type, best, b, prof, fenceH) {
  const st = stateFor(pitch, type, best.exit, best.la, b, best.uy);
  const path = flyPath(st, 200);
  const c = cross(path, prof);
  const carry = TL.Flight.predict(st.contact_at, st.velocity, 12.0, st.spin).distance * M2FT;
  return { carry, wallFt: prof(b) * M2FT, y: c ? c.y : null, clears: !!c && c.y - TL.Bat.BALL_R >= fenceH };
}

const FENCE_H = 3.0;
// Per level: profile (ii) TL scaled to CF = wallFt; NORMAL/POWER swing per arg; power 50; find the sweet-spot bat-speed multiplier m
// (on the swing's own sweet-spot speed) giving HR/FB = 9.5% and 13.7% (FanGraphs MLB band). Resolve is cached per level
// (checked: the in-play/fly-ball set does not depend on bat speed - see check line).
const swing = process.argv[2] || "POWER";
const mode = "half";
const t0 = Date.now();
console.log("page sha1[0:10]", sha, "swing", swing, "N", N);
for (const k of Object.keys(LEVELS)) {
  const L = LEVELS[k];
  const S = setup(L, 50, swing);
  const smp = sample(L, S, mode, 12345);
  const prof = profileTLScaled(L.wallFt);
  const s0 = S.bat; // sweet-spot bat mph at m = 1 (power 50)
  const typeKey = "mult-" + L.label;
  const evalM = (m) => {
    // sweet = bat_mph - 4 + 8*50/99 -> bat_mph = m*s0 + 4 - 8*50/99
    TL.Swing.TYPES[typeKey] = { ...TL.Swing.TYPES[S.type], bat_mph: m * s0 + 4 - 8 * 50 / 99 };
    const fl = flyAll(smp.fbs, typeKey, S.batter, mode, 200);
    const h = hrStats(fl.paths, prof, FENCE_H);
    return { m, hr: h.hr, share: 100 * h.hr / smp.fbs.length, ev: fl.ev, where: h.where };
  };
  const base = evalM(1.0);
  console.log(`${L.label}: wall CF ${L.wallFt} ft, FB ${smp.fbs.length}, BIP ${smp.bip}, contacts ${smp.contacts}, sweet-spot bat ${s0.toFixed(2)} mph; at m=1.00: HR/FB ${base.share.toFixed(1)}% mean FB EV ${base.ev.toFixed(1)} mph`);
  const found = {};
  for (const target of [9.5, 13.7]) {
    let lo = 0.9, hi = 2.2, rl = evalM(lo), rh = evalM(hi);
    if (rl.share >= target) { found[target] = { m: lo, note: "already above at lo" }; continue; }
    for (let it = 0; it < 9; it++) {
      const mid = (lo + hi) / 2, r = evalM(mid);
      if (r.share >= target) { hi = mid; rh = r; } else { lo = mid; rl = r; }
    }
    found[target] = { m: hi, share: rh.share, ev: rh.ev, bat: hi * s0, where: rh.where };
  }
  for (const t of [9.5, 13.7]) {
    const f = found[t];
    console.log(`  target ${t}%: m = ${f.m.toFixed(3)} -> sweet-spot bat ${(f.m * s0).toFixed(1)} mph, mean FB exit ${f.ev ? f.ev.toFixed(1) : "?"} mph (x${f.ev ? (f.ev / base.ev).toFixed(3) : "?"} of m=1), HR/FB ${f.share ? f.share.toFixed(1) : "?"}%, where ${JSON.stringify(f.where)}`);
  }
  console.error(`done ${L.label} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
