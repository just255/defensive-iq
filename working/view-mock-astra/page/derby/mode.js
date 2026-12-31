// ---- Home Run Derby (bb-1629, bb-1637) ----
// Batting practice from a soft-tossing arm: the same park and contact physics, the round's rules in the `derby` block.
// Its smoke, flames (fire.js) and shake change nothing in the play; only a lit ball's extra speed does.
// A coach tossing to be hit, not a rated pitcher's throw: every pitch a fastball down the middle (bb-1652), within GROOVE_IN
// of the zone's center. The root spreads them evenly over that circle. He stands close, so his toss reaches the plate as soon as
// Swing Away's fastball does and the timing is the same in every mode (bb-1665); the bat still meets a toss.
const GROOVE_IN = 1, TOSS_MPH = 68;
const DERBY_ARM = { man: null, fastball: TOSS_MPH, haste: FASTBALL_MPH / TOSS_MPH, types: [PITCH_TYPES[0]], card: PITCHER_CARD,
  choose: () => ({ kind: PITCH_TYPES[0].kind, band: TL.AttackZones.HEART, aim: new TL.Vec2(0, .5) }),   // zone_point's y: 0 the bottom, 1 the top
  throw: (card, kind, tired, li, strikes, bases, mph, dials, uniform) => {
    const off = GROOVE_IN * IN * Math.sqrt(uniform()), way = 2 * PI * uniform();
    return { mph: mph + TL.MeterLaw.gauss(uniform), effort: 1, shift: [off * cos(way), off * sin(way)] };
  } };
const derbyMode = (() => {
  const board = $('derby-board'), end = $('derby-end'), outs = $('derby-outs');
  const book = Derby.book(deviceStore), strongest = Lineup.PLAYERS.reduce((best, man, i, all) => man.power > all[best].power ? i : best, 0);
  // The leaderboard: the computer players' rounds, the real people's scores typed into the page, and his own best, kept on this phone.
  const rounds = DerbyRounds.book(deviceStore);
  const standings = LeaderboardScreen.make({ dialog: $('leaderboard'), title: 'Home Run Derby', note: `Best round, ${Derby.OUTS} outs`, done: 'Back to the derby',
    sources: [{ name: 'the computer players', rows: () => Rivals.rows }, { name: 'the real people', rows: () => rounds.others(Friends.rows) },
      { name: 'his rounds', rows: () => rounds.mine(book.records.feet) }],
    leave: () => history.back() });
  const NEXT_MS = 1500, SHAKE_MS = 420, PAST_WALL_S = 1.5, SEATS_Y = 4;
  // ?streak=4 starts a round that many homers into a streak, to see the fire without earning it. Such a round sets no record.
  const given = Math.max(0, Math.floor(Number(query.get('streak')) || 0));
  let round = Derby.start(), broke = [], slot = strongest, timer = 0, shook = null;
  outs.innerHTML = '<i></i>'.repeat(Derby.OUTS);

  // Where a homer would have come down with no stands in the way: the distance broadcasts give.
  // 0 for every other swing.
  const feetOf = (play, contact) => {
    if (play?.scoring !== 'home_run') return 0;
    const { contact_at, velocity, spin } = contact.state;
    return withBattedFlight(contact, () =>
      Math.round(TL.Flight.predict(contact_at, velocity, 12, spin).distance * Derby.FEET_PER_M));
  };
  // How much faster than it is hit a ball leaves now: Derby.FIRE_EXIT, a rule of the derby's round, on a lit one.
  const exitShare = () => mode === 'derby' && Derby.lit(round) ? Derby.FIRE_EXIT : 1;
  // Is the ball in the air on fire: lit before this pitch, or by this homer, from contact on.
  const burning = () => Derby.lit(round) || (game.phase === 'play' && !!game.play.sparks);
  const ablaze = () => mode === 'derby' && ['windup', 'flight', 'play'].includes(game.phase) && baseball.visible && burning();
  function cancel() { clearTimeout(timer); timer = 0; }
  // The next pitch comes by itself, unless something is open over the field.
  function queue() {
    cancel();
    timer = setTimeout(() => {
      if (mode !== 'derby' || menu.open || game.phase !== 'review' || Derby.over(round)) return;
      if (playerCards.open || standings.open || updates.open || pitchWaiting()) return queue();
      if (stepOut.asked) return stepOut.show('out');
      startPitch();
    }, NEXT_MS);
  }
  function paint() {
    const hot = Derby.lit(round);
    $('derby-feet').textContent = round.feet.toLocaleString('en-US');
    $('derby-streak').textContent = round.streak;
    $('derby-streak-label').textContent = hot ? 'On fire' : 'In a row';
    board.classList.toggle('hot', hot);
    [...outs.children].forEach((light, i) => light.classList.toggle('on', i < round.outs));
    board.setAttribute('aria-label', `${round.feet} feet, ${round.homers} home runs, ${round.outs} of ${Derby.OUTS} outs, ${round.streak} in a row`);
    end.hidden = $('change-hitter').hidden = !derbyMode.finished;
    // He bats again with the ratings he has now: said here, before the next round starts.
    const next = Lineup.PLAYERS[order.up], carried = $('carried');
    carried.hidden = end.hidden || !Lineup.changed(next);
    carried.textContent = `${Lineup.lastName(next)}’s ratings are still changed: next round won’t count`;
    if (end.hidden) return;
    const cell = (name, value, label) => `<div class="${broke.includes(name) ? 'record' : ''}"><strong>${value}</strong><span class="micro">${label}</span></div>`;
    end.innerHTML = `<span class="micro">${broke.includes('feet') ? 'New record' : 'Final'}</span><strong class="total">${round.feet.toLocaleString('en-US')}<small>feet</small></strong>
      <div class="cells">${cell('homers', round.homers, 'Homers')}${cell('longest', round.longest, 'Longest')}${cell('best', round.best, 'Best streak')}</div>
      ${round.changed ? '<p class="not-counted">Not counted for your record or the leaderboard: his ratings were changed.</p><button class="gold" data-board>Leaderboard</button>'
        : standings.place({ ...DerbyRounds.ME, ...round })}`;
  }
  // The board is a step in the tab's history, as the players' cards are, so the phone's Back button closes it.
  function showBoard() {
    standings.show();
    history.pushState({ mode, card: true }, '');
  }
  end.addEventListener('click', ({ target }) => { if (target.closest('[data-board]')) showBoard(); });
  return {
    get round() { return round; },
    get over() { return Derby.over(round); },
    // The one reading of "the round's card is up": the last out has been shown, and the card covers the field. `over` stays
    // for a round that ended and then lost its card to a level change (the phase is `ready`), which still starts a new one.
    get finished() { return mode === 'derby' && game.phase === 'review' && Derby.over(round); },
    get lit() { return Derby.lit(round); },
    get exitShare() { return exitShare(); },
    get board() { return standings; },
    feetOf,
    showBoard,
    cancel,
    start() {
      cancel();
      round = Derby.start(given); broke = []; shook = null;
      rounds.claim(Friends.rows);
      order.up = slot;
    },
    // Would the round count for his record and the leaderboard, if the next pitch were thrown now?
    get counts() { return !round.changed && !Lineup.changed(Lineup.PLAYERS[order.up]); },
    thrown() { round = Derby.thrown(round, Lineup.changed(Lineup.PLAYERS[order.up])); },
    // This man takes a round, from its start.
    send(next) { slot = next; newGame(); nextAtBat(true); },
    // A ball in play: a lit one leaves faster, and a round shows no more of an out than its first touch (caught, or down).
    struck(swing, number) {
      const { contact } = swing, share = exitShare();
      contact.state.velocity = contact.state.velocity.mul(share);
      contact.exit_mph *= share;
      const play = simulatePlay(contact, number);
      // The homer that lights the ball carries the sparks it throws off the bat; no other play has any.
      play.sparks = Derby.lights(round, feetOf(play, contact)) ? derbyFire.sparks(number) : null;
      if (play.scoring === 'home_run') withBattedFlight(contact, () => flyOn(play, contact.state.spin));
      else {
        play.t_end = Derby.firstTouch(play);
        play.frames = play.frames.filter(f => f.t <= play.t_end + 1e-9);
      }
      return play;
    },
    // The bat meets the ball: the harder it leaves and the longer the streak, the more the camera shakes.
    hit(contact) {
      if (menuMotion.matches || contact.exit_mph < HARD_HIT_MPH) return;
      shook = { at: performance.now(), size: Math.min(1, .35 + round.streak / 20 + (burning() ? .35 : 0)) };
    },
    shake(now) {
      const t = shook ? (now - shook.at) / SHAKE_MS : 1;
      if (t >= 1) return null;
      const size = .055 * shook.size * (1 - t) ** 2;
      return [size * sin(t * 47), size * cos(t * 61)];
    },
    finish() {
      const { swing, play } = game;
      const feet = feetOf(play, swing?.contact);
      if (swing) round = Derby.swing(round, feet);
      game.result = { text: derbyText(game, feet), terminal: Derby.over(round) };
      if (Derby.over(round) && !given && !round.changed) {
        broke = book.add(round);
        rounds.add(round, Lineup.PLAYERS[order.up].name, new Date().toLocaleDateString('sv-SE'));   // Sweden writes a local date yyyy-mm-dd
      }
      game.phase = 'review';
      if (Derby.over(round)) baseball.visible = false;   // nothing of the last swing shows behind the card; nextAtBat brings it back
      placeRunners();
      updateUI();
      if (!Derby.over(round)) queue();
    },
    strip(button) {
      if (!derbyMode.counts) return [button, 'Your record', 'Not counting', 'Ratings changed'];
      const { feet, homers, best } = book.records;
      return [button, 'Your record', `${feet.toLocaleString('en-US')} feet`, `${homers} HR · ${best} in a row`];
    },
    paint,
    // Before each frame, in every mode: the pitch that can light the ball smokes on its way, until the bat meets it, and a lit ball burns in the glove.
    warm() {
      const { phase, pitch, swing } = game, coming = mode === 'derby' && (phase === 'windup' || phase === 'flight') && baseball.visible;
      const met = !!swing?.contact.contact && pitch.clock >= RELEASE + swing.contact.t_contact;
      derbyFire.smolder(coming && !met && Derby.smokes(round) ? pitch : null);
      derbyFire.burn(ablaze());
    },
    // Over the field: the fire on a lit ball in flight, and the flash and the sparks at the bat as a homer lights the ball.
    draw() {
      derbyFire.blaze(ablaze());
      if (game.phase === 'play' && game.play.sparks) derbyFire.burst(game.play);
    }
  };

  // A play ends as a homer clears the wall; here it flies on, down to the seats.
  function flyOn(play, spin) {
    const inside = play.sample, wall = play.t_end, at = inside(wall), step = TL.Flight.STEP, air = TL.Air.still(), path = [[at.ball, at.vel]];
    while (path.length * step < PAST_WALL_S && path.at(-1)[0].y > SEATS_Y) path.push(TL.Flight.step(...path.at(-1), step, spin, air.density, air.wind));
    play.sample = t => {
      if (t <= wall) return inside(t);
      const [ball, vel] = path[Math.min(path.length - 1, Math.round((t - wall) / step))];
      return { ...at, ball, vel };
    };
    play.t_end = wall + (path.length - 1) * step;
    path.slice(1).forEach(([ball], i) => play.frames.push({ t: wall + (i + 1) * step, ball: fromTL(ball), holder: '' }));
  }
})();
