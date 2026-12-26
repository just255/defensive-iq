// ---- The game so far ----
// The finished at-bats of a game as rows, the newest first: the few under the picture, and all of them over it. `rows` are entries of
// GameScript's log, the oldest first.
const gameSoFar = (() => {
  const { HOME } = GameRules;
  const SHORT = 3;   // as many as the short list shows at any size: the styles show fewer where there is less height
  const RUNS = / · [^·]*$/;   // the end of a row's words that counts its runs

  // What he did in a few words, and the runs, when those words do not already count them ("2-run homer").
  function hisWords(entry) {
    const words = GameWords.result(entry), row = GameWords.row(entry).words;
    return entry.runs && !/\d[ -]runs?\b/.test(words) ? words + row.match(RUNS)[0] : words;
  }
  function line(entry) {
    const { name, words, scored } = GameWords.row(entry), good = scored && entry.side === HOME;
    // The runs stand apart, so a narrow list can leave them out.
    const told = entry.scores ? hisWords(entry) : words, marked = scored ? told.replace(RUNS, '<u>$&</u>') : told;
    return `<p class="${entry.scores ? 'you' : ''} ${good ? 'good' : ''}"><i>${fullGameScreen.inningMark(entry.before)}</i><span>${name}</span><b>${marked}</b></p>`;
  }
  const lines = rows => rows.toReversed().map(line).join('');

  return {
    short: rows => lines(rows.slice(-SHORT)),
    whole: rows => `<h2 class="micro">The game so far</h2>${lines(rows)}`
  };
})();
