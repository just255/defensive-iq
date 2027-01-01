// ---- What is written on and under the plays from above ----
// Markup from a state: no clock, and no press. `kind` is the step's, as playsFromAbove names them: "opening", "his", "sides", "play", "up", "stuck".
const playCards = (() => {
  const { AWAY, HOME } = GameRules;
  const NOTE = 'This game cannot go on: its story ran out.';
  // A man of the sides card: his canvas in device px, and where he stands in it. The styles give its size on the screen.
  const MAN = { width: 150, height: 180, x: 72, y: 168, tall: 150 };

  // The three lines of a card: [small, large, last].
  function telling(kind) {
    const { state, day } = fullGame, { log } = state, { joined, brought, clutch } = fullGameScreen;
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

  function sign(kind, entry, news) {
    if (kind === 'up') {
      const { stakes } = fullGame.words();
      return resultSign('You’re up', GameWords.moment(fullGame.state.game), false, `${GameWords.WITH_HR}: ${stakes}`);
    }
    if (!entry) return '';
    const name = PlayNames.batter(entry.side, entry.slot);
    let detail = name;
    if (news) {
      const { large, score } = GameWords.runSign(entry);
      detail = large + (/\d$/.test(large) ? ', ' : ' ') + score;
    }
    return resultSign(GameWords.playWords(entry), detail, entry.play.homer);
  }

  function deck(kind, any, held) {
    const note = kind === 'stuck' ? `<div class="card"><h2>${NOTE}</h2></div>` : '';
    return note + scorebug.gameBar(kind, any, held);
  }
  return { card, drawMen, sign, deck };
})();
