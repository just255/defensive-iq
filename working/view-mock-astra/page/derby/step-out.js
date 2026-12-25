// ---- The derby's hitter: picked and changed before a round, and out of the box during one ----
// One sheet in two places. 'before' covers the screen: after the menu's sign, and from Change hitter after the last out.
// 'out' comes up from the bottom while the pitcher waits. What each round counts for is Derby's and mode.js's.
const stepOut = (() => {
  const { PLAYERS, changed, lastName } = Lineup;
  const sheet = $('hitter-sheet'), button = $('step-out'), [title, hint] = button.querySelectorAll('b, small');
  const PITCHER_ROOM = 8;   // px between the waiting pitcher's feet and the sheet
  // `where`: null, 'before' or 'out'. `shown` is the man on the card. `askedOf` is the pitch after which he steps out.
  let where = null, shown = 0, askedOf = null;
  // Has the sheet a step of its own in the tab's history, the mode of the step under it (none when an address opened the game), and what a
  // button of the sheet wants done once the tab is back from its step.
  let ownStep = false, underMode, after = null;
  const isAsked = () => !!askedOf && askedOf === game.pitch && !derbyMode.over;

  // ---- What the sheet says ----
  const NOT_COUNTED = 'Changed ratings: won’t count for record or leaderboard';
  function say() {
    const man = PLAYERS[shown], other = where === 'out' && shown !== order.up;
    if (other) {
      const { feet, outs } = derbyMode.round;
      return ['warn', `<b>${lastName(man)} starts a new round.</b> Your ${feet.toLocaleString('en-US')} feet and ${outs} ${outs === 1 ? 'out' : 'outs'} go back to 0.${
        changed(man) ? ' It won’t count: his ratings are changed.' : ''}`];
    }
    if (changed(man)) return ['note', NOT_COUNTED];
    if (where === 'before') return ['', 'Pick your hitter'];
    return derbyMode.counts ? ['', 'Another hitter starts a new round'] : ['note', 'This round won’t count: his ratings were changed'];
  }
  const act = (what, text, plain = '') => `<button class="action ${plain}" data-do="${what}"><span>${text}</span></button>`;
  function heading() {
    if (where === 'out') return '<div class="top"><h1>Stepped out</h1><p class="waits"></p></div>';
    // The menu's own sign. Its colors are found by name, and a hidden menu's paint nothing, so this one has its own.
    const sign = document.querySelector('.menu [data-mode=derby] .cast-sign').outerHTML.replaceAll('derby-', 'sheet-derby-');
    return `<div class="top"><button class="back" data-do="back">‹ Back</button>${sign}</div>`;
  }
  function feet() {
    if (where === 'before') return act('start', 'Start');
    return shown === order.up ? act('in', 'Step back in') : act('keep', `Keep ${lastName(PLAYERS[order.up])}`, 'plain') + act('fresh', 'Start new round');
  }
  function refresh() {
    hitterCard.refresh(sheet, shown);
    const [look, words] = say(), line = sheet.querySelector('.say'), waits = sheet.querySelector('.waits');
    line.className = `say ${look}`;
    line.innerHTML = words;
    if (waits) waits.textContent = `The pitcher waits.${shown === order.up && derbyMode.counts ? ' Your round is kept.' : ''}`;
  }
  function draw() {
    sheet.className = `digits ${where}`;
    sheet.innerHTML = `<div class="box">${heading()}${hitterCard.html(shown, '<p class="say" role="status"></p>')}<div class="feet">${feet()}</div></div>`;
    refresh();
  }

  // ---- The waiting pitcher, over the sheet ----
  // Moves the picture up until his feet are just over the sheet's edge. Look around has its own view, and beside the sheet he needs no move.
  function lookOver() {
    camera.clearViewOffset();
    if (where === 'out' && preset !== 'L') {
      const { x, y } = screen(v(0, MOUND_H, -rubber)), field = canvas.getBoundingClientRect(), cover = sheet.getBoundingClientRect();
      const down = field.top + y + PITCHER_ROOM - cover.top, across = field.left + x;
      if (down > 0 && across > cover.left && across < cover.right) camera.setViewOffset(viewWidth, viewHeight, 0, down, viewWidth, viewHeight);
    }
    render();
  }
  // The field's own size first: this hears of a new one before the page does.
  const resized = new ResizeObserver(() => { if (where) { resize(); lookOver(); } });

  // ---- In and out ----
  // 'before' from the menu's sign is the game's own step in the history. Every other way in adds one, for the phone's Back button.
  function show(place, step = place === 'out') {
    derbyMode.cancel();
    dropHold();
    // A round that is over has nobody to step out: it is time for the next one's hitter.
    where = derbyMode.over ? 'before' : place;
    shown = order.up;
    askedOf = after = null;
    ownStep = step;
    underMode = history.state?.mode;
    if (step) history.pushState({ mode, card: true }, '');
    draw();
    sheet.showModal();
    sheet.querySelector('.feet .action').focus();
    document.body.dataset.hitter = where;
    syncPitchPause();
    if (where === 'out') {
      delivery.pose(0);
      baseball.visible = false;
    }
    updateUI();
    lookOver();
    resized.observe(sheet);
    resized.observe(canvas);
  }
  function close() {
    resized.disconnect();
    where = after = null;
    sheet.close();
    delete document.body.dataset.hitter;
    syncPitchPause();
    updateUI();
    lookOver();
  }
  // Every way off the sheet goes back over its own step first, and then does `next`.
  function leave(next) {
    if (!ownStep) {
      close();
      return next();
    }
    if (after) return;
    after = next;
    history.back();
  }
  // The tab went back to the step `state`: true when that was off the sheet's own step. The phone's Back alone steps back in.
  function onHistory(state) {
    if (!where) return false;
    const next = after ?? (where === 'out' ? startPitch : () => {}), own = ownStep && state?.mode === underMode;
    close();
    if (own) next();
    return own;
  }
  function begin() {
    derbyMode.send(shown);
    startPitch();
  }
  function pick(slot) {
    shown = slot;
    draw();
    sheet.querySelector(`[data-n="${slot}"]`).focus();
  }
  const DO = {
    back() { history.back(); },
    start() { leave(begin); },
    fresh() { leave(begin); },
    in() { leave(startPitch); },
    keep() { pick(order.up); },
    undo() { hitterCard.undo(shown); refresh(); }
  };
  hitterCard.listen(sheet, () => shown, refresh);
  sheet.addEventListener('click', ({ target }) => {
    const { do: what, n } = target.closest('button')?.dataset ?? {};
    if (what) DO[what]();
    else if (n) pick(Number(n));
  });
  sheet.addEventListener('cancel', event => { event.preventDefault(); history.back(); });
  // A browser may close a dialog without asking first: that is the same way out.
  sheet.addEventListener('close', () => { if (where) history.back(); });

  // ---- The button on the field ----
  // With a pitch coming he still gets his swing. Until the sheet opens, the same button takes the step back.
  button.onclick = ({ detail }) => {
    const pitching = ['windup', 'flight', 'play'].includes(game.phase), asked = isAsked();
    // After a mouse or a finger, Space is for the pitch again.
    if (detail > 0) button.blur();
    if (!pitching && !asked) return show('out');
    askedOf = asked ? null : game.pitch;
    updateUI();
  };
  $('change-hitter').onclick = () => show('before', true);
  function paint() {
    const asked = isAsked();
    button.hidden = mode !== 'derby' || !!where || derbyMode.finished;
    button.classList.toggle('asked', asked);
    title.textContent = asked ? 'Stepping out after this pitch' : 'Step out';
    hint.textContent = asked ? 'Tap to stay' : '';
  }
  return { get open() { return !!where; }, get asked() { return isAsked(); }, show, paint, onHistory };
})();
