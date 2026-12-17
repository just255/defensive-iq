// Puts the derby's and the leaderboard's parts into the page again after a change: node build-51/edit.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').trimEnd(), page = readFileSync('index.html', 'utf8');
// A part: what it replaces in the page, and its text. Both patterns need a line between their two ends.
const script = (id, path) => [new RegExp(`<script id="${id}">\\n[\\s\\S]*?\\n</script>`), `<script id="${id}">\n${read(path)}\n</script>`];
const style = (id, path) => [new RegExp(`/\\* ${id}: ${path} \\*/\\n[\\s\\S]*?\\n/\\* end ${id} \\*/`), `/* ${id}: ${path} */\n${read(path)}\n/* end ${id} */`];
const PARTS = [
  script('derby', 'build-51/derby.js'),
  style('derby', 'build-51/derby.css'),
  [/\/\/ ---- Home Run Derby \(bb-1629, bb-1637\) ----\n[\s\S]*?(?=\/\/ ---- The main menu \(bb-1583)/, `${read('build-51/mode.js')}\n`],
  script('leaderboard-board', 'leaderboard/board.js'),
  script('leaderboard-rounds', 'leaderboard/rounds.js'),
  script('leaderboard-rivals', 'leaderboard/rivals.js'),
  script('leaderboard-screen', 'leaderboard/screen.js'),
  style('leaderboard', 'leaderboard/board.css')
];
let out = page;
for (const [find, text] of PARTS) { if (!find.test(out)) throw Error('not found: ' + find); out = out.replace(find, () => text); }
writeFileSync('index.html', out); console.log(out === page ? 'same' : 'parts replaced');
