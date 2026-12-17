import { head } from '../parts/sculpt.mjs';
import { BODY, joints } from '../parts/body.mjs';
import { writeFileSync } from 'node:fs';
const j = joints(BODY);
// In fractions, about the head joint: scale 1 and no offset.
const out = head.build({ ...BODY, headWidth: 2, headHeight: 1, headDepth: 1 }, { ...j, at: { ...j.at, head: [0, 0, 0] } });
writeFileSync('out/sculpt.json', JSON.stringify({ surfaces: out, scale: [BODY.headWidth / 2, BODY.headHeight, BODY.headDepth] }));
console.log(out.map(s => s.color + ' ' + s.faces.length).join(', '), BODY.headWidth, BODY.headHeight, BODY.headDepth);
