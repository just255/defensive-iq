// Q6: candidates 4 and 5 with the power rating mapped to each level's Blast range. Same method and draws as hr_q5.mjs
// (helper code copied from it: seed 12345, 20000 draws). Run: node hr_q6.mjs
// Today: bat mph = level.bat.mph (the range midpoint) + (-4 + 8*power/99); power 50 -> +0.04, power 99 -> +4.
// Q6 mapping: power 50 = midpoint (as today), power 99 = the range top (Youth 52, 13U 62, HS 70; MLB unchanged: 70 + 4).
// To make the page's own formula land on the top at power 99 (it adds +4 there), the type's bat_mph is set to top - 4:
// batMphAdd = (top - 4) - mid for power 99, 0 for power 50. POWER's +4 mph goes on top of either.
import fs from "node:fs";
import { TL, LEVELS, FENCE_H, setVariant, swingType, batterFor, pitchFor, carry, sha } from "./hr_sim.mjs";

const N = 20000;
const factor = (mode, phi) => mode === "full" ? Math.cos(phi) : mode === "half" ? 1 - 0.5 * (1 - Math.cos(phi)) : 1;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function wallY(state, R) {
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
  let top = null;
  for (let ux = -1; ux <= 1.0001; ux += 0.1) {
    const head = TL.Contact._head_on(type, batter, ux, pitch.plate_speed());
    for (let uy = -0.75; uy <= 0.7501; uy += 0.025) {
      const phi = Math.asin(uy);
      const exit = TL.Units.mph(head * factor(mode, phi));
      const la = TL.Swing.attack_deg(type) + TL.Contact.LAUNCH_PER_PHI * TL.Builtins.rad_to_deg(phi);
      const c = carry(L, pitch, { u_y: uy }, { exitOverride: exit, launchOverride: la });
      if (!top || c.dist_ft > top.dist_ft) top = { ...c, ux, uy };
    }
  }
  return top;
}
class ShiftedPitch {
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
  const ax = oval.rx * TL.HitOval.TAPER_X, ay = oval.ry;
  const R = L.wallFt / TL.Units.M_TO_FT;
  const zone = { half_width: 0.108, bottom: L.zone[0], top: L.zone[1] };
  const ymid = (L.zone[0] + L.zone[1]) / 2;
  const cross = pitch.crossing(), tcross = pitch.time_at_z(TL.Field.FRONT_Z);
  const rnd = rng(seed);
  let contacts = 0, bip = 0, fb = 0, hr = 0;
  for (let i = 0; i < N; i++) {
    let ox, oy; do { ox = (2 * rnd() - 1) * ax; oy = (2 * rnd() - 1) * ay; } while ((ox / ax) ** 2 + (oy / ay) ** 2 > 1);
    const dt = (2 * rnd() - 1) * TL.Contact.WINDOW_FOUL;
    const aim = new TL.Vec2(0, ymid);
    const sp = new ShiftedPitch(pitch, aim.x + ox - cross.x, aim.y + oy - cross.y);
    const out = TL.Contact.resolve(sp, { type, click_t: tcross - TL.Swing.swing_time(type) + dt, aim, zone }, batter);
    if (!out.contact) continue;
    contacts++;
    if (out.kind !== "in_play" || Math.abs(out.spray_deg) > 45) continue;
    bip++;
    const phi = Math.asin(Math.max(-1, Math.min(1, out.u.y)));
    const head = TL.Contact._head_on(type, batter, out.u.x, sp.plate_speed());
    const exit = TL.Contact.taper_exit(TL.Units.mph(head * factor(mode, phi)), out.oval.taper);
    const la = out.launch_deg;
    if (la < 25 || la > 50) continue;
    fb++;
    const st = TL.Contact.in_play_state(exit, la, out.spray_deg, out.u.y, sp, TL.Swing.attack_deg(type), out.dt_ms / 1000, "R");
    const y = wallY(st, R);
    if (y !== null && y - TL.Bat.BALL_R >= FENCE_H) hr++;
  }
  return { contacts, bip, fb, hr };
}

const TOP = { youth: 52, "13u": 62, hs: 70 }; // Blast range tops (index.html:4856-4859)
const CANDS = [["4 NORMAL, penalty halved", {}, "half"], ["5 TL-sim POWER, penalty halved", { batMphAdd: 4, attack: 13 }, "half"]];
console.log("page sha1[0:10]", sha, "N", N);
const rows = [];
for (const power of [50, 99]) {
  for (const [name, v, mode] of CANDS) {
    for (const k of Object.keys(LEVELS)) {
      const L = LEVELS[k], pitch = pitchFor(L);
      const mid = L.bat ? L.bat.mph : 70;
      const shift = power === 99 && TOP[k] !== undefined ? (TOP[k] - 4) - mid : 0;
      setVariant({ ...v, batMphAdd: (v.batMphAdd ?? 0) + shift, power });
      const bat = mid + (v.batMphAdd ?? 0) + shift - 4 + 8 * power / 99;
      const t = bestGrid(L, pitch, mode);
      const s = sampled(L, pitch, mode, 12345);
      rows.push({ power, cand: name, level: L.label, bat: +bat.toFixed(1), wall: L.wallFt, carry: +t.dist_ft.toFixed(1), ev: +t.exit_mph.toFixed(1),
        yWall: t.y_at_wall_m == null ? "-" : +t.y_at_wall_m.toFixed(2), clear: t.clears, ...s,
        hrFb: s.fb ? +(100 * s.hr / s.fb).toFixed(1) : 0, hrBip: +(100 * s.hr / s.bip).toFixed(1), hrContact: +(100 * s.hr / s.contacts).toFixed(1) });
    }
  }
}
for (const r of rows) console.log(`P${r.power} ${r.cand.padEnd(32)} ${r.level.padEnd(6)} sweet-spot bat ${r.bat} mph  best ${r.carry} ft (EV ${r.ev}) y ${r.yWall} ${r.clear ? "CLEARS" : ""}  FB ${r.fb} HR ${r.hr}  ${r.hrFb} / ${r.hrBip} / ${r.hrContact}`);
const levels = ["Youth", "13U", "HS", "MLB"];
let md = "| power | candidate | bat mph (sweet spot) Youth/13U/HS/MLB | " + levels.join(" | ") + " |\n|---|---|---|---|---|---|---|\n";
for (const power of [50, 99]) for (const [name] of CANDS) {
  const rs = levels.map((l) => rows.find((r) => r.power === power && r.cand === name && r.level === l));
  md += `| ${power} | ${name} | ${rs.map((r) => r.bat).join(" / ")} | ` + rs.map((r) => `${Math.round(r.carry)} ft; y ${r.yWall}${r.clear ? " CLEARS" : ""}; ${r.hrFb} / ${r.hrBip} / ${r.hrContact}`).join(" | ") + " |\n";
}
fs.writeFileSync(new URL("./q6_table.md", import.meta.url), md);
console.log("\n" + md);
