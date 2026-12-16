import { TL, F, mulberry32 } from "./homers.mjs";
import { readFileSync } from "node:fs";
const kit = eval("(" + readFileSync("over.mjs", "utf8").match(/const kit = (.*);\n/)[1].replaceAll("Launch.", "TL.Launch.").replaceAll("new Vec2", "new TL.Vec2").replaceAll("new Vec3", "new TL.Vec3").replaceAll("Field.", "TL.Field.") + ")");
const MLB = { baseFt: 90, wallFt: 400, tlSpots: true, fenceH: 3, backstopFt: 60 }, R = mulberry32(2), by = {};
for (let i = 0; i < 250; i++) { const p = TL.PlayCount.simulate({ launch: kit(60 + R() * 45, -12 + R() * 45, -42 + R() * 84), t_contact: .45, field: MLB, rng: mulberry32(i) });
 const at = (t) => p.sample(t).fielders.find((f) => f.position === "P"), a = at(.45), b = at(p.t_end), d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) * F; const k = (p.ruling + " role " + b.role); (by[k] ??= []).push(+d.toFixed(0)); }
for (const k in by) console.log(k, by[k].length, "plays; ft moved median", by[k].sort((x, y) => x - y)[by[k].length >> 1], "max", by[k].at(-1));
