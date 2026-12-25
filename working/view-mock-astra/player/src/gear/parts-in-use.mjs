// How the parts of a design hang together: which can be seen in it (a color that the pattern does not use needs no control), and what a
// new choice brings with it.
import { patternOf } from './patterns.mjs';

const uses = (place, value, color) => Boolean(patternOf(place, value).needs?.includes(color));
const LOGO = kind => ({ [kind + 'LogoColor']: choice => choice[kind + 'Logo'] !== 'none', [kind + 'LogoOutline']: choice => choice[kind + 'Logo'] !== 'none' });
const RULES = {
  batStain: choice => patternOf('bat_barrel', choice.batBarrel).wood || choice.batBase === 'wood' || choice.batKnob === 'wood' || ['wood', 'dipped'].includes(choice.batHandle),
  batBase: choice => !patternOf('bat_barrel', choice.batBarrel).wood,
  batSecond: choice => uses('bat_barrel', choice.batBarrel, 'second'),
  batThird: choice => uses('bat_barrel', choice.batBarrel, 'third') || choice.batHandle === 'dipped',
  batGrip: choice => choice.batHandle !== 'wood',
  shoeSecond: choice => uses('shoe', choice.shoePattern, 'second'),
  shoeThird: choice => uses('shoe', choice.shoePattern, 'third'),
  shoeMidsole: choice => !patternOf('shoe', choice.shoePattern).ownMidsole,
  battingSecond: choice => uses('batting_back', choice.battingBack, 'second'),
  battingThird: choice => uses('batting_back', choice.battingBack, 'third'),
  battingLogoPlace: choice => choice.battingLogo !== 'none',
  ...LOGO('bat'), ...LOGO('shoe'), ...LOGO('batting'),
};
export const inUse = (key, choice) => !RULES[key] || Boolean(RULES[key](choice));

// The choices that put `value` on one part. A barrel painted in no color would still be bare wood, so it gets a coat.
const COAT = 'cream';
export const withPart = (choice, key, value) => ({ [key]: value, ...(key === 'batBarrel' && value === 'plain' && choice.batBase === 'wood' ? { batBase: COAT } : {}) });
