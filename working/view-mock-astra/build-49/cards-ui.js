// ---- The lineup at the plate, and the players' cards (bb-1619 to bb-1627) ----
// The nine bat in turn in Swing Away. Work the Count has one batter, the slugger. `pinned` is a proof's own batter.
const SLUGGER = { ...BATTER };
const order = { up: 0, done: false, pinned: null };
const savedStats = (() => {
  // Reading localStorage itself throws where a browser blocks it; then nothing is kept after the page closes.
  let storage;
  try { storage = localStorage; } catch (error) {
    console.warn(`The lineup's stats: not saved on this device (${error.message})`);
    storage = { getItem: () => null, setItem() {} };
  }
  return Lineup.book(storage);
})();
// The man in slot `slot` of the bases: a hitter's place in the order, in Swing Away.
const manIn = slot => order.pinned ?? (mode === 'live' ? Lineup.PLAYERS[slot] : SLUGGER);
const batterSlot = () => mode === 'live' ? order.up : TL.PlayCount.RUNNER;
function seatBatter() {
  const { contact, timing, power, speed, aggressive } = manIn(batterSlot());
  Object.assign(BATTER, { contact, timing, power, speed, aggressive });
}
// The men in a play, by the name it knows them by: the batter and whoever is on each base.
function menInPlay() {
  const men = { batter: manIn(batterSlot()) };
  for (const base of TL.Bases.occupied(game.bases)) men[TL.Regulation.WHO[base]] = manIn(game.bases[base - 1]);
  return men;
}
// A finished at-bat goes into the batter's line, and each run into the line of the man who scored it.
function creditAtBat() {
  const { result, play, scored } = game;
  if (mode !== 'live' || !result.terminal) return;
  order.done = true;
  if (order.pinned) return;
  savedStats.add(Lineup.PLAYERS[order.up].id, Lineup.credit({ ...result, play, runs: scored.length }));
  for (const slot of scored) savedStats.add(Lineup.PLAYERS[slot].id, { r: 1 });
}

// What he throws at each of `counts`, `n` pitches in all, by pitch type.
function scout(counts, n, key, kinds = [], outs = 0, bases = TL.Regulation.EMPTY_BASES) {
  const thrown = counts.flatMap(([balls, strikes]) => Array.from({ length: Math.round(n / counts.length) }, (_, i) =>
    makePitch(balls, strikes, `${key}${balls}${strikes}-${i}`, kinds, outs, bases)));
  return PITCH_TYPES.map(type => {
    const pitches = thrown.filter(pitch => pitch.type === type);
    return { type, pitches, share: pitches.length / thrown.length };
  });
}

const playerCards = (() => {
  const dialog = $('cards'), strip = { bat: $('batter-card'), pit: $('pitcher-card') };
  const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  const TABS = { 'First pitch': [[0, 0]], 'He’s ahead': [[0, 1], [0, 2], [1, 2]], 'He’s behind': [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1]], 'Full count': [[3, 2]] };
  // The ink of each pitch on the card's paper, in PITCH_TYPES' order.
  const INKS = ['#b3261e', '#1d7a4f', '#1f5fae'];
  const KITS = { bat: '#6f2030', pit: '#175443' };
  const SCOUTED = 360, DOTS = 34;
  // A miss is worth a note when it goes one way more often than this.
  const NOTED = .55;
  const { three, rates, POSITIONS, PLAYERS, PITCHER } = Lineup;
  // Which card is open, which side is up, the pitcher's tab, and whether the reset has been tapped once.
  let shown = null, back = false, tab = Object.keys(TABS)[0], sure = false;

  const cells = rows => rows.map(([value, label]) => `<div><strong>${value}</strong>${label}</div>`).join('');
  const table = (head, ...rows) => `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(row => `<tr>${row.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  const card = ({ kit, photo, no, role, name, vitals, key, rear }) => `<div class="flip ${back ? 'back' : ''}" style="--kit:${kit}"><div class="turn" role="button" tabindex="0" aria-label="${name}. Flip the card">
    <div class="side front"><div class="shot" style="background-image:url(cards/${photo}.jpg)"><svg class="mark" viewBox="8 8 486 204" aria-hidden="true"><use href="#logo"/></svg><span class="no">${no}</span>
      <div class="name"><span class="role">${role}</span><h2>${name}</h2><div class="key">${cells(key)}</div></div></div></div>
    <div class="side rear"><div class="top"><span>${no}</span><div><h2>${name}</h2><p>${vitals}</p></div></div>${rear}</div></div></div>`;

  function batter(i) {
    const man = PLAYERS[i], all = savedStats.line(man.id), today = savedStats.today(man.id), rate = rates(all), now = rates(today);
    const set = (label, rating) => `<label class="rate set">${label}<input type="range" min="0" max="99" data-rating="${rating}" value="${man[rating]}"><output>${man[rating]}</output></label>`;
    const bar = (label, rating) => `<div class="rate">${label}<i style="--v:${man[rating]}%"></i><strong>${man[rating]}</strong></div>`;
    const share = r => [r.avg, r.obp, r.slg, r.ops].map(three), line = s => [s.ab, s.h, s.d, s.t, s.hr, s.rbi, s.r, s.bb, s.so];
    return card({ kit: KITS.bat, photo: man.photo, no: man.no, role: POSITIONS[man.pos], name: man.name,
      vitals: `${POSITIONS[man.pos]} · Bats right · Batting ${ORDINALS[i]}`,
      key: [[three(rate.avg), 'AVG'], [all.hr, 'HR'], [all.rbi, 'RBI'], [three(rate.ops), 'OPS']],
      rear: table(['', 'AVG', 'OBP', 'SLG', 'OPS'], ['Total', ...share(rate)], ['Today', ...share(now)]) +
        table(['', 'AB', 'H', '2B', '3B', 'HR', 'RBI', 'R', 'BB', 'SO'], ['Total', ...line(all)], ['Today', ...line(today)]) +
        `<div><h3>Ratings</h3>${set('Contact', 'contact')}${set('Timing', 'timing')}${bar('Power', 'power')}${bar('Speed', 'speed')}${bar('Aggressive', 'aggressive')}</div>` }) +
      `<div class="order">${PLAYERS.map((p, n) => `<button data-n="${n}" aria-pressed="${n === i}" aria-label="${p.name}">${n + 1}<small>${p.pos}</small></button>`).join('')}</div>
      <div class="foot"><button data-do="reset">${sure ? 'Tap again to reset' : 'Reset his stats'}</button><button data-do="close">Back to the game</button></div>`;
  }

  // Where a pitch that misses usually goes: "His curveball misses low 8 times in 10".
  function missNote({ type, pitches }) {
    const missed = pitches.filter(p => !p.inZone), away = -TL.Field.batter_side(BATTER.bats);
    const ways = { high: p => p.y < -1, low: p => p.y > 1, away: p => p.x * away > 1, inside: p => p.x * away < -1 };
    const [way, n] = Object.entries(ways).map(([name, goes]) => [name, missed.filter(goes).length]).sort((a, b) => b[1] - a[1])[0];
    return missed.length && n / missed.length > NOTED ? `His ${type.name.toLowerCase()} misses ${way} ${Math.round(10 * n / missed.length)} times in 10` : '';
  }
  function pitcher() {
    const rows = scout(TABS[tab], SCOUTED, 'card'), thrown = rows.flatMap(row => row.pitches), { tally } = game;
    const innings = `${Math.floor(tally.outs / 3)}.${tally.outs % 3}`, strikes = thrown.filter(p => p.inZone).length / thrown.length;
    const spots = ({ type, pitches, share }, n) => `<div><b>${type.name}</b><svg viewBox="-1.7 -1.6 3.4 3.2" aria-hidden="true"><rect x="-.82" y="-1" width="1.64" height="2" fill="#fff8" stroke="#17242e" stroke-width=".05"/>${pitches.slice(0, DOTS).map(p =>
      `<circle cx="${(.82 * clamp(p.x, -1.9, 1.9)).toFixed(2)}" cy="${clamp(p.y, -1.48, 1.48).toFixed(2)}" r=".11" fill="${INKS[n]}" opacity=".72"/>`).join('')}</svg><strong>${Math.round(100 * share)}%</strong><span>${Math.round(FASTBALL_MPH * type.speedRatio)} mph</span></div>`;
    return card({ kit: KITS.pit, photo: PITCHER.photo, no: PITCHER.no, role: 'Pitcher', name: PITCHER.name, vitals: 'Throws right',
      key: [[Math.round(FASTBALL_MPH), 'MPH'], [innings, 'IP'], [tally.strikeouts, 'SO'], [tally.runs, 'Runs']],
      rear: table(['', 'IP', 'H', 'HR', 'R', 'BB', 'SO'], ['Today', innings, tally.hits, tally.homers, tally.runs, tally.walks, tally.strikeouts]) +
        `<div><h3>Scouting report</h3><div class="tabs">${Object.keys(TABS).map(name => `<button data-tab="${name}" aria-pressed="${name === tab}">${name}</button>`).join('')}</div></div>
        <div class="arsenal">${rows.map(spots).join('')}</div><ul class="notes">${[`In the strike zone ${Math.round(100 * strikes)}% of the time`, ...rows.map(missNote)].filter(Boolean).map(note => `<li>${note}</li>`).join('')}</ul>` }) +
      '<div class="foot"><button data-do="close">Back to the game</button></div>';
  }
  function paint() {
    dialog.innerHTML = shown === 'pit' ? pitcher() : batter(shown);
  }
  function open(which) {
    shown = which;
    back = sure = false;
    paint();
    dialog.showModal();
    history.pushState({ mode, card: true }, '');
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
      if (sure) savedStats.reset(PLAYERS[shown].id);
      sure = !sure;
      paint();
    }
  };
  strip.bat.onclick = () => open(order.up);
  strip.pit.onclick = () => open('pit');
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
  // A rating counts from the next swing, for the man up now too, and until the page is refreshed (bb-1575).
  dialog.addEventListener('input', ({ target }) => {
    PLAYERS[shown][target.dataset.rating] = target.valueAsNumber;
    target.nextElementSibling.textContent = target.value;
    tested.tap = tested.slide = null;
    seatBatter();
  });
  return {
    get open() { return dialog.open; },
    close() { dialog.close(); },
    // The two names under the field. They open between pitches.
    strip(busy) {
      const man = PLAYERS[order.up], line = savedStats.line(man.id);
      const put = (button, top, name, small) => {
        button.disabled = busy;
        [top, name, small].forEach((text, i) => { button.children[i].textContent = text; });
      };
      put(strip.bat, `Batting ${ORDINALS[order.up]}`, man.name, `${three(rates(line).avg)} · ${line.hr} HR · ${line.rbi} RBI`);
      put(strip.pit, 'Pitching', PITCHER.name, `${Math.round(FASTBALL_MPH)} mph · ${game.tally.strikeouts} SO`);
    }
  };
})();
