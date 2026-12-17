// The ball's two paints, its skin and its hot stitches, draw the same seam and the same stitches across it.
const seamAt=(x,w,h)=>h/2+65*sin(x*4*PI/w);
// A stitch every `every` px along the seam, `long` and `thick` px.
function stitch(g,w,h,every,long,thick) {
  for(let x=-2*every;x<=w+2*every;x+=every) {
    g.save();g.translate(x,seamAt(x,w,h));g.rotate(.55+Math.atan(1.6*cos(x*4*PI/w)));
    g.fillRect(-thick/2,-long/2,thick,long);g.restore();
  }
}
const paintLeather=()=>paint(512,256,(g,w,h)=>{
  g.fillStyle='#fff9e4';g.fillRect(0,0,w,h);
  g.fillStyle='#a83926';
  for(let x=0;x<w;x++) g.fillRect(x,seamAt(x,w,h)-1.7,1.2,3.4);
  stitch(g,w,h,7,16,3);
});
// Each row of HEAT is one pass of light along the seam, [color, alpha, its width, the spread of light round it], px: first the
// scorched leather, then the orange band, then the white-hot core, which is the stitches' color too (bb-1674).
const HEAT=[['#571f05',.5,40,24],['#ff4e04',.75,30,18],['#ff7a12',1,21,8],['#ffc23a',1,11,4],['#fffbe0',1,5,2]];
const paintHeat=()=>paint(512,256,(g,w,h)=>{
  g.lineJoin='round';
  for(const [color,alpha,width,spread] of HEAT) {
    g.strokeStyle=g.shadowColor=color;
    Object.assign(g,{globalAlpha:alpha,lineWidth:width,shadowBlur:spread});
    g.beginPath();
    for(let x=-60;x<=w+60;x+=2) g.lineTo(x,seamAt(x,w,h));
    g.stroke();
  }
  Object.assign(g,{fillStyle:HEAT.at(-1)[0],shadowColor:'#ff8a1a',shadowBlur:4});
  stitch(g,w,h,14,32,5);
});
const baseball = mesh(scene,new THREE.SphereGeometry(BALL_R,32,18),new THREE.MeshLambertMaterial({
  map:paintLeather(),emissive:0x656158,transparent:true
}));
baseball.renderOrder=4;
baseball.visible=false;
// Hot stitches: a second skin on the ball, hot where the stitches are and clear over the leather. Hidden until asked for.
const stitchGlow=mesh(baseball,baseball.geometry,new THREE.MeshBasicMaterial({map:paintHeat(),transparent:true,depthWrite:false}));
stitchGlow.renderOrder=5;
// `strength` 0 is the plain ball, 1 the hottest.
function glowStitches(strength) {
  stitchGlow.visible=strength>0;
  stitchGlow.material.opacity=strength;
}
glowStitches(0);
