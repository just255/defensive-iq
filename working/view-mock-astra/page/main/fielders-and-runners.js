// Small ready stances beyond the mound, for the fielders and the runners. Only those
// inside the camera frustum are drawn.
function smallPlayer({shirt,cap,glove}) {
  const p = group(scene);
  oval(p,shirt,.237,.35,.152,0,1.085,0);
  oval(p,kit.skin,.114,.143,.115,0,1.504,.117);
  oval(p,cap,.155,.085,.155,0,1.62,.127);
  oval(p,kit.trim,.193,.034,.12,0,1.586,.201);
  oval(p,kit.trim,.211,.044,.141,0,.861,0);
  for(const s of [-1,1]) {
    const leg=oval(p,kit.cloth,.107,.412,.104,.235*s,.472,0);
    leg.rotation.z=s*.345;
    oval(p,kit.shoe,.122,.076,.137,.381*s,.072,0);
    oval(p,shirt,.084,.2,.095,.25*s,1.09,.065).rotation.z=s*.39;
    oval(p,kit.trim,.067,.193,.077,.256*s,.831,.135).rotation.z=-s*.36;
  }
  if(glove) oval(p,kit.leather,.143,.134,.105,.12,.722,.201);
  batchUniform(p);
  return p;
}
// Makes one mesh of a small player, or of a stiff part of the pitcher. All of it is matte, cloth, skin and leather alike, so
// one material draws it, with each piece's color on its corners.
function batchUniform(player) {
  const positions=[], normals=[], colors=[], indices=[], parts=[];
  player.updateMatrixWorld(true);
  const inverse=player.matrixWorld.clone().invert();
  player.traverse(obj=>{
    if (!obj.isMesh || !obj.material.isMeshLambertMaterial) return;
    const transform=inverse.clone().multiply(obj.matrixWorld);
    const normalTransform=new THREE.Matrix3().getNormalMatrix(transform);
    const {position,normal}=obj.geometry.attributes;
    const offset=positions.length/3, point=new THREE.Vector3();
    for(let j=0;j<position.count;j++) {
      point.fromBufferAttribute(position,j).applyMatrix4(transform).toArray(positions,positions.length);
      point.fromBufferAttribute(normal,j).applyNormalMatrix(normalTransform).toArray(normals,normals.length);
      obj.material.color.toArray(colors,colors.length);
    }
    for (const idx of obj.geometry.index.array) indices.push(idx+offset);
    parts.push(obj);
  });
  for (const part of parts) part.removeFromParent();
  const geo=new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  mesh(player,geo,fabric);
}
const infielder=smallPlayer({shirt:kit.cloth,cap:kit.green,glove:true});
// The drawn fielders: the four infielders and the three outfielders (the pitcher is the animated rig; the
// catcher is logic only - SHEET-5 section 2). The center fielder is drawn since SHEET CF (bb-1502).
const DRAWN = ["SS", "2B", "3B", "1B", "LF", "CF", "RF"];
const fielders=Array.from({length:DRAWN.length},(_,i)=>i===0?infielder:put(scene,infielder.clone()));
// The runners in TL.Regulation.WHO's order: the batter once he is on his way, whose figure player-figures.js hangs up in his
// group, then the men who began on first, second and third, small players in dark red shirts and navy caps.
const onFirst=smallPlayer({shirt:kit.oxblood,cap:kit.navy,glove:false});
const runners=TL.Regulation.WHO.map((_,i)=>i===0?group(scene):i===1?onFirst:put(scene,onFirst.clone()));
runners.forEach(player=>{player.visible=false;});
