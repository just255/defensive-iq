const kit = {
  cloth:matte(0xfff2d5), ivory:matte(0xfffbeb), trim:matte(0x0c4547), green:matte(0x25867c),
  navy:matte(0x132439), oxblood:matte(0x772c36), red:matte(0xb3413c), gold:matte(0xf1b75b),
  shoe:matte(0x172630), hair:matte(0x322529), skin:matte(0xe59a65), shadow:matte(0x9c5134),
  leather:matte(0xa05428), rawhide:matte(0xd48643), web:matte(0x542b20),
  lid:new THREE.MeshPhongMaterial({color:0x192c43,specular:0x456683,shininess:30})
};
const sphere = new THREE.SphereGeometry(1,14,10);
function oval(parent,mat,w,h,d,...xyz) {
  const o=mesh(parent,sphere,mat,...xyz);
  o.scale.set(w,h,d);
  return o;
}
const up = v(0,1,0);
// The turn that takes a world direction into `o`'s own frame (its world rotation, inverted).
function worldToLocalTurn(o) { return o.getWorldQuaternion(new THREE.Quaternion()).invert(); }
function cord(parent,mat,r,...points) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>v(...p)));
  return mesh(parent,new THREE.TubeGeometry(curve,points.length*2,r,5,false),mat);
}
// Elliptical sections define a garment's changing width and depth.
function form(parent,mat,sections,segments=14) {
  const xyz=[],faces=[];
  for(const [i,[y,w,d=w,z=0]] of sections.entries()) {
    for(let j=0;j<segments;j++) {
      const a=2*PI*j/segments;
      xyz.push(w*sin(a),y,z+d*cos(a));
      const k=i*segments+j, n=i*segments+(j+1)%segments;
      if(i>0) faces.push(k-segments,n-segments,k, n-segments,n,k);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.computeVertexNormals();
  return mesh(parent,geo,mat);
}
function face(parent,batter=false) {
  const node=group(parent), {skin,hair,trim,green,gold,lid}=kit;
  oval(node,skin,.108,.14,.111,0,.016,.01);
  oval(node,hair,.115,.118,.09,0,.045,-.042);
  for (const side of [-1,1]) {
    oval(node,skin,.021,.039,.026,side*.105,.008,-.004);
    oval(node,hair,.016,.009,.012,side*.047,.033,.108);
    oval(node,hair,.023,.006,.012,side*.045,.05,.107).rotation.z=side*.16;
  }
  oval(node,skin,.021,.031,.026,0,.005,.113);
  oval(node,kit.shadow,.029,.005,.008,0,-.051,.108);
  const cap=group(node,0,.072,0);
  cap.rotation.x=.075;
  form(cap,batter?lid:green,[[0,.131,.14],[.05,.13,.14],[.089,.098,.114],[.106,.05,.052],[.11,0]],18);
  oval(cap,batter?lid:trim,.137,.017,.112,0,0,.113).rotation.x=.055;
  oval(cap,gold,.024,.03,.008,0,.049,.138);
  oval(cap,batter?lid:green,.015,.02,.009,0,.05,.142);
  if(batter) {
    oval(cap,lid,.131,.125,.139,0,-.009,-.026);
    oval(cap,lid,.128,.108,.119,0,-.055,-.056);
    cord(cap,kit.red,.007,[-.118,-.081,-.081],[0,-.102,-.166],[.118,-.081,-.081]);
    for(const s of [-1,1]) {
      oval(cap,lid,.035,.112,.063,s*.11,-.042,-.01);
      oval(cap,kit.hair,.022,.03,.025,s*.131,-.056,-.006);
      for (let j=0;j<3;j++) oval(cap,kit.shoe,.012,.007,.01,s*.121,.04,j*.032-.055);
    }
  }
  return node;
}
const fabric = new THREE.MeshLambertMaterial({vertexColors:true});
