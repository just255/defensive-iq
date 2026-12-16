// The longest carry one batter can reach at each bearing, against the wall there. Run from build-19:
// node hr-why.mjs ../build-25/live28.html
import { argPage, loadTL, pageDecl } from '../tl-blocks.mjs';
const page = argPage(), TL = loadTL(['tl-physics', 'tl-play', 'tl-pitching'], page), { Field, PlayCount } = TL;
const decl = (name, scope) => pageDecl(page, name, scope);
const IN = decl('IN'), ZONE_WIDTH_IN = decl('ZONE_WIDTH_IN'), PLATE_W = decl('PLATE_W', { ZONE_WIDTH_IN, IN });
const PLATE_DEPTH = decl('PLATE_DEPTH', { ZONE_WIDTH_IN, IN }), ZONE = decl('ZONE', { PLATE_W });
const [fastball] = decl('PITCH_TYPES'), speed = decl('FASTBALL_MPH'), scales = decl('START_SCALES');
const CONTACT_POSE_MS = decl('CONTACT_POSE_MS'), BATTER = decl('BATTER');
const v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return this.distance_to(o); } });
const fromTL = decl('fromTL', { v, PLATE_DEPTH });
const throwPitch = decl('throwPitch', { TL, plateTarget: decl('plateTarget', { TL, cellOf: decl('cellOf'), ZONE }),
	toTL: decl('toTL', { TL, PLATE_DEPTH }), fromTL, CATCH_DEPTH: decl('CATCH_DEPTH', { IN }), PLATE_DEPTH });
const release = fromTL(Field.release_point(Field.RIGHT)), FT = 1 / .3048;
for (const power of [50, 65, 80, 99]) {
	const swingAt = decl('swingAt', { TL, ZONE, IN, CONTACT_POSE_MS, BATTER: { ...BATTER, power }, TIMING_STRICTNESS: decl('TIMING_STRICTNESS') });
	const best = {}; let flat = 0, clears = 0, air = 0;
	for (const x of [-.7, -.35, 0, .35, .7]) for (const y of [-.6, -.3, 0, .3, .6]) {
		const pitch = throwPitch({ type: fastball, speed, x, y }, release), c = pitch.crossing;
		for (let dt = -30; dt <= 30; dt += 3) for (let dy = -6; dy <= 2; dy += .5) {
			const { contact } = swingAt(pitch, v(c.x, c.y + dy * IN, c.z), pitch.flightMs + dt - CONTACT_POSE_MS, scales);
			if (contact.kind !== 'in_play' || Math.abs(contact.spray_deg) > 44) continue;
			flat = Math.max(flat, contact.exit_mph);
			const carry = TL.Flight.predict(contact.state.contact_at, contact.state.velocity, 12, contact.state.spin).distance * FT;
			if (contact.launch_deg >= 20 && contact.launch_deg <= 40) { air++; if (carry > PlayCount.COUNT_PARK.radius_at(contact.spray_deg) * FT + 5) clears++; }
			const bin = Math.round(contact.spray_deg / 15) * 15;
			if (!best[bin] || carry > best[bin].carry) best[bin] = { carry, mph: contact.exit_mph, deg: contact.launch_deg, wall: PlayCount.COUNT_PARK.radius_at(contact.spray_deg) * FT };
		}
	}
	console.log(`power ${power}: hardest ball ${flat.toFixed(1)} mph; well-struck flies (20-40 deg) past the wall ${(100 * clears / air).toFixed(0)}%`);
	for (const b of Object.keys(best).map(Number).sort((a, z) => a - z)) { const r = best[b]; console.log(`  ${b} deg: longest ${r.carry.toFixed(0)} ft (${r.mph.toFixed(1)} mph at ${r.deg.toFixed(0)} deg), wall ${r.wall.toFixed(0)} ft`); }
}
