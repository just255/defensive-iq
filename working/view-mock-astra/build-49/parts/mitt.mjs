import { legCap, legRing, loopPanels, mirrored, panel, panels, surface, wristGirth } from './shapes.mjs';

// Clockwise in the pattern laid out from heel to crown. The dip between
// the thumb and crown supplies the two selvages of the fixed web.
const pattern = [
  [-.22,.08],[-.44,.34],[-.54,.62],[-.54,.90],[-.48,1.07],[-.37,1.10],
  [-.29,1.02],[-.245,.82],[-.13,.79],[-.045,.85],[-.075,1.34],
  [.02,1.405],[.29,1.41],[.49,1.32],[.66,1.13],[.735,.87],
  [.72,.62],[.61,.39],[.39,.17],[.23,.08],
];
const shaped = (x,h,z) => [x-.22*h,-h,z];
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);

function padding(m) {
  const outside = pattern.map(([x,h])=>shaped(x,h,.34+.14*h));
  const contour = (t,depth) => pattern.map(([x,h],i)=>{
    const center=i>=3 && i<=7 ? -.405 : i>=9 && i<=11 ? .31 : .09;
    return shaped(x+(center-x)*t,h+(.69-h)*t,depth(x,h));
  });
  const crown=contour(.10,(x,h)=>.435+.22*h+.10*Math.abs(x));
  const lip=contour(.29,(_,h)=>.405+.16*h);
  m.rawhide.push(...loopPanels(outside,crown),...loopPanels(crown,lip));

  // A broad low palm surrounded by steep banks. The floor is bounded by
  // the heel, the thumb saddle and the far wall on the little-finger side.
  const floor = [[-.13,.40],[-.35,.64],[-.405,.92],[-.34,.74],[-.11,.75],[.02,.79],
    [.07,1.13],[.29,1.14],[.47,.97],[.49,.74],[.38,.52],[.17,.385]]
    .map(([x,h])=>shaped(x,h,.377+.046*h-.04*x));
  const anchor=[0,0,1,2,2,2,2,3,4,5,6,6,7,7,8,9,9,10,11,11];
  for(let i=0;i<lip.length;i++) {
    const j=(i+1)%lip.length, a=floor[anchor[i]], b=floor[anchor[j]];
    const bank=i>=2 && i<=6 ? m.leather : m.web;
    bank.push(...(a===b ? [[lip[i],lip[j],a]] : panel(lip[i],lip[j],b,a)));
  }
  for (const [a,b,c] of [[1,2,3],[0,1,3],[0,3,4],[0,4,11],[4,5,11],[5,6,7],[5,7,8],[5,8,9],[5,9,10],[5,10,11]]) m.web.push([floor[a],floor[b],floor[c]]);

  const back=pattern.map(([x,h])=>shaped(.94*x,.69+.96*(h-.69),-.30+.20*h+.10*Math.abs(x)));
  const shoulder=pattern.map(([x,h])=>shaped(1.02*x,.69+1.02*(h-.69),.075));
  m.leather.push(...loopPanels(back,shoulder),...loopPanels(shoulder,outside));
  const p=shaped(.03,.42,-.36), q=shaped(.06,.82,-.37), r=shaped(.30,1.13,-.215);
  const facet=(...pts)=>{ for(let i=1;i<pts.length-1;i++) m.leather.push([pts[0],pts[i+1],pts[i]]); };
  facet(p,...back.slice(1,4),q);
  facet(back[7],...back.slice(3,7)); facet(q,back[3],back[7]); facet(q,back[7],back[8]); facet(q,back[8],back[9]);
  facet(r,q,back[9],back[10],back[11],back[12],back[13],back[14]);
  facet(q,r,back[14],back[15],back[16]); facet(p,q,back[16],back[17],back[18]);
  // Recess the finger opening into the heel, with a blind leather lining.
  const base=[back[18],back[19],back[0],back[1],p];
  const hole=[[.20,.26],[.18,.175],[-.11,.175],[-.13,.26],[.02,.34]]
    .map(([x,h])=>shaped(x,h,-.286));
  m.leather.push(...loopPanels(hole,base));
  const lining=hole.map(([x,y,z])=>[x,y,z+.038]);
  m.web.push(...loopPanels(lining,hole));
  for(let i=1;i<4;i++) m.web.push([lining[0],lining[i+1],lining[i]]);

  for(const [low,high] of [[.82,.925],[.965,1.065]]) {
    const strap=(h)=>{
      const t=(h-.82)/.245, start=mix(pattern[7],pattern[5],t);
      const end=mix(pattern[9],pattern[10],(h-.82)/.245*.85);
      return [shaped(start[0]-.022,start[1],.27),shaped(end[0]+.025,end[1],.23)];
    };
    const [a,b]=strap(low), [d,c]=strap(high);
    const face=[a,d,c,b], underside=face.map(([x,y,z])=>[x,y,z-.068]);
    m.web.push(...panel(...face),...panel(...underside.slice().reverse()),...loopPanels(underside,face));
  }
}

export const mitt={
  name:'mitt',joint:'wrist.L',group:'catcher',slot:'glove',
  build(body,joints,side='L') {
    const m={leather:[],rawhide:[],web:[]};
    padding(m);
    const g=wristGirth(body);
    const width=.75*body.hand+.25*.185*g;
    const make=(color,faces,scale)=>surface(color,side==='L'?faces:mirrored(faces),scale,joints.at['wrist.'+side]);
    // Cant the bowl out from the thigh while keeping the band square on the wrist.
    const angle=28*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
    const fit=([u,v,d])=>{
      const x=u*width,y=v*body.hand,z=d*.185*g;
      return [c*x+s*z-.07*y,y,c*z-s*x];
    };
    const ring=(h,w,d)=>legRing(.005*g,h*body.hand,w*g,d*g,d*g);
    const top=ring(.11,.040,.046), bottom=ring(-.185,.046,.051);
    const strap=[...legCap(top),...panels(bottom,top),...legCap(bottom).map(f=>f.reverse())];
    return [...Object.entries(m).map(([color,faces])=>make(color,faces.map(f=>f.map(fit)),[1,1,1])),
      make('rawhide',strap,[1,1,1])];
  },
};



