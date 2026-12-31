// A player as the page keeps him: a preset, `sizes` with only the sliders that differ from it, and one value for each choice.
// A player is never changed in place; every function gives a new one.
import { BODIES } from '../pieces/body.mjs';
import { CHOICES, PRESETS } from './choices.mjs';
import { followed } from './follow.mjs';
import { SLIDERS, STEP, presetValue } from './sliders.mjs';

export const startPlayer = () => ({ preset: PRESETS[0].value, sizes: {}, ...Object.fromEntries(CHOICES.map(({ key, start }) => [key, start])) });
export const bodyOf = player => followed(BODIES[player.preset], player.sizes);   // what is built; what he set is sizeOf()
export const sizeOf = (player, name) => player.sizes[name] ?? presetValue(player.preset, name);
export const withPreset = (player, preset) => ({ ...player, preset, sizes: {} });

export function withSize(player, name, value) {
  const { [name]: _, ...sizes } = player.sizes;
  return { ...player, sizes: value === presetValue(player.preset, name) ? sizes : { ...sizes, [name]: value } };
}

// `by` more or less on one slider, on its steps and between its ends.
export function nudged(player, name, by) {
  const { low, high } = SLIDERS.find(slider => slider.name === name), value = Math.min(high, Math.max(low, sizeOf(player, name) + by));
  return withSize(player, name, +(Math.round(value / STEP) * STEP).toFixed(2));
}
