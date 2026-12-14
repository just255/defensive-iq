// Q5: candidates x levels x power (50, 99). Run: node hr_q5.mjs [N]
// (a) best carry over a grid of barrel point u_x and undercut u_y, with y at the wall of the best-carry ball;
// (b) INFERRED proxy for play: N contacts sampled uniformly over the hit oval (offset) and the timing window (dt), run through the
//     page's own Contact.resolve; exit speed then recomputed with the candidate's glancing-hit factor; flown with the page's Flight.
import { TL, LEVELS, FENCE_H, setVariant, swingType, batterFor, pitchFor, carry, sha } from "./hr_sim.mjs";

const N = Number(process.argv[2] ?? 4000);
const CANDS = [
  ["1 today NORMAL", {}, "full"],
  ["2 TL-sim POWER", { batMphAdd: 4, attack: 13 }, "full"],
  ["3 Tin-game POWER x1.2/13deg", { batMphMul: 1.2, attack: 13 }, "full"],
  ["4 NORMAL, penalty halved", {}, "half"],
  ["5 TL-sim POWER, penalty halved", { batMphAdd: 4, attack: 13 }, "half"],
  ["6a NORMAL, penalty removed", {}, "none"],
  ["6b TL-sim POWER, penalty removed", { batMphAdd: 4, attack: 13 }, "none"],
];
const factor = (mode, phi) => mode === "full" ? Math.cos(phi) : mode === "half" ? 1 - 0.5 * (1 - Math.cos(phi)) : 1;

// small seeded RNG (mulberry32): same draws for every candidate (common random numbers)
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function wallY(state, R) { // height of ball centre where it crosses radius R, or null (lands short)
  let p = state.contact_at, v = state.velocity;
  for (let i = 0; i < 2500; i++) {
    const r = TL.Flight.step(p, v, TL.Flight.STEP, state.spin, 1.0, TL.Vec3.ZERO);
    const d0 = Math.hypot(p.x, p.z), d1 = Math.hypot(r[0].x, r[0].z);
    if (d1 >= R) { const f = (R - d0) / (d1 - d0); return p.y + (r[0].y - p.y) * f; }
    if (r[0].y <= TL.Flight.GROUND_Y && r[1].y < 0) return null;
    p = r[0]; v = r[1];
  }
  return null;
}

function bestGrid(L, pitch, mode) {
  const type = swingType(L), batter = batterFor(L);
  let top = null, anyClear = false;
  for (let ux = -1; ux <= 1.0001; ux += 0.1) {
    const head = TL.Contact._head_on(type, batter, ux, pitch.plate_speed());
    for (let uy = -0.75; uy <= 0.7501; uy += 0.025) {
      const phi = Math.asin(uy);
      const exit = TL.Units.mph(head * factor(mode, phi));
      const la = TL.Swing.attack_deg(type) + TL.Contact.LAUNCH_PER_PHI * TL.Builtins.rad_to_deg(phi);
      const c = carry(L, pitch, { u_y: uy }, { exitOverride: exit, launchOverride: la });
      if (c.clears) anyClear = true;
      if (!top || c.dist_ft > top.dist_ft) top = { ...c, ux, uy };
    }
  }
  return { top, anyClear };
}

class ShiftedPitch { // the real pitch, but the ball crosses the plane at (dx,dy) from where the real one does
  constructor(p, dx, dy) { this.p = p; this.dx = dx; this.dy = dy; }
  time_at_z(z) { return this.p.time_at_z(z); }
  position_at(t) { const q = this.p.position_at(t); return new TL.Vec3(q.x + this.dx, q.y + this.dy, q.z); }
  velocity_at(t) { return this.p.velocity_at(t); }
  plate_speed() { return this.p.plate_speed(); }
  descent_deg() { return this.p.descent_deg(); }
  spin_in() { return this.p.spin_in(); }
}

function sampled(L, pitch, mode, seed) {
  const type = swingType(L), batter = batterFor(L);
  const oval = TL.HitOval.of_hitter(TL.HitOval.AVERAGE);
  const ax = oval.rx * TL.HitOval.TAPER_X, ay = oval.ry; // the hit region (td<=1) is this ellipse
  const R = L.wallFt / TL.Units.M_TO_FT;
  const zone = { half_width: 0.108, bottom: L.zone[0], top: L.zone[1] };
  const ymid = (L.zone[0] + L.zone[1]) / 2;
  const cross = pitch.crossing(), tcross = pitch.time_at_z(TL.Field.FRONT_Z);
  const rnd = rng(seed);
  let contacts = 0, bip = 0, fb = 0, hr = 0, hrAll = 0;
  for (let i = 0; i < N; i++) {
    // uniform in the ellipse (offset of the ball from the UNSLID oval centre), uniform dt over the full foul window
    let ox, oy; do { ox = (2 * rnd() - 1) * ax; oy = (2 * rnd() - 1) * ay; } while ((ox / ax) ** 2 + (oy / ay) ** 2 > 1);
    const dt = (2 * rnd() - 1) * TL.Contact.WINDOW_FOUL;
    const aim = new TL.Vec2(0, ymid);
    const sp = new ShiftedPitch(pitch, aim.x + ox - cross.x, aim.y + oy - cross.y);
    const out = TL.Contact.resolve(sp, { type, click_t: tcross - TL.Swing.swing_time(type) + dt, aim, zone }, batter);
    if (!out.contact) continue;
    contacts++;
    if (out.kind !== "in_play" || Math.abs(out.spray_deg) > 45) continue; // foul back/tip, or past the foul line
    bip++;
    const phi = Math.asin(Math.max(-1, Math.min(1, out.u.y)));
    const head = TL.Contact._head_on(type, batter, out.u.x, sp.plate_speed());
    const exit = TL.Contact.taper_exit(TL.Units.mph(head * factor(mode, phi)), out.oval.taper);
    const attack = TL.Swing.attack_deg(type), la = out.launch_deg;
    if (la < 25 || la > 50) continue;
    fb++;
    const st = TL.Contact.in_play_state(exit, la, out.spray_deg, out.u.y, sp, attack, out.dt_ms / 1000, "R");
    const y = wallY(st, R);
    if (y !== null && y - TL.Bat.BALL_R >= FENCE_H) { hr++; }
  }
  return { N, contacts, bip, fb, hr };
}

console.log("page sha1[0:10]", sha, "N per cell", N);
const rows = [];
for (const power of [50, 99]) {
  for (const [name, v, mode] of CANDS) {
    setVariant({ ...v, power });
    for (const k of Object.keys(LEVELS)) {
      const L = LEVELS[k], pitch = pitchFor(L);
      const g = bestGrid(L, pitch, mode);
      const s = sampled(L, pitch, mode, 12345);
      const t = g.top;
      rows.push({ power, cand: name, level: L.label, wall: L.wallFt, carry: +t.dist_ft.toFixed(1), ev: +t.exit_mph.toFixed(1), la: +t.launch.toFixed(1),
        yWall: t.y_at_wall_m == null ? "-" : +t.y_at_wall_m.toFixed(2), clearBest: t.clears, anyClear: g.anyClear,
        contacts: s.contacts, bip: s.bip, fb: s.fb, hr: s.hr,
        hrFb: s.fb ? +(100 * s.hr / s.fb).toFixed(1) : 0, hrBip: s.bip ? +(100 * s.hr / s.bip).toFixed(1) : 0, hrContact: s.contacts ? +(100 * s.hr / s.contacts).toFixed(1) : 0,
        fbBip: s.bip ? +(100 * s.fb / s.bip).toFixed(0) : 0 });
    }
  }
}
console.log(JSON.stringify(rows));
for (const r of rows) console.log(`P${r.power} ${r.cand.padEnd(34)} ${r.level.padEnd(6)} wall ${r.wall} best ${r.carry} ft (EV ${r.ev} LA ${r.la}) y@wall ${r.yWall} clear ${r.clearBest ? "Y" : "n"}  contacts ${r.contacts} BIP ${r.bip} FB ${r.fb} (${r.fbBip}% of BIP) HR ${r.hr}  HR/FB ${r.hrFb}%  HR/BIP ${r.hrBip}%  HR/contact ${r.hrContact}%`);
