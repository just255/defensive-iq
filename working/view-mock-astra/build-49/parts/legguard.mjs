import { backedPatch, panel, panels, paddedSurface, sidedPiece } from './shapes.mjs';

// The inside skin follows the same tooling as the face. The returns are
// especially visible at the open back and along the scalloped ends.
function shell(rows,inset) {
  const faces=rows.slice(1).flatMap((r,i)=>panels(rows[i],r));
  return [...faces,...backedPatch(faces,inset)];
}

function legScale(b) {
  return .6*b.calfGirth+.4*b.thighGirth;
}

// Transverse sections through the knee's sliding shells. Each station
// specifies its polar angle about the hinge, distance from it and half-width.
function arc(b,stations,origin=0,crown=false) {
  const g=legScale(b);
  const rows=stations.map(([angle,radius,width,endSweep])=>
    (origin===0 ? [-1,-.79,.79,1] : [-1,-.53,.53,1]).map(u=>{
      const edge=Math.abs(u)===1;
      const a=(angle+(edge?endSweep:0))*Math.PI/180;
      const r=radius*g;
      const x=Math.max(u*width*g,-b.hipWidth/2+.002);
      const capEdge=edge && origin===0;
      const yRadius=capEdge ? r*.63 : r;
      const zRadius=edge ? r*(capEdge ? .16 : .54) : r;
      return [x,origin+yRadius*Math.sin(a),zRadius*Math.cos(a)];
    }));
  const inset=([x,y,z])=>[x*.95,origin+(y-origin)*.965,z*.955];
  if (!crown) return shell(rows,inset);
  const [bottom,middle,top]=rows;
  const brow=[-.078,.078].map(x=>[x*g,.098*g,.162*g]);
  const faces=[...panels(bottom,middle),
    ...panels(middle.slice(1,3),brow),...panels(brow,top.slice(1,3)),
    [middle[0],middle[1],brow[0]],...panel(middle[0],brow[0],top[1],top[0]),
    [middle[2],middle[3],brow[1]],...panel(brow[1],middle[3],top[3],top[2])];
  return [...faces,...backedPatch(faces,inset)];
}

function thigh(b) {
  // The narrow distal tongue disappears under the cap at rest and rolls
  // into view between calf and thigh in a squat.
  const length=b.thigh, g=legScale(b);
  const high=Math.atan2(.56*length,.117*g);
  return [['navy',arc(b,[
    [-66,.140,.050,4],[-24,.113,.064,3],
    [38,.125,.078,-2],
    [high*180/Math.PI,Math.hypot(.56*length/g,.117),.073,-2],
  ],-length)]];
}

function knee(b) {
  const upper=arc(b,[[-25,.171,.088,6],
    [9,.155,.095,0],[54,.206,.097,6]],0,true);
  const lower=arc(b,[[-61,.167,.078,4],[-18,.154,.078,-2]]);
  return [['navy',[...upper,...lower]]];
}

function shin(b) {
  const g=b.calfGirth;
  // A shallow central keel opens into wide facets at the calf; the two
  // outer planes turn back to the sides of the sock.
  const row=(h,w,front,side,sweep)=>[-1,-.71,0,.71,1].map(u=>{
    const k=Math.abs(u);
    return [u*w*g,h*b.shin+sweep*k, k===1 ? side*g : front*g*(1-.32*k)];
  });
  const rows=[row(-1+.064/b.shin,.052,.052,-.008,.001),
    row(-.46,.078,.081,-.011,-.003),row(-.130*legScale(b)/b.shin,.076,.067,-.005,-.005)];
  const plate=shell(rows,([x,y,z])=>[x*.925,y,z-.005]);
  const bands=[];
  for(const [h,back] of [[-1+.079/b.shin,.061],[-.728,.078],[-.615,.087]]) {
    // Two broad rear corners. The strap ends taper into the wing.
    const outline=hOffset=>{
      const y=h*b.shin+hOffset;
      const a=rows[0][4], upper=rows[1][4], t=(y-a[1])/(upper[1]-a[1]);
      const w=.966*(a[0]+t*(upper[0]-a[0]));
      const z=a[2]+t*(upper[2]-a[2])-.001;
      const outside=[[-w,y,z],[-w*.71,y,-back*g],[w*.71,y,-back*g],[w,y,z]];
      const inner=i=>outside[i].map((v,k)=>k===0?v*.96:k===2?v+.004:v);
      return [...outside,inner(2),inner(1),outside[0]];
    };
    const low=outline(-.012), high=outline(.012);
    const lid=r=>[[r[0],r[1],r[5]],[r[1],r[2],r[4],r[5]],[r[2],r[3],r[4]]];
    bands.push(...panels(high,low),...lid(low),...lid(high).map(f=>f.reverse()));
  }
  return [['navy',plate],['steel',bands]];
}

function foot(b) {
  const w=.059*b.footWidth*Math.sqrt(b.foot/.285);
  const rows=[
    [.59,-.004,.068,.50,-.014], [.42,.030,.068,.32,.008],
    [.421,.054,.078,.075,.050],
  ].map(([front,height,width,side,sideHeight])=>[-1,-.53,.53,1].map(u=>{
    const edge=Math.abs(u)===1;
    return [u*width*(edge ? Math.max(w/.059,b.calfGirth) : w/.059),
      edge ? sideHeight : height,b.foot*(edge ? side : front)];
  }));
  return [['navy',paddedSurface([...panels(rows[0],rows[1]),...panels(rows[1],rows[2])],.005)]];
}

export function legguard(side) {
  return [['thigh','hip',thigh],['knee','knee',knee],['shin','knee',shin],['foot','ankle',foot]]
    .map(([name,joint,model])=>({...sidedPiece('guard_'+name,joint,side,'legguard',model),group:'catcher'}));
}

