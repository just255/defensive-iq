import { TL, IN, LEVELS, pitch, swing, say, batterFor } from "./kit.mjs";
const N = [1 / 3, 0.5], O = [1, 1], keys = Object.keys(LEVELS);
console.log("== bats and worst gap (in; + = drawn bat does not reach the ball)");
const lathe = [[0,.026],[.02,.026],[.025,.014],[.342,.014],[.625,.0335],[.823,.0335],[.84,.026],[.842,.001]];
const modeE = [[-25.5,.95],[-24.7,.95],[-24.2,.5],[-16,.55],[-9,.95],[-4,1.25],[7,1.3],[8.1,1.05],[8.5,.5]].map(([x,y])=>[x*IN,y*IN]);
const at = (t, x) => { if (x < t[0][0] || x > t.at(-1)[0]) return -9; const i = Math.max(1, t.findIndex((r) => r[0] >= x)); const [a, b] = [t[i-1], t[i]]; return a[1] + (b[1]-a[1])*(x-a[0])/(b[0]-a[0]); };
for (const k of keys) {
  const b = TL.Bat.of_batter(batterFor(LEVELS[k])), ss = b.sweet_spot() * b.length, s = b.length / .842;
  const prof = { modeE_fixed: (u) => at(modeE, u), lathe_len: (u) => at(lathe, (ss + u) / s), lathe_uniform: (u) => at(lathe, (ss + u) / s) * s, radius_at: (u) => b.radius_at(ss + u) };
  const gaps = Object.entries(prof).map(([n, f]) => n + " " + [.75, .95, 1].map((oy) => { let w = -9; for (let i = -100; i <= 100; i++) if (Math.abs(i) / 100 <= 1.75 * Math.sqrt(1 - oy * oy) + 1e-9) w = Math.max(w, oy * .07 - f(i / 1000) - .037); return (w / IN).toFixed(3); }).join("/"));
  console.log(k, `len ${(b.length/IN).toFixed(1)} sweet ${b.sweet_spot().toFixed(3)} tip past sweet ${((b.length-ss)/IN).toFixed(2)} in;`, gaps.join(" | "));
}
console.log("== owner's swing at each level: ball at the same zone fraction, 80.9 mph and the level's own fastball");
for (const k of keys) for (const sp of [80.9, null]) {
  const X = ((530-467)/340*17*IN) / (8.5*IN), Y = -(1 - 2*(839-682)/(1136-682));
  const p = pitch(k, X, Y, sp);
  console.log(k, sp ?? LEVELS[k].mph, "1/1:", say(swing(k, p, .75, 1.55, -49, O)), "| 1/3,1/2:", say(swing(k, p, .75, 1.55, -49, N)), `cross ${(p.crossing.x/IN).toFixed(2)} ${(p.crossing.y).toFixed(3)}`);
}
console.log("== tap on the ball, middle pitch: widest timing that still connects (ms)");
for (const k of keys) for (const sc of [O, N]) { const p = pitch(k, 0, 0); const g = []; for (let m = -100; m <= 100; m++) if (swing(k, p, 0, 0, m, sc).contact) g.push(m); console.log(k, sc.map(x=>x.toFixed(2)).join("/"), g[0], g.at(-1)); }
console.log("== fixed swings of the specs");
const S = [["test/check rules 13u",0,0,[[0,-2,0],[0,0,0],[0,2,0],[0,5,0],[0,-5,0],[7,0,0],[0,0,61],[0,0,52]]],["hit/follow 13u",0,0,[[0,-1.5,-5],[0,-4,-5],[0,2,-5]]],["hit result",0,0,[[-1.6,-1,-12]]],["oval hs",0,0,[[-.05/IN,-.06/IN,20]]],["swing late",1,0,[[-.5,0,40],[-.5,0,55]]],["swing contact",0,0,[[2.35,0,-21],[2.35,-1.2,-21]]],["swing miss",0,0,[[11.7,0,-115]]],["rig/T1",0,0,[[0,0,0],[0,0,-115],[0,0,89]]],["stats S1",0,0,[[0,4,0],[0,3.75,0],[0,3,0],[1,0,12]]],["stats S1 ruled foul",-1,0,[[0,0,-30]]],["owner mlb",.3,-.2,[[1.63,1.63,-8],[0,2.3,-8],[0,-2.3,-8],[-2.3,0,-8],[2.3,0,-8],[1.63,-1.63,-8]]]];
for (const [n, x, y, l] of S) { const k = n.includes("hs") ? "hs" : n.includes("mlb") ? "mlb" : "13u"; const p = pitch(k, x, y); for (const [dx, dy, ms] of l) console.log(n, `(${dx.toFixed(2)},${dy.toFixed(2)},${ms})`, say(swing(k, p, dx, dy, ms, O)), " -> ", say(swing(k, p, dx, dy, ms, N))); }
for (const y of [-1, -.5, .5, 1]) { const p = pitch("13u", 0, y); const s = y < 0 ? -1 : 1; console.log("testRules slow-clock: 6 in toward middle, y", y, say(swing("13u", p, 0, -6 * (p.crossing.y > .655 ? 1 : -1), 11, O)), " -> ", say(swing("13u", p, 0, -6 * (p.crossing.y > .655 ? 1 : -1), 11, N))); }
