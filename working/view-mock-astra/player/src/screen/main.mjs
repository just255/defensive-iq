// The screen where a player is made. Holds the one player there is, and passes every change of him to the stage and the panel. The page that opens
// this document has `playerScreen`: only text goes in and out of it, and nothing is saved here. The history of the browser is the page's too.
import { DEFAULT_LOOK, fromText, makeAssembler, presetValue, sizeOf, toText, withPreset, withSize } from '../index.mjs';
import { makeBoxes } from './boxes.mjs';
import { makeMore } from './more.mjs';
import { makeNameBox } from './name-box.mjs';
import { makeNote } from './note.mjs';
import { makeNumbersBox } from './numbers-box.mjs';
import { makePanel } from './panel.mjs';
import { randomPlayer } from './random-player.mjs';
import { makeStage } from './stage.mjs';
import { makeTabViews } from './tab-views.mjs';
import { makeTitle } from './title.mjs';

const $ = id => document.getElementById(id);
const BARE = { catcher: 'off', bat: 'none', batting: 'off', glove: 'none' };   // in the Muscles view nothing covers him
const HATLESS = { hat: 'none' };   // while he picks his hair, in the picture alone
const viewButtons = () => document.querySelector('.views');
let player, assemble, stage, panel, note, boxes, muscles = false, onHair = false, frame = 0, left = false;

function rebuild() {
  frame = 0;
  stage.show(player, assemble({ ...player, ...(muscles && BARE), ...(onHair && HATLESS) }), muscles ? name => sizeOf(player, name) : undefined);
}
// A slider can report many times between two pictures; he is built once for each picture.
const rebuildSoon = () => { if (!frame && !left) frame = requestAnimationFrame(rebuild); };
// `hair` when it was the Hair row that changed him.
function set(next, hair = false) {
  player = next;
  onHair = hair;
  panel.show(player);
  rebuildSoon();
}
const replace = (next, text) => { const before = player; set(next); note.show(text, () => set(before)); };

function makeParts() {
  const views = [...document.querySelectorAll('[data-view]')], markView = view => views.forEach(button => button.setAttribute('aria-pressed', button.dataset.view === view));
  assemble = makeAssembler();
  stage = makeStage($('player'), $('muscle-names'), { left: document.querySelector('h1'), right: viewButtons() }, view => { markView(view); tabViews.changed(); }, name => panel.findSlider(name));
  const tabViews = makeTabViews(stage.angle);
  panel = makePanel($('tabs'), $('pages'), {
    choose: values => set({ ...player, ...values }, 'hair' in values),
    size: (name, value) => set(withSize(player, name, value)),
    resetSize: name => set(withSize(player, name, presetValue(player.preset, name))),
    preset: preset => Object.keys(player.sizes).length ? replace(withPreset(player, preset), 'The sliders start over at this preset.') : set(withPreset(player, preset)),
    opened(tab, item) {
      if (onHair) { onHair = false; rebuildSoon(); }
      if (!muscles) tabViews.opened(tab, item);   // there the view is his alone
    },
  });
  note = makeNote($('note'), $('note-text'), $('undo'));
  for (const button of views) button.onclick = () => stage.angle.show(button.dataset.view);
  markView(stage.angle.view);
}

// `who`: his { name, number } as the page gave them; `host`: the page, as start() got it.
function connectButtons(who, host) {
  boxes = makeBoxes(host);
  const numbers = makeNumbersBox($('numbers'), boxes, { say: note.show, use: (read, unread) => replace(read, unread.length ? 'Could not read: ' + unread.join('; ') : 'That player is on.') });
  makeMore($('more-box'), $('more'), boxes, { copy: () => numbers.copy(toText(player)), paste: numbers.paste });
  const nameBox = makeNameBox($('name-box'), boxes, { who: () => who, done: typed => { who = host.change(typed); title.show(who); } });
  const title = makeTitle($('title'), document.querySelector('.stage'), nameBox.open);
  title.show(who);
  $('muscles').onclick = () => {
    if (!muscles) panel.open('body');   // where their sliders are, and first, so that he is back from a view of one part
    muscles = !muscles;
    $('muscles').setAttribute('aria-pressed', muscles);
    rebuildSoon();
  };
  $('random').onclick = () => replace(randomPlayer(), 'A new player.');
  $('reset').onclick = () => replace(DEFAULT_LOOK, 'Back to the start.');
  $('done').onclick = () => host.back();
}

window.playerScreen = {
  // Shows the player of `host.look`, a text made by toText(), who has `host.name` and `host.number`, '' for none. `host` also has what the screen asks of the
  // page: change({ name, number }) saves what was typed and answers the two as they stand, step(box) asks for a step of the history for an open box, and
  // back() for one step back, out of the box or of the screen. Resolves when he is drawn and the tabs answer.
  async start(host) {
    if (stage || left) throw new Error('This screen starts only once: open its document again');
    const { player: read, unread } = fromText(host.look);
    if (!read || unread.length) throw new Error(`The player is not shown, not understood in his text: ${unread.join('; ')}`);
    player = read;
    makeParts();
    connectButtons({ name: host.name, number: host.number }, host);
    panel.show(player);
    rebuild();
    await stage.firstPicture;
  },
  text: () => toText(player),
  // Shows the box "name", "more" or "numbers", or none for null. The page calls it when its history says so.
  showBox: box => boxes.show(box),
  // The words that say the player will not be saved; '' takes them away.
  notSaved(words) {
    const line = $('not-saved');
    line.textContent = words;
    line.hidden = !words;
  },
  // Gives back all that the graphics card holds. A second call does nothing.
  leave() {
    if (left) return;
    left = true;
    cancelAnimationFrame(frame);
    note?.hide();
    stage?.remove();
  },
};
