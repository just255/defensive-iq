import { readFileSync } from "node:fs";
const h = readFileSync("homers2.mjs", "utf8").split("const wallH")[0].replace("swing = (dxIn, dyIn, ms, power = 50, y = mid) =>", "swing = (dxIn, dyIn, ms, power = 50, y = mid, x = 0) =>").replace("new Vec2(0, y)", "new Vec2(x, y)");
const body = `
for (const power of [50, 75, 99]) { console.log("power " + power + ", rounded wall, tap 3 and 4 in under the ball: pitch side x timing");
 for (const [n, x] of [["inside", -.2], ["middle", 0], ["outside", .2]]) console.log("  " + n.padEnd(8), [-30, -20, -10, 0, 10, 20, 30].map((ms) => ms + ":" + [-3, -4].map((dy) => { const r = swing(0, dy, ms, power, mid, x); return r.contact ? r.exit_mph.toFixed(0) + "/" + r.spray_deg.toFixed(0) + " " + what(RD, r) + (what(TL, r) === "HR" ? "*" : "") : "miss"; }).join(",")).join("  ")); }
for (const power of [50, 75, 99]) { const R = mulberry32(5); const t = { n: 0, a: 0, b: 0 }; for (let i = 0; i < 1200; i++) { const r = swing((R() - .5) * 6, (R() - .5) * 10, (R() - .5) * 60, power, zone.bottom + R() * (zone.top - zone.bottom), (R() - .5) * .43); if (r.kind !== "in_play") continue; t.n++; if (r.launch_deg < 15 || r.exit_mph < 90) continue; t.a += run(TL, r.state, r.t_contact, i).ruling === "home_run"; t.b += run(RD, r.state, r.t_contact, i).ruling === "home_run"; }
 console.log("power " + power + ": " + t.n + " in play, HR circle wall " + (100 * t.a / t.n).toFixed(1) + "%, rounded " + (100 * t.b / t.n).toFixed(1) + "%"); }`;
(await import("node:fs")).writeFileSync("h3-run.mjs", h + body); await import("./h3-run.mjs");
