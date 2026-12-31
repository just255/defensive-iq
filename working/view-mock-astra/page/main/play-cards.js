// ---- What is written on and under the plays from above ----
// Markup from a state: no clock, and no press. `kind` is the step's, as playsFromAbove names them: "opening", "his", "sides", "play", "up", "stuck".
const playCards = (() => {
  const { AWAY, HOME } = GameRules;
  const NOTE = 'This game cannot go on: its story ran out.';
  // In the list's place before the first result: there is nothing to open yet.
  const NO_ROWS = '<div class="card feed"><small>Each play is listed here</small></div>';
  // A man of the sides card: his canvas in device px, and where he stands in it. The styles give its size on the screen.
  const MAN = { width: 150, height: 180, x: 72, y: 168, tall: 150 };

  // The three lines of a card: [small, large, last].
  function telling(kind) {
    const { state, day } = fullGame, { log } = state, { joined, brought, clutch } = fullGameScreen;
    if (kind === 'up') {
      const { turn, standing, stakes } = fullGame.words();
      return [turn, GameWords.moment(state.game), `${standing}. With a homer: <b>${stakes}</b>`];
    }
    if (kind === 'opening') return [`Day ${day}`, GameWords.PLACE, `Pitching for the ${GameDays.TEAMS[AWAY].name}: ${fullGame.pitcher().name}`];
    const changed = GameWords.changed(log, log.length - 1), { before, change, on, better } = changed;
    // This at-bat is over, so the state's turns count it.
    return [`${GameWords.turn(state.turn)} · ${changed.result}`, better ? `${before} <i>→</i> <b>${change}</b>` : `${before}. ${on || change}`,
      joined(brought(changed), clutch(ResultPoints.clutch(log.at(-1))))];
  }

  // The card over the picture, or nothing.
  function sides() {
    const { game, log } = fullGame.state, { inning, why, large } = GameWords.sidesCard(game, !log.length), [mark] = fullGameScreen.inningMark(game).split('</svg>');
    const man = (side, what, pose) => `<p class="${side === HOME ? 'his' : ''}"><canvas data-team="${side}" data-pose="${pose}" aria-hidden="true"></canvas><span><b>${GameDays.TEAMS[side].name}</b>${what}</span></p>`;
    return `<div class="half ${game.half === HOME ? 'mine' : ''}"><span class="micro">${mark}</svg>${inning}</span>${why && `<span class="micro">${why}</span>`}<h2>${large}</h2>
      <div class="sides">${man(game.half, 'at bat', 'bat')}${man(AWAY + HOME - game.half, 'in the field', 'ready')}</div></div>`;
  }
  function told(kind) {
    const [small, large, last] = telling(kind);
    return `<div class="half told"><span class="micro">${small}</span><h2>${large}</h2><p>${last}</p></div>`;
  }
  const card = kind => kind === 'sides' ? sides() : kind === 'opening' || kind === 'his' ? told(kind) : '';
  // Draws the men of the sides card in `box`, where its markup has just been put.
  function drawMen(box) {
    for (const sheet of box.querySelectorAll('canvas')) {
      const { team, pose } = sheet.dataset;
      Object.assign(sheet, { width: MAN.width, height: MAN.height });
      playMen.draw(sheet.getContext('2d', { willReadFrequently: true }), MAN.x, MAN.y, MAN.tall, { team: Number(team), pose, glove: pose === 'ready' });
    }
  }

  // The words at the foot of the picture: of a play, its result alone, once it is `told`. The men are named on the picture itself.
  function words(entry, isTold) {
    if (!isTold) return '';
    return `<div class="told ${entry.runs && entry.side === HOME ? 'good' : ''}"><h2>${entry.words}</h2></div>`;
  }
  const upWords = line => `<div class="you"><span class="since">${line}</span><h2>You’re up</h2></div>`;
  // Which side is his.
  const team = half => `<i></i>Your team ${half === HOME ? 'bats' : 'fields'}`;
  // The sign for the runs of `entry`; the score has a line of its own, so the runs beside it are not read as part of it.
  function runs(entry) {
    const { small, large, score, good } = GameWords.runSign(entry);
    return `<div class="sign ${good ? 'good' : ''}"><span class="micro">${small}</span><h2>${large}</h2><b>${score}</b></div>`;
  }

  // Under the picture: the short list of `rows`, and the buttons. With `isHeld` the plays cannot go on, so the buttons that would move them are disabled.
  function deck(kind, rows, isHeld) {
    const off = isHeld ? 'disabled' : '';
    const sign = label => fullGameScreen.sign('step', label, '', off);
    if (kind === 'stuck') return `<div class="card"><h2>${NOTE}</h2></div>${sign('Back to the days')}`;
    const list = rows.length ? `<button class="card feed" data-do="list" aria-label="The game so far">${gameSoFar.short(rows)}<em></em></button>` : NO_ROWS;
    if (kind !== 'up') return `${list}<button class="link" data-do="skip" ${off}>Skip to my at-bat</button>${sign('Skip play')}`;
    const [small, large, last] = telling(kind);
    return `<div class="card moment"><span class="micro">${small}</span><h2>${large}</h2><p>${last}</p></div>${list}${sign('Go bat')}`;
  }

  return { card, drawMen, words, upWords, team, runs, deck };
})();
