// A new man by chance, dressed for one of three jobs, in a uniform and gear that were designed as a whole.
import { CHOICES, GEAR_KINDS, PRESETS, SLIDERS, TEAMS, choiceOf, nudged, ofSlot, startPlayer, withPreset } from '../index.mjs';

const BIG_SPREAD = .24, FINE_SPREAD = .1;   // from the least to the most a slider moves off its preset
const TEAM_SHARE = .4, WHOLE_LOOK = .85;    // how often one of the page's team sets, and how often a look with nothing changed
const ONE_DROOPS = .15, DROOPING = { eyes: ['eyes_sleepy'], brows: ['brows_straight', 'brows_thick'], mouth: ['mouth_frown'] };
const HOME = ['white', 'cream', 'gray'], LIGHT = ['white', 'gold'];

const names = pieces => pieces.map(({ name }) => name);
const MITTS = names(ofSlot('glove').filter(({ name }) => name.startsWith('mitt'))), GLOVES = names(ofSlot('glove')).filter(name => !MITTS.includes(name));
const JOBS = {
  hitter: pick => ({ hat: 'helmet', bat: pick(names(ofSlot('bat'))), batting: 'on', glove: 'none', catcher: 'off' }),
  fielder: pick => ({ hat: 'cap', bat: 'none', batting: 'off', glove: pick(GLOVES), catcher: 'off' }),
  catcher: pick => ({ hat: 'mask', bat: 'none', batting: 'off', glove: pick(MITTS), catcher: 'on' }),
};

// One strong color for cap, socks and perhaps the shirt, a second for the trim, and light cloth for the rest.
function uniform(pick, chance) {
  const values = key => choiceOf(key).options.map(({ value }) => value), both = values('cap').filter(value => values('jersey').includes(value));
  const main = pick(both), cloth = pick(HOME), trim = pick(LIGHT);
  return chance(.35) ? { jersey: main, trim, pants: cloth, socks: main, cap: main, belt: trim } : { jersey: cloth, trim: values('trim').includes(main) ? main : trim, pants: cloth, socks: main, cap: main, belt: 'black' };
}

function gear(pick, chance) {
  return Object.assign({}, ...GEAR_KINDS.map(({ parts, looks }) => {
    const { choices } = pick(looks);
    if (chance(WHOLE_LOOK)) return choices;
    const { key, options } = pick(parts);
    return { ...choices, [key]: pick(options).value };
  }));
}

// A face that is not sad: of the parts that droop, a few men have one, and then a mouth that makes up for it.
function face(pick, chance) {
  const odd = chance(ONE_DROOPS) ? pick(Object.keys(DROOPING)) : '', fits = key => ({ value }) => !DROOPING[key] || DROOPING[key].includes(value) === (key === odd);
  const parts = Object.fromEntries(CHOICES.filter(({ tab }) => tab === 'head').map(({ key, options }) => [key, pick(options.filter(fits(key))).value]));
  return odd && odd !== 'mouth' ? { ...parts, mouth: 'mouth_smile' } : parts;
}

export function randomPlayer(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)], chance = share => random() < share;
  let player = withPreset(startPlayer(), pick(PRESETS).value);
  for (const { name, fine } of SLIDERS) player = nudged(player, name, (fine ? FINE_SPREAD : BIG_SPREAD) * (random() - .5));
  const job = JOBS[pick(Object.keys(JOBS))](pick), worn = Object.fromEntries(Object.entries(job).filter(([key]) => choiceOf(key)));
  return { ...player, ...face(pick, chance), ...worn, ...gear(pick, chance), ...(chance(TEAM_SHARE) ? pick(TEAMS).colors : uniform(pick, chance)) };
}
