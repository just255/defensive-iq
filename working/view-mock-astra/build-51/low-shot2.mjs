// The other homer shot to compare (?shot=up: the camera stays put and only looks up), and no zone in either. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
let p = readFileSync('index.html', 'utf8'), m = readFileSync('build-51/mode.js', 'utf8');
const once = (text, a, b) => { if (text.split(a).length !== 2) throw Error('not once: ' + a); return text.replace(a, () => b); };
p = once(p, `const LOW_SHOT = { back: 3.1, height: .3, drop: .28, hold: 1.15, chase: 1.05 };   // m, m; s after contact, s after contact, s
`, `// ?shot=up keeps it where it is and only looks up, for the owner to compare.
const LOW_SHOT = { back: 3.1, height: .3, drop: .28, hold: 1.15, chase: 1.05 };   // m, m; s after contact, s after contact, s
const LOOK_UP_ONLY = new URLSearchParams(location.search).get('shot') === 'up';
`);
p = once(p, `const spot = fromTL(follow.dir.mul(-back)).setY(height),`, `const spot = LOOK_UP_ONLY ? follow.low.from : fromTL(follow.dir.mul(-back)).setY(height),`);
p = once(p, `play.t_contact, low });`, `play.t_contact, low });
  if (low) zone.visible = false;`);
p = once(p, `  follow.on = false;
  landingRing.visible = false;`, `  follow.on = false;
  zone.visible = true;
  landingRing.visible = false;`);
m = m.replace('Its flames, sparks and shake', 'Its flames, embers and shake').replace('and the sparks and the flash where', 'and the embers and the flash where').replace('SPARK_MS', 'EMBER_MS').replaceAll('SPARK_MS', 'EMBER_MS').replace("'sparks|'", "'embers|'");
writeFileSync('index.html', p); writeFileSync('build-51/mode.js', m);
let f = readFileSync('build-51/frames.mjs', 'utf8');
f = f.replace(/\[0,\.12[^\]]*\]/, '[.12,.3,.7,1.1,1.5,1.8,2.2,4.4,4.5,4.6]').replace("await open('&streak=10');", "await open('&streak=10'+(process.env.SHOT??''));");
writeFileSync('build-51/frames.mjs', f);
