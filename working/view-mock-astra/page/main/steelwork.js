// One draw per group of repeated solid parts. Work in a local bay facing
// home plate, with +Z toward the diamond. Bake the shadow under each lip.
// `skinFor(width,height,depth,color)` names what a box is made of, or nothing for plain paint; all lie in the park's light but the lamps.
const LAMP_COLORS = new Set([0xffde99,0xfcd28a,0xfffde4,0xffeac2,0xf4d5a0]);
const PARK_SKINS = ['concrete','steel','vinyl','galvanized','wood','mulch','leaf','mesh','carpaint'];
function steelwork(parent,shade=0,skinFor=null) {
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
  material.onBeforeCompile=shader=>skinBoxes(shader,fieldLight.uniforms,PARK_SKINS);
  material.customProgramCacheKey=()=>'box';
  function bay(angle,radius,offset=0) {
    axis.position.set(sin(angle)*radius+offset*cos(angle),0,offset*sin(angle)-cos(angle)*radius);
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
    made.push(LAMP_COLORS.has(color) ? GLOWS : skinNumber(skinFor?.(width,height,depth,color)));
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

// What the boxes of a stand are made of, by their size: slim ones are painted steel, broad ones concrete.
const STEEL_MOST = .26;
const standSkin = (width,height,depth) => [width,height,depth].sort((a,b)=>a-b)[1]<=STEEL_MOST ? 'steel' : 'concrete';

// Bend the plan in its group's frame before scaling it to the park.
const PARK_PLAN_RADIUS = 100;
const fenceAtAngle = angle => TL.Park.rounded_fence(TL.Builtins.rad_to_deg(angle));
function bendStands(root) {
  const m=new THREE.Matrix4(), bend=new THREE.Matrix4(), p=new THREE.Vector3();
  for(const part of root.children) {
    if(part.isInstancedMesh) {
      for(let i=0;i<part.count;i++) {
        part.getMatrixAt(i,m);
        p.setFromMatrixPosition(m);
        const angle=Math.atan2(p.x,-p.z), {share,slope}=fenceAtAngle(angle);
        const x=sin(angle), z=-cos(angle), tx=-z, tz=x;
        // Differentiate the radial bend at the box center, including its turn across the bay.
        bend.set(share+slope*x*tx,0,slope*x*tz,0, 0,1,0,0,
          slope*z*tx,0,share+slope*z*tz,0, 0,0,0,1);
        m.premultiply(bend).setPosition(p.x*share,p.y,p.z*share);
        part.setMatrixAt(i,m);
      }
      part.instanceMatrix.needsUpdate=true;
      part.computeBoundingBox();
      part.computeBoundingSphere();
    } else {
      part.updateMatrix();
      const inverse=m.copy(part.matrix).invert();
      const points=part.geometry.attributes.position;
      for(let i=0;i<points.count;i++) {
        p.fromBufferAttribute(points,i).applyMatrix4(part.matrix);
        const {share}=fenceAtAngle(Math.atan2(p.x,-p.z));
        p.set(p.x*share,p.y,p.z*share).applyMatrix4(inverse);
        points.setXYZ(i,p.x,p.y,p.z);
      }
      points.needsUpdate=true;
      part.geometry.computeBoundingBox();
      part.geometry.computeBoundingSphere();
    }
  }
}
