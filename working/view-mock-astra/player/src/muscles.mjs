// The muscle groups of the body as the page shows them: a color, a short name, and the slider that moves the group.
import { GROUPS } from './pieces/muscles.mjs';

// Neighbors on the body are far apart in color.
const COLORS = { quads: 0xe4573d, innerThigh: 0xf2b544, hamstrings: 0x3f8fd2, glutes: 0xd95f9e, calves: 0x8a63c9, shins: 0x46b07f, delts: 0xf08a3c, biceps: 0x3fa7b5, triceps: 0xc94f6d,
  innerForearm: 0x7fbf4d, outerForearm: 0x9b6fd6, neck: 0xe8c95a, traps: 0x4d7fd6, chest: 0xd8493f, lats: 0x3bab8c, abs: 0xf0c04e, obliques: 0x5f9be0, lowerBack: 0xe08a4a };
export const NO_MUSCLE = 0xb9b4ac;

export const MUSCLES = Object.entries(GROUPS).map(([name, { label, number, part }]) => ({ name, label: label.replace(/ \(.*\)/, ''), slider: number ?? part, color: COLORS[name] ?? 0xffffff }));
const NUMBERS = new Map(MUSCLES.map(({ name }, i) => [name, i + 1]));
// Each group's number on a mesh; 0 is a place with no muscle.
export const muscleNumber = name => NUMBERS.get(name) ?? 0;
