// The sliders of the Body tab: the main ones in their groups, and the single muscles in a part that is closed until asked for.
import { SLIDER_GROUPS, presetValue, sizeOf } from '../index.mjs';
import { el } from './el.mjs';
import { sliderRow } from './slider-row.mjs';

const MARKED = 1600;   // milliseconds a slider stays marked after it was asked for

export function sizeRows({ change, reset }) {
  const rows = new Map(), marks = new Map();
  const list = ({ sliders }) => sliders.map(slider => { const row = sliderRow(slider, { change, reset }); rows.set(slider.name, row); return row.row; });
  const elements = SLIDER_GROUPS.map((group, i) => {
    if (!group.fine) return el('section', { className: 'sizes' }, el('h2', {}, group.title, i ? '' : el('small', { textContent: 'Double tap a slider to reset it' })), ...list(group));
    const inside = el('div', {}, el('p', { textContent: 'One muscle at a time, on top of the sliders above.' }), ...list(group));
    const button = el('button', { type: 'button', id: 'fine-tune', className: 'fold', textContent: group.title, onclick: () => open(inside.hidden) });
    const open = on => { inside.hidden = !on; button.setAttribute('aria-expanded', on); if (on) button.scrollIntoView({ block: 'start' }); };
    open(false);
    group.sliders.forEach(({ name }) => marks.set(name, () => open(true)));
    return el('section', { className: 'sizes fine' }, button, inside);
  });
  return {
    elements,
    show: player => rows.forEach((row, name) => row.show(sizeOf(player, name), presetValue(player.preset, name))),
    // Brings one slider into sight and marks it for a moment.
    find(name) {
      marks.get(name)?.();
      const { row } = rows.get(name);
      row.scrollIntoView({ block: 'center' });
      row.classList.add('found');
      setTimeout(() => row.classList.remove('found'), MARKED);
    },
  };
}
