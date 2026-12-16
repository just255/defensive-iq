import { TL, IN, LEVELS, pitch, swing, say } from "./kit.mjs";
import { mulberry32 } from "file:///E:/dev/defensive-iq/working/view-mock-astra/tl-blocks.mjs";
const k = "hs", H = (LEVELS[k].zone[1] - LEVELS[k].zone[0]) / 2 / IN, rnd = mulberry32(17);
const g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const draws = Array.from({ length: 2000 }, () => [g(), g(), g()]);
const cases = [["middle", 0, 0], ...[2, 3, 4, 5, 6, 8].map((d) => [d + " in below", 0, 1 + d / H]), ...[2, 4, 6].map((d) => [d + " in above", 0, -1 - d / H]), ...[2, 4, 8, 12].map((d) => [d + " in off outside", 1 + d / 8.5, 0]), ...[4, 8].map((d) => [d + " in off inside", -1 - d / 8.5, 0])];
console.log("HS, 2000 swings, tap error sd 2.5 in each way, timing sd 25 ms: contact % / in play %");
for (const [n, x, y] of cases) {
  const p = pitch(k, x, y), out = [[1, 1], [1 / 3, 1], [1 / 3, .5]].map((sc) => {
    let c = 0, i = 0; for (const [a, b, t] of draws) { const r = swing(k, p, 2.5 * a, 2.5 * b, 25 * t, sc); c += r.contact; i += r.kind === "in_play"; }
    return `${(c / 20).toFixed(0)}/${(i / 20).toFixed(0)}`; });
  const off = [(p.crossing.x / IN).toFixed(1), ((p.crossing.y - LEVELS[k].zone[0]) / IN).toFixed(1)];
  const ex = [[1, 1], [1 / 3, .5]].map((sc) => say(swing(k, p, 0, 0, 0, sc)));
  console.log(n.padEnd(16), `x ${off[0]} y-bottom ${off[1]}`, "| 1/1", out[0], "| 1/3,1", out[1], "| 1/3,1/2", out[2], "| exact on time:", ex.join(" -> "));
}
console.log("exact tap 12 in off outside, 20..60 ms late:", [20, 30, 40, 50].map((m) => [[1, 1], [1 / 3, .5]].map((sc) => say(swing(k, pitch(k, 1 + 12 / 8.5, 0), 0, 0, m, sc))).join(" -> ")).join(" | "));
const bad = [0, 0]; const p = pitch(k, 0, 0); let n = 0;
for (let dx = -14; dx <= 14; dx += 1) for (let dy = -19; dy <= 19; dy += 1) { n++; [[1, 1], [1 / 3, .5]].forEach((sc, i) => { if (!swing(k, p, dx, dy, 0, sc).contact) bad[i]++; }); }
console.log("middle pitch on time, taps over the whole touch area that MISS:", bad, "of", n);
// spec row: level x timing, the share of wrong versions that differ, at dx=dy=0
for (const ms of [0, -40]) for (const [dx, dy] of [[0, 0], [2, -1.5], [-7, 0]]) { const r = swing(k, p, dx, dy, ms, [1 / 3, .5]); console.log("forgive row", dx, dy, ms, "u.x", r.u.x.toFixed(3), "off.x", r.oval.off.x.toFixed(3), "off_y", r.off_y.toFixed(3), say(r)); }
