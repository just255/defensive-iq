// Which hand a man of a play uses, and so whether he is drawn left-handed, which is mirrored: the pitcher and a fielder by the hand he throws with, a
// batter and a runner by the side he bats from. Pure. Uses game-days, and is the one reader of its `bats` and `throws`. `side`: the team, by its
// half. A man the team does not have throws.
//
// PlayHands.bats(side, slot): whether the man of `slot` in the order of `side` bats left.
// PlayHands.left(man): whether `man`, of Tell's list, is drawn left-handed.
// PlayHands.sign(left): -1 for a left-handed man, else 1: what a sideways length of a right-handed man is multiplied by to be his.
globalThis.PlayHands = (() => {
	"use strict";

	const { TEAMS } = GameDays;

	const bats = (side, slot) => TEAMS[side].men[slot].bats === "L";

	function left({ team, who, runs, slot }) {
		if (runs) return bats(team, slot);
		const side = TEAMS[team];
		return (who === "P" ? side : side.men.find(({ pos }) => pos === who)).throws === "L";
	}

	const sign = (isLeft) => isLeft ? -1 : 1;

	return { bats, left, sign };
})();
