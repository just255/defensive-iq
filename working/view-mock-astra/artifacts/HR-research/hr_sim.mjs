// Read-only measurement of the Count's batted-ball chain. Extracts <script id="tl-physics"> VERBATIM from
// index.html and evaluates it, so the page's own Bat/Contact/Spin/Flight run. Never writes the page.
// Usage: node hr_sim.mjs   (baseline per level);  node hr_q3q4.mjs (swaps and swing types)
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PAGE = path.resolve(here, "..", "..", "index.html");
const html = fs.readFileSync(PAGE, "utf8");
export const sha = crypto.createHash("sha1").update(html).digest("hex").slice(0, 10);
const a = html.indexOf('<script id="tl-physics">');
const b = html.indexOf("</script>", a);
(0, eval)(html.slice(a + '<script id="tl-physics">'.length, b));
export const TL = globalThis.TL;

// LEVELS copied from index.html:4865-4872 (bat mph/length/oz, pitch mph, zone, wallFt); fence height index.html:4876
export const LEVELS = {
  youth: { label: "Youth", mph: 60, zone: [0.38, 0.84], wallFt: 225, bat: { mph: 46, lengthIn: 30, oz: 20 } },
  "13u": { label: "13U", mph: 65, zone: [0.40, 0.91], wallFt: 300, bat: { mph: 54, lengthIn: null, oz: null } },
  hs: { label: "HS", mph: 81.5, zone: [0.45, 1.04], wallFt: 380, bat: { mph: 65, lengthIn: 33, oz: 30 } },
  mlb: { label: "MLB", mph: 94.2, zone: [0.46, 1.07], wallFt: 400, bat: null },
};
export const FENCE_H = 3.0;
const IN = 0.0254;

// Swing variant: batMphAdd (mph added to the level's NORMAL bat speed), batMphMul, attack (deg, null = NORMAL's 9), power rating 0..99
export const NORMALV = { batMphAdd: 0, batMphMul: 1, attack: null, power: 50 };
let V = NORMALV;
export function setVariant(v) { V = { ...NORMALV, ...v }; }

function baseMph(level) { return level.bat ? level.bat.mph : TL.Swing.TYPES[TL.Swing.NORMAL].bat_mph; }
export function swingType(level) {
  const key = "var-" + level.label;
  TL.Swing.TYPES[key] = { ...TL.Swing.TYPES[TL.Swing.NORMAL], bat_mph: baseMph(level) * V.batMphMul + V.batMphAdd,
    attack_deg: V.attack ?? TL.Swing.TYPES[TL.Swing.NORMAL].attack_deg };
  return key;
}
export function batterFor(level) {
  const B = { bats: "R", power: V.power };
  const size = level.bat?.lengthIn;
  return size ? { ...B, bat: { length_m: size * IN, mass_kg: level.bat.oz / TL.Units.KG_TO_OZ } } : B;
}
export function pitchFor(level, kind = "four-seam") {
  const y = (level.zone[0] + level.zone[1]) / 2;
  return TL.PitchPath.make("R", TL.PitchPath.kind_row(kind), level.mph, 1, new TL.Vec2(0, y));
}

// One contact, same arithmetic as Contact.resolve (index.html:1522-1527) with the oval read replaced by (u_x, u_y).
export function hit(level, u_x, u_y, pitch, o = {}) {
  const type = swingType(level), batter = batterFor(level);
  const phi = Math.asin(u_y);
  const vp = pitch.plate_speed();
  const head = TL.Contact._head_on(type, batter, u_x, vp);
  const cosPen = o.noCos ? 1 : Math.cos(phi);
  const exit_mph = TL.Units.mph(head * cosPen);
  const launch = TL.Swing.attack_deg(type) + TL.Contact.LAUNCH_PER_PHI * TL.Builtins.rad_to_deg(phi);
  return { exit_mph, launch, u_y };
}
// o.exitOverride / o.launchOverride replace the page's value; o.spinRpm forces backspin (rpm, positive = lifts)
export function carry(level, pitch, h, o = {}) {
  const type = swingType(level);
  const outcome = { pitch_ms: pitch.plate_speed(), attack_deg: TL.Swing.attack_deg(type), descent_deg: pitch.descent_deg(),
    spin_in: pitch.spin_in(), bat_tilt: TL.Launch.VBA_LEAGUE * -TL.Field.batter_side("R") };
  const exit = o.exitOverride ?? h.exit_mph, la = o.launchOverride ?? h.launch;
  const st = TL.Launch.launch_state(exit, la, 0, outcome, new TL.Vec2(0, h.u_y));
  st.contact_at = TL.Contact.at_plate(pitch).p;
  let spin = st.spin, spin_rpm = st.spin_rpm;
  if (o.spinRpm !== undefined) {
    spin = TL.Spin.vector_full(st.velocity, -o.spinRpm * TL.Spin.RPM_TO_RAD, 0); // negative rad = backspin out (index.html:850-851)
    spin_rpm = o.spinRpm;
  }
  const R = level.wallFt / TL.Units.M_TO_FT;
  let p = st.contact_at, v = st.velocity, y_at_wall = null;
  for (let i = 0; i < 2000; i++) {
    const r = TL.Flight.step(p, v, TL.Flight.STEP, spin, 1.0, TL.Vec3.ZERO);
    const d0 = Math.hypot(p.x, p.z), d1 = Math.hypot(r[0].x, r[0].z);
    if (y_at_wall === null && d1 >= R) { const f = (R - d0) / (d1 - d0); y_at_wall = p.y + (r[0].y - p.y) * f; }
    if (r[0].y <= TL.Flight.GROUND_Y && r[1].y < 0) break;
    p = r[0]; v = r[1];
  }
  const pred = TL.Flight.predict(st.contact_at, st.velocity, 12.0, spin);
  return { dist_ft: pred.distance * TL.Units.M_TO_FT, hang: pred.hang, apex_ft: pred.apex * TL.Units.M_TO_FT,
    y_at_wall_m: y_at_wall, spin_rpm, exit_mph: exit, launch: la,
    clears: y_at_wall !== null && (y_at_wall - TL.Bat.BALL_R) >= FENCE_H };
}

// best over barrel point u_x and undercut u_y (in_play only: |u_y| <= 0.75, index.html:1532). o.fixedLaunch: scan launch angle
// directly (with exit speed from u_y=0 head-on, no cos penalty) - used for the swaps.
export function best(level, o = {}) {
  const pitch = pitchFor(level, o.kind);
  let top = null, bestExit = null;
  for (let ux = -1; ux <= 1.0001; ux += 0.1) {
    for (let uy = -0.75; uy <= 0.7501; uy += 0.025) {
      const h = hit(level, ux, uy, pitch, o);
      const c = carry(level, pitch, h, o);
      const rec = { ux: +ux.toFixed(2), uy: +uy.toFixed(3), ...h, ...c };
      if (!top || rec.dist_ft > top.dist_ft) top = rec;
      if (Math.abs(uy) < 1e-9 && (!bestExit || h.exit_mph > bestExit.exit_mph)) bestExit = rec;
    }
  }
  return { top, bestExit, pitchMph: TL.Units.mph(pitch.plate_speed()) };
}
export const fmt = (x) => ({ ux: x.ux, uy: x.uy, exit_mph: +x.exit_mph.toFixed(1), launch: +x.launch.toFixed(1),
  dist_ft: +x.dist_ft.toFixed(1), apex_ft: +x.apex_ft.toFixed(1), spin_rpm: +x.spin_rpm.toFixed(0),
  y_at_wall_m: x.y_at_wall_m == null ? null : +x.y_at_wall_m.toFixed(2), hang: +x.hang.toFixed(2), clears: x.clears });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log("page sha1[0:10]", sha, "DRAG_K", TL.Flight.DRAG_K, "LIFT_K", TL.Flight.LIFT_K);
  for (const k of Object.keys(LEVELS)) {
    const L = LEVELS[k];
    const r = best(L);
    console.log(`\n== ${L.label}: wall ${L.wallFt} ft, pitch plate speed ${r.pitchMph.toFixed(1)} mph (release ${L.mph})`);
    console.log(" best exit (u_y=0):", JSON.stringify(fmt(r.bestExit)));
    console.log(" best carry:       ", JSON.stringify(fmt(r.top)));
  }
}
