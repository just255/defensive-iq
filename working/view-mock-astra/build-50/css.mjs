import { readFileSync, writeFileSync } from 'node:fs';
let p = readFileSync('index.html', 'utf8');
const put = (a, b) => { if (p.split(a).length !== 2) throw Error(a); p = p.replace(a, () => b); };
put('  .arsenal span { color: var(--muted); font-size: .68rem; }', '  .arsenal span { display: block; color: var(--muted); font-size: .68rem; white-space: nowrap; }');
put('  #cards .arsenal span { margin-left: 4px; color: #3f4c54; }', '  #cards .arsenal span { color: #3f4c54; }');
put('  .chip small {', '  /* A pitcher\'s four or five pitches in one row. */\n  .picks .kinds { gap: 4px; }\n  .picks .kinds .chip { padding-inline: 0; font-size: clamp(.74rem, 3.4vw, .84rem); }\n  .chip small {');
writeFileSync('index.html', p);
