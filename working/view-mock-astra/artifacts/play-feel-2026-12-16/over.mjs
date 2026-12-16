import { TL, L, IN, F, mulberry32 } from "./homers.mjs";
const { Vec2, Vec3, Field, Launch, Defense } = TL;
const kit = (mph, deg, spray) => { const st = Launch.launch_state(mph, deg, spray, { pitch_ms: 34, attack_deg: 9, descent_deg: -6, spin_in: 0 }, new Vec2(0, Math.sin((deg - 9) / 1.1 * Math.PI / 180))); st.contact_at = new Vec3(0, .75, Field.FRONT_Z); return st; };
const MLB = { baseFt: 90, wallFt: 400, tlSpots: true, fenceH: 3, backstopFt: 60 };
const play = (b, seed, field = MLB) => TL.PlayCount.simulate({ launch: kit(...b), t_contact: .45, field, rng: mulberry32(seed) });
const who = (p) => typeof p.fielder === "number" ? Defense.POSITIONS[p.fielder] : p.fielder;
const at = (p) => { const s = p.sample(p.t_ball - 1 / 100), f = s.fielders.find((x) => x.position === who(p)), z = p.sample(.45).fielders.find((x) => x.position === who(p)); return { ft: s.ball.y * F, ran: Math.hypot(f.pos.x - z.pos.x, f.pos.z - z.pos.z) * F, reach: Math.hypot(f.pos.x - s.ball.x, f.pos.z - s.ball.z) * F, t: p.t_ball - .45 }; };
for (const s of [-30, -34, -36, -38, -42]) { const p = play([73.3, 10, s], 1), a = at(p); console.log(`screenshot ball 73.3/10 at ${s}: ${p.ruling} ${who(p)} ball ${a.ft.toFixed(1)} ft high, ${a.reach.toFixed(1)} ft from him, ran ${a.ran.toFixed(1)} ft, ${a.t.toFixed(2)} s`); }
const R = mulberry32(9), H = {}, n = {}; let inf = 0, tot = 0; const hs = [];
for (let i = 0; i < 2500; i++) { const p = play([60 + R() * 47, 5 + R() * 20, -42 + R() * 84], i); tot++; if (p.ruling !== "caught" || !/^(SS|.B|P)$/.test(who(p))) continue; inf++; hs.push(at(p)); }
const sh = (f) => (100 * hs.filter(f).length / hs.length).toFixed(0) + "%";
console.log(`liners 60-107 mph, 5-25 deg: infielders catch ${(100 * inf / tot).toFixed(0)}% of them. Of those catches: ball over 6.2 ft (his head) ${sh((a) => a.ft > 6.2)}, over 7 ft ${sh((a) => a.ft > 7)}, 3 ft or more to the side or behind ${sh((a) => a.reach >= 2.9)}, ran over 6 ft first ${sh((a) => a.ran > 6)}`);
// carry of a fly on the ground plane, no wall
const far = { ...MLB, wallFt: 900 };
console.log("carry ft (MLB, dead center, landing):"); for (const deg of [22, 25, 28, 31, 35]) console.log("  " + deg + " deg", [90, 95, 100, 103, 105, 107, 110].map((mph) => { const st = kit(mph, deg, 0); const l = TL.Flight.predict(st.contact_at, st.velocity, undefined, st.spin).landing; return `${mph}:${(Math.hypot(l.x, l.z) * F).toFixed(0)}`; }).join(" ")); const st = kit(100, 28, 0); console.log(JSON.stringify(st));
