// The Count's stats (SHEET-11, plan-11 section 2 "Storage"): saves and loads records on the device as versioned JSON
// (`{"version": 1, "records": [...]}`, oldest first). Classic script: it adds CountStats.store and reads another
// stats file's members only inside its functions.
globalThis.CountStats ??= {};

CountStats.store = (() => {
	"use strict";

	// The stored format's identity: the localStorage key, and the version this page reads and writes.
	const KEY = "count-stats";
	const VERSION = 1;
	const UNREADABLE = "Saved stats could not be read and were left as they are; Reset clears them";

	// Sets `target.problem` (a sentence the panel shows) and warns once (a warning, not an error: shoot.mjs counts
	// only console errors).
	function trace(target, problem) {
		target.problem = problem;
		console.warn("Count stats: " + problem);
	}

	// The records of a stored value `raw`, as `{records}`, or `{problem}` when they cannot be read: unparsable JSON,
	// a value that is not an object, a version other than VERSION, no `records` array, or a record for which
	// `problemOf` names a missing field.
	function parse(raw, problemOf) {
		let value;
		try {
			value = JSON.parse(raw);
		} catch {
			return { problem: UNREADABLE };
		}
		if (typeof value !== "object" || value === null || Array.isArray(value)) {
			return { problem: UNREADABLE };
		}
		if (value.version !== VERSION) {
			return { problem: `Saved stats are version ${value.version}; this page reads version ${VERSION}` };
		}
		if (!Array.isArray(value.records) || value.records.some((r) => problemOf(r) !== null)) {
			return { problem: UNREADABLE };
		}
		return { records: value.records };
	}

	// A store over `storage` (anything Storage-shaped: getItem, setItem), its stored records checked by `problemOf(r)`
	// (null, or the first field `r` lacks): {all(), add(r), clear(), report(problem), problem}. One rule: it writes
	// only over a value it read as its own (version VERSION, or no value), or on clear (Reset). Fallbacks, each
	// traced (`problem` + one warning): a stored value parse() cannot read leaves the records empty in memory and the
	// stored value untouched; a write that throws (quota) keeps the record in memory. `clear` writes an empty
	// VERSION value and clears `problem`; `report(problem)` sets `problem` (record.hand's fallback).
	function make(storage, problemOf) {
		let records = [];
		let own = true;
		const store = { problem: null, all, add, clear, report };
		const raw = storage.getItem(KEY);
		if (raw !== null) {
			const read = parse(raw, problemOf);
			if (read.problem) {
				own = false;
				trace(store, read.problem);
			} else {
				records = read.records;
			}
		}
		function write() {
			try {
				storage.setItem(KEY, JSON.stringify({ version: VERSION, records }));
			} catch (e) {
				trace(store, "Stats are not saved on this device: " + e.message);
			}
		}
		function all() {
			return records.slice();
		}
		function add(r) {
			records.push(r);
			if (own) {
				write();
			}
		}
		function clear() {
			records = [];
			own = true;
			store.problem = null;
			write();
		}
		function report(problem) {
			store.problem = problem;
		}
		return store;
	}

	// A Storage stand-in held in memory: the records last until the page closes.
	function memoryStorage() {
		const items = new Map();
		return {
			getItem: (key) => (items.has(key) ? items.get(key) : null),
			setItem: (key, value) => {
				items.set(key, String(value));
			},
		};
	}

	// The store over the device's localStorage. Fallback, on purpose: when reading localStorage throws (blocked,
	// private mode), the store keeps its records in an in-memory storage and `problem` names the cause (traced).
	function openMain() {
		let storage;
		let blocked = null;
		try {
			storage = globalThis.localStorage;
			storage.getItem(KEY);
		} catch (e) {
			storage = memoryStorage();
			blocked = e;
		}
		const main = make(storage, CountStats.record.problemOf);
		if (blocked !== null) {
			trace(main, "Stats are not saved on this device (storage blocked): " + blocked.message);
		}
		return main;
	}

	const store = { make };
	// `main` is made lazily, on first use: it reads CountStats.record.problemOf, and no stats file reads another's
	// members at load. The first read replaces the getter with the store it made, so every read gets that one store.
	Object.defineProperty(store, "main", {
		configurable: true,
		enumerable: true,
		get() {
			const main = openMain();
			Object.defineProperty(store, "main", { value: main, enumerable: true });
			return main;
		},
	});
	return store;
})();
