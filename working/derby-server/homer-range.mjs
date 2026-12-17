// The shortest and the longest home run the derby can give, by the game's own physics: what `homer` in settings.mjs must hold.
// The derby swings for the fences (TL.Swing.POWER in page/main/taps.js). For server-check.mjs; the Worker does not load it.
import { DEFAULT_PAGE, loadPage, pageDecl, pageNumber } from "../view-mock-astra/tl-blocks.mjs";

const IN = 0.0254;
// How far a toss's speed strays, mph: the game adds a normal error of 1, and hardly one toss in 10,000 passes 4.
const STRAY_MPH = 4;

export function homerRange() {
	const { TL, Derby, Lineup } = loadPage(["tl-physics", "tl-play", "tl-pitching", "derby", "lineup"]);
	const PLATE_W = 2 * TL.Field.PLATE_HALF, ZONE = pageDecl(DEFAULT_PAGE, "ZONE", { PLATE_W }), toss = pageNumber(DEFAULT_PAGE, "TOSS_MPH");
	const { COUNT_PARK } = TL.PlayCount, type = TL.Swing.POWER, middle = new TL.Vec2(0, (ZONE.bottom + ZONE.top) / 2);
	const strongest = { ...Lineup.PLAYERS.reduce((best, man) => man.power > best.power ? man : best), bats: "R" };
	const found = { min: Infinity, max: 0, homers: 0 };
	for (const mph of [toss - STRAY_MPH, toss, toss + STRAY_MPH]) {
		const pitch = TL.PitchPath.make("R", TL.PitchPath.kind_row("four-seam"), mph, 1, middle, new TL.Vec3(-0.5, 1.8, TL.Field.RELEASE_Z));
		const arrives = TL.Contact.at_plate(pitch).t - TL.Swing.swing_time(type);
		// Taps from 40 ms early to 40 late, under the ball by 0 to 2.5 in, the ball lit and not. The timing slides the ball along the barrel.
		for (let ms = -40; ms <= 40; ms += 2) for (let under = 0; under <= 2.5; under += 0.1) for (const faster of [1, Derby.FIRE_EXIT]) {
			const { kind, state } = TL.Contact.resolve(pitch, { type, click_t: arrives + ms / 1000, aim: middle.sub(new TL.Vec2(0, under * IN)), zone: ZONE, tap_scale: 1, slide_scale: 1 }, strongest);
			if (kind !== "in_play") continue;
			const velocity = state.velocity.mul(faster);
			if (!TL.Launch.clears_fence({ ...state, velocity }, {}, COUNT_PARK)) continue;
			const feet = Math.round(TL.Flight.predict(state.contact_at, velocity, 12, state.spin).distance * Derby.FEET_PER_M);
			found.min = Math.min(found.min, feet);
			found.max = Math.max(found.max, feet);
			found.homers++;
		}
	}
	// A ball that clears the wall passes over the inner edge of its cap, which is nearest at a foul line.
	const line = TL.Field.FOUL_LINE_DEG;
	found.wall = Math.floor((Math.min(COUNT_PARK.radius_at(-line), COUNT_PARK.radius_at(line)) - COUNT_PARK.CAP_DEPTH) * Derby.FEET_PER_M);
	return found;
}
