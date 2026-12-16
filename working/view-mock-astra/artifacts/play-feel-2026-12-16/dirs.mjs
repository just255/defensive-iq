// Hit share by direction: node dirs.mjs <page>
import { readFileSync } from "node:fs";
const code = readFileSync("gaps.mjs", "utf8").split("const p0 = ")[0].replace(/^\/\/.*\n/, "");
const head = code; const run = `
const R = mulberry32(3), A = []; for (let a = -42; a <= 42; a += 6) A.push(a);
console.log("bearing (3B line -45, CF 0, 1B line 45)".padEnd(22)); console.log("".padEnd(26), A.map((a) => String(a).padStart(5)).join(""));
for (const [name, lo, hi, e0, e1] of [["ground 60-80 mph", -15, 8, 60, 80], ["ground 80-95", -15, 8, 80, 95], ["ground 95-107", -15, 8, 95, 107], ["line 85-95", 10, 25, 85, 95], ["line 95-107", 10, 25, 95, 107], ["fly 85-95", 25, 45, 85, 95], ["fly 95-107", 25, 45, 95, 107]]) {
 let tot = 0; const row = A.map((a, k) => { let n = 0; for (let i = 0; i < 150; i++) { const p = play([e0 + R() * (e1 - e0), lo + R() * (hi - lo), a - 3 + R() * 6], 9000 + i + k * 999); if (!(p.ruling === "caught" || p.out_how)) n++; } tot += n; return pc(n, 150); });
 console.log(name.padEnd(20), pc(tot, 150 * A.length), "|", row.join("")); }`;
(await import("node:fs")).writeFileSync("dirs-run.mjs", head + run); await import("./dirs-run.mjs");
