// Page side: one redraw, what is drawn vs what is ahead (worked out from camera world direction, not from ahead()).
export function look() {
  const {game,camera,render,THREE}=proof, ctx=document.getElementById('overlay').getContext('2d');
  const P=CanvasRenderingContext2D.prototype, log=[]; let now=[];
  ctx.fill=(...a)=>{if(a[0]) log.push('bat');P.fill.apply(ctx,a)};
  ctx.ellipse=(...a)=>{log.push('e'+(a[2]===6.5?'M':a[2]===4?'D':a[2]===1.7?'m':'B'+a[2]));P.ellipse.apply(ctx,a)};
  ctx.beginPath=()=>{now=[];P.beginPath.call(ctx)};
  ctx.lineTo=(...a)=>{now.push(a);P.lineTo.apply(ctx,a)};
  ctx.stroke=(...a)=>{if(!a[0]&&ctx.strokeStyle==='#fff3d8'&&ctx.lineWidth===2) log.push('line');P.stroke.apply(ctx,a)};
  let threw='';
  try { render(); } catch(e) { threw=e.message.slice(0,120); }
  for(const k of ['fill','ellipse','beginPath','lineTo','stroke']) delete ctx[k];
  const seq=log.filter((x,i)=>x!==log[i-1]), dir=camera.getWorldDirection(new THREE.Vector3());
  const depth=p=>p.clone().sub(camera.position).dot(dir);
  const at=game.pitch.crossing, tap=game.swing.point, c=game.swing.contact;
  const {place,size:s}=__b.batAt(at,c,__b.bat());
  const ends=[s.sweetToTipIn-s.lengthIn,s.sweetToTipIn].map(a=>{const p=place(a,0);return depth(new THREE.Vector3(p.x,p.y,at.z))});
  // The crossing's and the tap's discs; the play's ball ring (markBall) is drawn first and is not graded here.
  const has=k=>seq.includes(k), bi=seq.indexOf('eM');
  const ball=log.some((x,i)=>x.startsWith('eB')&&log[i+1]==='eM');
  const want={ball:depth(at)>0,marker:depth(at)>0,bat:Math.min(...ends)>0,line:depth(at)>0&&depth(tap)>0,dot:depth(tap)>0};
  const got={ball,marker:has('eM'),bat:has('bat'),line:has('line'),dot:has('eD')};
  const bad=Object.keys(want).filter(k=>want[k]!==got[k]);
  const order=['eM','bat','line','eD'].map(k=>seq.lastIndexOf(k)).filter(i=>i>=0);
  return {threw,bad,got,seq:seq.join(' ').slice(0,200),ordered:order.every((v,i)=>!i||v>order[i-1]),depth:+depth(at).toFixed(3),ends:ends.map(x=>+x.toFixed(3)),
    R:camera.position.distanceTo(proof.orbit.target),az:proof.orbit.getAzimuthalAngle()*180/Math.PI};
}
