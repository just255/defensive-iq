// The Gear tab: one piece of gear open at a time. Each has what he wears, its ready-made looks, and then its parts, folded away with
// one open at a time.
import { CHOICES, GEAR_ITEMS, GEAR_KINDS, chosen, inUse, lookOf } from '../index.mjs';
import { press, choiceRow, foldedChoice } from './choice-row.mjs';
import { el, stripes } from './el.mjs';
import { pictureButtons } from './picture-buttons.mjs';
import { viewOfLooks } from './small-pictures.mjs';

// Each look as a picture of it, or where its kind is all plain color, as stripes of its colors.
function lookButtons({ kind, looks, parts }, choose) {
  const view = viewOfLooks(kind), items = looks.map(({ label, choices }) => ({ label, choices: () => choices, data: { look: kind, value: label } }));
  const inColors = ({ label, choices, data }) => el('button', { type: 'button', className: 'chip team', data, onclick: () => choose(choices()) }, stripes(parts.map(({ key }) => chosen(choices(), key).color)), label);
  const { element, buttons, show } = view ? pictureButtons(items, view, choose) : (made => ({ element: el('div', { className: 'chips three' }, ...made), buttons: made, show() {} }))(items.map(inColors));
  return { element: el('section', { className: 'choice' }, el('h2', {}, 'Ready-made looks'), element),
    show(player) { const on = lookOf(player, { looks })?.label; buttons.forEach(button => press(button, button.dataset.value === on)); show(player); } };
}

// Its heading is a button that stays at the bottom edge of the panel while the parts are still below it, and brings them up.
function paintedParts(kind, choose) {
  const open = row => { rows.forEach(one => one.open(one === row)); row?.element.scrollIntoView({ block: 'start' }); };
  const rows = CHOICES.filter(({ key }) => kind.parts.some(part => part.key === key)).map(choice => foldedChoice(choice, choose, open)), list = el('div', { className: 'part-rows' }, ...rows.map(({ element }) => element));
  const heading = el('button', { type: 'button', className: 'fold', textContent: 'Each part', onclick: () => list.scrollIntoView({ block: 'start' }) });
  return { element: el('section', { className: 'parts' }, el('h2', {}, heading), list),
    show: player => rows.forEach(row => { row.show(player); row.element.hidden = !inUse(row.key, player); }) };
}

// Gear that he does not wear at bat as it is chosen here. The line stands in the group of the choice `of`, while `when(player)`, or always.
const NOT_AT_BAT = [
  { of: 'glove', words: 'Worn in the field, not at bat.' },
  { of: 'hat', words: 'At bat he always wears the helmet.' },
  { of: 'bat', words: 'At bat he carries a plain bat.', when: player => player.bat === 'none' },
];
function quietLines(item) {
  return NOT_AT_BAT.filter(({ of }) => CHOICES.find(({ key }) => key === of).item === item).map(({ words, when = () => true }) => {
    const element = el('p', { className: 'quiet', textContent: words });
    return { element, show: player => { element.hidden = !when(player); } };
  });
}

// `opened(item)` hears which piece of gear he opens; `item` is the one that is open.
export function gearTab(choose, opened) {
  const items = GEAR_ITEMS.map(({ item, label }) => {
    const kind = GEAR_KINDS.find(one => one.kind === item), worn = CHOICES.filter(choice => choice.item === item && !kind?.parts.some(({ key }) => key === choice.key));
    const parts = [...quietLines(item), ...worn.map(choice => choiceRow(choice, choose)), ...(kind ? [lookButtons(kind, choose), paintedParts(kind, choose)] : [])];
    return { item, parts, page: el('div', { data: { item } }, ...parts.map(({ element }) => element)),
      button: el('button', { type: 'button', textContent: label, data: { open: item }, onclick: () => { open(item); opened(item); } }) };
  });
  let now;
  const open = item => { now = item; items.forEach(one => { one.page.hidden = one.item !== item; press(one.button, one.item === item); }); };
  open(items[0].item);
  return { get item() { return now; }, elements: [el('div', { className: 'items' }, ...items.map(({ button }) => button)), ...items.map(({ page }) => page)],
    show: player => items.forEach(({ parts }) => parts.forEach(part => part.show(player))) };
}
