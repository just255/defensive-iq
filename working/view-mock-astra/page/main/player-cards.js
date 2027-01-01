const playerCards = (() => {
  const dialog = $('cards'), strip = { bat: $('batter-card'), pit: $('pitcher-card') };
  const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  const TABS = { 'First pitch': [[0, 0]], 'He’s ahead': [[0, 1], [0, 2], [1, 2]], 'He’s behind': [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1]], 'Full count': [[3, 2]] };
  const SCOUTED = 360, DOTS = 34;
  const K = 'K';
  // A miss is worth a note when it goes one way more often than this.
  const NOTED = .55;
  const { three, rates, POSITIONS, PLAYERS } = Lineup;
  // Which card is open, which side is up, the pitcher's tab, and whether the reset has been tapped once.
  let shown = null, back = false, tab = Object.keys(TABS)[0], sure = false;

  const cells = rows => rows.map(([value, label]) => `<div><strong>${value}</strong>${label}</div>`).join('');
  const table = (head, ...rows) => `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(row => `<tr>${row.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  const card = ({ kit, photo, no, role, name, vitals, key, rear }) => `<div class="flip ${back ? 'back' : ''}" style="--kit:${kit}"><div class="turn" role="button" tabindex="0" aria-label="${cardName(name)}. Flip the card">
    <div class="side front">${cardFace({ photo, no, role, name, mark: true, key: cells(key) })}</div>
    <div class="side rear"><div class="top"><span>${no}</span><div><h2 dir="auto">${cardName(name)}</h2><p>${vitals}</p></div></div>${rear}</div></div></div>`;

  function battingCard({ face, man, slot, all, label, current, editable }) {
    const rate = rates(all), now = rates(current);
    const set = (label, rating) => `<label class="rate set">${label}<input type="range" min="0" max="99" data-rating="${rating}" value="${man[rating]}"><output>${man[rating]}</output></label>`;
    const bar = (label, rating) => `<div class="rate">${label}<i style="--v:${man[rating]}%"></i><strong>${man[rating]}</strong></div>`;
    const share = r => [r.avg, r.obp, r.slg, r.ops].map(three), line = s => [s.ab, s.h, s.d, s.t, s.hr, s.rbi, s.r, s.bb, s.so];
    const ratings = Object.entries(Lineup.RATINGS).map(([rating, text]) => (editable ? set : bar)(text, rating));
    return card({ kit: CARD_KITS.bat, ...face,
      vitals: `${face.role} · Bats right · Batting ${ORDINALS[slot]}`,
      key: [[three(rate.avg), 'AVG'], [all.hr, 'HR'], [all.rbi, 'RBI'], [three(rate.ops), 'OPS']],
      rear: table(['', 'AVG', 'OBP', 'SLG', 'OPS'], ['Total', ...share(rate)], [label, ...share(now)]) +
        table(['', 'AB', 'H', '2B', '3B', 'HR', 'RBI', 'R', 'BB', K], ['Total', ...line(all)], [label, ...line(current)]) +
        `<div><h3>Ratings</h3>${ratings.join('')}${bar('Speed', 'speed')}${bar('Aggressive', 'aggressive')}</div>` });
  }

  function batter(i) {
    const man = game.counted ? manIn(i) : PLAYERS[i], { photo, no, pos, name, id } = man;
    return battingCard({ face: { photo, no, role: POSITIONS[pos], name }, man, slot: i,
      all: savedStats.line(id), label: 'Today', current: savedStats.today(id), editable: !game.counted }) +
      `<div class="order">${PLAYERS.map((p, n) => `<button data-n="${n}" aria-pressed="${n === i}" aria-label="${p.name}">${n + 1}<small>${p.pos}</small></button>`).join('')}</div>
      <div class="foot">${game.counted ? '' : `<button data-do="reset">${sure ? 'Tap again to reset' : 'Reset his stats'}</button>`}<button data-do="close">Back to the game</button></div>`;
  }

  // Where a pitch that misses usually goes: "His curveball misses low 8 times in 10".
  function missNote({ type, pitches }) {
    const missed = pitches.filter(p => !p.inZone), away = -TL.Field.batter_side(BATTER.bats);
    const ways = { high: p => p.y < -1, low: p => p.y > 1, away: p => p.x * away > 1, inside: p => p.x * away < -1 };
    const [way, n] = Object.entries(ways).map(([name, goes]) => [name, missed.filter(goes).length]).sort((a, b) => b[1] - a[1])[0];
    return missed.length && n / missed.length > NOTED ? `His ${type.name.toLowerCase()} misses ${way} ${Math.round(10 * n / missed.length)} times in 10` : '';
  }
  function pitcher() {
    const { man } = mound.arm, { season } = man, rows = scout(TABS[tab], SCOUTED, 'card'), thrown = rows.flatMap(row => row.pitches), { tally } = game;
    const innings = `${Math.floor(tally.outs / 3)}.${tally.outs % 3}`, strikes = thrown.filter(p => p.inZone).length / thrown.length;
    const spots = ({ type, pitches, share }) => `<div><b>${type.name}</b><svg viewBox="-1.7 -1.6 3.4 3.2" aria-hidden="true"><rect x="-.82" y="-1" width="1.64" height="2" fill="#fff8" stroke="#17242e" stroke-width=".05"/>${pitches.slice(0, DOTS).map(p =>
      `<circle cx="${(.82 * clamp(p.x, -1.9, 1.9)).toFixed(2)}" cy="${clamp(p.y, -1.48, 1.48).toFixed(2)}" r=".11" fill="${type.ink}" opacity=".72"/>`).join('')}</svg><strong>${Math.round(100 * share)}%</strong><span>${Math.round(man.fastball * type.speedRatio)} mph</span></div>`;
    const line = (what, s) => [what, s.ip, s.h, s.hr, s.r, s.bb, s.so], told = memoryInForce().tell();
    const notes = [`<b>His plan:</b> ${man.plan}`, `<b>Beat him:</b> ${man.beat}`, `In the strike zone ${Math.round(100 * strikes)}% of the time`,
      told && `<b>His book on you:</b> ${told}`, rows.map(missNote).find(Boolean)].filter(Boolean).slice(0, 4);
    return card({ kit: CARD_KITS.pit, photo: man.photo, no: man.no, role: `Pitcher · ${man.type}`, name: man.name, vitals: `${man.type} pitcher · Throws right · ${Math.round(man.fastball)} mph`,
      key: [[Math.round(man.fastball), 'MPH'], [season.era, 'ERA'], [season.so, K], [season.avg, 'AVG']],
      rear: table(['', 'IP', 'H', 'HR', 'R', 'BB', K], line('Season', season),
        line('Today', { ip: innings, h: tally.hits, hr: tally.homers, r: tally.runs, bb: tally.walks, so: tally.strikeouts })) +
        `<div><h3>Scouting report</h3><div class="tabs">${Object.keys(TABS).map(name => `<button data-tab="${name}" aria-pressed="${name === tab}">${name}</button>`).join('')}</div></div>
        <div class="arsenal">${rows.map(spots).join('')}</div><ul class="notes">${notes.map(note => `<li>${note}</li>`).join('')}</ul>` }) +
      '<div class="foot"><button data-do="close">Back to the game</button></div>';
  }
  function paint() {
    if (shown.board) {
      dialog.innerHTML = battingCard({ face: shown.face, man: SLUGGER, slot: GameDays.HIM,
        all: shown.total, label: `Day ${shown.day}`, current: shown.line, editable: false }) +
        '<div class="foot"><button data-do="close">Back to Pick a day</button></div>';
      dayPortrait.mount(dialog);
    } else dialog.innerHTML = shown === 'pit' ? pitcher() : batter(shown);
  }
  function open(which) {
    if (which === 'pit' && !mound.arm.man) return;
    shown = which;
    back = !!shown.board;
    sure = false;
    paint();
    dialog.showModal();
    // The board's card is a control of the menu: it drops an opening of the player's screen that is under way.
    if (shown.board) menuStep({ ...history.state, card: true });
    else history.pushState({ ...history.state, mode, card: true }, '');
  }
  function flip() {
    back = !back;
    dialog.querySelector('.flip').classList.toggle('back', back);
  }
  // The card's own way out is the phone's Back button, so either one takes the same step in the tab's history.
  const leave = () => history.back();
  const DO = {
    close: leave,
    reset() {
      if (game.counted) return;
      if (sure) savedStats.reset(PLAYERS[shown].id);
      sure = !sure;
      paint();
    }
  };
  // The derby's hitter has a sheet of his own.
  strip.bat.onclick = () => mode === 'derby' ? stepOut.show('out') : open(order.up);
  strip.pit.onclick = () => mode === 'derby' ? derbyMode.showBoard() : open('pit');
  dialog.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (event.target === dialog) leave();
    else if (button?.dataset.do) DO[button.dataset.do]();
    else if (button?.dataset.n) { shown = Number(button.dataset.n); sure = false; paint(); }
    else if (button?.dataset.tab) { tab = button.dataset.tab; paint(); }
    else if (event.target.closest('.turn') && !event.target.closest('.set')) flip();
  });
  dialog.addEventListener('keydown', event => {
    if (!event.target.matches('.turn') || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    flip();
  });
  dialog.addEventListener('input', ({ target }) => {
    if (game.counted) return;
    rateHitter(shown, target.dataset.rating, target.valueAsNumber);
    target.nextElementSibling.textContent = target.value;
  });
  return {
    get open() { return dialog.open; },
    openDay: open,
    close() {
      if (shown.board) dayPortrait.mount(shown.board);
      dialog.close();
      shown = null;
    },
    // The two cards on the field. They open between pitches.
    strip(busy) {
      const man = PLAYERS[order.up], line = savedStats.line(man.id);
      const put = (button, top, name, small) => {
        button.disabled = busy;
        [top, name, small].forEach((text, i) => { button.children[i].textContent = text; });
      };
      if (mode === 'derby') {
        put(strip.bat, 'At the plate', man.name, `Power ${man.power}`);
        put(...derbyMode.strip(strip.pit));
        return;
      }
      put(strip.bat, `Batting ${ORDINALS[order.up]}`, man.name, `${three(rates(line).avg)} · ${line.hr} HR · ${line.rbi} RBI`);
      const { man: foe, fastball } = mound.arm;
      put(strip.pit, foe ? `Pitching · ${foe.type}` : 'Pitching', foe?.name ?? 'Practice arm', `${Math.round(fastball)} mph · ${game.tally.strikeouts} ${K}`);
      if (!foe) strip.pit.disabled = true;
    }
  };
})();
