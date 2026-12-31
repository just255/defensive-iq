// Swing Away, from the first batter to the last. The book stays closed while the picture runs.
const swingReplay = (() => {
  const deck = $('swing-replay'), chips = $('swing-batters'), controls = $('swing-controls');
  const { write, sign, capital, joined } = fullGameScreen, { PLAYERS, POSITIONS, lastName, three } = Lineup;
  const { HOME } = GameRules, { EMPTY, HIT_BASES } = TL.Regulation;
  const BEFORE_MS = 2400, AFTER_MS = 2600;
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
    const { name, pos, no } = PLAYERS[slot], { shirt, ink } = playMen.KITS[HOME];
    const stat = (value, label) => `<div><b>${value}</b>${label}</div>`;
    const row = (label, value, mint) => `<p${mint ? ' class="good"' : ''}>${label}<b>${value}</b></p>`;
    const swing = timing ? capital(timing) : 'Took it';
    const numbers = !told ? stat(three(avg), 'Average') + stat(...swingTotal(stats.hr, 'Homer').split(' ')) + stat(stats.rbi, 'RBI')
      : feet === undefined ? stat(capital(scoring), 'Result') + stat(swing, 'Your swing')
      : stat(`${Math.round(feet)} ft`, 'Distance') + stat(`${Math.round(exitMph)} mph`, 'Off the bat') + stat(swing, 'Your swing');
    const lines = told ? row('The pitch', `${Staff.KINDS[pitch.kind].name} · ${Math.round(pitch.mph)} mph`) + row('Today', today(after.today), good)
      : row('Today', today(before.today)) + row('Facing', `${pitcher.name} · ${Math.round(pitcher.fastball)} mph`);
    return `<div class="jersey" style="background:${shirt};color:${ink}">${no}</div>
      <div class="facts"><h3>${name}</h3>${POSITIONS[pos]} · bats ${order(slot)}<div class="stats">${numbers}</div>${lines}</div>`;
  }

  function result(bat) {
    if (!bat.field) return capital(bat.scoring);
    if (bat.homer) return HOMER_NAMES[bat.runs] + '!';
    if (bat.hit && bat.scoring !== 'ground_rule_double') return HIT_NAMES[HIT_BASES[bat.scoring]];
    return playText({ ...bat, outs: bat.made });
  }
  function words(bat, told, flying) {
    const { before, slot, fielder, runs } = bat, score = before.runs[HOME];
    const name = lastName(PLAYERS[slot]), on = capital(GameWords.moment(before).split(', ').at(-1));
    if (step.kind === 'inning') return [swingInning(bat.inning), swingTotal(score, 'run')];
    const caught = bat.out_how === 'caught' && TL.Defense.is_outfielder(fielder);
    if (told) {
      // A single out already names the fielder in the call.
      let detail = bat.field ? '' : name;
      if (bat.hit) detail = capital(bat.field) + ' field';
      else if (caught && bat.made > 1) detail = POSITIONS[fielder];
      const brought = !score && runs === 1 ? 'first run of the game' : swingTotal(runs, 'run');
      return [result(bat), joined(detail, runs && (detail ? brought : capital(brought)))];
    }
    if (flying) {
      const field = bat.hit ? bat.field : caught ? POSITIONS[fielder].split(' ')[0].toLowerCase() : '';
      const { fielders, entry } = step.play, who = entry.play.fielder, keys = fielders[who];
      if (field && who === field[0].toUpperCase() + 'F' && Math.hypot(...keys.at(-1).p) > Math.hypot(...keys[0].p))
        return [`Deep to ${field}`, `Back goes the ${field} fielder`];
      return [`To ${field || fielder}`, `${name} puts it in play`];
    }
    const leads = bats[index - 1]?.inning !== bat.inning;
    return [`${name} ${leads ? 'leads off' : 'at bat'}`, `${on}, ${score ? swingTotal(score, 'run') : 'no score'}`];
  }
  function mark(bat) {
    if (bat.hit) return bat.homer ? 'HR' : HIT_BASES[bat.scoring] + 'B';
    return { walk: 'BB', strikeout: 'K', fielders_choice: 'FC', sacrifice_fly: 'SF' }[bat.scoring] ?? 'Out';
  }
  function row(inning, told) {
    const buttons = [];
    for (let i = bats.findIndex(b => b.inning === inning); bats[i]?.inning === inning; i++) {
      const bat = bats[i], seen = i < index || i === index && told;
      const tone = !seen ? '' : bat.homer ? 'homer' : bat.hit ? 'hit' : 'out';
      buttons.push(`<button class="${tone}" data-bat="${i}"${i === index ? ' aria-current="true"' : ''}>
        <b>${seen ? mark(bat) : order(bat.slot)}</b>${lastName(PLAYERS[bat.slot])}</button>`);
    }
    write(chips, buttons.join(''));
    if (buttons.length > 5) chips.querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
    // The call and every scoring change must already be in the picture.
    const told = step.kind === 'play' && (!play || t >= play.events.at(-1).t);
    const board = told ? bat.after : play ? PlayMoment.boardAt(play, t) : bat.before;
    playRunner.draw(step, board, { batter: told ? EMPTY : bat.slot });
    if (play && t >= play.dur) step.finished = true;
    const changes = play?.events.filter(event => event.t <= t).length;
    if (!step.phase || changes !== step.changes) strip(board);
    step.changes = changes;
    const flying = play && bat.field && t >= play.contact && !told;
    const phase = told ? 'after' : flying ? 'flight' : 'before';
    if (step.phase === phase) return;
    const [headline, detail] = words(bat, told, flying);
    const gold = told && (bat.hit || bat.scoring === 'walk' || bat.runs > 0);
    const good = gold || told && (bat.scoring === 'hit_by_pitch' || bat.scoring === 'sacrifice_fly');
    write($('swing-won'), `<div class="won${gold ? ' won-gold' : ''}"><h2>${headline}</h2>${detail ? `<p>${detail}</p>` : ''}</div>`);
    write($('swing-batter'), card(bat, told, good));
    row(bat.inning, told);
    buttons();
    step.phase = phase;
  }

  function show(kind) {
    step = playRunner.step(kind, kind === 'inning' ? playRunner.STILL_MS : BEFORE_MS);
    if (kind !== 'play') return;
    step.dur = AFTER_MS;
    try {
      const entry = SwingAtBats.entry(bats[index]);
      if (!entry) throw new Error('standing field');
      const play = step.play = playRunner.ready(entry);
      if (!step.still) step.dur = Math.max(play.dur, play.events.at(-1).t + AFTER_MS);
    } catch (error) {
      console.warn(`Swing Away, at-bat ${index + 1}: ${error.message}`);
    }
  }
  function done() {
    leaving = true;
    playClock.stop();
    history.back();
  }
  function next() {
    if (step.kind === 'inning') return show('before');
    if (step.kind === 'before') return show('play');
    if (index + 1 === bats.length) return done();
    index++;
    show(bats[index].inning === bats[index - 1].inning ? 'before' : 'inning');
  }
  function tick(ms) {
    if (playRunner.advance(step, ms, next) && !leaving && bats) paint();
    return !!bats && !leaving;
  }
  function buttons() {
    write(controls, sign('leave', 'Done', 'green') + sign('previous', '‹', 'plain', 'aria-label="One back"')
      + sign('pause', paused ? 'Play' : 'Pause') + sign('next', '›', 'plain', 'aria-label="One on"'));
    controls.querySelector('[data-do=previous]').disabled = index === 0;
    controls.querySelector('[data-do=next]').disabled = index === bats.length - 1;
  }
  function jump(i) {
    if (i < 0 || i >= bats.length) return;
    index = i;
    show('before');
    paint();
  }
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
