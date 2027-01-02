// Swing Away's menu and the last look at a counted game. A preview names a date too: Start checks it again.
const swingScreen = (() => {
  const picker = $('swing-picker'), preview = $('swing-preview'), end = $('swing-end');
  const { sign, write } = fullGameScreen;
  const R = 'R', H = 'H', HR = 'HR';
  const step = ({ date, length }) => ({ mode: 'live', counted: true, date, length });
  const colors = { homer: '#ffd07a', hit: '#9af0c2', out: '#e6ece8' };
  let shown, current;

  function line({ runsByInning, runs }) {
    const numbers = runsByInning.map((_, i) => `<th>${i + 1}</th>`).join('');
    const cells = runsByInning.map(n => `<td${n ? ' class="hit"' : ''}>${n}</td>`).join('');
    return `<table class="line" aria-label="Runs by inning">
      <thead><tr><th>Inning</th>${numbers}<th class="r">${R}</th></tr></thead>
      <tbody><tr><td>${GameDays.TEAMS[GameRules.HOME].name}</td>${cells}<td class="r">${runs}</td></tr></tbody></table>`;
  }

  // An older game may have just the line score, or totals without any of the balls.
  function totals(saved, dots) {
    const { atBats, walks, strikeouts } = saved.tally ?? {}, { hits, homers, longestFt } = saved;
    const have = Number.isSafeInteger, full = dots !== undefined;
    const cell = (value, label) => full ? `<div><b>${value}</b><span>${label}</span></div>` : `<span><b>${value}</b> ${label}</span>`;
    const count = (n, word) => have(n) ? cell(n, word) : '';
    const cells = [
      full && have(hits) && have(atBats) ? cell(`${hits} of ${atBats}`, H) : count(atBats, 'AB') + count(hits, H),
      count(homers, HR), count(walks, 'BB'), count(strikeouts, 'K')
    ];
    if (!full) return `<div class="nums">${cells.join('')}</div>`;
    if (homers === 0 || homers > 0 && have(longestFt)) cells.push(cell(homers ? `${longestFt} ft` : 'None', `Longest ${HR}`));
    if (dots.length || SwingAtBats.covers(saved)) {
      const hardest = dots.reduce((mph, ball) => Math.max(mph, ball.exitMph), 0);
      cells.push(cell(dots.length ? `${Math.round(hardest)} mph` : 'None', 'Max exit velo'));
    }
    return cells.some(Boolean) ? `<div class="totals card">${cells.join('')}</div>` : '';
  }

  const played = saved => saved && saved.status !== 'underway';
  function choice(length, { games, date }) {
    const saved = games[date]?.[length], day = saved && SwingDay.result(saved);
    const score = day && swingTotal(day.runs, 'run');
    if (played(day)) return `<div class="attempt played" data-length="${length}">
      <div class="finish"><h3>${length} innings</h3><strong>${score}</strong></div>
      ${line(day)}
      <div class="foot">${totals(saved)}<button data-do="result" aria-label="Full game, ${length} innings">Full game ›</button></div>
    </div>`;
    return `<div class="attempt" data-length="${length}">
      <h3>${length} innings<span>${day ? 'Under way' : 'Ready'}</span></h3>
      ${day ? `<div class="progress"><strong>${score}</strong>${swingInning(day.inning)}</div>${sign('resume', 'Resume')}` : sign('preview', "Play today's game")}
    </div>`;
  }

  function look(date, length) {
    const { pitcherId } = SwingPlan.assignment(date, length);
    const arm = Staff.arm(Staff.PITCHERS.find(man => man.id === pitcherId));
    const pitches = arm.types.map(type => `<li style="--pitch:${type.color}">${type.name}<b>${Math.round(arm.fastball * type.speedRatio)} mph</b></li>`);
    write(preview, `<div class="brass"><div>
      <h2>${length} innings</h2>
      <div class="scout"><div><h3>Today's pitcher</h3>${cardFace({ ...arm.man, role: 'Throws right' })}</div>
        <div><h3>His pitches</h3><ul>${pitches.join('')}</ul></div></div>
      <div class="terms"><p><strong>One try today.</strong> Closing the game keeps your place. You can finish after midnight if you keep playing.</p>
        <p>Open it on another day and your runs so far count.</p>${sign('start', 'Start')}</div>
    </div></div>${sign('back', 'Back', 'plain')}`);
  }

  function show(state) {
    const title = $('swing-title');
    if (!title.firstChild) write(title, document.querySelector('.menu [data-group=swing] .cast-sign').outerHTML.replaceAll('swing-', 'daily-swing-'));
    const length = state?.preview;
    preview.hidden = !length;
    picker.hidden = $('swing-practice').hidden = !!length;
    $('menu').scrollTop = 0;
    if (length) return look(state.date, length);
    const book = SwingDaily.read();
    shown = book.date;
    const again = Object.values(book.games[shown] ?? {}).some(played) ? '<p class="again">New games tomorrow</p>' : '';
    write(picker, `<p>Score as many runs as you can. Only your team bats.</p>
      <div class="brass"><div><h2>Today's games</h2>${again}${SwingPlan.LENGTHS.map(n => choice(n, book)).join('')}</div></div>`);
    if (book.closed.length) {
      const saved = book.closed.at(-1);
      menuStep(step(saved));
      result(saved, book.games);
    }
  }
  function refresh() {
    if (history.state?.preview) return history.back();
    show();
  }
  picker.onclick = event => {
    const button = event.target.closest('[data-do]');
    if (!button || !menu.open || picker.hidden) return;
    const length = Number(button.closest('[data-length]').dataset.length);
    if (button.dataset.do === 'preview') {
      const state = { group: 'swing', date: shown, preview: length };
      menuStep(state);
      return show(state);
    }
    const { saved, games } = SwingDaily.resume(shown, length);
    if (!saved) return refresh();
    if (game.counted) return enterGame('live');
    menuStep(step(saved));
    result(saved, games);
  };
  preview.onclick = event => {
    const button = event.target.closest('[data-do]');
    if (!button || !menu.open || preview.hidden) return;
    if (button.dataset.do === 'back') return history.back();
    const { date, preview: length } = history.state;
    const started = SwingDaily.start(date, length);
    if (started) enterGame('live');
    else if (started === null) refresh();
  };

  function chart(g, lens, dots) {
    const home = lens.place(PlayTimeline.BASES[0]);
    const balls = dots.map(({ feet, degrees, kind }) => {
      const { x, z } = TL.Field.ground_point(degrees, feet * FT);
      return { ...lens.place([x, -z]), feet, kind };
    });
    g.save();
    // Draw every path first so even a short out near the plate stays visible.
    g.lineWidth = 2;
    g.globalAlpha = .85;
    for (const { x, y, feet, kind } of balls) {
      if (kind === 'out') continue;
      const rise = Math.min(90, feet * (kind === 'homer' ? .26 : .1));
      g.strokeStyle = colors[kind];
      g.beginPath();
      g.moveTo(home.x, home.y);
      g.quadraticCurveTo((x + home.x) / 2, (y + home.y) / 2 - rise, x, y);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (const { x, y, kind } of balls) {
      const out = kind === 'out';
      g.beginPath();
      g.arc(x, y, out ? 4.6 : 6.5, 0, 2 * Math.PI);
      g.fillStyle = out ? '#0008' : colors[kind];
      g.fill();
      g.lineWidth = out ? 2 : 1.6;
      g.strokeStyle = out ? colors.out : '#08120e';
      g.stroke();
    }
    g.restore();
  }

  function result(saved, games) {
    current = { saved, games };
    const day = SwingDay.result(saved), { length, inning, status, runs } = day, dots = SwingAtBats.dots(saved);
    const closed = status === 'closed', reached = closed && Number.isSafeInteger(inning) ? ` · ${swingInning(inning)}` : '';
    const key = dots.length ? `<div class="key"><span><b style="color:${colors.homer}">●</b> ${HR}</span><span><b style="color:${colors.hit}">●</b> hit</span><span>○ out</span></div>` : '';
    write($('swing-won'), `${key}<div class="won"><h2>${swingTotal(runs, 'run')}</h2><p>${closed ? 'Closed' : 'Final'} · ${length} innings${reached}</p></div>`);
    const watch = SwingAtBats.covers(saved) && saved.atBats.length ? sign('watch', 'Watch it back') : '';
    write($('swing-result'), `${line(day)}${totals(saved, dots)}
      <div class="card"><p>Best so far <strong>${swingTotal(SwingDay.best(games, length), 'run')}</strong></p>
      <p>Days played in a row <strong>${SwingDay.streak(games, length)}</strong></p></div>
      <div class="actions">${sign('done', 'Done', 'green')}${watch}</div>`);
    end.hidden = false;
    document.querySelector('main').inert = $('menu').inert = ui.action.disabled = true;
    // Borrow the same still park and resize handling as the full game's final.
    $('swing-park').append($('plays-from-above'));
    if (watch && history.state?.replay) return swingReplay.start(saved);
    playView.open();
    playView.draw({ chart: (g, lens) => chart(g, lens, dots), step: saved });
    end.querySelector('button').focus();
  }
  $('swing-result').onclick = event => {
    const action = event.target.closest('[data-do]')?.dataset.do;
    if (action === 'done') return toMenu();
    if (action === 'watch') {
      menuStep({ ...step(current.saved), replay: true });
      swingReplay.start(current.saved);
    }
  };
  // A step between the final and its replay belongs to this screen, even with the last pitch still behind it.
  function onHistory(state) {
    if (!current || !state?.counted || state.date !== current.saved.date || state.length !== current.saved.length) return false;
    swingReplay.stop();
    result(current.saved, current.games);
    return true;
  }
  function close() {
    current = null;
    swingReplay.stop();
    playView.close();
    $('overlay').after($('plays-from-above'));
    end.hidden = true;
    document.querySelector('main').inert = $('menu').inert = false;
  }
  return { show, step, result, onHistory, close };
})();
