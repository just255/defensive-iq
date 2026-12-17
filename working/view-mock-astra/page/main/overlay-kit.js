const overlay=$('overlay'), ctx=overlay.getContext('2d');
function screen(point) {
  const ndc=point.clone().project(camera);
  return {x:(ndc.x+1)*viewWidth/2,y:(1-ndc.y)*viewHeight/2};
}
// The drawn radius, px, of a ball `r` m in radius at `point`, measured along the camera's right axis: above 0 for any
// point ahead of the camera.
function screenRadius(point,r) {
  const right=v().setFromMatrixColumn(camera.matrixWorld,0);
  return screen(point.clone().addScaledVector(right,r)).x-screen(point).x;
}
// Is the point in front of the camera? (project() mirrors points behind it.)
function ahead(point) {
  return point.clone().applyMatrix4(camera.matrixWorldInverse).z<0;
}
// A dashed screen line through 3D points, broken where a point is behind the camera.
function trail(points,color,width) {
  let run=[];
  const flush=()=>{if(run.length>1)shape(ctx,run,null,color,width);run=[];};
  for(const p of points) {
    if(!ahead(p)) {flush();continue;}
    const {x,y}=screen(p);
    run.push([x,y]);
  }
  flush();
}
// The batted ball's flight on screen, from contact until a fielder first holds it or the play decides it.
function battedTrail(play,until=Infinity) {
  const points=[];
  for(const s of play.frames) {
    if(s.t>until || s.holder) break;
    points.push(s.ball);
  }
  return points;
}
// A ring around the ball (it is under a pixel far out) and its shadow dot on the ground below it.
function markBall(position) {
  if(!ahead(position)) return;
  const point=screen(position);
  const r=screenRadius(position,BALL_R);
  const ground=v(position.x,0,position.z);
  if(position.y>.05 && ahead(ground)) {
    const g=screen(ground);
    ctx.save();ctx.globalAlpha=.55;
    shape(ctx,[[g.x,g.y],[point.x,point.y]],null,'#fff3d855',1);
    ellipse(ctx,g.x,g.y,3.2,1.4,'#08191d99');
    ctx.restore();
  }
  ellipse(ctx,point.x,point.y,Math.max(r+.6,4.5),Math.max(r+.6,4.5),null,'#fff1bcdd',1.5);
}
