// The session's tally is Swing Away's: Work the Count shows none and keeps its own score.
function count(stat, n = 1) {
  if (mode === "live") game.tally[stat] += n;
}

// Outs made on this pitch; the third clears the bases.
function addOuts(n) {
  count("outs", n);
  game.outs += n;
  if (inningOver()) game.bases = TL.Regulation.EMPTY_BASES;
}
function inningOver() {
  return game.outs >= TL.Regulation.OUTS_PER_HALF;
}
function runsText(runs) {
  return runs > 0 ? `, ${runs === 1 ? "1 run scores" : `${runs} runs score`}` : "";
}

function strikeResult(label, strikeoutLabel, detail = "") {
  game.strikes += 1;
  if (game.strikes === STRIKES_FOR_STRIKEOUT) {
    addOuts(1);
    count("atBats");
    count("strikeouts");
    return { text: strikeoutLabel + detail, terminal: true, strikeout: true };
  }
  return { text: label + detail };
}

function takeResult(pitch) {
  if (pitch.inZone) return strikeResult("Called strike", "Strikeout looking");
  game.balls += 1;
  if (game.balls === BALLS_FOR_WALK) {
    count("walks");
    const { bases, scored } = TL.Bases.award_first(game.bases, batterSlot());
    game.bases = bases;
    game.scored = scored;
    count("runs", scored.length);
    return { text: "Walk" + runsText(scored.length), terminal: true, walk: true };
  }
  return { text: `Ball ${game.balls}` };
}
