// ==== SLOW MODE MOCK (bb-1578 to bb-1582) ====
// The real pitch, park and contact physics; the player's picks make the swing. Built by build-26/make.mjs.
const SLOW = {
  // How long the pitch waits, by level. Placeholders. The picks open earlier, at the windup.
  limitMs: { youth: 40000, "13u": 35000, hs: 30000, mlb: 25000 }, creep: .002, easeMs: 90, speedUpMs: 160,
  // The share of the flight seen before the near-stop: earlier at harder levels (bb-1578). Placeholders.
  at: { youth: .6, "13u": .55, hs: .5, mlb: .5 },
  prefMs: { early: -25, middle: 0, late: 25 },   // 25 ms = about 22 degrees toward the pull side or the other way
  // Bat speed change (mph), attack angle and the share of an aim miss that counts. Normal is the game's own; Power's
  // speed and angle are Tin League's; Contact and both shares are placeholders.
  power: { contact: { mph: -5, attack: 9, share: .75 }, normal: { mph: 0, attack: 9, share: 1 }, power: { mph: 4, attack: 13, share: 1.35 } }
};
const SITUATIONS = [
  { when: "1st inning · leading off", goal: "Get on base any way you can.", worth: { walk: 1, single: 1, double: 1, triple: 1, home_run: 1 } },
  { when: "9th inning · tie game · leading off", goal: "One swing can win it. Look for a ball to drive.", worth: { walk: .6, single: .65, double: .85, triple: .9, home_run: 1 } },
  { when: "8th inning · down three · nobody on", goal: "You need baserunners. Make him throw strikes.", worth: { walk: 1, single: 1, double: 1, triple: 1, home_run: .9 } }
];
const slowMode = (() => {
  const deck = $('deck');
  let stage = 'scout', atBat = 0, scores = [], picks, deadline = 0, painting = null, last = null;
  const fresh = () => ({ type: null, cells: new Set(), timing: 'middle', power: 'normal', ball: 0, touched: false });
  picks = fresh();
  const CELL_W = PLATE_W / 3, cellH = () => (L.zone[1] - L.zone[0]) / 3;
  const cellCenter = i => [(i % 3 - 1) * CELL_W, L.zone[1] - (Math.floor(i / 3) + .5) * cellH()];
  const aimPoint = () => {
    const cells = picks.cells.size ? [...picks.cells] : [4], sum = cells.map(cellCenter).reduce((a, c) => [a[0] + c[0], a[1] + c[1]], [0, 0]);
    return v(sum[0] / cells.length, sum[1] / cells.length, 0);
  };
  const ballWord = b => b > .6 ? 'Chop it down' : b > .2 ? 'Grounder' : b >= -.2 ? 'Line drive' : b >= -.75 ? 'Fly ball' : 'Way under';

  const limit = () => SLOW.limitMs[ui.level.value];
  // The picks are open from the windup until the swing or the take.
  const choosing = () => stage === 'live' && (game.phase === 'windup' || game.phase === 'flight' && game.pitch?.clk?.state !== 'out');

  // The pitch clock: full speed, then nearly stopped while the player picks, then full speed again.
  function clock(pitch, now) {
    const c = pitch.clk ??= { last: now, ms: 0, rate: 1, state: 'in' };
    const dt = Math.min(Math.max(0, now - c.last), 60);
    c.last = now;
    if (c.state === 'in' && c.ms >= pitch.flightMs * SLOW.at[ui.level.value] - SLOW.easeMs) {
      c.state = 'pick'; deadline = now + limit(); paint();
    }
    if (c.state === 'pick') {
      c.rate = Math.max(SLOW.creep, c.rate * Math.exp(-dt / SLOW.easeMs));
      const left = Math.max(0, (deadline - now) / limit()), bar = deck.querySelector('.clock i');
      if (bar) { bar.style.transform = `scaleX(${left})`; bar.classList.toggle('low', left < .3); }
      if (left === 0) decide(!picks.touched);
    } else if (c.state === 'out') c.rate = Math.min(1, c.rate + dt / SLOW.speedUpMs);
    return c.ms += dt * c.rate;
  }

  const flightOf = (pitch, type) => {
    const path = TL.PitchPath.make('R', TL.PitchPath.kind_row(type.kind), pitch.speed / pitch.type.speedRatio * type.speedRatio, 1,
      plateTarget(pitch, L), toTL(pitch.release));
    return 1000 * path.time_at_z(TL.Field.FRONT_Z);
  };
  // The swing the picks make. The named pitch sets the timing error; the preferred timing turns the ball without moving
  // the barrel off it, and the spot on the ball moves the bat over or under it.
  function swingFrom(pitch) {
    const flights = pitchesOf(L).map(t => flightOf(pitch, t));
    const expected = picks.type ? flightOf(pitch, picks.type) : (Math.min(...flights) + Math.max(...flights)) / 2;
    const error = picks.type === pitch.type ? 0 : expected - pitch.flightMs, pref = SLOW.prefMs[picks.timing];
    const how = SLOW.power[picks.power], normal = TL.Swing.TYPES[swingType(L)], key = `slow-${L.label}-${picks.power}`;
    TL.Swing.TYPES[key] = { ...normal, bat_mph: normal.bat_mph + how.mph, attack_deg: how.attack };
    const aim = aimPoint(), at = plateTarget(pitch, L), H = TL.HitOval, clampAim = H.clamp_to_reach;
    const swing = { type: key, aim: new TL.Vec2(aim.x, aim.y), zone: zoneOf(L), tap_scale: START_SCALES.tap * how.share, slide_scale: 1,
      click_t: (pitch.flightMs + error + pref) / 1000 - TL.Swing.swing_time(key) };
    const shape = TL.Contact.resolve(pitch.path, swing, batterFor(L)).oval.shape;
    H.clamp_to_reach = (p, z) => clampAim(p, z)
      .add(new TL.Vec2(H.slide(error / 1000) - H.slide((error + pref) / 1000), 0).rotated(shape.tilt))
      .add(new TL.Vec2(0, shape.ry * .5 * picks.ball).rotated(shape.tilt));
    let contact;
    try { contact = TL.Contact.resolve(pitch.path, swing, batterFor(L)); } finally { H.clamp_to_reach = clampAim; }
    return { point: aim, tapMs: pitch.flightMs + error + pref - CONTACT_POSE_MS, timingMs: error + pref, error, pref,
      aimIn: Math.hypot(aim.x - at.x, aim.y - at.y) / IN, contact };
  }
  function decide(take) {
    const pitch = game.pitch;
    if (pitch?.clk?.state !== 'pick') return;
    pitch.clk.state = 'out';
    if (!take) {
      game.swing = swingFrom(pitch);
      game.play = game.swing.contact.kind === 'in_play' ? simulatePlay(game.swing.contact, pitch.number) : null;
    }
    paint();
  }

  // What he throws in this count: the game's own pitcher, asked 240 times after the pitches of this at-bat.
  function tendencies() {
    const rows = new Map(pitchesOf(L).map(t => [t, []]));
    for (let i = 0; i < 240; i++) {
      const p = makePitch(L, game.balls, game.strikes, `scout${game.pitchNumber}-${i}`, game.kinds, game.outs);
      rows.get(p.type).push(p);
    }
    return [...rows].map(([type, list]) => ({ type, share: list.length / 240, list }));
  }
  const heat = (list, color) => `<svg viewBox="-1.7 -1.6 3.4 3.2" aria-hidden="true"><rect x="-1" y="-1" width="2" height="2" fill="none" stroke="#f5f5eb" stroke-width=".06"/>` +
    list.slice(0, 60).map(p => `<circle cx="${clamp(p.x, -1.55, 1.55).toFixed(2)}" cy="${clamp(p.y, -1.45, 1.45).toFixed(2)}" r=".15" fill="${color}" opacity=".42"/>`).join('') + '</svg>';

  function grade(pitch, swing) {
    const crossing = plateTarget(pitch, L), guess = picks.type === pitch.type, aim = aimPoint();
    const off = Math.hypot((aim.x - crossing.x) / CELL_W, (aim.y - crossing.y) / cellH()), near = clamp(1 - (off - .6) / 1.4);
    const t = game.result.text, hit = game.play?.hit && game.result.terminal, situation = SITUATIONS[atBat % SITUATIONS.length];
    const bases = hit ? ({ 1: 'single', 2: 'double', 3: 'triple', 4: 'home_run' }[game.play.bases] ?? game.play.scoring ?? 'single') : null;
    const worth = t === 'Walk' ? situation.worth.walk : hit ? situation.worth[bases] ?? .65 : t.startsWith('Ball') ? 1 : t.startsWith('Foul ball') ? .4
      : swing?.contact.kind === 'in_play' && swing.contact.exit_mph >= HARD_HIT_MPH ? .4 : 0;
    const good = !!swing === pitch.inZone, gap = swing ? Math.round(Math.abs(swing.error)) : 0;
    const rows = [
      ['Pitch', picks.type ? guess ? `${pitch.type.name}. You were on it.` : `You said ${picks.type.name.toLowerCase()}, it was a ${pitch.type.name.toLowerCase()}${swing ? `: ${gap} ms ${swing.error < 0 ? 'early' : 'late'}` : ''}`
        : `No guess. It was a ${pitch.type.name.toLowerCase()}`, guess ? 25 : 0, 25],
      ['Location', picks.cells.size ? off <= .6 ? 'Right there' : `Off by ${(Math.hypot(aim.x - crossing.x, aim.y - crossing.y) / IN).toFixed(0)} inches` : 'No guess', picks.cells.size ? Math.round(25 * near) : 0, 25],
      ['Decision', `${swing ? 'Swung at' : 'Took'} a ${pitch.inZone ? 'strike' : 'ball'}`, good ? 30 : 0, 30],
      ['Result', t + (game.result.quality ? ` (${game.result.quality})` : ''), Math.round(20 * worth), 20]
    ];
    return { rows, total: rows.reduce((s, r) => s + r[2], 0) };
  }

  const chip = (group, value, label, small, on) => `<button data-pick="${group}" data-value="${value}" aria-pressed="${on}">${label}${small ? `<small>${small}</small>` : ''}</button>`;
  function paint() {
    const { phase, pitch } = game, situation = SITUATIONS[atBat % SITUATIONS.length];
    if (stage === 'scout') {
      const rows = tendencies();
      deck.innerHTML = `<div class="card"><span class="micro">${situation.when}</span><h2>${situation.goal}</h2></div>
        <div class="card"><span class="micro">What he throws at ${game.balls}–${game.strikes}</span><div class="arsenal">${rows.map(r =>
          `<div><b style="color:${r.type.color}">${r.type.name}</b>${heat(r.list, r.type.color)}<strong>${Math.round(100 * r.share)}%</strong> <span>${Math.round(L.mph * r.type.speedRatio)} mph</span></div>`).join('')}</div></div>
        <button class="go" data-go>Step into the box</button>`;
    } else if (phase === 'review' && last) {
      const average = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      deck.innerHTML = `<div class="card"><div class="total"><h2>${game.result.terminal ? `At-bat score ${average}` : 'This pitch'}</h2><strong>${last.total} / 100</strong></div>
        <div class="score">${last.rows.map(([a, b, c, d]) => `<span>${a}</span><em style="font-style:normal">${b}</em><b>${c}/${d}</b>`).join('')}</div></div>
        <button class="go" data-go>${game.result.terminal ? 'Next at-bat' : 'Step out'}</button>`;
    } else {
      const open = pitch?.clk?.state === 'pick';
      const tip = open ? 'Tap or drag the cells where you think it is going' : choosing() ? 'Start picking. Watch it out of his hand' : phase === 'play' ? contactLabel(game.swing.contact) : game.swing ? 'Swinging' : 'Taking';
      deck.innerHTML = `<p class="tip">${tip}</p><div class="clock"><i></i></div><div class="picks" ${choosing() ? '' : 'inert'}>
        <div class="row">${pitchesOf(L).map(t => chip('type', t.kind, t.name, `${Math.round(L.mph * t.speedRatio)} mph`, picks.type === t)).join('')}</div>
        <div class="mid"><div><span class="label aim">Aim on the ball</span><svg class="big-ball" viewBox="-50 -50 100 100" role="slider" tabindex="0" aria-label="Where to hit the ball" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="${Math.round(100 * picks.ball)}" aria-valuetext="${ballWord(picks.ball)}">
          <circle r="46" fill="#fff6df" stroke="#0c172a" stroke-width="2"/><path d="M-33 -32Q-12 0 -33 32M33 -32Q12 0 33 32" fill="none" stroke="#b8442f" stroke-width="3" stroke-dasharray="4 3"/>
          <g id="bat-line" transform="translate(0 ${-34 * picks.ball})"><path d="M-7 -12L0 -19L7 -12M-7 12L0 19L7 12" fill="none" stroke="#1f8f63" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-48 0H48" stroke="#1f8f63" stroke-width="5" stroke-linecap="round"/><circle r="6" fill="#1f8f63" stroke="#fff" stroke-width="2"/></g></svg>
          <p class="ball-word">${ballWord(picks.ball)}</p></div>
        <div class="stack"><div><span class="label">Timing</span><div class="row">${chip('timing', 'early', 'Early', 'pull', picks.timing === 'early')}${chip('timing', 'middle', 'On time', 'middle', picks.timing === 'middle')}${chip('timing', 'late', 'Late', 'other way', picks.timing === 'late')}</div></div>
          <div><span class="label">Swing</span><div class="row">${chip('power', 'contact', 'Contact', '', picks.power === 'contact')}${chip('power', 'normal', 'Normal', '', picks.power === 'normal')}${chip('power', 'power', 'Power', '', picks.power === 'power')}</div></div></div></div>
        <div class="row"><button data-take ${open ? '' : 'disabled'} style="min-height:50px">Take</button><button class="go" data-swing ${open ? '' : 'disabled'} style="flex:2">Swing</button></div></div>`;
    }
  }
  function step() {
    if (stage === 'scout') { picks = fresh(); last = null; stage = 'live'; startPitch(); }
    else if (game.phase === 'review') {
      if (game.result.terminal) { atBat += 1; nextAtBat(); }
      else { stage = 'scout'; paint(); render(); }
    } else if (game.pitch?.clk?.state === 'pick') decide(false);
  }
  deck.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('go' in b.dataset) step();
    else if ('take' in b.dataset) decide(true);
    else if ('swing' in b.dataset) decide(false);
    else {
      const { pick, value } = b.dataset;
      picks[pick] = pick === 'type' ? (picks.type?.kind === value ? null : PITCH_TYPES.find(t => t.kind === value)) : value;
      picks.touched = true;
      deck.querySelectorAll(`[data-pick=${pick}]`).forEach(x => x.setAttribute('aria-pressed', pick === 'type' ? picks.type?.kind === x.dataset.value : x.dataset.value === value));
    }
  });
  const setBall = value => {
    picks.ball = clamp(value, -1, 1); picks.touched = true;
    deck.querySelector('#bat-line').setAttribute('transform', `translate(0 ${-34 * picks.ball})`);
    deck.querySelector('.ball-word').textContent = ballWord(picks.ball);
    const svg = deck.querySelector('.big-ball');
    svg.setAttribute('aria-valuenow', Math.round(100 * picks.ball)); svg.setAttribute('aria-valuetext', ballWord(picks.ball));
  };
  const ballDrag = e => {
    const svg = e.target.closest?.('.big-ball');
    if (!svg || (e.type === 'pointermove' && !e.buttons)) return;
    if (e.type === 'pointerdown') svg.setPointerCapture(e.pointerId);
    const box = svg.getBoundingClientRect();
    setBall(-((e.clientY - box.top) / box.height * 100 - 50) / 34);
  };
  deck.addEventListener('pointerdown', ballDrag); deck.addEventListener('pointermove', ballDrag);
  deck.addEventListener('keydown', e => { if (e.target.matches('.big-ball') && /Arrow(Up|Down)/.test(e.key)) { e.preventDefault(); setBall(picks.ball + (e.key === 'ArrowUp' ? .25 : -.25)); } });

  function cellAt(e) {
    const box = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera({ x: 2 * (e.clientX - box.left) / box.width - 1, y: 1 - 2 * (e.clientY - box.top) / box.height }, camera);
    const p = ray.ray.at(-ray.ray.origin.z / ray.ray.direction.z, v());
    const c = p.x / CELL_W + 1.5, r = (L.zone[1] - p.y) / cellH();
    if (c < -.3 || c > 3.3 || r < -.3 || r > 3.3) return -1;
    return clamp(Math.floor(r), 0, 2) * 3 + clamp(Math.floor(c), 0, 2);
  }
  canvas.addEventListener('pointerdown', e => {
    if (!choosing()) return;
    const i = cellAt(e);
    if (i < 0) return;
    painting = !picks.cells.has(i); canvas.setPointerCapture(e.pointerId); put1(i);
  });
  canvas.addEventListener('pointermove', e => { if (painting !== null) { const i = cellAt(e); if (i >= 0) put1(i); } });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { painting = null; });
  function put1(i) { picks.cells[painting ? 'add' : 'delete'](i); picks.touched = true; }

  // The cells on the plate plane: while picking, and the chosen ones again in the review.
  function draw() {
    const picking = choosing(), review = game.phase === 'review' && last;
    if (!picking && !(review && picks.cells.size)) return;
    for (let i = 0; i < 9; i++) {
      const on = picks.cells.has(i);
      if (review && !on) continue;
      const [x, y] = cellCenter(i), w = CELL_W / 2, h = cellH() / 2;
      const quad = [[-w, h], [w, h], [w, -h], [-w, -h], [-w, h]].map(([a, b]) => { const s = screen(v(x + a, y + b, 0)); return [s.x, s.y]; });
      shape(ctx, quad, on ? (review ? '#9edcb72e' : '#9edcb766') : '#0b141e26', on ? '#9edcb7' : '#f5f5eb8c', on ? 1.6 : 1);
    }
    if (picking) { const a = screen(aimPoint()); ellipse(ctx, a.x, a.y, 5, 5, TAP_COLOR, '#0c172a', 1.8); }
  }
  return { clock, draw, step, paint, finish() { last = grade(game.pitch, game.swing); scores.push(last.total); }, reset() { stage = 'scout'; scores = []; last = null; picks = fresh(); },
    get picks() { return picks; } };
})();
{
  const baseUI = updateUI, baseNext = nextAtBat, baseFinish = finishPitch;
  updateUI = () => { baseUI(); slowMode.paint(); };
  finishPitch = () => { baseFinish(); slowMode.finish(); slowMode.paint(); };
  nextAtBat = () => { slowMode.reset(); baseNext(); };
  advance = slowMode.step;
  if (query.has("probe")) window.slowProbe = { game, slowMode, camera, screen, plateTarget: p => plateTarget(p, L), v };
}
// ==== END SLOW MODE MOCK ====
