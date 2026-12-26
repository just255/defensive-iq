// A value saved on the phone that other tabs of this page change too (bb-q1697, bb-q1700). Pure: the caller hands in how its text is loaded and
// stored. The text is read again before every write, and this page's changes are made on what it says now, so no tab erases another's.
globalThis.SharedSave = (() => {
	"use strict";

	// `load()` gives the saved text, or null, and `store(text)` saves one. `parse(text)` gives its value, null when it holds none, and throws on a text
	// this page cannot read; `format(value)` is the text of a value. `start` is the value before anything is saved. `leaves(error)`: is a text that
	// `parse` refused with `error` left alone? If not, the next change writes over it. `unreadable(error)` and `unsaved(error)` tell of a failure.
	// Gives { value, change }. A change that could not be written waits for the next write that works, until the page closes.
	function open({ load, store, parse, format, start, leaves, unreadable, unsaved }) {
		// `value`: as last read, with this page's changes made. `waiting`: the changes the storage has not taken yet, each a function of the value.
		let value = start, waiting = [];
		// The text that could not be read at the last reading (undefined when the storage itself threw), or null; and whether no write may replace it.
		let refused = null, left = false;
		// With no value there, or one that cannot be read, this page's own stays in force.
		function read() {
			let text;
			try {
				text = load();
				const saved = text === null ? null : parse(text);
				if (saved !== null) value = waiting.reduce((now, change) => change(now), saved);
				refused = null;
				left = false;
			} catch (error) {
				// The same text is told of once, and stays given up.
				if (refused !== null && text === refused) return;
				refused = text;
				// Nobody knows what a storage that threw holds, so nothing is written over it.
				left = text === undefined || leaves(error);
				unreadable(error);
			}
		}
		function write() {
			if (left) return;
			try {
				store(format(value));
				waiting = [];
			} catch (error) {
				unsaved(error);
			}
		}
		read();
		return {
			get value() { return value; },
			// Makes `step`, a function from the value to the new one, and saves. `over`: write over a text that is left alone, too. Gives the value
			// the step was made on.
			change(step, { over = false } = {}) {
				read();
				if (over) left = false;
				const before = value;
				value = step(before);
				waiting.push(step);
				write();
				return before;
			}
		};
	}

	return { open };
})();
