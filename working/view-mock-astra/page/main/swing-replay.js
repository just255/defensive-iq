// Swing Away, from the first batter to the last. The book stays closed while the picture runs.
const swingReplay = (() => {
  const park = $('swing-park'), deck = $('swing-replay'), chips = $('swing-batters'), controls = $('swing-controls');
  const { write, sign, capital, joined } = fullGameScreen, { PLAYERS, POSITIONS, lastName, three } = Lineup;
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
  const order = slot => swingInning(slot + 1).split(' ')[0];
  const bases = document.querySelector('#scoreboard .bases').cloneNode(true);
  $('swing-bags').append(bases);
  let bats, pitcher, index, step, paused, waiting, leaving;

  function today({ h, ab, hr, bb, sf }) {
    if (!ab && !bb && !sf) return 'First time up';
    const extra = hr ? swingTotal(hr, 'homer') : bb ? swingTotal(bb, 'walk') : '';
    return `${h} for ${ab}${extra ? ' · ' + extra : ''}`;
  }
  function card({ slot, stats, avg, before, after, feet, exitMph, timing, scoring, pitch }, told, good) {
    const { name, pos, no, photo } = PLAYERS[slot];
    const stat = (value, label) => `<div><b>${value}</b>${label}</div>`;
    const row = (label, value, mint) => `<p${mint ? ' class="good"' : ''}>${label}<b>${value}</b></p>`;
    const swing = timing ? capital(timing) : 'Took it';
    const numbers = !told ? stat(three(avg), 'Average') + stat(...swingTotal(stats.hr, 'Homer').split(' ')) + stat(stats.rbi, 'RBI')
      : feet === undefined ? stat(capital(scoring), 'Result') + stat(swing, 'Your swing')
      : stat(`${Math.round(feet)} ft`, 'Distance') + stat(`${Math.round(exitMph)} mph`, 'Off the bat') + stat(swing, 'Your swing');
    const lines = told ? row('The pitch', `${Staff.KINDS[pitch.kind].name} · ${Math.round(pitch.mph)} mph`) + row('Today', today(after.today), good)
      : row('Today', today(before.today)) + row('Facing', `${pitcher.name} · ${Math.round(pitcher.fastball)} mph`);
    return `<div class="front" style="--kit:${CARD_KITS.bat}">${cardFace({ photo, no, role: POSITIONS[pos], name })}</div>
      <div class="facts"><span class="bats">Bats ${order(slot)}</span><div class="stats">${numbers}</div>${lines}</div>`;
  }

  function result(bat) {
    if (!bat.field) return capital(bat.scoring);
    if (bat.homer) return HOMER_NAMES[bat.runs] + '!';
    if (bat.hit && bat.scoring !== 'ground_rule_double') return HIT_NAMES[HIT_BASES[bat.scoring]];
    return playText({ ...bat, outs: bat.made });
  }
  // Where the ball goes is part of the result: until the play is over, the words stay on the batter.
  function words(bat, told) {
    const { before, slot, fielder, runs } = bat, score = before.runs[HOME];
    const name = lastName(PLAYERS[slot]), on = capital(GameWords.moment(before).split(', ').at(-1));
    if (step.kind === 'inning') return [swingInning(bat.inning), swingTotal(score, 'run')];
    const caught = bat.out_how === 'caught' && TL.Defense.is_outfielder(fielder);
    if (told) {
      // A single out already names the fielder in the call.
      let detail = bat.field ? '' : name;
      if (bat.hit) detail = capital(bat.field) + ' field';
      else if (caught && bat.made > 1) detail = POSITIONS[fielder];
      if (last()) return [result(bat), joined(detail, `Final: ${swingTotal(bat.after.runs[HOME], 'run')}`)];
      const brought = !score && runs === 1 ? 'first run of the game' : swingTotal(runs, 'run');
      return [result(bat), joined(detail, runs && (detail ? brought : capital(brought)))];
    }
    const leads = bats[index - 1]?.inning !== bat.inning;
    return [`${name} ${leads ? 'leads off' : 'at bat'}`, `${on}, ${score ? swingTotal(score, 'run') : 'no score'}`];
  }
  function mark(bat) {
    if (bat.hit) return bat.homer ? 'HR' : HIT_BASES[bat.scoring] + 'B';
    return { walk: 'BB', strikeout: 'K', fielders_choice: 'FC', sacrifice_fly: 'SF' }[bat.scoring] ?? 'Out';
  }
  function lineup() {
    chips.innerHTML = bats.map(({ inning, slot }, i) => {
      const start = inning !== bats[i - 1]?.inning ? `<span>Inning<b>${inning}</b></span>` : '';
      return `${start}<button data-bat="${i}"><b></b>${lastName(PLAYERS[slot])}</button>`;
    }).join('');
  }
  function row(told) {
    const buttons = chips.querySelectorAll('button'), active = buttons[index];
    const changed = !active.getAttribute('aria-current');
    if (!changed && !told && !active.className) return;
    buttons.forEach((button, i) => {
      const bat = bats[i], seen = i < index || i === index && told;
      button.className = !seen ? '' : bat.homer ? 'homer' : bat.hit ? 'hit' : 'out';
      button.querySelector('b').textContent = seen ? mark(bat) : order(bat.slot);
      if (i === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    if (changed) active.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function strip({ inning, outs, bases: held, runs }) {
    $('swing-frame').textContent = `Inning ${inning}`;
    $('swing-outs').textContent = swingTotal(outs, 'out');
    $('swing-runs').textContent = `Runs ${runs[HOME]}`;
    bases.querySelectorAll('path').forEach((base, i) => base.classList.toggle('on', held[i] !== EMPTY));
  }
  function paint() {
    const bat = bats[index], { play } = step, t = playRunner.at(step);
    if (step.phase && (!play || step.still || step.finished)) return;
    const told = step.kind === 'play' && t >= step.tellAt;
    const board = told ? bat.after : play ? PlayMoment.boardAt(play, t) : bat.before;
    playRunner.draw(step, board, { batter: told ? EMPTY : bat.slot });
    if (play && t >= play.dur) step.finished = true;
    const changes = play?.events.filter(event => event.t <= t).length;
    if (!step.phase || changes !== step.changes) strip(board);
    step.changes = changes;
    const phase = told ? 'after' : 'before';
    if (step.phase === phase) return;
    const [headline, detail] = words(bat, told);
    const gold = told && onOrScored(bat);
    const good = gold || told && (bat.scoring === 'hit_by_pitch' || bat.scoring === 'sacrifice_fly');
    write($('swing-won'), `<div class="won${gold ? ' won-gold' : ''}"><h2>${headline}</h2>${detail ? `<p>${detail}</p>` : ''}</div>`);
    write($('swing-batter'), card(bat, told, good));
    row(told);
    buttons();
    step.phase = phase;
  }

  function beforePlay() {
    const bat = bats[index];
    let play;
    try {
      const entry = SwingAtBats.entry(bat);
      if (!entry) throw new Error('standing field');
      play = playRunner.ready(entry);
    } catch (error) {
      console.warn(`Swing Away, at-bat ${index + 1}: ${error.message}`);
    }
    // Use the same timeline for the lead-in and the play, keeping the field still until the pitch.
    const { before, after } = pace(bat, play);
    step = playRunner.step('before', before);
    step.upcoming = play;
    step.after = after;
  }
  function showPlay() {
    const { upcoming: play, after } = step;
    step = playRunner.step('play', after);
    step.play = play;
    // The call and every scoring change must already be in the picture. A still shows them at once.
    step.tellAt = play && !step.still ? play.events.at(-1).t : 0;
    if (play && !step.still) step.dur = Math.max(play.dur, step.tellAt + after);
  }
  function done() {
    leaving = true;
    playClock.stop();
    history.back();
  }
  function next() {
    if (step.kind === 'inning') return beforePlay();
    if (step.kind === 'before') return showPlay();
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
    write(controls, sign('leave', 'Done', 'green') + sign('previous', '‹', 'plain', 'aria-label="One back"')
      + sign('pause', paused ? 'Play' : 'Pause') + sign('next', '›', 'plain', 'aria-label="One on"'));
    controls.querySelector('[data-do=previous]').disabled = index === 0;
    controls.querySelector('[data-do=next]').disabled = last();
  }
  function jump(i) {
    if (i < 0 || i >= bats.length) return;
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
    if (step.kind === 'before') showPlay();
    // Seek exactly, even when the clock is paused between fractional milliseconds.
    step.t = step.tellAt;
    tick(0);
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
  chips.onclick = event => {
    const button = event.target.closest('[data-bat]');
    if (bats && !leaving && button) jump(Number(button.dataset.bat));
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
    pitcher = Staff.PITCHERS.find(man => man.id === saved.pitcherId);
    paused = leaving = deck.hidden = false;
    $('swing-result').hidden = true;
    playView.close();
    playRunner.open(PlayNames.lineup(PLAYERS, pitcher));
    lineup();
    jump(0);
    controls.querySelector('button').focus();
    if (waiting) playClock.hold('city');
    playClock.start(tick);
  }
  function stop() {
    if (!bats) return;
    playClock.stop();
    playView.close();
    bats = step = null;
    deck.hidden = true;
    $('swing-result').hidden = false;
  }
  return { start, stop };
})();
