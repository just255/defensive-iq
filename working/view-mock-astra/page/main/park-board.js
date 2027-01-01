// ---- What the picked park's scoreboard says ----
// In a full game the score over the count, the count and the line score, in the park itself; in Swing Away his runs and hits, the count and the bases; in Practice and
// the derby null, which shows PLAY BALL. The menu says what the mode behind it does. A full game's board follows the score over the count (fullGameScreen.board), so no
// run, hit or error stands on it before its play is told, and "Final" once the final screen is there. Nothing of it changes from the windup to contact, behind the
// pitcher, or under the plays from above: a change waits for the updateUI after that.
const parkBoard = (() => {
  // How often a board was painted anew since the page opened, for the tests.
  let repaints = 0;
  function textNow() {
    if (document.body.dataset.replay) return null;
    const count = { balls: game.balls, strikes: game.strikes, outs: game.outs };
    if (fullGame.on) {
      const { runs, ...at } = fullGameScreen.board, { log, game: { over } } = fullGame.state, ended = fullGameScreen.name === 'final';
      return { rows: GameDays.TEAMS.map(({ name }, side) => [name, String(runs[side])]), inning: ended ? 'Final' : GameWords.inning(at),
        count: ended || playsFromAbove.board ? null : count, line: GameWords.lineScore(log, { ...at, over }) };
    }
    if (mode !== 'live') return null;
    const { runs, hits } = game.tally;
    return { rows: [['Runs', String(runs)], ['Hits', String(hits)]], count, bases: TL.Bases.occupied(game.bases) };
  }
  // While no park stands there is no board to tell. Between the pitches the picture stands still: a change draws it at once. In a full game the plays from above cover
  // the board whole, so a change waits for their end; in the menu the full game is off already, and is told before the plays stop. `isNew`: a park just
  // put on, or the next play from above: it is told under the plays too, for their picture of the park is taken with its board, and is not drawn then. They have
  // no count, so neither has the board. Gives whether the board is another one now.
  function paint(isNew) {
    const covered = fullGame.on && playsFromAbove.board;
    if (!document.body.dataset.replay && ['windup', 'flight'].includes(game.phase) || covered && !isNew || !parkScene.on?.board(textNow())) return false;
    repaints++;
    if (!covered) drawNow();
    return true;
  }
  // Another park, or one that was just made, has not been told yet.
  parkScene.onChange(() => paint(true));
  return { paint, get repaints() { return repaints; } };
})();
