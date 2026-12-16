import { loadTL, argPage } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], argPage()); const F = TL.Units.M_TO_FT;
for (const [n, w] of [["Youth", 225], ["13U", 300], ["HS", 380], ["MLB", 400]]) { const p = TL.PlayCount.park_of({ baseFt: 90, wallFt: w, fenceH: 3, backstopFt: 60 });
 console.log(n, [-45, -30, -22.5, -15, -7.5, 0, 7.5, 15, 22.5, 30, 45].map((b) => (p.radius_at(b) * F).toFixed(1)).join(" "));
 if (n === "MLB") for (const b of [-44, -20, 0, 20, 44]) { const a = b * Math.PI / 180, R = p.radius_at(b), q = new TL.Vec2(R * Math.sin(a), -R * Math.cos(a)); try { const v = p.wall_normal(q); console.log(" normal at", b, v.x.toFixed(3), v.z.toFixed(3), "toward home", (-(v.x * q.x + v.z * q.y) / R).toFixed(3)); } catch (e) { console.log(e.message); } } }
