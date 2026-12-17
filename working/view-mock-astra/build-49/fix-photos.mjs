import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
const a = s.indexOf("  ['bat-stance'"), b = s.indexOf("  ['pit-set'");
s = s.slice(0, a) + `  ['bat-stance','bat',0,4.2,-1.5,1.1,1.25,30],['bat-load','bat',-1,4,-.6,1,1.2,32],
  ['bat-contact','bat',-2,4.2,-.9,1,1.15,34],['bat-finish','bat',99,4.2,-.9,1,1.25,34],
  ['bat-follow','bat',-3,4.2,-.5,1,1.2,36],['bat-portrait','bat',0,2.8,-.8,1.5,1.5,22],
` + s.slice(b);
put("clip===-2?SWING_CONTACT:", "clip===-2?SWING_CONTACT:clip===-3?SWING_CONTACT+.12:");
put("  renderer.setDrawingBufferSize(W,H,2);renderer.render(scene,cam);\n", `  // Lines (the zone, its corners) and see-through planes over the plate are the batter's aids, not part of a photo.
  const hidden=[];
  scene.traverse(o=>{if(o.visible&&(o.isLine||(o.isMesh&&o.material.transparent&&Math.abs(o.getWorldPosition(new THREE.Vector3()).z)<.6&&Math.abs(o.getWorldPosition(new THREE.Vector3()).x)<.6&&o.getWorldPosition(new THREE.Vector3()).y>.3))){o.visible=false;hidden.push(o);}});
  renderer.setDrawingBufferSize(W,H,2);renderer.render(scene,cam);
  hidden.forEach(o=>{o.visible=true;});
`);
writeFileSync('shoot.mjs', s);
