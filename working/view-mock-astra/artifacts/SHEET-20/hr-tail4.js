
const SC = { tap: 1 / 3, slide: 1 / 2 }, level = LEVELS.mlb;
TL.Field.BASE_FT = level.baseFt;
const field = { baseFt: level.baseFt, wallFt: level.wallFt, fenceH: pageDecl(PAGE, "FENCE_H"), tlSpots: true, backstopFt: level.backstopFt };
const rel = fromTL(TL.Field.release_point(TL.Field.RIGHT));
const seeded = pageDecl(PAGE, "seededRandom");
const tally = {}; let shown = 0;
for (let k = 0; k < 400; k++) {
	const x = .3 + (k % 5) * .03, y = -.45 + (k % 7) * .03;
	const pitch = throwPitch({ type: PITCH_TYPES[0], speed: 94, x, y }, rel, level);
	const c = swingOf(pitch, [4, .8, -3.6], SC, level).contact;
	if (c.kind !== "in_play") continue;
	const p = TL.PlayCount.simulate({ launch: c.state, t_contact: c.t_contact, field, rng: seeded("s|play|" + k) });
	const key = `${p.ruling}/${p.scoring || p.out_how}/${p.bases}`; tally[key] = (tally[key] ?? 0) + 1;
	if (p.bases >= 3 && shown++ < 2) {
		const l = TL.Flight.predict(c.state.contact_at, c.state.velocity, undefined, c.state.spin).landing;
		console.log(key, c.exit_mph.toFixed(1), c.launch_deg.toFixed(1), "spray", c.spray_deg.toFixed(1), "land", (Math.hypot(l.x, l.z) / .3048).toFixed(0), "t_ball", (p.t_ball - c.t_contact).toFixed(2), "by", p.fielder, "t_end", (p.t_end - c.t_contact).toFixed(2));
		for (const e of p.events) console.log("   ", JSON.stringify(e).slice(0, 260));
		for (const t of p.throws) console.log("   throw", t.by, "to", t.to_base, "rel", (t.release_t - c.t_contact).toFixed(2), "arr", (t.arrive_t - c.t_contact).toFixed(2));
		for (let t = 0; t <= p.t_end - c.t_contact; t += 1) { const s = p.sample(c.t_contact + t); const f = (v) => [v.x, v.y, v.z].map((n) => (n / .3048).toFixed(0)).join(","); console.log("     ", t.toFixed(0) + "s", s.phase, "holder", s.holder, "ball", f(s.ball), "batter", f(s.batter), "RF", f(s.fielders[8].pos), "CF", f(s.fielders[7].pos)); }
	}
}
console.log(JSON.stringify(tally));
