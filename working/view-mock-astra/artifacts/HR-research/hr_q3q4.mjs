// Q3 (one-input swaps) and Q4 (swing types). Run: node hr_q3q4.mjs
import { TL, LEVELS, best, setVariant, fmt, sha, pitchFor, hit, carry } from "./hr_sim.mjs";

const row = (tag, L, r) => {
  const t = fmt(r.top);
  return `${tag.padEnd(34)} ${L.label.padEnd(7)} wall ${String(L.wallFt).padStart(3)}  carry ${String(t.dist_ft).padStart(6)} ft (${(100 * t.dist_ft / L.wallFt).toFixed(0)}% of wall)  EV ${t.exit_mph}  LA ${t.launch}  spin ${t.spin_rpm} rpm  apex ${t.apex_ft} ft  y@wall ${t.y_at_wall_m}  clears ${t.clears}`;
};
console.log("page sha1[0:10]", sha);

console.log("\n### Q4 swing types (best over barrel point and undercut; carry = Flight.predict landing distance from plate back point)");
const variants = [
  ["NORMAL (the Count today)", {}],
  ["NORMAL, power rating 99 (+4 mph)", { power: 99 }],
  ["TL-sim POWER (+4 mph, attack 13)", { batMphAdd: 4, attack: 13 }],
  ["TL-sim POWER + rating 99", { batMphAdd: 4, attack: 13, power: 99 }],
  ["Tin-game POWER (x1.2 bat, attack 13)", { batMphMul: 1.2, attack: 13 }],
  ["Tin-game POWER + trade (rating 64)", { batMphMul: 1.2, attack: 13, power: 64 }],
];
for (const [tag, v] of variants) {
  setVariant(v);
  for (const k of Object.keys(LEVELS)) console.log(row(tag, LEVELS[k], best(LEVELS[k])));
  console.log("");
}

console.log("### Q3 one-input swaps (MLB and HS; NORMAL swing). Swap = override at the best-carry contact, other inputs as the page has them");
setVariant({});
for (const k of ["hs", "mlb"]) {
  const L = LEVELS[k];
  const base = best(L).top;
  const pitch = pitchFor(L);
  const h0 = { exit_mph: base.exit_mph, launch: base.launch, u_y: base.u_y };
  const run = (tag, o = {}, drag, lift) => {
    const d0 = TL.Flight.DRAG_K, l0 = TL.Flight.LIFT_K;
    if (drag !== undefined) TL.Flight.DRAG_K = drag;
    if (lift !== undefined) TL.Flight.LIFT_K = lift;
    // re-optimize launch angle for this setting (scan launch 15..45 at fixed exit speed)
    let bestc = null;
    for (let la = 15; la <= 45.01; la += 0.5) {
      const c = carry(L, pitch, h0, { ...o, launchOverride: la, exitOverride: o.exitOverride ?? base.exit_mph });
      if (!bestc || c.dist_ft > bestc.dist_ft) bestc = c;
    }
    TL.Flight.DRAG_K = d0; TL.Flight.LIFT_K = l0;
    console.log(`${L.label.padEnd(4)} ${tag.padEnd(46)} carry ${bestc.dist_ft.toFixed(1)} ft @ LA ${bestc.launch.toFixed(1)}  EV ${bestc.exit_mph.toFixed(1)}  spin ${bestc.spin_rpm.toFixed(0)}  y@wall ${bestc.y_at_wall_m == null ? "-" : bestc.y_at_wall_m.toFixed(2)}`);
  };
  // NOTE: with launch overridden the spin still comes from the page's contact model for u_y fixed at the best-carry value
  // (so spin does not follow the new launch). The 'forced spin' rows fix it explicitly.
  run("page as is (u_y fixed, LA re-scanned)");
  for (const rpm of [1500, 2000, 2500]) run(`backspin forced ${rpm} rpm`, { spinRpm: rpm });
  for (const ev of [95, 100, 105, 110]) run(`exit speed ${ev} mph (page spin)`, { exitOverride: ev });
  for (const ev of [95, 100, 105, 110]) run(`exit ${ev} mph + backspin 2000 rpm`, { exitOverride: ev, spinRpm: 2000 });
  run("DRAG_K x0.9", {}, TL.Flight.DRAG_K * 0.9);
  run("DRAG_K x0.8", {}, TL.Flight.DRAG_K * 0.8);
  run("LIFT_K x1.25", {}, undefined, TL.Flight.LIFT_K * 1.25);
}
