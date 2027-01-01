// ---- The full game's screens ----
// The score over the count, the tag over the field while he picks, and the end of the game. Between his at-bats playsFromAbove has the screen.
// GameWords has the words about the game; `fullGame` has the game.
const fullGameScreen = (() => {
  const box = $('full-game'), score = $('game-score'), overField = $('game-over-field');
  const { AWAY, HOME, INNINGS } = GameRules;
  // The final screen's buttons come up where "Skip play" was, so a tap meant for the next play could start the day over: for this long
  // after that screen replaces the plays, a press of either does nothing, ms.
  const FINAL_HOLD_MS = 600;
  let holding = 0;

  const waits = () => GameScript.waits(fullGame.state);
  const open = () => fullGame.on && !box.hidden;
  // Which screen of the full game is on.
  const screenName = () => !open() ? 'at-bat' : waits() === 'over' ? 'final' : 'between';
  const capital = text => text[0].toUpperCase() + text.slice(1);

  // ---- Pieces ----
  // Puts `html` into `element` when it is not what was put there last, and says whether it was. What moves as it comes in moves once, and a
  // button stays the same button.
  const written = new Map();
  function write(element, html) {
    if (written.get(element) === html) return false;
    written.set(element, html);
    element.innerHTML = html;
    return true;
  }
  // `tone` is "green" for the second of two signs.
  const sign = (action, label, tone = '', attributes = '') => `<button class="action ${tone}" data-do="${action}" ${attributes}><span>${label}</span></button>`;
  // "Bottom of the 7th" as a small triangle and "7th".
  function inningMark(at) {
    const [half, , , inning] = GameWords.inning(at).split(' ');
    return `<svg viewBox="0 0 10 8" role="img" aria-label="${half}"><path d="${at.half === AWAY ? 'M5 .5L9.5 7.5H.5Z' : 'M5 7.5L.5 .5H9.5Z'}" fill="currentColor"/></svg> ${inning}`;
  }
  // What there is of `parts`, side by side.
  // A line too long for its place breaks before the dot.
  const joined = (...parts) => parts.filter(Boolean).join(' ·\u00a0');
  // Clutch points in gold, or nothing.
  function clutch(points) {
    const words = GameWords.clutch(points);
    return words && `<span class="clutch">${words}</span>`;
  }
  // The runs of an at-bat of his, and that a teammate then brought him home.
  const brought = ({ runs, then }) => runs && then ? `${runs}, then you score` : then ? 'Then you score' : runs;

  // ---- The end of the game ----
  function lineScore() {
    const { log, game: now } = fullGame.state, sides = GameWords.lineScore(log, now);
    return `<table class="line"><tr><th>Final</th>${sides[HOME].innings.map((_, i) => `<th>${i + 1}</th>`).join('')}<th class="r">R</th></tr>${sides.map(({ name, innings, runs }, side) =>
      `<tr><td>${name}</td>${innings.map(n => `<td class="${side === HOME && n ? 'hit' : ''}">${n ?? '–'}</td>`).join('')}<td class="r">${runs}</td></tr>`).join('')}</table>`;
  }
  // One at-bat of his: `points` is the mean of its pitches, rounded as a day of that one at-bat would be.
  function changeRow(log, i) {
    const changed = GameWords.changed(log, i), { inning, result, before, change, better } = changed, points = ResultPoints.day([log[i].scores]);
    return `<div><em>${inning}</em><span><b>${result}</b><small>${joined(brought(changed), `${points} ${points === 1 ? 'point' : 'points'}`, clutch(ResultPoints.clutch(log[i])))}</small></span><strong class="${better ? 'good' : ''}"><small>${before}</small>${change}</strong></div>`;
  }
  function final() {
    const { log } = fullGame.state, his = log.flatMap(({ scores }, i) => scores ? [i] : []), { line: hits, more } = GameWords.day(log);
    return `${lineScore()}
      <div class="card yours"><div><span class="micro">Your day</span><h2>${hits}</h2><p>${more}</p></div>
        <div class="big"><span class="micro">Day score</span><strong>${ResultPoints.day(his.map(i => log[i].scores))}</strong><small> / 100</small>${clutch(ResultPoints.dayClutch(his.map(i => log[i])))}</div>
        <small class="measures">${GameWords.MEASURES}</small></div>
      <div class="card changes"><span class="micro">How you changed the game</span>${his.map(i => changeRow(log, i)).join('')}</div>
      <div class="row">${sign('days', 'Another day', 'green')}${sign('again', 'Play again')}</div>`;
  }

  // ---- What stands over the count and the field ----
  // The score as it is shown now, over the count and on the park's own board (main/park-board.js): { runs, since, inning, half }. A side with more
  // runs than in `since` has just scored; without it, nobody has.
  function boardShown() {
    const { runs, since, inning, half } = playsFromAbove.board ?? fullGame.state.game;
    // The pitch that ended his at-bat is still shown with its own outs, so the inning is that at-bat's too.
    const at = screenName() === 'at-bat' && game.result?.terminal ? fullGame.state.log.at(-1).before : { inning, half };
    return { runs, since, inning: at.inning, half: at.half };
  }
  function won() {
    const { state, day } = fullGame, { title, innings } = GameWords.final(state.game);
    return `<div class="fade"></div><div class="won"><h2>${title}</h2><p>Day ${day}${innings > INNINGS ? ` · ${innings} innings` : ''}</p></div>`;
  }
  const stake = () => `<div class="stake"><span class="micro">${GameWords.WITH_HR}</span> <b>${capital(fullGame.words().stakes)}</b></div>`;
  // The one painter of the score, the tag and the final title, and of the screen's name, which the styles read. `picking`: he picks, and
  // the ball is not hit yet.
  function onField(picking) {
    const screen = screenName(), shown = boardShown(), { runs, since } = shown;
    const rose = side => since && runs[side] > since[side] ? ` class="pop ${side === HOME ? 'good' : ''}"` : '';
    document.body.dataset.gameScreen = screen;
    write(score, GameDays.TEAMS.map(({ name }, side) => `<div class="${side === shown.half ? 'bats' : ''}"><span>${name}${side === HOME ? '<small>Your team</small>' : ''}</span><strong${rose(side)}>${runs[side]}</strong></div>`).join('')
      + `<div class="inning">${inningMark(shown)}</div>`);
    score.setAttribute('aria-label', `${GameWords.score(shown)}, ${GameWords.inning(shown)}`);
    overField.innerHTML = screen === 'final' ? won() : picking ? stake() : '';
  }

  // ---- From one screen to the next ----
  // The final screen's buttons take a press again.
  function endHold() {
    clearTimeout(holding);
    holding = 0;
  }
  function showFinal() {
    write(box, final());
    onField(false);
  }
  // The game going by has come to the end of the game. The field stands still here, so it is drawn once.
  function ended() {
    fullGame.load();
    placeRunners();
    updateUI();
    render();
    showFinal();
    holding = setTimeout(endHold, FINAL_HOLD_MS);
  }
  // His turn: from the plays to the plate.
  function bat() {
    box.hidden = true;
    nextAtBat();
  }
  function appear() {
    endHold();
    playsFromAbove.stop();
    box.hidden = false;
    if (waits() === 'over') showFinal();
    else playsFromAbove.start({ bat, ended, leave: ACTIONS.days });
  }
  // After his at-bat, or a day started again: the last pitch leaves the field first.
  function show() {
    // Open before the field is drawn: he is not at the plate behind this screen.
    box.hidden = false;
    nextAtBat();
    appear();
  }
  const ACTIONS = {
    // The gold button between his at-bats, and the space bar. On the final screen only a press starts the day again.
    step() { if (waits() !== 'over') playsFromAbove.press(); },
    skip: () => playsFromAbove.skip(),
    list: () => playsFromAbove.list(),
    again() {
      if (!fullGame.drop() || !startMode('slow', fullGame.day)) return toDays();
      show();
    },
    // The days are one step back, as for the logo.
    days: () => toMenu()
  };
  box.addEventListener('click', event => {
    const target = event.target.closest('[data-do]');
    if (target && !holding) ACTIONS[target.dataset.do]();
  });

  return {
    get open() { return open(); },
    get name() { return screenName(); },
    // Only while a full game is on.
    get board() { return boardShown(); },
    show, onField,
    // The day board's too (main/day-board.js), and the plays' from above.
    sign, capital, clutch, inningMark, joined, brought, write,
    // Into the game or back to the menu: the screen stands over the at-bat while a full game is on, but not when he comes back to an at-bat
    // of his under way. The field is the caller's: at the page's start the parts that draw it do not exist yet.
    follow() {
      const playing = fullGame.on && !menu.open;
      if (playing && !fullGame.batting) return appear();
      playsFromAbove.stop();
      box.hidden = true;
      if (playing) onField(false);
      else { delete document.body.dataset.gameScreen; overField.innerHTML = ''; }
    },
    // The main button, and the space bar.
    step: () => ACTIONS.step()
  };
})();
