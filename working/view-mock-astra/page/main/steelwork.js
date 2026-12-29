// One draw per group of repeated solid parts. Work in a local bay facing
// home plate, with +Z toward the diamond. Bake the shadow under each lip.
// A box is plain paint, which lies in the park's light, or has a lamp's color and gives light.
const LAMP_COLORS = new Set([0xfffde4]);
function steelwork(parent,shade=0) {
  const matrices=[], colors=[], made=[], axis=new THREE.Object3D(), part=new THREE.Object3D();
  const geo=cube.clone(), tints=[];
  const {position,normal}=geo.attributes;
  for(let i=0;i<position.count;i++) {
    const face=normal.getY(i)<0 ? .42 : normal.getZ(i)===0 ? .74 : 1;
    const value=(1-shade*(.5-position.getY(i)))*face;
    tints.push(value,value,value);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  const material=new THREE.MeshBasicMaterial({vertexColors:true});
  material.userData.isLit=true;
  // No box has a skin, so none is painted for them.
  material.onBeforeCompile=shader=>skinBoxes(shader,fieldLight.uniforms,[]);
  material.customProgramCacheKey=()=>'box';
  function bay(angle,radius) {
    axis.position.set(sin(angle)*radius,0,-cos(angle)*radius);
    axis.rotation.y=-angle;
    axis.updateMatrix();
  }
  function box(x,y,z,width,height,depth,color,roll=0) {
    part.position.set(x,y,z);
    part.scale.set(width,height,depth);
    part.rotation.z=roll;
    part.updateMatrix();
    matrices.push(new THREE.Matrix4().multiplyMatrices(axis.matrix,part.matrix));
    colors.push(new THREE.Color(color));
    made.push(LAMP_COLORS.has(color) ? GLOWS : skinNumber());   // no name: plain paint
  }
  function beam(x,y,u,t,z,size,color) {
    box((x+u)/2,(y+t)/2,z,Math.hypot(u-x,t-y),size,size,color,Math.atan2(t-y,u-x));
  }
  function finish() {
    const own=geo.clone();
    own.setAttribute('made',new THREE.InstancedBufferAttribute(new Float32Array(made),1));
    const batch=new THREE.InstancedMesh(own,material,matrices.length);
    matrices.forEach((m,i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,colors[i]);});
    batch.computeBoundingBox();
    batch.boundingSphere=batch.boundingBox.getBoundingSphere(new THREE.Sphere());
    parent.add(batch);
    matrices.length=colors.length=made.length=0;
  }
  return {bay,box,beam,finish};
}
