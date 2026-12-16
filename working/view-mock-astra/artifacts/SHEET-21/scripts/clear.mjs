// SHEET-21 rev 2, W2/W3 balls: which kitLaunch balls clear the rounded MLB wall. node clear.mjs <page> in build-21/
import { loadTL, argPage, mulberry32 } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], argPage()), { Launch, Vec2, Vec3, Field, Defense, Body, PlayCount } = TL;
const KIT = { pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 };
const kit = (m, d, s) => { const l = Launch.launch_state(m, d, s, KIT, new Vec2(0, 0)); l.contact_at = new Vec3(0, 0.9, Field.FRONT_Z); return l; };
const react = Defense.POSITIONS.map((p) => (Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN));
const L = { Youth: [70, 225, 25, false], "13U": [90, 300, 60, false], HS: [90, 380, 60, false], MLB: [90, 400, 60, true] };
for (const [lvl, m, d, s] of [["MLB", 99.5, 30, 32], ["MLB", 99.5, 30, -32], ["MLB", 99.5, 30, 0], ["MLB", 101, 30, 38], ["MLB", 101, 30, 0], ["MLB", 103, 30, 38], ["MLB", 103, 30, 32], ["MLB", 103, 30, 0], ["MLB", 112, 28, 0], ["HS", 98, 30, 38], ["HS", 98, 30, 0], ["MLB", 108, 14, 32], ["MLB", 108, 16, 32], ["MLB", 105, 18, 32], ["13U", 85, 20, 32], ["Youth", 70, 25, 32]]) {
  const [baseFt, wallFt, backstopFt, tlSpots] = L[lvl];
  let r; try { r = PlayCount.simulate({ launch: kit(m, d, s), t_contact: 0.45, reactions: react, runner_error: 0, rng: mulberry32(1), field: { baseFt, wallFt, backstopFt, fenceH: 3, tlSpots } }); } catch (e) { r = { ruling: "threw " + e.message }; }
  console.log(lvl, m, d, s, "->", r.ruling, r.scoring, r.fielder, (r.events || []).map((e) => e.kind + "@" + (e.t ?? 0).toFixed(2)).join(" "));
}
