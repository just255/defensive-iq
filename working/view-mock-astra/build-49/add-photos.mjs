// Adds the `card-photos` spec to shoot.mjs: pictures of the game's own pitcher and batter for the baseball cards.
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
put('function gloveCloseup() {', `// The card photos: [name, who, his clip time, how far the camera sits to his side and toward the pitcher, its height,
// the height it looks at, lens].
const CARD_PHOTOS=[
  ['bat-stance','bat',0,2.6,2.2,1.5,1.25,30],['bat-load','bat',-1,2.2,2.9,1.2,1.2,30],
  ['bat-contact','bat',-2,2.2,2.9,1.2,1.15,36],['bat-finish','bat',99,2.4,2.6,1.1,1.25,32],
  ['bat-portrait','bat',0,1.7,1.7,1.7,1.55,22],
  ['pit-set','pit',0,-1.6,2.6,1.6,1.5,22],['pit-lift','pit',37/60,-3.2,1.8,1.1,1.15,30],
  ['pit-drive','pit',89/60,-2.6,3.4,1.2,1.15,32],['pit-release','pit',95/60,-2.2,4,1.2,1.1,32],
  ['pit-finish','pit',108/60,-2.4,3.6,1.1,1,32]];
function cardPhoto([name,who,clip,side,ahead,height,look,lens]) {
  const {THREE,renderer,scene,delivery,hitter,baseball,RELEASE,rubber,SWING_LOAD,SWING_CONTACT,game}=window.proof;
  const W=600,H=840,cam=new THREE.PerspectiveCamera(lens,W/H,.05,400);
  const bones=who==='bat'?hitter.bones:null;
  let at;
  if(who==='bat'){
    hitter.pose(clip===-1?SWING_LOAD:clip===-2?SWING_CONTACT:Math.min(clip,hitter.duration));
    hitter.body.updateMatrixWorld(true);at=bones.Hips?bones.Hips.getWorldPosition(new THREE.Vector3()):hitter.body.position.clone();
    cam.position.set(at.x+side,height,at.z-ahead);
  } else {
    delivery.pose(clip);baseball.visible=clip<=RELEASE;if(baseball.visible)baseball.position.copy(delivery.inHand(clip));
    at=new THREE.Vector3(0,0,-rubber+(clip>.9?.9:0));
    cam.position.set(at.x+side,height+.25,at.z+ahead);
  }
  cam.lookAt(at.x,look+(who==='pit'?.25:0),at.z);
  renderer.setDrawingBufferSize(W,H,2);renderer.render(scene,cam);
  return renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];
}
function gloveCloseup() {`);
put("    if (['home','test',", `    if(spec==='card-photos') {
      await go(baseUrl+'/proof/?level=mlb');
      for(const p of CARD_PHOTOS) writeOut('build-49/photo-'+p[0]+'.jpg',Buffer.from(await evaluate('('+cardPhoto.toString()+')('+JSON.stringify(p)+')'),'base64'));
      console.log('build-49/photo-*.jpg');
      continue;
    }
    if (['home','test',`);
writeFileSync('shoot.mjs', s);
