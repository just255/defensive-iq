// The body's sliders: one for each number body.mjs lists in SCALES, under a plain label and in a group. The numbers that move one
// muscle alone are the last group, `fine`, named as the muscle map names them.
import { BODIES, SCALES } from '../pieces/body.mjs';
import { GROUPS } from '../pieces/muscles.mjs';
import { words } from './labels.mjs';

export const STEP = .01;
export const LOW = .7, HIGH = 1.4;
const PARTS = {
  Upper: { shoulderGirth: 'Shoulders', chestWidth: 'Chest width', pecDepth: 'Chest depth', backDepth: 'Back', armGirth: 'Arms', forearmGirth: 'Forearms', neckGirth: 'Neck' },
  Middle: { waistWidth: 'Waist', bellyDepth: 'Belly', hipsWidth: 'Hips', buttDepth: 'Butt' },
  Legs: { thighGirth: 'Thighs', calfGirth: 'Calves' },
  More: { jawGirth: 'Jaw', handGirth: 'Hands', footWidth: 'Feet' },
};
const muscles = Object.values(GROUPS).filter(({ number }) => number).map(({ number, label }) => [number, label]);
const placed = [...Object.values(PARTS).flatMap(Object.keys), ...muscles.map(([name]) => name)];
const added = SCALES.filter(name => !placed.includes(name)).map(name => [name, words(name)]);   // numbers newer than this page
const LABELS = { ...PARTS, More: { ...PARTS.More, ...Object.fromEntries(added) }, 'Fine tune': Object.fromEntries(muscles) };

// A preset may start past the usual ends (the stocky belly does); its slider then reaches that far.
const slider = (name, label) => {
  const starts = Object.values(BODIES).map(body => body[name]);
  return { name, label, low: Math.min(LOW, ...starts), high: Math.max(HIGH, ...starts) };
};
export const SLIDER_GROUPS = Object.entries(LABELS).map(([title, labels]) => ({
  title, fine: title === 'Fine tune', sliders: Object.entries(labels).filter(([name]) => SCALES.includes(name)).map(([name, label]) => slider(name, label)),
})).filter(({ sliders }) => sliders.length);
export const SLIDERS = SLIDER_GROUPS.flatMap(({ fine, sliders }) => sliders.map(slider => ({ ...slider, fine })));
export const presetValue = (preset, name) => BODIES[preset][name];
