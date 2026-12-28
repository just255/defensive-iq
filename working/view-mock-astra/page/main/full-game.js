// ---- The full game being played (season stage 1a, bb-1967) ----
// Work the Count's mode with a script around it: `mode` stays "slow", and `fullGame.on` says a full game is being played. What it must not
// share with Practice and Exhibition is kept here: its pitch number, the pitcher's memory of him, and the situation.
const fullGame = (() => {
  // One level for everyone (R10): the page's starting level, at full pitch speed.
  const LEVEL = 'mlb';
  // What the phone keeps of it.
  const book = GameSave.open(deviceStore);
  // The pitch number runs on from game to game, so a day played again gets new pitches.
  let state = null, on = false, number = book.game?.number ?? 0, memory = null;
  // The page gave up on the last play and the next pitch has not been thrown: the scouting card says so.
  const UNDECIDED = 'Play not decided. Same count, new pitch.';
  let undecided = false;
  // His at-bat as GameScript takes it. At the end of a pitch the field's outs, runs and runners are final.
  const played = () => ({ outs: game.outs - state.game.outs, scored: [...game.scored], bases: [...game.bases], homer: game.play?.scoring === 'home_run' });
  // The home side's lead, below 0 when it trails.
  const lead = () => state.game.runs[GameRules.HOME] - state.game.runs[GameRules.AWAY];
  // What the finished pitch put on the board: { runs, gap: the score's difference before it, outs }.
  function board() {
    const gap = lead();
    if (!game.result.terminal) return { runs: 0, gap, outs: 0 };
    const play = played();
    return { runs: GameRules.fold(state.game, play).runs, gap, outs: play.outs };
  }
  // The fields of `game` that `settlePitch` writes in a full game; the tally is Exhibition's alone. It gives each a new value and changes no
  // list in place, so keeping the old value is enough.
  const SETTLED = ['balls', 'strikes', 'outs', 'bases', 'scored', 'result', 'phase'];
  // The state after the pitch as it stands settled on the field, with `points`, this at-bat's so far. The last pitch of an at-bat goes into
  // the game, whatever it came to.
  function afterPitch(points) {
    const { balls, strikes, kinds, result } = game, scores = [...points];
    if (!result.terminal) return { ...state, trip: { balls, strikes, kinds: [...kinds], scores } };
    return GameScript.his(state, played(), result.text, { scores, line: Lineup.credit({ ...result, play: game.play, runs: board().runs }) });
  }
  const hisOf = log => log.filter(GameWords.isHis);
  // What a finished day keeps, as `book.finish` takes it.
  function resultOf({ day, log, game: ended }) {
    const his = hisOf(log);
    return { day, latest: GameWords.final(ended).won ? 'won' : 'lost', runs: ended.runs,
      line: GameWords.hisLine(log), score: ResultPoints.day(his.map(({ scores }) => scores)), hitting: hittingChoice.workTheCount, clutch: ResultPoints.dayClutch(his) };
  }
  // The one way the game is saved: `now` is the state a reload comes back to, `rows` the pitcher's memory with it. A game that is over is
  // finished too, but not one that a pitch still in the air would end: he may yet swing at it. False when another tab has moved the game on:
  // then nothing is saved.
  function keep(now, rows) {
    const { day, log, trip } = now;
    const stands = book.keep({ day, number, memory: rows, played: log.length, his: hisOf(log).map(({ play, words, scores, line }) => ({ play, words, scores, line })), trip });
    if (!stands) return false;
    if (now === state && now.game.over) book.finish(resultOf(now));
    return true;
  }
  // Saves while he plays. A game that another tab has moved on is left for the day board: what called this then finds `on` false.
  function save(now, rows) {
    if (!keep(now, rows)) toMenu();
  }
  // The game moves on to `next`, by the script or by an at-bat of his.
  function reach(next) {
    state = next;
    save(state, memory.seen);
  }
  // The saved game's state, or null.
  const saved = () => book.game && GameSave.replay(book.game);
  // The page was closed, or the game left, with the pitch in the air that ends it: the saved game is over, and its day has no such result yet.
  // One finished already is left alone, because the hitting may have been changed since.
  function settle() {
    const last = saved();
    if (!last?.game.over) return;
    const result = resultOf(last), kept = book.days[last.day];
    if (!kept || ['latest', 'runs', 'line', 'score'].some(field => JSON.stringify(result[field]) !== JSON.stringify(kept[field]))) book.finish(result);
  }
  // His at-bat in words: which one it is, how the team stands, and what a homer gives.
  const words = () => ({ turn: GameWords.turn(state.turn + 1), standing: GameWords.standing(state.game.runs), stakes: GameWords.stakes(state.game) });
  function situation() {
    const { turn, standing, stakes } = words();
    return { when: undecided ? UNDECIDED : `${turn} · ${standing}`, goal: `With a homer: ${stakes}`, worth: ResultPoints.WORTH };
  }
  return {
    get on() { return on; },
    get state() { return state; },
    get memory() { return memory; },
    get number() { return number; },
    // The finished days, by day, as GameSave has them, and what the day board says went wrong with the save.
    get finished() { return book.days; },
    get problem() { return book.problem; },
    // The saved game's state when it is one he would lose: he has seen a pitch in it and it is not over. Else null.
    get unfinished() {
      const now = saved();
      return now && !now.game.over && (hisOf(now.log).length || now.trip.scores.length) ? now : null;
    },
    // Whether the saved game is day `day`'s and not over, so that day goes on with it.
    goesOn(day) {
      const now = saved();
      return now?.day === day && !now.game.over;
    },
    // Gives the saved game up. False when it is not the one this page last saw: it stays.
    drop: () => book.drop(),
    // An at-bat of his is under way, with a pitch of it over.
    get batting() { return on && state.trip.scores.length > 0; },
    get day() { return on ? state.day : undefined; },
    // Whether the next pitch is his: always, but between his at-bats of a full game.
    get up() { return !on || GameScript.waits(state) === 'his'; },
    level: LEVEL,
    // Goes on with the saved game when it is day `day`'s, a finished one too, and else plays that day from its start. With no day, leaves the
    // full game. False when the day did not start, because it would cost him another day's unfinished game or one of another tab: no full game
    // is on then, and the caller shows the day board.
    set(day) {
      const moved = book.read();
      settle();
      const { unfinished } = fullGame;
      on = day !== undefined && !(unfinished && unfinished.day !== day);
      undecided = false;
      if (on && book.game?.day === day) {
        state = saved();
        memory = GameSave.memoryOf(book.game.memory);
        number = Math.max(number, book.game.number);
      } else if (on) {
        memory = Staff.memory();
        state = GameScript.start(day);
        on = keep(state, memory.seen);
      }
      document.body.toggleAttribute('data-full-game', on);
      if (on) book.started();
      else if (day !== undefined && moved) book.overtaken();
      return on || day === undefined;
    },
    nextNumber() {
      undecided = false;
      return ++number;
    },
    // Of the day on, or of any other: { day }.
    pitcher: (of = state) => Staff.PITCHERS.find(man => man.id === GameScript.dayOf(of).pitcher),
    // Puts the moment on the field. `nextAtBat` also runs behind the menu and on a change of level, so this only reads the state.
    // `board` has the outs and the bases: the state's, or those of a play that is being shown.
    load(board = state.game) {
      const { outs, bases } = board, { balls, strikes, kinds } = state.trip;
      Object.assign(game, { outs, bases: [...bases], balls, strikes, kinds: [...kinds] });
    },
    leverage(outs, bases, balls, strikes) {
      const { inning, half } = state.game;
      return pitchLeverage(outs, bases, balls, strikes, { inning, half, diff: lead() });
    },
    words,
    // The at-bat in the words of the scouting card, and what its results are worth.
    situation,
    board,
    // A pitch of his is over; `points` are this at-bat's so far, one a pitch.
    pitched(points) {
      const next = afterPitch(points);
      if (game.result.terminal) {
        const { before, play } = next.log.at(-1);
        if (!GameEndings.covers(before.outs, before.bases, GameDays.HIM, play)) {
          console.warn(`An ending the walk does not cover: day ${state.day}, ${GameWords.moment(before)}, ${JSON.stringify(play)}`);
        }
      }
      reach(next);
    },
    // What the pitch in the air comes to if nothing more is done to it: { state, row for the pitcher's memory }, or null when its play is
    // undecided. Nothing changes: every field it settles is put back, and the script does not move.
    foresee() {
      if (playUndecided()) return null;
      const kept = Object.fromEntries(SETTLED.map(field => [field, game[field]]));
      try {
        const row = settlePitch();
        return { state: afterPitch(slowMode.foresee()), row };
      } finally {
        Object.assign(game, kept);
      }
    },
    // Saves what the pitch in the air comes to, as he lets go of it (a take) and again at the swing: closing the page undoes neither. A swing
    // whose play is undecided puts back the save from before the pitch.
    saveAhead() {
      const ahead = fullGame.foresee();
      if (ahead) save(ahead.state, GameSave.memoryOf([...memory.seen, ahead.row]).seen);
      else if (game.swing) save(state, memory.seen);
    },
    // The page gave up on the play (R14): the pitch does not count, and he gets another at the same count.
    throwAgain() {
      game.kinds.pop();
      Object.assign(game, { phase: 'review', result: { text: UNDECIDED } });
      undecided = true;
      slowMode.again();
      save(state, memory.seen);
      updateUI();
    },
    // The at-bat the script makes next, as an entry of the log. It does not count yet and nothing is kept: `forward` makes it again.
    ahead: () => GameScript.next(state).log.at(-1),
    // Fast forward: one scripted at-bat, or all of them up to his next one or the end.
    forward() { reach(GameScript.next(state)); },
    skip() {
      while (GameScript.waits(state) === 'scripted') state = GameScript.next(state);
      save(state, memory.seen);
    }
  };
})();
// A refresh, or a step forward in the tab's history, comes back to the day it was on. When that day does not start, this step becomes the day
// board: the menu, which does not exist yet, opens on it.
if (!fullGame.set(history.state?.day)) history.replaceState({ group: 'days' }, '');
