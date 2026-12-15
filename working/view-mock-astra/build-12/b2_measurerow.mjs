// B2 scratch: prints measureRow for every level and section, and the throws it must give on bad input.
import * as CASES from '../strategy-cases.mjs';
for (const level of ['youth', '13u', 'hs', 'mlb']) console.log(level, '1b', JSON.stringify(CASES.measureRow(level, '1b')));
console.log('hs 1', JSON.stringify(CASES.measureRow('hs', '1')));
for (const [level, section] of [['mlb', '1'], ['hs', '2'], ['nope', '1b']]) {
  try { console.log('NO THROW', level, section, JSON.stringify(CASES.measureRow(level, section))); }
  catch (e) { console.log('throws', level, section, e.message); }
}
console.log('exports', Object.keys(CASES).filter(k => /MISS|LEAGUE|PITCHER|measure/.test(k)).join(' '));
