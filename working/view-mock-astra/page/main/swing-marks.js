const TAP_COLOR = '#7de3ff';
ui.park.style.setProperty('--tap-color', TAP_COLOR);
// Where `pitch` crossed the plate, in its own color.
function drawPitchMark(pitch) {
  if(!ahead(pitch.crossing)) return;
  const {x,y}=screen(pitch.crossing);
  ellipse(ctx,x,y,6.5,6.5,pitch.type.color,'#142430',2);
  ellipse(ctx,x,y,1.7,1.7,'#fff4d9');
}
// The swing: a dot at the tap. In review (`pitch` given) also the line from the tap to the crossing, the aim error on
// the plate plane, and on contact, below both, the bat over the ball and its mark (bb-1547: the ball is met on the
// pitcher's side of the bat). Look around can put any of them behind the camera: a mark is drawn only when all its points
// are ahead of it.
function drawSwing({point,contact},pitch=null) {
  const tap=screen(point);
  if(pitch) {
    const at=pitch.crossing, plate=screen(at);
    if(contact.contact) {
      if(ahead(at)) {
        const r=screenRadius(at,TL.Bat.BALL_R);
        ellipse(ctx,plate.x,plate.y,r,r,'#fffdf5','#0c172a',1.6);
      }
      drawPitchMark(pitch);
      drawSwungBat(at,contact);
    }
    if(ahead(point) && ahead(at)) {
      const error=[[tap.x,tap.y],[plate.x,plate.y]];
      shape(ctx,error,null,'#0c172a99',4);
      shape(ctx,error,null,'#fff3d8',2);
    }
  }
  if(ahead(point)) ellipse(ctx,tap.x,tap.y,4,4,TAP_COLOR,'#0c172a',1.8);
}
// The batter's bat where `contact` had it, for the ball at `at`. All of it is ahead of the camera when its box is.
function drawSwungBat(at,contact) {
  const {place,size}=batAt(at,contact,new TL.Bat());
  const onPlate=(along,across)=>{const p=place(along,across);return v(p.x,p.y,at.z)};
  const {sweetToTipIn:tip,lengthIn,barrelRadiusIn:r}=size;
  if(![tip-lengthIn,tip].every(along=>ahead(onPlate(along,r)) && ahead(onPlate(along,-r)))) return;
  drawBat(ctx,(along,across)=>{
    const {x,y}=screen(onPlate(along,across));
    return [x,y];
  },size);
}
