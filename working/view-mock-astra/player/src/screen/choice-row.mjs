// The buttons of one choice: chips with words, swatches of its colors, or small pictures of its designs. Like every part of the panel it gives its `element` and
// `show(player)`, and tells `choose` what was asked for.
import { css, labelIn, withPart } from '../index.mjs';
import { el } from './el.mjs';
import { pictureButtons } from './picture-buttons.mjs';
import { viewOfPart } from './small-pictures.mjs';

export const press = (button, on) => button.setAttribute('aria-pressed', on);
const colorful = ({ options }) => options.every(({ value, color }) => color !== undefined || ['none', 'wood', 'same'].includes(value)) && options.some(({ color }) => color !== undefined);

export function choiceButtons(choice, choose) {
  const { key, options } = choice, swatches = colorful(choice), view = viewOfPart(key);
  const mark = (buttons, player) => buttons.forEach((button, i) => press(button, options[i].value === player[key]));
  if (view) {
    const made = pictureButtons(options.map(({ value, label }) => ({ label, data: { choice: key, value }, choices: player => withPart(player, key, value) })), view, choose);
    return { element: made.element, show(player) { mark(made.buttons, player); made.show(player); } };
  }
  const colors = [], buttons = options.map(option => {
    const color = option.color !== undefined, button = el('button', { type: 'button', className: color ? 'swatch' : 'chip', data: { choice: key, value: option.value }, onclick: () => choose({ [key]: option.value }) });
    if (color) { button.style.setProperty('--color', css(option.color)); colors.push({ button, color: option.label }); } else button.textContent = option.label;
    return button;
  });
  return { element: el('div', { className: swatches ? 'swatches' : options.length === 3 ? 'chips three' : 'chips' }, ...buttons), show(player) {
    mark(buttons, player);
    colors.forEach(({ button, color }) => { button.ariaLabel = `${labelIn(choice, player)}: ${color}`; });
  } };
}

// The same under its label, always open. Colors have no words on them, so the chosen one is named beside the label.
export function choiceRow(choice, choose) {
  const { element, show } = choiceButtons(choice, choose), name = el('b'), { key, label, options } = choice;
  return { element: el('section', { className: 'choice' }, el('h2', {}, label, name), element), show(player) {
    show(player);
    if (colorful(choice)) name.textContent = options.find(({ value }) => value === player[key]).label;
  } };
}

// The same folded away under its label, which can change with the rest of the design, and what is chosen. `opened(row)` hears when it is asked to open.
export function foldedChoice(choice, choose, opened) {
  const { element: buttons, show } = choiceButtons(choice, choose), place = el('span'), dot = el('i'), name = el('b'), { key, options } = choice;
  const head = el('button', { type: 'button', className: 'fold', data: { part: key }, onclick: () => opened(buttons.hidden ? row : null) }, place, dot, name);
  const row = { key, element: el('section', { className: 'folded' }, head, buttons), show(player) {
    const { label: value, color } = options.find(({ value }) => value === player[key]);
    show(player);
    place.textContent = labelIn(choice, player);
    name.textContent = value;
    dot.hidden = color === undefined;
    if (color !== undefined) dot.style.background = css(color);
  }, open(on) { buttons.hidden = !on; head.setAttribute('aria-expanded', on); } };
  row.open(false);
  return row;
}
