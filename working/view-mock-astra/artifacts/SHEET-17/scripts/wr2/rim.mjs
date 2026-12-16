// Page side, in flight at A or B: the shallowest ball while it is still shown, over the Camera panel's slider extremes, for
// pitches all over and past the zone; and whether the real overlay throws at the last shown ms.
export function rim() {
  const {camera,game,render,baseball,pitchAt,THREE,makePitch,LEVELS,throwPitch,delivery,RELEASE}=proof;
  const ids=['height','tilt','fill'], el=ids.map(i=>document.getElementById(i)), p=game.pitch;
  const out={disabled:el.map(e=>e.disabled).join(),phase:game.phase,n:0,minDepth:1e9,threw:0,last:''};
  const put=(h,t)=>{el[0].value=h;el[1].value=t;for(const e of el.slice(0,2)) e.dispatchEvent(new Event('input'))};
  for(const h of [.35,.7,1.05,1.4,1.75]) for(const tilt of [-32,-20,-10,0,12]) {
    put(h,tilt);
    for(const dx of [-.6,0,.6]) for(const dy of [-.9,-.45,0,.45,.9]) {
      const dir=camera.getWorldDirection(new THREE.Vector3());
      for(const ms of [0,p.flightMs/2,p.flightMs,p.caughtMs-.01]) {
        const q=pitchAt(p,ms); if(ms>p.flightMs/2){q.x+=dx;q.y+=dy}
        baseball.position.copy(q); baseball.visible=true; game.phase='flight'; p.progress=ms/p.flightMs; out.n++;
        const depth=q.clone().sub(camera.position).dot(dir);
        if(depth<out.minDepth) Object.assign(out,{minDepth:depth,h,tilt,dy,ms});
        try { render(); } catch(e) { out.threw++; out.last=JSON.stringify({h,tilt,dy,ms,depth,y:q.y,m:e.message.slice(0,90)}); }
      }
    }
  }
  return out;
}
