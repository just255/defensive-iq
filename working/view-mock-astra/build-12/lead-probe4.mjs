// Lead plan-time probe for row T8: one scripted stream through the measurement's port at LI 1.0 and LI 2.007
// (Tin row "1,0,0,0" diff 0, count 3-2). Prints draws, effort, shift (inches) for each, and whether they differ.
import * as P from "./lead12_port.mjs";
const STREAM = [0.9, 0.9, 0.3, 0.1, 0.7, 0.2, 0.4, 0.6, 0.35, 0.15, 0.55, 0.45, 0.25, 0.65, 0.8, 0.05];
function run(li) {
	let i = 0;
	const u = () => STREAM[i++ % STREAM.length];
	const d = P.MeterLaw.dials();
	const shift = P.computerLanding(P.gridCard(80, 80), "four-seam", li, 2, 0, d, u);
	return { li, draws: i, shift_in: shift };
}
const a = run(1.0), b = run(2.007);
for (const r of [a, b]) console.log(`li ${r.li} draws ${r.draws} shift_in ${r.shift_in.map((x) => x.toPrecision(17)).join(",")}`);
console.log(`differ ${a.shift_in[0] !== b.shift_in[0] || a.shift_in[1] !== b.shift_in[1]}`);
console.log(`pressure 1.0 ${P.MeterLaw.pressure ? P.MeterLaw.pressure(1.0, 80, P.MeterLaw.dials()) : "n/a"} 2.007 ${P.MeterLaw.pressure ? P.MeterLaw.pressure(2.007, 80, P.MeterLaw.dials()) : "n/a"}`);
