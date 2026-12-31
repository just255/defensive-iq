// How the parts of a body follow a slider that he moved: its neighbors come along a little, and the head grows a little with his bulk. All is measured
// from the ready-made body, so with no slider moved he is that body to the last digit. What he set stays his own: the page shows and saves that.
import { HEAD_SIZES } from '../pieces/body.mjs';
import { HIGH, LOW } from './sliders.mjs';

const UP = HIGH - 1, DOWN = 1 - LOW;   // a slider's full way, from 1 to its ends
// Who pulls whom: how much of its own full way a neighbor goes when this slider goes its full way.
const PULLS = {
  shoulderGirth: { neckGirth: .4, chestWidth: .3 },
  neckGirth: { jawGirth: .4, shoulderGirth: .15 },
  chestWidth: { shoulderGirth: .3, neckGirth: .25, waistWidth: .3 },
  pecDepth: { neckGirth: .25, chestWidth: .3 },
  backDepth: { neckGirth: .3, chestWidth: .35 },
  armGirth: { neckGirth: .2, chestWidth: .15 },
  waistWidth: { bellyDepth: .45, hipsWidth: .45, chestWidth: .3, jawGirth: .15, neckGirth: .15, buttDepth: .2 },
  bellyDepth: { waistWidth: .5, hipsWidth: .3, chestWidth: .2, jawGirth: .25, neckGirth: .2 },
  hipsWidth: { waistWidth: .4, thighGirth: .35, buttDepth: .35 },
  buttDepth: { hipsWidth: .35 },
  thighGirth: { hipsWidth: .4, buttDepth: .15, waistWidth: .15 },
};
const MOST = { jawGirth: .145 };   // no wider than this by pulls alone, however many: a wider jaw changes his face
const BULK = { shoulderGirth: .3, chestWidth: .25, neckGirth: .25, backDepth: .2, waistWidth: .2, bellyDepth: .25, armGirth: .15 };   // what makes the head grow
const HEAD = .05;                  // and how much at the most, up or down

// Two pulls the same way bring a part nearer to its full way but never past it; opposite ones cancel.
const together = (a, b) => a*b > 0 ? Math.sign(a)*(Math.abs(a) + Math.abs(b) - Math.abs(a*b)) : a + b;

// The body that is built: `base`, a ready-made body, with `sizes`, the sliders he moved. A slider he moved himself is pulled less the farther he
// moved it, and not at all once that was a full way.
export function followed(base, sizes) {
  const body = { ...base, ...sizes };
  const moved = name => { const by = body[name] - base[name]; return Math.max(-1, Math.min(1, by/(by > 0 ? UP : DOWN))); };
  const pulls = {};
  for (const [from, along] of Object.entries(PULLS)) for (const [name, share] of Object.entries(along)) pulls[name] = together(pulls[name] ?? 0, share*moved(from));
  const bulk = Object.entries(BULK).reduce((sum, [name, share]) => together(sum, share*moved(name)), 0);
  const pulled = Object.entries(pulls).filter(([, pull]) => pull !== 0).map(([name, pull]) => {
    const own = body[name], by = Math.min(MOST[name] ?? Infinity, pull*(pull > 0 ? UP : DOWN))*(1 - Math.abs(moved(name)));
    return [name, by > 0 ? Math.max(own, Math.min(own + by, HIGH)) : Math.min(own, Math.max(own + by, LOW))];   // a number past an end keeps its place
  });
  return { ...body, ...Object.fromEntries(pulled), ...Object.fromEntries(HEAD_SIZES.map(name => [name, body[name]*(1 + HEAD*bulk)])) };
}
