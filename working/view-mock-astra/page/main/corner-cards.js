// The portrait stays while the two sets of numbers come and go around it.
const cornerCards = (() => {
  const { plate, all, fill, paint } = scorebug;
  const board = (w, h, face = 'deep', cut = 8) => { const d = plate(0, 0, w, h - 3, all(cut)); return `<g transform="translate(0 3)">${fill(d, '#3a2819')}</g>` + fill(d, paint('rim')) + fill(plate(2, 2, w - 4, h - 7, all(cut - .8)), '#0a1a1c') + fill(plate(2.8, 2.8, w - 5.6, h - 8.6, all(cut - 1.2)), paint(face)) + `<path d="M${cut + 3} 4H${w - cut - 3}" stroke="#fff" stroke-opacity=".22"/>`; };
  function panel(w, h, html, good = false) {
    return `<div class="numbers${good ? ' good' : ''}" style="width:${w}px;height:${h}px">
      <svg width="${w}" height="${h}" aria-hidden="true">${board(w, h)}</svg>${html}</div>`;
  }
  function portrait(slot) {
    const man = Lineup.PLAYERS[slot], name = Lineup.lastName(man);
    return `<div class="front" style="--kit:${CARD_KITS.bat}" aria-label="${man.name}, ${Lineup.POSITIONS[man.pos]}">
      ${cardFace({ photo: man.photo, no: man.no, role: man.pos, name })}</div>`;
  }
  function stats(bat, told, good, slim) {
    const { avg, stats, before, after } = bat, { h, ab, hr, bb } = (told ? after : before).today;
    const cell = (value, label) => `<span><b>${value}</b>${label}</span>`;
    const today = cell(`${h}-${ab}`, 'Today');
    const rows = told ? [today, hr ? cell(hr, 'HR today') : bb ? cell(bb, 'BB today') : ''].filter(Boolean)
      : [cell(Lineup.three(avg), 'AVG'), `<span class="two">${cell(stats.hr, 'HR')}${cell(stats.rbi, 'RBI')}</span>`, today];
    return panel((slim ? 54 : 62) + 12, rows.length * 31 + 14, `<div class="rows">${rows.join('')}</div>`, good);
  }
  const speed = mph => Math.round(mph) + ' mph';
  function facing(man, slim) {
    return panel(slim ? 104 : 110, 72, `<div class="arm" style="--kit:${CARD_KITS.pit}"><u>RHP</u><i>${man.no}</i>
      <b>${Lineup.lastName(man)}</b>${Staff.KINDS['four-seam'].name} avg ${Math.round(man.fastball)}</div>`);
  }
  function contact({ feet, exitMph, timing, pitch }, good, slim) {
    const row = (label, value) => `<span>${label}<b>${value}</b></span>`;
    const list = feet === undefined ? [] : [row('Distance', Math.round(feet) + ' ft'), row('Exit velo', speed(exitMph))];
    list.push(row('Timing', timing ? fullGameScreen.capital(timing) : 'Taken'), row(Staff.KINDS[pitch.kind].name, speed(pitch.mph)));
    return panel(slim ? 121 : 138, list.length * 20 + 14, `<div class="rows">${list.join('')}</div>`, good);
  }
  return { portrait, stats, facing, contact };
})();
