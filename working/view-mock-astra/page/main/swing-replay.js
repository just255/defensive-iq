// Swing Away, from the first batter to the last. The book stays closed while the picture runs.
const swingReplay = (() => {
  const park = $('swing-park'), deck = $('swing-replay'), controls = $('swing-controls');
  const { write, capital } = fullGameScreen, { PLAYERS } = Lineup;
  const header = document.querySelector('header');
  const { HOME } = GameRules, { EMPTY, HIT_BASES } = TL.Regulation;
  const CLOSE_CATCH_MS = 300;
  const PACE_MS = {
    on: { before: 2000, after: 2400 },
    closeCatch: { before: 2400, after: 2600 },
    homerOrFinal: { before: 2400, after: 4000 }
  };
  const onOrScored = bat => bat.hit || bat.scoring === 'walk' || bat.runs > 0;
  const last = () => index === bats.length - 1;
  function closeCatch(bat, play) {
    // The saved spot survives even when the replay can only show a standing field.
    const { x, z } = TL.Field.ground_point(bat.degrees, bat.feet * FT);
    if (Math.abs(bat.degrees) <= TL.Field.FOUL_LINE_DEG && !COUNT_PARK.in_layer('warning_inner', x, z)) return true;
    const fly = play?.ball.find(leg => leg.kind === 'fly' && leg.taker === bat.fielder);
    if (!fly) return false;
    const keys = play.fielders[fly.taker];
    const arrival = keys.findLast(key => key.t <= fly.t1);
    if (fly.t1 - arrival.t <= CLOSE_CATCH_MS) return true;
    // The save has no dive flag. For a low liner, estimate whether it was beyond standing reach
    // at its exit speed, before the replay stretched it into a high fly.
    if (bat.ball_type !== TL.BallType.LINE_DRIVE && bat.ball_type !== TL.BallType.GROUND_BALL) return false;
    const lowAt = play.contact + 1000 * bat.feet * FT / TL.Units.ms(bat.exitMph);
    return Motion.gap(PlayMoment.manAt(keys, lowAt).p, fly.to) > TL.Body.REACH_M;
  }
  function pace(bat, play) {
    if (last() || bat.homer) return PACE_MS.homerOrFinal;
    if (bat.out_how === 'caught' && closeCatch(bat, play)) return PACE_MS.closeCatch;
    return PACE_MS.on;
  }
  let bats, prepared, pitcher, index, step, paused, waiting, leaving, showBoard, restorePark;

  function result(bat) {
    if (!bat.field) return capital(bat.scoring);
    if (bat.homer) return HOMER_NAMES[bat.runs] + '!';
    if (bat.hit && bat.scoring !== 'ground_rule_double') return HIT_NAMES[HIT_BASES[bat.scoring]];
    return playText({ ...bat, outs: bat.made });
  }
  function sign(bat) {
    const score = bat.before.runs[HOME];
    if (step.kind === 'inning') return resultSign(swingInning(bat.inning), swingTotal(score, 'run'));
    if (step.phase !== 'after') return '';
    const news = last() ? `Final: ${swingTotal(bat.after.runs[HOME], 'run')}`
      : !bat.runs ? '' : !score && bat.runs === 1 ? 'First run of the game' : swingTotal(bat.runs, 'run');
    return resultSign(result(bat), news, bat.homer);
  }

  function cards() {
    if (!step) return;
    const bat = bats[index], told = step.phase === 'after', shown = told || step.phase === 'before';
    const good = told && (onOrScored(bat) || bat.scoring === 'hit_by_pitch' || bat.scoring === 'sacrifice_fly');
    deck.dataset.phase = step.phase;
    deck.classList.toggle('still', step.still || !(step.play || step.upcoming) || waiting);
    write($('swing-portrait'), step.kind === 'inning' ? '' : cornerCards.portrait(bat.slot));
    write($('swing-stats'), shown ? cornerCards.stats((told ? bat.after : bat.before).today, good, told ? null : bat) : '');
    write($('swing-other'), !shown ? '' : told ? cornerCards.contact(bat, good) : cornerCards.pitcher(pitcher));
  }
  function holdResult() {
    const { play, trotEnd } = step;
    step.finished = true;
    step.t = 0;
    step.dur = prepared[index].after;
    if (!play) return;
    // A homer is called at first. Freeze the field after the trip home, even without a trot.
    // A reduced-motion still normally draws the call, so give this single frame its exact time too.
    const t = trotEnd ?? (play.entry.play.homer ? play.runners.find(man => !man.from).there
      : Math.max(play.dur, ...play.runners.map(man => man.keys.at(-1).t)));
    return { t, still: step.still && !play.entry.play.homer };
  }
  function paint() {
    const bat = bats[index], { play } = step, t = playRunner.at(step);
    if (step.phase && (!play || step.finished || step.still && step.phase === 'after')) return;
    const scored = step.kind === 'play' && (step.skipped || t >= step.tellAt);
    const board = scored ? bat.after : play ? PlayMoment.boardAt(play, t) : bat.before;
    const more = { batterCard: step.kind !== 'inning', pitcherCard: step.kind === 'before' };
    const trotting = playTrot.draw(step, board, { ...more, batter: bat.slot, told: false });
    const told = scored && !trotting;
    if (!trotting) {
      const final = told && (bat.homer || step.skipped) && holdResult();
      playRunner.draw(step, board, { ...more, ...final, batter: told ? EMPTY : bat.slot, told });
      if (play && t >= play.dur) step.finished = true;
    }
    const changes = play?.events.filter(event => event.t <= t).length;
    const phase = told ? 'after' : step.kind;
    if (step.phase !== phase || changes !== step.changes) {
      const hits = bats.slice(0, index + Number(scored)).filter(b => b.hit).length;
      showBoard({ ...board, hits, since: bat.before.runs });
      step.changes = changes;
    }
    if (step.phase === phase) return;
    step.phase = phase;
    write($('swing-won'), sign(bat));
    cards();
    buttons();
  }

  function prepare() {
    const bat = bats[index];
    let play;
    try {
      const entry = SwingAtBats.entry(bat);
      if (!entry) throw new Error('standing field');
      play = playRunner.ready({ ...entry, after: bat.after, solo: true });
    } catch (error) {
      console.warn(`Swing Away, at-bat ${index + 1}: ${error.message}`);
    }
    return { play, ...pace(bat, play) };
  }
  function beforePlay() {
    // Stepping back reuses the timeline or standing field, with a fresh clock.
    const { play, before, after } = prepared[index] ??= prepare();
    step = playRunner.step('before', before);
    step.upcoming = play;
    step.after = after;
  }
  function showPlay(skip = false) {
    const { upcoming: play, after } = step;
    step = playRunner.step('play', after);
    step.play = play;
    // The call and every scoring change must already be in the picture. A still shows them at once.
    step.tellAt = play && !step.still ? play.events.at(-1).t : 0;
    if (play && !step.still) step.dur = Math.max(play.dur, step.tellAt + after);
    if (!skip) playTrot.ready(step, paint);
    step.trotEnd = step.trot?.ends;
  }
  function done() {
    playTrot.leave(step);
    leaving = true;
    playClock.stop();
    history.back();
  }
  function next() {
    if (step.kind === 'inning') return beforePlay();
    if (step.kind === 'before') return showPlay();
    if (step.trot) return playTrot.leave(step);
    if (last()) return done();
    index++;
    if (bats[index].inning === bats[index - 1].inning) return beforePlay();
    step = playRunner.step('inning', playRunner.STILL_MS);
  }
  function tick(ms) {
    if (playRunner.advance(step, ms, next) && !leaving && bats) paint();
    return !!bats && !leaving;
  }
  function buttons() {
    write(controls, scorebug.replayBar(index, bats.length, paused));
  }
  function jump(i) {
    if (i < 0 || i >= bats.length) return;
    playTrot.leave(step);
    index = i;
    beforePlay();
    paint();
  }
  // Catch the tap before it reaches the play-by-play picture inside the park.
  park.addEventListener('click', event => {
    if (!bats || leaving) return;
    event.stopPropagation();
    if (step.kind === 'inning') return jump(index);
    if (step.phase === 'after') return jump(index + 1);
    if (step.kind === 'before') showPlay(true);
    step.skipped = true;
    playTrot.leave(step);
    paint();
  }, true);
  controls.onclick = event => {
    if (!bats || leaving) return;
    switch (event.target.closest('button')?.dataset.do) {
      case 'leave': return done();
      case 'previous': return jump(index - 1);
      case 'next': return jump(index + 1);
      case 'pause':
        paused = !paused;
        if (paused) playClock.hold('pause');
        else playClock.release('pause');
        buttons();
    }
  };
  playRunner.holdOn(deck, () => !!bats);
  playRunner.holdOn(park, () => !!bats);
  parkCity.onWait(hold => {
    waiting = hold;
    if (!bats) return;
    if (waiting) playClock.hold('city');
    else playClock.release('city');
  });
  function start(saved) {
    bats = SwingAtBats.list(saved);
    prepared = [];
    pitcher = Staff.PITCHERS.find(man => man.id === saved.pitcherId);
    paused = leaving = deck.hidden = false;
    $('swing-result').hidden = true;
    playView.close();
    // The main page and menu stay inert under the result, so borrow both live controls.
    document.body.dataset.replay = 'on';
    $('swing-end').append(header);
    header.append($('header-tools'));
    // The result owns the controls and the menu stays inert. Stop its camera while we borrow the park.
    if (menu.open) menu.covered = true;
    $('plays-from-above').before(canvas);
    parkBoard.paint();
    showBoard = playRunner.open(PlayNames.lineup(PLAYERS, pitcher), cards);
    // playView's observer captures the overhead park first. Restore this same frame before paint,
    // even while paused, when the open menu keeps render() from doing it after the capture.
    if (menu.open) {
      restorePark ??= new ResizeObserver(playTrot.redraw);
      restorePark.observe($('plays-from-above').querySelector('canvas'));
    }
    jump(0);
    controls.querySelector('button').focus();
    if (waiting) playClock.hold('city');
    playClock.start(tick);
  }
  function stop() {
    if (!bats) return;
    playClock.stop();
    restorePark?.disconnect();
    playTrot.leave(step);
    playView.close();
    bats = prepared = step = showBoard = null;
    delete document.body.dataset.replay;
    $('overlay').before(canvas);
    if (menu.open) menu.covered = false;
    resize();
    $('game-score').before(header);
    if (menu.open) $('menu-top').append($('header-tools'));
    parkBoard.paint();
    deck.hidden = true;
    $('swing-result').hidden = false;
  }
  return { start, stop };
})();
