import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
put("    if(spec==='card-photos') {", `    if(spec==='bones') {
      // The batter's joints in the stance: every bone's length from its parent, in meters, and where each one is.
      await go(baseUrl+'/proof/?level=mlb');
      console.log(await evaluate('(()=>{const {hitter,THREE}=proof;hitter.pose(0);hitter.body.updateMatrixWorld(true);const at=b=>b.getWorldPosition(new THREE.Vector3()),r={};for(const [n,b] of Object.entries(hitter.bones)){if(/Hand(Thumb|Index|Middle|Ring|Pinky)[234]/.test(n))continue;r[n]={parent:b.parent.name,length:+at(b).distanceTo(at(b.parent)).toFixed(4)};}return JSON.stringify(r)})()'));
      continue;
    }
    if(spec==='card-photos') {`);
writeFileSync('shoot.mjs', s);
