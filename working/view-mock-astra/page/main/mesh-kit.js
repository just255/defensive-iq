const {PI, sin, cos, abs} = Math;
const mix = (a,b,f) => a + (b-a)*f;
const v = (x,y,z) => new THREE.Vector3(x,y,z);
const put = (parent, node, x=0,y=0,z=0) => {
  parent.add(node);
  node.position.set(x,y,z);
  return node;
};
const group = (parent,...xyz) => put(parent,new THREE.Group(),...xyz);
const mesh = (parent, geo, mat, ...xyz) => put(parent,new THREE.Mesh(geo,mat),...xyz);
const plain = color => new THREE.MeshBasicMaterial({color});
const matte = color => new THREE.MeshLambertMaterial({color});
const cube = new THREE.BoxGeometry();
function block(parent, material, w,h,d, ...xyz) {
  const node = mesh(parent,cube,material,...xyz);
  node.scale.set(w,h,d);
  return node;
}
function randomStream(seed) {
  return () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
}
function paint(w,h,draw) {
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  // Kept in the page's own memory: a phone drops graphics memory in the background, and three paints these back from here.
  draw(c.getContext('2d',{willReadFrequently:true}), w,h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  return tex;
}
