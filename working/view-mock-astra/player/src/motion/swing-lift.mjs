// How far the hands and the bat are raised in a swing, and when, so that the bat meets the ball at its height on a body of any size.
import { plus, smooth } from './turns.mjs';

// `bat` { knob, along } is the drawn bat at contact with no lift; `stays` { far, spot } is as swing-facts.mjs gives it. Meters, up or down.
export const liftWanted = ({ knob, along }, { far, spot }) => spot[1] - plus(knob, along, far)[1];

// The share of that lift at the clip time `t`: none up to `load`, all of it at `contact`, none again from `end` on.
export const liftWeight = (t, { load, contact, end }) => smooth(t, load, contact)*(1 - smooth(t, contact, end));
