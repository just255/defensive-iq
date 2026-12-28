// The four tabs of controls. It shows the player it is given and tells `act` what was asked for; it decides nothing itself.
import { CHOICES, PRESETS, TEAMS, optionOf } from '../index.mjs';
import { choiceRow, press } from './choice-row.mjs';
import { el, stripes } from './el.mjs';
import { gearTab } from './gear-tab.mjs';
import { sizeRows } from './size-rows.mjs';

const TABS = [['body', 'Body'], ['head', 'Head'], ['gear', 'Gear'], ['colors', 'Colors']];

function presets(choose) {
  const buttons = PRESETS.map(({ value, label }) => el('button', { type: 'button', className: 'chip', textContent: label, data: { preset: value }, onclick: () => choose(value) }));
  return { element: el('section', { className: 'presets' }, ...buttons), show: player => buttons.forEach(button => press(button, button.dataset.preset === player.preset)) };
}

function teams(choose) {
  const buttons = TEAMS.map(({ label, colors }) => {
    return el('button', { type: 'button', className: 'chip team', onclick: () => choose(colors) }, stripes(['cap', 'jersey', 'trim'].map(key => optionOf(colors, key).color)), label);
  });
  return { element: el('section', { className: 'choice' }, el('h2', {}, 'Team sets'), el('div', { className: 'chips' }, ...buttons)),
    show: player => buttons.forEach((button, i) => press(button, Object.entries(TEAMS[i].colors).every(([key, value]) => player[key] === value))) };
}

// Gives open(tab), show(player), and findSlider(name), which opens the Body tab at one slider. `act.opened(tab, item)` hears of each other tab that is
// opened, and of each item in the Gear tab.
export function makePanel(tabs, pages, act) {
  const rows = tab => CHOICES.filter(choice => choice.tab === tab).map(choice => choiceRow(choice, act.choose));
  const sizes = sizeRows({ change: act.size, reset: act.resetSize }), gear = gearTab(act.choose, item => act.opened('gear', item)), top = presets(act.preset), sets = teams(act.choose), head = rows('head'), colors = rows('colors');
  const elements = parts => parts.map(({ element }) => element);
  const inside = { body: [top.element, ...sizes.elements], head: elements(head), gear: gear.elements, colors: elements([sets, ...colors]) };
  const shows = [top, sizes, gear, sets, ...head, ...colors];
  let now;
  const lay = name => {
    for (const button of tabs.children) button.setAttribute('aria-selected', button.dataset.tab === name);
    for (const page of pages.children) page.hidden = page.dataset.page !== name;
    now = name;
  };
  const open = name => { if (name !== now) { lay(name); act.opened(name, name === 'gear' ? gear.item : undefined); } };
  for (const [name, label] of TABS) {
    tabs.append(el('button', { type: 'button', role: 'tab', id: 'tab-' + name, textContent: label, data: { tab: name }, onclick: () => open(name) }));
    const page = el('div', { role: 'tabpanel', data: { page: name } }, ...inside[name]);
    page.setAttribute('aria-labelledby', 'tab-' + name);
    pages.append(page);
  }
  lay(TABS[0][0]);
  return { open, show: player => shows.forEach(part => part.show(player)), findSlider(name) { open('body'); sizes.find(name); } };
}
