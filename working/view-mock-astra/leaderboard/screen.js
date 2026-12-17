// The leaderboard on the screen: the full board in a dialog, and a finished round's place among the others for the card that
// ends it. It knows no mode: the caller hands in the sources and the words. Loaded after the leaderboard's rules (board.js).
globalThis.LeaderboardScreen = (() => {
	"use strict";

	const NOT_KNOWN = "–", PODIUM = 3;
	// The kinds of row with a look of their own: each is its class in board.css.
	const MARKED = ["you", "friend"];
	// Names come from outside: no text of a row goes into the page as HTML.
	const safe = (text) => String(text).replace(/[&<>"']/g, (mark) => `&#${mark.charCodeAt(0)};`);
	const number = (n) => Number.isFinite(n) ? n.toLocaleString("en-US") : NOT_KNOWN;
	const under = ({ kind, by }) => kind === "computer" ? "Computer" : by ?? (kind === "you" ? "Earlier round" : "");
	// One man's line: his place, his name, his feet, and what the full board adds under the name and after the feet.
	const line = (row, small = "", more = "") => `<li class="${MARKED.includes(row.kind) ? row.kind : ""} ${row.place <= PODIUM ? "top" : ""}">
		<b>${row.place}</b><span class="who">${safe(row.name)}${small}</span><strong>${number(row.feet)}</strong>${more}</li>`;

	// `dialog` is an empty dialog of the page. `title`, `note` and `done` (its button) are plain text, `sources` are the
	// leaderboard's. `leave` is the caller's way out, which ends in close(): the button, a tap outside and Escape all take it.
	function make({ dialog, title, note, done, sources, leave }) {
		dialog.addEventListener("cancel", (event) => { event.preventDefault(); leave(); });
		dialog.addEventListener("click", ({ target }) => { if (target === dialog || target.closest("button")) leave(); });
		return {
			get open() { return dialog.open; },
			show() {
				const ranked = Leaderboard.rank(Leaderboard.collect(sources));
				dialog.innerHTML = `<div class="board-box"><h2>${safe(title)}</h2><p>${safe(note)}</p>
					<div class="heads micro"><span></span><span class="who">Hitter</span><span>Feet</span><span>HR</span><span>Long</span></div>
					<ol class="standings">${ranked.map((row) => line(row, `<small>${safe(under(row))}</small>`, `<i>${number(row.homers)}</i><i>${number(row.longest)}</i>`)).join("")}</ol>
					<button class="gold" autofocus>${safe(done)}</button></div>`;
				dialog.showModal();
				dialog.querySelector(".you")?.scrollIntoView({ block: "center" });
			},
			close() { dialog.close(); },
			// The HTML for the card that ends a round: the place of `mine` (a row for that round), its neighbors, and a button marked
			// `data-board` for the full board. His own saved rounds stay out of it: he is on it once, as this round.
			place(mine) {
				const ranked = Leaderboard.rank([...Leaderboard.collect(sources).filter(({ kind }) => kind !== mine.kind), mine]);
				const at = ranked.find(({ id }) => id === mine.id).place;
				return `<div class="place"><strong>${Leaderboard.ordinal(at)}</strong><span>of ${ranked.length}</span></div>
					<ol class="standings">${Leaderboard.around(ranked, mine.id).map((row) => line(row)).join("")}</ol><button class="gold" data-board>Leaderboard</button>`;
			}
		};
	}

	return { make };
})();
