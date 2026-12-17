// The size of the ring round the press, a setting (bb-1683): 1 is the size of the picture the owner picked. Pure: the page
// hands in the storage and what its address asked for. The sheet calls `save` or `reset`, and the drawing reads `size`.
globalThis.RingSize = (() => {
	"use strict";

	const KEY = "count-ring-size";
	const LIMITS = { min: .75, max: 1.5 };
	const START = 1;
	const allowed = (size) => size >= LIMITS.min && size <= LIMITS.max;
	const range = `a number from ${LIMITS.min} to ${LIMITS.max}`;

	// The size kept in `storage`; START when none is, and, with a warning, when it is not one the ring can have.
	function kept(storage) {
		const text = storage.getItem(KEY);
		if (text === null) {
			return START;
		}
		if (allowed(Number(text))) {
			return Number(text);
		}
		console.warn(`The ring's kept size, ${text}, is not ${range}; using ${START}`);
		return START;
	}

	// `asked` is the address's own size (?ring=), or null: it is used until the page closes
	// and never kept. A size that cannot be kept still counts until then, and says so.
	function open(storage, asked = null) {
		let size = kept(storage);
		if (asked !== null && allowed(Number(asked))) {
			size = Number(asked);
		} else if (asked !== null) {
			console.warn(`?ring=${asked} is not ${range}; using ${size}`);
		}
		function save(next) {
			if (!allowed(next)) {
				throw new RangeError(`The ring's size ${next} is not ${range}`);
			}
			size = next;
			try {
				storage.setItem(KEY, String(next));
			} catch (error) {
				console.warn(`The ring's size is not saved on this device (${error.message})`);
			}
		}
		return { get size() { return size; }, save, reset() { save(START); } };
	}

	return { LIMITS, START, open };
})();
