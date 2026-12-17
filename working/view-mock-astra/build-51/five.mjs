// The fire at five in a row (bb-1645), and the `game` spec wired into shoot.mjs. Applied once, 2026-12-17.
import { readFileSync, writeFileSync } from 'node:fs';
function edit(file, pairs) {
  let t = readFileSync(file, 'utf8');
  for (const [a, b] of pairs) { if (t.split(a).length !== 2) throw Error(`${file}: want 1 of: ${a}`); t = t.replace(a, () => b); }
  writeFileSync(file, t);
}
edit('build-51/derby.js', [
  ["a ball that stays lit from about ten homers in a row until the streak ends. `FIRE_AT` waits\n\t// on how common his streaks are, so `book` keeps them.", "a ball that stays lit from five homers in a row (bb-1645; ten at first) until the streak ends."],
  ['FIRE_AT = 10', 'FIRE_AT = 5']]);
edit('build-51/mode.js', [['?streak=9 starts', '?streak=4 starts']]);
edit('derby-check.mjs', [['row("the ball lights at the tenth in a row, not the ninth", !Derby.lit(play(homers(Derby.FIRE_AT - 1))) && Derby.lit(play(homers(Derby.FIRE_AT))));',
  'row("the ball lights at the fifth in a row, not the fourth", !Derby.lit(play(homers(4))) && Derby.lit(play(homers(5))));']]);
edit('shoot.mjs', [
  ["await open('&streak=10');", "await open('&streak=5');"],
  ['tens:runs.filter(r=>r>=10).length', 'fires:runs.filter(r=>r>=Derby.FIRE_AT).length'],
  ["', streaks of 10: '+out.tens+", "', times the ball lit: '+out.fires+"],
  ["  if(spec==='fuzz') { await fuzzSpec(testPage); return; }\n", "  if(spec==='fuzz') { await fuzzSpec(testPage); return; }\n  if(spec==='game') { await gameSpec({page,testPage,go,evaluate,changeSize,sleep,phone:PHONE}); return; }\n"],
  ["'slow','cards','derby','fuzz'].includes(spec)", "'slow','cards','derby','fuzz','game'].includes(spec)"],
  ["'slow','cards','derby','fuzz','test'];", "'slow','cards','derby','fuzz','game','test'];"]]);
edit('game-spec.mjs', [["derby('&streak=10')", "derby('&streak=5')"]]);
let g = readFileSync('game-spec.mjs', 'utf8').replaceAll('proof.Lineup', 'Lineup'); writeFileSync('game-spec.mjs', g);
let s = readFileSync('shoot.mjs', 'utf8'), lines = s.split('\n'), last = lines.findLastIndex(l => /^import .* from /.test(l));
lines.splice(last + 1, 0, "import { gameSpec } from './game-spec.mjs';"); writeFileSync('shoot.mjs', lines.join('\n'));
