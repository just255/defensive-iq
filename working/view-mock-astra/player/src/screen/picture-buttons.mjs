// Buttons that show a small picture of a design with its name under it. A picture is painted when its button comes into sight, one at
// a time, and again only when a choice it was painted with has changed.
import { unchanged, watched } from '../index.mjs';
import { el } from './el.mjs';
import { emptyPicture, paintSmall } from './small-pictures.mjs';

// `items`: { label, data, choices }, where `choices(player)` is what the button puts on him. Gives { element, buttons, show(player) }.
export function pictureButtons(items, view, choose) {
  let player, timer;
  const pictures = items.map(({ label, data, choices }) => {
    const picture = emptyPicture(view);
    return { choices, picture, button: el('button', { type: 'button', className: 'chip pictured', data, onclick: () => choose(choices(player)) }, picture, el('span', { textContent: label })), seen: false, reads: null };
  });
  const designOf = ({ choices }) => ({ ...player, ...choices(player) });
  const next = () => pictures.find(one => one.seen && (!one.reads || !unchanged(one.reads, designOf(one))));
  function paintNext() {
    timer = undefined;
    const one = next();
    if (!one) return;
    one.reads = new Map();
    paintSmall(one.picture, view, watched(designOf(one), one.reads));
    one.picture.dataset.painted = Number(one.picture.dataset.painted ?? 0) + 1;
    soon();
  }
  const soon = () => { if (!timer && player && next()) timer = setTimeout(paintNext); };
  const sight = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) pictures.find(({ button }) => button === target).seen = isIntersecting;
    soon();
  });
  pictures.forEach(({ button }) => sight.observe(button));
  return { element: el('div', { className: 'chips three' }, ...pictures.map(({ button }) => button)), buttons: pictures.map(({ button }) => button), show(next) { player = next; soon(); } };
}
