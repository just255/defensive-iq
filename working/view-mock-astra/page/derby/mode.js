// ---- Home Run Derby (bb-1629, bb-1637) ----
// Batting practice from a soft-tossing arm: the same park and contact physics, the round's rules in the `derby` block.
// Its flames, embers and shake are drawn over the field and change nothing; only a lit ball's extra speed does.
// A coach tossing to be hit, not a rated pitcher's throw: every pitch a fastball down the middle (bb-1652), within GROOVE_IN
// of the zone's center. The root spreads them evenly over that circle.
const GROOVE_IN = 1;
const DERBY_ARM = { man: null, fastball: 68, types: [PITCH_TYPES[0]], card: PITCHER_CARD,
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
    sources: [{ name: 'the computer players', rows: () => Rivals.rows }, { name: 'the real people', rows: () => Friends.rows },
      { name: 'his rounds', rows: () => rounds.mine(book.records.feet) }],
    leave: () => history.back() });
  const NEXT_MS = 1500, SHAKE_MS = 420, EMBER_MS = 1100, FLASH_MS = 260, TRAIL = 22, PAST_WALL_S = 1.5, SEATS_Y = 4;
  // ?streak=4 starts a round that many homers into a streak, to see the fire without earning it. Such a round sets no record.
  const given = Math.max(0, Math.floor(Number(query.get('streak')) || 0));
  let round = Derby.start(), broke = [], slot = strongest, timer = 0, shook = null, trail = [];
  outs.innerHTML = '<i></i>'.repeat(Derby.OUTS);

  // Where a homer would have come down with no stands in the way: the distance broadcasts give.
  // 0 for every other swing.
  const feetOf = (play, contact) => {
    if (play?.scoring !== 'home_run') return 0;
    const { contact_at, velocity, spin } = contact.state;
    return Math.round(TL.Flight.predict(contact_at, velocity, 12, spin).distance * Derby.FEET_PER_M);
  };
  // Is the ball in the air on fire: lit before this pitch, or by this homer, from contact on.
  const burning = () => Derby.lit(round) || (game.phase === 'play' && !!game.play.embers);
  function cancel() { clearTimeout(timer); timer = 0; }
  // The next pitch comes by itself, unless something is open over the field.
  function queue() {
    cancel();
    timer = setTimeout(() => {
      if (mode !== 'derby' || menu.open || game.phase !== 'review' || Derby.over(round)) return;
      if (playerCards.open || standings.open || document.hidden) return queue();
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
    end.hidden = !derbyMode.finished;
    if (end.hidden) return;
    const cell = (name, value, label) => `<div class="${broke.includes(name) ? 'record' : ''}"><strong>${value}</strong><span class="micro">${label}</span></div>`;
    end.innerHTML = `<span class="micro">${broke.includes('feet') ? 'New record' : 'Final'}</span><strong class="total">${round.feet.toLocaleString('en-US')}<small>feet</small></strong>
      <div class="cells">${cell('homers', round.homers, 'Homers')}${cell('longest', round.longest, 'Longest')}${cell('best', round.best, 'Best streak')}</div>
      ${standings.place({ ...DerbyRounds.ME, ...round })}`;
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
    get board() { return standings; },
    showBoard,
    cancel,
    start() {
      cancel();
      round = Derby.start(given); broke = []; shook = null; trail = [];
      order.up = slot;
    },
    // Another man takes the round, from its start.
    send(next) { slot = next; newGame(); nextAtBat(true); },
    // A ball in play: a lit one leaves faster, and a round shows no more of an out than its first touch (caught, or down).
    struck(swing, number) {
      const { contact } = swing;
      if (Derby.lit(round)) {
        contact.state.velocity = contact.state.velocity.mul(Derby.FIRE_EXIT);
        contact.exit_mph *= Derby.FIRE_EXIT;
      }
      const play = simulatePlay(contact, number);
      // The homer that lights the ball carries the embers it throws off the bat; no other play has any.
      play.embers = Derby.lights(round, feetOf(play, contact)) ? makeEmbers(number) : null;
      if (play.scoring === 'home_run') flyOn(play, contact.state.spin);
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
      const { swing, play, pitch } = game;
      const feet = feetOf(play, swing?.contact), lights = Derby.lights(round, feet), ended = round.streak;
      if (swing) round = Derby.swing(round, feet);
      const label = swing?.contact.contact ? contactLabel(swing.contact) : '';
      const text = !swing ? (pitch.inZone ? 'Let it go' : 'Good take, outside the zone')
        : feet ? `Gone! ${feet} feet${lights ? '. The ball is on fire!' : ''}`
        : (swing.contact.contact ? play ? `Out, ${playOut(play)}` : 'Out, fouled off' : 'Out, swung through it') + (ended > 1 ? `. ${ended} in a row ends` : '');
      game.result = { text, quality: label, terminal: Derby.over(round) };
      if (Derby.over(round) && !given) {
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
      const { feet, homers, best } = book.records;
      return [button, 'Your record', `${feet.toLocaleString('en-US')} feet`, `${homers} HR · ${best} in a row`];
    },
    paint,
    // Over the field: the fire on a lit ball, and the flash and the embers at the bat as a homer lights it.
    draw(now = performance.now()) {
      const flying = game.phase === 'flight' || game.phase === 'play' || game.phase === 'windup';
      if (flying && baseball.visible && burning()) {
        if (game.phase === 'play') {
          const { play } = game, t = play.now ?? play.t_contact;
          trail = Array.from({ length: TRAIL }, (_, i) => t - (TRAIL - 1 - i) * .022).filter(s => s >= play.t_contact).map(s => fromTL(play.sample(s).ball));
        } else {
          trail.push(baseball.position.clone());
          if (trail.length > TRAIL) trail.shift();
        }
        drawFire(trail, now);
      } else trail = [];
      if (game.phase === 'play' && game.play.embers) drawBurst(game.play);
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
  function playOut(play) {
    if (play.ruling === 'foul') return 'foul ball';
    // Where the ball came down or was caught: what the player just saw (struck cut the play there).
    const landed = Math.round(TL.Field.ground_distance(play.sample(play.t_end).ball) * Derby.FEET_PER_M);
    return `${BALL_TYPE_NAMES[play.ball_type]?.toLowerCase() ?? 'in the park'}${play.ball_type === 'ground_ball' ? '' : `, ${landed} feet`}`;
  }
  // One soft lick of fire.
  function glowAt(x, y, r, a) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(255,226,140,${a})`);
    glow.addColorStop(.4, `rgba(255,132,40,${a * .8})`);
    glow.addColorStop(1, 'rgba(190,30,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
  }
  function drawFire(points, now) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    points.forEach((at, i) => {
      if (!ahead(at)) return;
      const age = (points.length - 1 - i) / TRAIL, p = screen(at), flicker = 1 + .22 * sin(now / 31 + i * 2.1);
      const r = Math.min(60, Math.max(game.phase === 'play' ? 17 : 7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * age) * flicker;
      const lift = age * r * .9, x = p.x + age * 3 * sin(now / 47 + i), y = p.y - lift;
      glowAt(x, y, r, (1 - age) * .62);
    });
    ctx.restore();
  }
  function makeEmbers(number) {
    const random = seededRandom('embers|' + number);
    return Array.from({ length: 26 }, () => {
      const a = random() * 2 * PI, speed = 14 + 92 * random();
      return { x: cos(a) * speed, y: sin(a) * speed, r: 8 + 21 * random() ** 2, life: .45 + .55 * random() };
    });
  }
  // The flash and the embers where the bat met the ball, on the play's own clock.
  function drawBurst(play) {
    const s = play.now - play.t_contact, t = s * 1000, from = fromTL(play.sample(play.t_contact).ball);
    if (t > EMBER_MS) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (t < FLASH_MS && !menuMotion.matches) {
      ctx.fillStyle = `rgba(255,214,140,${.24 * (1 - t / FLASH_MS)})`;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
    }
    if (ahead(from)) {
      const at = screen(from), reach = 1 - Math.exp(-9 * s);
      for (const ember of play.embers) {
        const life = t / (EMBER_MS * ember.life);
        if (life >= 1) continue;
        const r = ember.r * (.55 + 1.1 * reach) * (1 - life * .6);
        glowAt(at.x + ember.x * reach, at.y + ember.y * reach - 46 * s * s, r, (1 - life) ** 1.5 * .7);
      }
    }
    ctx.restore();
  }
})();
