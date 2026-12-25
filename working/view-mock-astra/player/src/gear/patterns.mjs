// Every pattern by map: what it is called, what draws it, and the settings that fit it to that map. A pattern that suits
// several maps is one function with other settings. All are called as draw(ctx, { width, height, inch, colors, zones, ... }),
// where `inch` is the pixels to an inch, [across, up].
import { argyle, rings } from './patterns/bat-bands.mjs';
import { camo } from './patterns/camo.mjs';
import { fade } from './patterns/fade.mjs';
import { chevrons, honeycomb, pipedBack, piping, twoTone } from './patterns/glove-panels.mjs';
import { crosshatch, dipped, plain, tape } from './patterns/grips.mjs';
import { marble } from './patterns/marble.mjs';
import { heelBlock, shards, speckled, sweep } from './patterns/shoe-panels.mjs';
import { splatter } from './patterns/splatter.mjs';
import { topo } from './patterns/topo.mjs';
import { ash, maple, tempered } from './patterns/wood.mjs';

const BAT_THROWS = [[.5, .34, .9, 'second'], [.545, .62, 1.2, 'third'], [.575, .4, 1.6, 'second'], [.6, .05, 1.8, 'third'], [.635, .57, 2.1, 'second'], [.69, .5, 2.3, 'second'], [.7, .95, 1.9, 'second'],
  [.745, .4, 2.1, 'third'], [.785, .62, 1.3, 'third'], [.83, .98, 2.2, 'second'], [.93, .1, 1.7, 'third'], [.955, .38, 1, 'second'], [.98, .62, 1.3, 'third']];
const BACK_THROWS = [[.28, .1, 1.1, 'third'], [.6, .26, 2.2, 'second'], [.32, .4, 1.6, 'third'], [.78, .47, 1.7, 'second'], [.48, .66, 1.3, 'second'], [.7, .82, 1.1, 'third'], [.72, .08, .9, 'second']];
const PLAIN = { value: 'plain', label: 'Plain', draw: plain };

// `wood` marks the patterns that are the wood itself, `needs` the colors a pattern shows besides the first.
export const PATTERNS = {
  bat_barrel: [
    { value: 'maple', label: 'Maple', draw: maple, wood: true }, { value: 'ash', label: 'Ash', draw: ash, wood: true },
    { value: 'tempered', label: 'Flame-tempered', draw: tempered, wood: true }, { ...PLAIN, label: 'Painted' },
    { value: 'fade', label: 'Fade', draw: fade, from: [.435, .5], to: [.64, .5], needs: ['second'] },
    { value: 'splatter', label: 'Splatter', draw: splatter, throws: BAT_THROWS, lean: 32, needs: ['second', 'third'] },
    { value: 'argyle', label: 'Argyle', draw: argyle, needs: ['second', 'third'] }, { value: 'rings', label: 'Ring set', draw: rings, needs: ['second', 'third'] },
    { value: 'camo', label: 'Digital camo', draw: camo, block: [.42, .25], needs: ['second', 'third'] }, { value: 'marble', label: 'Marble', draw: marble, needs: ['second', 'third'] }],
  bat_handle: [{ value: 'wood', label: 'Bare wood' }, { ...PLAIN, label: 'Painted' }, { value: 'tape', label: 'Spiral tape', draw: tape },
    { value: 'dipped', label: 'Dipped', draw: dipped }, { value: 'crosshatch', label: 'Cross-hatch grip', draw: crosshatch }],
  shoe: [PLAIN, { value: 'toe_fade', label: 'Toe fade', draw: fade, from: [.5, .62], to: [.93, .38], needs: ['second'] },
    { value: 'heel_block', label: 'Heel block', draw: heelBlock, needs: ['second', 'third'] },
    { value: 'camo', label: 'Digital camo', draw: camo, block: [.3, .17], size: .62, spots: false, cover: u => .7 - u * .95, needs: ['second'] },
    { value: 'speckled', label: 'Speckled midsole', draw: speckled, ownMidsole: true, needs: ['second', 'third'] },
    { value: 'shards', label: 'Faceted shards', draw: shards, needs: ['second', 'third'] }, { value: 'sweep', label: 'Side sweep', draw: sweep, needs: ['second', 'third'] }],
  batting_back: [PLAIN, { value: 'chevrons', label: 'Chevrons', draw: chevrons, needs: ['second', 'third'] }, { value: 'honeycomb', label: 'Honeycomb', draw: honeycomb, needs: ['second', 'third'] },
    { value: 'piped', label: 'Piped back', draw: pipedBack, needs: ['third'] }, { value: 'two_tone', label: 'Two-tone fingers', draw: twoTone, needs: ['second', 'third'] },
    { value: 'topo', label: 'Topo lines', draw: topo, needs: ['second', 'third'] }, { value: 'splatter', label: 'Splatter', draw: splatter, throws: BACK_THROWS, lean: 58, needs: ['second', 'third'] }],
  batting_strap: [PLAIN, { value: 'piping', label: 'Edge piping', draw: piping, needs: ['second'] }],
};
export function patternOf(place, value) {
  const pattern = PATTERNS[place].find(one => one.value === value);
  if (!pattern) throw new Error(`No pattern for ${place} is called ${value}`);
  return pattern;
}
