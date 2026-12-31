// Who is named on the picture of a play: a last name for a position in the field and for a slot in the order, and where the man of a slot
// plays. Pure. Uses lineup, staff, game-rules, game-days. `side`: the team, by its half. `day`: the day's number. `own`: his saved name, or
// nothing: it stands for his own man, who is called "You" without it.
globalThis.PlayNames = (() => {
	"use strict";

	const { lastName } = Lineup, { HOME } = GameRules, { TEAMS, DAYS, HIM } = GameDays;

	// The man of slot `slot` in the order of `side`, as the team's list has him.
	function inOrder(side, slot) {
		const man = TEAMS[side]?.men[slot];
		if (!man) throw new Error(`no batter in slot ${slot} of side ${side}`);
		return man;
	}

	// His last name.
	function batter(side, slot, own) {
		const man = inOrder(side, slot);
		return lastName(side === HOME && slot === HIM && own ? { name: own } : man);
	}

	// Where he plays.
	const position = (side, slot) => inOrder(side, slot).pos;

	// Who pitches for `side`: the Herons' own man, or for the other team the one of the day.
	function pitcher(side, day) {
		if (side === HOME) return lastName({ name: TEAMS[side].pitcher });
		const id = DAYS.find((it) => it.day === day)?.pitcher, man = TEAMS[side] && Staff.PITCHERS.find((it) => it.id === id);
		if (!man) throw new Error(`nobody pitches for side ${side} on day ${day}`);
		return lastName(man);
	}

	// Who plays `position` for `side`.
	function fielder(side, position, day, own) {
		if (position === "P") return pitcher(side, day);
		const slot = TEAMS[side]?.men.findIndex((man) => man.pos === position) ?? -1;
		if (slot < 0) throw new Error(`nobody of side ${side} plays "${position}"`);
		return batter(side, slot, own);
	}

	// A batting lineup facing a pitcher, with no names for the rest of the defense.
	function lineup(men, arm) {
		return { hitter: (slot) => [men[slot].pos, lastName(men[slot])], defense: (pos) => pos === "P" ? lastName(arm) : "" };
	}

	return { fielder, batter, position, lineup };
})();
