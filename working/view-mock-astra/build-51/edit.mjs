// Puts build-51's rules, mode and styles into the page again after a change: node build-51/edit.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').trimEnd(), page = readFileSync('index.html', 'utf8');
let out = page;
function put(find, text) { if (!find.test(out)) throw Error('not found: ' + find); out = out.replace(find, () => text); }
put(/<script id="derby">\n[\s\S]*?\n<\/script>/, `<script id="derby">\n${read('derby.js')}\n</script>`);
put(/\/\* derby: build-51\/derby\.css \*\/\n[\s\S]*?\/\* end derby \*\//, `/* derby: build-51/derby.css */\n${read('derby.css')}\n/* end derby */`);
put(/\/\/ ---- Home Run Derby \(bb-1629, bb-1637\) ----\n[\s\S]*?(?=\/\/ ---- The main menu \(bb-1583)/, `${read('mode.js')}\n`);
writeFileSync('index.html', out); console.log(out === page ? 'same' : 'derby replaced');
