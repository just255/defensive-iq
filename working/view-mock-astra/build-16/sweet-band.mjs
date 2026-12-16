// Exit speed along the bat, square contact, each level's bat: where it stays within 1 and 2 mph of its best.
import { loadTL } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics"], "index.html");
const { Contact, Units, Bat } = TL, v = Units.ms(80);
for (const [name, b] of [["MLB reference bat", { bats: "R", power: 50 }]]) {
	const bat = Bat.of_batter(b), L = bat.length / 0.0254, ss = bat.sweet_spot() * L, at = [];
	for (let x = -12; x <= L - ss; x += 0.1) at.push([x, Units.mph(Contact._head_on("normal", b, x * 0.0254 / Contact.BARREL_REACH, v))]);
	const best = Math.max(...at.map((a) => a[1]));
	for (const d of [1, 2, 5]) { const g = at.filter((a) => a[1] >= best - d).map((a) => a[0]); console.log(`${name}: ${L.toFixed(1)} in, sweet spot ${(L - ss).toFixed(1)} in from the tip; within ${d} mph of ${best.toFixed(1)}: ${g[0].toFixed(1)} to ${g.at(-1).toFixed(1)} in (+ = toward the tip)`); }
	console.log(at.filter((_, i) => i % 20 === 0).map((a) => `${a[0].toFixed(0)}:${a[1].toFixed(1)}`).join(" "));
}
