// ---- The plays from above ----
// The game going by between his at-bats, a step at a time: a card, a play, or "You're up". What comes next is worked out from the game's state
// alone, so coming back needs nothing kept. A play counts once, when its step ends or is pressed away; left before that, it is shown again.
//
// A step: { kind, dur: ms, or Infinity when it waits for him, play: its timeline, from: the view the picture was on as it began, since: the runs on
// the board as it began, still: with reduced motion, one picture for the whole of it }. `kind`: "opening", "his" (what his at-bat changed), "sides",
// "play", "up", or "stuck" when the script ran out.
const playsFromAbove = (() => {
  const CARD_MS = 2300, SIDES_MS = 1900, LATE_SIDES_MS = 1200, LATE = 4;   // LATE: from this inning on the sides card is shorter
  const { STILL_MS } = playRunner;
  const HOLD_MS = 400;   // a press this soon was meant for what stood there before
  const FRESH_FROM = 300, FRESH_MS = 500;   // when a new side comes on behind its card, and for how long
  const PICTURE = $('plays-from-above'), DECK = $('full-game'), LIST = $('play-list');
  const SHEET = PICTURE.querySelector('canvas');
  const { EMPTY } = TL.Regulation;
  // `hands`: what start() was given, null when this is not running. `runs` and `painted`: the runs, and the whole board, painted last.
  let showBoard, hands = null, step = null, opened = false, listOpen = false, runs = null, painted = '';

  // ---- What there is now ----
  // The kind of the step after `after`, a card of this same state, or with none of the first one.
  function comes(after) {
    const { log, game } = fullGame.state, last = log.at(-1);
    const changed = !last || last.before.half !== game.half || last.before.inning !== game.inning;
    const cards = [!last && 'opening', last && GameWords.isHis(last) && 'his', changed && 'sides'].filter(Boolean);
    return cards[cards.indexOf(after) + 1] ?? (GameScript.waits(fullGame.state) === 'his' ? 'up' : 'play');
  }
  // Where in the play the picture is.
  const at = () => playRunner.at(step);
  function boardNow() {
    const { inning, half, runs: score, outs, bases } = step?.play ? PlayMoment.boardAt(step.play, at()) : fullGame.state.game;
    return { inning, half, runs: score, outs, bases, since: step?.since ?? score };
  }
  // What of the play may be told: { told, runs, all: with every run that counts }.
  function toldNow() {
    if (!step?.play) return { told: false, runs: 0, all: false };
    const { told, runs: home } = PlayMoment.toldAt(step.play, at());
    return { told, runs: home, all: home === step.play.entry.runs };
  }
  // The rows of the list: the play that is shown is one of them once it is told.
  function rows({ told, runs: home } = toldNow()) {
    const { log } = fullGame.state;
    return told ? [...log, { ...step.play.entry, runs: home }] : log;
  }

  // ---- Painting ----
  function paintCorners() {
    if (!step) return;
    const batter = step.kind === 'up' ? { side: GameRules.HOME, slot: GameDays.HIM } : step.play?.entry;
    const now = toldNow();
    step.counted = now.told;
    playCorners(batter, rows(now), now.told);
  }
  function paintBoard() {
    const board = boardNow(), now = JSON.stringify(board);
    if (now === painted) return;
    painted = now;
    ({ runs } = board);
    showBoard(board);
    fullGame.load(board);
    updateUI();
    return true;
  }
  // Under the picture. Before the first frame the first step is not made yet, and its deck is there already. Its buttons wait for that frame: after a
  // refresh there is no `parkScene` to ask before it.
  function paintDeck() {
    const kind = step?.kind ?? comes();
    document.body.dataset.playStep = kind;
    fullGameScreen.write(DECK, playCards.deck(kind, !!fullGame.state.log.length || toldNow().told, !opened || !!parkScene.loading));
  }
  // Only the picture from above fades. The board, its buttons and the hanging sign stay over both views.
  let covered = 0;
  function cover(share) {
    if (share === covered) return;
    SHEET.style.opacity = share ? 1 - share : '';
    document.body.toggleAttribute('data-trot', share > 0);
    covered = share;
  }
  function leaveTrot() {
    cover(0);
    try {
      homerTrot.leave();
    } catch (error) {
      console.warn(`The field after the home run was not drawn: ${error.message}`);
    }
  }
  // Keep the very same play and clock. If the homer was already announced it needs no second sign.
  function failed(error) {
    console.warn(`The home run trot was not drawn: ${error.message}`);
    step.trot = null;
    step.dur = step.still ? STILL_MS : step.play.dur;
    leaveTrot();
  }
  function paint() {
    const { write } = fullGameScreen, { kind, play, trot, t } = step, { told, all } = toldNow(), entry = play?.entry;
    const changed = paintBoard();
    // The park's own board follows as a step begins, where taking the park again is not seen.
    if (!step.begun && parkBoard.paint(true)) playView.retake();
    step.begun = true;
    paintDeck();
    if (write($('play-card'), playCards.card(kind))) playCards.drawMen($('play-card'));
    if (told && all) playTold.tell(entry);
    const up = kind === 'up', fresh = kind === 'sides' && !step.still ? clamp((step.t - FRESH_FROM) / FRESH_MS) : 1;
    if (step.counted !== told) paintCorners();
    const cards = up || !!play;
    const more = { batter: up ? GameDays.HIM : EMPTY, him: up, fresh, told, batterCard: cards, pitcherCard: cards };
    if (trot) {
      try {
        const { sign } = trot, hangs = t >= sign.from && t < sign.to;
        write($('play-sign'), hangs ? sign.html : '');
        if (hangs) step.announced = true;
        cover(homerTrot.show(trot, t, changed));
        if (covered < 1) playRunner.draw(step, boardNow(), { ...more, shift: homerTrot.joltAt(trot, t) });
        return;
      } catch (error) {
        failed(error);
      }
    }
    const news = play && play.sign !== null && at() >= play.sign;
    if (step.told !== told || step.news !== news) {
      write($('play-sign'), step.announced ? '' : playCards.sign(kind, told ? entry : null, news));
      step.told = told;
      step.news = news;
    }
    playRunner.draw(step, boardNow(), more);
  }

  // ---- From step to step ----
  function durationOf(kind) {
    if (kind === 'sides') return fullGame.state.game.inning < LATE ? SIDES_MS : LATE_SIDES_MS;
    return kind === 'opening' || kind === 'his' ? CARD_MS : Infinity;
  }
  function go(kind) {
    const next = playRunner.step(kind, durationOf(kind), step), { still } = next;
    next.since = runs;
    if (kind === 'play') {
      const entry = whileItGoes(fullGame.ahead);
      if (!entry) return;
      try {
        next.play = playRunner.ready(entry);
      } catch (error) {
        // The game never sticks at a play that cannot be drawn: it counts, and the next step comes.
        console.warn(`A play is not shown: day ${fullGame.day}, ${GameWords.moment(entry.before)}, ${entry.words}: ${error.message}`);
        return count(entry);
      }
      next.dur = still ? STILL_MS : next.play.dur;
    }
    step = next;
    if (next.play?.entry.play.homer && next.play.entry.side === GameRules.HOME && parkScene.on) {
      try {
        next.trot = homerTrot.plan(next.play, still, trotSign(next.play));
        next.dur = next.trot.shown.to;
      } catch (error) {
        failed(error);
      }
    }
    if (kind === 'up') playTold.up(GameWords.sinceHis(fullGame.state.log));
  }
  // Gives what `work` gives. A script with no result for an at-bat never goes on quietly: then this gives undefined, and the step is "stuck".
  function whileItGoes(work) {
    try { return work(); } catch (error) {
      if (!(error instanceof GameScript.RanOut)) throw error;
      console.error(`The full game stopped: ${error.message}`);
      go('stuck');
    }
  }
  // The game moves on by `move`, and then the step `kind` gives comes.
  function forward(move, kind) {
    const previous = step;
    whileItGoes(move);
    // Another tab has moved the game on, and this one is back in the menu.
    if (!fullGame.on) return stop();
    // A skip can pass the scoring moment without painting the new bases, even after falling back to the view from above.
    if (previous?.trot !== undefined) {
      fullGame.load();
      leaveTrot();
      delete previous.trot;
    }
    if (step?.kind === 'stuck') return;
    if (GameScript.waits(fullGame.state) !== 'over') return go(kind());
    const { ended } = hands;
    stop();
    ended();
  }
  function count(entry) {
    playTold.tell(entry);
    forward(fullGame.forward, () => comes());
  }
  // The step is over, or pressed away. On a card that ends the card only.
  const end = () => step.play ? count(step.play.entry) : go(comes(step.kind));

  // The view opens in the first frame: after a refresh start() runs before the parts that draw exist.
  function openView() {
    // The deck has its height by now: the park is taken on a canvas of the new size.
    showBoard = playRunner.open(null, paintCorners);
    opened = true;
  }
  // Whether nothing on the screen moves any more until he presses something.
  const rests = () => step.dur === Infinity && step.t >= Math.max(HOLD_MS, step.from ? Follow.GLIDE_MS : 0);
  function tick(ms) {
    if (!opened) openView();
    // The park he picked is not there yet: everything stands still under its cover. park-loading.js lets it go.
    if (parkScene.loading) {
      playClock.hold('park');
      return true;
    }
    if (!step) go(comes());
    else if (!playRunner.advance(step, ms, end)) return true;
    if (!hands) return false;
    paint();
    return !rests();
  }
  // After a press: what it changed is there at once, and the clock runs on.
  function goOn() {
    if (!hands) return;
    if (opened) paint();
    else paintDeck();
    playClock.start(tick);
  }

  // ---- The list ----
  function closeList() {
    listOpen = false;
    LIST.hidden = true;
    playClock.release('list');
  }
  function list() {
    const all = rows();
    if (!opened || !all.length) return;
    listOpen = true;
    playClock.hold('list');
    fullGameScreen.write(LIST, gameSoFar.whole(all));
    LIST.hidden = false;
    LIST.scrollTop = 0;
  }

  // ---- Presses ----
  function press() {
    if (listOpen) return closeList();
    // Nothing he cannot see is pressed away.
    if (!step || parkScene.loading) return;
    if (step.kind === 'stuck') return hands.leave();
    if (step.t < HOLD_MS) return;
    if (step.kind === 'up') {
      const { bat } = hands;
      stop();
      return bat();
    }
    end();
    goOn();
  }
  // All plays up to his at-bat, with no picture of them. That turn's sides card is left out too.
  function skip() {
    if (!hands || step?.kind === 'up' || parkScene.loading) return;
    forward(fullGame.skip, () => 'up');
    goOn();
  }
  canvas.addEventListener('webglcontextlost', () => {
    if (!step?.trot) return;
    failed(new Error('the graphics memory was lost'));
    paint();
  });
  PICTURE.addEventListener('click', () => { if (step && step.dur !== Infinity) press(); });
  // While the list is open a press anywhere closes it, and does nothing else.
  document.addEventListener('click', event => {
    if (!listOpen) return;
    event.stopPropagation();
    event.preventDefault();
    closeList();
  }, true);
  for (const part of [PICTURE, DECK]) playRunner.holdOn(part, () => hands);

  function start(given) {
    stop();
    hands = given;
    ({ runs } = fullGame.state.game);
    paintDeck();
    fullGameScreen.onField(false);
    playClock.start(tick);
  }
  function stop() {
    if (!hands) return;
    if (listOpen) closeList();
    playClock.stop();
    if (step?.trot) leaveTrot();
    if (opened) playView.close();
    showBoard = null;
    for (const id of ['play-card', 'play-sign']) fullGameScreen.write($(id), '');
    playCorners(null);
    hands = step = null;
    opened = false;
    painted = '';
    delete document.body.dataset.playStep;
  }

  return {
    // `bat`: he goes to the plate. `ended`: the game is over. `leave`: back to the days.
    start, stop,
    // A resize or the arrival of the city can redraw the park even with the clock stopped.
    redrawTrot() {
      if (!covered) return false;
      try {
        homerTrot.show(step.trot, step.t);
      } catch (error) {
        failed(error);
        paint();
      }
      return true;
    },
    // The gold button, the picture and the space bar.
    press, skip, list,
    // The board as it is shown now: { inning, half, runs, outs, bases, since: the runs as this step began }, or null when this is not running.
    get board() { return hands && boardNow(); }
  };
})();
