
const SC = { tap: 1 / 3, slide: 1 / 2 };
const rel = fromTL(TL.Field.release_point(TL.Field.RIGHT));
const seeded = pageDecl(PAGE, "seededRandom");
function run(key, n, swing) {
	const level = LEVELS[key]; TL.Field.BASE_FT = level.baseFt;
	const field = { baseFt: level.baseFt, wallFt: level.wallFt, fenceH: pageDecl(PAGE, "FENCE_H"), tlSpots: key === "mlb", backstopFt: level.backstopFt };
	const r = seeded("sweep" + key), tally = {}; let bip = 0, lens = 0;
	for (let k = 0; k < n; k++) {
		const q = swing(r);
		const pitch = throwPitch({ type: PITCH_TYPES[0], speed: level.mph, x: q.x, y: q.y }, rel, level);
		const c = swingOf(pitch, q.tap, SC, level).contact;
		if (c.kind !== "in_play") continue;
		const p = TL.PlayCount.simulate({ launch: c.state, t_contact: c.t_contact, field, rng: seeded("s|play|" + k) });
		if (p.ruling === "foul") continue;
		bip++; lens += p.t_end - c.t_contact;
		const w = p.ruling === "home_run" ? "over wall" : p.ruling === "error" ? "undecided" : p.hit ? ["", "1B", "2B", "3B", "inside-park HR"][p.bases] : "out";
		tally[w] = (tally[w] ?? 0) + 1;
	}
	return Object.entries(tally).map(([a, b]) => `${a} ${(100 * b / bip).toFixed(1)}%`).sort().join(", ") + ` | ${bip} balls, play ${(lens / bip).toFixed(1)} s`;
}
console.log("owner's swing:", run("mlb", 300, (r) => ({ x: .3 + r() * .15, y: -.45 + r() * .2, tap: [4, .8, -3.6] })));
for (const key of ["youth", "13u", "hs", "mlb"]) console.log(key.padEnd(6), run(key, 1200, (r) => ({ x: r() * 1.6 - .8, y: r() * 1.6 - .8, tap: [r() * 80 - 40, r() * 8 - 4, r() * 10 - 6] })));
