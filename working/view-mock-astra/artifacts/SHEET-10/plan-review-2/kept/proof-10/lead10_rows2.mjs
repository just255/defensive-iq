// Lead probe (SHEET-10 plan v2, review 1 finding 1): run the v2 fixture rows through the patched page's
// Contact.resolve, and print the expected value typed from Tin's formulas beside the page's.
// Run: node .proof-10/lead10_rows2.mjs [page]   (default .proof-10/mirror1/index.html, the patched page)
import { pathToFileURL } from "node:url";
import { loadTL } from "../tl-blocks.mjs";
const page = pathToFileURL(process.argv[2] || new URL("./mirror1/index.html", import.meta.url).pathname.slice(1));
const TL = loadTL(["tl-physics"], page);
const { Contact, PitchPath, Field, Vec2, Bat, Units: U } = TL;

// Sheet values (Tin hit_oval.gd / hitter.gd / contact.gd), typed, never read from TL.
const SHEET_RX = 0.070 + (0.115 - 0.070) * 0.5 + 0.076;
const SHEET_RY = 0.58 * SHEET_RX;
const SHEET_TAPER_X = 1.75;
const SHEET_SLIDE = (dt) => Math.min(3, Math.max(-3, dt / 0.030)) * 0.1685;
const SHEET_EV_FLOOR = 55.0;
const SHEET_BARREL_M = 0.10;
const sheetTaper = (ox, oy) => {
	const d = Math.hypot(ox, oy);
	const td = Math.hypot(ox / SHEET_TAPER_X, oy);
	const neck = 1 / SHEET_TAPER_X;
	return d > 1 ? Math.min(1, Math.max(0, (td - neck) / (1 - neck))) : 0;
};
const b = { bats: "R", power: 50 };
const middleY = (Field.ZONE_BOTTOM + Field.ZONE_TOP) / 2;
const zone = { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP };
const pitchTo = (x, y = middleY) => PitchPath.make("R", PitchPath.kind_row("four-seam"), 94.0, 1.0, new Vec2(x, y));
const plate = (p) => { const t = p.time_at_z(Field.FRONT_Z); return { t, p: p.position_at(t) }; };
function swingAt(p, dt, off) {
	const at = plate(p);
	const aim = new Vec2(at.p.x - off.x * SHEET_RX - SHEET_SLIDE(dt), at.p.y - off.y * SHEET_RY);
	return { type: "normal", click_t: at.t + dt - 0.200, aim, zone };
}
function modelExitMph(p, along) {
	const bat = new Bat();
	const z = bat.sweet_spot() * bat.length;
	const batMph = 70.0 - 4.0 + 8.0 * 50 / 99.0;
	return U.mph(bat.exit_speed(z + along, U.ms(batMph) / z, p.plate_speed()));
}
function row(name, p, dt, off) {
	const s = swingAt(p, dt, off);
	const r = Contact.resolve(p, s, b);
	const inside = Math.abs(s.aim.x) <= Field.PLATE_HALF - 1e-3 && s.aim.y >= zone.bottom && s.aim.y <= zone.top;
	console.log(`${name}\taim (${s.aim.x.toFixed(4)}, ${s.aim.y.toFixed(4)}) inside ${inside}\tcontact ${r.contact} ` +
		`kind ${r.kind} offx ${r.oval.off.x.toFixed(6)} offy ${r.oval.off.y.toFixed(6)} taper ${r.oval.taper.toFixed(6)} ` +
		`onBarrel ${r.oval.onBarrel} exit ${r.exit_mph.toFixed(4)} u.x ${r.u.x} slide ${r.oval.slide_m.toFixed(7)} ` +
		`tm ${r.timing_miss}`);
	return r;
}
const R = pitchTo(0.20), L = pitchTo(-0.20), M = pitchTo(0);
console.log(`crossing x: R ${plate(R).p.x.toFixed(4)} L ${plate(L).p.x.toFixed(4)} M ${plate(M).p.x.toFixed(4)}`);
for (const ox of [1.74, 1.76]) row(`O2 (+${ox},0) want ${ox < 1.75 ? "contact taper " + sheetTaper(ox, 0).toFixed(6) : "miss"}`, R, 0, new Vec2(ox, 0));
for (const ox of [-1.74, -1.76]) row(`O2 (${ox},0) want ${ox > -1.75 ? "contact taper " + sheetTaper(ox, 0).toFixed(6) : "miss"}`, L, 0, new Vec2(ox, 0));
row(`O3 (0.99,0) want onBarrel taper 0`, R, 0, new Vec2(0.99, 0));
row(`O3 (1.01,0) want taper ${sheetTaper(1.01, 0).toFixed(6)}`, R, 0, new Vec2(1.01, 0));
row(`O3 (1.5,0) want taper ${sheetTaper(1.5, 0).toFixed(6)}`, R, 0, new Vec2(1.5, 0));
{
	const pre = modelExitMph(R, SHEET_BARREL_M * 1.0);
	const want = pre > SHEET_EV_FLOOR ? pre + (SHEET_EV_FLOOR - pre) * sheetTaper(1.5, 0) : pre;
	row(`O7a (1.5,0) pre ${pre.toFixed(4)} want exit ${want.toFixed(4)} u.x 1`, R, 0, new Vec2(1.5, 0));
}
for (const [ox, oy] of [[0.9, 0.85], [0.9, -0.85], [0.95, 0.8]]) {
	const pre = modelExitMph(R, SHEET_BARREL_M * ox) * Math.cos(Math.asin(oy));
	const t = sheetTaper(ox, oy);
	row(`O7b (${ox},${oy}) td ${Math.hypot(ox / 1.75, oy).toFixed(4)} taper ${t.toFixed(6)} pre ${pre.toFixed(4)} ` +
		`want exit ${pre.toFixed(4)} (literal lerp would give ${(pre + (55 - pre) * t).toFixed(4)})`, R, 0, new Vec2(ox, oy));
}
for (const dt of [-0.120, 0.120]) {
	const s = swingAt(M, 0, new Vec2(0, 0));
	s.click_t += dt;
	const r = Contact.resolve(M, s, b);
	console.log(`O13 aim on ball dt ${dt * 1000} ms: slide_m ${r.oval.slide_m.toFixed(7)} want ${SHEET_SLIDE(dt).toFixed(7)} ` +
		`(no cap: ${(dt / 0.030 * 0.1685).toFixed(7)}) contact ${r.contact}`);
}
