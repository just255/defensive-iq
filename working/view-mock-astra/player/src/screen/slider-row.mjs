// One slider: its label, a track with a mark at the preset's own value, and the number. Two quick taps on it put it back.
import { STEP } from '../index.mjs';
import { el } from './el.mjs';

const TWICE = 350, STILL = 12;   // milliseconds between two taps, and pixels a tap may slip

export function sliderRow({ name, label, low, high }, { change, reset }) {
  const input = el('input', { type: 'range', id: 'size-' + name, min: low, max: high, step: STEP });
  const number = el('output', { htmlFor: input.id });
  const row = el('div', { className: 'size', title: 'Double tap to reset' }, el('label', { htmlFor: input.id, textContent: label }), el('div', { className: 'track' }, input), number);
  const share = value => (value - low) / (high - low);
  let shown, settledUntil = 0, start, lastTap = -Infinity;
  // After a double tap the browser may still report where the second tap landed; that is not a move.
  input.addEventListener('input', () => { if (performance.now() < settledUntil) input.value = shown; else change(name, Number(input.value)); });
  row.addEventListener('pointerdown', e => { start = { x: e.clientX, y: e.clientY }; });
  row.addEventListener('pointerup', e => {
    if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > STILL) { lastTap = -Infinity; return; }
    const twice = e.timeStamp - lastTap < TWICE;
    lastTap = twice ? -Infinity : e.timeStamp;
    if (!twice) return;
    settledUntil = performance.now() + TWICE;
    reset(name);
  });
  return { row, show(value, preset) {
    shown = value;
    input.value = value;
    number.textContent = value.toFixed(2);
    row.classList.toggle('changed', value !== preset);
    row.style.setProperty('--fill', share(value));
    row.style.setProperty('--preset', share(preset));
  } };
}
