
const SC = { tap: 1 / 3, slide: 1 / 2 };
const rel = fromTL(TL.Field.release_point(TL.Field.RIGHT));
const FENCE_H = pageDecl(PAGE, "FENCE_H");
console.log("METERS", JSON.stringify(BATTER), FENCE_H);
for (const [key, level] of Object.entries(LEVELS)) {
	TL.Field.BASE_FT = level.baseFt;
	const field = { baseFt: level.baseFt, wallFt: level.wallFt, fenceH: FENCE_H, tlSpots: key === "mlb", backstopFt: level.backstopFt };
	let hr = [], far = [], n = 0;
	for (const type of [0, 1, 2]) for (const f of type === 0 ? [.95, 1, 1.05] : [.85]) for (const x of [-.8, -.4, 0, .4, .8]) for (const y of [-.8, -.4, 0, .4, .8]) {
		const pitch = throwPitch({ type: PITCH_TYPES[type], speed: level.mph * f, x, y }, rel, level);
		for (let dt = -50; dt <= 30; dt += 10) for (let dy = -8; dy <= 2; dy += 1) for (const dx of [-3, 0, 3]) {
			const c = swingOf(pitch, [dt, dx, dy], SC, level).contact; n++;
			if (c.kind !== "in_play" || Math.abs(c.spray_deg) > 45) continue;
			const l = TL.Flight.predict(c.state.contact_at, c.state.velocity, undefined, c.state.spin).landing;
			const d = Math.hypot(l.x, l.z) / .3048;
			far.push([d, c.exit_mph, c.launch_deg, c.spray_deg, type, f, x, y, dt, dx, dy, c]);
		}
	}
	far.sort((a, b) => b[0] - a[0]);
	for (const r of far.slice(0, 400)) {
		let s = 7; const p = TL.PlayCount.simulate({ launch: r[11].state, t_contact: r[11].t_contact, field, rng: () => (s = (s * 16807) % 2147483647) / 2147483647 });
		r[12] = p.ruling; if (p.ruling === "home_run") hr.push(r);
	}
	console.log(key, "wall", level.wallFt, "n", n, "fair", far.length, "HR in longest 400:", hr.length, "over wall dist:", far.filter((r) => r[0] > level.wallFt).length);
	for (const r of far.slice(0, 6)) console.log("   ", r[0].toFixed(0) + "ft", r[1].toFixed(1) + "mph", r[2].toFixed(0) + "deg spray", r[3].toFixed(0), "type", r[4], "x" + r[6], "y" + r[7], "dt" + r[8], "dx" + r[9], "dy" + r[10], r[12]);
}
// flight alone
const p0 = throwPitch({ type: PITCH_TYPES[0], speed: 94.2, x: 0, y: 0 }, rel, LEVELS.mlb);
for (const dy of [-2, -3, -4, -5]) { const c = swingOf(p0, [0, 0, dy], SC, LEVELS.mlb).contact; const l = TL.Flight.predict(c.state.contact_at, c.state.velocity, undefined, c.state.spin).landing; console.log(dy, c.exit_mph.toFixed(1), c.launch_deg.toFixed(1), (Math.hypot(l.x, l.z) / .3048).toFixed(0) + "ft", "spin", (c.state.spin.length() * 60 / 2 / Math.PI).toFixed(0)); }
