// ---- The full game's screens ----
// The score over the count, the tag over the field while he picks, the game going by between his at-bats, its end, and the list of
// days. GameWords has the words about the game; `fullGame` has the game.
const fullGameScreen = (() => {
  const box = $('full-game'), list = $('day-list'), heading = $('days-heading'), score = $('game-score'), overField = $('game-over-field');
  const { AWAY, HOME, INNINGS } = GameRules;
  // The lines shown, and how long one stays before the next comes by itself, ms.
  const LINES = 3, LINE_MS = 1600;
  // The final screen's buttons come up where "Next batter" was, so a tap meant for the next line could start the day over: for this long
  // after that screen replaces the lines, a press of either does nothing, ms.
  const FINAL_HOLD_MS = 600;
  // `note` is what the script could not do (it ran out), told before the way back to the days.
  let note = '', timer = 0, pressed = false, holding = 0;

  const waits = () => GameScript.waits(fullGame.state);
  const open = () => fullGame.on && !box.hidden;
  // Which screen of the full game is on.
  const screenName = () => !open() ? 'at-bat' : waits() === 'over' ? 'final' : 'between';
  const capital = text => text[0].toUpperCase() + text.slice(1);

  // ---- Pieces ----
  // `tone` is "green" for the second of two signs.
  const sign = (action, label, tone = '') => `<button class="action ${tone}" data-do="${action}"><span>${label}</span></button>`;
  // "Bottom of the 7th" as a small triangle and "7th".
  function inningMark(at) {
    const [half, , , inning] = GameWords.inning(at).split(' ');
    return `<svg viewBox="0 0 10 8" role="img" aria-label="${half}"><path d="${at.half === AWAY ? 'M5 .5L9.5 7.5H.5Z' : 'M5 7.5L.5 .5H9.5Z'}" fill="currentColor"/></svg> ${inning}`;
  }
  // What he did in a few words, and the runs, when those words do not already count them ("2-run homer").
  function hisWords(entry) {
    const words = GameWords.result(entry), row = GameWords.row(entry).words;
    return entry.runs && !/\d[ -]runs?\b/.test(words) ? words + row.slice(row.lastIndexOf(' · ')) : words;
  }
  function line(entry) {
    const { name, words, scored } = GameWords.row(entry);
    return `<p class="${scored ? 'good' : ''}"><i>${inningMark(entry.before)}</i><span>${name}</span><b>${entry.scores ? hisWords(entry) : words}</b></p>`;
  }
  // The runs of an at-bat of his, and that a teammate then brought him home.
  const brought = ({ runs, then }) => runs && then ? `${runs}, then you score` : then ? 'Then you score' : runs;

  // ---- Between his at-bats ----
  // The card's three lines: [small, large, last].
  function telling() {
    const { state, day } = fullGame, { log } = state;
    if (waits() === 'his') {
      const { turn, standing, stakes } = fullGame.words();
      return [turn, GameWords.moment(state.game), `${standing}. With a homer: <b>${stakes}</b>`];
    }
    const last = log.findLastIndex(({ scores }) => scores);
    if (last < 0) return [`Day ${day}`, `You bat 9th for the ${GameDays.TEAMS[HOME].name}`, `Pitching for the ${GameDays.TEAMS[AWAY].name}: ${fullGame.pitcher().name}`];
    const changed = GameWords.changed(log, last), { before, change, better } = changed;
    // This at-bat is over, so the state's turns count it.
    return [`${GameWords.turn(state.turn)} · ${changed.result}`, better ? `${before} <i>→</i> <b>${change}</b>` : `${before}. ${change}`, brought(changed)];
  }
  function between() {
    if (note) return `<div class="card"><h2>${note}</h2></div>${sign('days', 'Back to the days')}`;
    const [small, large, last] = telling(), his = waits() === 'his', tap = his ? '' : 'data-do="step"';
    return `<div class="card moment" ${tap}><span class="micro">${small}</span><h2>${large}</h2><p>${last}</p></div>
      <div class="card feed" ${tap}>${fullGame.state.log.slice(-LINES).reverse().map(line).join('')}</div>
      ${his ? sign('step', 'Go bat') : `<button class="link" data-do="skip">Skip to my at-bat</button>${sign('step', 'Next batter')}`}`;
  }

  // ---- The end of the game ----
  function lineScore() {
    const { log, game: now } = fullGame.state, sides = GameWords.lineScore(log, now);
    return `<table class="line"><tr><th>Final</th>${sides[HOME].innings.map((_, i) => `<th>${i + 1}</th>`).join('')}<th class="r">R</th></tr>${sides.map(({ name, innings, runs }, side) =>
      `<tr><td>${name}</td>${innings.map(n => `<td class="${side === HOME && n ? 'hit' : ''}">${n ?? '–'}</td>`).join('')}<td class="r">${runs}</td></tr>`).join('')}</table>`;
  }
  // One at-bat of his: `points` is the mean of its pitches, rounded as a day of that one at-bat would be.
  function changeRow(log, i) {
    const changed = GameWords.changed(log, i), { inning, result, before, change, better } = changed, points = ResultPoints.day([log[i].scores]);
    return `<div><em>${inning}</em><span><b>${result}</b><small>${[brought(changed), `${points} ${points === 1 ? 'point' : 'points'}`].filter(Boolean).join(' · ')}</small></span><strong class="${better ? 'good' : ''}"><small>${before}</small>${change}</strong></div>`;
  }
  function final() {
    const { log } = fullGame.state, his = log.flatMap(({ scores }, i) => scores ? [i] : []), { line: hits, more } = GameWords.day(log);
    return `${lineScore()}
      <div class="card yours"><div><span class="micro">Your day</span><h2>${hits}</h2><p>${more}</p></div>
        <div class="big"><span class="micro">Day score</span><strong>${ResultPoints.day(his.map(i => log[i].scores))}</strong><small> / 100</small></div>
        <small class="measures">${GameWords.MEASURES}</small></div>
      <div class="card changes"><span class="micro">How you changed the game</span>${his.map(i => changeRow(log, i)).join('')}</div>
      <div class="row">${sign('days', 'Another day', 'green')}${sign('again', 'Play again')}</div>`;
  }

  // ---- What stands over the count and the field ----
  function won() {
    const { state, day } = fullGame, { title, innings } = GameWords.final(state.game);
    return `<div class="fade"></div><div class="won"><h2>${title}</h2><p>Day ${day}${innings > INNINGS ? ` · ${innings} innings` : ''}</p></div>`;
  }
  const stake = () => `<div class="stake"><span class="micro">With a homer</span> <b>${capital(fullGame.words().stakes)}</b></div>`;
  // The one painter of the score, the tag and the final title, and of the screen's name, which the styles read. `picking`: he picks, and
  // the ball is not hit yet.
  function onField(picking) {
    const { game: now, log } = fullGame.state, screen = screenName();
    // The pitch that ended his at-bat is still shown with its own outs, so the inning is that at-bat's too.
    const shown = screen === 'at-bat' && game.result?.terminal ? log.at(-1).before : now;
    document.body.dataset.gameScreen = screen;
    score.innerHTML = GameDays.TEAMS.map(({ name }, side) => `<div class="${side === shown.half ? 'bats' : ''}"><span>${name}${side === HOME ? '<small>Your team</small>' : ''}</span><strong>${now.runs[side]}</strong></div>`).join('')
      + `<div class="inning">${inningMark(shown)}</div>`;
    score.setAttribute('aria-label', `${GameWords.score(now)}, ${GameWords.inning(shown)}`);
    overField.innerHTML = screen === 'final' ? won() : picking ? stake() : '';
  }
  function paint() {
    box.innerHTML = waits() === 'over' ? final() : between();
    onField(false);
  }

  // ---- The game going by ----
  function stop() {
    clearTimeout(timer);
    timer = 0;
  }
  // The next line comes by itself, one timer at a time. While Settings is open or the page is hidden it asks again later.
  function queue() {
    stop();
    if (!open() || note || waits() !== 'scripted') return;
    timer = setTimeout(() => pitchWaiting() ? queue() : forward(fullGame.forward), LINE_MS);
  }
  // The scoreboard and the runners as the script has them now. The field stands still here, so it is drawn once.
  function showMoment() {
    fullGame.load();
    placeRunners();
    updateUI();
    render();
  }
  // The final screen's buttons take a press again.
  function endHold() {
    clearTimeout(holding);
    holding = 0;
  }
  // A script with no result for an at-bat never goes on quietly.
  function forward(move) {
    try { move(); } catch (error) {
      if (!(error instanceof GameScript.RanOut)) throw error;
      console.error(`The full game stopped: ${error.message}`);
      note = 'This game cannot go on: its story ran out.';
    }
    // Another tab has moved the game on, and this one is back in the menu.
    if (!fullGame.on) return;
    showMoment();
    paint();
    queue();
    if (waits() === 'over') holding = setTimeout(endHold, FINAL_HOLD_MS);
  }
  function appear() {
    note = '';
    endHold();
    box.hidden = false;
    paint();
    queue();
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
    step() {
      if (note) return ACTIONS.days();
      if (waits() === 'over') return;
      if (waits() === 'scripted') return forward(fullGame.forward);
      stop();
      box.hidden = true;
      nextAtBat();
    },
    skip: () => forward(fullGame.skip),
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
  // A new line replaces the buttons, and a button replaced under a finger is never pressed: none comes until the finger is up.
  box.addEventListener('pointerdown', () => { pressed = true; stop(); });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => {
    if (!pressed) return;
    pressed = false;
    queue();
  });

  // ---- The days ----
  // A finished game's result: "Won 4–3".
  const resultOf = ({ runs, latest }) => `<span class="${latest === 'won' ? 'good' : ''}">${capital(latest)} ${GameWords.standing(runs).split(' ')[1]}</span>`;
  // An unfinished one: "Inning 5, down 3–1 · Go on".
  const underWay = ({ game: { inning, runs } }) => `<span class="going">Inning ${inning}, ${GameWords.standing(runs).toLowerCase()} · Go on</span>`;
  function dayRow(day, unfinished) {
    const result = fullGame.finished[day];
    return `<button data-day="${day}"><b>Day ${day}</b>${unfinished?.day === day ? underWay(unfinished) : result ? resultOf(result) : ''}</button>`;
  }
  // The day he picked while another is unfinished. The question is a step of its own in the tab's history, so the phone's Back leaves it.
  const asked = () => history.state?.asking;
  function paintDays() {
    const { unfinished, problem } = fullGame, asking = asked() && unfinished && unfinished.day !== asked();
    heading.textContent = asking ? `Day ${unfinished.day} is not finished` : 'Pick a day';
    list.innerHTML = asking ? `<p>${GameWords.erases(asked(), unfinished.day)}</p>
        <div class="row">${sign('resume', `Go on with day ${unfinished.day}`)}${sign('start', 'Erase and start', 'green')}</div>`
      : (problem ? `<p class="problem" role="status">${problem}</p>` : '') + GameDays.DAYS.map(({ day }) => dayRow(day, unfinished)).join('');
    showUnfinished();
  }
  // From the top of the list, or of the question, down to the unfinished day: held sideways, a phone has it below the edge. A list that is
  // hidden does not scroll, so whoever shows it asks for this too.
  function showUnfinished() {
    heading.parentElement.scrollTop = 0;
    list.querySelector(`[data-day="${fullGame.unfinished?.day}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  function play(day) {
    if (!fullGame.goesOn(day) && !fullGame.drop()) return toDays();
    enterGame('slow', day);
  }
  const ANSWERS = { resume: () => play(fullGame.unfinished.day), start: () => play(asked()) };
  function pick(day) {
    const { unfinished } = fullGame;
    if (!unfinished || unfinished.day === day) return play(day);
    // The step back out of a game is still being taken, for a moment: the question's own step would be lost in it.
    if (returning) return;
    history.pushState({ ...history.state, asking: day }, '');
    paintDays();
  }
  list.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.do) ANSWERS[button.dataset.do]();
    else pick(Number(button.dataset.day));
  });

  return {
    get open() { return open(); },
    get name() { return screenName(); },
    show, onField, showUnfinished,
    // Into the game or back to the menu: the screen stands over the at-bat while a full game is on, but not when he comes back to an at-bat
    // of his under way. The field is the caller's: at the page's start the parts that draw it do not exist yet.
    follow() {
      if (menu.open) paintDays();
      const playing = fullGame.on && !menu.open;
      if (playing && !fullGame.batting) return appear();
      stop();
      box.hidden = true;
      if (playing) onField(false);
      else delete document.body.dataset.gameScreen;
    },
    // The main button, and the space bar.
    step: () => ACTIONS.step()
  };
})();
