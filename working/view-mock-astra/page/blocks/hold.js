// Holding to load a swing (bb-1680): what a press's length makes of it, and the swings both Swing Away and Work the Count
// choose from. Pure: nothing here reads the game or the page. Uses tl-physics.
globalThis.Hold = (() => {
	"use strict";

	// PLACEHOLDERS until the owner has played it: the shortest press that is a normal swing, and a power swing, real ms.
	const NORMAL_MS = 150, POWER_MS = 500;
	// The swings: Tin League's types (TL.Swing.TYPES), and, PLACEHOLDERS, the share of an aim miss that counts in each.
	const SWINGS = {
		contact: { label: "Contact", type: TL.Swing.CONTACT, share: 0.75 },
		normal: { label: "Normal", type: TL.Swing.NORMAL, share: 1 },
		power: { label: "Power", type: TL.Swing.POWER, share: 1.35 },
	};

	// The swing, a key of SWINGS, that a press of `ms` makes.
	const level = (ms) => (ms < NORMAL_MS ? "contact" : ms < POWER_MS ? "normal" : "power");
	// How much of the ring a press of `ms` fills, 0 to 1: all of it when it is a power swing.
	const fill = (ms) => Math.min(Math.max(ms / POWER_MS, 0), 1);

	return { SWINGS, level, fill };
})();
