
const SC = { tap: 1 / 3, slide: 1 / 2 };
const rel = fromTL(TL.Field.release_point(TL.Field.RIGHT));
const seeded = pageDecl(PAGE, "seededRandom");
for (const key of ["youth", "13u", "hs", "mlb"]) {
	const level = LEVELS[key]; TL.Field.BASE_FT = level.baseFt;
	const field = { baseFt: level.baseFt, wallFt: level.wallFt, fenceH: pageDecl(PAGE, "FENCE_H"), tlSpots: key === "mlb", backstopFt: level.backstopFt };
	const r = seeded("stretch" + key); let bip = 0, out = 0, trip = 0, ms = -1e9; const how = {};
	for (let k = 0; k < 3000; k++) {
		const q = { x: r() * 1.6 - .8, y: r() * 1.6 - .8, tap: [r() * 80 - 40, r() * 8 - 4, r() * 10 - 6] };
		const pitch = throwPitch({ type: PITCH_TYPES[0], speed: level.mph, x: q.x, y: q.y }, rel, level);
		const c = swingOf(pitch, q.tap, SC, level).contact;
		if (c.kind !== "in_play") continue;
		const p = TL.PlayCount.simulate({ launch: c.state, t_contact: c.t_contact, field, rng: seeded("s|play|" + k) });
		if (p.ruling === "foul") continue;
		bip++; ms = Math.max(ms, p.t_end - c.t_contact); if (p.bases === 3) trip++;
		if (p.hit && p.out_how) { out++; const w = p.scoring + " / " + p.out_how; how[w] = (how[w] ?? 0) + 1; }
	}
	console.log(key, bip, "balls; hit and out:", out, JSON.stringify(how), "triples", trip, "longest", ms.toFixed(1));
}
