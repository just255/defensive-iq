// ---- What the picked park's scoreboard says ----
// In a full game the score over the count, in the park itself; anywhere else the park's name alone. It follows that score (fullGameScreen.board), so
// no run stands on it before its play is told, and "Final" once the final screen is there. Nothing of it changes from the windup to contact, behind the pitcher: a change waits for the
// updateUI after that.
const parkBoard = (() => {
  // How often a board was painted anew since the page opened, for the tests.
  let repaints = 0;
  function textNow() {
    if (!fullGame.on) return null;
    const { runs, ...at } = fullGameScreen.board;
    return { rows: GameDays.TEAMS.map(({ name }, side) => [name, String(runs[side])]), inning: fullGameScreen.name === 'final' ? 'Final' : GameWords.inning(at) };
  }
  // Original park has no board, and between the pitches the picture stands still: a change draws it at once. The plays from above lie over it
  // until they are over, and what comes after them draws it.
  function paint() {
    if (['windup', 'flight'].includes(game.phase) || !parkScene.on?.board(textNow())) return;
    repaints++;
    if (!playsFromAbove.board) drawNow();
  }
  // Another park, or one that was just made, has not been told yet.
  parkScene.onChange(paint);
  return { paint, get repaints() { return repaints; } };
})();
