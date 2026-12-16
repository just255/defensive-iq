// SHEET-17 fix round 1, the check by hand. build-17/look-around.sh swaps this in for forgive-proof.mjs in a scratch copy,
// so shoot.mjs's `forgive` runs it: the drawn radii at cameras A and B; then a contact, "Look around", a 280 px drag and a
// zoom to 40 m.
export const BATS={}, COLLISION={};

// One redraw at the camera as it is: what it threw, whether the crossing is ahead, and what reached the canvas.
function redraw() {
  const {game,camera,render}=proof, ctx=document.getElementById('overlay').getContext('2d');
  const at=game.pitch.crossing.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const art=[], dots=[], real=CanvasRenderingContext2D.prototype;
  ctx.fill=(...xs)=>{if(xs[0]) art.push(1);real.fill.apply(ctx,xs)};
  ctx.ellipse=(...xs)=>{dots.push(+xs[2].toFixed(3));real.ellipse.apply(ctx,xs)};
  let threw='';
  try { render(); } catch(e) { threw=e.message.slice(0,140); }
  finally { delete ctx.fill; delete ctx.ellipse; }
  return {depth:+(-at).toFixed(2),bat:art.length>0,radii:dots,threw};
}

export async function forgiveSpec({go,evaluate,shot,hitCase,rigInstall},testPage) {
  const open=async search=>{await go(testPage+search);await evaluate(rigInstall)};
  const look=()=>evaluate(`document.querySelector('[data-cam="L"]').click()`);
  const drawn=()=>evaluate('('+redraw+')()');
  const contact=async()=>{
    await open('?level=hs&seed=forgive');
    console.log('contact',JSON.stringify(await evaluate(`(${hitCase})('hs','A',0,0,0,2,-1.5,0)`)));
    await evaluate('proof.hitEnd()');
    await look();
  };
  // The drawn radii at cameras A and B, all four levels: the ball's rim through the flight, then the review's marks.
  // Look around cannot be chosen while a pitch is under way (updateUI), so A and B are the flight's only cameras.
  for(const level of ['youth','13u','hs','mlb']) for(const cam of ['A','B']) {
    await open('?level='+level+'&seed=forgive');
    await evaluate(`(${hitCase})('${level}','${cam}',0,0,0,2,-1.5,0)`);
    const radii=`(()=>{
      const ctx=document.getElementById('overlay').getContext('2d'), out=[];
      ctx.ellipse=(x,y,r,...xs)=>{out.push(r);CanvasRenderingContext2D.prototype.ellipse.call(ctx,x,y,r,...xs)};
      proof.render(); delete ctx.ellipse; return out.join(' ');
    })()`;
    for(const share of [0,.5,.9]) {
      await evaluate(`kit.step(proof.game.pitch.releaseAt+${share}*proof.game.pitch.flightMs)`);
      console.log('radius',level,cam,'flight',share,await evaluate(radii));
    }
    await evaluate('proof.hitEnd()');
    console.log('radius',level,cam,'review',await evaluate(radii));
  }
  await contact();
  await evaluate(`(()=>{const c=document.getElementById('field'), b=c.getBoundingClientRect();
    c.setPointerCapture=()=>{}; c.releasePointerCapture=()=>{};
    window.drag=(type,x)=>c.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,
      buttons:type==='pointerup'?0:1,clientX:b.left+40+x,clientY:b.top+200,pageX:b.left+40+x,pageY:b.top+200,bubbles:true}));
    drag('pointerdown',0)})()`);
  for(let x=0;x<=280;x+=20) {
    await evaluate(`drag('pointermove',${x})`);
    console.log('drag',x,JSON.stringify(await drawn()),await evaluate('proof.orbit.getAzimuthalAngle()*180/Math.PI'));
  }
  await evaluate("drag('pointerup',280)");
  await contact();
  for(const d of [60,52,49,47,46,45,44,43,42,41,40]) {
    await evaluate(`(()=>{const o=proof.orbit;proof.camera.position.sub(o.target).setLength(${d}).add(o.target);
      try { o.update(); } catch { proof.camera.updateMatrixWorld(); }})()`);
    console.log('zoom',d,JSON.stringify(await drawn()));
  }
  await shot('look-around-40m');
  // Two turned views with the plate in the frame: from center field, where the old radius was negative, and from near home.
  for(const [name,d,polar,az] of [['look-around-center-field',12,80,170],['look-around',64,84,6]]) {
    await evaluate(`(()=>{const o=proof.orbit;
      proof.camera.position.setFromSphericalCoords(${d},${polar}*Math.PI/180,${az}*Math.PI/180).add(o.target);o.update()})()`);
    console.log(name,JSON.stringify(await drawn()));
    await shot(name);
  }
}
