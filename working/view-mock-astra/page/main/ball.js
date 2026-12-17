// The ball's two paints, its skin and its stitches' glow, draw the same stitches: once for each of `blurs`, the spread of light
// round them, px.
const paintBall=(leather,thread,blurs=[0])=>paint(512,256,(g,w,h)=>{
  g.fillStyle=leather;g.fillRect(0,0,w,h);
  g.fillStyle=g.shadowColor=thread;
  for(const blur of blurs) {
    g.shadowBlur=blur;
    for(let i=0;i<w;i++) {
      const a=i*4*PI/w, y=h/2+65*sin(a);
      g.fillRect(i,y-1.7,1.2,3.4);
      if(i%7===0) {
        g.save();g.translate(i,y);g.rotate(.55+Math.atan(1.6*cos(a)));
        g.fillRect(-1.5,-8,3,16);g.restore();
      }
    }
  }
});
const baseball = mesh(scene,new THREE.SphereGeometry(BALL_R,32,18),new THREE.MeshLambertMaterial({
  map:paintBall('#fff9e4','#a83926'),emissive:0x656158,transparent:true
}));
baseball.renderOrder=4;
baseball.visible=false;
// Hot stitches: a second skin on the ball, orange where the stitches are and clear over the leather. Hidden until asked for.
const stitchGlow=mesh(baseball,baseball.geometry,new THREE.MeshBasicMaterial({
  color:'#ff5a08',alphaMap:paintBall('#000','#fff',[34,24,16,16]),transparent:true,depthWrite:false
}));
stitchGlow.material.alphaMap.colorSpace=THREE.NoColorSpace;   // it holds amounts, not colors
stitchGlow.renderOrder=5;
// `strength` 0 is the plain ball, 1 the hottest.
function glowStitches(strength) {
  stitchGlow.visible=strength>0;
  stitchGlow.material.opacity=strength;
}
glowStitches(0);
