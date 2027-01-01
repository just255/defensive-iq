const RESULT_COLORS = { green: '#9edcb7', white: '#f5f5eb', red: '#ff7a66' };
const RESULT_LIMITS = { soft: 60, hard: HARD_HIT_MPH, low: 0, greenLow: 8, greenHigh: 32, high: 50 };

function resultNumbers({ exit_mph, launch_deg }) {
  const speed = exit_mph.toFixed(1), angle = Math.round(launch_deg);
  const { soft, hard, low, greenLow, greenHigh, high } = RESULT_LIMITS;
  const speedColor = +speed >= hard ? 'green' : +speed >= soft ? 'white' : 'red';
  const angleColor = angle < low || angle > high ? 'red'
    : angle >= greenLow && angle <= greenHigh ? 'green' : 'white';
  return { speed, angle, speedColor: RESULT_COLORS[speedColor], angleColor: RESULT_COLORS[angleColor],
    barrel: barrel(exit_mph, launch_deg) };
}

function paintLaunchLine(degrees) {
  const a = degrees * PI / 180, x = 2.75, height = 18;
  const length = Math.min(18.5, 12 / Math.abs(sin(a))), rise = length * sin(a);
  const y = (height + rise) / 2, endX = x + length * cos(a), endY = y - rise;
  $('launch-ground').setAttribute('d', `M${x} ${y}H25`);
  $('launch-line').setAttribute('d', `M${x} ${y}L${endX} ${endY}`);
  $('launch-dot').setAttribute('cx', endX);
  $('launch-dot').setAttribute('cy', endY);
}

function paintNumbers(contact) {
  const numbers = $('result-numbers');
  numbers.hidden = !contact?.contact || !Number.isFinite(contact.exit_mph) || !Number.isFinite(contact.launch_deg);
  if (numbers.hidden) return;
  const { speed, angle, speedColor, angleColor, barrel: isBarrel } = resultNumbers(contact);
  const exit = $('exit-speed');
  exit.textContent = `${speed} mph`;
  exit.style.color = speedColor;
  exit.classList.toggle('barrel', isBarrel);
  $('launch').style.color = angleColor;
  $('launch-angle').textContent = `${angle}°`;
  paintLaunchLine(contact.launch_deg);
}

function paintTiming(swing) {
  const label = $('swing-type');
  $('timing').hidden = !swing;
  label.hidden = mode !== 'live' || !swing?.choice;
  const timing = $('timing-error');
  if (!swing) {
    timing.textContent = label.textContent = '';
    return;
  }
  const { timingMs, bestMs, choice, heldMs } = swing, onBar = ms => 100 * ms / (2 * TIMING_BAR_RANGE_MS);
  const ms = Math.round(Math.abs(timingMs));
  timing.textContent = ms === 0 ? '0 ms' : `${ms} ms ${timingMs < 0 ? 'early' : 'late'}`;
  // The bar's middle is the ball at the plate. Its green is the best moment, so it moves with the pitch; the mark is his swing.
  $('timing-marker').style.left = `${clamp(50 + onBar(bestMs + timingMs), 0, 100)}%`;
  $('timing-track').style.setProperty('--best', `${onBar(bestMs)}%`);
  label.textContent = label.hidden ? '' : Hold.SWINGS[choice].label + (heldMs === undefined ? '' : ` · ${Math.round(heldMs)} ms`);
}

function paintResultCard(review, hint, look, swingGuide) {
  $('feedback').hidden = !(review || hint);
  $('guide').hidden = !hint;
  if (hint) $('guide').innerHTML = look
    ? 'Drag to look around <span>·</span> pinch or wheel to zoom <span>·</span> A or B to bat'
    : fastballGuide(mound, pitchStretch(L, slow));
  const title = game.phase === 'review' ? game.result.text
    : game.phase === 'play' ? 'Ball in play' : look ? 'Explore the park' : swingGuide;
  const swing = review ? game.swing : null;
  paintNumbers(swing?.contact);
  const result = $('result'), distance = review && homerSign.distance;
  // Say both if the numbers still fit beside them. With the field sign up, it already spoke them.
  if (distance) {
    if (HOMER_SIGN_ENABLED) result.setAttribute('aria-hidden', 'true');
    result.textContent = `${title} · ${distance}`;
    if ($('result-numbers').getBoundingClientRect().top >= result.getBoundingClientRect().bottom) result.textContent = title;
  } else {
    result.removeAttribute('aria-hidden');
    if (result.textContent !== title) result.textContent = title;
  }
  paintTiming(swing);
}
