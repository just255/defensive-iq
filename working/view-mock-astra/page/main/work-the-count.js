function paintSlowKey(review, pitch, swing) {
  $('legend').hidden = !review;
  $('aim-readout').hidden = $('swing-key').hidden = !review || !swing;
  if (!review) return;
  $('legend').style.setProperty('--pitch-color', pitch.type.color);
  if (swing) $('aim-readout').textContent = `Aim ${swing.aimIn.toFixed(1)} in`;
}

function placeSlowKey(plate, tap) {
  $('legend').classList.toggle('high', [plate, tap].some(mark => mark && mark.y > viewHeight - 44));
}

// ---- Work the Count, the slow mode (bb-1578 to bb-1582) ----
// The same pitch, park and contact physics as Swing Away. The pitch nearly stops on its way in, and the player's picks,
// not a tap, make the swing.
const SLOW = {
  // PLACEHOLDERS until the owner has played it: how long the pitch waits, ms, and the share of its flight seen first.
  limitMs: { youth: 40000, '13u': 35000, hs: 30000, mlb: 25000 },
  seen: { youth: .6, '13u': .55, hs: .5, mlb: .5 },
  // The near-stop's speed, and how fast the clock eases into it and out of it, ms.
  creep: .002, easeMs: 90, speedUpMs: 160,
  // A frame longer than this (the page was in the background) does not use up the player's time, ms.
  longestFrameMs: 60,
  // PLACEHOLDERS: the timing each pick means, ms, and how far the spot on the ball can move the bat, as a share of the
  // oval's height. A middle pitch comes down 27 deg to left early, up the middle on time and 27 to right late
  // (TL.BattedBall.timing_spray).
  timingMs: { early: -30, middle: 0, late: 30 },
  ballReach: .5,
  // What the pitcher throws in a count is counted over this many of his pitches, and this many are drawn.
  scouted: 240, scoutedDots: 60
};
// What each at-bat is for, in turn, and what a result is worth in it. PLACEHOLDERS.
const SITUATIONS = [
  { when: '1st inning · leading off', goal: 'Get on base any way you can.', worth: { walk: 1, hits: [1, 1, 1, 1] } },
  { when: '9th inning · tie game · leading off', goal: 'One swing can win it. Look for a ball to drive.', worth: { walk: .6, hits: [.65, .85, .9, 1] } },
  { when: '8th inning · down three · nobody on', goal: 'You need baserunners. Make him throw strikes.', worth: { walk: 1, hits: [1, 1, 1, .9] } }
];
// The most each part of the 100-point score gives; a foul or a hard-hit out earns PARTIAL of the result's part.
const SCORE = { pitch: 25, location: 25, decision: 30, result: 20 }, PARTIAL = .4;
const slowMode = (() => {
  const deck = $('deck');
  const ballImage = ballFace.toDataURL();
  const CELL_W = PLATE_W / 3, CELL_H = (ZONE.top - ZONE.bottom) / 3;
  const fresh = () => ({ type: null, cells: new Set(), timing: 'middle', swing: 'normal', ball: 0, touched: false });
  // `stage`: "scout" before each pitch, then "live" through its review. `clock` belongs to the pitch in the air: `ms` its
  // slowed time since the release, `state` "in" before the near-stop, "pick" during it, "out" after it.
  let stage = 'scout', atBat = 0, scores = [], graded = null, picks = fresh(), clock = null, marking = null;

  const cellCenter = i => [(i % 3 - 1) * CELL_W, ZONE.top - (Math.floor(i / 3) + .5) * CELL_H];
  // The middle of the chosen cells; none chosen is the same as all of them (the owner).
  function aimPoint() {
    const cells = [...picks.cells].map(cellCenter), n = cells.length;
    if (!n) return v(...cellCenter(4), 0);
    return v(cells.reduce((sum, [x]) => sum + x, 0) / n, cells.reduce((sum, [, y]) => sum + y, 0) / n, 0);
  }
  const situation = () => fullGame.on ? fullGame.situation() : SITUATIONS[atBat % SITUATIONS.length];
  const waiting = () => clock?.state === 'pick';
  // The picks are open from the windup until the swing or the take.
  const choosing = () => !pitchWaiting() && stage === 'live' && (game.phase === 'windup' || game.phase === 'flight' && clock?.state !== 'out');

  // Real time since the release as the pitch sees it: full speed, nearly stopped while the player picks, full speed.
  function slowed(pitch, now) {
    clock ??= { last: now, ms: 0, rate: 1, state: 'in', left: SLOW.limitMs[levelInForce()] };
    const dt = clamp(now - clock.last, 0, SLOW.longestFrameMs);
    clock.last = now;
    if (clock.state === 'in' && clock.ms >= pitch.flightMs * pitch.stretch * SLOW.seen[levelInForce()] - SLOW.easeMs) {
      clock.state = 'pick';
      openSwing();
    }
    if (clock.state === 'pick') {
      clock.rate = Math.max(SLOW.creep, clock.rate * Math.exp(-dt / SLOW.easeMs));
      clock.left = Math.max(0, clock.left - dt);
      showTimeLeft();
      if (!clock.left) decide(picks.touched);
      // That swing found the game moved on by another tab, and the pitch is gone.
      if (!clock) return 0;
    } else if (clock.state === 'out') clock.rate = Math.min(1, clock.rate + dt / SLOW.speedUpMs);
    return clock.ms += dt * clock.rate;
  }

  // How long `type` would take to the plate, thrown as this pitch was.
  function flightOf(pitch, type) {
    const speed = pitch.speed / pitch.type.speedRatio * type.speedRatio;
    const path = TL.PitchPath.make('R', TL.PitchPath.kind_row(type.kind), speed, 1, plateTarget(pitch), toTL(pitch.release));
    return 1000 * path.time_at_z(TL.Field.FRONT_Z);
  }
  // The swing the picks make. `error`: the named pitch sets it, timed for that pitch, or for the middle of his fastest
  // and slowest with none named. It counts from this pitch's best moment. The timing pick shifts the swing clock. The spot on the ball lifts or drops the aim.
  function pickedSwing(pitch) {
    const flights = mound.arm.types.map(type => flightOf(pitch, type));
    const expected = picks.type ? flightOf(pitch, picks.type) : (Math.min(...flights) + Math.max(...flights)) / 2;
    const error = picks.type === pitch.type ? 0 : expected - pitch.flightMs;
    const meantMs = SLOW.timingMs[picks.timing], { type, share } = Hold.SWINGS[picks.swing];
    const point = aimPoint(), batOver = SLOW.ballReach * picks.ball;
    // Preserve the picker's existing vertical travel in metres: half the rated hitter's oval height radius.
    const rise = batOver ? batOver * TL.HitOval.of_hitter(TL.HitOval.hitter_of(BATTER)).ry : 0;
    const aim = rise ? v(point.x, point.y + rise, point.z) : point;
    return { ...judgeSwing(pitch, point, pitch.flightMs + pitch.bestMs + error + meantMs - CONTACT_POSE_MS,
      { tap: countedShare(pitch, point, share), slide: 1 / TIMING_STRICTNESS }, { type, meantMs, batOver }, aim), error };
  }
  // Swing with the picks, or take; the pitch speeds up again either way.
  function decide(swings) {
    if (pitchWaiting() || !waiting()) return;
    clock.state = 'out';
    if (swings) {
      startSwing(game.pitch, pickedSwing(game.pitch));
      if (fullGame.on) fullGame.saveAhead();
    }
    paint();
  }

  // What he throws in this count: the game's own pitcher, asked SLOW.scouted times after the pitches of this at-bat.
  function tendencies() {
    return scout([[game.balls, game.strikes]], SLOW.scouted, `scout${fullGame.on ? fullGame.number : game.pitchNumber}-`, game.kinds, game.outs, game.bases);
  }

  // A result's share of its part. In the full game the runs it brings in add to it.
  function resultShare(pitched) {
    const share = resultWorth(pitched);
    return fullGame.on ? ResultPoints.withRuns(share, fullGame.board()) : share;
  }
  function resultWorth({ swing, play, pitch, result }) {
    const { worth } = situation();
    if (!swing) return pitch.inZone ? 0 : result.terminal ? worth.walk : 1;
    const { kind, exit_mph } = swing.contact;
    if (kind === 'foul' || play?.ruling === 'foul') return PARTIAL;
    if (play?.hit) return worth.hits[play.bases - 1];
    return kind === 'in_play' && exit_mph >= HARD_HIT_MPH ? PARTIAL : 0;
  }
  // The pitch's score, as rows of [what, in words, points, most].
  function grade({ pitch, swing, result }) {
    const named = picks.type, name = pitch.type.name.toLowerCase(), aim = aimPoint(), at = pitch.crossing;
    const cellsOff = Math.hypot((aim.x - at.x) / CELL_W, (aim.y - at.y) / CELL_H), placed = picks.cells.size > 0;
    const off = swing ? `: ${Math.round(Math.abs(swing.error))} ms ${swing.error < 0 ? 'early' : 'late'}` : '';
    const rows = [
      ['Pitch', !named ? `No guess. It was a ${name}` : named === pitch.type ? `${pitch.type.name}. You were on it.`
        : `You said ${named.name.toLowerCase()}, it was a ${name}${off}`, named === pitch.type ? SCORE.pitch : 0, SCORE.pitch],
      // All of it within .6 of a cell, none from 2 cells away.
      // No cell picked calls the pitch outside the zone (bb-1701): all of it on a ball, none on a strike.
      ['Location', !placed ? `Called it outside${pitch.inZone ? ', it was a strike' : ''}` : cellsOff <= .6 ? 'Right there' : `Off by ${(aim.distanceTo(at) / IN).toFixed(0)} inches`,
        placed ? Math.round(SCORE.location * clamp(1 - (cellsOff - .6) / 1.4)) : pitch.inZone ? 0 : SCORE.location, SCORE.location],
      ['Decision', `${swing ? 'Swung at' : 'Took'} a ${pitch.inZone ? 'strike' : 'ball'}`, !!swing === pitch.inZone ? SCORE.decision : 0, SCORE.decision],
      ['Result', result.text + (result.quality ? ` (${result.quality})` : ''), Math.round(SCORE.result * resultShare(game)), SCORE.result]
    ];
    return { rows, total: rows.reduce((sum, [, , points]) => sum + points, 0) };
  }

  // ---- The panel under the field ----
  const sign = (action, label, attributes = '') => `<button class="action" data-do="${action}" ${attributes}><span>${label}</span></button>`;
  const chip = (group, value, label, small = '') => `<button class="chip" data-pick="${group}" data-value="${value}" aria-pressed="${value === (group === 'type' ? picks.type?.kind : picks[group])}">${label}${small && `<small>${small}</small>`}</button>`;
  const mph = type => `${Math.round(mound.arm.fastball * type.speedRatio)} mph`;
  const heat = ({ type, pitches }) => '<svg viewBox="-1.7 -1.6 3.4 3.2" aria-hidden="true"><rect x="-1" y="-1" width="2" height="2" fill="none" stroke="#f5f5eb" stroke-width=".06"/>' +
    pitches.slice(0, SLOW.scoutedDots).map(p => `<circle cx="${clamp(p.x, -1.55, 1.55).toFixed(2)}" cy="${clamp(p.y, -1.45, 1.45).toFixed(2)}" r=".15" fill="${type.color}" opacity=".42"/>`).join('') + '</svg>';
  const scoutPanel = () => `<div class="card"><span class="micro">${situation().when}</span><h2>${situation().goal}</h2></div>
    <div class="card"><span class="micro">${mound.arm.man ? `${mound.arm.man.name} · ${mound.arm.man.type} · ` : ''}at ${game.balls}–${game.strikes}</span><div class="arsenal">${tendencies().map(row =>
      `<div><b style="color:${row.type.color}">${row.type.name}</b>${heat(row)}<strong>${Math.round(100 * row.share)}%</strong> <span>${mph(row.type)}</span></div>`).join('')}</div></div>
    ${sign('step', 'Step into the box')}`;
  function scorePanel() {
    const over = game.result.terminal, average = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    return `<div class="card"><div class="total"><h2>${over ? `At-bat score ${average}` : 'This pitch'}</h2><strong>${graded.total} / 100</strong></div>
      <div class="score">${graded.rows.map(([what, words, points, most]) => `<span>${what}</span><em>${words}</em><b>${points}/${most}</b>`).join('')}</div></div>
      ${sign('step', !over ? 'Step out' : fullGame.on ? 'Go on' : 'Next at-bat')}`;
  }
  // The spot on the ball, -1 (its bottom) to 1 (its top): the pick's range, its words, and px on the drawn ball.
  const BALL_PX = 34, BALL_STEP = .25;
  const ballWord = spot => spot > .6 ? 'Chop it down' : spot > .2 ? 'Grounder' : spot >= -.2 ? 'Line drive' : spot >= -.75 ? 'Fly ball' : 'Way under';
  const PICK_TIP = 'Tap or drag the cells where you think it is going';
  function pickPanel() {
    const closed = waiting() ? '' : 'disabled';
    const tip = waiting() ? PICK_TIP : choosing() ? 'Start picking. Watch it out of his hand'
      : game.phase === 'play' ? contactLabel(game.swing.contact) : game.swing ? 'Swinging' : 'Taking';
    return `<p class="tip">${tip}</p><div class="clock"><i></i></div><div class="picks" ${choosing() ? '' : 'inert'}>
      <div class="row kinds">${mound.arm.types.map(type => chip('type', type.kind, type.name, mph(type))).join('')}</div>
      <div class="mid"><div><span class="label aim">Aim on the ball</span><svg class="big-ball" viewBox="-50 -50 100 100" role="slider" tabindex="0" aria-label="Where to hit the ball" aria-valuemin="-100" aria-valuemax="100">
        <image href="${ballImage}" x="-46" y="-46" width="92" height="92"/>
        <g class="bat-line" fill="none" stroke="#1f8f63" stroke-linecap="round"><path d="M-7 -12L0 -19L7 -12M-7 12L0 19L7 12" stroke-width="4" stroke-linejoin="round"/><path d="M-48 0H48" stroke-width="5"/><circle r="6" fill="#1f8f63" stroke="#fff" stroke-width="2"/></g></svg>
        <p class="ball-word"></p></div>
      <div class="stack"><div><span class="label">Timing</span><div class="row">${chip('timing', 'early', 'Early', 'pull')}${chip('timing', 'middle', 'On time', 'center')}${chip('timing', 'late', 'Late', 'other way')}</div></div>
        <div><span class="label">Swing</span><div class="row">${battingChips('swing', Hold.SWINGS, picks.swing)}</div></div></div></div>
      <div class="row">${sign('take', 'Take', closed)}${sign('swing', 'Swing', closed)}</div></div>`;
  }
  function paint() {
    const picking = stage === 'live' && !graded;
    if (fullGame.on) fullGameScreen.onField(picking && game.phase !== 'play');
    // Between his at-bats of a full game nobody scouts: the moment is not his.
    deck.innerHTML = stage === 'scout' ? fullGame.up ? scoutPanel() : '' : picking ? pickPanel() : scorePanel();
    if (!picking) return;
    showBall();
    if (clock) showTimeLeft();
  }
  function showBall() {
    const svg = deck.querySelector('.big-ball'), word = ballWord(picks.ball);
    deck.querySelector('.bat-line').setAttribute('transform', `translate(0 ${-BALL_PX * picks.ball})`);
    deck.querySelector('.ball-word').textContent = word;
    svg.setAttribute('aria-valuenow', Math.round(100 * picks.ball));
    svg.setAttribute('aria-valuetext', word);
  }
  function showTimeLeft() {
    const bar = deck.querySelector('.clock i'), left = clock.left / SLOW.limitMs[levelInForce()];
    bar.style.transform = `scaleX(${left})`;
    bar.classList.toggle('low', left < .3);
  }
  // The pitch has slowed: Swing and Take open. The panel is not rebuilt, so a drag on the ball goes on.
  function openSwing() {
    deck.querySelector('.tip').textContent = PICK_TIP;
    deck.querySelectorAll('[data-do]').forEach(button => { button.disabled = false; });
  }

  // The panel's one main button, and the space bar.
  function step() {
    if (pitchWaiting()) return;
    if (fullGameScreen.open) return fullGameScreen.step();
    if (waiting()) return decide(true);
    if (stage === 'live' && game.phase !== 'review') return;
    // He bats from the batting view, not from Look around.
    if (preset === 'L') selectCamera('A');
    if (stage === 'scout') {
      picks = fresh(); graded = clock = null; stage = 'live';
      startPitch();
    } else if (game.result.terminal && fullGame.on) fullGameScreen.show();
    else if (game.result.terminal) {
      atBat += 1;
      nextAtBat();
    } else {
      stage = 'scout';
      paint();
    }
  }
  function choose({ dataset: { pick, value } }) {
    picks[pick] = pick !== 'type' ? value : picks.type?.kind === value ? null : mound.arm.types.find(type => type.kind === value);
    picks.touched = true;
    const on = pick === 'type' ? picks.type?.kind : value;
    deck.querySelectorAll(`[data-pick=${pick}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.value === on));
  }
  deck.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.pick) choose(button);
    else if (button.dataset.do === 'step') step();
    else decide(button.dataset.do === 'swing');
  });
  function aimOnBall(spot) {
    picks.ball = clamp(spot, -1, 1);
    picks.touched = true;
    showBall();
  }
  function dragBall(event) {
    const svg = event.target.closest('.big-ball');
    if (pitchWaiting() || !svg || event.type === 'pointermove' && !event.buttons) return;
    if (event.type === 'pointerdown') svg.setPointerCapture(event.pointerId);
    const box = svg.getBoundingClientRect();
    aimOnBall(-((event.clientY - box.top) / box.height * 100 - 50) / BALL_PX);
  }
  deck.addEventListener('pointerdown', dragBall);
  deck.addEventListener('pointermove', dragBall);
  deck.addEventListener('keydown', event => {
    if (!event.target.matches('.big-ball') || !/^Arrow(Up|Down)$/.test(event.key)) return;
    event.preventDefault();
    aimOnBall(picks.ball + (event.key === 'ArrowUp' ? BALL_STEP : -BALL_STEP));
  });

  // ---- The cells on the zone ----
  // The cell under the finger; a little outside the zone still counts as its edge.
  function cellAt(event) {
    const point = platePoint(event), column = point.x / CELL_W + 1.5, row = (ZONE.top - point.y) / CELL_H;
    if ([column, row].some(n => n < -.3 || n > 3.3)) return -1;
    return clamp(Math.floor(row), 0, 2) * 3 + clamp(Math.floor(column), 0, 2);
  }
  function markCell(i) {
    if (i < 0) return;
    picks.cells[marking](i);
    picks.touched = true;
  }
  // The first cell touched says whether the drag adds cells or takes them away.
  function press(event) {
    if (!event.isPrimary || event.button !== 0 || !choosing()) return;
    const i = cellAt(event);
    if (i < 0) return;
    marking = picks.cells.has(i) ? 'delete' : 'add';
    canvas.setPointerCapture(event.pointerId);
    markCell(i);
  }
  canvas.addEventListener('pointermove', event => { if (event.isPrimary && marking && choosing()) markCell(cellAt(event)); });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, event => { if (event.isPrimary) marking = null; });
  // The cells on the plate plane: all of them while picking, the chosen ones again in the review.
  function draw() {
    const picking = choosing(), reviewing = game.phase === 'review' && graded;
    if (!picking && !reviewing) return;
    for (let i = 0; i < 9; i++) {
      const on = picks.cells.has(i);
      if (reviewing && !on) continue;
      const [x, y] = cellCenter(i), w = CELL_W / 2, h = CELL_H / 2;
      const corners = [[-w, h], [w, h], [w, -h], [-w, -h], [-w, h]].map(([dx, dy]) => v(x + dx, y + dy, 0));
      if (!corners.every(ahead)) continue;
      shape(ctx, corners.map(screen).map(p => [p.x, p.y]), on ? reviewing ? '#9edcb72e' : '#9edcb766' : '#0b141e26',
        on ? '#9edcb7' : '#f5f5eb8c', on ? 1.6 : 1);
    }
    if (!picking) return;
    const aim = screen(aimPoint());
    ellipse(ctx, aim.x, aim.y, 5, 5, TAP_COLOR, '#0c172a', 1.8);
  }
  return { slowed, draw, step, paint, press,
    shiftClock(waited) { if (clock) clock.last += waited; },
    // The pitch is over: score it.
    finish() {
      graded = grade(game);
      scores.push(graded.total);
      if (fullGame.on) fullGame.pitched(scores);
    },
    // The at-bat's points with the pitch as it stands on the field graded too, with the picks as they are.
    foresee: () => [...scores, grade(game).total],
    // The pitch did not count: back to the scouting panel at the same count.
    again() { stage = 'scout'; graded = clock = null; },
    // A new at-bat.
    reset() {
      stage = 'scout'; scores = fullGame.on ? [...fullGame.state.trip.scores] : []; graded = clock = marking = null; picks = fresh();
    } };
})();
