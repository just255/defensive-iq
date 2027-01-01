// The portrait stays while the two sets of numbers come and go around it.
const cornerCards = (() => {
  const { plate, all, fill, paint } = scorebug;
  const slim = () => innerWidth < 380;
  const armWidth = () => slim() ? 104 : 110, ARM_HEIGHT = 72;
  const statsWidth = () => slim() ? 54 : 62, statsHeight = rows => rows * 31 + 14;
  const contactWidth = () => slim() ? 121 : 138, contactHeight = rows => rows * 20 + 14;
  const TAB = { w: 64, h: 19, inset: 8 };
  const tab = `<span class="bat-tab" style="width:${TAB.w}px;height:${TAB.h}px;--inset:${TAB.inset}px">AT BAT</span>`;
  function place(batter) {
    const right = batter.side === GameRules.HOME;
    return { right, photo: right && batter.slot !== undefined && !GameWords.isHis(batter) };
  }
  // Reserve the tallest set of numbers for the whole play, even before the result comes in.
  function corners(frame, sideways, replay) {
    const { left, width } = $(replay ? 'swing-batter' : 'play-batter').getBoundingClientRect();
    const edge = Math.min(left, innerWidth - left - width);
    const box = (x, w, h) => ({ x: x - 2, y: frame.top - h - 2, w: w + 4 });
    const piece = (right, w, h, inset = 0) => box(right ? innerWidth - edge - inset - w : edge + inset, w, h);
    const { x, w, h } = scorebug.above(frame.width, sideways, replay);
    const board = [box(frame.left, frame.width, 0), box(frame.left + x, w, h)];
    return batter => {
      const { right, photo } = replay ? { right: false, photo: true } : place(batter);
      const pitcher = replay ? piece(true, contactWidth(), contactHeight(4)) : piece(!right, armWidth(), ARM_HEIGHT);
      if (!photo) return [piece(right, armWidth(), ARM_HEIGHT + TAB.h), pitcher, ...board];
      // On a narrow phone the tab reaches just past the portrait.
      const face = piece(right, replay ? width : Math.max(width, TAB.inset + TAB.w), width * 7 / 5 + (replay ? 0 : TAB.h));
      const numbers = piece(right, statsWidth(), statsHeight(replay ? 3 : 2), width);
      return [face, numbers, pitcher, ...board];
    };
  }
  const board = (w, h, face = 'deep', cut = 8) => { const d = plate(0, 0, w, h - 3, all(cut)); return `<g transform="translate(0 3)">${fill(d, '#3a2819')}</g>` + fill(d, paint('rim')) + fill(plate(2, 2, w - 4, h - 7, all(cut - .8)), '#0a1a1c') + fill(plate(2.8, 2.8, w - 5.6, h - 8.6, all(cut - 1.2)), paint(face)) + `<path d="M${cut + 3} 4H${w - cut - 3}" stroke="#fff" stroke-opacity=".22"/>`; };
  function panel(w, h, html, good = false) {
    return `<div class="numbers${good ? ' good' : ''}" style="width:${w}px;height:${h}px">
      <svg width="${w}" height="${h}" aria-hidden="true">${board(w, h)}</svg>${html}</div>`;
  }
  function portrait(slot, badge = '') {
    const man = Lineup.PLAYERS[slot], name = Lineup.lastName(man);
    return `<div class="front" style="--kit:${CARD_KITS.bat}" aria-label="${man.name}, ${Lineup.POSITIONS[man.pos]}">
      ${cardFace({ photo: man.photo, no: man.no, role: man.pos, name })}${badge}</div>`;
  }
  function stats({ h, ab, hr, bb }, good, season) {
    const cell = (value, label) => `<span><b>${value}</b>${label}</span>`;
    const today = cell(`${h}-${ab}`, 'Today');
    const rows = season ? [cell(Lineup.three(season.avg), 'AVG'), `<span class="two">${cell(season.stats.hr, 'HR')}${cell(season.stats.rbi, 'RBI')}</span>`, today]
      : [today, hr ? cell(hr, 'HR today') : bb ? cell(bb, 'BB today') : ''].filter(Boolean);
    return panel(statsWidth() + 12, statsHeight(rows.length), `<div class="rows">${rows.join('')}</div>`, good);
  }
  const speed = mph => Math.round(mph) + ' mph';
  function facing({ tag, no = '', name, line = '', kit, badge = '' }) {
    return panel(armWidth(), ARM_HEIGHT, `<div class="arm" style="--kit:${kit}"><u>${tag}</u><i>${no}</i>
      <b dir="auto"><span>${cardName(name)}</span></b><span>${line}</span></div>${badge}`);
  }
  function pitcher(man) {
    return facing({ tag: 'RHP', no: man.no, name: Lineup.lastName(man), kit: CARD_KITS.pit,
      line: `${Staff.KINDS['four-seam'].name} avg ${Math.round(man.fastball)}` });
  }
  function contact({ feet, exitMph, timing, pitch }, good) {
    const row = (label, value) => `<span>${label}<b>${value}</b></span>`;
    const list = feet === undefined ? [] : [row('Distance', Math.round(feet) + ' ft'), row('Exit velo', speed(exitMph))];
    list.push(row('Timing', timing ? fullGameScreen.capital(timing) : 'Taken'), row(Staff.KINDS[pitch.kind].name, speed(pitch.mph)));
    return panel(contactWidth(), contactHeight(list.length), `<div class="rows">${list.join('')}</div>`, good);
  }
  return { corners, place, tab, portrait, stats, facing, pitcher, contact };
})();
