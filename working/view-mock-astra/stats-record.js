// The Count's stats (SHEET-11, plan-11 section 2): the ONE record of a resolved pitch, built from the page's own
// objects; the first field a stored record lacks; and the hand-over of a pitch to a store. Classic script: it adds
// CountStats.record and reads TL only inside its functions.
globalThis.CountStats ??= {};

CountStats.record = (() => {
	"use strict";

	// Decimal places each stored number keeps (plan-11 section 2): mph, ms, exit, launch, spray and landing to 0.1;
	// the aim (aimIn, aimX, aimY) to 0.01 in; zx, zy, off and taper to 0.001.
	const ROUND = { mph: 1, ms: 1, exit: 1, launch: 1, spray: 1, landing: 1, aim: 2, zx: 3, zy: 3, off: 3, taper: 3 };

	// The stored record's shape, field by field (a trailing "?" also allows null).
	const FIELDS = {
		t: "number", level: "string", kind: "string", mph: "number", balls: "number", strikes: "number",
		zx: "number", zy: "number", inZone: "boolean", swing: "object?", text: "string",
	};
	const SWING_FIELDS = {
		ms: "number", aimIn: "number", aimX: "number", aimY: "number", kind: "string", contact: "boolean",
		timingMiss: "boolean", off: "pair", taper: "number", sweet: "boolean", onBarrel: "boolean", exit: "number",
		launch: "number", spray: "number", ruling: "string?", landing: "pair?",
	};

	// Whether `value` is of `type`: "number" (finite), "string", "boolean", "object" (not null), "pair" (two finite
	// numbers); a trailing "?" also allows null.
	function fits(value, type) {
		if (type.endsWith("?") && value === null) {
			return true;
		}
		switch (type.replace(/\?$/, "")) {
			case "number": return Number.isFinite(value);
			case "string": return typeof value === "string";
			case "boolean": return typeof value === "boolean";
			case "object": return typeof value === "object" && value !== null;
			case "pair": return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
		}
		throw new Error(`CountStats.record: unknown field type ${type}`);
	}

	// The page value at dotted `path` of `input`; throws "record.of: <path> missing" when it is absent or not `type`.
	function pick(input, path, type) {
		let value = input;
		for (const key of path.split(".")) {
			value = value?.[key];
		}
		if (!fits(value, type)) {
			throw new Error(`record.of: ${path} missing`);
		}
		return value;
	}

	const round = (value, places) => Math.round(value * 10 ** places) / 10 ** places;

	// The record of a resolved pitch. `input`: {at, level, pitch, swing, play, balls, strikes, text}, the page's own
	// values at finishPitch (`balls`, `strikes` the count the pitch was thrown in; `swing` null for a take). Throws
	// "record.of: <field path> missing" when a value it reads is absent or not a finite number.
	function of(input) {
		pick(input, "swing", "object?");
		const p = (path, type = "number") => pick(input, path, type);
		return {
			t: p("at"),
			level: p("level", "string"),
			kind: p("pitch.type.kind", "string"),
			mph: round(p("pitch.speed"), ROUND.mph),
			balls: p("balls"),
			strikes: p("strikes"),
			zx: round(p("pitch.x"), ROUND.zx),
			zy: round(p("pitch.y"), ROUND.zy),
			inZone: p("pitch.inZone", "boolean"),
			swing: input.swing === null ? null : swingOf(input, p),
			text: p("text", "string"),
		};
	}

	// The `swing` part of the record: catcher's view aim (+x outside for a right-hander, +y the tap above the ball),
	// the contact read, and the first landing of a ball in play (TL frame, feet; plan-11 call Q1 = A).
	function swingOf(input, p) {
		const kind = p("swing.contact.kind", "string");
		const inches = (axis) => TL.Units.inches(p(`swing.point.${axis}`) - p(`pitch.crossing.${axis}`));
		return {
			ms: round(p("swing.timingMs"), ROUND.ms),
			aimIn: round(p("swing.aimIn"), ROUND.aim),
			aimX: round(inches("x"), ROUND.aim),
			aimY: round(inches("y"), ROUND.aim),
			kind,
			contact: p("swing.contact.contact", "boolean"),
			timingMiss: p("swing.contact.timing_miss", "boolean"),
			off: [round(p("swing.contact.oval.off.x"), ROUND.off), round(p("swing.contact.oval.off.y"), ROUND.off)],
			taper: round(p("swing.contact.oval.taper"), ROUND.taper),
			sweet: p("swing.contact.oval.sweet", "boolean"),
			onBarrel: p("swing.contact.oval.onBarrel", "boolean"),
			exit: round(p("swing.contact.exit_mph"), ROUND.exit),
			launch: round(p("swing.contact.launch_deg"), ROUND.launch),
			spray: round(p("swing.contact.spray_deg"), ROUND.spray),
			ruling: input.play?.ruling ?? null,
			landing: kind === "in_play" ? landingOf(p) : null,
		};
	}

	// A ball in play's first landing, [x, z] in feet: TL's flight from the contact point, fence and fielders ignored.
	function landingOf(p) {
		const at = TL.Flight.predict(p("swing.contact.state.contact_at", "object"),
			p("swing.contact.state.velocity", "object"), undefined, p("swing.contact.state.spin", "object")).landing;
		return [round(TL.Units.ft(at.x), ROUND.landing), round(TL.Units.ft(at.z), ROUND.landing)];
	}

	// null when `r` has every field of a stored record, else the first one it lacks ("kind", "swing.landing", ...).
	function problemOf(r) {
		if (!fits(r, "object")) {
			return "record";
		}
		for (const [name, type] of Object.entries(FIELDS)) {
			if (!fits(r[name], type)) {
				return name;
			}
		}
		for (const [name, type] of Object.entries(r.swing === null ? {} : SWING_FIELDS)) {
			if (!fits(r.swing[name], type)) {
				return `swing.${name}`;
			}
		}
		return null;
	}

	// Hands a resolved pitch to `store` (the page's one entry, finishPitch's hook line). Fallback, on purpose: when
	// record.of throws, the pitch is not recorded, the reason goes to console.error (an ERROR, so every Chrome check's
	// error count catches it) and to store.report (the panel shows it). It does not rethrow: the hook runs inside
	// animatePitch's frame, where a throw would skip render() and the next frame request and freeze the scene.
	function hand(input, store) {
		let r;
		try {
			r = of(input);
		} catch (e) {
			console.error("Count stats: pitch not recorded: " + e.message);
			store.report("A pitch could not be recorded: " + e.message);
			return;
		}
		store.add(r);
	}

	return { of, problemOf, hand, ROUND };
})();
