// A player as a short block of text to copy, and that block read back. Gear in a ready-made look is one entry; gear with a part
// changed is written out part by part.
import { CHOICES, PRESETS, optionOf } from './choices.mjs';
import { GEAR_KINDS, lookOf } from './gear-kinds.mjs';
import { startPlayer, withPreset, withSize } from './player.mjs';
import { SLIDERS, presetValue } from './sliders.mjs';

const TITLE = 'THE COUNT, MY PLAYER';
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const lookText = ({ label }) => `${label} look`;
const PAINT_KEYS = new Set(GEAR_KINDS.flatMap(({ parts }) => parts.map(({ key }) => key)));

export function toText(player) {
  const entry = choice => `${choice.text}: ${optionOf(player, choice.key).label}`, line = choices => choices.map(entry).join(' | ');
  const sizes = SLIDERS.filter(({ name }) => name in player.sizes)
    .map(({ name, label }) => `${label} (${name}): ${player.sizes[name].toFixed(2)}, was ${presetValue(player.preset, name).toFixed(2)}`);
  const plain = [...new Set(CHOICES.map(({ tab }) => tab))].map(tab => line(CHOICES.filter(choice => choice.tab === tab && !PAINT_KEYS.has(choice.key))));
  const gear = GEAR_KINDS.map(kind => { const look = lookOf(player, kind); return look ? `${lookText(kind)}: ${look.label}` : line(CHOICES.filter(({ key }) => kind.parts.some(part => part.key === key))); });
  return [TITLE, `Preset: ${PRESETS.find(({ value }) => value === player.preset).label}`, ...sizes, ...plain, ...gear].join('\n');
}

// What one entry gives a player, or nothing if it means nothing to this page.
function readEntry(player, { label, name, value }) {
  const slider = SLIDERS.find(one => name ? one.name === name : same(one.label, label)), size = parseFloat(value);
  if (slider && size >= slider.low && size <= slider.high) return withSize(player, slider.name, size);
  const look = GEAR_KINDS.find(kind => same(lookText(kind), label))?.looks.find(one => same(one.label, value));
  if (look) return { ...player, ...look.choices };
  const choice = CHOICES.find(({ text }) => same(text, label)), found = choice?.options.find(one => same(one.label, value));
  return found && { ...player, [choice.key]: found.value };
}

// The player a block describes, and the entries in it that mean nothing to this page. No player without a preset; what a block does
// not name stays as every player starts.
export function fromText(text) {
  const entries = text.split(/[\n|]/).map(entry => entry.trim()).filter(entry => entry && !same(entry, TITLE));
  const read = entries.map(entry => {
    // The name is in the last brackets before the colon: a label may have brackets of its own.
    const [, label, name, value] = entry.match(/^([^:]+?)\s*(?:\((\w+)\))?\s*:\s*(.+)$/) ?? [];
    return { entry, label: label ?? '', name, value: value ?? '' };
  });
  const presetEntry = read.find(({ label }) => same(label, 'Preset'));
  const preset = PRESETS.find(({ label }) => same(label, presetEntry?.value ?? ''));
  if (!preset) return { player: null, unread: entries };
  let player = withPreset(startPlayer(), preset.value);
  const unread = [];
  for (const line of read) {
    if (line === presetEntry) continue;
    const next = readEntry(player, line);
    if (next) player = next; else unread.push(line.entry);
  }
  return { player, unread };
}
