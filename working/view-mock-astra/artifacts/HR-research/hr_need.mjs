// What bat speed (NORMAL swing, attack 9) does each level need before its best contact clears its fence, and a
// check of the Count's flight against Nathan's 103 mph / 27 deg / 2000 rpm = 400 ft. Run: node hr_need.mjs
import { TL, LEVELS, best, setVariant, fmt, pitchFor, carry } from "./hr_sim.mjs";

console.log("== Flight check: launch from 1.0 m, exit 103 mph, LA 27 and 28, backspin 2000 rpm forced (Nathan THT 2016: 400 ft)");
{
  const L = LEVELS.mlb, pitch = pitchFor(L);
  for (const la of [27, 28]) {
    const c = carry(L, pitch, { exit_mph: 103, launch: la, u_y: 0.3 }, { spinRpm: 2000 });
    console.log(` LA ${la}: carry ${c.dist_ft.toFixed(1)} ft, apex ${c.apex_ft.toFixed(1)} ft, hang ${c.hang.toFixed(2)} s`);
  }
  // contact height used by the page
  console.log(" contact_at y (m):", TL.Contact.at_plate(pitch).p.y.toFixed(3));
}

console.log("\n== Bat speed needed (sweet-spot mph, NORMAL swing) for the best contact to clear the fence at its wall");
for (const k of Object.keys(LEVELS)) {
  const L = LEVELS[k];
  const base = L.bat ? L.bat.mph : 70;
  let found = null;
  for (let add = 0; add <= 40; add += 0.5) {
    setVariant({ batMphAdd: add });
    const r = best(L).top;
    if (r.clears) { found = { add, bat: base + add, r }; break; }
  }
  setVariant({});
  console.log(`${L.label.padEnd(7)} page bat ${base} mph -> needs ${found ? found.bat.toFixed(1) : "n/a"} mph (+${found ? found.add : "?"}), EV ${found ? fmt(found.r).exit_mph : "-"}, LA ${found ? fmt(found.r).launch : "-"}, carry ${found ? fmt(found.r).dist_ft : "-"} ft vs wall ${L.wallFt}`);
}

console.log("\n== Head-on exit speed (no cos(phi)) and the cos penalty at the best-carry contact, per level");
for (const k of Object.keys(LEVELS)) {
  const L = LEVELS[k];
  setVariant({});
  const r = best(L);
  const head = best(L, { noCos: true }).bestExit;
  console.log(`${L.label.padEnd(7)} head-on max ${head.exit_mph.toFixed(1)} mph; at best-carry contact EV ${r.top.exit_mph.toFixed(1)} (cos penalty ${(head.exit_mph - r.top.exit_mph).toFixed(1)} mph), pitch plate speed ${r.pitchMph.toFixed(1)}`);
}
console.log("\n== best carry if the cos(phi) penalty is removed (everything else the page's)");
for (const k of Object.keys(LEVELS)) {
  const L = LEVELS[k];
  const r = best(L, { noCos: true }).top;
  console.log(`${L.label.padEnd(7)} ${JSON.stringify(fmt(r))}`);
}
