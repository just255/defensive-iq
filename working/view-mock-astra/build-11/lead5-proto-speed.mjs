// Lead 5 prototype (ruling 2b): the page's own makePitch, read with pageDecl, gives S1 its pitch speeds. Prints,
// for 13U at each S1 count, the first pitch number whose kind is the wanted one, its speed and the rated speed.
import { loadPage, pageDecl } from "../tl-blocks.mjs";

const PAGE = new URL("../index.html", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const { TL } = loadPage(["tl-physics", "tl-play", "tl-pitching"], PAGE);
const IN = pageDecl(PAGE, "IN");
const ZONE_WIDTH_IN = pageDecl(PAGE, "ZONE_WIDTH_IN");
const LEVELS = pageDecl(PAGE, "LEVELS", { IN });
const PITCH_TYPES = pageDecl(PAGE, "PITCH_TYPES");
const BATTER = pageDecl(PAGE, "BATTER");
const PLATE_W = pageDecl(PAGE, "PLATE_W", { ZONE_WIDTH_IN, IN });
const zoneOf = pageDecl(PAGE, "zoneOf", { PLATE_W });
const cellOf = pageDecl(PAGE, "cellOf");
const plateTarget = pageDecl(PAGE, "plateTarget", { TL, cellOf, zoneOf });
const inCallZone = pageDecl(PAGE, "inCallZone", { TL, plateTarget, zoneOf });
const PITCHER_CARD = pageDecl(PAGE, "PITCHER_CARD", { TL, PITCH_TYPES, PITCHER_CONTROL: pageDecl(PAGE, "PITCHER_CONTROL") });
const PITCH_BASES = pageDecl(PAGE, "PITCH_BASES", { TL });
const makePitch = pageDecl(PAGE, "makePitch", {
	TL, seed: "stats-s1", seededRandom: pageDecl(PAGE, "seededRandom"), zoneOf,
	pitchesOf: pageDecl(PAGE, "pitchesOf", { PITCH_TYPES }), PITCHER_CARD,
	PITCHER_TIREDNESS: pageDecl(PAGE, "PITCHER_TIREDNESS"), METER_DIALS: pageDecl(PAGE, "METER_DIALS", { TL }),
	PITCH_BASES, BATTER, PITCH_TYPES, pitchXY: pageDecl(PAGE, "pitchXY"), inCallZone,
	pitchLeverage: pageDecl(PAGE, "pitchLeverage", { TL, PITCH_BASES }),
});
const L = LEVELS["13u"];
for (const [kind, balls, strikes] of [[1, 3, 1], [0, 0, 2], [0, 1, 1], [0, 2, 0], [0, 0, 1], [0, 2, 2]]) {
	const want = PITCH_TYPES[kind].kind;
	for (let n = 1; n <= 40; n++) {
		const p = makePitch(L, balls, strikes, n);
		if (p.type.kind === want) {
			console.log(`${want} ${balls}-${strikes} n=${n} speed ${p.speed.toFixed(3)} effort ${p.effort.toFixed(3)}`
				+ ` rated ${(L.mph * PITCH_TYPES[kind].speedRatio).toFixed(3)}`);
			break;
		}
	}
}
