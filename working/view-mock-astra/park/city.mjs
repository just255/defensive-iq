import{Group as Group3,Mesh as Mesh7}from"three";import{AdditiveBlending as AdditiveBlending3,BufferAttribute as BufferAttribute4,BufferGeometry as BufferGeometry4,Points,ShaderMaterial as ShaderMaterial6,Vector4 as Vector43}from"three";import{BufferAttribute,BufferGeometry}from"three";function makeWriter(layout,room=4096){let names=Object.keys(layout),lists=Object.fromEntries(names.map(name2=>[name2,new layout[name2].Kind(room*layout[name2].size)])),count=0;function made2(listOf){let geometry=new BufferGeometry;for(let name2 of names){let{size,Kind}=layout[name2];geometry.setAttribute(name2,new BufferAttribute(listOf(name2,size),size,Kind!==Float32Array))}return geometry.computeBoundingSphere(),geometry}return{get count(){return count},add(...values){if(count===room){room*=2;for(let name2 of names){let more=new layout[name2].Kind(room*layout[name2].size);more.set(lists[name2]),lists[name2]=more}}names.forEach((name2,i)=>{let{size}=layout[name2],list=lists[name2],from=count*size,value=values[i];for(let k=0;k<size;k+=1)list[from+k]=value[k]}),count+=1},geometry(){return made2((name2,size)=>lists[name2].slice(0,count*size))},sorted(by,sortOf){let groups=new Map;for(let i=0;i<count;i+=3){let sort=sortOf(lists[by][i*layout[by].size]);groups.has(sort)||groups.set(sort,[]),groups.get(sort).push(i)}return new Map([...groups].map(([sort,starts])=>[sort,made2((name2,size)=>{let list=new layout[name2].Kind(starts.length*3*size);return starts.forEach((from,i)=>list.set(lists[name2].subarray(from*size,(from+3)*size),i*3*size)),list})]))}}}var known=new Map,tone=hex=>(known.has(hex)||known.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))),known.get(hex)),dimmed=([r,g,b],by)=>[Math.min(255,r*by),Math.min(255,g*by),Math.min(255,b*by)];import{DataTexture as DataTexture4,LinearFilter as LinearFilter5,RGBAFormat as RGBAFormat3,Vector2,Vector3 as Vector32}from"three";import{DoubleSide as DoubleSide2,MeshBasicMaterial,ShaderMaterial as ShaderMaterial4,Vector3}from"three";import{Box3,BufferAttribute as BufferAttribute2,BufferGeometry as BufferGeometry2,Color,Group,Mesh,Sphere,SRGBColorSpace}from"three";import{ClampToEdgeWrapping,DataTexture,DoubleSide,FloatType,LinearFilter,LinearMipmapLinearFilter,NearestFilter,NoColorSpace,RGBAFormat,ShaderMaterial}from"three";var __defProp=Object.defineProperty,__export=(target,all)=>{for(var name2 in all)__defProp(target,name2,{get:all[name2],enumerable:!0})},fixed_default={id:"fixed",choices:[{id:"concrete",label:"Concrete",tones:{aisle:"#bcc0b9",nosing:"#a8985f",letter:"#34434a",picture:"#ffffff","trousers-navy":"#3b5563","trousers-denim":"#587084","trousers-charcoal":"#3a3f45","trousers-khaki":"#8e7f61","trousers-brown":"#5f4c3e","skin-1":"#ecbf9f","skin-2":"#dba682","skin-3":"#c78d66","skin-4":"#a8734f","skin-5":"#84573d","skin-6":"#62412f","skin-1-neck":"#bd997f","skin-2-neck":"#af8568","skin-3-neck":"#9f7152","skin-4-neck":"#865c3f","skin-5-neck":"#6a4631","skin-6-neck":"#4e3426","skin-1-arm":"#d4ac8f","skin-2-arm":"#c59575","skin-3-arm":"#b37f5c","skin-4-arm":"#976847","skin-5-arm":"#774e37","skin-6-arm":"#583a2a","cap-navy":"#3a5666","cap-ink":"#2b3e4a","cap-slate":"#5a6f79","cap-sand":"#c2b9a4","cap-red":"#8d4d45","hair-black":"#2f2a28","hair-brown":"#54402f","hair-chestnut":"#74503a","hair-blond":"#b39663","hair-gray":"#a3a5a2"}}]},metal_default={id:"metal",label:"Metal",swatch:["top"],choices:[{id:"steel",label:"Steel",tones:{top:"#c8d8da",front:"#8aa0a6",panel:"#5b7682"}},{id:"charcoal",label:"Charcoal",tones:{top:"#6b7479",front:"#474f54",panel:"#363d42"}},{id:"bone",label:"Bone",tones:{top:"#ece7da",front:"#bdb7a8",panel:"#948e80"}}]},pads_default={id:"pads",label:"Pads",swatch:["light"],choices:[{id:"green",label:"Green",tones:{light:"#2b5b4e",dark:"#21483f",top:"#6eb999"}},{id:"blue",label:"Deep blue",tones:{light:"#2e4d70",dark:"#243d5a",top:"#7c9dc0"}},{id:"brick",label:"Brick red",tones:{light:"#81483d",dark:"#683930",top:"#c69483"}}]},seats_default={id:"seats",label:"Seats",swatch:["pan"],choices:[{id:"lake",label:"Lake blue",tones:{pan:"#5f8a9a",lip:"#365c6b",back:"#4c7688",foot:"#28424e",panWorn:"#7da2ae",backWorn:"#668c9b",iron:"#2c383d",plate:"#c9c3ae"}},{id:"fern",label:"Fern green",tones:{pan:"#6f9480",lip:"#40604f",back:"#5b7f6c",foot:"#2d443a",panWorn:"#8caa99",backWorn:"#779786",iron:"#2b3632",plate:"#c9c3ae"}},{id:"clay",label:"Clay",tones:{pan:"#b08474",lip:"#744f44",back:"#9a6d5e",foot:"#4e3831",panWorn:"#c49f92",backWorn:"#b0897b",iron:"#38302d",plate:"#c9c3ae"}}]},LIT=.14,lighter=hex=>`#${[1,3,5].map(i=>{let part3=parseInt(hex.slice(i,i+2),16);return Math.round(part3+(255-part3)*LIT).toString(16).padStart(2,"0")}).join("")}`,six=(...hexes)=>Object.fromEntries(hexes.flatMap((hex,i)=>[[`shirt-${i+1}`,hex],[`shirt-${i+1}-lit`,lighter(hex)]])),shirts_default={id:"shirts",label:"Shirts",swatch:["shirt-1","shirt-2","shirt-3","shirt-4","shirt-5","shirt-6"],choices:[{id:"mixed",label:"Mixed",tones:six("#36607a","#e0dbcb","#759389","#ac6055","#4e788e","#6c6573")},{id:"home-blues",label:"Home blues",tones:six("#2f5473","#e3dfd2","#5f86a0","#3f6d8c","#8aa5b3","#53606f")},{id:"warm",label:"Warm",tones:six("#9c574c","#e4d9c3","#b98d6a","#7d4a4a","#c0a27a","#75675f")}]},structure_default={id:"structure",label:"Structure",swatch:["wall"],choices:[{id:"slate",label:"Slate",tones:{floor:"#2a4a58",wall:"#416566",cap:"#658595",end:"#28434f",beam:"#6f8c96",under:"#22404d"}},{id:"graphite",label:"Graphite",tones:{floor:"#43494f",wall:"#61686d",cap:"#8d959a",end:"#3c4247",beam:"#8a9297",under:"#353b40"}},{id:"sandstone",label:"Sandstone",tones:{floor:"#857c6d",wall:"#a59b8a",cap:"#c8beae",end:"#7a7163",beam:"#b0a695",under:"#696155"}}]},parts=[["fixed",fixed_default],["metal",metal_default],["pads",pads_default],["seats",seats_default],["shirts",shirts_default],["structure",structure_default]];for(let[name2,part3]of parts)if(part3.id!==name2)throw new Error("src/colors/"+name2+'.mjs has the id "'+part3.id+'"; it must be the file name');var colors_default=Object.fromEntries(parts),COUNT=100;function streamFrom(seed){let state=seed;return()=>(state=state*48271%2147483647,state/2147483647)}var next=streamFrom(5813),between2=(low,high3)=>low+(high3-low)*next();function shuffled(list){let left=[...list];return list.map(()=>left.splice(Math.floor(next()*left.length),1)[0])}function dealt(shares){let all=Object.entries(shares).flatMap(([name2,count])=>Array(count).fill(name2));if(all.length!==COUNT)throw new Error(`shares for ${Object.keys(shares).join(", ")} add up to ${all.length}, not ${COUNT}`);return shuffled(all)}var spread=()=>shuffled(Array.from({length:COUNT},(_,i)=>i/COUNT));function ranks(){let found=Array(COUNT).fill(null),rank=COUNT-1;for(;rank>=0;){let free2=found.flatMap((taken,place2)=>taken===null?[place2]:[]),from=free2[Math.floor(next()*free2.length)],group=1+Math.floor(next()*next()*4);for(let i=0;i<group&&rank>=0&&found[(from+i)%COUNT]===null;i+=1)found[(from+i)%COUNT]=rank,rank-=1}return found}var columns={seated:dealt({lap:34,knees:22,leaning:18,crossed:14,heart:12}),cheering:dealt({high:34,fist:26,wide:22,clap:18}),build:dealt({child:7,grown:93}),shirt:dealt({"shirt-1":25,"shirt-2":18,"shirt-3":14,"shirt-4":13,"shirt-5":18,"shirt-6":12}),skin:dealt({"skin-1":22,"skin-2":26,"skin-3":19,"skin-4":14,"skin-5":11,"skin-6":8}),head:dealt({"cap-navy":34,"cap-ink":14,"cap-slate":9,"cap-sand":5,"cap-red":5,"hair-black":10,"hair-brown":10,"hair-chestnut":6,"hair-blond":3,"hair-gray":4}),rank:ranks(),phase:spread(),delay:spread(),spirit:dealt({calm:12,lively:88})},everyone=Array.from({length:COUNT},(_,place2)=>{let{build,spirit,delay,...own2}=Object.fromEntries(Object.entries(columns).map(([name2,column])=>[name2,column[place2]]));return{...own2,hasCap:own2.head.startsWith("cap-"),size:build==="child"?between2(.72,.78):between2(.94,1.05),delay:delay*.6,lively:spirit==="calm"?0:between2(.6,1)}}),trousers=dealt({"trousers-navy":36,"trousers-denim":22,"trousers-charcoal":16,"trousers-khaki":16,"trousers-brown":10}),PEOPLE=everyone.map((person,place2)=>Object.freeze({...person,trousers:trousers[place2]})),placeOf=(section,row3,seat)=>(section*53+row3*37+seat)%COUNT;function isTaken(place2,crowd){if(!(crowd>=0&&crowd<=100))throw new Error(`the crowd is ${crowd}; it must be 0 to 100`);return PEOPLE[place2].rank<crowd}var rowsOf=rows=>Array.from({length:rows},(_,i)=>i+1),seatedIn=({index,shape,rows,crowd})=>rowsOf(rows).flatMap(row3=>Array.from({length:shape.seats(row3)},(_,seat)=>({row:row3,seat,place:placeOf(index,row3,seat)}))).filter(({place:place2})=>isTaken(place2,crowd)).map(({row:row3,seat,place:place2})=>({row:row3,seat,person:PEOPLE[place2]})),HAIR=1e-9;function sub(a,b){let less2=[];for(let i=0;i<a.length;i+=1)less2.push(a[i]-b[i]);return less2}var dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];function unit(v){let length=Math.sqrt(dot(v,v));if(!(length>HAIR))throw new Error("a face or an edge has no size");return[v[0]/length,v[1]/length,v[2]/length]}function areaVector(points){let[from]=points,sum=[0,0,0];for(let i=1;i<points.length-1;i+=1){let part3=cross(sub(points[i],from),sub(points[i+1],from));for(let k=0;k<3;k+=1)sum[k]+=part3[k]}return sum}var middle=points=>[0,1,2].map(i=>points.reduce((sum,p)=>sum+p[i],0)/points.length),normalOf=({points})=>unit(areaVector(points)),cuts=[],cutOf=count=>cuts[count]??=Array.from({length:count-2},(_,i)=>[0,i+1,i+2]).flat(),countOf=({points})=>cutOf(points.length).length/3,trianglesOf=({points})=>points.slice(2).map((_,i)=>cutOf(points.length).slice(3*i,3*i+3).map(corner=>points[corner])),spans=(length,most)=>Math.max(1,Math.ceil(length/most-1e-6));function facesOf(part3,...given){try{return part3.build(...given).map(face=>({...face,part:part3.id}))}catch(error){throw new Error(`${part3.id}: ${error.message}`,{cause:error})}}var SIDES={top:[["left","front","top"],["right","front","top"],["right","back","top"],["left","back","top"]],bottom:[["left","back","bottom"],["right","back","bottom"],["right","front","bottom"],["left","front","bottom"]],front:[["left","front","bottom"],["right","front","bottom"],["right","front","top"],["left","front","top"]],back:[["right","back","bottom"],["left","back","bottom"],["left","back","top"],["right","back","top"]],left:[["left","back","bottom"],["left","front","bottom"],["left","front","top"],["left","back","top"]],right:[["right","front","bottom"],["right","back","bottom"],["right","back","top"],["right","front","top"]]},valueAt=(size,...at2)=>typeof size=="function"?size(...at2):size,plain=(x,back2,up2)=>[x,up2,-back2];function boxSides(box){let place2=([side22,depth,level2])=>{let back2=box[depth],x=valueAt(box[side22],back2),up2=valueAt(box[level2],back2,x);if(![x,back2,up2].every(Number.isFinite))throw new Error(`the ${level2} ${depth} ${side22} corner is not finite: ${x}, ${back2}, ${up2}`);return{x,back:back2,up:up2}},before=(key,low,high3)=>{if(!(high3[key]-low[key]>HAIR))throw new Error(`a block has no size or is inside out: ${key} goes from ${low[key]} to ${high3[key]}`)};for(let depth of["front","back"]){for(let level2 of["bottom","top"])before("x",place2(["left",depth,level2]),place2(["right",depth,level2]));for(let side22 of["left","right"])before("up",place2([side22,depth,"bottom"]),place2([side22,depth,"top"]))}return before("back",place2(["left","front","top"]),place2(["left","back","top"])),Object.entries(SIDES).map(([name2,corners2])=>({name:name2,points:corners2.map(corner=>{let{x,back:back2,up:up2}=place2(corner);return plain(x,back2,up2)})}))}function placed(at2,sides){let moved2=sides.map(side22=>({...side22,points:side22.points.map(([x,up2,z])=>at2(x,-z,up2))})),center=middle(moved2.flatMap(({points})=>points));for(let side22 of moved2)dot(normalOf(side22),sub(side22.points[0],center))<0&&side22.points.reverse();return moved2}var heightOf=(p,{normal,through})=>normal[0]*(p[0]-through[0])+normal[1]*(p[1]-through[1])+normal[2]*(p[2]-through[2]);function bevelPlane(a,b,size){let[na,nb]=[normalOf(a),normalOf(b)],[onEdge]=a.points.filter(p=>Math.abs(heightOf(p,{normal:nb,through:b.points[0]}))<HAIR);if(!onEdge)throw new Error(`the sides ${a.name} and ${b.name} share no edge to bevel`);let cos4=dot(na,nb),inA=unit(na.map((v,i)=>cos4*v-nb[i])),inB=unit(nb.map((v,i)=>cos4*v-na[i]));return{normal:unit(cross(unit(cross(na,nb)),sub(inA,inB))),through:onEdge.map((v,i)=>v+size*inA[i])}}function cutOff(points,plane){let height=points.map(p=>heightOf(p,plane)),kept=[],cut2=[];return points.forEach((p,i)=>{let j=(i+1)%points.length,[h,k]=[height[i],height[j]];if(h<=HAIR&&kept.push(p),Math.abs(h)<=HAIR&&cut2.push(p),h>HAIR&&k<-HAIR||h<-HAIR&&k>HAIR){let point=p.map((v,axis)=>v+(points[j][axis]-v)*(h/(h-k)));kept.push(point),cut2.push(point)}}),{kept,cut:cut2}}function around(points,normal){let center=middle(points),first=unit(sub(points[0],center)),second=cross(normal,first),angle=p=>Math.atan2(dot(sub(p,center),second),dot(sub(p,center),first));return points.toSorted((p,q)=>angle(p)-angle(q))}function bevelled(sides,edge2,size){let[first,second]=edge2.split("-").map(name2=>sides.find(side22=>side22.name===name2));if(!first||!second)throw new Error(`there is no edge "${edge2}" to bevel`);let plane=bevelPlane(first,second,size),corners2=[];return[...sides.map(side22=>{let{kept,cut:cut2}=cutOff(side22.points,plane);for(let point of cut2)corners2.some(other=>Math.hypot(...sub(point,other))<1e-7)||corners2.push(point);return{...side22,points:kept}}),{name:edge2,like:first.name,points:around(corners2,plane.normal)}]}function block(at2,{left,right,front:front3,back:back2,bottom,top:top32,draw,slot,tone:tone2,tones={},bevel={size:0,edges:[]},whole=!1,...unknown}){for(let name2 of Object.keys(unknown))throw new Error(`a block has no setting "${name2}"`);if(!slot||!tone2)throw new Error("a block needs a slot and a tone");for(let[name2,value]of Object.entries(draw)){let allowed2=name2==="left"||name2==="right"?[!0,!1,"loose"]:[!0,!1];if(!Object.hasOwn(SIDES,name2)||!allowed2.includes(value))throw new Error(`draw.${name2} is ${value}; it must be ${allowed2.join(" or ")}, on one of ${Object.keys(SIDES).join(", ")}`)}let sides=bevel.edges.reduce((made2,edge2)=>bevelled(made2,edge2,bevel.size),boxSides({left,right,front:front3,back:back2,bottom,top:top32}));return placed(at2,sides).filter(({name:name2,like=name2})=>draw[like]).map(({name:name2,like=name2,points})=>({points,slot,tone:tones[like]??tone2,...draw[name2]==="loose"&&{end:name2},...whole&&{whole}}))}function solid(at2,corners2,faces){let toLeft2=name2=>name2.endsWith("R")?`${name2.slice(0,-1)}L`:name2,made2=new Map,point=name2=>(made2.has(name2)||made2.set(name2,pointAt2(name2)),made2.get(name2)),pointAt2=name2=>{let twin=name2.endsWith("L")?`${name2.slice(0,-1)}R`:name2;if(!corners2[name2]&&!corners2[twin])throw new Error(`there is no corner "${name2}"`);let[across2,back2,up2]=corners2[name2]??corners2[twin].map((v,i)=>i===0?-v:v);if(![across2,back2,up2].every(Number.isFinite))throw new Error(`the corner ${name2} is not finite: ${across2}, ${back2}, ${up2}`);return at2(across2,back2,up2)};return faces.flatMap(({corners:names,twin,slot,tone:tone2})=>{if(!slot||!tone2)throw new Error(`the face ${names.join(", ")} needs a slot and a tone`);return[names,...twin?[names.map(toLeft2).toReversed()]:[]].map(list=>({points:list.map(point),slot,tone:tone2,whole:!0}))})}function bar(at2,{middle:middle2,deep,tall,top:top32,...rest}){return block(at2,{...rest,front:middle2-deep/2,back:middle2+deep/2,bottom:(back2,x)=>valueAt(top32,back2,x)-tall,top:top32})}function posts(at2,{from,to,most,ends,middle:middle2,wide:wide2,...rest}){let count=spans(to-from,most);return Array.from({length:count+1},(_,i)=>i).filter(i=>(i>0||ends[0])&&(i<count||ends[1])).flatMap(i=>{let x=from+(to-from)*i/count;return block(at2,{...rest,whole:!0,left:x-wide2/2,right:x+wide2/2,front:middle2-wide2/2,back:middle2+wide2/2})})}var numbers_exports={};__export(numbers_exports,{AISLE_RAIL:()=>AISLE_RAIL,BACK_WALL:()=>BACK_WALL,BEAM:()=>BEAM,BEVEL:()=>BEVEL,COLUMN:()=>COLUMN,COVER:()=>COVER,DEGREE:()=>DEGREE,END_WALL:()=>END_WALL,FIELD_WALL:()=>FIELD_WALL,FLOOR_THICK:()=>FLOOR_THICK,HALF_AISLE:()=>HALF_AISLE,NOSING:()=>NOSING,PAD:()=>PAD,POST_SPACING:()=>POST_SPACING,RAIL:()=>RAIL,RAIL_PANEL:()=>RAIL_PANEL,SEAT:()=>SEAT,SEAT_FRONT:()=>SEAT_FRONT,SEAT_WIDTH:()=>SEAT_WIDTH,SUNK:()=>SUNK,SUPPORT_CLEAR:()=>SUPPORT_CLEAR});var SEAT_WIDTH=.52,SEAT_FRONT=.35,HALF_AISLE=.6,SEAT={wide:.47,front:SEAT_FRONT,back:.78,top:.43,pan:.1,high:.8,thick:.06,foot:.36},AISLE_RAIL={high:.91,wide:.05,bar:.05,end:.12,long:2,gap:1},NOSING=.05,POST_SPACING=2,DEGREE=Math.PI/180,FLOOR_THICK=.1,FIELD_WALL={length:4.5,thick:.22},END_WALL={thick:.2,up:.3,down:1.1},BEVEL=.04,BACK_WALL={deep:.3,panel:.15},COVER={side:.1,back:.02},PAD={thick:.08,foot:.08,lip:.12,wide:2,step:.01},RAIL={thick:.1,low:.66,aisle:.91,high:1.07,endRows:3,bar:.08,post:.07,aislePost:.09,lap:.05,clear:.002},RAIL_PANEL={thick:.03,clear:.1,into:.02},SUNK=.005,BEAM={wide:.3,deep:.6,down:.482},COLUMN={wide:.4,rows:6,apart:1.5},SUPPORT_CLEAR=.03,SEATED_FROM=[0,.6,0],FEET_FROM=[0,.245,0],TRUNK={chestR:[.165,.505,.51],ridgeR:[.145,.665,.54],collarR:[.045,.53,.505],chinR:[.07,.495,.625],browR:[.095,.485,.785],napeR:[.06,.65,.52],crownFrontR:[.066,.53,.88],crownBackR:[.07,.65,.865],bill:[0,.41,.78],armOutR:[.235,.525,.465],armInR:[.125,.53,.51]},BELOW={seated:{hemFrontR:[.15,.47,0],hemBackR:[.16,.69,0],waistR:[.15,.54,.15],kneeR:[.165,.14,.135],toeR:[.15,.15,-.405],heelR:[.145,.27,-.405]},standing:{hemFrontR:[.145,.12,.86],hemBackR:[.135,.305,.86],waistR:[.12,.225,1.2],kneeR:[.156,.125,.6],toeR:[.15,.13,0],heelR:[.145,.28,0]}},STANDS_UP=.8,UP=[0,-.355,STANDS_UP],ARM={elbow:.047,hand:.046,front:.035,ridge:.055},SEATED={lap:{lean:0,arms:{elbow:[.187,.525,.205],hand:[.085,.36,.17]}},knees:{lean:4,arms:{elbow:[.187,.455,.215],hand:[.115,.27,.165]}},leaning:{lean:20,arms:{elbow:[.185,.29,.21],hand:[.045,.175,.22]}},crossed:{lean:-2,arms:{elbow:[.187,.475,.275],hand:[-.1,.45,.295]},left:{elbow:[.187,.475,.205],hand:[-.1,.45,.195]}},heart:{lean:0,arms:{elbow:[.187,.475,.29],hand:[-.06,.445,.4]},left:{elbow:[.187,.525,.205],hand:[.1,.36,.17]}}},CHEERING={high:{lean:-3,arms:{elbow:[.187,.17,1.55],hand:[.165,.12,1.81]}},fist:{lean:0,arms:{elbow:[.187,.16,1.55],hand:[.17,.11,1.81]},left:{elbow:[.187,.2,1.03],hand:[.18,.13,.81]}},wide:{lean:-3,arms:{elbow:[.195,.13,1.49],hand:[.198,.08,1.73]}},clap:{lean:0,arms:{elbow:[.198,.13,1.47],hand:[.05,.08,1.73]}}},SHIRT={slot:"shirts",of:"shirt"},LIT_SHIRT={...SHIRT,as:"lit"},SKIN={slot:"fixed",of:"skin"},NECK={...SKIN,as:"neck"},FOREARM={...SKIN,as:"arm"},HEAD={slot:"fixed",of:"head"},TROUSERS={slot:"fixed",of:"trousers"},FACES=[...four(["kneeL","kneeR","waistR","waistL"],TROUSERS),...four(["toeL","toeR","kneeR","kneeL"],TROUSERS),...four(["heelR","heelL","waistL","waistR"],TROUSERS),...four(["heelR","waistR","kneeR","toeR"],TROUSERS,!0),...four(["hemFrontL","hemFrontR","chestR","chestL"],SHIRT),...four(["chestL","chestR","ridgeR","ridgeL"],LIT_SHIRT),...four(["hemBackR","hemBackL","ridgeL","ridgeR"],SHIRT),{corners:["hemFrontR","hemBackR","chestR"],twin:!0,...SHIRT},{corners:["hemBackR","ridgeR","chestR"],twin:!0,...SHIRT},...four(["chinL","chinR","browR","browL"],SKIN),...four(["collarL","collarR","chinR","chinL"],NECK),{corners:["collarR","napeR","chinR"],twin:!0,...NECK},{corners:["chinR","napeR","browR"],twin:!0,...SKIN},...four(["browR","napeR","crownBackR","crownFrontR"],HEAD,!0),...four(["napeR","napeL","crownBackL","crownBackR"],HEAD),...four(["crownFrontL","crownFrontR","crownBackR","crownBackL"],HEAD),...four(["elbowInR","elbowOutR","armOutR","armInR"],LIT_SHIRT,!0),{corners:["elbowOutR","elbowR","armOutR"],twin:!0,...SHIRT},{corners:["elbowR","elbowInR","armInR"],twin:!0,...SHIRT},{corners:["elbowR","armInR","armOutR"],twin:!0,...SHIRT},...four(["handInR","handOutR","elbowOutR","elbowInR"],FOREARM,!0),{corners:["handOutR","elbowR","elbowOutR"],twin:!0,...FOREARM},{corners:["elbowR","handInR","elbowInR"],twin:!0,...FOREARM},{corners:["elbowR","handOutR","handInR"],twin:!0,...FOREARM}],CAP=[{corners:["browL","bill","crownFrontL"],...HEAD},{corners:["bill","browR","crownFrontR"],...HEAD},{corners:["bill","crownFrontR","crownFrontL"],...HEAD},{corners:["browL","browR","bill"],...HEAD}],HAIR2=four(["browL","browR","crownFrontR","crownFrontL"],HEAD);function four([a,b,c,d],paint2,twin=!1){return[[a,b,c],[a,c,d]].map(corners2=>({corners:corners2,twin,...paint2}))}var plus=(a,b,times=1)=>a.map((v,i)=>v+b[i]*times);function leaned([across2,back2,up2],degrees){let[c,s]=[Math.cos(degrees*DEGREE),Math.sin(degrees*DEGREE)],away=back2-SEATED_FROM[1];return[across2,SEATED_FROM[1]+away*c-up2*s,up2*c+away*s]}function arm(shoulder,elbow,hand){let[upper,lower2]=[unit(plus(elbow,shoulder,-1)),unit(plus(hand,elbow,-1))],square2=(way,axis)=>unit(plus(way,axis,-dot(way,axis))),bend=unit(plus(upper,lower2)),atElbow=square2(square2([1,0,0],upper),bend),atHand=square2(atElbow,lower2),behind=cross(atElbow,bend),front3=plus(elbow,behind,-ARM.front);return{elbowOutR:plus(front3,atElbow,ARM.elbow),elbowInR:plus(front3,atElbow,-ARM.elbow),elbowR:plus(elbow,behind,ARM.ridge),handOutR:plus(hand,atHand,ARM.hand),handInR:plus(hand,atHand,-ARM.hand)}}var toLeft=corners2=>Object.fromEntries(Object.entries(corners2).map(([name2,[across2,...rest]])=>[name2.replace(/R$/,"L"),[-across2,...rest]]));function corners(poses,pose,below,rise=[0,0,0]){if(!Object.hasOwn(poses,pose))throw new Error(`there is no pose "${pose}"; there are: ${Object.keys(poses).join(", ")}`);let{lean,arms,left=arms}=poses[pose],trunk=Object.fromEntries(Object.entries(TRUNK).map(([name2,corner])=>[name2,plus(leaned(corner,lean),rise)])),shoulder=plus(trunk.armOutR,trunk.armInR).map(v=>v/2),[right,other]=[arms,left].map(({elbow,hand})=>arm(shoulder,elbow,hand));return{...trunk,...below,...right,...toLeft(other)}}var sized=(all,size,from,up2)=>Object.fromEntries(Object.entries(all).map(([name2,corner])=>[name2,corner.map((v,i)=>from[i]+(v-from[i])*size+(i===2?up2:0))])),flat=(across2,back2,up2)=>[across2,up2,-back2];function bodyAt(at2,person){let paint2=({of,as,...face})=>of?{...face,tone:[person[of],...as?[as]:[]].join("-")}:face,faces=[...FACES,...person.hasCap?CAP:HAIR2].map(paint2),seated=solid(at2,sized(corners(SEATED,person.seated,BELOW.seated),person.size,SEATED_FROM,SEAT.top),faces),standing=solid(at2,sized(corners(CHEERING,person.cheering,BELOW.standing,UP),person.size,FEET_FROM,0),faces);return seated.map((face,i)=>({...face,moved:standing[i].points}))}function worked(person){let numbers=new Map,places3=[[],[]],numberOf2=(point,twin)=>(numbers.has(point)||(numbers.set(point,numbers.size),[point,twin].forEach(([across2,up2,toward2],i)=>places3[i].push([across2,-toward2,up2]))),numbers.get(point));return{faces:bodyAt(flat,person).map(({points,moved:moved2,slot,tone:tone2})=>({three:points.map((point,k)=>numberOf2(point,moved2[k])),slot,tone:tone2,normal:normalOf({points}),movedNormal:normalOf({points:moved2})})),places:places3}}var bodies=new WeakMap;function bodyOf(person){return bodies.has(person)||bodies.set(person,worked(person)),bodies.get(person)}var trianglesOfBody=person=>bodyOf(person).faces.length;function figure(at2,person){let{faces,places:places3}=bodyOf(person),[seated,standing]=places3.map(list=>list.map(([across2,back2,up2])=>at2(across2,back2,up2)));return faces.map(({three:[a,b,c],slot,tone:tone2,normal,movedNormal})=>({points:[seated[a],seated[b],seated[c]],moved:[standing[a],standing[b],standing[c]],normal,movedNormal,slot,tone:tone2,whole:!0}))}var sheet_exports={};__export(sheet_exports,{CELLS:()=>CELLS,CELL_WIDE:()=>CELL_WIDE,COLUMNS:()=>COLUMNS,FILLED:()=>FILLED,PER_METER:()=>PER_METER,REACH:()=>REACH,SEAT_PIXELS:()=>SEAT_PIXELS,SHEET:()=>SHEET,STRIP:()=>STRIP,VIEW:()=>VIEW,WHITE:()=>WHITE,cellOf:()=>cellOf,onStrip:()=>onStrip,paintSheet:()=>paintSheet,sheetShapes:()=>sheetShapes});var LIGHT={top:1,front:.9,side:.72,back:.7,bottom:.42},PARK=.06,parkLight=([parkX])=>1+PARK*parkX;function shade([x,y,z],park){return(x*x*LIGHT.side+y*y*(y>0?LIGHT.top:LIGHT.bottom)+z*z*(z>0?LIGHT.front:LIGHT.back))*parkLight(park)}var colorsOf=(stand2,index,shirts,catalog2)=>({...catalog2.find("tiers",stand2.tier).defaults.colors,...stand2.colors,...stand2.sections[index].colors,shirts});function paintOf({slot,tone:tone2},colors,catalog2){let{id,tones}=catalog2.color(slot,colors[slot]),hex=tones[tone2];if(!/^#[0-9a-f]{6}$/.test(hex))throw new Error(`the ${slot} color "${id}" has no right tone "${tone2}": ${hex}`);return[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}var shaded=(part3,shade22)=>Math.min(1,part3*shade22);function checkShade(shade22,{slot,tone:tone2}){if(!Number.isFinite(shade22))throw new Error(`a ${slot} ${tone2} face has no shade`)}function tint(face,colors,catalog2){return checkShade(face.shade,face),paintOf(face,colors,catalog2).map(part3=>shaded(part3,face.shade))}var SHEET={wide:1024,tall:512},SEAT_PIXELS=20,PER_METER=SEAT_PIXELS/SEAT_WIDTH,FILLED=.5,VIEW={above:10,back:.3},ROOM=4,CELL_WIDE=SEAT_PIXELS+2*ROOM,COLUMNS=Math.floor(SHEET.wide/CELL_WIDE),STRIP={seats:48,bands:{front:{top:0,tall:12},pan:{top:12,tall:10},back:{top:22,tall:14}}},WHITE={left:976,top:4,wide:32,tall:28},PICTURES=[{name:"seated",up:60,down:8,of:({points})=>points},{name:"standing",up:80,down:10,of:({moved:moved2})=>moved2}],PEOPLE_TOP=Math.max(...Object.values(STRIP.bands).map(({top:top32,tall})=>top32+tall)),CELLS=stacked();function stacked(){let top32=PEOPLE_TOP,cells={};for(let{name:name2,up:up2,down}of PICTURES)cells[name2]={top:top32,up:up2,tall:up2+down},top32+=Math.ceil(PEOPLE.length/COLUMNS)*(up2+down);if(top32>SHEET.tall)throw new Error(`the pictures of the people end at ${top32}; the sheet is ${SHEET.tall} tall`);return cells}var REACH=Math.max(...Object.values(CELLS).map(({up:up2})=>up2))/PER_METER;function cellOf(place2,picture){if(!Object.hasOwn(CELLS,picture))throw new Error(`there is no picture "${picture}"; there are: ${Object.keys(CELLS).join(", ")}`);if(!PEOPLE[place2])throw new Error(`there is no place ${place2}; there are ${PEOPLE.length}, from 0`);let{top:first,up:up2,tall}=CELLS[picture],left=place2%COLUMNS*CELL_WIDE,top32=first+Math.floor(place2/COLUMNS)*tall;return{left,top:top32,wide:CELL_WIDE,tall,middle:left+CELL_WIDE/2,floor:top32+up2}}function onStrip(band,seat,across2,share){if(!(seat>=0&&seat<STRIP.seats))throw new Error(`the sheet has ${STRIP.seats} seats side by side, and none with the number ${seat}`);let{top:top32,tall}=STRIP.bands[band];return[(seat+.5)*SEAT_PIXELS+across2*PER_METER,top32+(1-share)*tall]}var[SIN,COS]=[Math.sin(VIEW.above*DEGREE),Math.cos(VIEW.above*DEGREE)],TO_EYE=[0,SIN,COS],at=(across2,back2,up2)=>[across2,up2,-back2];function personShapes(place2,{name:name2,of},colors,catalog2){let{middle:middle2,floor:floor3}=cellOf(place2,name2),onSheet=([x,up2,z])=>[middle2+x*PER_METER,floor3-(up2-(z+VIEW.back)*(SIN/COS))*PER_METER],nearness=({points})=>points.reduce((sum,point)=>sum+dot(point,TO_EYE),0)/points.length;return figure(at,PEOPLE[place2]).map(face=>({...face,points:of(face)})).map(face=>({...face,normal:normalOf(face)})).filter(({normal})=>dot(normal,TO_EYE)>0).toSorted((a,b)=>nearness(a)-nearness(b)).map(({points,normal,slot,tone:tone2})=>({points:points.map(onSheet),color:tint({slot,tone:tone2,shade:shade(normal,normal)},colors,catalog2),place:place2,picture:name2}))}var gray=light=>[light,light,light];function stripShapes(catalog2){let{pattern}=catalog2.find("pieces","seat");return Array.from({length:STRIP.seats},(_,seat)=>seat).flatMap(seat=>pattern.map(({band,light,corners:corners2})=>({points:corners2.map(([across2,share])=>onStrip(band,seat,across2,share)),color:gray(light)})))}function sheetShapes(catalog2,shirts){let colors={shirts,fixed:catalog2.find("colors","fixed").choices[0].id},{left,top:top32,wide:wide2,tall}=WHITE;return[...stripShapes(catalog2),{points:[[left,top32],[left,top32+tall],[left+wide2,top32+tall],[left+wide2,top32]],color:gray(1)},...PICTURES.flatMap(picture=>PEOPLE.flatMap((_,place2)=>personShapes(place2,picture,colors,catalog2)))]}var sharesEdge=(one2,other)=>one2.points.filter(([x,y])=>other.points.some(corner=>corner[0]===x&&corner[1]===y)).length===2;function fillsOf(shapes){let inked=shapes.map(shape=>({...shape,ink:`rgb(${shape.color.map(v=>Math.round(255*v)).join(", ")})`})),groupOf=({picture,place:place2,ink})=>`${picture} ${place2} ${ink}`,alike=Map.groupBy(inked,groupOf),fills=[];for(let shape of inked){let group=alike.get(groupOf(shape)),later=group.slice(group.indexOf(shape)+1).filter(other=>sharesEdge(shape,other));fills.at(-1)?.ink!==shape.ink&&fills.push({ink:shape.ink,parts:new Set});for(let part3 of[shape,...later])fills.at(-1).parts.add(part3)}return fills}function paintSheet({paint:paint2},shapes){return paint2(SHEET.wide,SHEET.tall,canvas=>{for(let{ink,parts:parts82}of fillsOf(shapes)){canvas.fillStyle=ink,canvas.beginPath();for(let{points:[first,...others]}of parts82){canvas.moveTo(...first);for(let point of others)canvas.lineTo(...point);canvas.closePath()}canvas.fill()}})}var float=value=>Number.isInteger(value)?value.toFixed(1):String(value),CIRCLE=float(2*Math.PI),SWAY={from:3,to:6,aside:.032,forward:.022},CLIMB={slow:.4,quick:.3},BOUNCE={from:1.5,to:2.5,high:.06,back:.045},ROCK={reach:.244,most:.015,full:1.25},ROOM2=`${float(SEAT_WIDTH/2)} - ${float(ROCK.reach)} * size`,REACH2={arm:1.08,hand:1.37,over:.1},ARMS={swing:.085,drop:.15,elbow:.05,back:.05},NOD={rate:1.1,forward:.035},mixed=times=>`fract(phase * ${float(times)})`,wave=cycles=>`sin(${CIRCLE} * (${cycles}))`,hop=cycles=>`(0.5 - 0.5 * cos(${CIRCLE} * (${cycles})))`,between22=({from,to},share)=>`mix(${float(from)}, ${float(to)}, ${share})`,part=reach2=>`clamp((toY - y + ${float(SEAT.top)} - ${float(reach2)} * size) / (${float(REACH2.over)} * size), 0.0, 1.0)`,eased=share=>`${share} * ${share} * ${share} * (${share} * (${share} * 6.0 - 15.0) + 10.0)`,person_default={id:"person",reads:["time","cheer","still"],moved:["toX","toY","toZ"],own:["phase","delay","lively","size","seat","turn"],formulas:{moves:"1.0 - still",rises:"floor(lively + 0.5)",climbed:`clamp((cheer - delay) / mix(${float(CLIMB.slow)}, ${float(CLIMB.quick)}, clamp(lively * 2.5 - 1.5, 0.0, 1.0)), 0.0, 1.0)`,up:`moves * rises * ${eased("climbed")}`,over:"up * (1.5 - 0.5 * up)",height:"max(mix(y, toY, up) - seat, 0.0)",calm:"moves * (1.0 - up) * max(y - seat, 0.0) * max(y - seat, 0.0)",nod:`(1.0 - rises) * cheer * ${float(NOD.forward)} * ${hop(`time * ${float(NOD.rate)} + phase`)}`,beat:`time * ${between22(BOUNCE,mixed(61))} + ${mixed(23)}`,hop:hop("beat"),bounce:"up * up * lively * hop",leap:`bounce * ${float(BOUNCE.high)}`,arm:part(REACH2.arm),hand:part(REACH2.hand),drop:`up * up * (1.0 - hop) * ${mixed(47)}`,rock:`up * up * (1.0 - arm) * clamp(${ROOM2}, 0.0, ${float(ROCK.most)}) * clamp(height * height / ${float(ROCK.full**2)}, 0.0, 1.0)`,sway:`calm * ${float(SWAY.aside)} * ${wave(`time / ${between22(SWAY,mixed(37))} + phase`)}`,aside:`sway + rock * ${wave("beat * 0.5")}`,forward:`calm * (${float(SWAY.forward)} * ${wave(`time / ${between22(SWAY,mixed(71))} + ${mixed(13)}`)} + nod) - bounce * height * ${float(BOUNCE.back)} + arm * up * (1.0 - up) * ${float(4*ARMS.swing)} - hand * drop * ${float(ARMS.back)}`,lit:"up",atX:"mix(x, toX, over) + aside * cos(turn) + forward * sin(turn)",atY:`mix(y, toY, up) + leap - drop * mix(arm * ${float(ARMS.elbow)}, ${float(ARMS.drop)}, hand)`,atZ:"mix(z, toZ, over) + forward * cos(turn) - aside * sin(turn)"}},COUNT2=float(PEOPLE.length),LEGS=.58,{moves,rises,climbed,up,beat,hop:hop2,bounce,leap,calm,sway}=person_default.formulas,ofPicture=value=>`mix(${float(value(CELLS.seated))}, ${float(value(CELLS.standing))}, standing)`;function rowOf({rank,phase,delay,lively,size}){if(!(delay>=0&&delay<1))throw new Error(`the person of rank ${rank} has the delay ${delay}; it must be at least 0 and under 1, for it shares a number with the rank`);return[rank+delay,phase,lively,size]}var crowd_strip_default={id:"crowd-strip",reads:["time","cheer","still"],own:["start","count","crowd"],spot:["along","above"],perSpot:[[SEAT_PIXELS,0],[0,-PER_METER]],finds:{chair:"clamp(floor(along), 0.0, count - 1.0)",place:`start + chair - ${COUNT2} * floor((start + chair + 0.5) / ${COUNT2})`},table:{names:["ranked","phase","lively","size"],rows:PEOPLE.map(rowOf)},formulas:{delay:"fract(ranked)",taken:"clamp(0.0 - floor(floor(ranked) - crowd), 0.0, 1.0)",moves,rises,climbed,up,beat,hop:hop2,bounce,leap,standing:"floor(up + 0.5)",lift:`(up - standing) * (${float(STANDS_UP)} * size - ${float(SEAT.top)})`,y:`above - leap - lift * clamp((above - leap) / (${float(LEGS)} + lift), 0.0, 1.0)`,seat:float(SEAT.top),calm,room:`mix(1.0, ${ROOM2}, standing)`,sway:`clamp(${sway}, 0.0 - room, room)`,line:`floor((place + 0.5) / ${float(COLUMNS)})`,sheetX:`(place - line * ${float(COLUMNS)} + 0.5) * ${float(CELL_WIDE)} + ((along - chair - 0.5) * ${float(SEAT_WIDTH)} - sway) * ${float(PER_METER)}`,sheetY:`${ofPicture(({top:top32,up:over})=>top32+over)} + line * ${ofPicture(({tall})=>tall)} - y * ${float(PER_METER)}`,isShown:`taken * clamp(floor(${ofPicture(({up:over})=>over)} - y * ${float(PER_METER)}) + 1.0, 0.0, 1.0)`}},parts2=[["crowd-strip",crowd_strip_default],["person",person_default]];for(let[name2,part3]of parts2)if(part3.id!==name2)throw new Error("src/motions/"+name2+'.mjs has the id "'+part3.id+'"; it must be the file name');var motions_default=Object.fromEntries(parts2),aisle_rail_default={id:"aisle-rail",build({shape,tier:tier2,rows}){let{high:high3,wide:wide2,bar:bar22,end,long,gap}=AISLE_RAIL,tread=tier2.run/tier2.stepsInRow,across2={left:-wide2/2,right:wide2/2,slot:"metal",tone:"front",whole:!0},sides={front:!0,back:!0,left:!0,right:!0},top32=back2=>shape.line(back2)+high3,foot22=back2=>tier2.base+Math.floor(back2/tread)*tier2.rise/tier2.stepsInRow,post=front3=>block(shape.at,{...across2,front:front3,back:front3+wide2,bottom:foot22(front3)-SUNK,top:back2=>top32(back2)-bar22,draw:sides});return Array.from({length:Math.floor((rows+gap)/(long+gap))},(_,i)=>i*(long+gap)*tier2.run).flatMap(start2=>{let[front3,back2]=[start2+end,start2+long*tier2.run-end];return[...post(front3),...post(back2-wide2),...block(shape.at,{...across2,front:front3,back:back2,bottom:at2=>top32(at2)-bar22,top:top32,tones:{top:"top"},draw:{top:!0,bottom:!0,...sides}})]})}},SIGNS={0:["00 20 24 04 00"],1:["10 14"],2:["04 24 22 02 00 20"],3:["04 24 20 00","02 22"],4:["04 02 22","24 20"],5:["24 04 02 22 20 00"],6:["24 04 00 20 22 02"],7:["04 24 10"],8:["00 20 24 04 00","02 22"],9:["22 02 04 24 20 00"],A:["00 03 14 23 20","02 22"],B:["00 04 14 23 12 02","12 21 10 00"],C:["24 04 00 20"],D:["00 04 14 23 21 10 00"],E:["24 04 00 20","02 12"],F:["24 04 00","02 12"],G:["24 04 00 20 22 12"],H:["00 04","20 24","02 22"],J:["24 20 00 01"],K:["00 04","24 02 20"],L:["04 00 20"],M:["00 04 12 24 20"],N:["00 04 20 24"],P:["00 04 24 22 02"],Q:["00 20 24 04 00","11 20"],R:["00 04 24 22 02","12 20"],S:["24 04 02 22 20 00"],T:["04 24","14 10"],U:["04 00 20 24"],V:["04 10 24"],W:["04 00 12 20 24"],X:["00 24","04 20"],Y:["04 12 24","12 10"],Z:["04 24 00 20"]},GRID={wide:2,high:4},GAP=1.3,ROWS=[..."ABCDEFGHJKLMNPQRSTUVWXYZ"];function rowLetter(row3){if(!ROWS[row3-1])throw new Error(`there is no letter for row ${row3}; there are ${ROWS.length}`);return ROWS[row3-1]}function strokes(text,high3,thick2){let signs=[...String(text)],step=high3/GRID.high,pitch3=GRID.wide+GAP,left=-(signs.length*pitch3-GAP)/2;return signs.flatMap((sign,i)=>{if(!SIGNS[sign])throw new Error(`there is no sign "${sign}" to draw; there are ${Object.keys(SIGNS).join("")}`);return SIGNS[sign].flatMap(line=>{let points=line.split(" ").map(([x,y])=>[(left+i*pitch3+Number(x))*step,(Number(y)-GRID.high/2)*step]);return points.slice(1).map(([x1,y1],k)=>{let[x0,y0]=points[k],long=Math.hypot(x1-x0,y1-y0),[u,v]=[(x1-x0)/long*thick2/2,(y1-y0)/long*thick2/2];return[[x0-u+v,y0-v-u],[x1+u+v,y1+v-u],[x1+u-v,y1+v+u],[x0-u-v,y0-v+u]]})})})}var slantOf=kind=>kind.turn/2*DEGREE,INNER={left:"right",right:"left"},OUTWARD={left:-1,right:1},ON_SIDE=1e-7;function endTaken(ends,side22){if(typeof ends?.[side22]!="boolean")throw new Error(`ends.${side22} is ${ends?.[side22]}; it must be true or false`);return ends[side22]?END_WALL.thick:0}function shapeOf(kind,tier2,aisles){let slant=slantOf(kind),width=back2=>kind.front+2*back2*Math.sin(slant),square2=back2=>back2*Math.cos(slant),along3=across2=>across2/Math.cos(slant),aisle=along3(HALF_AISLE),taken={left:aisles.left?aisle:0,right:aisles.right?aisle:0},seatFront=row3=>(row3-1)*tier2.run+SEAT_FRONT,room=row3=>width(seatFront(row3))-taken.left-taken.right,seats=row3=>Math.floor(room(row3)/SEAT_WIDTH+1e-6),lean=Number(aisles.left)-Number(aisles.right),seatMiddle=row3=>lean*(width(seatFront(row3))-seats(row3)*SEAT_WIDTH)/2,inside2=(side22,across2)=>back2=>OUTWARD[side22]*(width(back2)/2-along3(across2)),between32=(left,right)=>({left:inside2("left",left),right:inside2("right",right)}),strip32=(side22,outer,inner)=>({[side22]:inside2(side22,outer),[INNER[side22]]:inside2(side22,inner)}),floor3=row3=>tier2.base+(row3-1)*tier2.rise,line=back2=>tier2.base+back2*tier2.rise/tier2.run,at2=(x,back2,up2)=>[x,up2,-square2(back2)],seatAt=(row3,seat)=>{let middle2=seatMiddle(row3)+(seat-(seats(row3)-1)/2)*SEAT_WIDTH,[x,y,z]=at2(middle2,(row3-1)*tier2.run,floor3(row3));return(across2,back2,up2)=>[x+across2,y+up2,z-back2]},backOf=([,,z])=>-z/Math.cos(slant),sides=Object.entries(between32(0,0));return{slant,width,square:square2,aisle,seats,seatMiddle,seatAt,between:between32,strip:strip32,floor:floor3,line,at:at2,backOf,sideOf:point=>{let back2=backOf(point);for(let[side22,edge2]of sides)if(Math.abs(point[0]-edge2(back2))<ON_SIDE)return side22;return null}}}var LETTER={across:.4,back:.22,high:.13,thick:.022,over:.004};function letter({shape,tier:tier2},side22,row3){let middle2=(row3-1)*tier2.run+LETTER.back,x=shape.strip(side22,LETTER.across,LETTER.across)[side22](middle2),up2=shape.floor(row3)+LETTER.over,way={front:1,back:-1}[tier2.entered];return strokes(rowLetter(tier2.rowsBefore+row3),LETTER.high,LETTER.thick).map(points=>({points:points.map(([right,high3])=>shape.at(x+way*right,middle2+way*high3,up2)),slot:"fixed",tone:"letter",whole:!0}))}var aisle_steps_default={id:"aisle-steps",build(section,level2){let{shape,tier:tier2,rows,aisles,ends,walled}=section,paint2={slot:"fixed",tone:"aisle"},count=tier2.stepsInRow,[run,rise]=[tier2.run/count,tier2.rise/count],step=(side22,row3,i)=>{let across2=shape.strip(side22,endTaken(ends,side22),HALF_AISLE),front3=(row3-1)*tier2.run+i*run,floor3=shape.floor(row3),box={...across2,front:front3,back:front3+run,top:floor3+i*rise,...paint2},lowest=row3===1&&i===0,highest=row3===rows&&i===count-1;return[...block(shape.at,{...box,back:front3+NOSING,bottom:box.top-rise,tones:{top:"nosing"},draw:{top:!0,front:!lowest}}),...block(shape.at,{...box,front:front3+NOSING,bottom:box.top-rise,draw:{top:!0}}),...i===0?[]:block(shape.at,{...box,bottom:floor3,draw:{[side22]:!ends[side22]&&"loose",[INNER[side22]]:!0,back:highest&&!walled}})]},steps=Array.from({length:rows*count},(_,n)=>[Math.floor(n/count)+1,n%count]);return Object.keys(INNER).filter(side22=>aisles[side22]).flatMap(side22=>steps.flatMap(([row3,i])=>[...step(side22,row3,i),...level2==="close"&&i===0?letter(section,side22,row3):[]]))}},beam_default={id:"beam",build({shape,tier:tier2,rows,inward,lean}){let top32=back2=>shape.line(back2)-BEAM.down;return block(shape.at,{left:inward-BEAM.wide/2,right:inward+BEAM.wide/2,front:-(Math.abs(inward)+BEAM.wide/2)*Math.tan(lean),back:rows*tier2.run-SUPPORT_CLEAR,bottom:back2=>top32(back2)-BEAM.deep,top:top32,draw:{top:!0,bottom:!0,back:!0,left:inward<=0,right:inward>=0},slot:"structure",tone:"beam",whole:!0})}},column_default={id:"column",build({shape,tier:tier2,rows,inward}){let last=rows*tier2.run-SUPPORT_CLEAR-COLUMN.wide/2,middles=[];for(let back2=COLUMN.rows*tier2.run;back2<last-COLUMN.apart;back2+=COLUMN.rows*tier2.run)middles.push(back2);return[...middles,last].flatMap(middle2=>{let back2=middle2+COLUMN.wide/2;return block(shape.at,{left:inward-COLUMN.wide/2,right:inward+COLUMN.wide/2,front:middle2-COLUMN.wide/2,back:back2,bottom:0,top:shape.line(back2)-BEAM.down-BEAM.deep,draw:{top:!0,front:!0,back:!0,left:!0,right:!0},slot:"structure",tone:"beam",whole:!0})})}},end_wall_default={id:"end-wall",build({shape,tier:tier2,rows,open,ends,walled,endWallRuns}){if(!(endWallRuns>=0))throw new Error(`endWallRuns is ${endWallRuns}; it must be 0 or more meters`);let last=rows*tier2.run,wall2=side22=>{let box={...shape.strip(side22,0,END_WALL.thick),front:0,back:last,top:back2=>shape.line(back2)+END_WALL.up,bevel:{size:BEVEL,edges:["top-left","top-right"]},slot:"structure",tone:"end",tones:{top:"cap"}};return[...block(shape.at,{...box,bottom:back2=>shape.line(back2)-END_WALL.down,draw:{top:!0,[side22]:"loose",[INNER[side22]]:!0,bottom:open,back:!walled}}),...walled&&endWallRuns===0?block(shape.at,{...box,bottom:shape.line,draw:{back:!0}}):[],...endWallRuns>0?block(shape.at,{...box,front:last,back:last+endWallRuns,bottom:shape.line(last),draw:{top:!0,[side22]:"loose",[INNER[side22]]:!0}}):[],...block(shape.at,{...box,bottom:tier2.base,draw:{front:!0}})]};return Object.keys(INNER).filter(side22=>endTaken(ends,side22)>0).flatMap(wall2)}},field_wall_default={id:"field-wall",build({shape,tier:tier2,open}){let count=spans(shape.width(0),FIELD_WALL.length),edge2=i=>back2=>shape.width(back2)*(i/count-.5),paint2={slot:"structure",tone:"wall",tones:{top:"cap",left:"end",right:"end"}};return Array.from({length:count},(_,i)=>{let box={left:edge2(i),right:edge2(i+1),front:-FIELD_WALL.thick,back:0,bottom:0,...paint2};return[...block(shape.at,{...box,top:tier2.base,bevel:{size:BEVEL,edges:["top-front"]},draw:{top:!0,front:!0,left:i===0&&"loose",right:i===count-1&&"loose"}}),...block(shape.at,{...box,top:tier2.base-tier2.rise-FLOOR_THICK,draw:{back:open}})]}).flat()}},floor_default={id:"floor",build({shape,tier:tier2,rows,aisles,open,ends,walled}){let paint2={slot:"structure",tone:"floor"},taken={left:endTaken(ends,"left"),right:endTaken(ends,"right")},slab=shape.between(taken.left,taken.right),bare=shape.between(aisles.left?HALF_AISLE:taken.left,aisles.right?HALF_AISLE:taken.right),loose={left:!ends.left&&"loose",right:!ends.right&&"loose"};return Array.from({length:rows},(_,i)=>i+1).flatMap(row3=>{let[front3,back2]=[(row3-1)*tier2.run,row3*tier2.run],top32=shape.floor(row3),[first,last]=[row3===1,row3===rows],under={bottom:top32-FLOOR_THICK,top:top32},riser={front:front3,back:front3+FLOOR_THICK,bottom:under.bottom-tier2.rise,top:under.bottom};return[...block(shape.at,{...bare,front:front3,back:back2,bottom:top32-tier2.rise,top:top32,...paint2,draw:{top:!0,front:!first}}),...block(shape.at,{...slab,front:front3,back:back2,...under,...paint2,draw:{...loose,back:last&&!walled}}),...block(shape.at,{...slab,...riser,...paint2,draw:{...loose,back:open,bottom:first&&open}}),...block(shape.at,{...slab,front:riser.back,back:last?back2:back2+FLOOR_THICK,...under,...paint2,draw:{bottom:open}})]})}},half=SEAT_WIDTH/2;function strip(first,last,own2){let{back:back2}=VIEW;return{points:[first(-half,back2,0),last(half,back2,0),last(half,back2,REACH),first(-half,back2,REACH)],motion:{kind:"crowd-strip",spots:[[0,0],[own2.count,0],[own2.count,REACH],[0,REACH]],...own2},slot:"fixed",tone:"picture",isLit:!0,whole:!0}}var person_default2={id:"person",reads:["index","crowd"],count:section=>seatedIn(section).reduce((sum,{person})=>sum+trianglesOfBody(person),0),build(section,level2){let{index,shape,rows,crowd}=section;return crowd===0?[]:level2==="far"?rowsOf(rows).map(row3=>{let count=shape.seats(row3);return strip(shape.seatAt(row3,0),shape.seatAt(row3,count-1),{start:placeOf(index,row3,0),count,crowd})}):seatedIn(section).flatMap(({row:row3,seat,person})=>{let{phase,delay,lively,size}=person,own2={phase,delay,lively,size,seat:shape.floor(row3)+SEAT.top,turn:0};return figure(shape.seatAt(row3,seat),person).map(({points,moved:moved2,normal,movedNormal,slot,tone:tone2,whole})=>({points,normal,movedNormal,slot,tone:tone2,whole,motion:{kind:"person",moved:moved2,...own2}}))})}},{front,top,high}=SEAT,half2=SEAT_WIDTH/2,IRON=.036,INTO=.006,reach=half2-IRON/2+INTO,SLATS=[[.475,.565,.7],[.585,.675,.712],[.695,high,.724]],SLAT=.034,PAN={thick:.045,back:.69,fold:.625,foldTop:.775},ROUND={front:!0,back:!0,left:!0,right:!0},STAND=[[.44,.74,0,.024,.1,{top:!0,...ROUND}],[.53,.63,.024,top-.03,IRON,ROUND],[.53,.745,top-.03,top+.03,IRON,{top:!0,...ROUND}],[.685,.762,top+.03,high+.006,IRON,{top:!0,...ROUND}],[front+.03,.735,.6,.635,.05,{top:!0,bottom:!0,...ROUND}]],PLATE={wide:.075,tall:.05,up:.72,off:.004,digit:.024,stroke:.005},isWorn=(section,row3,seat)=>(section*11+row3*17+seat*29)%41===0;function stand(at2,x){return STAND.flatMap(([from,to,bottom,up2,wide2,draw])=>block(at2,{left:x-wide2/2,right:x+wide2/2,front:from,back:to,bottom,top:up2,draw,slot:"seats",tone:"iron",whole:!0}))}var flat2=(at2,points,depth,tone2)=>({points:points.map(([x,y])=>at2(x,depth,PLATE.up+y)),slot:"seats",tone:tone2,whole:!0});function plate(at2,number3){let[w,h]=[PLATE.wide/2,PLATE.tall/2],depth=PAN.fold-PLATE.off;return[flat2(at2,[[-w,-h],[w,-h],[w,h],[-w,h]],depth,"plate"),...strokes(number3,PLATE.digit,PLATE.stroke).map(points=>flat2(at2,points,depth-PLATE.off,"iron"))]}function one(at2,number3,isOpen,worn2){let pan2=`pan${worn2}`,slat=`back${worn2}`,open={front:!0,back:!0,top:!0},board2=(sizes,tone2,tones,draw=open)=>block(at2,{left:-reach,right:reach,slot:"seats",whole:!0,...sizes,tone:tone2,tones,draw});return[...SLATS.flatMap(([bottom,up2,from])=>board2({front:from,back:from+SLAT,bottom,top:up2},slat,{top:pan2})),...isOpen?board2({front,back:PAN.back,bottom:top-PAN.thick,top},"lip",{top:pan2},{...open,left:!0,right:!0}):[...board2({front:PAN.fold,back:PAN.fold+PAN.thick,bottom:top,top:PAN.foldTop},slat,{top:pan2},{...open,left:!0,right:!0}),...plate(at2,number3)]]}function closeSeats({index,crowd,shape,rows}){return Array.from({length:rows},(_,i)=>i+1).flatMap(row3=>{let count=shape.seats(row3);return Array.from({length:count},(_,seat)=>{let at2=shape.seatAt(row3,seat);return[...stand(at2,-half2),...seat===count-1?stand(at2,half2):[],...one(at2,seat+1,isTaken(placeOf(index,row3,seat),crowd),isWorn(index,row3,seat)?"Worn":"")]}).flat()})}var paint=tone2=>({slot:"seats",tone:tone2}),{wide,front:front2,back,top:top2,pan,high:high2,thick,foot}=SEAT,side=wide/2,INTO2=.005,backSide=up2=>foot/2+(side-foot/2)*up2/high2,CORNERS={lipTopR:[side,front2,top2],lipR:[side,front2,top2-pan],panR:[backSide(top2)-INTO2,back-thick+INTO2,top2],footR:[foot/2,back-thick,0],backTopR:[side,back-thick,high2],backEdgeR:[side,back,high2]},FACES2=[{corners:["lipTopL","lipTopR","panR","panL"],...paint("pan")},{corners:["lipL","lipR","lipTopR","lipTopL"],...paint("lip")},{corners:["lipR","panR","lipTopR"],twin:!0,...paint("lip")},{corners:["footL","footR","lipR","lipL"],...paint("foot")},{corners:["lipR","footR","panR"],twin:!0,...paint("foot")},{corners:["footL","footR","backTopR","backTopL"],...paint("back")},{corners:["backTopL","backTopR","backEdgeR","backEdgeL"],...paint("back")},{corners:["footR","footL","backEdgeL","backEdgeR"],...paint("back")},{corners:["footR","backEdgeR","backTopR"],twin:!0,...paint("back")}],LIT2=1,FOOT=.55,GAP2=.65,SLIT=.72,half3=SEAT_WIDTH/2,ground=band=>({band,light:GAP2,corners:[[-half3,0],[half3,0],[half3,1],[-half3,1]]}),widening=(band,light,[low,lowSide],[up2,upSide])=>({band,light,corners:[[-lowSide,low],[lowSide,low],[upSide,up2],[-upSide,up2]]}),lipFoot=(top2-pan)/top2,PATTERN=[ground("front"),widening("front",FOOT,[0,foot/2],[lipFoot,side]),widening("front",LIT2,[lipFoot,side],[1,side]),ground("pan"),widening("pan",LIT2,[0,side],[1,backSide(top2)]),ground("back"),widening("back",LIT2,[0,foot/2],[1,side]),...[.6,.78].map(share=>({band:"back",light:SLIT,corners:[[-side,share],[side,share],[side,share+.07],[-side,share+.07]]}))],SIDES2=[{tone:"lip",band:"front",from:0,to:1},{tone:"pan",band:"pan",from:0,to:1},{tone:"back",band:"back",from:top2/high2,to:1},{tone:"back",band:"back",from:1,to:0}];function strip2(first,last,count){let line=(depth,up2)=>[first(-side,depth,up2),last(side,depth,up2)],profile=[line(front2,0),line(front2,top2),line(back-thick,top2),line(back,high2),line(back,0)],seen=(band,share)=>[onStrip(band,0,-side,share),onStrip(band,count-1,side,share)],around2=([left,right],[nextLeft,nextRight])=>[left,right,nextRight,nextLeft];return SIDES2.map(({tone:tone2,band,from,to},i)=>({points:around2(profile[i],profile[i+1]),picture:around2(seen(band,from),seen(band,to)),...paint(tone2),whole:!0}))}var seat_default={id:"seat",pattern:PATTERN,closeReads:["index","crowd"],build(section,level2){if(level2==="close")return closeSeats(section);let{shape,rows}=section;return Array.from({length:rows},(_,i)=>i+1).flatMap(row3=>{let count=shape.seats(row3);return level2==="far"?strip2(shape.seatAt(row3,0),shape.seatAt(row3,count-1),count):Array.from({length:count},(_,seat)=>seat).flatMap(seat=>solid(shape.seatAt(row3,seat),CORNERS,FACES2))})}},parts3=[["aisle-rail",aisle_rail_default],["aisle-steps",aisle_steps_default],["beam",beam_default],["column",column_default],["end-wall",end_wall_default],["field-wall",field_wall_default],["floor",floor_default],["person",person_default2],["seat",seat_default]];for(let[name2,part3]of parts3)if(part3.id!==name2)throw new Error("src/pieces/"+name2+'.mjs has the id "'+part3.id+'"; it must be the file name');var pieces_default=Object.fromEntries(parts3),corner_default={id:"corner",label:"Corner",front:4.5,turn:15},half_default={id:"half",label:"Half",front:4.5,turn:0},straight_default={id:"straight",label:"Straight",front:9,turn:0},parts4=[["corner",corner_default],["half",half_default],["straight",straight_default]];for(let[name2,part3]of parts4)if(part3.id!==name2)throw new Error("src/sections/"+name2+'.mjs has the id "'+part3.id+'"; it must be the file name');var sections_default=Object.fromEntries(parts4),LEDGE=END_WALL.down,PAINT={slot:"structure",tone:"end",tones:{top:"cap"}};function ledge({depth,inside:inside2},tools,hasPanel=!1){let back2=depth/2;return tools.block({...tools.room,...PAINT,front:-back2,back:hasPanel?panelFront(depth):back2,bottom:0,top:LEDGE,draw:{top:!0,front:!0,back:!hasPanel,bottom:inside2,left:!0,right:!0}})}var panelFront=depth=>depth*(.5-BACK_WALL.panel/BACK_WALL.deep),back_wall_high_default={id:"back-wall-high",label:"High back wall",types:["wall.back"],endWallRuns:BACK_WALL.deep-BACK_WALL.panel,build(point,tools){let{depth,inside:inside2,top:[[,high3]]}=point,panel2={...tools.room,...PAINT,front:panelFront(depth),back:depth/2,top:high3};return[...ledge(point,tools,!0),...tools.block({...panel2,bottom:0,draw:{top:!0,back:!0,bottom:inside2,left:!0,right:!0}}),...tools.block({...panel2,bottom:LEDGE,draw:{front:!0}})]}},back_wall_low_default={id:"back-wall-low",label:"Low back wall",types:["wall.back"],carries:{"rail.back":RAIL.high},build:(point,tools)=>ledge(point,tools)},HAIR3=1e-9,stretchesOf=top32=>top32.slice(1).map((to,i)=>[top32[i],to]).filter(([[from],[to]])=>to-from>HAIR3).map(([[from,first],[to,last]])=>({from,to,falls:[last-first>HAIR3,first-last>HAIR3],high:s=>first+(last-first)*(s-from)/(to-from)})),cover_default={id:"cover",label:"Cover",types:["cover.side","cover.back"],build({type,top:top32,depth,cuts:cuts2,ends,inside:inside2},tools){let isSide=type==="cover.side",isDrawn=({falls},end)=>!isSide||inside2&&ends[end]===null&&!falls[end];return stretchesOf(top32).flatMap((stretch,i,{length})=>{let[isFirst,isLast]=[i===0,i===length-1];return tools.block({left:isFirst?tools.room.left:stretch.from,right:isLast?tools.room.right:stretch.to,front:-depth/2,back:depth/2,bottom:0,top:(_,s)=>stretch.high(s),slot:"structure",tone:isSide?"end":"under",draw:{front:!0,back:inside2,left:isFirst&&isDrawn(stretch,0),right:isLast&&isDrawn(stretch,1),top:inside2&&stretch.falls.includes(!0)&&cuts2[0]!==0}})})}},HAIR4=1e-6;function dividedInto(length){let count=Math.max(1,Math.ceil(length/PAD.wide-.5-HAIR4));return{count,wide:Math.floor(length/count/PAD.step+HAIR4)*PAD.step}}function startOf({at:[along3]},[left,right],needed){return Math.abs(along3)<HAIR4?(left+right-needed)/2:along3<0?left:right-needed}var pads_default2={id:"pads",label:"Pads",types:["pad.wall"],build(point,tools){let{depth,top:[[,high3]]}=point,[front3,back2]=[-depth/2,depth/2],room=[tools.room.left(front3),tools.room.right(front3)],{count,wide:wide2}=dividedInto(room[1]-room[0]),first=startOf(point,room,count*wide2);return Array.from({length:count},(_,i)=>{let box={left:first+i*wide2,right:first+(i+1)*wide2,front:front3,back:back2,slot:"pads",tone:i%2===0?"dark":"light",tones:{top:"top"}};return[...tools.block({...box,bottom:0,top:at2=>at2<0?high3-PAD.lip:high3,draw:{top:!0,front:!0,bottom:!0,left:i===0,right:i===count-1}}),...tools.block({...box,bottom:high3-BEVEL,top:high3,draw:{back:!0}})]}).flat()}},AISLE="rail.aisle",HAIR5=1e-6;function endOf(point,beside2){return beside2===null?"post":beside2.type===point.type?"seam":point.type===AISLE?"post":point.type==="rail.end"?"corner post":"aisle post"}var postReach=(cut2,wide2)=>wide2/2*(1+Math.abs(Math.tan(cut2)))+RAIL.clear;function placesOf({length,span,cuts:cuts2},ends,wide2){let inset2=ends.map((end,i)=>{let cut2=cuts2[i]*DEGREE;return{post:postReach(cut2,wide2),"aisle post":RAIL.lap/Math.cos(cut2)-postReach(cut2,RAIL.aislePost),"corner post":RAIL.thick/2,seam:0}[end]}),half42=ends.map(end=>end==="seam"?.5:0),[first,last]=[-length/2+inset2[0],length/2-inset2[1]],whole=Math.max(half42[0]+half42[1]>0?0:1,Math.ceil((last-first)/span-half42[0]-half42[1]-HAIR5)),step=(last-first)/(whole+half42[0]+half42[1]);return{from:first+half42[0]*step,to:last-half42[1]*step,step,whole}}function railFrame(point,tools){let paint2={slot:"metal",tone:"front",tones:{top:"top"}},wide2=point.type===AISLE?RAIL.aislePost:RAIL.post,ends=point.ends.map(beside2=>endOf(point,beside2)),{from,to,step,whole}=placesOf(point,ends,wide2),top32=Math.min(...point.top.map(([,high3])=>high3)),under=top32-RAIL.bar,highs=[point.top[0][1],point.top.at(-1)[1]],isTall=highs.map(high3=>high3>top32),own2=ends.map((end,i)=>(end==="post"||end==="seam")&&!isTall[i]),post={from,to,middle:0,wide:wide2,bottom:-SUNK,...paint2},sides={front:!0,back:!0,left:!0,right:!0};return{ends,from,to,under,wide:ends.map(end=>end==="corner post"?RAIL.aislePost:wide2),faces:[...tools.bar({...tools.room,middle:0,deep:point.depth,tall:RAIL.bar,top:top32,...paint2,draw:{top:!0,bottom:!0,...sides}}),...tools.posts({...post,most:step,top:under,draw:sides,ends:whole>0?own2:[own2[0]&&own2[1],!1]}),...highs.flatMap((high3,i)=>isTall[i]?tools.posts({...post,most:to-from,top:high3,draw:{top:!0,...sides},ends:[i===0,i===1]}):[])]}}var rail_panel_default={id:"rail-panel",label:"Panel rail",types:["rail.front","rail.aisle","rail.end","rail.back"],build(point,tools){let{faces,ends,from,to,wide:wide2,under}=railFrame(point,tools),isUnlike=ends.map((end,i)=>end==="seam"&&point.ends[i].style!==point.style);if(point.type==="rail.aisle"&&isUnlike.includes(!0))return faces;let past2=wide2.map(post=>post/2-RAIL_PANEL.into),inPost=ends.map((end,i)=>end==="post"||end==="corner post"||isUnlike[i]);return[...faces,...tools.bar({left:inPost[0]?from+past2[0]:tools.room.left,right:inPost[1]?to-past2[1]:tools.room.right,middle:0,deep:point.depth*(RAIL_PANEL.thick/RAIL.thick),tall:under-2*RAIL_PANEL.clear,top:under-RAIL_PANEL.clear,slot:"metal",tone:"panel",draw:{top:!0,bottom:!0,front:!0,back:!0,left:!0,right:!0}})]}},rail_plain_default={id:"rail-plain",label:"Plain rail",types:["rail.front","rail.aisle","rail.end","rail.back"],build:(point,tools)=>railFrame(point,tools).faces},parts5=[["back-wall-high",back_wall_high_default],["back-wall-low",back_wall_low_default],["cover",cover_default],["pads",pads_default2],["rail-panel",rail_panel_default],["rail-plain",rail_plain_default]];for(let[name2,part3]of parts5)if(part3.id!==name2)throw new Error("src/styles/"+name2+'.mjs has the id "'+part3.id+'"; it must be the file name');var styles_default=Object.fromEntries(parts5),lower_default={id:"lower",label:"Lower stand",base:1.2,rise:.34,run:.81,stepsInRow:2,rows:{min:3,max:24},pieces:["floor","aisle-steps","field-wall","end-wall","seat","person"],seamPieces:["beam","column"],aislePieces:["aisle-rail"],rowsBefore:0,entered:"back",points:["rail.front","rail.aisle","rail.end","rail.back","pad.wall","wall.back","cover.side","cover.back"],defaults:{styles:{"rail.front":"rail-plain","rail.aisle":"rail-plain","rail.end":"rail-plain","rail.back":"rail-plain","pad.wall":"pads","wall.back":"back-wall-high","cover.side":"cover","cover.back":"cover"},colors:{structure:"slate",seats:"lake",metal:"steel",pads:"green",fixed:"concrete"}}},parts6=[["lower",lower_default]];for(let[name2,part3]of parts6)if(part3.id!==name2)throw new Error("src/tiers/"+name2+'.mjs has the id "'+part3.id+'"; it must be the file name');var tiers_default=Object.fromEntries(parts6);function pick(ids,id,what){if(!ids.includes(id))throw new Error(`there is no ${what} "${id}"; there are: ${ids.join(", ")||"none"}`)}function makeCatalog(parts82){let folder=name2=>(pick(Object.keys(parts82),name2,"folder of parts"),parts82[name2]),find2=(name2,id)=>{let files=folder(name2);return pick(Object.keys(files),id,`file in ${name2} with the id`),files[id]};return{list:name2=>Object.values(folder(name2)),find:find2,color(slot,id){let{choices}=find2("colors",slot);return pick(choices.map(choice=>choice.id),id,`${slot} color`),choices.find(choice=>choice.id===id)}}}function choiceAt(id,type,section,stand2,tier2){let choice=[section.choices?.[id],section.choices?.[type],stand2.choices?.[type],tier2.defaults.styles[type]].find(level2=>level2!==void 0);if(choice===void 0)throw new Error(`nothing is chosen for the point "${id}", and tier "${tier2.id}" has no default for "${type}"`);return choice}var forward=(from,angle,length)=>({x:from.x+Math.cos(angle)*length,z:from.z-Math.sin(angle)*length});function layOut(stand2,catalog2){let tier2=catalog2.find("tiers",stand2.tier),last=stand2.sections.length,seams=[],sections2=[],rowsOf22=saved=>saved.rows??stand2.rows,keepsAisle=(left,right)=>rowsOf22(left)!==rowsOf22(right)||left.aisleAfter!==!1,addSeam=(index,at3,angle2)=>{let left=index===0?null:index-1,right=index===last?null:index,open=left===null||right===null;seams.push({index,x:at3.x,z:at3.z,angle:angle2,left,right,open,aisle:open||keepsAisle(stand2.sections[left],stand2.sections[right])})},at2={x:stand2.at[0],z:stand2.at[1]},angle=stand2.turn*DEGREE;return addSeam(0,at2,angle),stand2.sections.forEach((saved,index)=>{let kind=catalog2.find("sections",saved.kind),slant=slantOf(kind);angle-=slant;let place2={...forward(at2,angle,kind.front/2),angle};at2=forward(at2,angle,kind.front),angle-=slant,addSeam(index+1,at2,angle);let[left,right]=[seams[index],seams[index+1]],aisles={left:left.aisle,right:right.aisle};sections2.push({index,kind,tier:tier2,rows:rowsOf22(saved),crowd:saved.crowd??stand2.crowd,aisles,shape:shapeOf(kind,tier2,aisles),place:place2,neighbors:{left:left.left,right:right.right},seams:{left:left.index,right:right.index}})}),{stand:stand2,tier:tier2,sections:sections2,seams}}var BOTH=Object.keys(INNER),TYPES={"rail.front":{label:"Front rail",on:"field-wall",sides:[null],facing:"field",between:"aisles",height:RAIL.low},"rail.aisle":{label:"Aisle rail",on:"field-wall",sides:BOTH,facing:"field",between:"seam and aisle",height:RAIL.aisle},"rail.end":{label:"End rail",on:"end-wall",sides:BOTH,facing:"side",height:RAIL.high-END_WALL.up},"rail.back":{label:"Back rail",on:"wall.back",sides:[null],facing:"field",between:"aisles",behind:!0,height:RAIL.low},"pad.wall":{label:"Wall pads",on:"field-wall",sides:[null],facing:"field",between:"aisles"},"wall.back":{label:"Back wall",on:"floor",sides:[null],facing:"field",between:"seams",behind:!0},"cover.side":{label:"Side cover",on:"grass",sides:BOTH,facing:"side",closes:!0},"cover.back":{label:"Back cover",on:"grass",sides:[null],facing:"back",between:"seams",behind:!0,closes:!0}};function endsOf(facing,side22){return facing==="field"?["left","right"]:facing==="back"?["right","left"]:side22==="left"?["back","front"]:["front","back"]}function pointIds(tier2){return tier2.points.flatMap(type=>{if(!Object.hasOwn(TYPES,type))throw new Error(`tier "${tier2.id}" lists the point type "${type}", which src/points.mjs does not know`);let{sides,...rest}=TYPES[type];return sides.map(side22=>({id:side22?`${type}.${side22}`:type,type,side:side22,...rest,toward:endsOf(rest.facing,side22)}))})}var meets=({toward:toward2,ends},end,type)=>ends[toward2.indexOf(end)]?.type===type;function cornerPost(shape,tier2,back2){let reach2=postReach(shape.slant,RAIL.aislePost),farthest=back2+shape.square(reach2-RAIL.clear);return{from:END_WALL.thick/2-shape.square(reach2),wide:reach2+RAIL.aislePost/2,high:shape.line(farthest)+RAIL.high-RAIL.bar-tier2.base}}function sizesOf(point,shape,tier2,{rows,ends,walled}){let{type,side:side22,height}=point,last=rows*tier2.run,wallFoot=back2=>shape.line(back2)-END_WALL.down,coverEnd=walled?last+BACK_WALL.deep:last,low={up:tier2.base,back:-FIELD_WALL.thick/2,thick:RAIL.thick};switch(type){case"rail.front":return{...low,high:height,lap:RAIL.lap};case"rail.aisle":return{...low,high:height,corner:meets(point,side22,"rail.end")?cornerPost(shape,tier2,low.back):null};case"rail.back":return{up:shape.line(last),back:last+(BACK_WALL.deep-BACK_WALL.panel)/2,thick:RAIL.thick,high:height};case"rail.end":{let from=meets(point,"front","rail.aisle")?low.back-low.thick/2:0;return{up:shape.line((from+last)/2)+END_WALL.up,from,to:last,inset:END_WALL.thick/2,thick:RAIL.thick,high:height,rise:tier2.rise/tier2.run,span:RAIL.endRows*tier2.run}}case"pad.wall":return{up:PAD.foot,back:-FIELD_WALL.thick-PAD.thick/2,thick:PAD.thick,high:tier2.base-PAD.foot};case"wall.back":return{up:wallFoot(last),back:last+BACK_WALL.deep/2,thick:BACK_WALL.deep,high:END_WALL.down+RAIL.high};case"cover.side":return{up:0,from:ends[side22]?0:last,to:coverEnd-COVER.back,inset:COVER.side/2,thick:COVER.side,tops:back2=>wallFoot(ends[side22]?Math.min(back2,last):last),kinks:[last]};case"cover.back":return{up:0,back:coverEnd-COVER.back/2,thick:COVER.back,...walled?{high:wallFoot(last)}:{high:shape.floor(rows)-FLOOR_THICK,under:{ends,high:wallFoot(last),outer:last}}};default:throw new Error(`the point type "${type}" has no sizes`)}}var level=(length,high3)=>[[-length/2,high3],[length/2,high3]];function stepped(top32,end,place2,high3){let[at2,before]=top32.at(-end),step=[[at2,high3],[place2,high3],[place2,before]];return end===0?[...step,...top32.slice(1)]:[...top32.slice(0,-1),...step.toReversed()]}function across(point,sizes,shape,{aisles}){let{facing,side:side22,between:between32,toward:toward2}=point,{back:back2,thick:thick2,high:high3,under,corner,lap=0}=sizes,aisleAt=end=>aisles[end]?HALF_AISLE-(meets(point,end,"rail.aisle")?lap:0):0,edges={aisles:()=>shape.between(aisleAt("left"),aisleAt("right")),seams:()=>shape.between(0,0),"seam and aisle":()=>shape.strip(side22,corner?corner.from:0,HALF_AISLE)}[between32](),[left,right]=[edges.left(back2),edges.right(back2)],along3=(left+right)/2,length=right-left,way=facing==="back"?-1:1,slant=shape.slant/DEGREE,cuts2=toward2.map(end=>way*(between32==="seam and aisle"&&end!==side22?-slant:slant)),top32=level(length,high3);if(corner&&(top32=stepped(top32,toward2.indexOf(side22),OUTWARD[side22]*(length/2-corner.wide),corner.high)),under){let inner=shape.between(END_WALL.thick,END_WALL.thick);toward2.forEach((end,i)=>{under.ends[end]&&(top32=stepped(top32,i,way*(inner[end](under.outer)-along3),under.high))})}return{at:[along3,sizes.up,shape.square(back2)],facing:facing==="back"?180:0,length,slope:0,top:top32,depth:shape.square(thick2),cuts:cuts2}}function alongside({side:side22,toward:toward2},sizes,shape){let{from,to,inset:inset2,thick:thick2,high:high3,rise=0,tops,kinks=[]}=sizes,middle2=(from+to)/2,length=to-from,slant=shape.slant/DEGREE,way=OUTWARD[side22],cuts2=toward2.map(end=>end==="front"?slant:-slant),top32;if(tops){let shift=thick2/2*Math.tan(shape.slant),heightAt=place2=>tops(middle2+way*place2-shift),places3=kinks.map(back2=>way*(back2-middle2+shift)).filter(place2=>Math.abs(place2)<length/2-shift-HAIR);top32=[-length/2,...places3,length/2].map(place2=>[place2,heightAt(place2)])}else top32=level(length,high3);return{at:[shape.between(inset2,inset2)[side22](middle2),sizes.up,shape.square(middle2)],facing:way*(90-slant),length,slope:way*rise,top:top32,depth:thick2,cuts:cuts2}}function pointsOf(shape,tier2,settled){return settled.points.map(point=>{let sizes=sizesOf(point,shape,tier2,settled),{id,type,side:side22,on,style,ends}=point;return{id,type,on,seam:side22?settled.seams[side22]:null,style,...point.facing==="side"?alongside(point,sizes,shape):across(point,sizes,shape,settled),ends,inside:settled.open,span:sizes.span??POST_SPACING}})}var SIDES3=Object.keys(INNER),OWN={"rail.front":{left:"rail.aisle.left",right:"rail.aisle.right"},"rail.aisle.left":{right:"rail.front"},"rail.aisle.right":{left:"rail.front"},"cover.back":{left:"cover.side.left",right:"cover.side.right"},"cover.side.left":{back:"cover.back"},"cover.side.right":{back:"cover.back"}},CORNER={"rail.aisle.left":{left:"rail.end.left"},"rail.aisle.right":{right:"rail.end.right"},"rail.end.left":{front:"rail.aisle.left"},"rail.end.right":{front:"rail.aisle.right"}};function chosen(section,stand2,catalog2){let ids=pointIds(section.tier),styles=new Map(ids.map(({id,type})=>[id,choiceAt(id,type,stand2.sections[section.index],stand2,section.tier)])),wall2=styles.get("wall.back")??null;return{...section,ids,styles,walled:wall2!==null,endWallRuns:wall2===null?0:catalog2.find("styles",wall2).endWallRuns??0}}function neighborOf(sections2,section,side22){let index=section.neighbors[side22];return index===null?null:sections2[index]}function fullEnds(sections2,section){return Object.fromEntries(SIDES3.map(side22=>{let neighbor=neighborOf(sections2,section,side22);return[side22,!neighbor||section.rows>neighbor.rows]}))}function hasPlace({type,side:side22,on},section,neighbor){return section.styles.has(on)&&section.styles.get(on)===null?!1:type==="rail.aisle"?section.aisles[side22]:type==="rail.end"?section.ends[side22]:type==="cover.side"?section.ends[side22]||section.walled&&neighbor.rows===section.rows&&!neighbor.walled:!0}var drawn=point=>point&&point.style!==null?{type:point.type,style:point.style}:null,find=({points},id)=>points.find(other=>other.id===id);function inCorner(sections2,section,point,end){let other=find(section,CORNER[point.id]?.[end]);if(!other||!drawn(point))return null;let neighbor=neighborOf(sections2,section,point.side);return neighbor&&drawn(find(neighbor,`rail.aisle.${INNER[point.side]}`))?null:drawn(other)}function against(sections2,section,point,end){let own2=find(section,OWN[point.id]?.[end]);if(own2)return drawn(own2);let corner=inCorner(sections2,section,point,end);if(corner)return corner;let reaches=point.between==="seams"||(point.between==="aisles"?!section.aisles[end]:point.side===end),neighbor=SIDES3.includes(end)&&reaches?neighborOf(sections2,section,end):null;if(!neighbor)return null;let facing=find(neighbor,point.side?`${point.type}.${INNER[end]}`:point.type);return facing&&facing.height!==point.height||point.behind&&(neighbor.rows!==section.rows||neighbor.walled!==section.walled)?null:drawn(facing)}function settle({stand:stand2,sections:laid},catalog2){let styled2=laid.map(section=>chosen(section,stand2,catalog2)),ended=styled2.map(section=>({...section,ends:fullEnds(styled2,section)})),placed2=ended.map(({ids,...section})=>({...section,points:ids.filter(point=>hasPlace(point,section,neighborOf(ended,section,point.side))).map(point=>{let support=section.styles.get(point.on),carried=support&&catalog2.find("styles",support).carries?.[point.type];return{...point,style:section.styles.get(point.id),...carried&&{height:carried}}})})),open=placed2.some(({points})=>points.some(({closes,style})=>closes&&style===null)),sections2=placed2.map(({styles,...section})=>({...section,open,points:section.points.map(point=>({...point,ends:point.toward.map(end=>against(placed2,section,point,end))}))}));return{open,sections:sections2}}function shapeText({kind,tier:tier2,index,place:place2,crowd,neighbors,seams,shape,...settled}){return JSON.stringify([kind.id,tier2.id,settled])}function textsOf({stand:stand2,levels,shirts},catalog2){let layout=layOut(stand2,catalog2);return settle(layout,catalog2).sections.map((section,i)=>{let{index,place:place2,crowd,neighbors,seams}=section,shape=shapeText(section),sides=[seams.left,seams.right].map(seam=>layout.seams[seam]).map(({x,z,angle})=>[x,z,angle]);return{shape,inside:JSON.stringify([shape,index,place2,crowd,neighbors,sides,levels[i]]),colors:JSON.stringify(colorsOf(stand2,i,shirts,catalog2))}})}function sectionsReached(old,now,catalog2){let[was,is]=[old,now].map(asked=>textsOf(asked,catalog2)),isOther=(i,what)=>was[i]?.[what]!==is[i]?.[what];return is.map((_,index)=>{let inside2=isOther(index,"inside");return{index,inside:inside2,seams:inside2||isOther(index-1,"shape")||isOther(index+1,"shape"),colors:inside2||isOther(index,"colors")}}).filter(({inside:inside2,seams,colors})=>inside2||seams||colors)}var ROUNDING=1e-7;function topAt(top32,s){let heights=top32.slice(1).flatMap(([s1,h1],i)=>{let[s0,h0]=top32[i];return i>0&&s<s0-ROUNDING||i<top32.length-2&&s>s1+ROUNDING?[]:s1-s0>ROUNDING?[h0+(h1-h0)*(s-s0)/(s1-s0)]:[Math.max(h0,h1)]});return Math.max(...heights)}function frameOf(point){let{at:[along3,up2,square2],facing,length,slope,top:top32,depth,cuts:cuts2}=point,[cos4,sin4]=[Math.cos(facing*DEGREE),Math.sin(facing*DEGREE)],[leftIn,rightIn]=cuts2.map(cut2=>Math.tan(cut2*DEGREE)),room={left:back2=>-length/2-back2*leftIn,right:back2=>length/2+back2*rightIn},place2=(s,back2,h)=>{if(!(s>=room.left(back2)-ROUNDING&&s<=room.right(back2)+ROUNDING&&Math.abs(back2)<=depth/2+ROUNDING&&h>=-SUNK-ROUNDING&&h<=topAt(top32,s)+ROUNDING))throw new Error(`a corner at s ${s}, h ${h}, o ${-back2} is outside the room of the point "${point.id}"`);return[along3+s*cos4-back2*sin4,up2+slope*s+h,-(square2+s*sin4+back2*cos4)]},here=make2=>sizes=>make2(place2,sizes);return{block:here(block),bar:here(bar),posts:here(posts),room}}function loosened(face,{sideOf:sideOf3}){let[side22,...others]=face.points.map(sideOf3);return side22&&!face.whole&&others.every(other=>other===side22)?{...face,end:side22}:face}var lately=new Map;function onceInTask(catalog2,text,make2){lately.size===0&&queueMicrotask(()=>lately.clear()),lately.has(catalog2)||lately.set(catalog2,new Map);let made2=lately.get(catalog2);return made2.has(text)||made2.set(text,make2()),made2.get(text)}function partsOf(section,catalog2,level2){let{shape,index,crowd,points,place:place2,neighbors,seams,...common}=section,{kind,tier:tier2,...plain22}=common,from=[kind.id,tier2.id,plain22],facesAt=level2==="far"?(text,make2)=>onceInTask(catalog2,text,make2):(_,make2)=>make2(),pieces2=tier2.pieces.map(id=>{let piece=catalog2.find("pieces",id),own2=Object.fromEntries([...piece.reads??[],...level2==="close"?piece.closeReads??[]:[]].map(name2=>[name2,section[name2]])),given={...common,shape,...own2},text=JSON.stringify([id,level2,from,own2]);return{text,faces:()=>facesAt(text,()=>facesOf(piece,given,level2)),count:()=>piece.count?.(given)??null}}),styled2=pointsOf(shape,tier2,section).filter(({style})=>style!==null).map(point=>{let text=JSON.stringify([kind.id,tier2.id,point]),raw=()=>facesOf(catalog2.find("styles",point.style),point,frameOf(point));return{text,faces:()=>facesAt(text,raw).map(({end,...face})=>loosened(face,shape)),count:()=>null}});return[...pieces2,...styled2]}var assemble=(section,catalog2,level2)=>partsOf(section,catalog2,level2).flatMap(({faces})=>faces()),LEAST=1e-6,area=points=>points.reduce((sum,a,i)=>{let b=points[(i+1)%points.length];return sum+(a[0]*b[1]-b[0]*a[1])/2},0);function edge(a,b,keep){let[back2,up2]=[b[0]-a[0],b[1]-a[1]],sign=(keep==="right"?1:-1)/Math.hypot(back2,up2);return{normal:[-up2*sign,back2*sign,0],through:a}}var part2=(points,plane)=>{let{kept}=cutOff(points,plane);return kept.length>2&&Math.abs(area(kept))>LEAST?kept:null};function boxOf(points){let box=[1/0,-1/0,1/0,-1/0];for(let point of points)for(let axis=0;axis<2;axis+=1)box[2*axis]=Math.min(box[2*axis],point[axis]),box[2*axis+1]=Math.max(box[2*axis+1],point[axis]);return box}var meet=(a,b)=>a[0]<b[1]&&b[0]<a[1]&&a[2]<b[3]&&b[2]<a[3],sidesOf=cover=>cover.map((a,i)=>{let b=cover[(i+1)%cover.length];return{outer:edge(a,b,"right"),inner:edge(a,b,"left")}});function less(points,sides){if(sides.some(({inner})=>points.every(p=>heightOf(p,inner)>=0)))return[points];if(sides.every(({inner})=>points.every(p=>heightOf(p,inner)<=HAIR)))return Math.abs(area(points))>LEAST?[]:[points];let left=[],rest=points;for(let i=0;i<sides.length&&rest;i+=1){let outside=part2(rest,sides[i].outer);outside&&left.push(outside),rest=part2(rest,sides[i].inner)}return rest?left:[points]}function exposed(mine,theirs){let flat3=({points})=>points.map(([back2,up2])=>[back2,up2,0]),covers=theirs.map(flat3).map(points=>area(points)<0?points.toReversed():points).map(points=>({box:boxOf(points),sides:sidesOf(points)}));return mine.flatMap(face=>{let whole=flat3(face),box=boxOf(whole);return covers.filter(cover=>meet(box,cover.box)).reduce((left,cover)=>left.flatMap(points=>less(points,cover.sides)),[whole]).map(points=>({...face,points:points.map(([back2,up2])=>[back2,up2])}))})}var seamRounded=v=>Math.round(v*1e9)/1e9,turning=angle=>{let[c,s]=[Math.cos(angle),Math.sin(angle)];return([x,y,z])=>[x*c+z*s,y,z*c-x*s]},inFrame=([x,y,z],spot)=>turning(-spot.angle)([x-spot.x,y,z-spot.z]),moving=spot=>{let turned=turning(spot.angle);return point=>{let[x,y,z]=turned(point);return[spot.x+x,y,spot.z+z]}};function place(faces,{shape,place:spot,seams:at2},seams){let turned=turning(spot.angle),inSeam=Object.fromEntries(Object.entries(at2??{}).map(([side22,seam])=>[side22,turning(seams[seam].angle)])),moved2=moving(spot),fitted=point=>{let side22=shape.sideOf(point);if(!side22)return moved2(point);let seam=seams[at2[side22]],[x,y,z]=inSeam[side22]([0,seamRounded(point[1]),-seamRounded(shape.backOf(point))]);return[seamRounded(seam.x+x),y,seamRounded(seam.z+z)]},shadeOf=(normal,isLit)=>{let inPark=turned(normal);return isLit?parkLight(inPark):shade(normal,inPark)},placed2=(given,movedNormal,put)=>{let motion={...given};return motion.moved&&(motion.movedShade=shadeOf(movedNormal??normalOf({points:motion.moved})),motion.moved=put(motion.moved)),motion.turn!==void 0&&(motion.turn+=spot.angle),motion};return faces.map(({normal,movedNormal,...face})=>{let put=points=>points.map(face.whole?moved2:fitted);return face.shade=shadeOf(normal??normalOf(face),face.isLit),face.points=put(face.points),face.motion&&(face.motion=placed2(face.motion,movedNormal,put)),face})}var LINE={front:0,turn:0},NO_AISLES={left:!1,right:!1};function supported(seam,sections2,tier2){let beside2=[seam.left,seam.right].filter(index=>index!==null).map(index=>sections2[index]),[inRight,inLeft]=[sections2[seam.right]?.ends.left,sections2[seam.left]?.ends.right],inward=END_WALL.thick+BEAM.wide/2;return{shape:shapeOf(LINE,tier2,NO_AISLES),tier:tier2,rows:Math.max(...beside2.map(({rows})=>rows)),isShared:seam.aisle&&beside2.length===2&&!inRight&&!inLeft,inward:inRight&&inward||inLeft&&-inward||0,lean:Math.max(...beside2.map(({shape})=>shape.slant))}}function supportsOf({tier:tier2,seams},{open,sections:sections2},catalog2){return seams.map(seam=>{let{isShared,...given}=supported(seam,sections2,tier2),faces=[...open?tier2.seamPieces:[],...isShared?tier2.aislePieces:[]].flatMap(id=>facesOf(catalog2.find("pieces",id),given));return{seam:seam.index,faces:place(faces,{shape:given.shape,place:seam},seams)}})}var LEVELS=["close","near","far"],onSeam=(faces,side22,{shape})=>faces.filter(({end})=>end===side22).map(face=>({...face,points:face.points.map(point=>[shape.backOf(point),point[1]].map(seamRounded))})),parted=(faces,section)=>({inside:faces.filter(({end})=>!end),loose:Object.fromEntries(Object.keys(INNER).map(side22=>[side22,onSeam(faces,side22,section)]))});function offSeam(faces,side22,{shape}){let edge2=shape.between(0,0)[side22];return faces.map(face=>({...face,points:face.points.map(([back2,up2])=>shape.at(edge2(back2),back2,up2))}))}function standFaces(stand2,catalog2,levels,only=stand2.sections.map((_,index)=>index),kept=new Map){let layout=layOut(stand2,catalog2),settled=settle(layout,catalog2),{sections:sections2}=settled,supports=supportsOf(layout,settled,catalog2),made2=new Map,facesAt=index=>{if(kept.has(index))return{inside:[],loose:kept.get(index)};if(!LEVELS.includes(levels[index]))throw new Error(`section ${index}: its level is ${levels[index]}; it must be ${LEVELS.join(" or ")}`);return made2.has(index)||made2.set(index,parted(assemble(sections2[index],catalog2,levels[index]),sections2[index])),made2.get(index)},sideFaces=(section,side22)=>{let mine=facesAt(section.index).loose[side22],next2=section.neighbors[side22];return offSeam(next2===null?mine:exposed(mine,facesAt(next2).loose[INNER[side22]]),side22,section)},ownerOf=({left,right})=>right??left;return only.map(index=>{let section=sections2[index];if(!section)throw new Error(`there is no section ${index}; the stand has ${sections2.length}`);let{inside:inside2,loose}=facesAt(index),faces=[...inside2,...Object.keys(INNER).flatMap(side22=>sideFaces(section,side22))],mine=supports.filter(({seam})=>ownerOf(layout.seams[seam])===index);return{index,inside:inside2.length,loose,faces:[...place(faces,section,layout.seams),...mine.flatMap(({seam,faces:owned})=>owned.map(face=>({...face,seam})))]}})}var TOGETHER=6,STRAY=.25,BUILT={position:3,color:3},MOST=16,PACK=4,PICTURED=["sheetX","sheetY"],TO_COLOR=["toRed","toGreen","toBlue"];function cornerLayout(catalog2){let moving2=catalog2.list("motions").map(({id,own:own2,moved:moved2=[],spot=[]})=>({id,names:[...moved2,...moved2.length?TO_COLOR:[],...own2,...spot]})),listed=[{id:null,names:PICTURED},...moving2],packs=Array.from({length:Math.ceil(Math.max(...listed.map(({names})=>names.length))/PACK)},(_,i)=>`numbers${i}`),sizes={...BUILT,kind:1,...Object.fromEntries(packs.map(name2=>[name2,PACK]))};if(Object.keys(sizes).length>MOST)throw new Error(`a corner would need ${Object.keys(sizes).length} attributes; there may be ${MOST}: a kind of motion has too many numbers of its own`);let kinds=listed.map(({id,names},code)=>({id,code,names,at:Object.fromEntries(names.map((name2,i)=>[name2,[packs[Math.floor(i/PACK)],i%PACK]]))}));return{sizes,kinds}}var isMoving=({motion,picture})=>motion!==void 0||picture!==void 0,mixing=new Color;function linear(red,green,blue){return mixing.setRGB(red,green,blue,SRGBColorSpace),[mixing.r,mixing.g,mixing.b]}function kindsWith(catalog2,{kinds}){return new Map(kinds.map(({id,code,at:at2})=>{let{moved:moved2=[],own:own2=[],spot=[]}=id===null?{spot:PICTURED}:catalog2.find("motions",id),homes=names=>names.map(name2=>at2[name2]);if(moved2.length&&spot.length)throw new Error(`the motion ${id} has second corners and spots; a face can have one of them`);let isSecond=Object.hasOwn(at2,TO_COLOR[0]);return[id,{code,varies:homes([...moved2,...spot]),same:own2.map(name2=>[name2,at2[name2]]),second:isSecond?homes(TO_COLOR):null}]}))}function writeNumbers(face,cut2,from,arrays,kinds){let{part:part3,motion,picture}=face;if(motion&&picture)throw new Error(`${part3}: a face has a motion and a picture; a corner has room for one of them`);let{code,varies,same}=kinds.get(motion?.kind??null),lists=motion?motion.moved??motion.spots:picture,put=([attribute,which],corner,value)=>{if(!Number.isFinite(value))throw new Error(`${part3}: a corner has the number ${value} where ${attribute} has its number ${which}`);arrays[attribute][corner*PACK+which]=value};for(let i=0;i<cut2.length;i+=1){arrays.kind[from+i]=code;let values=varies.length?lists[cut2[i]]:[];for(let k=0;k<varies.length;k+=1)put(varies[k],from+i,values[k])}for(let[name2,home]of same){let value=motion[name2];for(let i=0;i<cut2.length;i+=1)put(home,from+i,value)}}function shapesOf(faces,sizes,kinds,dress=null){if(faces.length===0)return null;let cuts2=faces.map(({points})=>cutOf(points.length)),count=cuts2.reduce((sum,{length})=>sum+length,0),arrays=Object.fromEntries(Object.entries(sizes).map(([name2,size])=>[name2,new Float32Array(count*size)])),low=[1/0,1/0,1/0],high3=[-1/0,-1/0,-1/0],widen=corner=>{for(let axis=0;axis<3;axis+=1)corner[axis]<low[axis]&&(low[axis]=corner[axis]),corner[axis]>high3[axis]&&(high3[axis]=corner[axis])},paints=faces.map(face=>{let{slot,tone:tone2,shade:shade22,motion}=face;return checkShade(shade22,face),motion?.moved&&checkShade(motion.movedShade,face),{slot,tone:tone2,shade:shade22,movedShade:motion?.movedShade,count:cutOf(face.points.length).length}}),from=0;return faces.forEach((face,f)=>{let{points,motion}=face,cut2=cuts2[f];points.forEach(widen),motion?.moved?.forEach(widen);for(let i=0;i<cut2.length;i+=1){let corner=points[cut2[i]];for(let axis=0;axis<3;axis+=1)arrays.position[3*(from+i)+axis]=corner[axis]}kinds&&writeNumbers(face,cut2,from,arrays,kinds),from+=cut2.length}),{arrays:dress?{...arrays,...dressed(faces,count,dress)}:arrays,box:new Box3().setFromArray([...low,...high3]),paints}}function dressed(faces,count,{sizes,numbersOf:numbersOf2}){let given=numbersOf2(faces);for(let[name2,size]of Object.entries(sizes))if(given[name2]?.length!==count*size)throw new Error(`the dress gives ${given[name2]?.length} numbers for ${name2}; ${count} corners need ${count*size}`);return Object.fromEntries(Object.keys(sizes).map(name2=>[name2,given[name2]]))}function painted(shapes,colors,catalog2,kinds){if(!shapes)return null;let byCode=kinds&&[...kinds.values()],colored=new Set(["color",...(byCode??[]).flatMap(({second})=>(second??[]).map(([attribute])=>attribute))]),arrays=Object.fromEntries(Object.entries(shapes.arrays).map(([name2,array])=>[name2,colored.has(name2)?array.slice():array])),known2=new Map,paint2=face=>{known2.has(face.slot)||known2.set(face.slot,new Map);let tones=known2.get(face.slot);return tones.has(face.tone)||tones.set(face.tone,paintOf(face,colors,catalog2)),tones.get(face.tone)},corner=0;for(let face of shapes.paints){let parts82=paint2(face),seen=parts82.map(part3=>shaded(part3,face.shade)),color=kinds?seen:linear(...seen),second=kinds?byCode[arrays.kind[corner]].second:null,then=second&&parts82.map(part3=>shaded(part3,face.movedShade));for(let end=corner+face.count;corner<end;corner+=1)for(let k=0;k<3;k+=1)arrays.color[3*corner+k]=color[k],second&&(arrays[second[k][0]][PACK*corner+second[k][1]]=then[k])}return{...shapes,arrays}}function joined(arrays){let all=new arrays[0].constructor(arrays.reduce((sum,{length})=>sum+length,0)),from=0;for(let array of arrays)all.set(array,from),from+=array.length;return all}function isSame(a,b){let isEqual=(mine,theirs)=>{if(mine.length!==theirs.length)return!1;for(let i=0;i<mine.length;i+=1)if(mine[i]!==theirs[i])return!1;return!0};return Object.keys(a).every(mesh=>!a[mesh]||!b[mesh]?a[mesh]===b[mesh]:Object.entries(a[mesh].arrays).every(([name2,array])=>isEqual(array,b[mesh].arrays[name2])))}function meshOf(name2,sections2,sizes,material,stray){let parts82=sections2.filter(Boolean);if(parts82.length===0)return null;let geometry=new BufferGeometry2;for(let[attribute,size]of Object.entries(sizes))geometry.setAttribute(attribute,new BufferAttribute2(joined(parts82.map(({arrays})=>arrays[attribute])),size));geometry.boundingBox=parts82.reduce((all,{box})=>all.union(box),new Box3).expandByScalar(stray),geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new Sphere);let mesh=new Mesh(geometry,material);return mesh.name=name2,mesh}function makeStand({catalog:catalog2},asked,materials2){let layout=cornerLayout(catalog2),kinds=kindsWith(catalog2,layout),object=new Group,{dress=null}=materials2,built={...BUILT,...dress?.sizes},shown=null,sections2=[],groups=[],inColors=({structure,crowd},colors)=>({structure:painted(structure,colors,catalog2,null),crowd:painted(crowd,colors,catalog2,kinds)}),partOf=(faces,colors)=>inColors({structure:shapesOf(faces.filter(face=>!isMoving(face)),BUILT,null,dress),crowd:shapesOf(faces.filter(isMoving),layout.sizes,kinds)},colors);function groupOf(number3,made2){let own2=made2.slice(number3*TOGETHER,(number3+1)*TOGETHER).flatMap(({inside:inside2,seams})=>[inside2,seams]);return[meshOf(`group ${number3}, structure`,own2.map(({structure})=>structure),built,materials2.structure,0),meshOf(`group ${number3}, crowd`,own2.map(({crowd})=>crowd),layout.sizes,materials2.crowd,STRAY)].filter(Boolean)}function free2(meshes){for(let mesh of meshes)object.remove(mesh),mesh.geometry.dispose()}function update(given){let next2=structuredClone(given),{stand:stand2,levels,shirts}=next2;if(levels.length!==stand2.sections.length)throw new Error(`there are ${levels.length} levels for ${stand2.sections.length} sections`);let reached=shown?sectionsReached(shown,next2,catalog2):stand2.sections.map((_,index)=>({index,inside:!0,seams:!0,colors:!0})),made2=sections2.slice(0,stand2.sections.length),isMade=new Set(reached.filter(({inside:inside2})=>inside2).map(({index})=>index)),known2=new Map([...made2.entries()].filter(([index])=>!isMade.has(index)).map(([index,{loose}])=>[index,loose])),changed=[],shaped=new Map(standFaces(stand2,catalog2,levels,reached.filter(({seams})=>seams).map(({index})=>index),known2).map(one2=>[one2.index,one2]));for(let{index,inside:isWhole,seams:isShaped,colors:isRecolored}of reached){let colors=colorsOf(stand2,index,shirts,catalog2),last=sections2[index],{faces,inside:inside2,loose}=shaped.get(index)??last,kept=part3=>isRecolored?inColors(last[part3],colors):last[part3];made2[index]={inside:isWhole?partOf(faces.slice(0,inside2),colors):kept("inside"),seams:isShaped?partOf(faces.slice(inside2),colors):kept("seams"),loose},(!last||["inside","seams"].some(part3=>!isSame(made2[index][part3],last[part3])))&&changed.push(index)}sections2.length>made2.length&&made2.length%TOGETHER&&changed.push(made2.length-1);let rebuilt2=[...new Set(changed.map(index=>Math.floor(index/TOGETHER)))],fresh=rebuilt2.map(number3=>groupOf(number3,made2)),count=Math.ceil(made2.length/TOGETHER),removed=[...groups.keys()].filter(number3=>number3>=count);for(let number3 of[...rebuilt2,...removed])free2(groups[number3]??[]);return groups=groups.slice(0,count),rebuilt2.forEach((number3,i)=>{groups[number3]=fresh[i];for(let mesh of fresh[i])object.add(mesh)}),[shown,sections2]=[next2,made2],{rebuilt:rebuilt2,removed}}return update(asked),{object,update,dispose(){free2(groups.flat()),[shown,sections2,groups]=[null,[],[]]}}}var LIMITS={cap:68e3,far:60,back:.1,close:{most:3,far:12}},countAll=faces=>faces.reduce((sum,face)=>sum+countOf(face),0);function boxOf2(points){let low=[1/0,1/0,1/0],high3=[-1/0,-1/0,-1/0];for(let point of points)for(let axis=0;axis<3;axis+=1)low[axis]=Math.min(low[axis],point[axis]),high3[axis]=Math.max(high3[axis],point[axis]);return{low,high:high3}}var cornersOf=faces=>faces.flatMap(({points})=>points),distanceTo=({low,high:high3},point)=>Math.hypot(...point.map((v,axis)=>Math.max(low[axis]-v,0,v-high3[axis])));function makeLevels(catalog2){let measured=new Map;function amountOf({faces,count},section,level2){let known2=level2==="near"?count():null;if(known2!==null)return{count:known2};let{inside:inside2,loose}=parted(faces(),section);return{count:countAll(inside2),loose,box:boxOf2(cornersOf(inside2))}}function measure(stand2){let old=[...measured.values()].flat(),known2=new Map(old.map(one2=>[one2.key,one2])),amounts=new Map(old.flatMap(one2=>[...one2.amounts])),{sections:sections2}=settle(layOut(stand2,catalog2),catalog2),texts=sections2.map(shapeText),keys=sections2.map(({index,crowd},i)=>[texts[i-1],texts[i],texts[i+1],index,crowd].join(`
`)),amountsAt=(i,level2)=>new Map(partsOf(sections2[i],catalog2,level2).map(part3=>(amounts.has(part3.text)||amounts.set(part3.text,amountOf(part3,sections2[i],level2)),[part3.text,amounts.get(part3.text)]))),farParts=new Map,farOf=i=>(farParts.has(i)||farParts.set(i,amountsAt(i,"far")),farParts.get(i)),looseOf=i=>Object.fromEntries(Object.keys(INNER).map(side22=>[side22,[...farOf(i).values()].flatMap(({loose})=>loose[side22])])),fresh=sections2.map(({index})=>index).filter(i=>!known2.has(keys[i])),kept=new Map([...new Set(fresh.flatMap(i=>[i-1,i,i+1]))].filter(i=>sections2[i]).map(i=>[i,looseOf(i)])),atSeams=new Map(standFaces(stand2,catalog2,sections2.map(()=>"far"),fresh,kept).map(({index,faces})=>[index,faces]));return sections2.map(({place:place2},i)=>{if(known2.has(keys[i]))return{...known2.get(keys[i]),place:place2};let far=farOf(i),seams=atSeams.get(i),all=parts82=>[...parts82.values()].reduce((sum,{count})=>sum+count,countAll(seams)),own2=cornersOf(seams.filter(({seam})=>seam===void 0)).map(point=>inFrame(point,place2)),boxes=[...far.values()].map(({box})=>box).filter(({low})=>Number.isFinite(low[0])),counted=new Map(far),coarse=null,fine=null,near2=()=>{if(coarse!==null)return coarse;let parts82=amountsAt(i,"near");for(let[text,amount]of parts82)counted.set(text,amount);return coarse=all(parts82),coarse},close=()=>fine??=countAll(parted(assemble(sections2[i],catalog2,"close"),sections2[i]).inside)+countAll(seams);return{place:place2,key:keys[i],near:near2,close,cost:{far:all(far),box:boxOf2([...own2,...boxes.flatMap(({low,high:high3})=>[low,high3])])},amounts:counted}})}return function(stands,eye,before){if(eye.length!==3||!eye.every(Number.isFinite))throw new Error(`the eye is at ${eye}; it must be three numbers`);let texts=stands.map(stand2=>JSON.stringify(stand2)),now=new Map;stands.forEach((stand2,s)=>now.set(texts[s],measured.get(texts[s])??now.get(texts[s])??measure(stand2))),measured=now;let all=texts.flatMap((text,s)=>measured.get(text).map(({place:place2,cost,near:near22,close},i)=>{let away=distanceTo(cost.box,inFrame(eye,place2));return{s,i,cost,nearCost:near22,close,reach:LIMITS.close.far*(before?.[s]?.[i]==="close"?1:1-LIMITS.back),away:before?.[s]?.[i]==="far"?away/(1-LIMITS.back):away}})),levels=stands.map(({sections:sections2})=>sections2.map(()=>"far")),triangles=all.reduce((sum,{cost})=>sum+cost.far,0),near2=0,extra=0;for(let{s,i,cost,nearCost,close,reach:reach2,away}of all.filter(({away:away2})=>away2<=LIMITS.far).sort((a,b)=>a.away-b.away)){let atNear=nearCost(),more=triangles+atNear-cost.far;if(more-extra>LIMITS.cap)break;if(triangles=more,near2+=1,levels[s][i]="near",near2>LIMITS.close.most||away>reach2)continue;let added=close()-atNear;triangles+=added,extra+=added,levels[s][i]="close"}return{levels,near:near2,sections:all.length,triangles}}}var LIVE={time:[0,1/0],cheer:[0,1],still:[0,1]};function checkLive(values,needed=[]){for(let name2 of new Set([...Object.keys(values),...needed])){if(!Object.hasOwn(LIVE,name2))throw new Error(`live has no value "${name2}"; there are: ${Object.keys(LIVE).join(", ")}`);let value=values[name2],[low,high3]=LIVE[name2];if(!(Number.isFinite(value)&&value>=low&&value<=high3))throw new Error(`live.${name2} is ${value}; it must be a number from ${low} to ${high3}`)}}var PARTS="xyzw",PRECISE=["float","int","sampler2D"].map(type=>`precision highp ${type};`),FREE=(CELL_WIDE-SEAT_PIXELS)/2,vec2=pair=>`vec2(${pair.map(float).join(", ")})`,typeOf=size=>size===1?"float":`vec${size}`,declared=values=>Object.entries(values).map(([name2,text])=>`float ${name2} = ${text};`),numberOf=({at:at2},name2,before="")=>`${before}${at2[name2][0]}.${PARTS[at2[name2][1]]}`,numbersOf=(kind,names,before)=>Object.fromEntries(names.map(name2=>[name2,numberOf(kind,name2,before)])),tableOf=({code})=>`table${code}`,inBlock=({code},lines)=>[`if (code == ${code}) {`,...lines.map(line=>`	${line}`),"}"];function moverLines(kind){let{moved:moved2=[],formulas}=kind.motion;return inBlock(kind,[...declared({x:"position.x",y:"position.y",z:"position.z",...numbersOf(kind,kind.names),...formulas}),"transformed = vec3(atX, atY, atZ);",...moved2.length?[`tinted = mix(color, vec3(${TO_COLOR.join(", ")}), lit);`]:[]])}function stripLines(kind){let{own:own2,spot,finds,table:table2,formulas,perSpot}=kind.motion,step=before=>spot.map((name2,i)=>`${vec2(perSpot[i])} * ${numberOf(kind,name2,before)}`).join(" + ");return inBlock(kind,[...declared({...numbersOf(kind,own2,"held_"),...numbersOf(kind,spot,"goes_"),...finds}),`vec4 row = texelFetch(${tableOf(kind)}, ivec2(int(place + 0.5), 0), 0);`,...declared({...Object.fromEntries(table2.names.map((name2,i)=>[name2,`row.${PARTS[i]}`])),...formulas}),"if (isShown < 0.5) discard;",`shown *= pictureAt(vec2(sheetX, sheetY), ${step("right_")}, ${step("below_")});`])}function picturedLines(kind){let place2=before=>`vec2(${PICTURED.map(name2=>numberOf(kind,name2,before)).join(", ")})`;return inBlock(kind,[`shown *= pictureAt(${["goes_","right_","below_"].map(place2).join(", ")});`])}function shaderText({sizes,kinds},reads){let movers=kinds.filter(({motion})=>motion&&!motion.spot),strips=kinds.filter(({motion})=>motion?.spot),pictured=kinds.filter(({motion})=>!motion),attributesOf=(kind,names)=>names.map(name2=>kind.at[name2][0]),held=[...new Set(strips.flatMap(kind=>attributesOf(kind,kind.motion.own)))],goes=[...new Set([...strips.flatMap(kind=>attributesOf(kind,kind.motion.spot)),...pictured.flatMap(kind=>attributesOf(kind,kind.names))])],values=reads.map(name2=>`uniform float ${name2};`),between32=["flat varying float ofKind;","flat varying vec3 tinted;",...held.map(name2=>`flat varying ${typeOf(sizes[name2])} held_${name2};`),...goes.map(name2=>`varying ${typeOf(sizes[name2])} goes_${name2};`)],{position,color,...own2}=sizes,vertexShader=[...PRECISE,...values,...Object.entries(own2).map(([name2,size])=>`attribute ${typeOf(size)} ${name2};`),...between32,"void main() {",...["vec3 transformed = position;","tinted = color;","ofKind = kind;",...held.map(name2=>`held_${name2} = ${name2};`),...goes.map(name2=>`goes_${name2} = ${name2};`),"int code = int(kind + 0.5);",...movers.flatMap(moverLines),"#include <project_vertex>"].map(line=>`	${line}`),"}"],fragmentShader=[...PRECISE,...values,"uniform sampler2D sheet;",...strips.map(kind=>`uniform sampler2D ${tableOf(kind)};`),...between32,"vec2 heldStep(vec2 way) {",`	return way * (${float(FREE)} / max(length(way), ${float(FREE)}));`,"}","vec3 pictureAt(vec2 spot, vec2 toRight, vec2 toBelow) {",`	vec2 whole = ${vec2([SHEET.wide,SHEET.tall])};`,"	vec4 found = textureGrad(sheet, spot / whole, heldStep(toRight) / whole, heldStep(toBelow) / whole);",`	if (found.a < ${float(FILLED)}) discard;`,"	return found.rgb / found.a;","}","void main() {",...[...goes.flatMap(name2=>[`${typeOf(sizes[name2])} right_${name2} = dFdx(goes_${name2});`,`${typeOf(sizes[name2])} below_${name2} = dFdy(goes_${name2});`]),"vec3 shown = tinted;","int code = int(ofKind + 0.5);",...pictured.flatMap(picturedLines),...strips.flatMap(stripLines),"gl_FragColor = sRGBTransferEOTF(vec4(shown, 1.0));","#include <colorspace_fragment>"].map(line=>`	${line}`),"}"];return{vertexShader:vertexShader.join(`
`),fragmentShader:fragmentShader.join(`
`)}}function tableTexture({id,motion:{table:{names,rows}}}){if(names.length>PARTS.length)throw new Error(`the motion ${id} has a table of ${names.length} numbers a row; there is room for ${PARTS.length}`);let data=new Float32Array(rows.length*PARTS.length);rows.forEach((row3,i)=>data.set(row3,i*PARTS.length));let texture=new DataTexture(data,rows.length,1,RGBAFormat,FloatType);return texture.minFilter=texture.magFilter=NearestFilter,texture.needsUpdate=!0,texture}function setUp(sheet2){let{width,height}=sheet2.image??{};if(width!==SHEET.wide||height!==SHEET.tall)throw new Error(`the picture sheet is ${width} x ${height}; it must be ${SHEET.wide} x ${SHEET.tall}`);Object.assign(sheet2,{flipY:!1,colorSpace:NoColorSpace,premultiplyAlpha:!0,generateMipmaps:!0,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter,wrapS:ClampToEdgeWrapping,wrapT:ClampToEdgeWrapping,needsUpdate:!0})}function makeLive({catalog:catalog2},sheet2){let{sizes,kinds}=cornerLayout(catalog2),known2=kinds.map(kind=>({...kind,motion:kind.id===null?null:catalog2.find("motions",kind.id)})),reads=[...new Set(known2.flatMap(({motion})=>motion?.reads??[]))],start2=Object.fromEntries(reads.map(name2=>[name2,LIVE[name2]?.[0]]));checkLive(start2),setUp(sheet2);let tables=Object.fromEntries(known2.filter(({motion})=>motion?.table).map(kind=>[tableOf(kind),tableTexture(kind)])),uniforms=Object.fromEntries(Object.entries({...start2,sheet:sheet2,...tables}).map(([name2,value])=>[name2,{value}])),material=new ShaderMaterial({name:"crowd",...shaderText({sizes,kinds:known2},reads),uniforms,vertexColors:!0,side:DoubleSide,toneMapped:!1,precision:"highp"});return{material,set(values){checkLive(values);let unread=Object.keys(values).find(name2=>!reads.includes(name2));if(unread!==void 0)throw new Error(`no kind of motion reads live.${unread}; they read: ${reads.join(", ")}`);for(let[name2,value]of Object.entries(values))uniforms[name2].value=value},show(other){setUp(other),uniforms.sheet.value=other},dispose(){material.dispose();for(let table2 of Object.values(tables))table2.dispose()}}}var VERSION=1,CROWD={min:0,max:100},CROWD_STEP=10;function refuse(broken,text){if(broken)throw new Error(text)}function inside(where,run){try{run()}catch(error){throw new Error(`${where}: ${error.message}`,{cause:error})}}function checkRows(rows,tier2){let{min:min2,max:max2}=tier2.rows;refuse(!Number.isInteger(rows)||rows<min2||rows>max2,`rows is ${rows}; tier "${tier2.id}" takes ${min2} to ${max2}`)}function checkCrowd(crowd){refuse(!Number.isInteger(crowd)||crowd<CROWD.min||crowd>CROWD.max||crowd%CROWD_STEP!==0,`crowd is ${crowd}; it must be ${CROWD.min} to ${CROWD.max} in steps of ${CROWD_STEP}`)}function checkColors(colors={},catalog2){for(let[slot,id]of Object.entries(colors))refuse(slot==="shirts","shirts are chosen for the whole park, not here"),catalog2.color(slot,id)}function checkChoices(choices={},typeOf2,catalog2){for(let[name2,styleId]of Object.entries(choices)){if(refuse(!typeOf2.has(name2),`there is no point "${name2}" here; there are: ${[...typeOf2.keys()].join(", ")}`),styleId===null)continue;let style=catalog2.find("styles",styleId);refuse(!style.types.includes(typeOf2.get(name2)),`style "${styleId}" cannot stand on "${name2}"; it is for ${style.types.join(", ")}`)}}function checkSection(section,tier2,catalog2,isLast){catalog2.find("sections",section.kind),section.rows!==void 0&&checkRows(section.rows,tier2),section.crowd!==void 0&&checkCrowd(section.crowd),refuse(section.shirts!==void 0,"shirts are chosen for the whole park, not for a section"),refuse(isLast&&section.aisleAfter!==void 0,"aisleAfter is set on the last section, but an open end always keeps its aisle"),refuse(![void 0,!0,!1].includes(section.aisleAfter),`aisleAfter is ${section.aisleAfter}; it must be true or false`),checkColors(section.colors,catalog2);let typeOf2=new Map(pointIds(tier2).flatMap(({id,type})=>[[id,type],[type,type]]));checkChoices(section.choices,typeOf2,catalog2)}function checkStand(stand2,catalog2){refuse(stand2.version!==VERSION,`version is ${stand2.version}; this kit reads version ${VERSION}`);let tier2=catalog2.find("tiers",stand2.tier);refuse(!Array.isArray(stand2.at)||stand2.at.length!==2||!stand2.at.every(Number.isFinite),`at is ${stand2.at}; it must be two numbers, x and z`),refuse(!Number.isFinite(stand2.turn),`turn is ${stand2.turn}; it must be a number of degrees`),checkRows(stand2.rows,tier2),checkCrowd(stand2.crowd),checkColors(stand2.colors,catalog2),checkChoices(stand2.choices,new Map(tier2.points.map(type=>[type,type])),catalog2),refuse(!stand2.sections?.length,"it has no sections"),stand2.sections.forEach((section,i)=>inside(`section ${i}`,()=>checkSection(section,tier2,catalog2,i===stand2.sections.length-1)))}function checkPark(park,catalog2){inside("park",()=>catalog2.color("shirts",park.shirts)),park.stands.forEach((stand2,i)=>inside(`stand ${i}`,()=>checkStand(stand2,catalog2)))}var parts7={sections:sections_default,tiers:tiers_default,pieces:pieces_default,styles:styles_default,colors:colors_default,motions:motions_default};function makeKit(parts82){let catalog2=makeCatalog(parts82);return{bodyAt,catalog:catalog2,makeCatalog,checkPark,checkStand,choiceAt,colorsOf,cornerLayout,CROWD,CROWD_STEP,exposed,facesOf,figure,isTaken,layOut,levelsFor:makeLevels(catalog2),LIMITS,makeLevels,makeLive,makeStand,normalOf,numbers:numbers_exports,PEOPLE,placeOf,pointIds,pointsOf,sectionsReached,seatedIn,settle,shade,shapeOf,sheet:sheet_exports,standFaces,strokes,tint,trianglesOf}}var ROW={run:.81,lower:.34,upper:.45},FLOOR={first:1.2,outfield:3,concourse:5.28,rooms:9.36,upper:13.44},ROWS2={tall:12,short:8,outfield:8,upper:10},SLAB=.1,OVER={front:5.22,back:14.22},HALL={front:9.74,back:15.24},DECK=FLOOR.upper-SLAB,UPPER={front:OVER.front+2*ROW.run,base:FLOOR.upper+ROW.upper,half:.4},UPPER_TOP=UPPER.base+ROWS2.upper*ROW.upper,MOUTH={wide:3,rows:5,end:UPPER.front+5*ROW.run};var FACE=.22;var FENCE={high:3,thick:.3,center:121.92},TRACK={wide:15*.3048,up:.02};var CORNER2={front:4.5,turn:15};var STEP={rise:.17,run:.28},WALK={back:HALL.back,middle:11.6,corridor:12.9,thick:.35};var CREST={b:8.5,top:FLOOR.outfield+ROWS2.outfield*ROW.lower,low:FLOOR.outfield-.1};var GRASS_WAY=CREST.b*(1-STEP.rise/(CREST.top-CREST.low));var GRADE={street:1/20,bank:1/2};var SIDES4=["left","right"],outfieldKind=side4=>`outfield-${side4}`;var lineShare={left:.8227848131296612,right:.8354430323497358};var DEG=Math.PI/180;var lineOf=bearing=>lineShare[bearing<0?"left":"right"],fenceAt=bearing=>FENCE.center*(lineOf(bearing)+(1-lineOf(bearing))*Math.cos(2*bearing*DEG)),pointAt=(bearing,out=0)=>{let[n,r]=[normalAt(bearing),fenceAt(bearing)];return[r*Math.sin(bearing*DEG)+out*Math.sin(n),.4318-r*Math.cos(bearing*DEG)-out*Math.cos(n)]};function normalAt(bearing){let rise=2*(1-lineOf(bearing))*Math.sin(2*bearing*DEG)*FENCE.center;return bearing*DEG+Math.atan2(rise,fenceAt(bearing))}var FRONT=9,FIRST=9.2,GAP3=FENCE.thick+FACE+.06,WAYS={left:-1,right:1},bySide=make2=>Object.fromEntries(Object.entries(WAYS).map(([side4,way])=>[side4,make2(way,side4)]));function along(from,meters,way){let[bearing,left]=[from,meters];for(;left>0;){let next2=bearing+way*.01,[a,b]=[pointAt(bearing),pointAt(next2)];left-=Math.hypot(b[0]-a[0],b[1]-a[1]),bearing=next2}return bearing}var outfieldTurn=bySide(way=>way*(normalAt(along(way*FIRST,FRONT*7,way))-normalAt(way*FIRST))/DEG/7);function chain(out,way,side4){let[x0,z0]=pointAt(way*FIRST,out),half5=way*(outfieldTurn[side4]/2)*DEG,[x,z,angle]=[x0,z0,-normalAt(way*FIRST)],seams=[{x,z,angle}];for(let i=0;i<7;i+=1)angle-=half5,x+=way*Math.cos(angle)*FRONT,z-=way*Math.sin(angle)*FRONT,angle-=half5,seams.push({x,z,angle});return seams}var behindFence=(x,z)=>{let bearing=Math.atan2(x,.4318-z)/DEG;return(Math.hypot(x,.4318-z)-fenceAt(bearing))*Math.cos(normalAt(bearing)-bearing*DEG)};function nearest(seams){let least=1/0;for(let i=0;i<7;i+=1)for(let t=0;t<=1;t+=.05)least=Math.min(least,behindFence(seams[i].x+(seams[i+1].x-seams[i].x)*t,seams[i].z+(seams[i+1].z-seams[i].z)*t));return least}var outfieldSeams=bySide((way,side4)=>{let out=GAP3;for(let i=0;i<40;i+=1)out+=GAP3-nearest(chain(out,way,side4));let seams=chain(out,way,side4);return way>0?seams:seams.toReversed()});var{lower}=parts7.tiers,RAILS=["rail.front","rail.aisle"],styled=(points,extra={})=>Object.fromEntries(points.map(type=>[type,extra[type]??lower.defaults.styles[type]])),tier=(id,label,sizes,pieces2,points)=>({...lower,id,label,...sizes,pieces:pieces2,points,defaults:{...lower.defaults,styles:styled(points)}}),SEATING=["floor","aisle-steps","seat","person"],tiers={...parts7.tiers,outfield:tier("outfield","Outfield seats",{base:FLOOR.outfield,aislePieces:[]},lower.pieces,lower.points),upper:tier("upper","Upper deck",{base:UPPER.base,rise:ROW.upper,entered:"front"},SEATING,[...RAILS,"rail.end","wall.back"]),mouth:tier("mouth","Upper deck over a mouth",{rowsBefore:MOUTH.rows,base:UPPER.base+MOUTH.rows*ROW.upper,rise:ROW.upper,entered:"front",rows:{min:ROWS2.upper-MOUTH.rows,max:ROWS2.upper-MOUTH.rows}},SEATING,[...RAILS,"rail.end","wall.back"]),terrace:tier("terrace","Terrace",{base:FLOOR.rooms-2*ROW.lower,rows:{min:2,max:2}},SEATING,RAILS)},cornerAt=(id,b)=>({[id]:{id,label:"Corner",front:CORNER2.front+2*b*Math.sin(CORNER2.turn/2*Math.PI/180),turn:CORNER2.turn}}),sections={...parts7.sections,...cornerAt("corner-over",OVER.front),...cornerAt("corner-upper",UPPER.front),...cornerAt("corner-mouth",MOUTH.end),...Object.fromEntries(SIDES4.map(side4=>[outfieldKind(side4),{id:outfieldKind(side4),label:"Outfield",front:FRONT,turn:outfieldTurn[side4]}]))};if(DECK>=FLOOR.upper)throw new Error("the upper deck has no floor");var pieces={...parts7.pieces};for(let side4 of SIDES4){let wall2=parts7.pieces["end-wall"],id="wall-except-"+side4;pieces[id]={id,build:part3=>wall2.build({...part3,ends:{...part3.ends,[side4]:!1}})};let name2="outfield-"+side4;tiers[name2]={...tiers.outfield,id:name2,pieces:lower.pieces.map(key=>key===wall2.id?id:key)}}var kit=makeKit({...parts7,tiers,sections,pieces}),PAINTS=parts7.colors;var NO_JOINT={hue:[1,1,1],mix:0,gain:1},skin=(tile,{along:along3=!1,relief=1,joint=NO_JOINT,edge:edge2=0,foot:foot3=0,swell=0,sheen=0,luck=0}={})=>({tile,along:along3,relief,joint,edge:edge2,foot:foot3,swell,sheen,luck}),table={brick:skin([1.84,1.872],{relief:.9,joint:{hue:[1.12,1,.86],mix:.9,gain:2.1},foot:.3}),stone:skin([1.6,1.6],{relief:1,joint:{...NO_JOINT,gain:.55},edge:.3,foot:.4,luck:.1}),concrete:skin([2.4,2.4],{relief:.8,joint:{...NO_JOINT,gain:.6},edge:.22,foot:.25,luck:.03}),paving:skin([1.8,1.8],{relief:.9,joint:{...NO_JOINT,gain:.5},edge:.15}),steel:skin([1,1],{along:!0,relief:.6,joint:{hue:[1.25,.9,.7],mix:.7,gain:.7},edge:.35,foot:.12,sheen:.16,luck:.04}),galvanized:skin([.6,.6],{along:!0,relief:.4,edge:.3,sheen:.22,luck:.05}),wood:skin([1.6,.4],{along:!0,relief:1,joint:{...NO_JOINT,gain:.45},edge:.25,luck:.22}),vinyl:skin([.5,.5],{relief:.5,joint:{...NO_JOINT,gain:.6},edge:-.35,foot:.2,swell:.3,sheen:.1,luck:.06}),asphalt:skin([1.6,1.6],{relief:.9,joint:{...NO_JOINT,gain:.45}}),bark:skin([.8,.5],{along:!0,relief:1,joint:{...NO_JOINT,gain:.45},luck:.1}),leaf:skin([.7,.7],{relief:1,joint:{...NO_JOINT,gain:.4},luck:.14}),mulch:skin([.7,.7],{relief:1,joint:{...NO_JOINT,gain:.35}}),lawn:skin([.8,.8],{relief:1,joint:{...NO_JOINT,gain:.5}}),glass:skin([1.6,1.6],{relief:.15,sheen:.7,luck:.05}),mesh:skin([.3,.3],{relief:1,sheen:.1}),carpaint:skin([.4,.4],{relief:.1,edge:.2,foot:.12,sheen:.42}),roofing:skin([1.8,1.8],{relief:1,joint:{...NO_JOINT,gain:.7},edge:.2,sheen:.12}),slab:skin([2.4,2.4],{relief:.7,joint:{...NO_JOINT,gain:.55},edge:-.5,luck:.04}),domes:skin([.24,.24],{relief:1,joint:{...NO_JOINT,gain:.6}})},SKINS=Object.entries(table).map(([name2,facts2],i)=>({name:name2,id:i+1,...facts2})),byName=new Map(SKINS.map(one2=>[one2.name,one2]));var{normalOf:normalOf2,shade:shade2}=kit;var{cos,sin,PI,abs}=Math;function randomStream(seed){return()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}var TILE_M=1.28;function bakeTurf(size,random){let count=size*size,dot3=TILE_M/size,wrap2=i=>(i%size+size)%size,at2=(x,y)=>wrap2(Math.round(y))*size+wrap2(Math.round(x)),blades=new Float32Array(count).fill(.1),high3=new Float32Array(count),hill=new Float32Array(count),dent=new Float32Array(count);for(let n=Math.round(TILE_M*TILE_M*5200);n>0;n--){let x=random()*size,y=random()*size,long=(.024+.03*random())/dot3,lean=(random()-.5)*1.1,bend=(random()-.5)*.9,own2=.34+.5*random()+(random()<.06?.26:0),wide2=(.0021+.0016*random())/dot3;for(let step=0;step<=long;step+=.7){let t=step/long,half5=wide2*(1-t*t*.85),across2=x+(lean*t+bend*t*t)*long*.55;for(let side4=-half5;side4<=half5;side4+=.7){let i=at2(across2+side4,y+step),round=.86+.22*side4/Math.max(half5,.5);blades[i]=own2*(.3+.75*t)*round,high3[i]=t}}}let lump=(x,y,r,tall)=>{let reach2=Math.ceil(r);for(let b=-reach2;b<=reach2;b++)for(let a=-reach2;a<=reach2;a++){let far=Math.hypot(a,b)/r;if(far<1){let i=at2(x+a,y+b);hill[i]=Math.max(hill[i],tall*Math.sqrt(1-far*far))}}};for(let i=0;i<count;i++)hill[i]=random()*.5;for(let n=Math.round(TILE_M*TILE_M*5200);n>0;n--)lump(random()*size,random()*size,.9+1.9*random()*random(),.5+.7*random());for(let n=Math.round(TILE_M*TILE_M*900);n>0;n--)lump(random()*size,random()*size,2+2.6*random(),.3+.5*random());for(let n=Math.round(TILE_M*TILE_M*34);n>0;n--)lump(random()*size,random()*size,2.2+2.4*random()*random(),1.5+1.3*random());let STUDS=[[-.03,.112],[.028,.116],[-.036,.07],[.036,.074],[-.03,.026],[.03,.028],[-.024,-.08],[.024,-.08],[0,-.115]],STUD=.0085,sole=b=>b<-.14||b>.145?0:(.047-.013*Math.exp(-(((b+.035)/.045)**2)))*Math.sqrt(Math.max(0,1-((b-.003)/.1425)**8-(b<0?.25*(b/.14)**2:.12*(b/.145)**2)));for(let n=0;n<9;n++){let x=random()*size,y=random()*size,turn=(random()-.5)*1.9,c=Math.cos(turn),s=Math.sin(turn),deep=.6+.4*random(),reach2=Math.ceil(.17/dot3);for(let down=-reach2;down<=reach2;down++)for(let over=-reach2;over<=reach2;over++){let a=(over*c+down*s)*dot3,b=(down*c-over*s)*dot3,inside2=Math.min(1,Math.max(0,(sole(b)-Math.abs(a))/.006));if(!inside2)continue;let hole=.8*inside2;for(let[p,q]of STUDS)hole=Math.max(hole,2.6*Math.min(1,Math.max(0,(STUD-Math.hypot(a-p,(b-q)*.8))/.003)));let i=at2(x+over,y+down);dent[i]=Math.max(dent[i],hole*deep)}}let lit=new Float32Array(count),prints=new Float32Array(count);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*size+x,slope=hill[at2(x,y+1)]-hill[at2(x,y-1)],shade3=Math.max(0,hill[at2(x,y+2)]-hill[i]-.5);prints[i]=-.1*dent[i]-.34*(dent[i]-dent[at2(x,y+2)]),lit[i]=.5-.17*slope-.2*shade3+.07*hill[i]}let dots=new Uint8Array(4*count);return[[blades,.62],[lit,1.15],[prints,.75],[high3,.9]].forEach(([values,gain],channel)=>{let mean=values.reduce((sum,one2)=>sum+one2,0)/count;for(let i=0;i<count;i++)dots[4*i+channel]=Math.min(255,Math.max(0,128+255*gain*(values[i]-mean)))}),dots}function wornSpots(spots,meters){return[["1B","3B"],["2B","SS"],["LF","RF"],["CF"]].map(men=>{let stands=men.flatMap(man=>Object.values(spots[man].bearing_deg).map(deg=>({deg:men.length>1?Math.abs(deg):deg,deep:spots[man].depth_ft*meters}))),middle2=key=>stands.reduce((sum,one2)=>sum+one2[key],0)/stands.length,turn=middle2("deg")*Math.PI/180;return[middle2("deep")*Math.sin(turn),middle2("deep")*Math.cos(turn)]})}var worn=wornSpots({"1B":{depth_ft:107.5,bearing_deg:{L:36.5,R:30.5}},"2B":{depth_ft:145,bearing_deg:{L:20,R:9}},SS:{depth_ft:145,bearing_deg:{L:-9,R:-18}},"3B":{depth_ft:105,bearing_deg:{L:-27,R:-36}},LF:{depth_ft:290,bearing_deg:{L:-27,R:-27}},CF:{depth_ft:315,bearing_deg:{L:-.5,R:-.5}},RF:{depth_ft:290,bearing_deg:{L:27,R:27}}},.3048);import{ShaderMaterial as ShaderMaterial2}from"three";var MAP={dots:512,x:-180,z:-190,wide:360,high:64};var MOODS={today:0,moody:1,moodier:1.6},MOOD=MOODS.moody,LIGHT_AREA=[MAP.x,MAP.z,1/MAP.wide,1/MAP.wide],LIGHT_TEXT=`
uniform sampler2D lightMap;
uniform vec4 lightArea;
uniform float mood;
// the light at a point of the park: x warm, y white, z how deep in the shade
vec3 lightAt(vec2 at, float up) {
	vec4 found = texture2D(lightMap, (at - lightArea.xy) * lightArea.zw);
	return vec3(found.x * found.x, found.y * found.y, found.z * smoothstep(0.0, 2.6, found.w * ${MAP.high.toFixed(1)} - up));
}
// what is left of a color where only the dusk is, as on screen: less of red than of blue
vec3 duskShare() { return exp(-mood * vec3(0.78, 0.60, 0.40)); }
vec3 litShare(vec3 light) {
	vec3 share = mix(duskShare(), vec3(1.0), light.y);
	share *= 1.0 - light.z * (1.0 - exp(-mood * 0.5));
	return share + (1.0 - exp(-mood * 1.1)) * light.x * vec3(0.92, 0.56, 0.20);
}
// col: a color of the ground as on screen; at: where it lies in the park
vec3 groundLit(vec3 col, vec3 at) {
	if (mood <= 0.0) return col;
	return col * litShare(lightAt(at.xz, at.y));
}
// c: a color of something built, linear; at: where in the park. It turns its light side to the towers, over the field
vec3 builtLit(vec3 c, vec3 at) {
	if (mood <= 0.0) return c;
	vec3 facing = normalize(cross(dFdx(at), dFdy(at))), from = normalize(vec3(0.0, 34.0, -40.0) - at);
	// what stands on the edge of a roof's shade or of a lamp's pool is lit as the ground before it
	vec3 light = lightAt(at.xz + 0.8 * facing.xz, at.y);
	light.y *= smoothstep(-0.15, 0.55, dot(facing, from)) / (1.0 + at.y * at.y / 500.0);
	light.x *= exp(-max(at.y - 2.0, 0.0) * 0.3);
	// a roof shades the ground more than who or what stands under it
	light.z *= 0.6;
	return c * pow(litShare(light), vec3(2.2));
}
`;import{DataArrayTexture,LinearFilter as LinearFilter2,LinearMipmapLinearFilter as LinearMipmapLinearFilter2,RepeatWrapping,RGBAFormat as RGBAFormat2,Vector4}from"three";var streetPatterns=({cloud:cloud2,smooth:smooth3,wrap:wrap2,dotOf:dotOf2})=>({slab(){let broom=cloud2(6,170,1),fine=cloud2(256,256,2),broad=cloud2(5,5,3),stain=cloud2(14,14,4),pit=cloud2(110,110,5);return(x,y,p,q)=>{let line=broom(p,q),f=fine(p,q),hole=smooth3(.86,.95,pit(p,q));return dotOf2(.0011*line+4e-4*f-.001*hole,.99+.12*(broad(p,q)-.5)+.1*(line-.5)+.12*(f-.5)-.16*smooth3(.68,.9,stain(p,q)),.6*hole)}},domes(){let fine=cloud2(120,120,1),worn2=cloud2(3,3,2),STEP2=.06;return(x,y,p,q)=>{let off=Math.hypot(wrap2(x,STEP2)-STEP2/2,wrap2(y,STEP2)-STEP2/2),dome=1-smooth3(.006,.0125,off),shade3=(1-smooth3(.0125,.021,off))*(1-dome),f=fine(p,q);return dotOf2(.005*dome+3e-4*f,.93+.2*dome*(.6+.4*worn2(p,q))+.08*(f-.5),.7*shade3)}}});var{floor,abs:abs2,min,max,hypot,sin:sin2,cos:cos2,PI:PI2,imul}=Math,smooth=(a,b,x)=>{let t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,wrap=(i,n)=>(i%n+n)%n,near=(i,n)=>i>=0&&i<n?i:wrap(i,n),luckOf=(x,y,seed)=>{let h=imul(x+11,374761393)^imul(y+7,668265263)^imul(seed+3,2147433316);return h=imul(h^h>>>13,1274126177),h=imul(h^h>>>16,-2048144777),((h^h>>>13)>>>0)/4294967296},streamOf2=seed=>{let i=0;return()=>luckOf(i++,seed,77)};function cloud(wide2,high3,seed){let list=new Float32Array(wide2*high3);for(let j=0,k=0;j<high3;j+=1)for(let i=0;i<wide2;i+=1,k+=1)list[k]=luckOf(i,j,seed);let row3=NaN,j0=0,j1=0,t=0;return(p,q)=>{if(q!==row3){let y=q*high3,j=floor(y),b=y-j,below=near(j,high3);row3=q,t=b*b*(3-2*b),j0=below*wide2,j1=(below+1===high3?0:below+1)*wide2}let x=p*wide2,i=floor(x),a=x-i,s=a*a*(3-2*a),i0=near(i,wide2),i1=i0+1===wide2?0:i0+1;return mix(mix(list[j0+i0],list[j0+i1],s),mix(list[j1+i0],list[j1+i1],s),t)}}function bond(size,joint,columns2,rows,seed){let round=joint*.7,lucks=[],luckAt=(column,row3)=>lucks[row3*columns2+column]??=[0,1,2].map(k=>luckOf(column,row3,seed+k));return(x,y,worn2=0)=>{let row3=floor(y/size[1]),along3=x/size[0]+.5*near(row3,2),column=floor(along3),dx=(along3-column-.5)*size[0],dy=y-(row3+.5)*size[1],a=abs2(dx)-size[0]/2+joint/2+worn2+round,b=abs2(dy)-size[1]/2+joint/2+worn2+round,out=a>0?b>0?hypot(a,b):a:b>0?b:0;return{inside:round-out-min(max(a,b),0),dx,dy,luck:luckAt(near(column,columns2),near(row3,rows))}}}var past=(dx,dy,r)=>dx*dx+dy*dy>r*r*1.000001,DOT=new Float64Array(3),dotOf=(height,tone2,joint)=>(DOT[0]=height,DOT[1]=tone2,DOT[2]=joint,DOT),BY_DOT={brick(){let at2=bond([.23,.078],.011,8,24,5),worn2=cloud(90,90,1),rough=cloud(150,150,2),fine=cloud(256,256,3),blot=cloud(26,40,4),stain=cloud(5,4,5);return(x,y,p,q)=>{let r=rough(p,q),f=fine(p,q),{inside:inside2,dx,dy,luck}=at2(x,y,(worn2(p,q)-.5)*.006),face=smooth(-.001,.0035,inside2),tone2=.86+.26*luck[0]+.3*(r-.5)+.16*(f-.5)-.3*smooth(.55,.85,blot(p,q))+.12*(stain(p,q)-.5);luck[1]<.1?tone2*=.56:luck[1]>.95&&(tone2*=1.3);let mortar=(.9+.35*(f-.5))*(dy>0&&abs2(dy)>.032?1.08:.72);return dotOf(.0045*smooth(-.002,.007,inside2)+.0011*r*face+5e-4*f+.002*(luck[2]-.5)*face*dx/.115,mix(mortar,tone2,face),1-face)}},stone(){let dents=cloud(34,34,1),holes=cloud(97,121,2),skew=cloud(40,40,8),fine=cloud(230,230,3),stain=cloud(7,12,4),run=cloud(22,3,5);return(x,y,p,q)=>{let pit=smooth(.78,.93,holes(p+.03*skew(p,q),q+.03*skew(q,p))),d=dents(p,q),f=fine(p,q);return dotOf(.004*d+.0012*f-.0025*pit,.94+.2*(d-.5)+.2*(f-.5)-.13*smooth(.45,.8,stain(p,q))-.16*smooth(.55,.8,run(p,q)),pit*.7)}},concrete(){let broad=cloud(5,4,1),mid=cloud(16,14,2),fine=cloud(256,256,3),run=cloud(40,3,4),pores=streamOf2(9),hole=Array.from({length:90},()=>[pores()*2.4,pores()*2.4,.003+.006*pores()**3]),cell=[];for(let one2 of hole)(cell[floor(one2[0]/.1)+24*floor(one2[1]/.1)]??=[]).push(one2);return(x,y,p,q)=>{let seam=min(abs2(wrap(x+.6,1.2)-.6),abs2(wrap(y+1.2,2.4)-1.2)),tx=wrap(x,.6)-.3,ty=wrap(y,1.2)-.6,tie=past(tx,ty,.02)?.02:hypot(tx,ty),f=fine(p,q),deep=max(1-smooth(.004,.009,seam),.9*(1-smooth(.015,.02,tie))),holes=cell[floor(x/.1)+24*floor(y/.1)],m=mid(p,q);if(holes)for(let one2 of holes)deep=max(deep,.7*(1-smooth(one2[2]*.7,one2[2],hypot(x-one2[0],y-one2[1]))));return dotOf(-.004*deep+5e-4*f+.002*m,.99+.2*(broad(p,q)-.5)+.16*(m-.5)+.12*(f-.5)-.14*smooth(.6,.85,run(p,q)),deep)}},paving(){let at2=bond([.6,.3],.009,3,6,21),fine=cloud(256,256,1),mid=cloud(24,24,2),stain=cloud(6,6,3);return(x,y,p,q)=>{let{inside:inside2,dx,dy,luck}=at2(x,y),f=fine(p,q),face=smooth(-.002,.003,inside2);return dotOf(.004*smooth(-.002,.007,inside2)+9e-4*f+.004*face*((luck[1]-.5)*dx+(luck[2]-.5)*dy),.9+.2*luck[0]+.2*(f-.5)+.12*(mid(p,q)-.5)-.12*smooth(.5,.8,stain(p,q)),1-face)}},steel(){let peel=cloud(120,120,1),brush=cloud(8,110,2),broad=cloud(4,5,3),chip=cloud(60,70,4),where=cloud(7,9,5);return(x,y,p,q)=>{let bare=smooth(.88,.93,chip(p,q))*smooth(.72,.85,where(p,q));return dotOf(7e-4*peel(p,q)-6e-4*bare,.99+.1*(brush(p,q)-.5)+.14*(broad(p,q)-.5),bare)}},galvanized(){let seeds=Array.from({length:196},(_,i)=>[(i%14+luckOf(i,1,8))/14,(floor(i/14)+luckOf(i,2,8))/14,luckOf(i,3,8)]),fine=cloud(200,200,1);return(x,y,p,q)=>{let best=9,luck=0,ci=floor(p*14),cj=floor(q*14);for(let j=-1;j<2;j+=1)for(let i=-1;i<2;i+=1){let seed=seeds[near(cj+j,14)*14+near(ci+i,14)],dx=abs2(p-seed[0]),dy=abs2(q-seed[1]),mx=min(dx,1-dx),my=min(dy,1-dy);if(past(mx,my,best))continue;let d=hypot(mx,my);d<best&&(best=d,luck=seed[2])}let f=fine(p,q);return dotOf(3e-4*f,.94+.12*luck+.08*(f-.5),0)}},wood(){let bend=cloud(5,6,1),fiber=cloud(14,170,2),broad=cloud(4,9,3),crack=cloud(9,90,4),knots=[[.31,.27],[.83,.7]];return(x,y,p,q)=>{let near2=0,push=0;for(let knot of knots){let dx=(p-knot[0])*1.6,dy=(q-knot[1])*.4,d=hypot(dx*.45,dy);near2=max(near2,1-smooth(.006,.013,d)),push+=.012*Math.exp(-d*d/6e-4)*dy/hypot(dy,.008)}let ring=wrap((q*.4+push+.028*bend(p,q))/.02,1),late=smooth(.55,.92,ring)*(1-smooth(.94,1,ring)),f=fiber(p,q),split=smooth(.84,.92,crack(p,q));return dotOf(.0012*late+8e-4*f-.002*split,(1.04+.16*(broad(p,q)-.5)+.22*(f-.5)-.26*late)*(1-.5*near2),split*.8)}},vinyl(){let grain2=cloud(130,130,1),broad=cloud(3,4,2);return(x,y,p,q)=>{let g=smooth(.25,.7,grain2(p,q));return dotOf(7e-4*g,.98+.06*(g-.5)+.1*(broad(p,q)-.5),0)}},asphalt(){let stones=cloud(230,230,1),big=cloud(110,110,2),broad=cloud(4,5,3),way=cloud(7,7,4),other=cloud(16,16,5),where=cloud(3,3,6);return(x,y,p,q)=>{let s=stones(p,q),b=big(p,q),crack=(1-smooth(.004,.016,abs2(way(p,q)+.25*other(p,q)-.62)))*smooth(.5,.6,where(p,q));return dotOf(.0018*s+.001*b-.004*crack,.92+.5*smooth(.72,.95,s)+.24*(b-.5)+.16*(broad(p,q)-.5)-.16*smooth(.3,0,s),crack)}},bark(){let bend=cloud(7,6,1),fine=cloud(40,130,3),tone2=cloud(6,14,4),end=Array.from({length:9},(_,i)=>cloud(5,1,30+i));return(x,y,p,q)=>{let along3=q*9+.75*(bend(p,q)-.5),k=wrap(floor(along3),9),off=.5-abs2(along3-floor(along3)-.5),broken=abs2(end[k](p,0)-.5),f=fine(p,q),deep=max(1-smooth(.03,.2,off),1-smooth(.012,.05,broken));return dotOf(-.009*deep+.002*f,1.02+.34*(f-.5)+.3*(tone2(p,q)-.5),deep*.9)}},glass(){let smear=cloud(9,3,1);return(x,y,p,q)=>dotOf(0,.98+.08*(smear(p,q)-.5),0)},mesh(){return(x,y)=>{let a=wrap(x+y,.06)-.03,b=wrap(x-y,.06)-.03,d=min(abs2(a),abs2(b))*.707;return dotOf(.002*(1-smooth(0,.0032,d)),1,1-smooth(.0022,.0036,d))}},carpaint(){let flake=cloud(256,256,1);return(x,y,p,q)=>dotOf(0,.98+.05*(flake(p,q)-.5),0)},roofing(){let broad=cloud(4,3,1),run=cloud(36,4,2),fine=cloud(200,200,3);return(x,y,p,q)=>{let off=abs2(wrap(x,.45)-.225),rib=1-smooth(.006,.016,off),shade3=(1-smooth(.014,.04,off))*(1-rib);return dotOf(.012*rib+4e-4*fine(p,q),.97+.12*rib+.14*(broad(p,q)-.5)-.12*smooth(.55,.85,run(p,q)),shade3*.6)}}};Object.assign(BY_DOT,streetPatterns({cloud,smooth,wrap,dotOf}));var THROWN={leaf:{count:620,long:[.055,.1],wide:[.028,.045],high:.014,isPointed:!0,lean:null},mulch:{count:900,long:[.03,.09],wide:[.008,.02],high:.008,isPointed:!1,lean:null},lawn:{count:5200,long:[.04,.09],wide:[.0035,.006],high:.006,isPointed:!0,lean:[PI2/2,.75]}};var COUNT3=SKINS.length,FACTS=4,facts=SKINS.flatMap(({name:name2,tile,relief,sheen,joint,edge:edge2,foot:foot3,swell,luck})=>[[1/tile[0],1/tile[1],relief,sheen],[...joint.hue,joint.mix],[joint.gain,edge2,foot3,swell],[luck,name2==="mesh"?1:0,0,0]].map(row3=>new Vector4(...row3))),ALL=SKINS.map(({name:name2})=>name2);var SKIN_FRAGMENT=`
uniform mediump sampler2DArray skins;
uniform vec4 toLight;
uniform float relief;
uniform vec4 sky;
varying vec2 skinSpot;
varying vec2 skinOff;
varying vec3 skinAt;
flat varying vec4 skinAlong;
flat varying vec4 skinFacing;
flat varying vec2 skinHalf;
uniform vec4 skinFacts[${COUNT3*FACTS}];
// c: the color of the face with its light in it, linear. Only for a face that has a skin
vec3 skinned(vec3 c) {
	int id = int(skinAlong.w + 0.5) - 1, row = id * ${FACTS};
	vec4 size = skinFacts[row], joint = skinFacts[row + 1], wear = skinFacts[row + 2], luck = skinFacts[row + 3];
	vec4 dot4 = texture(skins, vec3(skinSpot * size.xy, float(id)));
	if (luck.y > 0.5 && dot4.a < (fwidth(skinSpot.x) + fwidth(skinSpot.y) < 0.012 ? 0.5 : fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))))) discard;
	vec3 way = skinAlong.xyz / 127.0, facing = skinFacing.xyz, up = cross(facing, way), from = normalize(toLight.xyz - toLight.w * skinAt);
	// the light follows the slope of the pattern
	vec2 slope = (dot4.rg * 255.0 - 128.0) / 127.0;
	float lit = 1.0 - relief * size.z * dot(slope, vec2(dot(from, way), dot(from, up)));
	// broad unevenness, never twice the same along a wall
	float broad = sin(skinSpot.x * 0.71 + 1.9 * sin(skinSpot.y * 0.53)) * sin(skinSpot.y * 0.83 + 1.4 * sin(skinSpot.x * 0.37));
	c *= dot4.b * 1.992 * max(lit, 0.25) * (1.0 + 0.05 * broad + luck.x * (skinFacing.w - 0.5));
	float joined = luck.y > 0.5 ? 0.0 : dot4.a;
	c = mix(c, mix(c, joint.rgb * dot(c, vec3(0.25, 0.6, 0.15)), joint.w) * wear.x, joined);
	if (skinHalf.x > 0.0) {
		vec2 off = skinHalf - abs(skinOff);
		float rim = min(off.x, off.y), soft = max(fwidth(rim), 1e-4), wide = min(0.012, 0.2 * min(skinHalf.x, skinHalf.y));
		// a corner that has been touched catches the light; a line thinner than a dot gives only its share of it
		c *= 1.0 + relief * wear.y * (1.0 - smoothstep(wide, wide + soft, rim)) * min(1.0, wide / soft);
		c *= 1.0 - relief * wear.w * exp(-rim / (0.05 + 0.08 * min(skinHalf.x, skinHalf.y)));
		if (abs(facing.y) < 0.5 && abs(way.y) < 0.5) c *= 1.0 - wear.z * exp(-(skinOff.y + skinHalf.y) * 5.0) * (0.8 + 0.2 * broad);
	}
	if (size.w > 0.0) {
		vec3 seen = normalize(skinAt - cameraPosition), back = reflect(seen, normalize(facing + 0.6 * relief * (slope.x * way + slope.y * up)));
		float flat1 = 1.0 - max(0.0, -dot(seen, facing)), much = size.w * (0.25 + 0.75 * flat1 * flat1 * flat1);
		// the sky in it, paler toward its rim, and the lamps
		c += much * (sky.rgb * (0.5 + 1.6 * smoothstep(0.75, 0.0, abs(back.y))) * step(-0.05, back.y) + sky.w * 0.9 * pow(max(0.0, dot(back, from)), 40.0));
	}
	return c;
}
`;var HOLD=`
uniform float quiet;
uniform float gone;
vec3 quieted(vec3 c) {
	float light = dot(c, vec3(0.25, 0.6, 0.15));
	return mix(c, vec3(light) * vec3(0.34, 0.5, 0.6) + vec3(0.004, 0.012, 0.019), quiet * 0.86);
}
void stepAway() {
	if (gone > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < gone) discard;
}
`;import{DataTexture as DataTexture2,LinearFilter as LinearFilter3,LinearMipmapLinearFilter as LinearMipmapLinearFilter3,RepeatWrapping as RepeatWrapping2}from"three";var DOTS=512,NOISE_DOTS=256,made=null,grain=()=>made??=make();function make(){let next2=randomStream(724),noise=new DataTexture2(Uint8Array.from({length:NOISE_DOTS*NOISE_DOTS*4},()=>next2()*256),NOISE_DOTS,NOISE_DOTS),turf=new DataTexture2(bakeTurf(DOTS,randomStream(412)),DOTS,DOTS);return Object.assign(noise,{wrapS:RepeatWrapping2,wrapT:RepeatWrapping2,magFilter:LinearFilter3,minFilter:LinearMipmapLinearFilter3,generateMipmaps:!0,needsUpdate:!0}),Object.assign(turf,{wrapS:RepeatWrapping2,wrapT:RepeatWrapping2,magFilter:LinearFilter3,minFilter:LinearMipmapLinearFilter3,anisotropy:4,generateMipmaps:!0,needsUpdate:!0}),{noise,turf}}import{AdditiveBlending,BufferAttribute as BufferAttribute3,BufferGeometry as BufferGeometry3,DataTexture as DataTexture3,LinearFilter as LinearFilter4,Mesh as Mesh2,ShaderMaterial as ShaderMaterial3,Vector4 as Vector42}from"three";var{normalOf:normalOf3}=kit;var GROUND=`${HOLD}
vec3 dusk(vec3 c) { return pow(quieted(pow(max(c, 0.0), vec3(2.2))), vec3(1.0 / 2.2)); }
`;var netMaterial=new MeshBasicMaterial({color:13623522,transparent:!0,opacity:.07,side:DoubleSide2,depthWrite:!1});var BUILDINGS={row:{floors:[2,3],first:3.5,high:3.2,lot:[6.4,8.6],deep:[13,17],front:[2.2,3.2],gap:0,base:"steps",window:"sash",walls:"brick",top:"cornice",roofs:["tar","silver","deck"],lit:[.3,.6],alike:.72},flats:{floors:[3,4],first:3.4,high:3.15,lot:[11,17],deep:[18,23],front:[.6,2.4],gap:1.2,base:"door",window:"pair",walls:"brick",top:"cornice",roofs:["tar","silver","hut","tank"],lit:[.35,.62],alike:.4,escape:.5},shop:{floors:[2,3],first:4.3,high:3.3,lot:[7,12],deep:[16,23],front:[0,0],gap:0,base:"shop",window:"sash",walls:"painted",top:"cornice",roofs:["tar","hut","silver","units"],lit:[.3,.6],alike:.1,sign:1,escape:.2},low:{floors:[1,1],first:4.8,high:3.4,lot:[10,18],deep:[14,22],front:[0,0],gap:0,base:"shop",window:"sash",walls:"painted",top:"parapet",roofs:["units","silver"],lit:[.3,.5],alike:0,sign:1},loft:{floors:[4,6],first:4.6,high:3.9,lot:[20,32],deep:[22,28],front:[0,0],gap:0,base:"shop",window:"loft",walls:"loft",top:"parapet",roofs:["tank","hut","units"],lit:[.25,.55],alike:.1,sign:.6,escape:.6},office:{floors:[6,14],first:5,high:3.7,lot:[24,36],deep:[22,28],front:[0,0],gap:0,base:"shop",walls:"stone",roofs:["units","hut"],lit:[.2,.5],alike:0,sign:.4},tower:{floors:[20,52],first:6,high:3.9,lot:[30,44],deep:[28,34],front:[0,0],gap:4,base:"shop",walls:"glass",roofs:["units"],lit:[.1,.42],alike:0},house:{floors:[1,2],first:2.9,high:2.7,lot:[15,22],deep:[9,12],front:[6,9],gap:4,base:"porch",window:"sash",walls:"boards",top:"gable",roofs:["gable"],lit:[.3,.6],alike:0},main:{floors:[1,2],first:4.2,high:3.2,lot:[8,13],deep:[15,20],front:[0,0],gap:0,base:"shop",window:"sash",walls:"painted",top:"parapet",roofs:["tar","units"],lit:[.3,.6],alike:0,sign:1}},WINDOWS={sash:{bay:2.35,side:.29,foot:.26,head:.8,panes:[1,2],frame:1},pair:{bay:3.4,side:.18,foot:.27,head:.79,panes:[2,2],frame:1},loft:{bay:4.1,side:.17,foot:.19,head:.85,panes:[5,5],frame:0},band:{bay:3,side:.04,foot:.3,head:.82,panes:[2,1],frame:0},tall:{bay:3.1,side:.1,foot:.12,head:.9,panes:[1,1],frame:0},shop:{bay:3.6,side:.06,foot:.11,head:.72,panes:[2,1],frame:0},door:{bay:3.4,side:.3,foot:.02,head:.72,panes:[1,1],frame:1},none:{bay:4,side:.5,foot:.5,head:.5,panes:[1,1],frame:0}};var CITY={lamp:{on:"curb",every:[25,25],off:.75,trim:7,face:"road",girth:.2},hydrant:{on:"curb",every:[70,110],off:.7,trim:14,clear:{lamp:2},within:260,girth:.3,face:"road"},tree:{on:"curb",every:[7.5,12],off:1.5,trim:9,chance:.8,clump:.55,clear:{lamp:3,hydrant:2,tree:6},girth:.3,crowns:{round:5,wide:3,oval:4,slim:1},size:[.72,1.22]},parked:{on:"curb",every:[6.1,7],off:-1.15,trim:11,chance:.68,clear:{hydrant:4.5},within:330,girth:.9,half:2.3,face:"along"},bench:{on:"curb",every:[30,60],off:1.1,trim:12,chance:.6,clear:{lamp:1.5,tree:1.6,hydrant:2},within:150,girth:.8,face:"away"},bin:{on:"curb",every:[38,70],off:.8,trim:5,clear:{lamp:.9,tree:1,hydrant:1,bench:1.6},within:170,girth:.3,face:"road"},walker:{on:"curb",every:[5,16],off:2.7,trim:8,chance:.6,clear:{walker:1.1},within:190,girth:.35,face:"along",isFree:!0},yardTree:{into:"yard",apart:7,chance:.42,within:420,clear:{tree:5,yardTree:6},girth:1.2,crowns:{round:4,wide:2,bloom:2,cone:1},size:[.55,1]},parkTree:{into:"green",apart:7.5,chance:.9,clump:.7,clear:{tree:5,lamp:3},girth:.5,crowns:{round:5,wide:4,oval:2,cone:2,bloom:1},size:[.8,1.5]},verge:{into:"verge",apart:6.5,chance:.9,clump:.5,clear:{lamp:3,tree:5},girth:.5,crowns:{round:4,oval:3,bloom:2},size:[.7,1.1]},bush:{into:"green",apart:3.4,chance:.45,clump:.9,clear:{parkTree:1.2,lamp:1.5},girth:.6,crowns:{bush:1},size:[.7,1.4]},lotCar:{into:"parking",stalls:!0,chance:.72,within:420,girth:.9,clear:{}},ownHedge:{on:"edge",isOwn:!0,every:[1.35,1.35],off:1.25,trim:1.4,chance:.97,girth:.3,face:"road",crowns:{bush:1},size:[.72,.95]},ownTree:{into:"own",isOwn:!0,apart:5,chance:.92,clump:.25,clear:{ownHedge:1.9},girth:2,spread:3,crowns:{round:5,oval:4,bloom:2,wide:1},size:[.62,1]}},TOWN={lamp:{...CITY.lamp,every:[44,44]},tree:{...CITY.tree,every:[10,17],chance:.75,crowns:{round:5,wide:5,oval:2,cone:1},size:[.9,1.6]},parked:{...CITY.parked,chance:.22},bench:CITY.bench,walker:{...CITY.walker,chance:.3},yardTree:{...CITY.yardTree,apart:8,chance:.75,within:700,crowns:{round:5,wide:4,cone:3,bloom:1},size:[.8,1.5]},parkTree:CITY.parkTree,verge:CITY.verge,bush:CITY.bush,lotCar:CITY.lotCar,ownTree:{...CITY.ownTree,apart:4.6,clump:0,girth:1.4,size:[.8,1.3]},wood:{into:"wood",apart:8.5,chance:.95,clump:.5,clear:{yardTree:6,tree:6},girth:.5,crowns:{round:5,wide:3,oval:2,cone:4},size:[1.1,2.1]}};var edgesOf=points=>points.map((a,i)=>[a,points[(i+1)%points.length]]);var SPAN=720,DOTS2=1024,KEY=[.42,.62,.66],FILL={sky:[.195,.222,.258],street:[.26,.185,.112],rise:40,near:.4},v3=a=>`vec3(${a.map(n=>n.toFixed(3)).join(", ")})`,NIGHT=`${GROUND}
const vec3 keyLight = vec3(${KEY.join(", ")});
uniform sampler2D lampMap;
uniform sampler2D noiseMap;
uniform vec3 parkAt;
uniform vec2 townWay;
uniform float townGlow;
uniform float time;
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// how far a way points toward the town, 0 to 1; rounding must not make it less than 0, for a power of that is black
float towardTown(vec2 way) { return max(0.0, dot(normalize(way + vec2(1e-4)), townWay) * 0.5 + 0.5); }
// the sky without clouds and stars: deep over one's head, pale and a little warm where the town lies
vec3 skyAt(vec3 d) {
	float up = clamp(d.y, 0.0, 1.0);
	vec3 c = mix(vec3(0.105, 0.170, 0.230), vec3(0.075, 0.145, 0.215), smoothstep(0.0, 0.26, up));
	c = mix(c, vec3(0.026, 0.062, 0.120), smoothstep(0.16, 0.82, up));
	float toward = towardTown(d.xz);
	float near = pow(toward, 6.0);
	c += vec3(0.170, 0.100, 0.042) * exp(-up * 9.0) * (0.26 + 0.74 * near) * townGlow;
	c += vec3(0.050, 0.038, 0.030) * exp(-up * 3.2) * (0.12 + 0.88 * near) * townGlow;
	c += vec3(0.012, 0.024, 0.030) * exp(-up * 16.0);
	return c;
}
vec3 inHaze(vec3 c, vec3 at) {
	vec3 way = at - cameraPosition;
	float far = length(way), k = 1.0 - exp(-pow(far / 1080.0, 1.6));
	// the air near the ground is bluer than the glow behind the town
	return mix(c, mix(skyAt(vec3(way.x / far, 0.03, way.z / far)), vec3(0.060, 0.105, 0.150), 0.40), k);
}
// rgb: light of the street lamps and shop windows there; a: how open to the sky
vec4 lampsAt(vec2 xz) {
	vec2 uv = xz / ${(2*SPAN).toFixed(1)} + 0.5;
	vec4 c = texture2D(lampMap, uv);
	vec2 edge = 1.0 - smoothstep(vec2(0.47), vec2(0.5), abs(uv - 0.5));
	// where many lamps meet it grows no lighter than the eye can take
	c.rgb *= 1.5;
	c.rgb /= 1.0 + 0.62 * max(c.r, max(c.g, c.b));
	return mix(vec4(0.10, 0.075, 0.045, 1.0), c, edge.x * edge.y);
}
// the light of the night on a face that looks along n: sky, the streets' glow, the park's lamps on what stands near and looks at them. glow: how much of the streets' glow
vec3 nightFill(vec3 n, vec3 at, float glow) {
	vec3 light = ${v3(FILL.sky)} * (0.80 + 0.35 * n.y);
	light += ${v3(FILL.street)} * glow * exp(-max(at.y, 0.0) / ${FILL.rise.toFixed(1)});
	vec3 to = parkAt - at;
	return light + vec3(0.62, 0.68, 0.66) * max(0.0, dot(n, normalize(to))) / (1.0 + pow(length(to.xz) / 150.0, 3.0));
}
// the same with the lamps of the streets round it. foot: how much of their light reaches it
vec3 lightOn(vec3 n, vec3 at, vec3 lamps, float foot) {
	vec3 light = nightFill(n, at, ${FILL.near.toFixed(1)});
	return light + lamps * foot;
}
`;function nightUniforms(quiet,noise=grain().noise){return{quiet,gone:{value:0},noiseMap:{value:noise},lampMap:{value:null},parkAt:{value:new Vector32(0,34,-48)},townWay:{value:new Vector2(0,-1)},townGlow:{value:1},gridWay:{value:new Vector2(1,0)},time:{value:0}}}function lampTexture(data){let texture=new DataTexture4(data,DOTS2,DOTS2,RGBAFormat3);return Object.assign(texture,{magFilter:LinearFilter5,minFilter:LinearFilter5,needsUpdate:!0}),texture}import{AdditiveBlending as AdditiveBlending2,DynamicDrawUsage,InstancedBufferAttribute,InstancedBufferGeometry,Mesh as Mesh3,ShaderMaterial as ShaderMaterial5}from"three";var TRAIN={coaches:5,long:17.6,fast:15,rest:22,off:1.75};var DOORS={at:[-5.4,0,5.4],wide:1.2,low:.6,high:2.45,side:1.4,in:.06},OWN2=TRAIN.coaches*TRAIN.long,GET_OFF={along:Array.from({length:TRAIN.coaches},(_,i)=>(i-(TRAIN.coaches-1)/2)*TRAIN.long).flatMap(middle2=>DOORS.at.map(at2=>middle2+at2)),off:TRAIN.off};var PALE=tone("#7e8c8e"),IRON2=tone("#26343c"),STEEL=tone("#8fa0a2"),CREAM=tone("#e9dfc0"),AMBER=tone("#ffb03a"),ORANGE=tone("#e8762c"),RED=tone("#ff5a44"),WARM=tone("#ffd894"),PANE=tone("#ffdca2"),GLASS=tone("#1c333f"),DULL=tone("#5d7078"),RAILS2=tone("#33505a"),SOFFIT=tone("#685c47");function makeSolid(writer,more,place2=null){function face(points,color,how={}){place2&&(points=points.map(place2));let[a,b,c]=points,u=b.map((v2,i)=>v2-a[i]),v=c.map((w,i)=>w-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...n)||1,normal=n.map(one2=>one2/size*127);for(let i=2;i<points.length;i+=1)for(let k of[0,i-1,i])writer.add(points[k],normal,...more(color,how,k))}function wall2([a,b],low,high3,color,how){face([[a[0],low,a[1]],[a[0],high3,a[1]],[b[0],high3,b[1]],[b[0],low,b[1]]],color,how)}let flat3=(points,high3,color,how)=>face(points.toReversed().map(([x,z])=>[x,high3,z]),color,how),under=(points,high3,color,how)=>face(points.map(([x,z])=>[x,high3,z]),color,how);function block2(points,low,high3,color,{top:top4=color,isOpenBelow=!0,...how}={}){for(let edge2 of edgesOf(points))wall2(edge2,low,high3,color,how);flat3(points,high3,top4,how),isOpenBelow||under(points,low,dimmed(color,.6),how)}function box([x,z],to,wide2,deep,low,high3,color,how){let[tx,tz]=to,[w,d]=[wide2/2,deep/2],corner=(a,b)=>[x+tx*a-tz*b,z+tz*a+tx*b];block2([corner(-w,-d),corner(w,-d),corner(w,d),corner(-w,d)],low,high3,color,how)}return{writer,face,wall:wall2,flat:flat3,under,block:block2,box,placed:point=>makeSolid(writer,more,point)}}function cornersOf2(p,q,wide2){let l=Math.hypot(q[0]-p[0],q[2]-p[2])||1,side4=[-(q[2]-p[2])/l*(wide2/2),(q[0]-p[0])/l*(wide2/2)],ends=[[p,-1],[q,-1],[q,1],[p,1]];return(i,h)=>{let[[x,y,z],k]=ends[i];return[x+side4[0]*k,y+h,z+side4[1]*k]}}function strip3(s,p,q,wide2,off,color,{isUnder=!1,...how}={}){let at2=cornersOf2(p,q,wide2),turned=[0,1,2,3].map(i=>at2(i,off));s.face(isUnder?turned:turned.reverse(),color,how)}function bar2(s,p,q,wide2,[low,high3],color,{top:top4=color,under=dimmed(color,.6),lit=0,isOpen=!1,...how}={}){let at2=cornersOf2(p,q,wide2);for(let i=0;i<4;i+=isOpen?2:1){let j=(i+1)%4;s.face([at2(i,low),at2(i,high3),at2(j,high3),at2(j,low)],color,how)}strip3(s,p,q,wide2,high3,top4,how),strip3(s,p,q,wide2,low,under,{...lit?{glow:lit}:how,isUnder:!0})}function without([from,till],gaps){let left=[],t=from;for(let[low,up2]of[...gaps.toSorted((p,q)=>p[0]-q[0]),[till,till]])low>t+.05&&left.push([t,Math.min(low,till)]),t=Math.max(t,up2);return left}var RAIL_BEYOND={"ring left":-1,"ring right":1},LAYOUT={avenue:["outfield"],rail:["foul","none",...Object.keys(RAIL_BEYOND)]};var STRIP2={near:1,far:4};var CAR_DOORS={at:[-9.9,-3.3,3.3,9.9],wide:1.3,low:.36,high:2.45,side:1.225,in:.06};var LAYOUT2={position:{size:3,Kind:Float32Array},face:{size:3,Kind:Int8Array},paint:{size:4,Kind:Uint8Array}},AS_IS=0,OWN3=85,CLOTH=170,GLOWS=255,SLEEVE=100,FOREARM2=25,own={how:OWN3},cloth={how:CLOTH},glows={how:GLOWS},sleeve={how:SLEEVE},forearm={how:FOREARM2},start=(room=1024)=>makeSolid(makeWriter(LAYOUT2,room),(color,{how=AS_IS})=>[[...color,how]]),X=[1,0],Z=[0,1],square=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];function between3(s,low,a,high3,b,color,how){for(let i=0;i<4;i+=1){let j=(i+1)%4,up2=([x,z],y)=>[x,y,z];s.face([up2(a[i],low),up2(b[i],high3),up2(b[j],high3),up2(a[j],low)],Array.isArray(color[0])?color[i]:color,Array.isArray(how)?how[i]:how)}}var cutOf2=([,z0,z1,w])=>square(-w,w,z0,z1);function carBody(s,{body,cabin:[low,high3]},paint2,glass3){for(let i=1;i<body.length;i+=1)between3(s,body[i-1][0],cutOf2(body[i-1]),body[i][0],cutOf2(body[i]),paint2,own);s.flat(cutOf2(body.at(-1)),body.at(-1)[0],paint2,own),between3(s,low[0],cutOf2(low),high3[0],cutOf2(high3),glass3,{}),s.flat(cutOf2(high3),high3[0],paint2,own)}var CAR_LAMPS={front:tone("#e9f0e6"),back:tone("#a33a32")},LAMP={arm:1.5,high:7.3};function sheet(s,x,side4,[z0,z1],[low,high3],color,how){let points=[[x,low,z1],[x,low,z0],[x,high3,z0],[x,high3,z1]];s.face(side4>0?points:points.toReversed(),color,how)}function doorway(s,side4,{x,deep,at:[z0,z1],foot:foot3,low,high:high3,eaves},{wall:wall2,sill=wall2,light,floor:floor3}){let back2=side4*(x-deep),[x0,x1]=[Math.min(back2,side4*x),Math.max(back2,side4*x)],jamb=z=>[[x0,low,z],[x1,low,z],[x1,high3,z],[x0,high3,z]];low>foot3&&sheet(s,side4*x,side4,[z0,z1],[foot3,low],sill),sheet(s,side4*x,side4,[z0,z1],[high3,eaves],wall2),sheet(s,back2,side4,[z0,z1],[low,high3],light,glows),s.face(jamb(z0+.005),wall2),s.face(jamb(z1-.005).toReversed(),wall2),s.under(square(x0,x1,z0,z1),high3,wall2),s.flat(square(x0,x1,z0,z1),low,floor3)}var SEEN=[[[-.3,.06],[.3,.06],[.24,.28],[-.24,.28]],[[-.1,.32],[.1,.32],[.14,.46],[.09,.6],[-.09,.6],[-.14,.46]]];function riderAt(s,side4,[x,low,z],colors,size=1){SEEN.forEach((part3,i)=>s.face(part3.map(([a,y])=>[x+side4*.008,low+y*size,z-side4*a*size]),colors[i],glows))}var BRICK=tone("#9c3f31"),ROOF=tone("#c9c2ab"),GLASS2=tone("#1b2b33"),DARK=tone("#20282c"),FOLD=tone("#39424a"),RUBBER=tone("#141c21"),INSIDE={seat:tone("#7a4a34"),wall:tone("#d9a866"),lamp:tone("#fff0cc"),rail:tone("#8a5a2c")},COATS=["#3b4a55","#7a3a32","#59603f","#4a3b52","#8a6a3a","#2f5058"].map(color=>tone(color)),SKIN2=["#8a5f43","#5d3d2b","#a97a58"].map(color=>tone(color)),HAIR6=["#2a1c16","#4a2f1d","#15161a","#7d5a30"].map(color=>tone(color)),CAPS=["#a5332b","#24496b","#2f6146"].map(color=>tone(color)),HIGH={foot:.2,line:.94,low:1.05,high:2.34,eaves:2.76,roof:3.14},WIRE=5.7,HALF=CAR_DOORS.side,LONG={fold:[6.25,6.95],nose:10.62,front:12},ROOF_HALF=HALF*.66,NOSE=[[HIGH.foot,[HALF,11.28],[.72,11.88]],[HIGH.line,[HALF,11.32],[.8,12]],[HIGH.low,[HALF,11.32],[.8,11.98]],[HIGH.high,[HALF,11.25],[.78,11.66]],[HIGH.eaves,[1.2,11.2],[.75,11.5]],[HIGH.roof,[.76,10.8],[.52,11.05]]],BANDS=[BRICK,CREAM,GLASS2,CREAM,ROOF],LETTERS={B:[30,17,17,30,17,17,30],A:[14,17,17,31,17,17,17],L:[16,16,16,16,16,16,31],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],K:[17,18,20,24,20,18,17]},SAYS="BALLPARK",WIDE=SAYS.length*6-1;function panel(s,[a,b,c,d]){let minus=(p,q)=>p.map((v2,i)=>v2-q[i]),length=v2=>Math.hypot(...v2),mix2=(p,q,t)=>p.map((v2,i)=>v2+(q[i]-v2)*t),u=minus(b,a),v=minus(d,a),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=length(n),wide2=length(u),high3=length(minus(mix2(d,c,.5),mix2(a,b,.5))),at2=([x,y],off)=>{let t=y/high3,[left,right]=[mix2(a,d,t),mix2(b,c,t)],across2=length(minus(right,left));return mix2(left,right,.5+x/across2).map((w,i)=>w+n[i]/size*off)},face=(points,off,color,how=glows)=>s.face(points.map(p=>at2(p,off)),color,how);return{wide:wide2,high:high3,face,plate:([x0,x1],[y0,y1],off,color,how)=>face([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],off,color,how)}}function lampSign({plate:plate2},low,pitch3,off){let left=-WIDE*pitch3/2,edge2=pitch3*1.6;plate2([left-edge2,-left+edge2],[low-edge2,low+7*pitch3+edge2],off,DARK,{}),[...SAYS].forEach((letter2,k)=>LETTERS[letter2].forEach((bits,row3)=>{for(let i=0;i<5;i+=1){if(!(bits&16>>i))continue;let from=i;for(;i<4&&bits&16>>i+1;)i+=1;let x=left+(k*6+from)*pitch3,y=low+(6-row3)*pitch3;plate2([x,x+(i-from+.82)*pitch3],[y,y+pitch3*.82],off+.004,AMBER)}}))}var HEAD2=[[-.045,.085],[.045,.085],[.085,.15],[.09,.24],[.06,.31],[-.06,.31],[-.09,.24],[-.085,.15]],TIP=[[.08,.165],[.112,.175],[.086,.215]],CROWN=[[-.095,.245],[.095,.245],[.088,.29],[.052,.34],[-.052,.34],[-.088,.29]],NAPE=[[-.095,.28],[-.1,.13],[-.02,.15],[-.01,.25],[.075,.27],[.06,.33],[-.04,.345]],LOOSE=[[-.11,.05],[.11,.05],[.1,.29],[-.1,.29]],BRIM={ahead:[[-.1,.225],[.1,.225],[.09,.252],[-.09,.252]],aside:[[.05,.236],[.175,.222],[.175,.238],[.07,.264]]};function rider({face},[x,y],{turn,look:look2,coat=COATS[look2%COATS.length],arm:arm3=0}){let skin2=SKIN2[look2%SKIN2.length],hair=HAIR6[look2%HAIR6.length],cap=look2%3?null:CAPS[look2/3%CAPS.length],wide2=turn?.82:1,put=([first,...rest],up2,color)=>face((turn<0?[first,...rest.toReversed()].map(([a,b])=>[-a,b]):[first,...rest]).map(([a,b])=>[x+a,y+b]),.007+up2*.0015,color);look2%5>2&&!cap&&put(LOOSE,0,hair),put([[-.19,-y],[.19,-y],[.23,-.06],[.16,.015],[.06,.05],[-.06,.05],[-.16,.015],[-.23,-.06]].map(([a,b])=>[a*wide2,b]),1,coat),put([[-.045,.03],[.045,.03],[.042,.12],[-.042,.12]],2,dimmed(skin2,.75)),put(HEAD2,3,skin2),turn&&put(TIP,3,skin2),put(cap||!turn?CROWN:NAPE,4,cap??hair),cap&&put(turn?BRIM.aside:BRIM.ahead,5,dimmed(cap,.6)),arm3&&(put([[.12,-.06],[.19,-.08],[.24,arm3],[.185,arm3]],5,dimmed(coat,.85)),put([[.18,arm3],[.245,arm3],[.24,arm3+.07],[.185,arm3+.07]],5,skin2))}var CHILD={"-1":.42,1:-.62};function child(pane){rider(pane,[-.2,.3],{turn:0,look:6,coat:tone("#2f6a8a")}),pane.plate([.07,.09],[.12,.9],.02,INSIDE.rail),pane.face([[.09,.62],[.52,.76],[.09,.9]],.02,tone("#ff8a3c")),pane.face([[.13,.7],[.31,.74],[.31,.78],[.13,.82]],.021,INSIDE.lamp)}var sideOf=(s,k,[z0,z1],[low,high3])=>{let[l,r]=k>0?[z1,z0]:[z0,z1],x=k*HALF;return panel(s,[[x,low,l],[x,low,r],[x,high3,r],[x,high3,l]])};function wall(s,k,[z0,z1],luck){let{foot:foot3,line,low,high:high3,eaves}=HIGH,all=sideOf(s,k,[z0,z1],[foot3,eaves]),half5=all.wide/2;for(let[from,till,color]of[[foot3,line,BRICK],[line,low,CREAM],[low,high3,GLASS2],[high3,eaves,CREAM]])all.plate([-half5,half5],[from-foot3,till-foot3],0,color,{});all.plate([-half5,half5],[.5,.53],.004,CREAM,{});let count=Math.max(1,Math.round((z1-z0)/1.3)),step=(z1-z0)/count;for(let i=0;i<count;i+=1){let middle2=z0+step*(i+.5),pane=sideOf(s,k,[middle2-step/2+.07,middle2+step/2-.07],[low+.07,high3-.07]),w=pane.wide/2,h=pane.high,seed=luck+i*5;pane.plate([-w,w],[0,h],.004,INSIDE.wall),pane.plate([-w,w],[h-.16,h],.006,INSIDE.lamp),pane.plate([-.012,.012],[.2,h-.16],.006,INSIDE.rail);let has=seed%6,aside=Math.min(.29,w*.52);if(Math.abs(middle2-CHILD[k])<=step/2)child(pane);else if(has%3===0)for(let side4 of[-1,1])rider(pane,[side4*aside,.36+side4*.03],{turn:-side4,look:seed+side4+1});else has===2?rider(pane,[-aside*.6,.64],{turn:1,look:seed,arm:.26}):has!==5&&rider(pane,[(has===1?aside:-aside)*.8,.35],{turn:has===1?0:-k,look:seed+3});pane.plate([-w,w],[0,.2],.018,INSIDE.seat),pane.plate([-w,w],[h*.855,h*.87],.022,GLASS2,{})}}function nose(s,k){let rows=NOSE.map(([y,corner,edge3],i)=>{let[a,z]=[i===NOSE.length-1?ROOF_HALF:HALF,LONG.nose],half5=[[a,z],corner,edge3];return[...half5.map(([x,far])=>[k*x,y,k*far]),...half5.toReversed().map(([x,far])=>[-k*x,y,k*far])]}),panels=BANDS.map((color,band)=>Array.from({length:5},(_,i)=>{let[low,up2]=[rows[band],rows[band+1]],one2=panel(s,[low[i+1],low[i],up2[i],up2[i+1]]);return s.face([low[i+1],low[i],up2[i],up2[i+1]],color),one2}));s.flat(rows.at(-1).map(([x,,z])=>[x,z]),HIGH.roof,ROOF);let[brick2,,glass3,brow]=panels,front3=glass3[2],w=front3.wide/2;for(let[i,one2]of glass3.entries()){let half5=one2.wide/2-.05;one2.plate([-half5,half5],[.05,one2.high-.06],.004,i===2?tone("#6e5334"):tone("#8a673d")),one2.plate([-half5,half5],[one2.high-.16,one2.high-.06],.006,tone("#d8b071"))}front3.plate([-w+.05,w-.05],[.05,.2],.008,DARK,{}),k>0&&(front3.face([[-.3,.14],[.3,.14],[.25,.42],[.09,.52],[-.09,.52],[-.25,.42]],.01,tone("#23384a")),front3.face([[-.1,.5],[.1,.5],[.13,.64],[.1,.78],[-.1,.78],[-.13,.64]],.012,SKIN2[2]),front3.face([[-.15,.73],[.15,.73],[.11,.86],[-.11,.86]],.014,tone("#1c2c3a"))),front3.face([[-w+.12,.05],[-w+.16,.05],[-.08,.6],[-.11,.62]],.03,RUBBER,{}),lampSign(brow[2],.11,.0265,.02);let face=brick2[2],edge2=face.wide/2;for(let side4 of[-1,1])face.plate([side4*(edge2-.17)-.15,side4*(edge2-.17)+.15],[.36,.6],.012,DARK,{}),face.plate([side4*(edge2-.17)-.11,side4*(edge2-.17)+.11],[.4,.56],.02,k>0?tone("#fff6d8"):RED),brick2[2+side4].plate([-.1,.1],[.44,.52],.012,k>0?AMBER:RED),s.box([side4*1.24,k*11],X,.16,.08,2.42,2.5,DARK,{isOpenBelow:!1});face.plate([-.24,.24],[.08,.3],.012,dimmed(BRICK,.7),{}),s.box([0,k*11.84],X,1.3,.3,.24,.36,STEEL,{isOpenBelow:!1})}function top3(s){for(let[z,long]of[[-9,1.7],[-3.9,2.1],[4.1,1.7],[9,1.9]]){s.box([0,z],X,1.1,long,HIGH.roof,3.42,dimmed(ROOF,.85));for(let side4 of[-1,1])for(let i=0;i<4;i+=1)s.box([side4*.555,z-long/2+long*(i+.5)/4],Z,.26,.01,3.2,3.36,FOLD)}s.box([0,0],X,1,1.9,HIGH.roof,3.24,STEEL);for(let side4 of[-1,1])for(let z of[-.7,.7])s.box([side4*.36,z],X,.09,.09,3.24,3.38,tone("#8a4a34"));let[knee,head3]=[[0,4.5,-1.15],[0,WIRE-.09,.35]];bar2(s,[0,3.38,.7],knee,.1,[-.05,.05],FOLD);for(let side4 of[-1,1])bar2(s,[side4*.02,knee[1],knee[2]],[side4*.36,head3[1],head3[2]],.05,[-.025,.025],FOLD);for(let z of[.22,.48]){bar2(s,[-.62,head3[1]+.05,z],[.62,head3[1]+.05,z],.06,[-.03,.03],STEEL);for(let side4 of[-1,1])bar2(s,[side4*.62,head3[1]+.05,z],[side4*.86,head3[1]-.12,z],.05,[-.02,.03],STEEL)}}var STREETCAR_THINGS={streetcar(){let s=start(12288),{foot:foot3,eaves,roof:roof2}=HIGH,[f0,f1]=LONG.fold,gaps=CAR_DOORS.at.map(z=>[z-CAR_DOORS.wide/2,z+CAR_DOORS.wide/2]);[[-LONG.nose,-f1],[-f0,f0],[f1,LONG.nose]].forEach(([from,till],part3)=>{let own2=gaps.filter(([z0])=>z0>from&&z0<till),ends=[from,...own2.flat(),till],low=square(-HALF,HALF,from,till),up2=square(-ROOF_HALF,ROOF_HALF,from,till);s.under(low,foot3,dimmed(DARK,.6)),s.flat(up2,roof2,ROOF);for(let k of[-1,1]){let[l,r]=k>0?[till,from]:[from,till];s.face([[k*HALF,eaves,l],[k*HALF,eaves,r],[k*ROOF_HALF,roof2,r],[k*ROOF_HALF,roof2,l]],ROOF);for(let i=0;i<ends.length;i+=2)if(ends[i+1]-ends[i]>.3)wall(s,k,[ends[i],ends[i+1]],part3*3+i+(k>0?2:0));else for(let[low2,high3,color]of[[foot3,HIGH.line,BRICK],[HIGH.line,eaves,CREAM]])sheet(s,k*HALF,k,[ends[i],ends[i+1]],[low2,high3],color);for(let at2 of own2)doorway(s,k,{x:HALF,deep:.12,at:at2,foot:foot3,low:CAR_DOORS.low,high:CAR_DOORS.high,eaves},{wall:CREAM,sill:BRICK,light:WARM,floor:STEEL}),sideOf(s,k,at2,[CAR_DOORS.high,eaves]).plate([-.16,.16],[.1,.17],.01,INSIDE.lamp);lampSign(sideOf(s,k,[-1.6,1.6],[eaves-.4,eaves]),.08,.034,.02)}for(let[z,side4]of[[from,-1],[till,1]])if(Math.abs(z)!==LONG.nose){let points=[[-HALF,foot3,z],[HALF,foot3,z],[HALF,eaves,z],[ROOF_HALF,roof2,z],[-ROOF_HALF,roof2,z],[-HALF,eaves,z]];s.face(side4>0?points:points.toReversed(),DARK)}});for(let k of[-1,1])for(let i=0;i<7;i+=1){let deep=(f1-f0)/7,half5=HALF-(i%2?.16:.06);s.box([0,k*(f0+deep*(i+.5))],X,half5*2,deep,.32,eaves+(i%2?.02:.12),i%2?DARK:FOLD)}for(let z of[-8.2,-1.5,1.5,8.2])for(let side4 of[-1,1])s.box([side4*.95,z],Z,1.5,.2,.04,foot3+.02,RUBBER);for(let k of[-1,1])nose(s,k);return top3(s),s.writer.geometry()},"streetcar door"(){let s=start(256),wide2=CAR_DOORS.wide/2,high3=CAR_DOORS.high-CAR_DOORS.low;s.box([0,0],X,wide2,.05,0,high3,BRICK,{isOpenBelow:!1}),s.box([0,.025],X,wide2-.1,.01,.16,high3-.1,GLASS2),s.box([0,.031],X,wide2-.16,.008,.2,high3-.14,INSIDE.wall,glows),s.box([0,.036],X,wide2-.16,.008,high3-.3,high3-.14,INSIDE.lamp,glows);for(let k of[-1,1])s.box([k*(wide2/2-.012),.025],X,.024,.012,0,high3,RUBBER);return s.box([0,.045],X,wide2-.16,.02,.98,1.02,STEEL),s.writer.geometry()}};var LEAF=tone("#8b9c9e"),SEAL=tone("#1d282d"),WHITE2=tone("#ffffff"),STEEL2=tone("#7d8c90"),WOOD=tone("#8a6a48"),RUBBER2=tone("#141c21"),BULB=tone("#ffd27a"),TOP=tone("#c9a06a"),TEAL=tone("#2f8a7e"),SCHOOL=tone("#e3a21f"),LIT3=tone("#c79c62"),LIT_OWN=tone("#8f6238"),STALLS={stall:{counter:{high:.92,wide:2.5,z:[.2,1]},board:{low:2.3,z:1.16,wide:1.9},bulb:{high:2.12,z:.35}},cart:{counter:{high:1,wide:1.8,z:[-.36,.44]},board:{low:2.24,z:.98,wide:1.7},bulb:{high:2.08,z:.1}}},BUS={half:1.275,end:6,number:{wide:.5,high:2.255,side:3},lamps:{x:.92,y:.78}},faceBoth=(s,points,color,how)=>{s.face(points,color,how),s.face(points.toReversed(),color,how)},lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);function disc(s,[x,y,z],r,n,side4,color,how){let rim2=Array.from({length:n},(_,i)=>{let a=i*2*Math.PI/n;return[x,y+Math.cos(a)*r,z+Math.sin(a)*r]});s.face(side4>0?rim2:rim2.toReversed(),color,how)}function arch(s,x,z,foot3,side4){let over=Array.from({length:9},(_,i)=>{let a=Math.PI*(i/8);return[x,Math.max(foot3,.42+Math.sin(a)*.6),z+Math.cos(a)*.62]});s.face(side4>0?over.toReversed():over,SEAL)}var DRIVER={shirt:tone("#4f7488"),skin:tone("#b07c56"),cap:tone("#22303a")};function driver(s,x,low,z){let part3=(k,points,color)=>s.face(points.map(([a,y])=>[x+a,low+y,z+k*.004]),color,glows),rim2=(i,r)=>{let a=i*2*Math.PI/12;return[Math.sin(a)*r,.13-Math.cos(a)*r*.42]};part3(1,[[-.31,0],[.31,0],[.27,.26],[.13,.36],[-.13,.36],[-.27,.26]],DRIVER.shirt),part3(2,[[-.06,.32],[.06,.32],[.115,.42],[.11,.6],[-.11,.6],[-.115,.42]],DRIVER.skin),part3(3,[[-.145,.555],[.145,.555],[.125,.67],[.07,.71],[-.07,.71],[-.125,.67]],DRIVER.cap);for(let i=0;i<12;i+=1)part3(4,[rim2(i,.265),rim2(i+1,.265),rim2(i+1,.225),rim2(i,.225)],SEAL);for(let k of[-1,1])part3(5,[[k*.235-.04,.12],[k*.235+.04,.12],[k*.235+.04,.2],[k*.235-.04,.2]],DRIVER.skin)}var CITY_BUS={body:TEAL,over:CREAM,roof:CREAM,boxes:[[-3.6,1.7],[1.4,1.7]],doors:[[3.75,5.05],[-1.5,-.1]],hasRiders:!0,more(){}},SCHOOL_BUS={body:SCHOOL,over:SCHOOL,roof:CREAM,boxes:[[-3.2,.6],[2,.6]],doors:[[3.75,5.05]],hasRiders:!1,more(s){let{half:w,end}=BUS,arches=[[-4.2,-2.9],[2.4,3.7]];for(let side4 of[-1,1]){let till=side4<0?3.66:5.6;for(let y of[.6,.88,1.15])for(let reach2 of without([-5.6,till],y>1.1?[]:arches))sheet(s,side4*(w+.012),side4,reach2,[y,y+.05],SEAL);sheet(s,side4*(w+.022),side4,[-5.5,side4<0?3.62:5.12],[1.76,1.8],SEAL);for(let z of[-end,end])for(let[x,color]of[[.94,"#8a2a20"],[.8,"#a8701c"]])s.box([side4*x,z],X,.12,.08,2.4,2.54,tone(color),{isOpenBelow:!1})}disc(s,[w+.03,.95,4.5],.25,8,1,WHITE2),disc(s,[w+.036,.95,4.5],.225,8,1,tone("#b5322a")),sheet(s,w+.042,1,[4.36,4.64],[.92,.98],WHITE2)}};function cloth2(s,[a,b],[c,d],count,drop,isLined=!0){for(let i=0;i<count;i+=1){let is=i%2===0,[l,r,u,v]=[lerp(a,b,i/count),lerp(a,b,(i+1)/count),lerp(c,d,i/count),lerp(c,d,(i+1)/count)],m=lerp(l,r,.5),down=(p,by)=>[p[0],p[1]-by,p[2]],top4=[l,r,v,u].filter((p,k,list)=>k===0||p.some((w,j)=>Math.abs(w-list[k-1][j])>1e-6));s.face(top4,is?WHITE2:CREAM,is?own:{}),isLined&&s.face(top4.map(p=>down(p,.02)).toReversed(),is?LIT_OWN:LIT3,glows),s.face([l,down(m,drop),r],is?WHITE2:dimmed(CREAM,.92),is?own:{})}}function lampUnder(s,{high:high3,z},top4){s.box([0,z],X,.02,.02,high3,top4,IRON2),s.box([0,z],X,.13,.13,high3-.14,high3,BULB,{...glows,isOpenBelow:!1})}var ARRIVAL_THINGS={...STREETCAR_THINGS,door(){let s=start(256),wide2=DOORS.wide/2,high3=DOORS.high-DOORS.low;s.box([0,0],X,wide2,.05,0,high3,LEAF,{isOpenBelow:!1});for(let k of[-1,1])s.box([k*(wide2/2-.015),.025],X,.03,.01,0,high3,SEAL);return s.box([0,.025],X,wide2-.2,.01,high3*.52,high3*.9,PANE,glows),s.writer.geometry()},stall(){let s=start(1024),{counter:{high:high3,wide:wide2,z:[z0,z1]},bulb}=STALLS.stall,w=1.48,d=1.14,eaves=2.22,ridge=2.8;for(let x of[-1.4,1.4])for(let z of[-1.06,1.06])s.box([x,z],X,.055,.055,0,eaves-.02,STEEL2);cloth2(s,[[-w,eaves,d],[w,eaves,d]],[[-w,ridge,0],[w,ridge,0]],7,.24),cloth2(s,[[w,eaves,-d],[-w,eaves,-d]],[[w,ridge,0],[-w,ridge,0]],7,.24);for(let k of[-1,1]){let x=k*w,foot3=[[x,eaves,d*k],[x,eaves,-d*k]];faceBoth(s,[...foot3,[x,ridge,0]],WHITE2,own);for(let i=0;i<4;i+=1){let[a,b]=[i/4,(i+1)/4].map(t=>lerp(...foot3,t)),m=lerp(a,b,.5);faceBoth(s,[[m[0],m[1]-.22,m[2]],b,a],CREAM,{})}}return s.box([0,(z0+z1)/2],X,wide2,z1-z0,.05,high3-.05,WHITE2,own),s.box([0,z1+.006],X,wide2,.012,high3-.22,high3-.12,CREAM),s.box([0,(z0+z1)/2],X,wide2+.12,z1-z0+.12,high3-.05,high3,WOOD,{top:TOP}),lampUnder(s,bulb,ridge-.12),s.writer.geometry()},cart(){let s=start(1024),{counter:{high:high3,wide:wide2,z:[z0,z1]},bulb}=STALLS.cart,mid=(z0+z1)/2,w=1.22,d=.92,eaves=2.16,peak=[0,2.86,.04],front3=d+.04,back2=.04-d;s.box([0,mid],X,wide2,z1-z0,.46,high3-.05,WHITE2,{...own,isOpenBelow:!1}),s.box([0,z1+.008],X,wide2-.2,.016,.56,.82,CREAM),s.box([0,mid],X,wide2+.1,z1-z0+.1,high3-.05,high3,WOOD,{top:TOP});for(let k of[-1,1]){let z=mid+k*((z1-z0)/2+.06),n=9,r=.42,rim2=(by,off)=>Array.from({length:n},(_,i)=>{let a=i*2*Math.PI/n;return[.35+Math.sin(a)*by,r+Math.cos(a)*by,z+off*k]});faceBoth(s,rim2(r,0),RUBBER2,{});let hub=rim2(r*.78,.012);s.face(k>0?hub.toReversed():hub,tone("#b98a3c"));for(let[a,b]of[[r*.75,.025],[.025,r*.75]]){let spoke=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,y])=>[.35+x,r+y,z+.02*k]);s.face(k>0?spoke:spoke.toReversed(),IRON2)}s.box([-.72,mid+k*.28],X,.06,.06,0,.46,IRON2),s.box([-1.16,mid+k*.28],X,.55,.04,.84,.88,WOOD),s.box([k*.84,mid],X,.05,.05,high3,eaves+.16,STEEL2)}let corners2=[[-w,eaves,front3],[w,eaves,front3],[w,eaves,back2],[-w,eaves,back2]];return corners2.forEach((a,i)=>cloth2(s,[a,corners2[(i+1)%4]],[peak,peak],i%2?3:5,.2,!1)),corners2.forEach((a,i)=>s.face([a,corners2[(i+1)%4],peak].map(([x,y,z])=>[x,y-.02,z]).toReversed(),LIT3,glows)),lampUnder(s,bulb,2.6),s.writer.geometry()},barrier(){let s=start(512),half5=1.05,count=6;for(let k of[-1,1])s.box([k*.86,0],Z,.5,.07,0,.07,IRON2),s.box([k*.86,0],X,.07,.05,.07,1.12,STEEL2);s.box([.86,0],X,.17,.1,1.12,1.32,AMBER,{...glows,isOpenBelow:!1});for(let[low,high3]of[[.38,.62],[.78,1.04]]){for(let k of[-1,1])for(let i=0;i<count;i+=1){let at2=(j,up2)=>[k*Math.max(-half5,Math.min(half5,-half5+2*half5*j/count+(j>0&&j<count?up2?.09:-.09:0))),up2?high3:low,k*.045];s.face([at2(i,0),at2(i+1,0),at2(i+1,1),at2(i,1)],i%2?tone("#f1ece0"):ORANGE)}s.flat([[-half5,-.045],[half5,-.045],[half5,.045],[-half5,.045]],high3,ORANGE)}return s.writer.geometry()},flag(){let s=start(64),tip=[0,.5,.52],low=[0,.2,.21],staff=.014;for(let[a,b]of[[staff,0],[0,staff]]){let points=[[-a,-b,0],[a,b,0],[tip[0]+a,tip[1]+b,tip[2]],[tip[0]-a,tip[1]-b,tip[2]]];s.face(points,CREAM),s.face(points.toReversed(),CREAM)}let sheet2=[low,tip,[.05,.12,.86],[-.05,-.16,.56]];for(let points of[[sheet2[0],sheet2[1],sheet2[2]],[sheet2[0],sheet2[2],sheet2[3]]])s.face(points,ORANGE),s.face(points.toReversed(),ORANGE);return s.writer.geometry()},drumstick(){let s=start(64),r=.011;for(let[a,b]of[[r,0],[0,r]]){let points=[[-a,-b,0],[a,b,0],[a,-.09+b,.34],[-a,-.09-b,.34]];s.face(points,WHITE2,own),s.face(points.toReversed(),WHITE2,own)}return s.writer.geometry()},bulb(){let s=start(64),r=.065,at2=(i,y,by)=>[Math.sin(i*Math.PI/1.5)*by,y,Math.cos(i*Math.PI/1.5)*by];for(let i=0;i<3;i+=1)s.face([at2(i,-.06,.028),at2(i+1,-.06,.028),[0,.02,0]],IRON2),s.face([at2(i,-.12,r),at2(i+1,-.12,r),at2(i+1,-.05,.02),at2(i,-.05,.02)],BULB,glows),s.face([[0,-.19,0],at2(i+1,-.12,r),at2(i,-.12,r)],BULB,glows);return s.writer.geometry()},bus({body,over,roof:roof2,boxes,doors,hasRiders,more}=CITY_BUS){let s=start(4096),{half:w,end,lamps}=BUS,cut2=.24,[foot3,belt,low,high3,eaves]=[.34,1.12,1.24,2.22,2.72],GLASS3=tone("#24404a"),DARK2=tone("#5a4630"),ring=by=>[[-w+cut2+by,-end+by],[w-cut2-by,-end+by],[w-by,-end+cut2+by],[w-by,end-cut2-by],[w-cut2-by,end-by],[-w+cut2+by,end-by],[-w+by,end-cut2-by],[-w+by,-end+cut2+by]],hull=ring(0),top4=ring(.2),band=(y0,a,y1,b,color)=>a.forEach((p,i)=>{let j=(i+1)%a.length;s.face([[p[0],y0,p[1]],[b[i][0],y1,b[i][1]],[b[j][0],y1,b[j][1]],[a[j][0],y0,a[j][1]]],color)});band(foot3,hull,belt,hull,body),band(belt,hull,low,hull,over),band(low,ring(.04),high3,ring(.04),GLASS3),s.flat(hull,low,over),s.under(hull,high3,over),band(high3,hull,eaves,hull,over),band(eaves,hull,2.95,top4,dimmed(over,.9)),s.flat(top4,2.95,dimmed(roof2,.8)),s.under(hull,foot3,RUBBER2);for(let[z,long]of boxes)s.box([0,z],X,1.3,long,2.9,3,dimmed(roof2,.7));for(let side4 of[-1,1]){let x=side4*(w+.012),openings=side4<0?doors:[];for(let z=-5.5,i=0;z<5.2;z+=1.34,i+=1){let[z0,z1]=[z,Math.min(z+1.24,end-cut2-.08)];openings.some(([a,b])=>z1>a-.05&&z0<b+.05)||(sheet(s,x,side4,[z0,z1],[low+.06,high3-.06],PANE,glows),sheet(s,x+side4*.004,side4,[z0,z1],[low+.06,low+.3],tone("#a8763f"),glows),hasRiders&&i%3!==1&&riderAt(s,side4,[x,low,z0+.45],[DARK2,DARK2]))}for(let[z0,z1]of openings){sheet(s,x,side4,[z0,z1],[foot3+.02,high3+.06],SEAL);let m=(z0+z1)/2;for(let[a,b]of[[z0+.06,m-.03],[m+.03,z1-.06]])sheet(s,x+side4*.006,side4,[a,b],[foot3+.12,high3-.02],PANE,glows),sheet(s,x+side4*.01,side4,[a,b],[foot3+.12,foot3+.34],tone("#7c5a36"),glows),s.box([x+side4*.02,(a+b)/2],Z,.03,.03,.95,1.75,tone("#d8a13c"))}for(let z of[-3.55,3.05])arch(s,side4*(w+.008),z,foot3,side4),disc(s,[side4*(w+.02),.46,z],.46,14,side4,RUBBER2),disc(s,[side4*(w+.03),.46,z],.25,10,side4,STEEL2);s.box([side4*lamps.x,end],X,.3,.05,lamps.y-.12,lamps.y+.12,tone("#fff6d8"),glows),s.box([side4*.9,-end],X,.24,.05,.8,1.06,RED,glows),s.box([side4*(w-.05),end+.1],X,.18,.1,1.62,2.02,SEAL,{isOpenBelow:!1})}let pane=(z,[x0,x1],[y0,y1],color,how)=>{let k=Math.sign(z),points=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];s.face(k>0?points:points.toReversed(),color,how)};return pane(end+.01,[-.98,.98],[low,high3-.04],tone("#c3965a"),glows),driver(s,.52,low,end+.012),pane(end+.02,[-.025,.025],[low,high3-.04],SEAL),pane(end+.012,[-.95,.95],[high3+.04,eaves-.04],SEAL),pane(-end-.01,[-.8,.8],[1.35,2.1],tone("#a87f4c"),glows),s.box([0,end+.04],X,2,.1,.36,.52,STEEL2,{isOpenBelow:!1}),s.box([0,-end-.04],X,2,.1,.36,.52,STEEL2,{isOpenBelow:!1}),more(s),s.writer.geometry()},"school bus":()=>ARRIVAL_THINGS.bus(SCHOOL_BUS)};var WHITE3=tone("#ffffff"),LEATHER=tone("#8a5a38"),SKIN3=["#c99877","#8a5d45","#e0b394","#6b4636"].map(tone),HAIR7=["#2b221f","#1d1a1a","#7a5636","#33261f"].map(tone),CAP2=[null,tone("#1d4a44"),null,tone("#8d3f38")],TROUSERS2=["#46566a","#7d7763","#39434d","#5b6470"].map(tone);function rings(s,list,n,color,how,isOpenAbove=!1){let at2=([h,w,d,x=0,z=0])=>Array.from({length:n},(_,i)=>{let a=(i+.5)*2*Math.PI/n;return[x+Math.sin(a)*w,h,z+Math.cos(a)*d]});for(let k=1;k<list.length;k+=1){let[a,b]=[at2(list[k-1]),at2(list[k])];for(let i=0;i<n;i+=1){let j=(i+1)%n;s.face([a[i],a[j],b[j],b[i]],color,how)}}s.face(isOpenAbove?at2(list[0]).toReversed():at2(list.at(-1)),color,how)}var HEM={wide:.18,deep:.148},HIP={wide:.078,deep:.088,off:.085},FAR={trunk:5,leg:4,arm:3,wider:1.12},SHOULDER=[.196,1.4,0],ELBOW=[.236,1.05,0],WRIST=[.254,.8,.03],HAND={aside:WRIST[0],high:WRIST[1]};function arm2(make2,s,k,number3,n){let at2=([x,h,z],w,d,more=0)=>[h+more,w,d,k*x,z];make2(s,[at2(WRIST,.036,.042),at2(ELBOW,.04,.046,.01)],n,SKIN3[number3],forearm,!0),make2(s,[at2(ELBOW,.054,.062,-.02),at2(SHOULDER,.06,.072)],n,WHITE3,sleeve)}var SAT={sleeve:[[.62,.052,.062,.222,.075],[1.04,.06,.072,.196,0]],arm:{x:.2,z:.215,long:.35}},plain2=(s,list,n,color,how,isOpenAbove)=>rings(s,list.map(([h,w,d,...at2])=>[h,w*FAR.wider,d*FAR.wider,...at2]),n,color,how,isOpenAbove);function farBust(s,number3,up2){let isLong=number3===2,held=list=>list.map(([h,...rest])=>[h+up2,...rest]);plain2(s,held([[.8,HEM.wide,HEM.deep],[1.33,.19,.125],[1.47,.08,.06]]),FAR.trunk,WHITE3,own),plain2(s,held([[1.44,.05,.052],[1.6,.084,.095,0,.012],[1.7,.086,.1]]),FAR.trunk,SKIN3[number3],{}),plain2(s,held(isLong?[[1.4,.06,.03,0,-.085],[1.68,.096,.1,0,-.02],[1.78,.04,.045,0,-.01]]:[[1.6,.084,.055,0,-.056],[1.69,.094,.107,0,-.006],[1.77,.05,.055,0,-.006]]),FAR.trunk,CAP2[number3]??HAIR7[number3],{})}function farWalker(number3){let s=start(1024);for(let k of[-1,1])plain2(s,[[.07,.066,.075,k*.095],[.86,HIP.wide,HIP.deep,k*HIP.off]],FAR.leg,TROUSERS2[number3],cloth),s.box([k*.095,.045],Z,.27,.1,0,.085,tone("#d5d8d0"),{}),arm2(plain2,s,k,number3,FAR.arm);return farBust(s,number3,0),s.writer.geometry()}function farSitter(number3){let s=start(1024),legs=TROUSERS2[number3],low=-.36;for(let k of[-1,1])s.box([k*.1,.2],Z,.5,.16,.42,.57,legs,{...cloth,isOpenBelow:!1}),plain2(s,[[0,.06,.07,k*.11,.42],[.55,.068,.075,k*.1,.42]],FAR.leg,legs,cloth),plain2(s,SAT.sleeve.map(([h,w,d,x,z])=>[h,w,d,k*x,z]),FAR.arm,WHITE3,own),s.box([k*SAT.arm.x,SAT.arm.z],Z,SAT.arm.long,.075,.6,.67,SKIN3[number3],{});return farBust(s,number3,low),s.writer.geometry()}function bust(s,number3,up2){let skin2=SKIN3[number3],hair=HAIR7[number3],cap=CAP2[number3],isLong=number3===2,held=list=>list.map(([h,...rest])=>[h+up2,...rest]);rings(s,held([[.8,HEM.wide,HEM.deep],[1.06,.168,.113],[1.32,.196,.125],[1.44,.15,.095],[1.47,.07,.06]]),8,WHITE3,own),rings(s,held([[1.44,.05,.052],[1.53,.05,.055,0,.005],[1.58,.078,.088,0,.012],[1.66,.088,.102,0,.006],[1.7,.086,.1]]),8,skin2,{}),rings(s,held(isLong?[[1.4,.05,.026,0,-.085],[1.48,.082,.05,0,-.072],[1.6,.096,.07,0,-.052],[1.7,.094,.108,0,-.006],[1.76,.066,.074,0,-.01],[1.785,.03,.034,0,-.01]]:[[1.6,.084,.055,0,-.056],[1.68,.094,.107,0,-.006],[1.745,.082,.09,0,-.006],[1.775,.04,.045,0,-.006]]),8,cap??hair,{}),cap&&s.box([0,.14],X,.15,.12,1.685+up2,1.702+up2,cap,{isOpenBelow:!1})}function walker(number3,hasGlove){let s=start(2048);for(let k of[-1,1])rings(s,[[.07,.062,.07,k*.095],[.46,.066,.075,k*.095],[.86,HIP.wide,HIP.deep,k*HIP.off]],6,TROUSERS2[number3],cloth),s.box([k*.095,.045],Z,.27,.1,0,.085,tone("#d5d8d0"),{}),arm2(rings,s,k,number3,5);return bust(s,number3,0),hasGlove&&rings(s,[[.7,.07,.05,HAND.aside+.02,.05],[.8,.11,.07,HAND.aside+.02,.05],[.92,.08,.05,HAND.aside+.015,.05]],6,LEATHER,forearm),s.writer.geometry()}function sitter(number3){let s=start(2048),skin2=SKIN3[number3],legs=TROUSERS2[number3],low=-.36;for(let k of[-1,1])s.box([k*.1,.2],Z,.5,.16,.42,.57,legs,{...cloth,isOpenBelow:!1}),rings(s,[[.07,.06,.07,k*.11,.42],[.55,.068,.075,k*.1,.42]],6,legs,cloth),s.box([k*.11,.48],Z,.27,.1,0,.085,tone("#d5d8d0"),{}),rings(s,SAT.sleeve.map(([h,w,d,x,z])=>[h,w,d,k*x,z]),5,WHITE3,own),s.box([k*SAT.arm.x,SAT.arm.z],Z,SAT.arm.long,.075,.6,.67,skin2,{isOpenBelow:!1});return bust(s,number3,low),s.writer.geometry()}var PEOPLE2=4,PEOPLE_THINGS={...Object.fromEntries(Array.from({length:PEOPLE2},(_,k)=>[[`person ${k}`,()=>walker(k,!1)],[`person ${k} far`,()=>farWalker(k)],[`seated ${k}`,()=>sitter(k)],[`seated ${k} far`,()=>farSitter(k)]]).flat()),child:()=>walker(1,!0)};var vec=v=>`vec3(${v.map(one2=>one2.toFixed(4)).join(", ")})`,toward=(a,b)=>{let d=b.map((v,i)=>v-a[i]),size=Math.hypot(...d);return d.map(v=>v/size)},EASE=`
const vec3 SHOULDER = ${vec(SHOULDER)}, ELBOW = ${vec(ELBOW)}, UPPER = ${vec(toward(SHOULDER,ELBOW))}, LOWER = ${vec(toward(ELBOW,WRIST))};
// v turned as a turns to b
vec3 turnedOver(vec3 v, vec3 a, vec3 b) { vec3 k = cross(a, b); float c = dot(a, b); return v * c + cross(k, v) + k * dot(k, v) / (1.0 + c); }
void atEase(inout vec3 p, inout vec3 n, float much, bool holds, float part, float luck, float time) {
	float side = p.x < 0.0 ? -1.0 : 1.0, own = fract(luck * 131.7), clock = time * (0.5 + 0.25 * fract(luck * 57.3)) + luck * 90.0;
	float sway = holds ? 0.0 : clamp(3.0 * sin(clock * 0.62), -1.0, 1.0) * much, high = part > 0.0 ? SHOULDER.y : p.y;
	if (part > 0.0 && !holds) {
		bool leads = side * (fract(luck * 23.9) - 0.5) > 0.0;
		// 0 hangs, 1 on the hip, 2 talks, 3 folded
		float does = own < 0.28 ? 0.0 : own < 0.52 ? (leads ? 1.0 : 0.0) : own < 0.76 ? (leads ? 2.0 : 0.0) : own < 0.88 ? 3.0 : leads ? 2.0 : 1.0;
		float says = sin(time * 2.3 + luck * 70.0) * smoothstep(0.1, 0.6, sin(clock * 0.9));
		vec3 upper = does < 0.5 ? vec3(0.10, -0.99, 0.05) : does < 1.5 ? vec3(0.60, -0.78, -0.18) : does < 2.5 ? vec3(0.17, -0.96, 0.20 + 0.05 * says) : vec3(0.10, -0.96, 0.26);
		vec3 lower = does < 0.5 ? vec3(-0.04, -0.96, 0.24) : does < 1.5 ? vec3(-0.73, -0.55, 0.40) : does < 2.5 ? vec3(-0.30 + 0.12 * says, 0.22 + 0.25 * says, 0.90) : vec3(-0.95, 0.05 + 0.13 * side, 0.27);
		upper = normalize(mix(UPPER, upper, much));
		lower = normalize(mix(LOWER, lower, much));
		vec3 q = vec3(p.x * side, p.yz), m = vec3(n.x * side, n.yz);
		if (part < 1.5) { q = SHOULDER + turnedOver(q - SHOULDER, UPPER, upper); m = turnedOver(m, UPPER, upper); }
		else { q = SHOULDER + turnedOver(ELBOW - SHOULDER, UPPER, upper) + turnedOver(q - ELBOW, LOWER, lower); m = turnedOver(m, LOWER, lower); }
		p = vec3(q.x * side, q.yz);
		n = vec3(m.x * side, m.yz);
	}
	if (part < 0.5) {
		// the leg without weight
		float loose = max(0.0, -side * sway), down = max(0.0, 1.0 - p.y / 0.8);
		p.z += loose * (0.075 * max(0.0, 1.0 - abs(p.y - 0.46) / 0.34) + 0.05 * down);
		p.x += side * loose * 0.035 * down;
		float look = clamp(2.5 * sin(clock * 1.1 + luck * 40.0), -1.0, 1.0) * (0.25 + 0.4 * fract(luck * 311.0)) * much * smoothstep(1.45, 1.57, p.y), c = cos(look), s = sin(look);
		p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
		n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
	}
	p.x += sway * (0.042 * smoothstep(0.0, 0.85, high) - 0.030 * smoothstep(0.95, 1.4, high));
}`;var CAR={body:[[.26,-2.3,2.3,.88],[.98,-2.34,2.26,.9]],cabin:[[.98,-1.75,1.08,.83],[1.55,-1.3,.35,.68]]},PLAIN_THINGS={"plain car"(){let s=start(64);carBody(s,CAR,tone("#ffffff"),GLASS);let[,back2,front3,w]=CAR.body[1],x=w-.23;for(let at2 of[-x,x])s.face([[at2-.18,.58,front3+.1],[at2+.18,.58,front3+.1],[at2+.18,.75,front3+.04],[at2-.18,.75,front3+.04]],CAR_LAMPS.front),s.face([[at2+.27,.6,back2-.1],[at2-.27,.6,back2-.1],[at2,.84,back2-.03]],CAR_LAMPS.back);return s.writer.geometry()},"plain lamp"(){let s=start(48),{arm:arm3,high:high3}=LAMP,post=[[-.1,-.06],[.1,-.06],[0,.11]],far=2.6;for(let i=0;i<3;i+=1){let[a,b]=[post[i],post[(i+1)%3]];s.wall([a,b],0,high3,IRON2),s.face([[a[0]*far,0,a[1]*far],[0,1.15,0],[b[0]*far,0,b[1]*far]],IRON2)}return s.flat([[-.07,0],[.07,0],[0,arm3]],high3-.01,IRON2),s.flat(square(-.17,.17,arm3-.47,arm3+.47),high3,DULL),s.under(square(-.14,.14,arm3-.4,arm3+.4),high3-.15,PANE,glows),s.writer.geometry()}};var PALE2=tone("#9aa7a6"),RUBBER3=tone("#141c21"),WOOD2=tone("#7b6145"),WHITE4=tone("#ffffff"),lid=(s,points,high3,color,how)=>s.flat(points,high3,color,how);function car({body,cabin,bed=null,long},isFine){let s=start(),[low,high3]=cabin;carBody(s,{body,cabin},WHITE4,GLASS),bed&&lid(s,square(-bed[2],bed[2],bed[0],bed[1]),body.at(-1)[0]+.01,RUBBER3,{});let[,back2,front3,w]=body[1],y=.66;for(let side4 of[-1,1])s.box([side4*(w-.24),front3-.02],X,.36,.1,y-.09,y+.09,CAR_LAMPS.front,{}),s.box([side4*(w-.2),back2+.02],X,.32,.1,y-.08,y+.1,CAR_LAMPS.back,{});if(!isFine)return s.writer.geometry();for(let side4 of[-1,1])for(let z of[-long*.3,long*.31]){let x=side4*(w+.02),rim2=Array.from({length:10},(_,i)=>{let a=i*2*Math.PI/10;return[x,.33+Math.cos(a)*.33,z+Math.sin(a)*.33]});s.face(side4>0?rim2:rim2.toReversed(),RUBBER3);let hub=rim2.map(([hx,hy,hz])=>[hx+side4*.01,.33+(hy-.33)*.55,z+(hz-z)*.55]);s.face(side4>0?hub:hub.toReversed(),DULL)}let mid=(low[1]+low[2])/2-.1,topMid=(high3[1]+high3[2])/2-.05;for(let side4 of[-1,1]){let strip4=[[side4*(low[3]+.012),low[0],mid-.05],[side4*(high3[3]+.012),high3[0],topMid-.04],[side4*(high3[3]+.012),high3[0],topMid+.04],[side4*(low[3]+.012),low[0],mid+.05]];s.face(side4>0?strip4.toReversed():strip4,WHITE4,own)}for(let[z,d]of[[back2,-.05],[front3,.05]])s.box([0,z+d],X,w*1.86,.1,.36,.5,DULL,{});return s.box([0,back2-.06],X,.4,.04,.56,.7,PALE2,{}),s.writer.geometry()}var CARS={sedan:{long:4.6,body:[[.24,-2.2,2.2,.78],[.6,-2.3,2.3,.9],[.92,-2.24,2.18,.86]],cabin:[[.92,-1.75,1,.8],[1.43,-1.1,.2,.62]]},wagon:{long:4.7,body:[[.28,-2.25,2.25,.82],[.68,-2.35,2.35,.94],[1.02,-2.32,2.2,.92]],cabin:[[1.02,-2.28,1.05,.87],[1.68,-2,.35,.72]]},pickup:{long:5.3,body:[[.34,-2.55,2.55,.84],[.72,-2.65,2.65,.97],[1.12,-2.62,2.5,.95]],cabin:[[1.12,-.55,1.35,.88],[1.78,-.35,.75,.74]],bed:[-2.45,-.75,.78]}},MAKE={lamp(){let s=start(),{arm:arm3,high:high3}=LAMP;return s.box([0,0],X,.42,.42,0,.5,IRON2),s.box([0,0],X,.16,.16,.5,high3,IRON2),s.box([0,arm3/2],Z,arm3,.09,high3-.1,high3,IRON2,{isOpenBelow:!1}),s.box([0,arm3],Z,.95,.34,7.16,7.32,DULL),s.under(square(-.14,.14,arm3-.4,arm3+.4),7.15,PANE,glows),s.writer.geometry()},signal(){let s=start(),arm3=SIGNAL.arm;s.box([0,0],X,.36,.36,0,.6,IRON2),s.box([0,0],X,.18,.18,.6,6,IRON2),s.box([-arm3/2,0],X,arm3,.12,5.86,5.98,IRON2,{isOpenBelow:!1});for(let x of[0,-arm3])s.box([x,.18],X,.4,.26,SIGNAL.high-.62,SIGNAL.high+.62,tone("#1a2529"),{isOpenBelow:!1});return s.writer.geometry()},bench(){let s=start();for(let x of[-.75,.75])s.box([x,0],Z,.5,.07,0,.44,IRON2);for(let z of[-.12,.05,.22])s.box([0,z],X,1.8,.13,.44,.49,WOOD2,{isOpenBelow:!1});for(let y of[.62,.8])s.box([0,-.24],X,1.8,.05,y,y+.12,WOOD2,{isOpenBelow:!1});return s.writer.geometry()},bin(){let s=start();return s.box([0,0],X,.52,.52,.04,.95,tone("#2f5a50")),s.box([0,0],X,.6,.6,.95,1.06,IRON2),s.writer.geometry()},hydrant(){let s=start(),red=tone("#a94e40");return s.box([0,0],X,.34,.34,0,.1,red),s.box([0,0],X,.22,.22,.1,.62,red),s.box([0,0],X,.46,.14,.4,.54,PALE2,{isOpenBelow:!1}),s.box([0,0],X,.28,.28,.6,.72,red),s.writer.geometry()},coach(){let s=start(2048),end=8.2,w=DOORS.side,[foot3,eaves]=[.55,2.6],side4=tone("#64747a"),hull=square(-w,w,-end,end),window=1.15,gaps=DOORS.at.map(z=>[z-DOORS.wide/2,z+DOORS.wide/2]),ends=[-end,...gaps.flat(),end],walls=[...gaps,null].map((_,i)=>ends.slice(2*i,2*i+2));s.under(hull,foot3,dimmed(side4,.6));for(let i of[0,2])s.wall([hull[i],hull[i+1]],foot3,eaves,side4);between3(s,eaves,hull,3.3,square(-w*.7,w*.7,-end+.2,end-.2),dimmed(side4,1.15),{}),s.flat(square(-w*.7,w*.7,-end+.2,end-.2),3.3,DULL);for(let k of[-1,1]){for(let[z0,z1]of walls)sheet(s,k*w,k,[z0,z1],[foot3,eaves],side4),s.box([k*(w+.01),(z0+z1)/2],Z,z1-z0-.1,.02,1.02,1.24,tone("#3f8478"));for(let at2 of gaps)doorway(s,k,{x:w,deep:.12,at:at2,foot:foot3,low:DOORS.low,high:DOORS.high,eaves},{wall:side4,light:PANE,floor:DULL});for(let z=-end+1.1;z<end-.7;z+=1.55)gaps.some(([z0,z1])=>z+window/2>z0&&z-window/2<z1)||s.box([k*(w+.01),z],Z,window,.03,1.62,2.42,PANE,glows)}for(let k of[-1,1])s.box([0,k*(end+.01)],X,1.9,.03,1.7,2.4,dimmed(PANE,.7),glows);return s.writer.geometry()},...Object.fromEntries(Object.entries(CARS).flatMap(([name2,like])=>[[name2,()=>car(like,!0)],[`${name2} far`,()=>car(like,!1)]]))},SIGNAL={arm:3.6,high:5.6,gap:.38},CAR_KINDS=Object.keys(CARS);var ALL2={...MAKE,...PEOPLE_THINGS,...ARRIVAL_THINGS,...PLAIN_THINGS};var PLACED=`uniform float time;
attribute vec3 place;
attribute vec4 turned;   // which way it looks, how big, and its own luck
attribute vec3 tint;
attribute vec3 walk;     // how far it goes and comes back, how fast, where it is in that at the start; how far less than 0: it walks, is moved from outside, and the third says how far it has come to rest; how far 0: see people.mjs
`;function thingMaterial(uniforms){return new ShaderMaterial5({name:"things",uniforms,vertexShader:`${PLACED}attribute vec3 face;
attribute vec4 paint;
varying vec3 at;
varying vec3 out1;
varying vec4 toned;
${EASE}
void main() {
	vec3 p = position, n = face;
	vec2 way = turned.xy;
	// part: 1 a sleeve, 2 a forearm
	float gone = 0.0, how = paint.a, part = abs(how - ${(SLEEVE/255).toFixed(4)}) < 0.02 ? 1.0 : abs(how - ${(FOREARM2/255).toFixed(4)}) < 0.02 ? 2.0 : 0.0, rest = walk.x < 0.0 || walk.x == 0.0 ? min(walk.z, 1.0) : 0.0;
	if (rest > 0.0) atEase(p, n, rest, walk.z > 1.5, part, turned.w, time);
	if (walk.x != 0.0) {
		if (walk.x > 0.0) {
			float t = mod(walk.z + time * walk.y, 2.0 * walk.x);
			gone = t < walk.x ? t : 2.0 * walk.x - t;
			if (t >= walk.x) way = -way;
		}
		// each step swings a leg and, from the shoulder down to the hand, the arm across from it
		float beat = time * walk.y * 4.4 + turned.w * 30.0, side = p.x < 0.0 ? -1.0 : 1.0, swing = sin(beat) * side * (1.0 - rest);
		// highest when one leg passes the other; the feet stay down
		float rise = abs(cos(beat)) * 0.025 * min(1.0, p.y / 0.86) * (1.0 - rest);
		if (part > 0.0) p.z -= swing * max(0.0, 1.42 - p.y) * 0.5;
		else if (p.y < 0.7) {
			// the legs below the shirt's hem, which stays whole; the leg on its way forward bends: its knee goes ahead, its foot is lifted and follows
			float low = 0.86 - p.y, coming = max(0.0, cos(beat) * side) * (1.0 - rest);
			p.z += swing * low * 0.42 + coming * (low < 0.4 ? low * 0.35 : 0.14 - (low - 0.4) * 0.6);
			p.y += coming * max(0.0, low - 0.4) * 0.2;
		}
		p.y += rise;
	} else if (rest == 0.0 && walk.y > 0.0) p.y += max(0.0, sin(time * walk.y + turned.w * 30.0) - 0.82) * 0.6;
	p *= turned.z;
	at = vec3(p.x * way.y + p.z * way.x, p.y, p.z * way.y - p.x * way.x) + place;
	at.xz += turned.xy * gone;
	out1 = vec3(n.x * way.y + n.z * way.x, n.y, n.z * way.y - n.x * way.x);
	toned = vec4(paint.rgb, step(0.9, how));
	if (how > 0.2 && how < 0.5) toned.rgb *= tint;
	else if (how > 0.5 && how < 0.9) toned.rgb *= mix(vec3(0.42, 0.55, 0.75), vec3(1.0, 0.92, 0.78), fract(turned.w * 5.0));
	gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}`,fragmentShader:`${NIGHT}
varying vec3 at;
varying vec3 out1;
varying vec4 toned;
void main() {
	stepAway();
	vec3 n = normalize(out1);
	vec4 lamps = lampsAt(at.xz);
	float foot = exp(-max(at.y - 2.5, 0.0) * 0.3) * (0.62 + 0.42 * n.y);
	vec3 c = toned.rgb * lightOn(n, at, lamps.rgb, foot);
	// what light there is glints on glass and steel that lies toward the sky
	c += vec3(0.05, 0.07, 0.08) * pow(max(0.0, n.y), 2.0) * toned.g;
	c = mix(c, toned.rgb, toned.a);
	gl_FragColor = vec4(dusk(inHaze(c, at)), 1.0);
}`})}function beamMaterial(uniforms){return new ShaderMaterial5({name:"beams",uniforms,transparent:!0,depthWrite:!1,blending:AdditiveBlending2,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-8,vertexShader:`${PLACED}varying vec2 on;
varying float up;
varying vec3 at;
void main() {
	on = position.xz;
	up = position.y;
	at = vec3(position.x * turned.y + position.z * turned.x, position.y + 0.05, position.z * turned.y - position.x * turned.x) + place;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}`,fragmentShader:`${NIGHT}
varying vec2 on;
varying float up;
varying vec3 at;
void main() {
	stepAway();
	float ahead = on.y - 2.2, wide = 0.75 + max(ahead, 0.0) * 0.16;
	float white = step(0.0, ahead) * exp(-ahead * 0.17) * smoothstep(0.0, 1.2, ahead) * exp(-pow(abs(on.x) / wide, 2.0)) * smoothstep(17.0, 10.0, ahead);
	float behind = -2.2 - on.y, red = step(0.0, behind) * exp(-behind * 1.1) * exp(-pow(abs(on.x) / 0.9, 2.0)) * smoothstep(4.0, 2.0, behind);
	vec3 c = vec3(0.62, 0.60, 0.50) * white + vec3(0.50, 0.075, 0.045) * red;
	// the lamps themselves, at both ends of the car
	vec2 off = vec2(abs(on.x) - 0.6, up - 0.68);
	if (up > 0.1) c = (on.y > 0.0 ? vec3(1.0, 0.97, 0.84) : vec3(0.95, 0.16, 0.09)) * (exp(-dot(off, off) * 60.0) + 0.25 * exp(-dot(off, off) * 9.0));
	gl_FragColor = vec4(dusk(c * exp(-length(at - cameraPosition) / 900.0)), 1.0);
}`})}var STREET=tone("#ffc27a"),COLORS=["#5fe0a0","#ffc24a","#ff5a44"].map(tone);function lightMaterial(uniforms){return new ShaderMaterial6({name:"lights",uniforms:{...uniforms,high:{value:800}},transparent:!0,depthWrite:!1,blending:AdditiveBlending3,vertexShader:`uniform float time;
uniform float high;
attribute vec3 tint;
attribute vec3 shine;   // how wide, how strong, and when it blinks (less than 0: never)
varying vec3 toned;
varying float dim;
varying vec3 at;
void main() {
	at = position;
	vec4 seen = modelViewMatrix * vec4(position, 1.0);
	// in front of what it hangs on
	seen.xyz *= 1.0 - min(0.5, 0.6 / max(1.0, -seen.z));
	gl_Position = projectionMatrix * seen;
	float dots = shine.x * projectionMatrix[1][1] * high * 0.5 / max(0.5, -seen.z), least = high * 0.0032;
	// what is too small to draw is drawn as small as can be, and paler
	// a bulb close by is a bulb: only the wide lamps have a wide ring
	float shown = clamp(dots, least, high * (shine.x < 1.0 ? 0.030 : 0.16));
	dim = shine.y * min(1.0, dots / least);
	if (shine.z >= 0.0) dim *= 0.12 + 0.88 * smoothstep(0.35, 0.6, sin((time * 0.55 + shine.z) * 6.2832));
	toned = tint;
	gl_PointSize = shown;
}`,fragmentShader:`${NIGHT}
varying vec3 toned;
varying float dim;
varying vec3 at;
void main() {
	stepAway();
	float r = length(gl_PointCoord - 0.5) * 2.0;
	if (r > 1.0) discard;
	float core = exp(-r * r * 60.0), ring = pow(1.0 - r, 2.6);
	vec3 c = (toned * ring * 0.42 + mix(toned, vec3(1.0), 0.55) * core) * dim;
	gl_FragColor = vec4(dusk(c * (0.35 + 0.65 * exp(-length(at - cameraPosition) / 900.0))), 1.0);
}`})}function lightPoints(geometry,material){let mesh=new Points(geometry,material),port=new Vector43;return mesh.frustumCulled=!1,mesh.renderOrder=5,mesh.onBeforeRender=renderer=>{material.uniforms.high.value=renderer.getCurrentViewport(port).w},mesh}import{Group as Group2}from"three";import{ShaderMaterial as ShaderMaterial7,ShapeUtils,Vector2 as Vector22}from"three";var STALL={wide:2.74,deep:5.49,lane:7.3};var NEAR=260,ON_WALK=2.2,GARAGE={wide:[47,60],deep:36,levels:2,floor:3.05,tower:{wide:5.5,deep:6.5,over:3},entrance:{wide:6,fromCorner:25},likes:{gate:.3}},LOT={wide:[20.8,38],stalls:[25,50],within:NEAR,drive:5.4,booth:1.8,fromCorner:6,likes:{filler:.6,squeezed:.4,near:.5}},CLOSED={type:"closed",count:1,inside:2,barrier:.5,stalls:[8,14],stall:{wide:3,deep:2.4,off:.3},free:5,apart:1,likes:{}},SHELTER={long:4.2,from:.5,deep:1.5},BUS2={long:12,wide:2.55,off:.25,door:1.6},BLOCK_GARAGE={...GARAGE,type:"garage",rows:2,wide:[50,82],deep:[59,78],levels:[4,6],within:NEAR,foul:!0,likes:{gate:.3,near:1}},LARGE_GARAGE={...BLOCK_GARAGE,count:2,wide:[105,120],deep:[57.5,75],levels:[6,8],across:!0},STREETCAR={type:"streetcar",count:1,platform:{long:28,wide:2.35,high:.36,exit:3},ramp:4.4,shelter:{long:18,off:.15,deep:1.3},things:{sign:[12.6,.4],machine:[-12.6,.5]},rail:1.55,car:{long:24,wide:2.45},top:3,step:4,likes:{first:4,open:.5,gate:4}},BAYS={type:"bays",count:1,row:[3,5],bays:{inTurn:!0,list:[4,3,5]},apart:2.5,step:2,shelter:SHELTER,bus:BUS2,high:3,onWalk:ON_WALK,likes:{room:2,gate:.3}},BLOCK_LOTS={...LOT,type:"lot",count:{inTurn:!0,list:[3,2,4]},wide:[40,80],stalls:[40,110],foul:!0},KINDS={neighborhood:{id:"neighborhood",name:"Old neighborhood",site:"tight",layout:{avenue:"outfield",rail:"foul"},railHigh:5.45,people:64,hasFiles:!0,wishes:[{...CLOSED,inTurn:!0},{type:"station",count:1,long:[96,100],over:.6,inner:3.25,outer:6.05,beside:7.85,stair:{run:11.4,landing:1.3},elevator:2.2,roof:{share:[.55,.75],over:3.4},corner:[6,9,12],fromCorner:2,onWalk:ON_WALK,out:[60,110],likes:{}},{type:"stop",count:1,within:35,step:2,shelter:SHELTER,bus:BUS2,onWalk:ON_WALK,likes:{}},{type:"garage",count:1,...GARAGE},{type:"lot",count:{inTurn:!0,list:[3,5,4,6]},...LOT,first:{room:GARAGE,likes:{...LOT.likes,room:3}}}],fillers:{within:NEAR}},downtownSmall:{id:"downtownSmall",name:"Downtown",site:"downtown",layout:{avenue:"outfield",rail:"none"},people:64,hasFiles:!1,plainFrom:120,wishes:[{...CLOSED,inTurn:!0},{...BLOCK_GARAGE,count:3,first:{across:!0}},{...STREETCAR,streets:{steps:[1],sides:"foul"},out:[90,190]},BAYS,BLOCK_LOTS],fillers:{within:NEAR}},downtownBig:{id:"downtownBig",name:"Downtown",site:"downtown",layout:{avenue:"outfield",rail:["ring left","ring right"]},railHigh:5.45,people:64,hasFiles:!1,netReach:400,plainFrom:120,wishes:[{...CLOSED,meets:"rail"},{type:"station",count:1,long:[96,100],over:.6,inner:3.25,outer:7.1,beside:8.9,stair:{run:11.4,landing:1.3},elevator:1.8,roof:{share:[.55,.75],over:3.4},corner:[6,9,12],fromCorner:2,onWalk:ON_WALK,out:[10,50],likes:{}},{...LARGE_GARAGE,likes:{gate:.3,other:5},first:{likes:{gate:.3,wall:3,open:10}}},{...BLOCK_GARAGE,count:3},{type:"bridge",count:{inTurn:!0,list:[0,1,1,1]},from:"garage/1",level:3,wide:4,deck:.55,high:3,clear:5,slope:1/20,step:.5,beside:4,leg:{wide:2.4,deep:.6,off:.6},door:{wide:3.2,high:2.6},lanes:[-.8,.8],likes:{middle:.5}},{...STREETCAR,streets:{steps:[1,2],sides:"open"},out:[100,390]},BAYS,BLOCK_LOTS],fillers:{within:NEAR}},downtownPlain:{id:"downtownPlain",name:"Downtown",site:"downtown",layout:{avenue:"outfield",rail:"none"},people:64,hasFiles:!1,netReach:400,plainFrom:120,rowsFrom:300,wishes:[{...LARGE_GARAGE,likes:{gate:.3}},{...BLOCK_GARAGE,count:3},BLOCK_LOTS],fillers:{within:NEAR}}};var LANES=[-7.3,-4.5,-1.5,1.5,4.5,7.3];var NEAR_LANES=LANES.filter(aside=>Math.abs(aside)<3);var heightOf2=({first,high:high3},floors)=>first+(floors-1)*high3;var fronts={Singles:[2.8,.24,.76,.21,.82],Pairs:[5.35,.14,.86,.19,.83],Suites:[6.6,.09,.91,.22,.79],Strips:[3.65,.25,.75,.13,.88],"Twin strips":[5.8,.17,.83,.12,.89],"Two stories":[4.5,.19,.81,.09,.91],"Wide center":[6,.105,.895,.23,.83],"Four panes":[8.6,.1,.9,.24,.87],Bands:[7.2,.035,.965,.33,.9],Ribbons:[9,0,1,.11,.68],"Glass grid":[4.1,.022,.978,.09,.96],Fins:[6,.04,.96,.055,.96],"Stacked glass":[4.8,.016,.984,.08,.94]},skins={Limestone:{ivory:"#ede0bc",sand:"#c6a16f",chalk:"#e0e5ed"},"Glazed tile":{pearl:"#abbecb",cream:"#f6cc8b",white:"#fcffff"},Brick:{buff:"#d99a58",tan:"#b8805b",umber:"#744b3f"},"Red brick":{red:"#c44e32",wine:"#913b1b",rust:"#a55828",oxblood:"#712c27"},"Granite with glass":{"warm gray":"#ac9e96"},"Glass and metal":{"blue-gray":"#6894c7","green-gray":"#669b86",silver:"#becfd9",teal:"#298e9c",indigo:"#555d97"}},uses={office:.31,hotel:.46,apartment:.37,security:.024},field={skin:16,use:128},indexOf=(table2,key)=>{let i=Object.keys(table2).indexOf(key);if(i<0)throw Error("unknown finish "+key);return i};var stack=(foot3,shaft,top4,steps=[],equipment=null)=>({foot:foot3,shaft,top:top4,steps,equipment}),offices={"Wide cornice":stack(2,"full","deep",[],"small"),"High base":stack(4,"broad","deep",[],"longLeft"),"Side terrace":stack(2,"full","plain",[["side",1]]),"Two terraces":stack(2,"full","plain",[["center",1],["center",1]]),"Low wings":stack(2,"winged","plain",[],"small"),"Stair pair":stack(3,"full","plain",[],"pair"),"Fan room":stack(2,"full","plain",[],"broad"),"Top floor":stack(2,"full","plain",[["center",1]]),"Cut corners":stack(2,"clipped","plain"),"Side stairs":stack(2,"full","plain",[["side",1],["side",1]]),"Narrow block":stack(2,"slim","deep"),"Back terrace":stack(3,"broad","plain",[["front",2]]),"Corner terrace":stack(2,"full","plain",[["side",1],["front",1]]),"Recessed plant":stack(1,"slim","screen",[],"broad"),"Twin vents":stack(1,"full","screen",[],"pair"),"Short wing":stack(1,"winged","screen"),"Glazed bevel":stack(2,"clipped","screen",[],"offset")},row=(id,number3,floors,skin2,tone2,front3,design,reason,use2="office",sourceFloors=floors)=>({id,number:number3,floors,skin:skin2,tone:tone2,front:front3,reason,use:use2,sourceFloors,year:Number(reason.match(/\d{4}/)[0]),kind:typeof design=="string"?"office":"tower",design:typeof design=="string"?offices[design]:design}),stacks=[row("3.10.0 0 2",43724,48,"Glass and metal","green-gray","Glass grid",stack(2,"clipped","screen",[],"broad"),"2016 records company headquarters. Storage elsewhere, nearly dark after closing. The room serves lifts.","security"),row("3.10.0 1 2",19002,30,"Limestone","sand","Four panes",stack(3,"full","plain",[["side",4]]),"A 1928 insurer kept the upper offices back to bring daylight to the street."),row("2.9.0 0 0",5032,20,"Glazed tile","pearl","Singles",stack(2,"narrow","deep",[],"offset"),"1913 directory publisher. A bright glazed edge shelters the lift."),row("3.10.0 1 3",61601,42,"Granite with glass","warm gray","Bands",stack(3,"full","screen",[["center",4]],"longLeft"),"1991 bank. A terrace surrounds the boardrooms. A flat screen shelters the cooling plant."),row("2.9.0 0 3",30885,25,"Brick","tan","Suites",stack(2,"broad","plain",[["front",2]]),"A 1927 residential hotel gained a front terrace for its upper suites.","hotel"),row("3.10.0 1 4",64580,25,"Glazed tile","white","Twin strips",stack(3,"full","vent",[["center",3],["side",2],["center",1]]),"A 1930 utility company narrowed its offices for light and put lift motors at the summit."),row("2.8.0 0 1",60140,28,"Glazed tile","pearl","Two stories",stack(4,"slim","plain",[],"long"),"A 1929 medical office building put its fans above the central service corridor."),row("3.9.0 0 1",13310,27,"Brick","umber","Pairs",stack(3,"wideWings","plain"),"1926 apartments. Low wings light bedrooms. The roof covers the lift.","apartment"),row("2.8.0 0 2",15447,26,"Glazed tile","cream","Four panes",stack(2,"full","plain",[["front",3],["center",2]]),"A 1931 trade office building set its directors\u2019 rooms back above a tenant terrace."),row("2.8.0 0 3",60962,51,"Glass and metal","blue-gray","Bands",stack(2,"broad","steep"),"1989 insurer. Cooling decks exhaust through the peak."),row("2.8.0 1 2",14718,39,"Limestone","ivory","Strips",stack(4,"broad","vent",[["side",4],["front",3],["center",2]]),"A 1931 telephone company concentrated switching offices below and ventilation above."),{...row("3.9.0 0 4",51587,30,"Brick","buff","Singles",stack(3,"full","plain",[["center",4],["center",2]]),"A 1928 hotel gained two terraces and reserved the innermost rooms for service.","hotel"),lit:.36},row("2.8.0 1 3",32280,27,"Limestone","sand","Twin strips",stack(2,"blade","deep",[],"broad"),"A 1924 lender used shallow daylit offices and covered its elevator bank."),row("3.9.0 0 5",31117,21,"Red brick","red","Pairs",stack(3,"full","arcade"),"A 1926 newspaper publisher paid for an arched meeting hall above the newsroom and a rooftop elevator room."),row("3.8.0 1 0",24664,34,"Glass and metal","indigo","Glass grid",stack(4,"shortBlade","screen",[],"offset"),"2008 apartments. Shallow floors admit light. Fans sit over the core.","apartment"),row("3.8.0 1 1",33927,25,"Glass and metal","green-gray","Ribbons",stack(1,"narrowFront","screen",[],"mixed"),"2013 engineering firm. Separate intake from exhaust fans."),row("3.8.0 0 3",35015,43,"Limestone","ivory","Strips",stack(4,"winged","lantern"),"A 1931 insurer capped its narrowing executive floors with a vented elevator crown."),row("3.8.0 1 2",46926,43,"Glass and metal","silver","Fins",stack(3,"beveled","screen",[],"long"),"2017 hotel. Air plant follows the service spine.","hotel"),row("3.7.0 0 0",64896,48,"Glass and metal","blue-gray","Glass grid",stack(2,"winged","screen"),"A 2006 bank used wider lower dealing floors and kept roof equipment below the parapet."),row("3.8.0 1 3",61598,40,"Granite with glass","warm gray","Stacked glass",stack(4,"full","screen",[["terrace",7]],"broadLeft"),"A 1996 exchange needed deep trading floors and a wide enclosure for air handlers."),row("3.7.0 1 0",56759,41,"Glass and metal","teal","Stacked glass",stack(1,"shallow","screen",[],"pair"),"2019 rental offices. Separate fans serve two tenant zones.","office",47),row("3.7.0 0 2",39767,42,"Limestone","sand","Twin strips",stack(4,"winged","plain",[["slight",5]]),"1929 freight company. Partners occupy one side above dispatch."),row("3.7.0 1 2",36655,34,"Limestone","chalk","Two stories",stack(3,"broad","deep",[["center",3]]),"A 1930 brokerage gave the top suites a terrace and sheltered the roof edge."),row("3.7.0 0 4",51578,50,"Glass and metal","blue-gray","Glass grid",stack(1,"full","incline"),"A 1996 office developer used a braced glass windscreen to hide the elevator and ventilation plant."),row("3.7.0 1 3",57528,40,"Glass and metal","silver","Stacked glass",stack(3,"broad","screen"),"A 2020 apartment owner kept fan noise inside an enclosed service floor.","apartment"),row("3.11.0 1 2",5453,14,"Limestone","ivory","Pairs","High base","A 1924 trust put its banking hall below rental floors and enclosed the elevators to one side."),row("2.10.0 0 1",19817,10,"Limestone","sand","Two stories","Top floor","A 1931 dental association drew its top offices back for daylight."),row("2.10.0 1 0",18512,7,"Brick","buff","Singles","Narrow block","A 1910 title company chose a shallow office plan and a weathering ledge."),row("3.10.0 0 1",40018,7,"Red brick","rust","Four panes","Side terrace","A 1926 law office left a terrace outside the partners\u2019 rooms."),row("2.10.0 1 1",54695,14,"Glazed tile","cream","Wide center","Wide cornice","A 1914 merchant wanted a glazed edge above its sales offices and a lift to the roof."),row("2.10.0 1 3",82,14,"Red brick","oxblood","Strips","Back terrace","A 1929 catalog firm set its editorial rooms behind a daylit terrace."),row("3.10.0 0 3",27316,13,"Glass and metal","teal","Fins","Recessed plant","A 2002 engineering practice screened a wide bank of cooling fans."),row("3.10.0 0 4",39736,10,"Red brick","red","Suites","Two terraces","A 1930 credit bureau stepped twice for daylight over the sidewalk."),row("3.10.0 1 0",28421,14,"Brick","umber","Two stories","Stair pair","A 1927 railroad office carried two stairs up for maintenance."),row("3.10.0 1 1",13135,12,"Red brick","wine","Pairs","Low wings","A 1925 medical partnership lowered its wings for light and capped the lift."),row("2.9.0 0 1",46339,10,"Red brick","rust","Wide center","Fan room","A 1923 wholesale office enclosed its ventilation plant behind the parapet."),row("2.9.0 0 2",60104,12,"Red brick","red","Strips","Side stairs","A 1932 union office pulled back twice to light the adjoining court."),row("2.8.0 0 0",12289,9,"Brick","buff","Singles","Cut corners","A 1934 leasing office opened corner views and kept the elevator plant indoors."),row("3.9.0 0 0",41495,6,"Glass and metal","teal","Ribbons","Twin vents","A 2011 laboratory office separated intake and exhaust."),row("2.8.0 1 0",27444,12,"Red brick","rust","Wide center","Corner terrace","A 1928 surveying firm gained a corner terrace for its drawing rooms."),row("2.8.0 1 1",32987,12,"Glazed tile","white","Suites","High base","A 1926 leasing company used a tall showroom base and a covered lift bank."),row("3.8.0 0 0",33964,8,"Red brick","wine","Two stories","Top floor","A 1933 accountants\u2019 office recessed the top suite for light."),row("2.7.0 0 0",35319,13,"Limestone","chalk","Four panes","Stair pair","A 1922 public records office kept two stair heads for roof access."),row("3.8.0 0 1",28861,6,"Glass and metal","silver","Stacked glass","Short wing","A 2014 architects\u2019 office kept the wings low for studio light and enclosed its fans."),row("3.8.0 0 2",31293,13,"Brick","tan","Suites","Back terrace","A 1929 hotel operator housed its offices above shops and gave the upper staff a terrace."),row("2.7.0 1 0",56007,12,"Glass and metal","blue-gray","Bands","Glazed bevel","A 2009 finance office clipped the corners for views and screened its elevator."),row("2.7.0 0 3",29322,14,"Glazed tile","cream","Wide center","Wide cornice","A 1915 insurance agency used a bright tile edge and sheltered the elevator drive."),row("2.7.0 1 1",16696,12,"Red brick","rust","Twin strips","Low wings","A 1927 postal office lowered its wings for light and covered its lift."),row("2.7.0 0 4",64529,13,"Glass and metal","teal","Stacked glass","Recessed plant","A 2004 brokerage enclosed its air handlers above the trading rooms."),row("2.7.0 1 2",20227,14,"Brick","buff","Singles","Two terraces","A 1929 garment sales office set the sample rooms back for light."),row("3.8.0 0 4",62690,11,"Glazed tile","pearl","Two stories","Stair pair","A 1930 utility office provided two stair exits to its service deck."),row("2.7.0 1 3",65516,7,"Brick","umber","Pairs","Side terrace","A 1928 clinic pulled its staff rooms away from the adjoining lot."),row("4.9.0 1 1",8480,14,"Red brick","wine","Four panes","Fan room","A 1936 printing office needed a broad ventilated room for its air plant."),row("4.9.0 1 2",1195,7,"Limestone","ivory","Singles","Top floor","A 1930 medical practice wanted light on all sides of its consultation suite."),row("3.7.0 1 1",4518,7,"Red brick","rust","Suites","Narrow block","A 1916 rental office kept its shallow plan and protected the facade with a projecting ledge."),row("3.7.0 0 3",58340,11,"Brick","tan","Strips","Corner terrace","A 1931 appraisal office gained a corner terrace above its files."),row("4.8.0 0 1",41616,12,"Brick","buff","Wide center","Wide cornice","A 1913 law partnership paid for a weather cornice and a covered elevator drive."),row("4.9.0 1 3",60669,6,"Brick","umber","Pairs","Cut corners","A 1935 insurance office cut the corners for light and kept plant inside."),row("4.8.0 0 2",54340,7,"Glass and metal","green-gray","Ribbons","Glazed bevel","A 2018 design office opened its corners to views and screened its fans."),row("4.9.0 1 4",7183,6,"Red brick","red","Four panes","Side stairs","A 1930 rental block kept the upper suites back from a narrow side street."),row("4.8.0 0 3",61746,7,"Glazed tile","white","Singles","Narrow block","A 1912 shipping office used a narrow floor for daylight and a glazed weather cornice.")];var materials=Object.keys(skins),patterns=Object.keys(fronts);var modern=d=>["low","steep","screen","incline"].includes(d.top),form=d=>["low","steep"].includes(d.top)?3:d.top==="incline"?4:["vent","lantern"].includes(d.top)?2:d.steps.length?1:0;var tower=stacks.filter(r=>r.kind==="tower").map(r=>r.design),office=Object.values(offices);function combinations(list){let choices=new Map;for(let d of list){let fixed=["arcade","lantern","incline"].includes(d.top),feet=fixed?[d.foot]:[d.foot,modern(d)?1:2],rooms2=fixed||form(d)>=2?[null]:[d.equipment,null,d.equipment?"small":"offset"];for(let foot3 of feet)for(let room of rooms2){let choice={...d,foot:foot3,equipment:room};choices.set(JSON.stringify(choice),choice)}}return[...choices.values()]}var catalog={tower:combinations([...tower,stack(2,"full","plain"),stack(1,"full","screen"),stack(1,"slim","low"),stack(3,"full","vent",[["side",3],["front",2],["center",1]]),stack(2,"blade","screen",[],"broad")]),office:combinations([...office,stack(2,"full","plain"),stack(2,"broad","plain",[],"long"),stack(1,"blade","screen")])};var ROAD=0,CROSSING=1,WALK2=2,YARD=3,PARKING=4,LAWN=5;var PLAZA=7,QUIET=0,BUSY=1;function groundMaterial(uniforms){return new ShaderMaterial7({name:"ground",uniforms,vertexShader:`attribute vec3 paint;
attribute vec2 spot;
attribute vec4 look;
varying vec3 at;
varying vec2 on;
varying vec3 toned;
flat varying vec4 seen;
void main() {
	at = position; on = spot; toned = paint; seen = look;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,fragmentShader:`${NIGHT}
varying vec3 at;
varying vec2 on;    // on a road: across from its middle and along; on a walk: in from the curb and along it
varying vec3 toned;
uniform vec2 gridWay;
flat varying vec4 seen;   // what it is, half as wide, how long, its markings
float line(float d, float half1, float soft) { return 1.0 - smoothstep(half1 - soft * 0.5, half1 + soft * 0.5, abs(d)); }
void main() {
	stepAway();
	int what = int(seen.x + 0.5);
	vec4 fine = texture2D(noiseMap, at.xz * 0.31) - 0.5, broad = texture2D(noiseMap, at.xz * 0.021) - 0.5, wide = texture2D(noiseMap, at.xz * 0.0047) - 0.5;
	vec3 c = toned, glow = vec3(0.0);
	vec2 soft = fwidth(on) + 1e-4;
	float close = 1.0 - smoothstep(0.10, 0.45, max(soft.x, soft.y)), grain = fine.r * 0.10 + broad.g * 0.16 + wide.b * 0.12;
	if (what == ${ROAD} || what == ${CROSSING}) {
		c = vec3(0.225, 0.262, 0.282) * (1.0 + grain);
		// old patches and the dark line that tires leave
		c *= 1.0 - 0.10 * step(0.22, texture2D(noiseMap, floor(at.xz * vec2(0.28, 0.21)) / 256.0 + 0.002).b * 0.6 - 0.1) * close;
		if (what == ${ROAD}) {
			float side = abs(on.x), end = min(on.y, seen.z - on.y), lane = seen.y;
			vec3 white = vec3(0.70, 0.735, 0.70), yellow = vec3(0.80, 0.62, 0.33);
			float wear = 0.60 + 0.16 * fine.g * close + 0.10 * broad.r;
			c *= 1.0 - 0.12 * exp(-pow(abs(side - lane * 0.36) * 1.3, 2.0));
			if (int(seen.w + 0.5) == ${BUSY}) {
				float free = step(8.0, end);
				c = mix(c, yellow, (line(on.x - 0.14, 0.055, soft.x) + line(on.x + 0.14, 0.055, soft.x)) * free * wear);
				c = mix(c, white, line(side - lane + 2.35, 0.05, soft.x) * step(0.5, fract(on.y / 6.6)) * free * wear * 0.6);
				// where cars stop for who walks across
				float leaves = (on.y < seen.z * 0.5) ? step(on.x, 0.0) : step(0.0, on.x);
				c = mix(c, white, line(end - 5.3, 0.22, soft.y) * leaves * wear * step(side, lane - 0.3));
			} else c = mix(c, white, line(on.x, 0.05, soft.x) * step(0.55, fract(on.y / 9.0)) * step(7.0, end) * wear * 0.55);
			// the walk across
			if (int(seen.w + 0.5) != ${QUIET}) {
				float bars = step(0.5, fract(on.x / 1.15 + 0.25)), across = step(${STRIP2.near.toFixed(1)}, end) * step(end, ${STRIP2.far.toFixed(1)});
				c = mix(c, white, mix(0.5, bars, close) * across * wear * step(side, lane - 0.4));
			}
			c *= 1.0 - 0.28 * smoothstep(lane - 0.7, lane, side);
		}
	} else if (what == ${WALK2} || what == ${PLAZA}) {
		c = toned * (1.0 + grain * 0.9);
		vec2 along = vec2(dot(at.xz, gridWay), dot(at.xz, vec2(-gridWay.y, gridWay.x))), stone = what == ${PLAZA} ? along / vec2(1.2, 0.6) : along / 1.5;
		vec2 gap = abs(fract(stone) - 0.5), thin = fwidth(stone);
		float joint = max(smoothstep(0.5 - 0.016 - thin.x, 0.5 - 0.008, gap.x), smoothstep(0.5 - 0.016 - thin.y, 0.5 - 0.008, gap.y));
		c *= 1.0 - 0.20 * joint * close;
		c *= 1.0 + 0.10 * (texture2D(noiseMap, floor(stone) / 256.0 + 0.002).r - 0.5) * close;
		if (what == ${WALK2}) c = mix(c, vec3(0.50, 0.545, 0.545), 1.0 - smoothstep(0.24, 0.24 + soft.x, on.x));
	} else if (what == ${PARKING}) {
		c = vec3(0.235, 0.27, 0.285) * (1.0 + grain);
		float deep = mod(on.y, ${(2*STALL.deep+STALL.lane).toFixed(2)}), isStall = max(step(deep, ${STALL.deep}), step(${(STALL.deep+STALL.lane).toFixed(2)}, deep));
		c = mix(c, vec3(0.66, 0.70, 0.67), line(abs(fract(on.x) - 0.5) - 0.5, 0.02, soft.x) * isStall * 0.75);
	} else if (what == ${LAWN}) {
		c = toned * (1.0 + grain * 2.0 + fine.b * 0.35 * close);
	} else if (what == ${YARD}) {
		c = toned * (1.0 + grain * 1.5);
		c = mix(c, vec3(0.150, 0.235, 0.190), smoothstep(0.02, 0.10, broad.r + wide.g) * 0.7);
	} else {
		c = toned * (1.0 + grain * 1.3 + wide.g * 0.4);
		// the far town as lights only
		if (seen.w > 0.5) for (int i = 0; i < 2; i += 1) {
			vec2 p = at.xz / (i == 0 ? 15.0 : 23.0) + float(i) * 7.3, cell = floor(p);
			vec3 luck = hash3(vec3(cell, 5.0 + float(i)));
			float r = length(p - cell - 0.2 - 0.6 * luck.xy), size = max(0.05, length(fwidth(p)) * 0.5);
			glow += step(0.62, luck.z) * (1.0 - smoothstep(size * 0.3, size, r)) * mix(vec3(1.0, 0.72, 0.42), vec3(0.85, 0.9, 0.85), step(0.8, luck.x)) * min(1.0, 0.09 / size);
		}
	}
	vec4 lamps = lampsAt(at.xz);
	// less of the sky's light down here than on the roofs, so that the lamps have something to do
	c *= (lightOn(vec3(0.0, 1.0, 0.0), at, vec3(0.0), 0.0) * 0.74 + lamps.rgb * 2.1) * mix(0.55, 1.0, lamps.a);
	gl_FragColor = vec4(dusk(inHaze(c + glow, at)), 1.0);
}`})}var STONE=tone("#6b7776"),EDGE=tone("#7f8b8b"),YARDS=["#4b5653","#3f4b4c","#55594f"].map(tone),GRASS=tone("#31553f"),PLAIN=tone("#29424a");import{Mesh as Mesh4}from"three";var isRight=(value,many)=>many?Array.isArray(value)&&value.length===many&&value.every(Number.isFinite):Number.isFinite(value);function checkFields(what,...groups){let wrong=groups.flatMap(({given,fields,name:name2=""})=>Object.keys(fields).filter(key=>!isRight(given?.[key],fields[key])).map(key=>name2+key));if(wrong.length)throw new Error(`${what} without ${wrong.join(", ")}`);let strange=groups.flatMap(({given,fields,name:name2="",inner=[]})=>Object.keys(given).filter(key=>!(key in fields)&&!inner.includes(key)).map(key=>name2+key));if(strange.length)throw new Error(`${what} knows no ${strange.join(", ")}`)}var FIELDS={clouds:3,spread:0,tints:2,soot:0,mended:0,mortar:3,headers:2,red:2,far:0},PAINT2={spread:0,chips:0,far:0},BURNED={share:0,color:3};function brickFinish(brick2){let paint2=brick2?.paint===null?[]:[{given:brick2?.paint,fields:PAINT2,name:"paint."}];return checkFields("a brick finish",{given:brick2,fields:FIELDS,inner:["burned","paint"]},{given:brick2?.burned,fields:BURNED,name:"burned."},...paint2),brick2}var FINISH_ROWS=6,finishRows=({clouds,spread:spread2,tints,burned,soot,mended,mortar,headers,red,far,paint:paint2})=>[[...clouds,spread2],[...tints,burned.share,mended],[...burned.color,soot],[...mortar,far],[...headers,...red],paint2?[paint2.spread,paint2.chips,paint2.far,0]:[0,0,0,0]];var HANGS=.14,FIELDS2={lace:0,shade:0,gap:2,vary:0,stray:0,worked:0,cloth:3};function dressingFinish(dressing){if(dressing===null)return dressing;if(checkFields("a window dressing",{given:dressing,fields:FIELDS2}),dressing.lace+dressing.shade>1)throw new Error("a window dressing for more than all windows");return dressing}var DRESSING_ROWS=3,dressingRows=dressing=>dressing?[[dressing.lace,dressing.shade,...dressing.gap],[...dressing.cloth,dressing.vary],[dressing.stray,dressing.worked,0,0]]:Array.from({length:DRESSING_ROWS},()=>[0,0,0,0]),CURTAINS=`
// A room with no lamp on: even shade, its ceiling a little lighter and its floor darker, and the sky faint in the pane. wash: the light on the wall outside
vec3 kitDark(vec2 m, vec2 size, vec3 way, vec3 wash) {
	float up = clamp((m.y / size.y - kHole.y) / (kHole.z - kHole.y), 0.0, 1.0), back = m.y + slopeOf(way).y * 3.6;
	float room = 1.0 + 0.10 * smoothstep(size.y - 0.5, size.y + 0.5, back) - 0.18 * (1.0 - smoothstep(-0.5, 0.7, back));
	return vec3(0.052, 0.054, 0.058) * room + wash * vec3(0.155, 0.158, 0.162) * room * (0.82 + 0.36 * up);
}
// Draws the cloth of a window over what is behind it. light: what reaches the cloth; luck: the room's, as its lamp has it
vec3 kitDress(vec3 behind, vec3 light, vec2 m, vec2 size, vec3 way, vec2 dot1, vec3 luck) {
	vec4 hole = openingOf(size);
	vec2 q = m + slopeOf(way) * ${HANGS.toFixed(2)}, wide = max(dot1, vec2(1e-3)), own1 = fract(luck.zx * vec2(17.31, 43.7) + luck.y * 5.3);
	float half1 = hole.z, down = clamp((hole.w - q.y) / (hole.w - hole.y), 0.0, 1.0);
	vec3 seen1 = behind;
	if (luck.y < kHangs.x) {
		float own2 = 1.0 - kCloth.a * own1.x, open = mix(kHangs.z, kHangs.w, pow(down, 0.85)) * own2, mid = kStray * (2.0 * own1.y - 1.0);
		float x = q.x / half1 - mid, hand = x < 0.0 ? -1.0 : 1.0, from = abs(x) - open - 0.012 * sin(q.y * 5.0 + luck.z * 9.0), room = max(0.05, 1.0 - hand * mid - open);
		// each panel holds as much cloth at its hem as at its rail: where it is drawn aside its folds lie closer
		float along = clamp(from / room, 0.0, 1.0), turn = along * 38.0 * half1 * 2.0 + luck.z * 20.0 + hand;
		turn += 1.5 * sin(along * 6.3 + luck.z * 31.0) + 0.5 * sin(along * 17.0 + down * 1.4);
		float clear = 1.0 - smoothstep(0.20, 0.60, wide.x * 76.0 * half1 / (6.2832 * room * half1));
		float fold = (0.68 * sin(turn) + 0.32 * sin(2.0 * turn + 1.1)) * clear;
		mat2 grad = mat2(wide.x, 0.0, 0.0, wide.y);
		// scrolls woven in the net, as far up as the style says: the lines between light and dark of a cloud, lost with the distance. They go with the folds
		vec2 net = vec2(along * 2.0 * half1, q.y);
		float scroll = 1.0 - smoothstep(0.02, 0.09, abs(detailAt(net, grad, vec2(0.038, 0.060), vec2(3.0)) - 0.5)), leaf = smoothstep(0.60, 0.72, detailAt(net, grad, vec2(0.030, 0.050), vec2(47.0)));
		float lace = (0.24 * max(scroll, leaf) - 0.09) * smoothstep(1.0, 1.12, down + kWorked) * (1.0 - smoothstep(0.010, 0.030, max(wide.x, wide.y)));
		lace += 0.10 * (detailAt(q, grad, vec2(0.009, 0.013), vec2(3.0)) - 0.5);
		float hem = covered(from * half1, 0.0, 0.022, wide.x);
		float thick = 0.64 + 0.12 * fold + 0.55 * lace + 0.14 * hem;
		vec3 cloth = kCloth.rgb * light * (0.90 + 0.12 * fold + 0.35 * lace) * (1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.16, hole.w - q.y)));
		// a panel too far aside to reach the sill inside the pane is not hung: the other hangs there alone
		float hung = step(0.08, 1.0 - hand * mid - kHangs.w * own2);
		seen1 = mix(behind, cloth, hung * clamp(thick, 0.0, 0.92) * clamp(from * half1 / wide.x + 0.5, 0.0, 1.0));
	} else if (luck.y < kHangs.x + kHangs.y) {
		// a roller shade: plain cloth with a bar sewn in its foot
		float end = mix(hole.w, hole.y, 0.35 + 0.30 * own1.x), over = q.y - end;
		vec3 cloth = kCloth.rgb * light * 0.85 * (1.0 - 0.24 * covered(over, 0.024, 0.030, wide.y) + 0.05 * covered(over, 0.0, 0.024, wide.y));
		seen1 = mix(behind * (1.0 - 0.25 * covered(over, -0.03, 0.0, wide.y)), cloth, 0.95 * clamp(over / wide.y + 0.5, 0.0, 1.0));
	}
	return seen1;
}
`;var FIELDS3={casing:0,stile:0,top:0,rail:0,bottom:0,muntin:0,wear:0},UPPER2=.018,LOWER=.06,SILL=.022,WHOLE=.75;function sashFinish(sash){if(sash===null)return sash;if(checkFields("a sash window",{given:sash,fields:FIELDS3}),sash.casing<=0)throw new Error("a sash window needs a casing");return sash}var SASH_ROWS=2,sashRows=sash=>sash?[[sash.casing,sash.stile,sash.top,sash.bottom],[sash.rail,sash.muntin,sash.wear,0]]:[[0,0,0,0],[0,0,0,0]],SASH_WINDOW=`
// how much of a dot, wide across, lies between a and b
float covered(float v, float a, float b, float wide) { return clamp((min(v + 0.5 * wide, b) - max(v - 0.5 * wide, a)) / wide, 0.0, 1.0); }
float boxed(vec2 v, vec2 low, vec2 high, vec2 wide) { return covered(v.x, low.x, high.x, wide.x) * covered(v.y, low.y, high.y, wide.y); }
// how far v lies outside a box, m; less than 0 inside
float outside(vec2 v, vec2 low, vec2 high) { vec2 d = max(low - v, v - high); return max(d.x, d.y); }
// how a look moves along a wall for each meter it goes in
vec2 slopeOf(vec3 way) { return vec2(dot(way, vec3(-out1.z, 0.0, out1.x)), way.y) / max(0.05, -dot(way, out1)); }
// the opening of a bay, from its middle and its floor: left and low, right and high
vec4 openingOf(vec2 size) { return size.xyxy * vec4(kHole.x - 0.5, kHole.y, 0.5 - kHole.x, kHole.z); }
// A sash's own wood: a bead slopes to the glass, a dark joint parts it from what it slides in. in1: how far from the glass, out2: how far inside its outer edge
float sashLight(float in1, float out2, float wide) {
	return 1.0 - 0.20 * covered(in1, 0.0, 0.011, wide) - 0.30 * covered(in1, 0.011, 0.0145, wide) - 0.42 * covered(out2, -0.004, 0.004, wide);
}
// The wood of a sash window: rgb its color, a how much of this dot it is. m: where the look meets the casing's plane, way: how one looks, dot1: how much of m one dot takes. glassy: how much light the wood leaves the panes
vec4 kitSash(vec2 m, vec2 size, vec3 way, vec2 dot1, out float glassy) {
	vec4 hole = openingOf(size);
	vec2 slope = slopeOf(way), wide = max(dot1, vec2(1e-3)), key = kitKey();
	float fine = max(wide.x, wide.y), fits = min(1.0, (hole.z - hole.x) / ${WHOLE.toFixed(2)}), casing = kWood.x * fits, stile = kWood.y * fits;
	vec2 low = hole.xy + vec2(casing, ${SILL}), high = hole.zw - vec2(casing, kWood.x);
	float middle = 0.5 * (low.y + high.y), under = middle - 0.5 * kRail.x, over = middle + 0.5 * kRail.x;
	vec2 c = m, u = c + slope * ${UPPER2.toFixed(3)}, l = c + slope * ${LOWER.toFixed(3)};
	// below the meeting rail one looks past the upper sash at the lower one
	float past = clamp((under - u.y) / wide.y + 0.5, 0.0, 1.0);
	vec2 lowA = low + vec2(stile, kWood.w), lowB = vec2(high.x - stile, under), upA = vec2(low.x + stile, over), upB = high - vec2(stile, kWood.z);
	float lowWood = 1.0 - boxed(l, lowA, lowB, wide), upWood = 1.0 - boxed(u, upA, upB, wide);
	upWood = max(upWood, covered(u.x, -0.5 * kRail.y, 0.5 * kRail.y, wide.x));
	// what stands farther forward throws its shade down and away from the light
	float acrossU = high.x - u.x * key.x, acrossL = high.x - l.x * key.x;
	float shadeU = max(edgeAt(high.y - u.y - 0.020, max(0.006, wide.y)), edgeAt(acrossU - 0.016 * key.y, max(0.005, wide.x)));
	float shadeL = max(edgeAt(under - l.y - 0.045, max(0.010, wide.y)), edgeAt(acrossL - 0.050 * key.y, max(0.008, wide.x)));
	glassy = 1.0 - 0.34 * mix(shadeU, shadeL, past);
	float lightU = sashLight(outside(u, upA, upB), -outside(u, vec2(low.x, under), high), fine) * (1.0 - 0.26 * shadeU);
	float lightL = sashLight(outside(l, lowA, lowB), -outside(l, low, vec2(high.x, over)), fine) * (1.0 - 0.32 * shadeL) * 0.96;
	// looking up one sees the meeting rail from below
	lightL = mix(lightL, 0.46, clamp((l.y - under) / wide.y + 0.5, 0.0, 1.0));
	float a = mix(upWood, lowWood, past), light = mix(lightU * upWood, lightL * lowWood, past) / max(a, 1e-3);
	// the casing's own thickness, down to the sash
	vec2 s = mix(u, l, past);
	float side = 1.0 - boxed(s, low, high, wide);
	float sideLight = s.y > high.y ? 0.48 : s.y < low.y ? 1.06 : (s.x > high.x) == (key.x < 0.0) ? 0.98 : 0.64;
	light = mix(light, sideLight, side);
	a = max(a, side);
	// the casing's face: a bead at its inner edge, a groove behind that, and the dark joint at the bricks
	float face1 = 1.0 - boxed(c, low, high, wide), in1 = outside(c, low, high), rim = -outside(c, hole.xy, hole.zw), groove = covered(in1, 0.013, 0.0175, fine);
	light = mix(light, 1.04 - 0.34 * groove - 0.30 * covered(rim, -0.01, 0.006, fine) + 0.06 * covered(in1, 0.0, 0.013, fine), face1);
	a = max(a, face1);
	// painted wood is even; where it is worn, dirt lies in its grooves and paint is gone in thin flakes along the grain
	mat2 grad = mat2(wide.x, 0.0, 0.0, wide.y);
	bool level = min(hole.w - c.y, c.y - hole.y) < min(c.x - hole.x, hole.z - c.x);
	vec2 grain = level ? c.yx : c;
	mat2 along = level ? mat2(0.0, wide.x, wide.y, 0.0) : grad;
	float streak = detailAt(grain, along, vec2(0.008, 0.16), vec2(own * 0.13, 5.0)), flake = detailAt(grain, along, vec2(0.012, 0.070), vec2(own * 0.29, 31.0));
	vec3 wood = kFrame.rgb * (1.0 + (0.05 + 0.22 * kRail.z) * (streak - 0.5));
	wood = mix(wood, vec3(0.40, 0.34, 0.28), kRail.z * 0.55 * smoothstep(0.66, 0.76, flake));
	light = 1.0 - (1.0 - light) * (1.0 + 0.7 * kRail.z);
	return vec4(wood * max(0.12, light), a);
}
`;var KINDS2=["none",...Object.keys(WINDOWS).filter(name2=>name2!=="none")],windowNumber=name2=>KINDS2.indexOf(name2),PART={BAY:10,BRICK:11,STONE:12,WALL:13,GLASS:14,SHOP:15,ROOF:16,SMALL:17,TEETH:18,CLOTH:19,SMALL_GLASS:20,STACK:21,ASHLAR:22,PRESS:23,GRILLE:24,DIAL:25,WOOD:26,SMALL_STACK:27,HATCH:28,LIME_STACK:29,ARCH:50,CASING:51},EACH=100,STYLED=new Set([PART.BRICK,PART.BAY,PART.WALL,PART.GLASS,PART.SMALL_GLASS,PART.SMALL,PART.TEETH,PART.STACK,PART.SMALL_STACK,PART.LIME_STACK,PART.ARCH,PART.CASING]);function look(part3,wide2=1,tall=1,lit=0,style=null){if((STYLED.has(part3)||part3===PART.CLOTH)&&!style)throw new Error(`part ${part3} needs the style of its building`);if(style&&(!Number.isInteger(style.id)||style.id<0))throw new Error(`Invalid wall style ${style.id}`);return[part3+(style?style.id*EACH:0),lit,wide2,tall]}function brickOf(style,painted2=!1){if(painted2&&!style.brick.paint)throw new Error(`the wall style ${style.id} has no paint for its brick`);return{look:look(PART.BRICK,1,1,painted2?1:0,style)}}var STONES={look:look(PART.STONE,0,0)},STONE_NIGHT=.69,DRESSED={look:look(PART.ASHLAR,0,0)},NEEDS=["id","bay","side","foot","head","panes","half","set","glass","lintel","sill","out","lintelOut","stoneFrom","small","tones","frame","brick","sash","dressing"];function wallStyle(style){let missing=[...NEEDS.filter(name2=>style[name2]===void 0),...["stone","trim"].filter(name2=>!style.tones?.[name2])];if(style.small&&!style.small.panes&&missing.push("small.panes"),missing.length)throw new Error(`a wall style without ${missing.join(", ")}`);if(style.sash===null!=(style.dressing===null))throw new Error(`the wall style ${style.id} has only one of sash and dressing`);if(style.sash&&[style,style.small].filter(Boolean).some(({panes:[across2,up2]})=>across2!==1||up2!==2)&&!(style.frame.bar&&style.frame.rim))throw new Error(`the wall style ${style.id} has a window with a grid, and no bar and rim for it`);let whole={fall:.26,sillExtra:.05,isWorkroom:!1,paintedStone:style.tones.stone.map(value=>value/255),...style,brick:brickFinish(style.brick),sash:sashFinish(style.sash),dressing:dressingFinish(style.dressing)};return{...whole,tones:{...style.tones,brick:brickOf(whole)}}}var LAYOUT3={position:{size:3,Kind:Float32Array},face:{size:3,Kind:Int8Array},paint:{size:4,Kind:Uint8Array},spot:{size:2,Kind:Float32Array},look:{size:4,Kind:Float32Array},number:{size:1,Kind:Float32Array}},PLAIN2=[windowNumber("none"),0,1,1];function houseSample(material){let writer=makeWriter(LAYOUT3,3);for(let at2 of[[0,0,0],[1,0,0],[0,1,0]])writer.add(at2,[0,0,127],[128,128,128,0],[0,0],PLAIN2,[0]);return new Mesh4(writer.geometry(),material)}import{ShaderMaterial as ShaderMaterial9,Vector2 as Vector23,Vector4 as Vector45}from"three";var CLOTHS=["#a94e40","#3f8478","#d49b4c","#38637c","#8d4d45","#4f6a55"].map(tone),KIT_TONES={iron:tone("#3b4043"),slat:tone("#5c6263"),zinc:tone("#7d878b"),rust:tone("#7a5240"),meter:tone("#8b9190"),steel:tone("#454a4e"),yardDoor:tone("#59605f"),doorGlass:tone("#20282b"),wood:tone("#6f7263"),strap:tone("#6b4a3b"),roofIron:tone("#3d3f40"),tankFrame:tone("#6b4a3b"),stave:tone("#8d7d6c"),lid:tone("#6c5145"),unit:tone("#9a9d92"),stairDoor:tone("#59625f"),tar:tone("#2f393f"),roofPipe:tone("#4a5054"),door:tone("#3b4146"),brass:tone("#b08d52"),boards:tone("#6b5b45"),plaster:tone("#d2b285"),dado:tone("#5f6b58"),tiles:["#8d7a60","#54493c"].map(tone),tread:tone("#8a6540"),cream:tone("#d0c39c")};var SASH={wide:1,tall:1.7,gap:.3,depth:.07,sill:.75};var pitch=SASH.wide+SASH.gap,floor2=BUILDINGS.flats.high,stone=tone("#decbb8"),FLATS=wallStyle({id:1,bay:pitch,pitch:floor2,nightPaint:STONE_NIGHT,side:SASH.gap/(2*pitch),foot:SASH.sill/floor2,head:(SASH.sill+SASH.tall)/floor2,panes:[1,2],half:0,set:0,glass:SASH.depth,lintel:.215,sill:.14,out:.085,lintelOut:.045,stoneFrom:.03/pitch,sillExtra:.025,fall:.14,runoff:.13,stoneFace:DRESSED,small:{panes:[1,2],half:.33/pitch,low:1.44/floor2,up:2.38/floor2,glass:SASH.depth,lintel:.16,sill:.11,over:.09,under:.105},frame:{color:[.91,.865,.79],rust:0,shade:.23},sash:{casing:.055,stile:.045,top:.05,rail:.05,bottom:.07,muntin:0,wear:.1},dressing:{lace:.68,shade:.16,gap:[.52,.56],vary:.35,stray:.5,worked:1,cloth:[.7,.69,.66]},brick:{clouds:[.05,.04,0],spread:.34,tints:[.08,.08],burned:{share:.14,color:[.72,.72,.74]},soot:.12,mended:0,mortar:[.7,.61,.53],headers:[.04,0],red:[.84,.76],far:1.18,paint:null},tones:{...KIT_TONES,stone,trim:stone,door:tone("#805035"),iron:tone("#2e3030"),tar:tone("#4b4745"),zinc:tone("#665249"),rust:tone("#4a3831"),brass:tone("#c09858"),stairDoor:tone("#736358")}}),brick=["#7e3d2d","#845337","#a25438","#bb905d"].map(tone),metal=["#cabb99","#354c40","#604234"].map(tone);var NIGHT2={wall:[1.55,1.36,1.12],air:[.06,.102,.148],haze:.75,depth:.5,lit:["0.66","0.72","0.86"],spread:["0.60","0.60"]},NIGHT_SURFACE=`vec3 deepAir(vec3 c, vec3 at) {
	float far = distance(at, cameraPosition), k = 1.0 - exp(-pow(far / 1080.0, 1.6));
	return mix(c, ${v3(NIGHT2.air)}, ${NIGHT2.haze.toFixed(2)} * k);
}`;var SKY={LOBBY:35,ENTRY:36,ARCADE:38,HUT:45,PLANT:46,BARE:47,FAR:48},use=name2=>indexOf(uses,name2),SKY_SURFACE=`
// Box filter. A fixed strip, and the integral of a repeated strip between the two pixel edges.
float skyStrip(float p, float w, float a, float b) {
	return max(0.0, min(p + 0.5 * w, b) - max(p - 0.5 * w, a)) / w;
}
float skyBand(float p, float w, float a, float b) {
	vec2 ends = p + w * vec2(-0.5, 0.5);
	vec2 area = floor(ends) * (b - a) + clamp(fract(ends) - a, 0.0, b - a);
	return (area.y - area.x) / w;
}

// A whole floor works late, a suite of rooms, or just one. Floor schedules wrap the
// corners. Suites and individual lamps are local to each side.
// tenant: whose rooms, an index of uses, asked by the walls with depth; -1: the far blocks' own mix.
vec3 skyLamp(vec2 cell, vec3 story, float side, float amount, int tenant, float share, vec3 mean) {
	float suite = floor((cell.x + story.y * 3.0) / (2.0 + floor(3.0 * story.z)));
	vec3 run = hash3(vec3(suite + side, cell.y, own * 0.017 + story.y));
	vec3 room = hash3(vec3(cell + vec2(side, 0.5), own * 0.0137));
	vec3 lamp = vec3(0.0);
	if (tenant >= 0) {
		bool on = room.x < amount;
		if (tenant == ${use("office")}) on = amount == 1.0 || (run.x < amount / 0.9 && room.x < 0.9);
		if (tenant == ${use("hotel")}) {
			float slot = cell.x + floor(story.y * 2.0);
			vec3 pair = hash3(vec3(floor(slot * 0.5) + side, cell.y, own * 0.019));
			on = pair.x < 2.0 * amount && mod(slot, 2.0) == floor(pair.y * 2.0);
		}
		if (on) lamp = mean * (${NIGHT2.spread[0]} + ${NIGHT2.spread[1]} * room.z) * mix(vec3(1.0), room.y < 0.12 ? vec3(0.90, 1.0, 1.12) : vec3(1.04, 0.97, 0.86), 0.8);
	} else {
		bool whole = amount == 1.0;
		bool groupOn = run.x < 0.78 * share && room.x < 0.88;
		bool lit = whole || (amount > 0.0 && (groupOn || room.x > 1.0 - 0.22 * share));
		if (lit) {
			float warmth = whole ? story.z : groupOn ? run.y : room.y;
			lamp = warmth < 0.10 ? vec3(0.86, 0.92, 0.94) : warmth < 0.55 ? vec3(1.0, 0.90, 0.70) : vec3(1.0, 0.76, 0.46);
		}
		lamp *= 0.57 + 0.34 * room.z;
	}
	return lamp;
}

// Through the opening, weight this room and the next separately. A pixel more than
// half a bay wide starts taking the floor mean. At a whole floor it takes the wall mean.
vec2 skyWeights(float p, float w, float low, float high, float nextCell) {
	float f = fract(p);
	return vec2(skyStrip(f, w, low, high), skyStrip(f - nextCell, w, low, high));
}
vec3 skyRow(vec2 cell, float nextX, vec2 weights, float fade, float side, vec3 mean, float share) {
	vec3 story = hash3(vec3(cell.y + 0.5, own * 0.031, seen.x));
	float amount = story.x < 0.22 * share ? 1.0 : story.x < 0.74 ? share * 0.85 : 0.0;
	vec3 glow = skyLamp(cell, story, side, amount, -1, share, mean) * weights.x;
	if (weights.y > 0.0) glow += skyLamp(cell + vec2(nextX, 0.0), story, side, amount, -1, share, mean) * weights.y;
	return mix(glow, mean * amount * (weights.x + weights.y), fade);
}
vec3 skyRooms(vec2 w, float halfBay, float sill, float head, vec3 dark) {
	float share = seen.y;
	vec2 fade = smoothstep(vec2(0.46), vec2(0.96), w);
	vec2 d = min(w, vec2(1.0)), neighbor = step(vec2(0.5), fract(bay)) * 2.0 - 1.0;
	vec2 x = skyWeights(bay.x, d.x, 0.5 - halfBay, 0.5 + halfBay, neighbor.x);
	vec2 y = skyWeights(bay.y, d.y, sill, head, neighbor.y);
	float area = (x.x + x.y) * (y.x + y.y), side = dot(out1.xz, vec2(7.7, 23.9));
	vec3 mean = vec3(0.65, 0.58, 0.45);
	vec3 light = skyRow(floor(bay), neighbor.x, x, fade.x, side, mean, share) * y.x;
	if (y.y > 0.0) light += skyRow(floor(bay) + vec2(0.0, neighbor.y), neighbor.x, x, fade.x, side, mean, share) * y.y;
	light = mix(light, mean * (area * share * 0.72), fade.y);
	float above = mix(fract(bay.y), 0.5, smoothstep(0.12, 0.44, w.y));
	return dark * area + light * (0.74 + 0.32 * above);
}

vec3 skyPlant(int part, vec2 w, vec3 wall) {
	if (out1.y > 0.5) return wall;
	float x = abs(bay.x - seen.z * 0.5);
	float entry = part == ${SKY.HUT} ? 1.0 : 0.0;
	float panel = skyStrip(x,w.x,entry * 0.66,seen.z * 0.5 - 0.35) * skyStrip(bay.y,w.y,0.55,seen.w - 0.5);
	float slat = skyBand(bay.y * 4.0,w.y * 4.0,0.0,0.32);
	float door = entry * skyStrip(bay.x - seen.z * 0.5,w.x,-0.45,0.45) * skyStrip(bay.y,w.y,0.0,2.1);
	return mix(wall * (1.0 - 0.52 * door),vec3(0.040,0.050,0.062) + 0.035 * slat,panel);
}

// Tall arched openings in a floodlit stone surround. One opening spans several
// floors, with a recessed horizontal spandrel and a fanlight under each arch.
vec3 skyArcade(vec2 w, vec3 stone) {
	float x = abs(fract(bay.x) - 0.5), y = bay.y;
	vec2 curve = vec2(x, max(0.0, y - 0.59) * 1.26);
	float dist = length(curve), blur = max(w.x, w.y * 1.26);
	float arch = skyStrip(dist, blur, -blur, 0.31) * skyStrip(y, w.y, 0.12, 1.0);
	float surround = skyStrip(dist, blur, 0.31, 0.4) * skyStrip(y, w.y, 0.12, 1.0);
	float trim = skyStrip(y, w.y, 0.03, 0.11) + skyStrip(y, w.y, 0.89, 0.94);
	float bar = max(skyStrip(x, w.x, -0.023, 0.023), skyBand(y * 4.0 - 0.3, w.y * 4.0, 0.0, 0.21));
	vec3 color = stone * (1.04 + 0.34 * trim + 0.21 * surround - 0.37 * smoothstep(0.86, 1.0, y));
	float lit = hash1(vec2(floor(bay.x) + 0.5, own)) < seen.y ? 1.0 : 0.0;
	vec3 pane = vec3(0.10, 0.14, 0.18) + vec3(0.91, 0.66, 0.35) * mix(lit,seen.y,smoothstep(0.22, 0.52, w.x));
	return mix(color, pane * (1.0 - 0.64 * bar), arch);
}

vec3 skyLobby(int part, vec2 grid, vec2 w, vec3 wall) {
	float middle = abs(bay.x - grid.x * 0.5);
	float door = part == ${SKY.ENTRY} ? skyStrip(middle, w.x, -w.x, 0.34) : 0.0;
	float pane = skyBand(bay.x, w.x, 0.16, 0.84) * skyStrip(bay.y, w.y, 0.09, 0.82);
	float rail = skyStrip(bay.y, w.y, 0.52, 0.59);
	float post = skyBand(bay.x, w.x, 0.478, 0.522);
	vec3 inside = vec3(0.37, 0.28, 0.20) + vec3(0.53, 0.43, 0.27) * (0.58 * bay.y + 0.42 * door);
	return mix(wall * (1.0 + 0.23 * rail), inside * (1.0 - 0.71 * max(rail, post)), max(pane, door * skyStrip(bay.y, w.y, 0.0, 0.89)));
}

vec3 skyWall(int part) {
	vec2 w = max(fwidth(bay), vec2(0.001)), grid = seen.zw;
	vec3 surface = toned.rgb;
	float facing = max(0.0, dot(out1, normalize(parkAt - at)));
	float aspect = 0.61 + 0.39 * facing;
	vec3 ambient = nightFill(out1, at, 1.0);
	vec3 stone = surface * ambient * ${v3(NIGHT2.wall)} * aspect;
	vec3 result = surface * ambient;
	if (part == ${SKY.HUT} || part == ${SKY.PLANT}) result = skyPlant(part, w, result);
	else if (part == ${SKY.FAR}) result += skyRooms(w, 0.30, 0.22, 0.80, vec3(0.05, 0.077, 0.095) - result);
	else if (part == ${SKY.LOBBY} || part == ${SKY.ENTRY}) result = skyLobby(part, grid, w, stone);
	else if (part == ${SKY.ARCADE}) result = skyArcade(w, stone);
	// The downtown air takes contrast out of distant walls before the common sky haze.
	float depth = smoothstep(480.0, 875.0, distance(cameraPosition, at));
	return mix(result, ${v3(NIGHT2.air)}, ${NIGHT2.depth.toFixed(2)} * depth);
}
`;var WALL={STONE:60,STONE_STEP:61,STONE_FOOT:62,STONE_PLAIN:63,STONE_CAP:64,STONE_LANTERN:65,BRICK:66,BRICK_STEP:67,GLASS:70,GLASS_PLAIN:71,GLASS_SCREEN:72},stone2={STONE:"STONE",SETBACK:"STONE_STEP",BASE:"STONE_FOOT",FRIEZE:"STONE_PLAIN",COPING:"STONE_PLAIN",BRACKETS:"STONE_PLAIN",CAP:"STONE_CAP",LANTERN:"STONE_LANTERN"},glass={STONE:"GLASS",SETBACK:"GLASS",BASE:"GLASS",FRIEZE:"GLASS_PLAIN",COPING:"GLASS_PLAIN",BRACKETS:"GLASS_PLAIN",SCREEN:"GLASS_SCREEN"},DEEP={stone:stone2,brick:{...stone2,STONE:"BRICK",SETBACK:"BRICK_STEP"},glass,granite:glass},MATERIALS={Limestone:"stone","Glazed tile":"stone",Brick:"brick","Red brick":"brick","Granite with glass":"granite","Glass and metal":"glass"};function materialOf(skin2){if(!MATERIALS[skin2])throw Error("no wall material for "+skin2);return MATERIALS[skin2]}var layouts={Singles:{stone:{pitch:3.7,pier:1.9,sill:.28,head:.8,panes:2,rooms:1,floors:1,panel:1,post:0,split:.5},brick:{pitch:3.7,pier:2,sill:.28,head:.8,panes:2,rooms:1,floors:1,panel:.94,post:0,split:.5}},Pairs:{stone:{pitch:6.3,pier:2.3,sill:.28,head:.82,panes:2,rooms:2,floors:1,panel:.84,post:.8,split:.5},brick:{pitch:6.3,pier:2.3,sill:.28,head:.82,panes:2,rooms:2,floors:1,panel:.8,post:.8,split:.5}},Suites:{stone:{pitch:6.8,pier:1.7,sill:.36,head:.84,panes:3,rooms:1,floors:1,panel:.88,post:0,split:.5},brick:{pitch:6.8,pier:1.8,sill:.36,head:.84,panes:3,rooms:1,floors:1,panel:.86,post:0,split:.5}},Strips:{stone:{pitch:3.9,pier:1.95,sill:.34,head:.88,panes:2,rooms:1,floors:1,panel:.43,post:0,split:.5},brick:{pitch:4.1,pier:2,sill:.32,head:.88,panes:2,rooms:1,floors:1,panel:.5,post:0,split:.5}},"Twin strips":{stone:{pitch:6.9,pier:2.9,sill:.3,head:.9,panes:2,rooms:2,floors:1,panel:.42,post:.9,split:.5},brick:{pitch:6.9,pier:2.9,sill:.3,head:.9,panes:2,rooms:2,floors:1,panel:.46,post:.9,split:.5}},"Two stories":{stone:{pitch:4.9,pier:1.6,sill:.24,head:.9,panes:2,rooms:1,floors:2,panel:.3,post:0,split:.5},brick:{pitch:4.9,pier:1.7,sill:.24,head:.9,panes:2,rooms:1,floors:2,panel:.3,post:0,split:.5}},"Wide center":{stone:{pitch:8,pier:1.9,sill:.28,head:.84,panes:4,rooms:1,floors:1,panel:.9,post:.7,split:.24},brick:{pitch:8,pier:1.9,sill:.28,head:.84,panes:4,rooms:1,floors:1,panel:.86,post:.7,split:.24}},"Four panes":{stone:{pitch:8.6,pier:1.7,sill:.3,head:.92,panes:4,rooms:2,floors:1,panel:.26,post:0,split:.5},brick:{pitch:8.6,pier:1.9,sill:.3,head:.92,panes:4,rooms:2,floors:1,panel:.26,post:0,split:.5}},Bands:{glass:{pitch:7.2,pier:.7,sill:.36,head:1,panes:4,rooms:2,floors:1,panel:.62,rib:0},granite:{pitch:7.2,pier:.8,sill:.42,head:1,panes:4,rooms:2,floors:1,panel:1,rib:0}},Ribbons:{glass:{pitch:9,pier:0,sill:.46,head:1,panes:6,rooms:2,floors:1,panel:.12,rib:0},granite:{pitch:6,pier:0,sill:.42,head:1,panes:4,rooms:2,floors:1,panel:1,rib:0}},"Glass grid":{glass:{pitch:4.6,pier:.95,sill:.3,head:1,panes:2,rooms:1,floors:1,panel:0,rib:1}},Fins:{glass:{pitch:3,pier:.8,sill:.14,head:1,panes:1,rooms:1,floors:1,panel:0,rib:.35}},"Stacked glass":{glass:{pitch:4.8,pier:0,sill:.3,head:1,panes:3,rooms:1,floors:3,panel:0,rib:.3},granite:{pitch:4.8,pier:.9,sill:.42,head:1,panes:2,rooms:1,floors:3,panel:1,rib:0}}},KINDS3=Object.keys(DEEP),placeOf2=(front3,material)=>indexOf(fronts,front3)*KINDS3.length+KINDS3.indexOf(material);var places=Object.entries(layouts).flatMap(([front3,by])=>Object.entries(by).map(([material,one2])=>({front:front3,material,place:placeOf2(front3,material),one:one2})));var OLD=0,FIRST2=Math.min(...Object.values(PART)),parts8=(...names)=>names.map(name2=>PART[name2]),isGlass=number3=>number3>=WALL.GLASS,PROGRAMS=[{name:"plain",kinds:[OLD,...parts8("STONE","ROOF","CLOTH","ASHLAR","PRESS","GRILLE","DIAL","WOOD","HATCH")]},{name:"brick",kinds:parts8("BRICK","WALL","TEETH","ARCH","CASING")},{name:"shops",kinds:parts8("SHOP")},{name:"panes",kinds:parts8("GLASS","SMALL_GLASS")},{name:"bays",kinds:parts8("BAY","SMALL")},{name:"stacks",kinds:parts8("STACK","LIME_STACK")},{name:"small stacks",kinds:parts8("SMALL_STACK")},{name:"skyline stone",isSkyline:!0,kinds:Object.values(WALL).filter(number3=>!isGlass(number3))},{name:"skyline glass",isSkyline:!0,kinds:[...Object.values(SKY),...Object.values(WALL).filter(isGlass)]}];function placesOf2(programs,all){let places3=new Map;programs.forEach(({name:name2,kinds},i)=>{for(let kind of kinds){if(places3.has(kind))throw new Error(`face ${kind} is in the program ${name2} and in ${programs[places3.get(kind)].name}`);places3.set(kind,i)}});for(let kind of all)if(!places3.has(kind))throw new Error(`no program draws face ${kind}`);return places3}var PLACES=placesOf2(PROGRAMS,[OLD,...Object.values(PART),...Object.values(SKY),...Object.values(WALL)]);var ASKED={"==":(a,b)=>a===b,">=":(a,b)=>a>=b,">":(a,b)=>a>b},answered=(text,kinds)=>text.replace(/\bpart (==|>=|>) (\d+)\b/g,(question,how,number3)=>{let answers=new Set(kinds.map(kind=>ASKED[how](kind,Number(number3))));return answers.size===1?String([...answers][0]):question});var AWNING={falls:.55,out:.95,hem:.18,stripes:wide2=>Math.max(4,Math.round(wide2/.42))};var SHOP={face:.32,glass:.4,kick:.47,door:2.2,rail:2.55,sign:.8,post:.08,leaf:.95,least:2},TURN=.618,ROOMS=4,SHOP_ROOM=`floor(fract(own * ${TURN}) * ${ROOMS.toFixed(1)})`;var WOOD3={look:look(PART.WOOD)},BOTH2={...WOOD3,isTop:!0,isUnder:!0};var STOCK=`
vec3 stockDye(float k) {
	return k < 0.24 ? vec3(0.21,0.57,0.61) : k < 0.48 ? vec3(0.70,0.22,0.19)
		: k < 0.72 ? vec3(0.83,0.62,0.34) : vec3(0.25,0.34,0.50);
}
vec4 bookStock(float x, float h, vec3 dice, bool standing, bool spread, float soft) {
	vec3 paper = vec3(0.94,0.89,0.76), cover = stockDye(dice.x);
	float d;
	if (standing) {
		float tall = 0.205 + 0.105 * dice.z;
		d = max(abs(x) - 0.032, h - tall);
		float line = min(abs(h - tall + 0.026), abs(h - 0.024));
		cover = mix(cover, vec3(0.95,0.78,0.43), edgeAt(line - 0.006, soft));
		if (abs(x) < 0.023 && abs(h - tall + 0.075) < 0.024) cover *= 1.46;
	} else if (spread) {
		// Open on a stand, with curved fore edges and a shadow at the gutter.
		float u = abs(x) / 0.192, y = h - 0.034 * u * (2.0 - u);
		d = max(abs(x) - 0.192, abs(y - 0.13) - 0.13);
		if (d < -0.012) {
			cover = paper * (0.70 + 0.30 * smoothstep(0.0,0.25,u) - 0.12 * u);
			if (u > 0.16 && u < 0.82 && y > 0.055 && y < 0.195 && fract(y * 46.0) < 0.26) cover *= 0.72;
		}
	} else {
		float layer = floor(h / 0.052), y = fract(h / 0.052);
		float w = 0.127 + 0.034 * fract(dice.x + layer * 0.36);
		d = max(abs(x + 0.018 * sin(layer * 4.0)) - w, h - 0.052 * (2.0 + floor(4.0 * dice.z)));
		cover = stockDye(fract(dice.y + layer * 0.37));
		if (y > 0.19 && y < 0.81 && d < -0.009) cover = paper * 0.83;
	}
	return vec4(cover, d);
}
vec4 breadStock(float x, float h, vec3 dice, bool longLoaf, bool tray, float soft) {
	// Broad, flat bases, a baked edge and a dusting of flour over the crown.
	float w = longLoaf ? 0.29 + 0.042 * dice.x : 0.18 + 0.03 * dice.x;
	float tall = longLoaf ? 0.145 + 0.036 * dice.z : 0.126;
	if (tray) {
		if (h < 0.04) return vec4(vec3(0.42,0.48,0.52) * (h > 0.028 ? 1.55 : 0.76), abs(x) - 0.30);
		h -= 0.04;
		if (abs(x) > 0.28) return vec4(1.0);
		x = mod(x, 0.14) - 0.07;
		w = 0.067;
		tall = 0.098;
	}
	vec2 q = vec2(x / w, (h - 0.026) / (tall - 0.026));
	float d = (length(vec2(longLoaf ? q.x * q.x : q.x, q.y)) - 1.0) * tall;
	vec3 brown = vec3(0.40,0.23,0.14), flour = vec3(0.99,0.91,0.73);
	vec3 crust = mix(brown, flour, (0.54 + 0.33 * dice.y) * smoothstep(0.0,tall,h));
	if (longLoaf) {
		float s = x - (h - 0.092) * 0.65;
		float cut = abs(s - 0.15 * clamp(floor(s / 0.15 + 0.5),-1.0,1.0));
		float score = length(vec2(cut, (h - 0.094) * 0.40)) - 0.022;
		crust = mix(crust, brown, edgeAt(score - 0.006, soft));
		crust = mix(crust, flour, edgeAt(score + 0.002, soft));
	}
	return vec4(crust, d);
}
vec4 candyStock(float x, float h, vec3 dice, bool sticks, float soft) {
	// Rounded shoulders taper to a neck. Clear glass above the fill and a bright lip below it.
	float w = sticks ? 0.112 : 0.135;
	float neck = (sticks ? 0.34 : 0.26) + 0.115 * dice.y;
	float y = h - neck, u = x / w;
	float radius = w * (1.0 - 0.36 * smoothstep(-0.086,-0.01,y) - 0.14 * (1.0 - smoothstep(0.0,0.04,h)));
	float d = max(abs(x) - radius, y);
	vec3 glass = vec3(0.48,0.71,0.80), shine = vec3(0.95,0.99,1.0);
	vec3 tint = dice.x < 0.33 ? vec3(0.98,0.14,0.25) : dice.x < 0.67 ? vec3(0.12,0.75,0.78) : vec3(1.0,0.80,0.19);
	float inside = max(abs(x) - radius + 0.014, max(0.021 - h, y + 0.085 + 0.025 * u * u));
	if (sticks && fract((x - 0.24 * h) / 0.071) < 0.37) tint = vec3(1.0,0.93,0.82);
	vec3 color = mix(glass, tint, edgeAt(inside, soft));
	color *= 1.0 - 0.40 * u * u;
	color = mix(color, shine, 0.74 * edgeAt(abs(x + radius * 0.62) - 0.011, soft));
	if (y >= 0.0) {
		float lid = max(abs(x) - w * 0.84 + 0.58 * y, y - 0.035);
		d = min(lid, length(vec2(x,y - 0.051)) - 0.026);
		color = y < 0.012 ? vec3(0.25,0.34,0.40) : mix(glass, shine, 0.67 - 0.5 * u);
	}
	return vec4(color, d);
}
vec4 clothStock(float x, float h, vec3 dice, bool laundry, bool folded, bool hat) {
	vec3 dye = stockDye(dice.x), linen = vec3(0.91,0.90,0.86);
	float d, side = abs(x);
	if (folded) {
		float pile = 0.074 * (2.0 + floor(4.0 * dice.y));
		float y = h - pile;
		if (hat && y >= 0.0) {
			float brim = max(side - 0.207, y - 0.032);
			d = min(brim, max(side - 0.148 + y * 0.16, y - 0.162));
			if (y > 0.032 && y < 0.076) dye *= 0.35;
		} else {
			float fold = fract(h / 0.074);
			d = max(side - 0.187 + 0.034 * abs(fold - 0.5), y);
			dye = mix(dye, linen, mod(floor(h / 0.074),2.0) < 1.0 ? 0.48 : 0.86);
			dye *= 0.62 + 0.38 * smoothstep(0.0,0.32,fold);
		}
	} else {
		float w = 0.17 + 0.033 * smoothstep(0.42,0.68,h) - 0.18 * smoothstep(0.72,0.83,h);
		d = max(side - w, abs(h - 0.515) - 0.325);
		d = min(d, max(side - 0.017, h - 0.19));
		if (laundry) {
			dye = mix(dye, linen, 0.72);
			if (side < 0.014 || (h > 0.68 && abs(side - (h - 0.68) * 0.8) < 0.03)) dye *= 0.67;
		} else {
			float v = side - (h - 0.44) * 0.32;
			if (v < 0.0) dye = linen;
			else if (v < 0.04) dye *= 0.50;
			if (side < 0.013 && h < 0.46 && h > 0.22 && fract(h * 12.0) < 0.30) dye = vec3(0.95,0.77,0.38);
		}
	}
	return vec4(dye, d);
}
vec4 counterStock(float x, float h, vec3 dice, bool plates) {
	vec3 china = vec3(0.94,0.89,0.74);
	float d = max(abs(x) - 0.205, h - 0.026);
	if (plates) {
		float top = 0.12 + 0.06 * dice.z;
		d = min(d, max(abs(x) - 0.156, max(0.026 - h, h - top)));
		if (h > 0.026) china = h > top - 0.034 || h < 0.055 ? vec3(0.81,0.53,0.28) : vec3(0.55,0.16,0.18);
	} else {
		vec2 handle = vec2(x - 0.12, h - 0.12);
		d = min(d, min(max(abs(x) - 0.11, h - 0.21), abs(length(handle) - 0.062) - 0.016));
		if (abs(h - 0.165) < 0.019) china = stockDye(dice.x);
	}
	return vec4(china, d);
}

vec3 stockAt(vec3 c, vec2 p, float width, float kind, float code, vec3 lamp, float soft, bool shallow) {
	bool variant = mod(code,2.0) > 0.5;
	float building = floor(code / 4.0);
	vec3 seed = vec3(mod(building,997.0),floor(building / 997.0),own);
	vec3 arrangement = hash3(seed);
	bool other = (mod(code,4.0) >= 2.0) != (arrangement.x < 0.5);
	float rim = min(p.x, width - p.x);
	bool shelves = !shallow && (kind == 0.0 || kind == 3.0);
	float rise = kind == 0.0 ? 0.37 : variant ? 0.55 : 0.32;
	float h = p.y - 0.57;
	if (rim <= 0.025) return c;
	if (shelves && rim < 0.065 && h < 2.0 * rise + 0.036) return lamp * vec3(0.43,0.31,0.22);
	if (h < 0.0) return lamp * vec3(0.45,0.29,0.19) * (h > -0.055 ? 1.6 : 0.75);
	bool upper = shelves && h >= rise;
	if (upper) {
		h -= rise + 0.036;
		if (h < 0.0) return lamp * vec3(0.78,0.55,0.32);
	}
	if (h > (shelves ? rise : 0.90)) return c;
	bool tray = other && !upper;
	bool sticks = other && upper;
	float pitch;
	if (kind == 0.0) pitch = other ? (upper ? 0.48 : 0.37) : (upper ? 0.082 : 0.073);
	else if (kind == 1.0) pitch = other ? 0.68 : 0.55;
	else if (kind == 2.0) pitch = other ? 0.54 : 0.46;
	else if (variant) pitch = other ? (sticks ? 0.32 : 0.43) : (upper ? 0.39 : 0.31);
	else pitch = !other ? 0.69 : tray ? 0.64 : 0.45;
	float span = max(0.01,width - (shelves ? 0.13 : 0.05));
	// Let one end of a shelf run short. Keep room for two long loaves where they fit.
	float spare = min(0.19, max(0.0, span - 2.0 * pitch)) * (upper ? arrangement.y : arrangement.z);
	span -= spare;
	float center = width * 0.5 + (upper ? -0.5 : 0.5) * spare;
	float count = max(1.0,floor(span / pitch));
	float slot = (p.x - center) * count / span + count * 0.5;
	if (slot < 0.0 || slot >= count) return c;
	float index = floor(slot), x = (fract(slot) - 0.5) * max(pitch,span / count);
	vec3 dice = hash3(seed + vec3(index * 3.0 + 1.0, upper ? 17.0 : 7.0, other ? 11.0 : 1.0));
	vec4 item;
	if (kind == 0.0) {
		bool spread = upper && (count == 1.0 || mod(index + floor(arrangement.y * 2.0),2.0) == 0.0);
		item = bookStock(x,h,dice,!other,spread,soft);
	} else if (kind == 1.0) item = counterStock(x,h,dice,other);
	else if (kind == 2.0) item = clothStock(x,h,dice,variant,other != variant,!variant && index == floor(arrangement.z * count));
	else if (variant) item = candyStock(x,h,dice,sticks,soft);
	else item = breadStock(x,h,dice,!other,tray,soft);
	float u = fract(slot) - 0.5;
	// Light caught on the case glass and flour keeps their pale colors under warm lamps.
	vec3 light = kind == 3.0 ? mix(lamp, vec3(lamp.r), 0.55) : lamp;
	return mix(c, light * item.rgb * (1.07 - 0.84 * u * u - 0.24 * u), edgeAt(item.a,soft));
}
`;var ROOMS2=`
// what one sees through a lit window: a room as deep as it is wide, a lamp under its ceiling, things along its walls
// someone who stands, seen flat; q: meters from between the feet
vec3 someone(vec3 c, vec2 q, vec3 shirt, vec3 lamp) {
	float side = abs(q.x);
	float legs = step(0.015, side) * step(side, 0.15) * step(0.0, q.y) * step(q.y, 0.85);
	float chest = step(length(max(vec2(side - 0.13, abs(q.y - 1.12) - 0.24), 0.0)), 0.09), head = step(length((q - vec2(0.0, 1.62)) * vec2(1.15, 0.9)), 0.115), hair = head * step(1.64, q.y);
	c = mix(c, lamp * vec3(0.16, 0.20, 0.25), legs);
	c = mix(c, lamp * shirt * 0.8, chest);
	return mix(mix(c, lamp * vec3(0.66, 0.46, 0.35), head), lamp * vec3(0.16, 0.11, 0.09), hair);
}
// a shop's walls, by what it sells: shelves of small goods, a menu over dark boards, clothes on a rail, framed pictures. q: meters along and up
vec3 shopWall(vec3 c, vec2 q, vec3 lamp, float kind) {
	vec3 made = c;
	if (kind == 0.0) {
		float high = 0.42, row = floor(q.y / high), h = fract(q.y / high), post = step(0.05, fract(q.x / 1.1));
		vec2 cell = vec2(floor(q.x * 7.0 + row * 0.37), row);
		vec3 goods = hash3(vec3(cell, own));
		float box = step(0.10, h) * step(h, 0.45 + 0.45 * goods.y) * step(0.14, fract(q.x * 7.0 + row * 0.37)) * step(0.12, goods.z);
		vec3 tint = goods.x < 0.4 ? vec3(0.70, 0.52, 0.36) : goods.x < 0.7 ? vec3(0.36, 0.48, 0.44) : goods.x < 0.88 ? vec3(0.62, 0.34, 0.28) : vec3(0.74, 0.70, 0.60);
		vec3 shelf = mix(lamp * vec3(0.20, 0.16, 0.13), lamp * tint * (0.45 + 0.35 * goods.y), box);
		shelf = mix(lamp * vec3(0.46, 0.34, 0.24), shelf, step(0.10, h) * post);
		if (q.y < 2.52) made = shelf;
	} else if (kind == 1.0) {
		float board = step(abs(fract(q.x / 2.6) - 0.5), 0.40) * step(abs(q.y - 2.15), 0.42);
		float chalk = step(0.45, fract(q.y * 8.0)) * step(hash1(floor(vec2(q.x * 9.0, q.y * 8.0)) + own), 0.62) * step(abs(q.y - 2.15), 0.34) * step(abs(fract(q.x / 2.6) - 0.5), 0.35);
		made = mix(mix(c, lamp * vec3(0.10, 0.14, 0.14), board), lamp * vec3(0.72, 0.70, 0.60), chalk * board);
		if (q.y < 1.25) made = lamp * vec3(0.30, 0.20, 0.15) * (0.8 + 0.2 * step(0.08, fract(q.x * 2.2)));
	} else if (kind == 2.0) {
		float rail = step(abs(q.y - 1.72), 0.02);
		vec3 cloth = hash3(vec3(floor(q.x * 6.0), 2.0, own));
		float hangs = step(q.y, 1.70) * step(0.75 + 0.35 * cloth.y, q.y) * step(abs(fract(q.x * 6.0) - 0.5), 0.40 + 0.08 * (1.70 - q.y)) * step(0.10, fract(q.x / 2.4));
		vec3 tint = cloth.x < 0.3 ? vec3(0.62, 0.34, 0.30) : cloth.x < 0.6 ? vec3(0.28, 0.42, 0.50) : cloth.x < 0.8 ? vec3(0.74, 0.68, 0.56) : vec3(0.30, 0.38, 0.30);
		made = mix(mix(c, lamp * tint * (0.75 + 0.2 * fract(q.x * 12.0)), hangs), lamp * 0.25, rail);
	} else {
	vec2 g = vec2(fract(q.x / 1.5) - 0.5, q.y - 1.95);
	float frame = step(abs(g.x), 0.30) * step(abs(g.y), 0.36), inner = step(abs(g.x), 0.25) * step(abs(g.y), 0.29);
	vec3 seenIn = hash3(vec3(floor(q.x / 1.5), 7.0, own));
	c = q.y < 1.0 ? lamp * vec3(0.36, 0.44, 0.42) : c;
	made = mix(mix(c, lamp * vec3(0.24, 0.17, 0.12), frame), lamp * mix(vec3(0.72, 0.60, 0.44), vec3(0.36, 0.52, 0.54), seenIn.x) * (0.55 + 0.45 * step(g.y, 0.29 * (seenIn.y - 0.5))), inner);
	}
	return made;
}
vec3 roomAt(vec2 f, vec2 size, vec3 way, vec3 luck, vec3 lamp, bool isShop) {
	float kind = isShop ? ${SHOP_ROOM} : 0.0;
	vec3 side = vec3(-out1.z, 0.0, out1.x);
	vec3 d = vec3(dot(way, side) / size.x, way.y / size.y, max(0.02, -dot(way, out1)) / (isShop ? 6.0 : 3.6));
	// a way that is quite level would divide by nothing: a white line at the height of the eye
	d += (step(vec3(0.0), d) * 2.0 - 1.0) * 1e-4;
	vec3 far = (step(vec3(0.0), d) - vec3(f, 0.0)) / d;
	float t = min(min(far.x, far.y), far.z);
	vec3 p = vec3(f, 0.0) + d * t;
	float close = 1.0 - 0.45 * p.z;
	vec3 wall = lamp * (luck.x < 0.5 ? vec3(0.80, 0.74, 0.66) : vec3(0.66, 0.74, 0.72));
	vec3 c;
	if (t == far.y) c = d.y > 0.0 ? lamp * (0.70 + 0.55 * exp(-14.0 * dot(p.xz - 0.5, p.xz - 0.5))) : wall * 0.30;
	else {
		c = wall * (0.44 + 0.42 * p.y) * (t == far.z ? 1.0 : 0.78);
		if (isShop) c = shopWall(c, t == far.z ? vec2(p.x * size.x, p.y * size.y) : vec2(p.z * 6.0 + 3.0, p.y * size.y), lamp, kind);
		else if (t == far.z) { float thing = step(abs(p.x - 0.25 - 0.5 * luck.y), 0.17) * step(p.y, 0.30 + 0.32 * luck.z); c = mix(c, lamp * 0.20, thing); float picture = step(abs(p.x - 0.75 + 0.4 * luck.y), 0.09) * step(abs(p.y - 0.62), 0.07); c = mix(c, lamp * vec3(0.55, 0.42, 0.36), picture); }
	}
	c *= 0.72 + 0.4 * close;
	if (isShop) {
	// what stands in the room: people beyond the counter, the counter, lamps over it, someone who has come in
	float stir = 0.04 * sin(time * 0.7 + luck.x * 40.0);
	vec3 shirt = mix(vec3(0.62, 0.30, 0.24), vec3(0.24, 0.42, 0.46), step(0.5, luck.y)) * (0.7 + 0.6 * luck.z);
	if (kind != 2.0) {
		vec2 q = (f + d.xy * (0.62 / d.z)) * size;
		if (luck.x < 0.75) c = someone(c, q - vec2(size.x * (0.25 + 0.5 * luck.y) + stir, 0.0), vec3(0.82, 0.80, 0.74), lamp);
		q = (f + d.xy * (0.50 / d.z)) * size;
		float top = 1.02, front = step(q.y, top) * step(0.12, q.y);
		vec3 face = kind == 1.0 ? vec3(0.34, 0.22, 0.16) : vec3(0.26, 0.36, 0.36);
		// a glass case with a lit shelf in it, or boards
		if (kind == 3.0) face = mix(face, vec3(0.95, 0.80, 0.55) * (0.55 + 0.45 * step(0.35, hash1(floor(vec2(q.x * 5.0, 3.0)) + own))), step(0.55, q.y) * step(q.y, 0.93) * step(0.06, fract(q.x / 1.2)));
		c = mix(c, lamp * face * (0.55 + 0.35 * q.y), front);
		c = mix(c, lamp * vec3(0.80, 0.74, 0.62), step(top, q.y) * step(q.y, top + 0.06));
		q = (f + d.xy * (0.52 / d.z)) * size;
		vec2 hung = vec2(abs(fract(q.x / 1.3 + luck.z) - 0.5) * 1.3, q.y - 2.35);
		c = mix(c, vec3(0.10, 0.12, 0.13), step(hung.x, 0.012) * step(0.0, hung.y));
		c = mix(c, lamp * 1.25, 1.0 - smoothstep(0.10, 0.13, length(hung)));
	}
	if (luck.z > 0.45) c = someone(c, (f + d.xy * (0.27 / d.z)) * size - vec2(size.x * (0.2 + 0.6 * luck.x) - stir, 0.0), shirt, lamp * 0.8);
	}
	return c;
}

${STOCK}
vec3 showWindow(vec2 f, vec2 size, vec3 way, vec3 luck, vec3 lamp, vec3 glass, float blur) {
	bool shut = seen.y < 0.0;
	float stock = abs(seen.y), kind = ${SHOP_ROOM};
	vec3 shade = shut ? lamp * 0.58 : lamp;
	#ifdef DAYLIGHT
	shade *= 0.72;
	#endif
	bool shallow = stock >= 524288.0;
	if (shallow) stock -= 524288.0;
	vec3 c = shade * (0.43 + 0.33 * f.y);
	if (shallow) c *= vec3(0.97,0.82,0.68) * (0.91 + 0.09 * cos(38.0 * size.x * f.x));
	else if (blur < 0.075) {
		vec3 room = roomAt(f, size, way, vec3(0.94,luck.y,0.2), shade, true);
		c = mix(room, c, smoothstep(0.025,0.075,blur));
	}
	if (stock > 1.0 && blur < 0.12) {
		vec2 slope = vec2(dot(way,vec3(-out1.z,0.0,out1.x)),way.y) / max(0.08,-dot(way,out1));
		vec2 p = f * size + slope * (shallow ? 0.09 : 0.26);
		float soft = clamp(blur * 0.9,0.002,0.05);
		vec3 goods = stockAt(c, p, size.x, kind, stock - 2.0, lamp, soft, shallow);
		c = mix(goods, c, smoothstep(0.045,0.12,blur));
	}
	return c * (0.84 + 0.16 * smoothstep(0.0,0.10,min(f.x,1.0-f.x))) + glass * 0.18;
}
`;import{Vector3 as Vector33,Vector4 as Vector44}from"three";var ROWLOCK={wide:.075,tall:.104,rings:2,joint:.007},ARCH_MORTAR=1.15,ARCH_FAR=1+(ARCH_MORTAR-1)/4,RINGS=ROWLOCK.rings*ROWLOCK.tall+ROWLOCK.joint,HEADS={straight:{of:"stone",foot:null,splay:0,rise:0,thick:null,key:null},splayed:{of:"stone",foot:.06,splay:.25,rise:0,thick:null,key:null},keyed:{of:"stone",foot:.06,splay:.25,rise:0,thick:null,key:{foot:.3,top:.36,above:.035,out:.02}},stoneArch:{of:"stone",foot:.13,splay:0,rise:.09,thick:null,each:3,key:{foot:.24,above:.045,out:.03}},brickKeyArch:{of:"brick",foot:0,splay:0,rise:.09,thick:RINGS,each:3,key:{foot:.2,above:.03,out:.03}},brickArch:{of:"brick",foot:0,splay:0,rise:.08,thick:RINGS,each:3,key:null}};var KINDS_OF_HEAD=Object.keys(HEADS),JOINED=KINDS_OF_HEAD.length,COURSE=8;var UNDER={brick:[.6,.34],stone:[.91,.7]},WOOD_LIGHT=.92,STONE_LIGHT={left:.97,right:1,key:1.04};var float1=value=>value.toFixed(4),row2=(...values)=>`vec4(${values.map(float1).join(", ")})`,FORMS=Object.values(HEADS),OWN4=-1,HEAD_PAINT=`
// of kit-panes.mjs
float edgeAt(float v, float soft);
float between(float v, float a, float b, float soft);
// The head of a painted window: its kind, by its place in HEADS; kJoined: -1 left, 1 right of two windows under one straight head, else 0. kReached: where a look through the wall's plane meets that of the glass, from the middle of the hole's top
int kHead = 0;
float kJoined = 0.0;
// whether the windows of this face were measured, and shaped as fittedBay does it
bool kIsStack = false;
vec2 kReached = vec2(0.0);
// foot, splay, rise, thick; less than 0: the style's own
const vec4 HEAD_FORM[${FORMS.length}] = vec4[${FORMS.length}](${FORMS.map(({foot:foot3,splay,rise,thick:thick2})=>row2(foot3??OWN4,splay,rise,thick2??OWN4)).join(", ")});
// of the key: foot, top, above; 1 where the head is of brick
const vec4 HEAD_KEY[${FORMS.length}] = vec4[${FORMS.length}](${FORMS.map(({key,of})=>row2(key?.foot??0,key?.top??0,key?.above??0,of==="brick"?1:0)).join(", ")});
const vec2 ROWLOCK = vec2(${ROWLOCK.wide}, ${ROWLOCK.tall});
// two rings of bricks on end, each with its own shade, in the mortar and the paint of the wall
vec3 kitRings(vec2 p, vec2 c, vec2 size, vec3 tone) {
	Bond o;
	vec2 b = vec2(atan(c.x, c.y) / size.y + 0.5, (length(c) - size.x) / ROWLOCK.y);
	o.size = vec2(length(c) * size.y, ROWLOCK.y);
	o.dot1 = fwidth(p);
	o.wide = fwidth(b);
	o.near = 1.0 - smoothstep(0.30, 0.85, max(o.wide.x, o.wide.y));
	vec2 ring = vec2(floor(b.x), clamp(floor(b.y), 0.0, ${(ROWLOCK.rings-1).toFixed(1)}));
	o.q = b - ring;
	// each arch has bricks of its own; seen from below only the building tells them apart
	o.id = (abs(out1.y) > 0.5 ? vec2(own, 1.0) : floor((p - c) / BRICK_SIZE + 0.5)) + ring;
	o.h = hash3(vec3(o.id, 3.0));
	// for an arch the mason picks sound, evenly red bricks
	vec4 walls = kMortar;
	kMortar *= vec4(vec3(${ARCH_MORTAR.toFixed(3)}), ${ARCH_FAR.toFixed(4)});
	vec3 bricks = kIsPainted ? kitPaint(p, tone, o) : bareBrick(p, tone * 1.07, o);
	kMortar = walls;
	return bricks;
}
// the wood under an arch, which throws its shade on it
vec3 kitWood(vec2 c, float inner) { return kFrame.rgb * (1.0 - 0.72 * exp(-max(inner - length(c), 0.0) / 0.045)); }
// plain painted wood in the color of the building's window frames. c, inner: as above
vec3 kitCasing(vec2 p, vec2 c, float inner, vec3 tone) {
	float streak = cloudAt(p / vec2(0.16, 0.008) + 5.0);
	return kitWood(c, inner) * tone * (1.0 + (0.05 + 0.22 * kRail.z) * (streak - 0.5));
}
bool kitIsCurved() { return HEAD_FORM[kHead].z > 0.0; }
// how far a dot lies from the middle of a window, or outward from that of its half of a pair
float kitAcross(float x) { return kJoined == 0.0 ? abs(x) : x * kJoined; }
// radius of a curved underside and the height of its middle over the hole's top, as formOf has them
vec2 kitArc(float wide) {
	float rise = HEAD_FORM[kHead].z * wide, inner = (0.25 * wide * wide + rise * rise) / (2.0 * rise);
	return vec2(inner, rise - inner);
}
// What one sees between the level top of a window and the curve over it. m: where the look meets the wall, to: where it meets the glass, both from the middle of the hole's top
vec3 kitUnder(vec2 m, vec2 to, float wide) {
	vec2 arc = kitArc(wide), c = to - vec2(0.0, arc.y);
	if (length(c) <= arc.x) return kitWood(c, arc.x) * ${float1(WOOD_LIGHT)};
	float high = arc.y + sqrt(max(0.0, arc.x * arc.x - m.x * m.x)), q = clamp((high - m.y) / max(1e-4, to.y - m.y), 0.0, 1.0);
	return HEAD_KEY[kHead].w > 0.5 ? toned.rgb * mix(${UNDER.brick.map(float1).join(", ")}, q) : kStone.rgb * mix(${UNDER.stone.map(float1).join(", ")}, q);
}
// A head painted on the wall's plane, in the shape formOf builds it. m: from the middle of the hole's top, half1: half the window, high: the style's lintel, bearing: the style's foot, wall, stone: their colors at this dot
vec3 kitHead(vec2 m, vec2 p, vec2 dot1, float half1, float high, float bearing, vec3 wall, vec3 stone) {
	vec4 form = HEAD_FORM[kHead], key = HEAD_KEY[kHead];
	vec2 soft = max(vec2(0.005), dot1 * 0.6);
	float x = abs(m.x), foot = half1 + (form.x < 0.0 ? bearing : form.x), tall = form.w < 0.0 ? high : form.w, low = tall - key.z;
	// how much of this dot the head is and its key is; fromKey: how far beside the key it lies, m
	float is, isKey, fromKey;
	vec3 side = stone * (key.x > 0.0 && m.x < 0.0 ? ${float1(STONE_LIGHT.left)} : ${float1(STONE_LIGHT.right)});
	if (form.z > 0.0) {
		vec2 arc = kitArc(2.0 * half1), c = m - vec2(0.0, arc.y);
		float r = length(c), angle = atan(x, c.y), last = atan(foot, -arc.y), up = dot(abs(c), soft) / r, along = dot(abs(c.yx), soft) / r;
		float count = 2.0 * floor((2.0 * last * (arc.x + ROWLOCK.y) / ROWLOCK.x - 1.0) * 0.5 + 0.5) + 1.0, brick = 2.0 * (last - ${float1(ROWLOCK.joint)} / arc.x) / count;
		float keyed = key.x * half1 / arc.x;
		if (key.w > 0.5) {
			keyed = (floor(keyed / brick) + 0.5) * brick;
			side = kitRings(p, c, vec2(arc.x, brick), toned.rgb);
		}
		fromKey = (angle - keyed) * r;
		is = between(r, arc.x, arc.x + tall, up) * (1.0 - smoothstep(-along, along, (angle - last) * r)) * smoothstep(-soft.y, soft.y, m.y);
		isKey = between(r, arc.x, arc.x + tall + key.z, up) * (1.0 - smoothstep(-along, along, fromKey));
		wall = mix(wall, kitUnder(m, kReached, 2.0 * half1), step(-soft.y, m.y) * step(x, half1) * (1.0 - smoothstep(-up, up, r - arc.x)));
	} else {
		fromKey = x - mix(key.x, key.y, m.y / tall) * half1;
		is = between(m.y, 0.0, low, soft.y) * (1.0 - smoothstep(-soft.x, soft.x, x - foot - form.y * m.y));
		isKey = between(m.y, 0.0, tall, soft.y) * (1.0 - smoothstep(-soft.x, soft.x, fromKey));
	}
	if (key.x == 0.0) return mix(wall, side, is);
	// the fine dark joint beside a key, as jointed asks for it near by
	float fine = max(0.002, dot1.x);
	if (key.w < 0.5) side *= 1.0 - 0.25 * edgeAt(0.5 * abs(fromKey) - 0.005, fine);
	return mix(mix(wall, side, is), stone * ${float1(STONE_LIGHT.key)} * (1.0 - 0.25 * edgeAt(abs(fromKey) - 0.005, fine)), isKey);
}
`;var TEETH={from:.14,step:.17,every:.46,wide:.23},TEETH_HIGH=TEETH.from+2*TEETH.step;var HEAD_STEP=2**20,CELL_STEP=1024;var number=value=>value.toFixed(4),PANES=`// how much of a sharp shade edge at 0 lies on this dot: 1 where v is less
float edgeAt(float v, float soft) { return 1.0 - smoothstep(-soft, soft, v); }
// the window of a bay that is painted on, in meters as m below: its left and lower, its right and upper edge
vec4 kitWindow(vec2 size) {
	return size.xyxy * vec4(kHole.x - 0.5, kHole.y, 0.5 - kHole.x, kHole.z);
}
// A window painted on the wall's own plane, seen as deep as it is. m: where the look meets the wall, dot1: how much of m one dot takes. Gives where it meets the glass; is: how much of this dot is a side of the hole instead, c1 and n1: that side's color and which way it looks.
// brick: the wall's color there. Nothing here may ask how fast a value changes: next to an edge the neighbor dot has gone another way, and speckles would show
vec2 kitHole(vec2 m, vec4 hole, float depth, vec3 way, vec2 dot1, vec3 brick, out float is, out vec3 c1, out vec3 n1) {
	vec3 along = vec3(-out1.z, 0.0, out1.x);
	vec2 slope = vec2(dot(way, along), way.y) / max(0.05, -dot(way, out1));
	slope += (step(vec2(0.0), slope) * 2.0 - 1.0) * 1e-4;
	vec2 to = m + slope * depth, soft = max(dot1, vec2(0.004)) * 0.5, past = smoothstep(-soft, soft, max(hole.xy - to, to - hole.zw));
	is = max(past.x, past.y);
	kReached = to - vec2(0.0, hole.w);
	vec2 t = (mix(hole.xy, hole.zw, step(vec2(0.0), slope)) - m) / (slope * depth);
	float q = clamp(min(t.x, t.y), 0.0, 1.0);
	bool isSide = t.x < t.y;
	// a dot wider than the hole is deep lies on the edge it is nearest to, however one looks
	if (kIsStack && min(past.x, past.y) < 0.5) isSide = past.x > past.y;
	if (isSide) {
		bool isLit = (slope.x < 0.0) == (dot(along.xz, keyLight.xz) > 0.0);
		n1 = slope.x < 0.0 ? along : -along;
		c1 = brick * (isLit ? mix(0.95, 0.62, q) : mix(0.60, 0.34, q));
	} else if (slope.y > 0.0) { n1 = vec3(0.0, -1.0, 0.0); c1 = kStone.rgb * mix(0.62, 0.34, q); }
	else { n1 = vec3(0.0, 1.0, 0.0); c1 = kStone.rgb * 1.12; }
	// under a curve no level stone closes the hole: over its top one sees the wood, or the curve's own underside
	if (kitIsCurved() && slope.y > 0.0 && past.x < 0.5 && past.y > 0.0) {
		n1 = out1;
		c1 = kitUnder(m - vec2(0.0, hole.w), kReached, 2.0 * hole.z);
	}
	return clamp(to, hole.xy, hole.zw);
}
// how much of a dot lies between a and b, soft at both ends
float between(float v, float a, float b, float soft) { return smoothstep(a - soft, a + soft, v) * (1.0 - smoothstep(b - soft, b + soft, v)); }
// which side of a bay the key light comes from, and how flat it falls on this wall
vec2 kitKey() { float sun = dot(vec2(-out1.z, out1.x), keyLight.xz); return vec2(sun < 0.0 ? -1.0 : 1.0, clamp(abs(sun) * 1.3, 0.55, 1.0)); }
// The glass lies deep: the lintel's shade falls over its head, the wall's over one side. Gives how much light is left
float kitGlass(vec2 m, vec2 size, vec2 soft) {
	vec2 key = kitKey();
	return 1.0 - 0.72 * max(edgeAt(size.y * kHole.z - m.y - (kDeep.y + 0.12), soft.y), edgeAt(size.x * (0.5 - kHole.x) - m.x * key.x - kDeep.y * key.y, soft.x));
}
// a wall with a small window in the bay, its stones over and under it. isShut: it is bricked up; g: where one looks at the glass, deep: how much light that has
vec3 kitSmall(vec2 m, vec2 g, vec2 size, vec2 p, vec2 dot1, vec3 brick, vec3 stone, bool isShut, out float deep) {
	vec4 hole = kitWindow(size);
	vec2 soft = max(dot1, vec2(0.01)) * 0.6;
	float half1 = hole.z, x = kitAcross(m.x);
	deep = kitGlass(g, size, max(vec2(0.02), dot1 * 0.7));
	vec3 c = brick;
	if (isShut) c *= mix(1.0, 1.06 * mix(0.92, 0.58, clamp((m.y - hole.y) / (hole.w - hole.y), 0.0, 1.0)), between(m.x, -half1, half1, soft.x) * between(m.y, hole.y, hole.w, soft.y));
	float lintel = kHead == 0 ? (1.0 - smoothstep(-soft.x, soft.x, x - half1 - kOver.x)) * between(m.y, hole.w, hole.w + kDeep.z, soft.y) : 0.0;
	c = mix(c, stone, max(lintel, (1.0 - smoothstep(-soft.x, soft.x, x - half1 - kOver.y)) * between(m.y, hole.y - kDeep.w, hole.y, soft.y)));
	return kHead == 0 ? c : kitHead(m - vec2(0.0, hole.w), p, dot1, half1, kDeep.z, kOver.x, c, stone);
}
// the row of teeth, two steps each, dark between them under the edge they carry. m: as below, but up from where the row's wall begins
vec3 kitTeeth(vec2 m, vec2 size, vec2 p, vec3 tone) {
	vec3 c = kitBrick(p, tone);
	float inner = size.x * (0.5 - kHole.w), every = 2.0 * inner / max(1.0, floor(2.0 * inner / ${number(TEETH.every)} + 0.5)), soft = max(fwidth(m.x), 0.004);
	if (abs(m.x) > inner) return c;
	float up = m.y - ${number(TEETH.from)}, half1 = ${number(TEETH.wide/2)} * (up < ${number(TEETH.step)} ? 0.8 : 1.0), x = abs(mod(m.x + inner, every) - every * 0.5);
	float is = mix(clamp((half1 - x) / soft + 0.5, 0.0, 1.0), 2.0 * half1 / every, smoothstep(0.3, 0.7, soft / every)) * smoothstep(-0.5 * soft, 0.5 * soft, up);
	return c * mix(mix(1.0, 0.22, clamp(m.y / ${number(TEETH_HIGH)}, 0.0, 1.0)), 1.2, is);
}
// where the stones over and under a window reach, x: from the middle of the bay: all of the wall between two piers, or only so far as the style says. A course runs on to the corners
float kitReach(float x, float wide, float soft, float extra) {
	if (kIsCourse) return 1.0;
	float reach = wide * (0.5 - kStone.w) + extra;
	// a stone over two windows runs on to the other one
	if (kJoined != 0.0) return 1.0 - smoothstep(reach - soft, reach + soft, x * kJoined);
	return between(x, -reach, reach, soft);
}
// The wall of a bay between its piers, c: its brick. m: meters from the middle of the bay and up from its floor, size: the bay's; deep: how much light its place leaves it
vec3 kitWall(vec2 m, vec2 size, vec2 p, vec3 c, vec2 soft1, out float deep) {
	vec2 key = kitKey();
	float inner = size.x * (0.5 - kHole.w), slant = key.y, across = m.x * key.x, soft = soft1.x, high = soft1.y;
	float low = size.y * kHole.y, top = size.y * kHole.z, half1 = size.x * (0.5 - kHole.x), under = low - kDeep.w;
	float gone = under - m.y, over = m.y - top - kDeep.z, room = inner - abs(m.x);
	// runs of white and of soot down from the sill, most at its ends
	mat2 grad = slopes(p), acrossWall = slopes(vec2(p.x, 0.0));
	if (gone > 0.0 && kRunoff < 1.0) {
		// Give each opening its own chance of a stain. Fade into the brick before the strip ends.
		float wet = smoothstep(0.62, 0.92, hash1(floor(bay) + own));
		float streak = detailAt(p, grad, vec2(0.065, 0.47), vec2(19.0));
		c *= 1.0 - kRunoff * wet * smoothstep(0.34, 0.78, streak) * (1.0 - smoothstep(0.0, kProfile.w, gone)) * kitReach(m.x, size.x, soft, kPanes.w);
	} else if (gone > 0.0) {
		float offsetX = (abs(m.x) - half1 * 0.62) / 0.30, ends = exp(-offsetX * offsetX);
		float fine1 = detailAt(p, grad, vec2(0.021, 1.4), vec2(7.0)), wide1 = detailAt(p, grad, vec2(0.30, 3.0), vec2(3.0));
		// each run has its own length, and catches on the bricks
		float lot = detailAt(vec2(p.x, 0.5), acrossWall, vec2(0.13, 1.0), vec2(3.0));
		float long1 = 0.10 + 0.85 * detailAt(vec2(p.x, 4.5), acrossWall, vec2(0.030, 1.0), vec2(61.0)) * lot;
		float holds = 0.45 + 0.55 * smoothstep(0.36, 0.56, detailAt(p, grad, vec2(0.035, 0.045), vec2(29.0)));
		c *= 1.0 - 0.30 * smoothstep(0.50, 0.85, wide1) * exp(-gone * 1.2);
		c = mix(c, vec3(0.74, 0.71, 0.68), min(1.0, ends * 1.3) * smoothstep(0.47, 0.60, fine1) * (1.0 - smoothstep(long1 * 0.35, long1, gone)) * holds * 0.95);
	}
	bool hasPiers = kDeep.x > 0.0;
	float sill = kitReach(m.x, size.x, soft, kPanes.w), lintel = kIsStack ? 0.0 : kitReach(m.x, size.x, soft, 0.0);
	float shade = max(gone > 0.0 ? edgeAt(gone - kProfile.w, high) * sill : 0.0, hasPiers ? edgeAt(inner - across - kDeep.x * slant, soft) : 0.0);
	if (gone > 0.0 && kRunoff < 1.0) shade *= 0.45 * (1.0 - smoothstep(0.0, kProfile.w, gone));
	deep = (1.0 - 0.52 * shade) * (hasPiers ? 1.0 - 0.30 * exp(-room / 0.16) : 1.0) * (over > 0.0 ? 1.0 - 0.22 * lintel * exp(-over / 0.14) : 1.0);
	return c;
}
// A part of a shaped bay: its wall or its glass
vec3 kitBay(bool glassFace, vec2 m, vec2 size, vec2 p, vec3 tone, out float deep) {
	vec2 soft = max(vec2(0.02), fwidth(m) * 0.7);
	if (glassFace) { deep = kitGlass(m, size, soft); return tone * 0.4; }
	return kitWall(m, size, p, kitBrick(p, tone), soft, deep);
}
// A whole bay painted on one plane: piers, wall, stones, and the bricks of a window that is shut. Its shade is in the color it gives; deep: the light left for the glass, g: where one looks at that
vec3 kitPainted(vec2 m, vec2 g, vec2 size, vec2 p, vec2 dot1, vec3 brick, vec3 stone, bool isShut, out float deep) {
	vec2 soft = max(vec2(0.02), dot1 * 0.7), thin = max(vec2(0.005), dot1 * 0.6);
	float inner = size.x * (0.5 - kHole.w), low = size.y * kHole.y, top = size.y * kHole.z, half1 = size.x * (0.5 - kHole.x), light, isIn = kHole.w > 0.0 ? between(m.x, -inner, inner, thin.x) : 1.0;
	vec3 wall = kitWall(m, size, p, brick, soft, light);
	wall *= light;
	deep = kitGlass(g, size, soft);
	if (isShut) wall = mix(wall, brick * 1.06 * mix(0.92, 0.58, clamp((m.y - low) / (top - low), 0.0, 1.0)), between(m.x, -half1, half1, thin.x) * between(m.y, low, top, thin.y));
	float lintel = kHead == 0 ? kitReach(m.x, size.x, thin.x, 0.0) * between(m.y, top, top + kDeep.z, thin.y) : 0.0;
	float sill = kitReach(m.x, size.x, thin.x, kPanes.w) * between(m.y, low - kDeep.w, low, thin.y);
	vec3 c = mix(mix(brick, wall, isIn), stone, max(lintel, sill));
	return kHead == 0 ? c : kitHead(m - vec2(0.0, top), p, dot1, half1, kDeep.z, size.x * (kHole.x - kStone.w), c, stone);
}
// What one sees through a dark window; a workroom has beams and a column. m: as above; way: how one looks; deep: the glass's own share of light; lamps: what the street gives
vec3 kitRoom(vec2 m, vec2 size, vec3 way, vec2 cell, vec3 luck, float deep, vec3 lamps, bool visible) {
	vec3 d = vec3(dot(way, vec3(-out1.z, 0.0, out1.x)), way.y, max(0.05, -dot(way, out1)));
	vec2 slope = d.xy / d.z;
	float top = size.y - 0.35, back = 6.0, far = back, post = 2.4 * fract(luck.y * 7.3) - 1.2;
	// Measure the shelf, sky and cloth before nearby dots choose a different room or skip it.
	vec2 w = m + slope * back + vec2(luck.z * 3.0, 0.0), book = floor(w / vec2(0.07, 0.44));
	vec2 pane = floor((m / size + vec2(0.5 - kHole.x, -kHole.y)) / vec2(1.0 - 2.0 * kHole.x, kHole.z - kHole.y) * kPanes.xy);
	vec3 hung = hash3(vec3(pane + cell * 7.0, own + 2.0)) - 0.5;
	vec2 sky = (m + slope * vec2(-2.4, 2.4) + hung.xy * 0.9) / vec2(1.9, 0.62) + luck.xy * 40.0;
	vec2 q = m + slope * 0.16;
	float rise = (m.y / size.y - kHole.y) / (kHole.z - kHole.y);
	float low = size.y * kHole.y, in1 = size.x * (0.5 - kHole.x) - abs(q.x), wide = 0.44 + 0.22 * luck.z;
	float down = clamp(rise, 0.0, 1.0), t = in1 / (wide * (0.94 + 0.08 * (1.0 - down))) * 4.0;
	t += 1.15 * (cloudAt(vec2(t * 0.8, q.y / 3.6) + own) - 0.5) + 0.05 * sin(q.y * 1.7);
	vec2 folds = vec2(floor(t) * 3.0 + 0.5, q.y), weave = vec2(t * 3.0, q.y);
	mat2 bookGrad = slopes(book), skyGrad = slopes(sky), foldGrad = slopes(folds), weaveGrad = slopes(weave);
	if (!visible) return vec3(0.0);
	vec3 c = vec3(0.105, 0.108, 0.110);
	// the ceiling with its beams, or the floor, or the wall at the back with shelves on it
	if (slope.y > 0.0 && (top - m.y) / slope.y < back) {
		far = (top - m.y) / slope.y;
		float beamX = m.x + slope.x * far;
		float beam = smoothstep(0.33, 0.38, abs(fract(far / 1.6 + luck.x) - 0.5)), girder = 1.0 - smoothstep(0.12, 0.15, abs(beamX - post));
		c = mix(vec3(0.066, 0.065, 0.064), vec3(0.112, 0.096, 0.080), max(beam * 0.75, girder) * kPanes.z);
	} else if (slope.y < 0.0 && -m.y / slope.y < back) { far = -m.y / slope.y; c = vec3(0.095, 0.080, 0.068); }
	else {
		vec2 g = vec2(fract(w.x / 1.15) * 1.15, fract(w.y / 0.44) * 0.44);
		vec3 h = hash3(vec3(book, own + 1.0));
		float wood = max(step(g.x, 0.07), step(g.y, 0.045)), has = step(g.y, 0.20 + 0.16 * h.y) * step(0.25, detailAt(book, bookGrad, vec2(4.0, 1.0), vec2(9.0))) * step(w.y, 2.5);
		c = mix(vec3(0.050, 0.052, 0.055), mix(vec3(0.115, 0.085, 0.065), vec3(0.090, 0.095, 0.095), h.x) * (0.7 + 0.5 * h.z), has);
		c = mix(c, vec3(0.125, 0.100, 0.080), wood * step(w.y, 2.7));
	}
	c *= 1.15 - 0.10 * far;
	// a round column that carries the girder
	float z = 1.9, x = m.x + slope.x * z - post, y = m.y + slope.y * z, r = 0.14 + 0.13 * smoothstep(top - 0.55, top - 0.30, y);
	if (kPanes.z > 0.5 && abs(x) < r && y < top && z < far) c = vec3(0.150, 0.150, 0.148) * (0.35 + 0.75 * sqrt(1.0 - x * x / (r * r))) * (x < 0.0 ? 1.0 : 1.0 - 0.45 * x / r);
	float cloud = detailAt(sky, skyGrad, vec2(1.0), vec2(0.0));
	c += vec3(0.092, 0.106, 0.120) * (0.16 + 1.5 * smoothstep(0.35, 0.80, cloud)) * (0.30 + 0.70 * smoothstep(0.25, 1.0, rise)) * (1.0 + 0.7 * hung.z) * (0.45 + 0.55 * deep);
	// curtains hang behind the glass, in folds, with a hem over the sill
	if (luck.y < 0.62) {
		float loose = detailAt(folds, foldGrad, vec2(1.0, 1.6), vec2(17.0));
		float f = fract(t), fold = smoothstep(0.0, 0.34, f) * (1.0 - smoothstep(0.52, 1.0, f)), hem = low - 0.03 + 0.030 * fold;
		float is = (1.0 - smoothstep(3.96, 4.04, t)) * smoothstep(hem, hem + 0.012, q.y);
		vec3 cloth = vec3(0.480, 0.468, 0.445) * (0.62 + 0.42 * mix(0.35, 1.0, loose) * (fold - 0.2) + 0.14 * detailAt(weave, weaveGrad, vec2(1.0, 1.1), vec2(0.0)) + 0.10 * smoothstep(0.30, 0.42, f) * (1.0 - smoothstep(0.42, 0.60, f)));
		cloth *= 1.0 - 0.25 * (1.0 - smoothstep(0.004, 0.012, abs(q.y - hem - 0.13)));
		// the lintel's shade bends over the folds, and a wall's lies softly beside it
		float shade = 1.0 - smoothstep(-0.10, 0.16, size.y * kHole.z - q.y - 0.36 - 0.10 * fold);
		cloth *= (1.0 - 0.58 * shade) * (0.72 + 0.28 * smoothstep(0.0, 0.25, in1)) * (1.0 + lamps);
		c = mix(c, cloth, is * 0.92);
	} else if (luck.y > 0.80) {
		// a blind let down some of the way
		float end = mix(low, size.y * kHole.z, 1.0 - 0.7 * luck.z), slat = fract(q.y / 0.055);
		vec3 cloth = vec3(0.270, 0.270, 0.258) * (0.62 + 0.55 * smoothstep(0.05, 0.75, slat)) * (0.55 + 0.45 * deep) * (1.0 + lamps);
		c = mix(c, cloth, step(end, q.y) * 0.92);
		c = mix(c, vec3(0.20), step(abs(q.y - end), 0.018));
	}
	return c;
}
// Bars and frame of a window: rgb their color, a how much of this dot they are. glassy: what shade they throw on the panes
vec4 kitBars(vec2 m, vec2 size, out float glassy) {
	vec2 low = vec2(-size.x * (0.5 - kHole.x), size.y * kHole.y), high = vec2(-low.x, size.y * kHole.z), pane = (high - low) / kPanes.xy;
	vec2 q = (m - low) / pane, off = (fract(q + 0.5) - 0.5) * pane, soft = max(fwidth(m), vec2(0.002)), rim = min(m - low, high - m), isRim = step(rim, pane * 0.5);
	vec2 half1 = mix(vec2(kProfile.x), vec2(kProfile.y), isRim), is = 1.0 - smoothstep(half1 - soft * 0.5, half1 + soft * 0.5, abs(off));
	// thinner than a dot they hide no more than their share
	is *= min(vec2(1.0), half1 * 2.4 / soft);
	float close = 1.0 - smoothstep(0.006, 0.022, max(soft.x, soft.y));
	glassy = 1.0 - 0.55 * close * max(1.0 - smoothstep(half1.y, half1.y + 0.030, off.y < 0.0 ? -off.y : 1.0), 1.0 - smoothstep(half1.x, half1.x + 0.022, off.x > 0.0 ? off.x : 1.0));
	// an upright bar lies over the level ones, the frame over both
	bool isUpright = is.x >= is.y;
	float a = isUpright ? -off.x : off.y, h = isUpright ? half1.x : half1.y;
	// its face lies between a lit edge and a dark one; the frame has a step in it
	float light = 1.0 + close * (0.85 * smoothstep(h - 0.013, h - 0.008, a) - 0.62 * smoothstep(h - 0.012, h - 0.007, -a));
	if (h > 0.05) light *= 1.0 - close * (0.50 * (1.0 - smoothstep(0.003, 0.007, abs(abs(a) - 0.055))) - 0.14 * step(0.058, abs(a)));
	// a rivet on every crossing
	vec2 r = off - isRim * vec2(m.x < 0.0 ? 0.030 : -0.030, m.y < (low.y + high.y) * 0.5 ? 0.030 : -0.030);
	float knob = length(r), on = close * (1.0 - smoothstep(0.012, 0.016, knob));
	if (kProfile.z > 0.5) light = mix(light * (1.0 - 0.5 * close * (1.0 - smoothstep(0.014, 0.024, length(r + vec2(-0.004, 0.005))))), 1.15 + 45.0 * (r.y - r.x), on);
	float rust = smoothstep(0.60, 0.74, cloudAt(m / vec2(0.045, 0.034) + own)) * 0.75 + 0.25 * smoothstep(0.62, 0.78, cloudAt(m / 0.014 + 5.0));
	vec3 steel = mix(kFrame.rgb, vec3(0.330, 0.205, 0.135), rust * kFrame.a) * (0.85 + 0.30 * cloudAt(m / 0.02 + 9.0));
	return vec4(steel * max(0.1, light), max(is.x, is.y));
}
// A measured stack starts at its first sill. A negative rise marks a single short opening.
// Two adjacent stacks at one bay pitch share a face. Keep the room numbers of shaped glass.
void kitStack(vec2 spot, vec2 code, out vec2 cell, out vec2 size, out vec2 local) {
	float key = floor(abs(code.x) + 0.5), count = mod(key, 8.0), stride = mod(floor(key / 8.0), 8.0);
	float rise = abs(code.y), pitch = kStack.y;
	float i = clamp(1.0 + floor((spot.y - rise + 0.48) / pitch), 0.0, count - 1.0);
	float sill = i < 0.5 ? 0.0 : rise + (i - 1.0) * pitch;
	float halfBay = code.x < 0.0 ? step(0.0, spot.x) : 0.0;
	float center = code.x < 0.0 ? (halfBay - 0.5) * kStack.x : 0.0;
	kIsStack = true;
	kHead = int(key / ${number(HEAD_STEP)});
	kIsCourse = kHead >= ${COURSE};
	if (kIsCourse) kHead -= ${COURSE};
	if (kHead == ${JOINED}) {
		kHead = 0;
		kJoined = halfBay * 2.0 - 1.0;
	}
	cell = vec2(mod(floor(key / ${number(CELL_STEP)}), ${number(HEAD_STEP/CELL_STEP)}) + halfBay, mod(floor(key / 64.0), 16.0) + i * stride);
	size = vec2(kStack.x, code.y < 0.0 ? rise / (kHole.z - kHole.y) : pitch);
	local = (spot - vec2(center, sill)) / size + vec2(0.5, kHole.y);
}
// Place the rail in the opening, including a short pane above a door.
vec3 kitLanding(vec2 m, vec2 size, vec3 way, float deep, float blur) {
	vec2 ray = vec2(dot(way, vec3(-out1.z, 0.0, out1.x)), way.y) / max(0.12, -dot(way, out1));
	vec2 q = m + ray * 0.38;
	float height = size.y * (kHole.z - kHole.y), sill = size.y * kHole.y;
	float rail = q.y - sill - 0.52 * height - q.x * min(0.72, height * 0.63);
	float soft = max(0.008, blur), post = abs(fract(q.x / 0.145) - 0.5) * 0.145;
	float iron = max(between(rail, -0.031, 0.031, soft), edgeAt(rail + 0.02, soft) * edgeAt(post - 0.012, soft));
	#ifdef DAYLIGHT
		float sky = smoothstep(sill, sill + height, m.y);
		vec3 light = mix(vec3(0.218, 0.226, 0.231), vec3(0.41, 0.375, 0.337), sky);
		light += vec3(0.06, 0.08, 0.10) * cloudAt(at.xy * 1.55 + own);
	#else
		vec3 light = mix(vec3(0.39, 0.26, 0.16), vec3(0.86, 0.68, 0.44), smoothstep(0.25, size.y, m.y));
	#endif
	return light * (1.0 - 0.68 * iron) * (0.84 + 0.16 * deep);
}
// Pressed panels between brackets. The rolled molding catches light along its upper edge.
vec3 kitPress(vec2 uv, vec2 size, vec3 color) {
	vec2 m = vec2(fract(uv.x), uv.y) * size;
	float x = m.x - 0.5 * size.x, y = m.y, soft = max(0.001, fwidth(uv.x) * size.x);
	float edge = min(min(m.x, size.x - m.x) - 0.14, min(y, size.y - y) - 0.027);
	float ridge = between(edge, 0.0, 0.011, soft) - between(edge, 0.012, 0.023, soft);
	vec2 fan = vec2(x, y - 0.055);
	float arc = length(fan), ray = cos(atan(fan.y, fan.x + 0.00001) * 14.0);
	float relief = between(arc, 0.023, 0.15, soft) * smoothstep(0.0, 0.018, fan.y) * ray;
	float tooth = step(0.33, fract(m.x / 0.115)) * smoothstep(size.y - 0.058, size.y - 0.047, y);
	return color * (0.67 + 0.40 * (1.0 - uv.y) + (0.42 * ridge + 0.32 * relief + 0.54 * tooth) * (1.0 - smoothstep(0.02, 0.06, soft)));
}
// Look through the closed lid at a vertical ladder just inside the pull side.
vec3 kitHatch(vec2 uv, vec2 size, vec3 glass) {
	vec3 ray = at - cameraPosition;
	// The lid turns with the lot. Convert the view slope to meters along and across it.
	vec2 slope = slopes(uv) * inverse(slopes(at.xz)) * ray.xz / max(0.01, -ray.y);
	float across = 0.5 * size.y - 0.17 - uv.y;
	float down = across / max(abs(slope.y), 0.001) * sign(slope.y);
	float x = abs(uv.x + slope.x * down);
	float rail = abs(x - 0.23) - 0.024;
	float rung = max(x - 0.23, abs(fract(down / 0.28) - 0.5) * 0.28 - 0.021);
	float soft = max(0.002, fwidth(uv.x));
	float iron = edgeAt(min(rail, rung), soft) * between(down, 0.06, 3.3, soft);
	vec3 well = mix(vec3(0.021, 0.033, 0.038), vec3(0.61, 0.59, 0.49), iron * exp(-0.65 * max(0.0, down)));
	return mix(well, glass, 0.21 + 0.62 * smoothstep(0.9, 3.0, length(slope)));
}
// Local face coordinates on fittings. Repeated small features share a single surface.
vec3 kitFinish(int part, vec2 p, vec2 uv, vec2 size, vec3 color) {
	vec3 result = color;
	vec2 q = fract(uv) - 0.5;
	float soft = max(0.002, fwidth(uv.x));
	if (part == ${PART.HATCH} && out1.y > 0.5) {
		result = kitHatch(uv, size, color);
	} else if (part == ${PART.ASHLAR}) {
		result = kitDressed(p, color);
		if (size.x > 0.0) {
			vec2 tile = fract(uv) * size;
			float joint = min(min(tile.x, size.x - tile.x), min(tile.y, size.y - tile.y));
			result *= 1.0 - 0.25 * edgeAt(joint - 0.005, max(0.002, fwidth(p.x)));
		}
	} else if (part == ${PART.WOOD}) {
		float grain = cloudAt(p / vec2(0.013, 0.24) + 9.0);
		result = color * (0.75 + 0.39 * grain + 0.13 * cloudAt(p / 0.008));
	} else if (part == ${PART.PRESS}) {
		if (size.y == 0.0) {
			float x = abs(q.x);
			float rib = between(x, 0.25, 0.36, soft) - between(x, 0.12, 0.24, soft);
			result = color * (1.06 + 0.46 * rib);
		} else result = kitPress(uv, size, color) * (0.9 + 0.2 * cloudAt(p / 0.02));
	} else if (part == ${PART.GRILLE}) {
		float rim = max(abs(q.x), abs(q.y)), slat = fract(uv.y * 9.0);
		float grate = 0.25 + 0.46 * smoothstep(0.1, 0.92, slat) + 0.23 * step(0.92, fract(q.x * 5.0));
		result = color * mix(1.0, grate, edgeAt(rim - 0.405, soft));
	} else if (part == ${PART.DIAL}) {
		// An enameled dial inside a metal bezel, with a dark register.
		vec2 d = q * size;
		float r = length(d), blur = soft * size.x;
		float rim = edgeAt(max(abs(q.x), abs(q.y)) - 0.475, soft);
		vec3 c = color * (0.55 + 0.45 * rim);
		c *= 1.0 - 0.68 * edgeAt(length(d + vec2(0.008, 0.025)) - 0.152, blur);
		c = mix(c, color * (1.05 + d.y * 3.0), edgeAt(r - 0.146, blur));
		c = mix(c, color * 0.28, edgeAt(r - 0.118, blur));
		c = mix(c, vec3(0.8, 0.78, 0.69), edgeAt(r - 0.105, blur));
		result = c * (1.0 - 0.72 * between(d.y, 0.0, 0.038, blur) * edgeAt(abs(d.x) - 0.066, blur));
	}
	return result;
}
`;var SKINS2=`
const float NOISE_SIZE = ${NOISE_DOTS.toFixed(1)};
const vec2 BRICK_SIZE = vec2(0.23, 0.078);
// soft noise, one new value for each 1 of p; the picture's own smaller copies keep it calm far off
float cloudAt(vec2 p) { return texture2D(noiseMap, p / NOISE_SIZE).g; }
// Take both slopes while neighboring dots still follow the same path.
mat2 slopes(vec2 p) { return mat2(dFdx(p), dFdy(p)); }
float detailAt(vec2 p, mat2 grad, vec2 scale, vec2 shift) {
	return textureGrad(noiseMap, (p / scale + shift) / NOISE_SIZE, grad[0] / scale / NOISE_SIZE, grad[1] / scale / NOISE_SIZE).g;
}
// The bond at p. size: of one brick as it shows; near: how well one brick can be told from the next; id: which brick, q: where in it, h: its luck
struct Bond { vec2 size, wide, dot1, id, q; vec3 h; float near; };
Bond bondAt(vec2 p) {
	Bond o;
	o.size = BRICK_SIZE;
	vec2 b = p / BRICK_SIZE;
	o.wide = fwidth(b);
	o.dot1 = fwidth(p);
	float row = floor(b.y);
	o.near = 1.0 - smoothstep(0.30, 0.85, max(o.wide.x, o.wide.y));
	b.x += 0.5 * mod(row, 2.0);
	o.id = vec2(floor(b.x), row);
	o.q = fract(b);
	o.h = hash3(vec3(o.id, 3.0));
	return o;
}
// The shape of a brick with worn corners. d: from its middle, inside: how far this dot lies inside its edge, isUp: whether that edge looks up or down, relief, pits: how much more or less light it takes
struct Shape { vec2 d; float inside, soft, isUp, relief, rough, pits; };
Shape shapeAt(vec2 p, Bond o, mat2 grad) {
	Shape s;
	vec2 worn = vec2(detailAt(p, grad, vec2(0.030), vec2(11.0)), detailAt(p, grad, vec2(0.030), vec2(57.0))) - 0.5;
	s.d = (o.q - 0.5) * o.size + worn * 0.0055 + vec2(0.0, 0.0024) * (o.h.z - 0.5);
	vec2 past = abs(s.d) - (o.size * 0.5 - vec2(0.0068) - 0.010);
	s.inside = 0.010 - length(max(past, 0.0)) - min(max(past.x, past.y), 0.0);
	s.soft = max(1e-5, max(o.dot1.x, o.dot1.y));
	float rim = 1.0 - smoothstep(0.002, 0.013, s.inside);
	s.isUp = step(past.x, past.y);
	s.relief = rim * (s.isUp * (s.d.y > 0.0 ? 0.30 : -0.42) + (1.0 - s.isUp) * (s.d.x < 0.0 ? 0.08 : -0.16)) * (1.0 - smoothstep(0.005, 0.016, o.dot1.y));
	// its face is pitted: what lies lower than the dot over it is lit less
	float fine = 1.0 - smoothstep(0.004, 0.012, s.soft);
	s.rough = detailAt(p, grad, vec2(0.017), vec2(0.0)) + 0.5 * detailAt(p, grad, vec2(0.007), vec2(19.0));
	vec2 above = p + vec2(-0.003, 0.005);
	s.pits = fine * (s.rough - detailAt(above, grad, vec2(0.017), vec2(0.0)) - 0.5 * detailAt(above, grad, vec2(0.007), vec2(19.0)));
	return s;
}
// how much of this dot is brick, not the joint round it
float brickShare(Shape s) { return smoothstep(-s.soft * 0.6, s.soft * 0.6, s.inside) * 0.92 + 0.08; }
// Paint lies evenly over bricks and joints and leaves the relief of the bond. Here and there a brick has lost it, more often near the ends of the wall
vec3 kitPaint(vec2 p, vec3 tone, Bond o) {
	mat2 grad = slopes(p);
	vec3 c = tone * kPaint.z;
	if (o.near > 0.0) {
		Shape s = shapeAt(p, o, grad);
		vec3 brick = tone * (1.0 + kPaint.x * (o.h.x - 0.5) + 0.55 * s.relief + 0.30 * s.pits);
		vec3 mortar = tone * (0.80 + 0.10 * (detailAt(p, grad, vec2(0.009), vec2(3.0)) - 0.5) + 0.08 * s.isUp * step(0.0, s.d.y));
		float end = kLong > 0.0 ? exp(-min(bay.x, kLong - bay.x) / 0.7) : 0.0;
		// a few loose groups, the bricks between them whole; seldom the whole face of a brick. Where the wall's length is not known (under a sill, farther off) none are added near its ends
		float loose = smoothstep(0.78, 0.84, detailAt((o.id + 0.5) * BRICK_SIZE, grad, vec2(0.90, 0.36), vec2(23.0))) * kPaint.y * (1.0 + 1.2 * end);
		float chip = step(o.h.y, loose) * smoothstep(0.48, 0.60, detailAt(p, grad, vec2(0.11, 0.045), vec2(23.0)) + 0.10 * o.h.z);
		brick = mix(brick, vec3(0.60, 0.33, 0.23) * (0.90 + 0.20 * o.h.z + s.relief), 0.75 * chip);
		c = mix(c, mix(mortar, brick, brickShare(s)), o.near);
	}
	return c;
}
vec3 bareBrick(vec2 p, vec3 tone, Bond o) {
	float big = cloudAt(p / vec2(2.7, 1.9)), mid = cloudAt(p / vec2(0.80, 0.42) + 31.0), band = cloudAt(vec2(p.x / 3.4, p.y / 0.20) + 77.0);
	vec3 c = tone * (1.0 + kClouds.x * (big - 0.5) + kClouds.y * (mid - 0.5) + kClouds.z * (band - 0.5));
	c = mix(c, c * vec3(0.80, 0.84, 0.92), smoothstep(0.50, 0.85, mid) * kTints.x);
	c = mix(c, c * vec3(1.10, 1.02, 0.95), smoothstep(0.55, 0.85, big) * kTints.y);
	// a course of headers now and then
	c *= 1.0 - (kHeads.y + (kHeads.x - kHeads.y) * o.near) * step(mod(o.id.y, 7.0), 0.5) * (1.0 - smoothstep(2.0, 6.0, o.wide.y));
	// somewhere the wall was mended with paler bricks
	vec2 field = vec2(2.9, 2.3), square = floor((o.id + 0.5) * BRICK_SIZE / field);
	vec3 mend = hash3(vec3(square, own * 0.01 + 5.0));
	vec2 off = ((o.id + 0.5) * BRICK_SIZE / field - square - 0.25 - 0.5 * mend.yz) * field / vec2(0.36, 0.17);
	c = mix(c, vec3(0.62, 0.49, 0.40), step(mend.x, kTints.w) * step(dot(off, off) + 0.5 * o.h.z, 1.0) * (0.45 + 0.30 * o.h.y) * (0.3 + 0.7 * o.near));
	// an old red, not an orange one; far off, in the blue of the night, it would turn pink
	c = mix(vec3(dot(c, vec3(0.30, 0.59, 0.11))), c, mix(kHeads.w, kHeads.z, o.near)) * mix(0.94, 1.13, o.near);
	vec3 far = mix(c, vec3(0.50, 0.41, 0.33), 0.10) * kMortar.w;
	mat2 grad = slopes(p);
	if (o.near <= 0.0) return far;
	// most bricks lie near one shade; a few are burned dark, a few are pale
	vec3 each = mix(vec3(0.97), mix(vec3(0.78, 0.80, 0.84), vec3(1.16, 1.13, 1.10), smoothstep(0.0, 1.0, o.h.x)), kClouds.w);
	each = mix(each, kBurned.rgb, step(o.h.y, kTints.z));
	Shape s = shapeAt(p, o, grad);
	float burn = smoothstep(0.52, 0.80, detailAt(p, grad, vec2(0.09, 0.04), vec2(5.0)));
	vec3 brick = c * each * (1.0 - kBurned.w * burn) * (1.0 + s.relief + 0.50 * s.pits + 0.20 * (s.rough - 0.75));
	// the mortar lies deeper: under a brick it is in shade
	float grit = detailAt(p, grad, vec2(0.009), vec2(3.0)) - 0.5;
	vec3 mortar = kMortar.rgb * (0.92 + 0.35 * grit) * mix(1.0, s.d.y < 0.0 ? 1.06 : 0.66, s.isUp * (1.0 - smoothstep(0.004, 0.012, o.dot1.y)));
	return mix(far, mix(mortar, brick, brickShare(s)), o.near);
}
vec3 kitBrick(vec2 p, vec3 tone) {
	Bond o = bondAt(p);
	vec3 c;
	if (kIsPainted) c = kitPaint(p, tone, o);
	else c = bareBrick(p, tone, o);
	return c;
}
// a stone's skin at p, as heights: broad dents and small holes
float hewn(vec2 p, mat2 grad) { return 0.40 * detailAt(p, grad, vec2(0.045), vec2(13.0)) + 0.24 * detailAt(p, grad, vec2(0.016), vec2(0.0)) + 0.16 * detailAt(p, grad, vec2(0.007), vec2(5.0)) - 0.34 * smoothstep(0.74, 0.88, detailAt(p, grad, vec2(0.026, 0.019), vec2(41.0))); }
// size: how long and high this face is, m: where on it, from its lower corner; without a size it has no edges to wear
vec3 kitStone(vec2 p, vec3 tone, vec2 m, vec2 size) {
	float soft = max(1e-5, fwidth(p.x)), calm = 1.0 - 0.65 * smoothstep(0.03, 0.10, soft), near = 1.0 - smoothstep(0.008, 0.030, soft), stain = cloudAt(p / vec2(0.46, 0.20)), run = cloudAt(p / vec2(0.055, 0.50) + 23.0);
	vec3 c = tone * (0.90 + 0.22 * cloudAt(p / vec2(0.22, 0.12) + 9.0));
	c = mix(c, c * vec3(0.70, 0.71, 0.70), smoothstep(0.42, 0.78, stain) * 0.75 * calm);
	if (size.x > 0.0 && size.y > 0.0) {
		float end = min(m.x, size.x - m.x), up = size.y - m.y, uneven = cloudAt(p / 0.13 + 3.0);
		// dirt gathers along the lower edge and at the ends, and has run down from the top
		c *= 1.0 - 0.46 * (1.0 - smoothstep(0.0, 0.05 + 0.16 * uneven, m.y)) - 0.26 * (1.0 - smoothstep(0.0, 0.10 + 0.22 * uneven, end));
		c = mix(c, c * vec3(0.72, 0.72, 0.68), smoothstep(0.52, 0.72, run) * (1.0 - smoothstep(0.0, size.y * 0.9, up)) * 0.6 * calm);
		// nicks out of its edges
		float nick = (cloudAt(p / 0.070 + 71.0) - 0.66) * 0.11, edge = min(min(m.y, up), end);
		c = mix(c, c * (m.y < up ? 0.36 : 0.62), near * (1.0 - smoothstep(-soft, soft, edge - nick)));
	}
	mat2 grad = slopes(p);
	if (near <= 0.0) return c;
	float height = hewn(p, grad);
	return c * (1.0 + near * (0.62 * (height - hewn(p + vec2(-0.003, 0.005), grad)) + 0.42 * (height - 0.38)));
}
// Fine grain on a dressed face. Nothing cuts into the perimeter.
vec3 kitDressed(vec2 p, vec3 color) {
	float grain = cloudAt(p / 0.011), vein = cloudAt(p / vec2(0.31, 0.14) + 9.0);
	float damp = (1.0 - smoothstep(0.0, 0.55, at.y)) * smoothstep(0.39, 0.76, cloudAt(p / vec2(0.19, 0.31)));
	return color * (0.915 + 0.09 * grain + 0.08 * vein - 0.12 * damp);
}
// One tar roof, laid in even strips two meters wide: a thin quiet line where they overlap; here and there a patch, and a dull stain where water has stood
vec3 kitFelt(vec2 m, vec3 tone) {
	float off = abs(fract(m.x / 2.0 + 0.5) - 0.5) * 2.0, soft = max(1e-5, max(fwidth(m.x), fwidth(m.y)));
	vec3 c = tone * (1.0 + 0.30 * (cloudAt(m / 2.6) - 0.5) + 0.16 * (cloudAt(m / 0.35 + 9.0) - 0.5));
	float pond = smoothstep(0.60, 0.64, cloudAt(m / 4.5 + own));
	c = mix(c, c * vec3(1.16, 1.15, 1.10), pond * 0.8);
	vec2 field = vec2(5.0, 6.0), cell = floor(m / field);
	vec3 luck = hash3(vec3(cell, own + 4.0));
	vec2 patch1 = abs((m / field - cell - 0.25 - 0.5 * luck.yz) * field) - vec2(0.45 + 0.35 * luck.y, 0.35 + 0.3 * luck.z);
	float in1 = max(patch1.x, patch1.y), has = step(luck.x, 0.30);
	c = mix(c, tone * 0.90, has * (1.0 - smoothstep(-soft, soft, in1)));
	float tar = max((1.0 - smoothstep(0.02 - soft, 0.02 + soft, off)) * min(1.0, 0.06 / soft), has * (1.0 - smoothstep(0.02 - soft, 0.02 + soft, abs(in1))) * min(1.0, 0.06 / soft));
	return mix(c, tone * 0.66, tar * 0.7);
}
`;var rowsOf3=({side:side4,foot:foot3,head:head3,half:half5,set,glass:glass3,lintel,sill,small,paintedStone,stoneFrom,sillExtra,frame,panes:panes2,isWorkroom,fall,runoff=1,bay:bay3,pitch:pitch3=1,nightPaint=1})=>{let work=isWorkroom?1:0;return[[side4,foot3,head3,half5],[set,glass3,lintel,sill],[...panes2,work,sillExtra],...small?[[.5-small.half,small.low,small.up,0],[0,small.glass,small.lintel,small.sill],[...small.panes,work,0]]:[[0,0,0,0],[0,0,0,0],[0,0,0,0]],[...paintedStone,stoneFrom],[...frame.color,frame.rust],[small?.over??0,small?.under??0,runoff,frame.shade??.55],[(frame.bar??.058)/2,frame.rim??.098,frame.rivets===!1?0:1,fall],[bay3,pitch3,nightPaint,0]]},ROWS3=11,WINDOW_ROWS=SASH_ROWS+DRESSING_ROWS,vectors=rows=>rows.map(row3=>new Vector44(...row3));function styleUniforms(styles){return styles.forEach(({id},i)=>{if(id!==i)throw new Error(`the wall style with id ${id} stands at place ${i}`)}),{cream:{value:styles.map(({tones})=>new Vector33(...tones.cream.map(v=>Math.round(v*.9/255*100)/100)))},finishes:{value:vectors(styles.flatMap(({brick:brick2})=>finishRows(brick2)))},styles:{value:vectors(styles.flatMap(rowsOf3))},windows:{value:vectors(styles.flatMap(({sash,dressing})=>[...sashRows(sash),...dressingRows(dressing)]))}}}var kitSurface=styles=>`
uniform vec3 cream[${styles.length}];
uniform vec4 styles[${styles.length*ROWS3}];
uniform vec4 finishes[${styles.length*FINISH_ROWS}];
uniform vec4 windows[${styles.length*WINDOW_ROWS}];
vec4 kHole, kDeep, kPanes, kStone, kFrame, kProfile, kStack;
vec2 kOver;
// a sash window: casing, stile, top, bottom; rail, muntin, wear. What hangs in it: lace, shade, gap at the top and at the hem; the cloth's color and vary; stray, worked
vec4 kWood, kRail, kHangs, kCloth;
float kStray, kWorked;
bool kIsSash;
vec4 kClouds, kTints, kBurned, kMortar, kHeads, kPaint;
// whether this face is painted brick, and how long its wall is where it knows its place on it, m, else 0
bool kIsPainted;
float kLong;
float kRunoff, kFrameShade;
// whether the stones of this wall run on to its corners
bool kIsCourse = false;
vec3 nightTrim(float strength) {
	return strength == 1.0 ? vec3(1.0) : strength * vec3(1.09, 1.0, 0.91);
}
bool needsStyle(int part) { return ${[...STYLED].map(part3=>`part == ${part3}`).join(" || ")}; }
void takeStyle(int id, bool isSmall) {
	int row = id * ${ROWS3}, opening = row + (isSmall ? 3 : 0);
	kHole = styles[opening];
	kDeep = styles[opening + 1];
	kPanes = styles[opening + 2];
	kStone = styles[row + 6];
	kFrame = styles[row + 7];
	kProfile = styles[row + 9];
	kStack = styles[row + 10];
	#ifndef DAYLIGHT
	vec3 trim = nightTrim(kStack.z);
	kStone.rgb *= trim;
	kFrame.rgb *= trim;
	#endif
	kRunoff = styles[row + 8].z;
	kFrameShade = styles[row + 8].w;
	if (isSmall) kOver = styles[row + 8].xy;
	int finish = id * ${FINISH_ROWS}, part = int(seen.x + 0.5) - id * ${EACH};
	kClouds = finishes[finish];
	kTints = finishes[finish + 1];
	kBurned = finishes[finish + 2];
	kMortar = finishes[finish + 3];
	kHeads = finishes[finish + 4];
	kPaint = finishes[finish + 5];
	int window = id * ${WINDOW_ROWS};
	kWood = windows[window];
	kRail = windows[window + 1];
	kHangs = windows[window + 2];
	kCloth = windows[window + 3];
	kStray = windows[window + 4].x;
	kWorked = windows[window + 4].y;
	// an opening of another number of panes keeps its grid of bars
	kIsSash = kWood.x > 0.0 && abs(kPanes.x - 1.0) < 0.5 && abs(kPanes.y - 2.0) < 0.5;
	kIsCourse = part == ${PART.WALL} && seen.y < 0.0;
	bool isPaintedBrick = part == ${PART.BRICK} && seen.y > 0.5;
	kIsPainted = isPaintedBrick || part == ${PART.LIME_STACK} || (part == ${PART.ARCH} && seen.y > 0.5);
	kLong = isPaintedBrick && seen.z > 1.0 ? seen.z : 0.0;
}
${SKINS2}${HEAD_PAINT}${PANES}${SASH_WINDOW}${CURTAINS}`;var{bay,side:side2,foot:foot2,head:head2,panes}=WINDOWS.loft,stone4=tone("#b0a08a"),half4=.105,glass2=.34,smallPanes=[panes[0]-2,panes[1]-1],LOFT=wallStyle({id:0,bay,side:side2,foot:foot2,head:head2,panes,half:half4,stoneFrom:half4,set:.2,glass:glass2,lintel:.42,sill:.25,out:.09,lintelOut:-.03,small:{panes:smallPanes,half:(1-2*side2)*smallPanes[0]/(2*panes[0]),low:foot2+(head2-foot2)/panes[1],up:head2,glass:glass2-.06,lintel:.3,sill:.18,over:.18,under:.1},tones:{...KIT_TONES,stone:stone4,trim:stone4},paintedStone:[.7,.625,.53],frame:{color:[.172,.17,.168],rust:.75},isWorkroom:!0,sash:null,dressing:null,brick:{clouds:[.38,.34,.26],spread:1,tints:[.7,.8],burned:{share:.07,color:[.6,.66,.74]},soot:.26,mended:.3,mortar:[.565,.505,.455],headers:[.1,.1],red:[.8,1],far:1,paint:null}});import{BufferAttribute as BufferAttribute5,BufferGeometry as BufferGeometry5,DataTexture as DataTexture5,LinearFilter as LinearFilter6,LinearMipmapLinearFilter as LinearMipmapLinearFilter4,ShaderMaterial as ShaderMaterial8,SRGBColorSpace as SRGBColorSpace2}from"three";var NAMES=[{word:"KNOTHOLE GARAGE",ground:"#4a2f22",letters:"#ffdf9e"},{word:"RAIN CHECK GARAGE",ground:"#1d3f5e",letters:"#fff0cc"},{word:"OLD MITT GARAGE",ground:"#6b3420",letters:"#ffe6b0"},{word:"CHALK LINE GARAGE",ground:"#1f4d38",letters:"#f6f3e4"},{word:"BRASS BELL GARAGE",ground:"#2b2f3a",letters:"#ffca5c"},{word:"PEANUT SACK GARAGE",ground:"#7c2430",letters:"#ffe9bd"},{word:"TIN WHISTLE GARAGE",ground:"#1f5552",letters:"#ffe2a8"},{word:"LAMPLIGHTER GARAGE",ground:"#3b2f52",letters:"#ffdc8a"}],LEVELS2=[{ground:"#a8382f",spot:[0,.25]},{ground:"#c26a24",spot:[0,-.02]},{ground:"#b08a24",spot:[.28,.29]},{ground:"#3f7d3f",spot:[.17,.5]},{ground:"#1f7f80",spot:[-.28,.29]},{ground:"#2f62a8",spot:[-.17,.5]},{ground:"#6a4b9a",spot:[-.38,.8]},{ground:"#a84a78",spot:[0,.98]}],levelWord=k=>`LEVEL ${k+1}`;var WIDE2=["BAKERY","DINER","BOOKS","HARDWARE","FLOWERS","SHOES","PIZZA","BARBER","TAILOR","RECORDS","COFFEE","PHARMACY","GROCERY","HOT DOGS","CAFE","TOYS","BICYCLES","HATS","LAUNDRY","CANDY"],TALL=["HOTEL","BOOKS","DINER","PIZZA","SHOES","MUSIC","HATS","TOYS","CAFE","DRUGS"];var LINES=[["BOOKS","NEW + USED"],["COFFEE","FRESH ROAST"],["TAILOR","SUITS + COATS"],["PIZZA","BY THE SLICE"],["BAKERY","BREAD + CAKES"],["LAUNDRY","WASH + PRESS"],["DINER","EGGS + PIE"],["CANDY","SWEETS + NUTS"],["CAFE","SOUP + SALAD"],["HOT DOGS","ICE COLD SODA"],["EMPTY","FOR RENT"]];var SIZE=1024,ROW2=64,TOP2=WIDE2.length/2*ROW2,SLIM=Math.floor(SIZE/TALL.length),GROUNDS=["#173a38","#5a2a26","#1c3347","#d8cfae","#214a3c","#3a2c33"],LETTERS2=["#ffe2a8","#fff0d0","#ffd27a","#7a2f28","#bff0d2","#ffc98a"],FIGURES=SIZE+Math.ceil(LINES.length/2)*ROW2,SHOPS_HIGH=FIGURES+ROW2,DIGIT=37,BRASS=SIZE-10*DIGIT,STRIP3=128;function*pictureOf(canvas){let{width,height}=canvas,c=canvas.getContext("2d"),row3=width*4,data=new Uint8Array(row3*height);for(let y=0;y<height;y+=STRIP3){let high3=Math.min(STRIP3,height-y),dots=c.getImageData(0,y,width,high3).data;for(let k=0;k<high3;k+=1)data.set(dots.subarray(k*row3,(k+1)*row3),(height-1-y-k)*row3);yield}return Object.assign(new DataTexture5(data,width,height),{colorSpace:SRGBColorSpace2,minFilter:LinearMipmapLinearFilter4,magFilter:LinearFilter6,generateMipmaps:!0,anisotropy:4,needsUpdate:!0})}function lineFont(c){c.letterSpacing="6px",c.font="800 38px system-ui, sans-serif"}function*adPicture(){let canvas=document.createElement("canvas");[canvas.width,canvas.height]=[SIZE/2,ROW2];let c=canvas.getContext("2d");c.textAlign="center",c.textBaseline="middle",lineFont(c),c.fillStyle="#bca77b",c.fillText("TINSUN SOAP",canvas.width/2+3,ROW2/2+3,canvas.width-40);for(let k=0;k<240;k++)c.clearRect(k*79%(canvas.width-4),k*47%(ROW2-1),1+k%4,1);return yield,yield*pictureOf(canvas)}function*shopPicture(){let canvas=document.createElement("canvas");[canvas.width,canvas.height]=[SIZE,SHOPS_HIGH];let c=canvas.getContext("2d",{willReadFrequently:!0});c.fillStyle="#10201f",c.fillRect(0,0,SIZE,SHOPS_HIGH),c.textAlign="center",c.textBaseline="middle";let board2=(x,y,wide2,high3,i)=>{c.fillStyle=GROUNDS[i%GROUNDS.length],c.fillRect(x,y,wide2,high3),c.strokeStyle=LETTERS2[i%LETTERS2.length],c.lineWidth=3,c.strokeRect(x+5,y+5,wide2-10,high3-10),c.fillStyle=LETTERS2[i%LETTERS2.length]};for(let[i,word]of WIDE2.entries()){let x=i%2*(SIZE/2),y=Math.floor(i/2)*ROW2;board2(x,y,SIZE/2,ROW2,i),c.font="800 44px system-ui, sans-serif",c.letterSpacing="9px",c.fillText(word,x+SIZE/4+4,y+ROW2/2+3,SIZE/2-40),yield}c.letterSpacing="0px";for(let[i,word]of TALL.entries()){let x=i*SLIM,high3=SIZE-TOP2,step=(high3-50)/word.length;board2(x,TOP2,SLIM,high3,i+1),c.font=`800 ${Math.min(66,step*.92)}px system-ui, sans-serif`,[...word].forEach((letter2,k)=>c.fillText(letter2,x+SLIM/2,TOP2+25+(k+.54)*step)),yield}lineFont(c);for(let[i,[word,line]]of LINES.entries()){let x=i%2*(SIZE/2),y=SIZE+Math.floor(i/2)*ROW2;board2(x,y,SIZE/2,ROW2,Math.max(0,WIDE2.indexOf(word))),c.fillText(line,x+SIZE/4+3,y+ROW2/2+3,SIZE/2-40),yield}c.letterSpacing="0px",c.font="800 54px system-ui, sans-serif";for(let i=0;i<10;i+=1)c.fillStyle=GROUNDS[2],c.fillRect(i*ROW2,FIGURES,ROW2,ROW2),c.fillStyle=LETTERS2[1],c.fillText(i,(i+.5)*ROW2,FIGURES+ROW2/2+3);c.clearRect(BRASS,FIGURES,10*DIGIT,ROW2),c.save(),c.translate(BRASS,FIGURES);let brass=c.createLinearGradient(0,8,0,56);brass.addColorStop(0,"#8d5c24"),brass.addColorStop(.34,"#f4d68a"),brass.addColorStop(.57,"#b68237"),brass.addColorStop(1,"#74481e");let figures=["M18.5 10 Q8 10 8 26 V38 Q8 54 18.5 54 Q29 54 29 38 V26 Q29 10 18.5 10 Z","M8 20 L20 10 V54 M8 54 H31","M8 22 Q8 10 18 10 Q29 10 29 21 C29 32 8 42 8 54 H31","M7 10 H28 L15 29 C34 26 34 54 18 54 Q10 54 7 47","M24 57 V10 L6 40 H32","M30 10 H10 L8 30 C34 17 35 54 18 54 Q10 54 7 47","M26 9 Q8 16 8 41 C8 59 29 59 29 41 C29 24 10 27 8 36","M6 10 H30 L12 56","M18.5 31 C5 31 5 10 18.5 10 C32 10 32 31 18.5 31 C4 31 4 54 18.5 54 C33 54 33 31 18.5 31 Z","M11 55 Q29 48 29 23 C29 5 8 5 8 23 C8 40 27 37 29 28"];c.lineJoin="round";for(let figure2 of figures){let path=new Path2D(figure2);c.lineWidth=9,c.strokeStyle="#49301b",c.stroke(path),c.lineWidth=6,c.strokeStyle=brass,c.stroke(path),c.translate(DIGIT,0)}return c.restore(),yield,yield*pictureOf(canvas)}var SHOPS={size:[SIZE,SHOPS_HIGH],picture:shopPicture,adPicture,placeOf({number:number3,isTall,isLine,isFigure,isBrass}){if(isBrass)return[BRASS+number3*DIGIT+1,BRASS+(number3+1)*DIGIT-1,FIGURES+1,FIGURES+ROW2-1];if(isFigure)return[number3*ROW2+1,(number3+1)*ROW2-1,FIGURES+1,FIGURES+ROW2-1];if(isLine)return[number3%2*(SIZE/2),(number3%2+1)*(SIZE/2),SIZE+Math.floor(number3/2)*ROW2,SIZE+(Math.floor(number3/2)+1)*ROW2];let k=number3%(isTall?TALL:WIDE2).length;return isTall?[k*SLIM,(k+1)*SLIM,TOP2,SIZE]:[k%2*(SIZE/2),(k%2+1)*(SIZE/2),Math.floor(k/2)*ROW2,(Math.floor(k/2)+1)*ROW2]}},ARRIVAL_WORDS={"LANTERN GARAGE":{board:7,dots:2048,ground:"#14343a",letters:"#ffd98f",frame:!0},"TANNERY ROW":{board:5,dots:1024,ground:"#1f6a45",letters:"#f4f6ee",frame:!0},14:{board:1.15,dots:440,ground:"#1c4a6e",letters:"#f4f1e2",frame:!0},"PARK HERE":{board:2.5,dots:1024,ground:"#e0a93c",letters:"#1d2529",frame:!0},"EASY OUT":{board:2.5,dots:1024,ground:"#5b3d28",letters:"#efe3c2",isByHand:!0},FULL:{board:2.5,dots:640,ground:"#a3352c",letters:"#fff3e0",frame:!0},EXIT:{board:2.5,dots:640,ground:"#1d5a44",letters:"#eafff0",frame:!0},P:{board:1,dots:384,ground:"#1f5fa8",letters:"#ffffff",frame:!0},"CLEARANCE 16 FT 4 IN":{board:9,dots:1024,ground:"#e3b341",letters:"#1a1f22"},"CLEARANCE 7 FT":{board:8,dots:1024,ground:"#e3b341",letters:"#1a1f22"},PEANUTS:{board:4,dots:1024,ground:"#a33a30",letters:"#ffeec4",frame:!0},"HOT DOGS":{board:4,dots:1024,ground:"#e7d3a0",letters:"#8f2c22",frame:!0},CAPS:{board:3,dots:768,ground:"#1f3f63",letters:"#f3efe0",frame:!0},LEMONADE:{board:4,dots:1024,ground:"#f0d060",letters:"#2c5a3c",frame:!0},SOUVENIRS:{board:4,dots:1024,ground:"#2c5c58",letters:"#ffe6ae",frame:!0},BALLPARK:{board:5,dots:1024,ground:"#8f3d30",letters:"#fff0cc",frame:!0},...Object.fromEntries([1,2,3,4,5].map(number3=>[number3,{board:1,dots:256,ground:"#e0a93c",letters:"#1d2529",frame:!0}])),...Object.fromEntries([8,22,37,51].map(route=>[route,{board:1.15,dots:294,ground:"#1c4a6e",letters:"#f4f1e2",frame:!0}])),"SCHOOL BUS":{board:6,dots:1024,ground:"#e3a21f",letters:"#1a1f22"},...Object.fromEntries(NAMES.map(({word,ground:ground2,letters})=>[word,{board:8,dots:512,ground:ground2,letters,frame:!0}])),...Object.fromEntries(LEVELS2.map(({ground:ground2,spot},k)=>[levelWord(k),{board:1.4,dots:160,ground:ground2,letters:"#fff6e0",number:k+1,spot}])),"GAME TONIGHT":{board:6,dots:2048,ground:"#7c2430",letters:"#ffe9bd",frame:!0}},wordOf=word=>{if(!Object.hasOwn(ARRIVAL_WORDS,word))throw new Error(`no sign says ${word}`);return ARRIVAL_WORDS[word]};var SHEET2=[2048,3072];function laidOut(){let rows=[],places3={},sized2=Object.entries(ARRIVAL_WORDS).map(([word,{board:board2,dots}])=>({word,wide:dots,high:Math.round(dots/board2)})).toSorted((a,b)=>b.high-a.high||(a.word<b.word?-1:1));for(let{word,wide:wide2,high:high3}of sized2){let row3=rows.find(({used,tall})=>used+wide2<=SHEET2[0]&&tall>=high3);if(row3||rows.push(row3={y:rows.reduce((sum,{tall})=>sum+tall,0),tall:high3,used:0}),row3.y+high3>SHEET2[1])throw new Error(`the picture has no room for the sign ${word}`);places3[word]=[row3.used,row3.used+wide2,row3.y,row3.y+high3],row3.used+=wide2}return places3}var PLACES2=laidOut(),HAND2=[[-.05,.03,1.04],[.04,-.04,.93],[-.02,.05,1.08],[.07,-.02,.96],[0,0,1],[-.06,.04,1.07],[.03,-.05,.92],[.06,.02,1.03]];function byHand(c,word,wide2,high3){let letters=[...word],widths=letters.map((letter2,i)=>c.measureText(letter2).width*HAND2[i%HAND2.length][2]*1.05),k=Math.min(1,wide2*.88/widths.reduce((a,b)=>a+b,0)),x=(wide2-k*widths.reduce((a,b)=>a+b,0))/2;c.fillStyle="rgba(0,0,0,0.2)";for(let at2 of[.17,.31,.5,.505,.72,.86])c.fillRect(0,high3*at2,wide2,3);c.fillStyle=ARRIVAL_WORDS[word].letters,letters.forEach((letter2,i)=>{let[turned,lifted,size]=HAND2[i%HAND2.length];c.save(),c.translate(x+k*widths[i]/2,high3*(.53+lifted)),c.rotate(turned),c.scale(k*size,k*size),c.fillText(letter2,0,0),c.restore(),x+=k*widths[i]})}function levelFace(c,{ground:ground2,letters,number:number3,spot},wide2,high3){let reach2=high3*.7,at2=([across2,out])=>[wide2*.7+across2*reach2,high3*(.86-out*.7)],line=points=>{c.beginPath(),points.forEach((p,i)=>c[i?"lineTo":"moveTo"](...at2(p))),c.stroke()};c.font=`800 ${Math.round(high3*.84)}px system-ui, sans-serif`,c.fillText(number3,wide2*.235,high3*.54),c.lineWidth=high3*.028,line([[-.5,.5],[0,0],[.5,.5]]),line([[.24,.24],[0,.48],[-.24,.24]]);let[x,y]=at2(spot),ball=(size,color)=>{c.fillStyle=color,c.beginPath(),c.arc(x,y,high3*size,0,2*Math.PI),c.fill()};ball(.125,ground2),ball(.1,letters),c.strokeStyle="#a3352c",c.lineWidth=high3*.018;for(let k of[-1,1])c.beginPath(),c.arc(x+k*high3*.115,y,high3*.075,k>0?2.2:-.94,k>0?4.08:.94),c.stroke()}function*arrivalPicture(){let canvas=document.createElement("canvas");[canvas.width,canvas.height]=SHEET2;let c=canvas.getContext("2d",{willReadFrequently:!0});c.textAlign="center",c.textBaseline="middle";for(let[word,[x0,x1,y0,y1]]of Object.entries(PLACES2)){let{ground:ground2,letters,frame,isByHand,number:number3}=ARRIVAL_WORDS[word],wide2=x1-x0,high3=y1-y0,line=Math.max(4,high3*.035);c.save(),c.beginPath(),c.rect(x0,y0,wide2,high3),c.clip(),c.translate(x0,y0),c.fillStyle=ground2,c.fillRect(0,0,wide2,high3),c.fillStyle=c.strokeStyle=letters,c.lineWidth=line,frame&&c.strokeRect(line*1.8,line*1.8,wide2-line*3.6,high3-line*3.6);let write=tall2=>{c.font=`800 ${Math.round(tall2)}px system-ui, sans-serif`},tall=high3*.68;write(tall),number3?levelFace(c,ARRIVAL_WORDS[word],wide2,high3):isByHand?byHand(c,word,wide2,high3):(write(tall*Math.min(1,(wide2-high3*.5)/c.measureText(word).width)),c.fillText(word,wide2/2,high3*.54)),c.restore(),yield}return yield*pictureOf(canvas)}var ARRIVAL={size:SHEET2,picture:arrivalPicture,placeOf({word}){return wordOf(word),PLACES2[word]}},pictures=new Map;function signMaterial(uniforms){return new ShaderMaterial8({name:"signs",uniforms:{...uniforms,words:{value:null},adInk:{value:null}},polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-4,vertexShader:`attribute float isAd;
varying float ad;
attribute vec2 uv1;
varying vec2 on;
varying vec3 at;
void main() {
	on = uv1;
	ad = isAd;
	at = position;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,fragmentShader:`${NIGHT}
uniform sampler2D words;
uniform sampler2D adInk;
varying float ad;
varying vec2 on;
varying vec3 at;
void main() {
	stepAway();
	vec4 ink = ad > 0.5 ? texture2D(adInk, on) : texture2D(words, on);
	if (ink.a < 0.40) discard;
	vec3 c = pow(ink.rgb, vec3(1.0 / 2.2));
	gl_FragColor = vec4(dusk(inHaze(c * 0.98, at)), 1.0);
}`})}function*paintSigns(material,sheet2){pictures.has(sheet2)||pictures.set(sheet2,yield*sheet2.picture()),material.uniforms.words.value=pictures.get(sheet2),sheet2.adPicture&&!pictures.has(sheet2.adPicture)&&pictures.set(sheet2.adPicture,yield*sheet2.adPicture()),material.uniforms.adInk.value=pictures.get(sheet2.adPicture)??material.uniforms.words.value}var PAINTS2=["#6d3a33","#2f5f5a","#7a5a34","#2c4b60","#5a3a4a","#40543f"].map(tone);var fabrics={burgundy:CLOTHS[4],tan:CLOTHS[2],green:CLOTHS[5]};var CASE={wide:1.8,deep:1.4,high:1.5,shift:.25},BARREL={radius:1.5,shift:.3,deck:2.75,base:.2,high:2.15,lip:.14,peak:.78,post:.17},UNIT_SPACE={wide:CASE.wide+.7,deep:CASE.deep};var TANK_SPACE={wide:2*BARREL.radius+1.3,deep:2*BARREL.radius+1};var board=3.15,FRONT2={glass:.12,set:.9,leaf:SHOP.leaf,high:SHOP.door,kick:SHOP.kick,pane:SHOP.rail,board,fascia:board+SHOP.sign,cap:heightOf2(BUILDINGS.shop,1),hem:board-AWNING.falls-AWNING.hem,reach:AWNING.out};var bay2=2.35,pitch2=BUILDINGS.shop.high,side3=(bay2-1)/(2*bay2),stone5=tone("#b8ae99"),RETAIL=wallStyle({id:2,bay:bay2,pitch:pitch2,single:!0,side:side3,foot:.75/pitch2,head:2.55/pitch2,panes:[1,2],half:0,set:0,glass:.11,lintel:.3,sill:.144,out:.099,lintelOut:.056,stoneFrom:side3-.12/bay2,sillExtra:.02,fall:.145,runoff:.15,stoneFace:DRESSED,nightPaint:STONE_NIGHT,small:{half:.15,low:.38,up:.76,glass:.11,lintel:.18,sill:.12,over:.1,under:.12,panes:[1,2]},frame:{color:[.85,.78,.66],shade:.3,rust:0},sash:{casing:.05,stile:.04,top:.045,rail:.045,bottom:.065,muntin:.018,wear:.4},dressing:{lace:.72,shade:.12,gap:[.06,.4],vary:1,stray:.35,worked:.3,cloth:[.69,.67,.63]},brick:{clouds:[.06,.05,0],spread:.5,tints:[.1,.1],burned:{share:.06,color:[.78,.78,.8]},soot:.14,mended:.03,mortar:[.7,.61,.53],headers:[.05,0],red:[1,.9],far:1.17,paint:{spread:.1,chips:.12,far:.957}},tones:{...KIT_TONES,trim:stone5,stone:stone5,door:tone("#6a4034"),iron:tone("#303437"),tar:tone("#474448")}});var GLASS_WALL=`
// white enamel: it must stay the palest thing on the wall after the haze
const vec3 DEEP_RIB = vec3(1.22, 1.25, 1.30);
// what a pane mirrors, the same all over it: dark roofs, the night's sky over them. roofs: how high they stand, high: meters over the street, lit: the share of its rooms with lamps on. Where few are, the glass alone must show floors and edges
vec3 deepMirror(float roofs, float luck, float high, float lit) {
	float line = 40.0 + 60.0 * roofs, sky = smoothstep(line - 2.0, line + 2.0, high);
	vec3 blue = mix(vec3(0.080, 0.118, 0.166), mix(vec3(0.150, 0.225, 0.330), vec3(0.105, 0.175, 0.280), smoothstep(60.0, 190.0, high)), sky);
	return blue * mix(vec3(1.0), toned.rgb / max(0.2, dot(toned.rgb, vec3(0.25, 0.60, 0.15))), 0.20) * (0.80 + 0.45 * luck) * mix(0.58, 1.12, deepFacing()) * (1.0 + 0.30 * (1.0 - smoothstep(0.10, 0.30, lit)));
}
vec3 deepGlass(int part, vec2 w, vec2 slope) {
	bool isScreen = part == ${WALL.GLASS_SCREEN}, isGranite = !isScreen && deepSkin() == ${indexOf(skins,"Granite with glass")};
	Layout plan = deepLayout(isScreen ? int(seen.y) : deepPlace());
	vec3 light = deepLight(out1);
	float x = bay.x, y = bay.y, key = deepKey(), story = isScreen ? 3.9 : fract(seen.w) * 100.0;
	float wide = isScreen ? fract(seen.y) * 1000.0 : seen.z, corner = 0.5 * plan.pier, count = max(1.0, floor((wide - 2.0 * corner) / plan.pitch + 0.5)), pitch = max(0.5, (wide - 2.0 * corner) / count);
	float u = (x - corner) / pitch, du = w.x / pitch, v = y / story, dv = w.y / story;
	// two panels to a bay, one floor high: a tone ends at a joint
	float panel = deepTone(vec2(u * 2.0, v), vec2(du * 2.0, dv), 1.0) - 0.5;
	// uprights and bands: from the building's own metal to white enamel, or granite, panel by panel
	vec3 metal = mix(vec3(dot(toned.rgb, vec3(0.25, 0.60, 0.15))), toned.rgb, 0.5) * vec3(0.56, 0.62, 0.72), granite = toned.rgb * (1.0 + 0.24 * panel);
	// the sky over the haze lights the upper floors' ribs
	vec3 white = DEEP_RIB * (1.0 + 0.08 * panel) * (1.0 + 0.40 * smoothstep(70.0, 190.0, at.y));
	vec3 rib = light * (isGranite ? granite * 0.52 : mix(metal, white, plan.rib)), belt = light * (isGranite ? granite * 1.10 : mix(metal, white, plan.panel) * 0.85);
	if (part == ${WALL.GLASS_PLAIN}) return max(rib, plan.panel > 0.0 ? belt : rib) * (0.80 + 0.35 * skyStrip(story * floor(seen.w) - y, w.y, -1.0, 0.7));
	float a = min(0.45, 0.5 * plan.pier / pitch), b = 1.0 - a;
	// ribs stand 0.5 m out: their sides, and the shade they throw on the glass; a front without ribs is flat
	bool hasRibs = plan.pier > 0.0;
	vec2 open = hasRibs ? deepHole(u, du, a, b, slope.x * 0.5 / pitch) : vec2(1.0, 0.0);
	float shed = 0.8 / pitch, shade = !hasRibs ? 0.0 : key > 0.0 ? skyBand(u, du, b - shed, b) : skyBand(u, du, a, a + shed);
	vec3 flank = rib * ((slope.x > 0.0) == (key < 0.0) ? 0.80 : 0.34);
	float opening = (b - a) * pitch, t = (fract(u) - a) * pitch, bar = skyBand(t / opening * plan.panes + 0.5, w.x / opening * plan.panes, 0.5 - 0.06 * plan.panes / opening, 0.5 + 0.06 * plan.panes / opening);
	float ribs = max(0.0, 1.0 - open.x - open.y);
	if (isScreen) {
		// no rooms behind it: thin glass before the sky, lit from its foot, rails across, a pale rim up the slope
		float height = mix(seen.z, seen.w, x / wide), gap = height - y, blur = max(fwidth(gap), 0.001);
		float rail = skyBand(v, dv, 0.0, 0.13), rim = max(skyStrip(gap, blur, -blur, 0.9), skyStrip(min(x, wide - x), w.x, -w.x, 0.7));
		vec3 pane = deepMirror(1.0, hash1(vec2(floor(u * plan.panes), floor(v)) + own), at.y, 1.0) * 1.05 + vec3(0.36, 0.29, 0.19) * exp(-max(y, 0.0) / 5.0);
		pane *= (1.0 - 0.45 * rail) * (1.0 - 0.35 * bar);
		return mix(pane * open.x + flank * open.y + rib * 0.75 * ribs, rib * 1.15, rim);
	}
	float tall = story * floor(seen.w), level = deepFloor(v, plan);
	// where floors are joined, only each strong band is whole; the others are a thin line
	float n = plan.floors, band = n > 1.0 ? skyBand(v / n, dv / n, 0.0, plan.sill / n) : skyBand(v, dv, 0.0, plan.sill), line = skyBand(v, dv, plan.sill - 0.07, plan.sill);
	float slim = n > 1.0 ? skyBand(v, dv, 0.0, 0.10) : 0.0, fade = smoothstep(0.45, 0.95, max(du, dv));
	vec2 sheet = vec2(floor(u) * plan.panes + floor(t / opening * plan.panes), level);
	// the roofs across the street, each about 9 m wide: they end at a rib or a bar
	float roof = max(1.0, floor(9.0 / pitch + 0.5)), roofs = deepTone(vec2(u / roof, 0.5), vec2(du / roof, 0.0), 4.0);
	vec3 mirror = deepMirror(roofs, mix(hash1(sheet + own * 0.01 + out1.x), 0.5, fade), at.y - y + (level + 0.5) * story, fract(seen.y));
	// a room shows through the mirror when its lamps are on
	vec3 lamp = deepRooms(t, opening, floor(u) * plan.rooms, hasRibs, v, w, story, slope.y, plan);
	vec3 pane = mirror * mix(1.0, 0.4, smoothstep(0.02, 0.25, lamp.r)) + lamp * 0.95;
	pane *= 1.0 - 0.45 * bar;
	bool isPale = plan.panel > 0.0;
	// a band that stands out throws a shade on the glass under it
	if (isPale) pane *= 1.0 - 0.45 * skyBand(v, dv, 0.86, 1.0);
	pane = mix(pane, mirror * 0.5, slim);
	pane = mix(pane, isPale ? belt : n > 1.0 ? mirror * 0.22 : mirror * 0.36, band);
	if (!isPale && n < 1.5) pane = mix(pane, rib * 0.42, line);
	pane *= 1.0 - 0.45 * shade / max(0.05, open.x + open.y);
	// over the last rooms: the machines' floor, slats behind the ribs
	pane = mix(pane, vec3(0.046, 0.060, 0.080) * (0.8 + 0.5 * skyBand(y * 1.0, w.y, 0.0, 0.4)), skyStrip(y, w.y, tall, tall + 2.0 * story));
	vec3 wall = pane * open.x + flank * open.y + rib * ribs;
	// a pale band runs on before the uprights
	return isPale ? mix(wall, belt, band * (1.0 - skyStrip(y, w.y, tall, tall + 2.0 * story)) * (ribs + open.y)) : wall;
}
`;var STONE_WALL=`
// The wall itself before any light. panel: the tone of a pier or of the wall under a window, one floor high, block: of one stone in it, rain: how much of it runs down here
vec3 deepMasonry(bool isBrick, bool isTile, float panel, float block, float rain) {
	float gray = dot(toned.rgb, vec3(0.30, 0.59, 0.11));
	vec3 wall;
	if (isBrick) {
		// brick keeps its red or brown, but warm lamps turn it orange: some of its yellow goes, more from tan and buff than from red
		float isTan = smoothstep(0.45, 0.68, toned.g / max(toned.r, 0.01));
		wall = mix(toned.rgb, mix(vec3(0.92, 0.95, 1.14), vec3(0.94, 1.00, 1.04), isTan) * gray, mix(0.48, 0.66, isTan)) * 0.88 * (1.0 + 0.16 * (panel - 0.5) + 0.05 * (block - 0.5));
	} else {
		// under warm lamps the paint alone turns to gold: half of its yellow goes
		wall = mix(toned.rgb, (isTile ? vec3(0.82, 0.84, 0.86) : vec3(0.86, 0.82, 0.79)) * gray * 1.18, isTile ? 0.5 : 0.6) * (1.0 + (isTile ? 0.10 : 0.16) * (panel - 0.5) + 0.08 * (block - 0.5));
		// the glaze of a tile mirrors a little of the sky
		if (isTile) wall = wall * 0.90 + vec3(0.030, 0.050, 0.075);
	}
	// rain from a ledge leaves some piers darker, less so on each floor below; a glaze it washes clean
	return wall * (1.0 - (isTile || isBrick ? 0.08 : 0.18) * rain);
}
vec3 deepStone(int part, vec2 w, vec2 slope) {
	float story = fract(seen.w) * 100.0, floors = floor(seen.w), wide = seen.z, tall = story * floors, x = bay.x, y = bay.y, down = tall - y;
	Layout plan = deepLayout(deepPlace());
	bool isBrick = part == ${WALL.BRICK} || part == ${WALL.BRICK_STEP}, isStep = part == ${WALL.STONE_STEP} || part == ${WALL.BRICK_STEP}, isLantern = part == ${WALL.STONE_LANTERN}, isCrown = isLantern || part == ${WALL.STONE_CAP};
	bool isShaft = isBrick || isStep || part == ${WALL.STONE}, hasRooms = isShaft || part == ${WALL.STONE_FOOT};
	vec3 light = deepLight(out1);
	// brick drinks more of the lamps' light than pale stone gives back
	if (isStep || isCrown) light += deepLamps(y) * mix(0.55, 1.0, deepFacing()) * (isBrick ? vec3(0.62, 0.70, 0.85) : vec3(1.0));
	float pitch = isLantern ? 2.6 : plan.pitch, corner = isLantern ? 0.5 : 0.35 * plan.pier + 0.35, count = floor((wide - 2.0 * corner) / pitch + 0.5);
	bool hasBays = (hasRooms || isLantern) && count >= 1.0;
	if (hasBays) pitch = (wide - 2.0 * corner) / count;
	float u = (x - corner) / pitch, du = w.x / pitch, half1 = 0.5 * (isLantern ? 1.3 : plan.pier) / pitch, a = half1, b = 1.0 - half1, v = y / story, dv = w.y / story;
	// counted in panels: one for a pier, one for the wall between two, so a tone ends where the wall does; a floor's ends at the sill
	float k = fract(u), many = k < a || k > b ? 0.5 / a : 1.0 / (b - a), panel1 = 2.0 * floor(u) + (k < a ? k * many : k < b ? 0.5 + (k - a) * many : 1.5 + (k - b) * many) + 0.5, course = v * 5.0;
	float rain = smoothstep(0.45, 0.85, deepTone(vec2(panel1, 0.5), vec2(du * many, 0.0), 3.0)) * exp(-floor(max(down, 0.0) / story) * story / clamp(0.12 * tall, 1.5, 11.0));
	vec3 stone = deepMasonry(isBrick, isShaft && deepSkin() == ${indexOf(skins,"Glazed tile")}, deepTone(vec2(panel1, v - plan.sill), vec2(du * many, dv), 1.0), deepTone(vec2(x / 1.3 + 0.5 * floor(course), course), vec2(w.x / 1.3, dv * 5.0), 2.0), rain);
	// the ledge that ends every tier: a bright edge, its shade under it
	float ledge = min(1.1, tall * 0.3), lip = skyStrip(down, w.y, -1.0, ledge), under = skyStrip(down, w.y, ledge, ledge * 2.1);
	vec3 plain = stone * light * (1.0 + 0.30 * lip - 0.34 * under);
	if (!hasBays) return plain;
	float key = deepKey();
	float inside = skyStrip(x, w.x, corner, wide - corner) * (isLantern ? skyStrip(y, w.y, 0.5, tall - ledge * 2.0) : skyStrip(y, w.y, 0.0, tall));
	// one pier is a little paler than the next; it has a lit edge and a dark one
	float edge = 0.34 / pitch, lit = key > 0.0 ? skyBand(u, du, a - edge, a) : skyBand(u, du, b, b + edge), dim = key > 0.0 ? skyBand(u, du, b, b + edge) : skyBand(u, du, a - edge, a);
	vec3 pier = plain * (0.95 + 0.14 * hash1(vec2(floor(u + 0.5), own))) * (1.0 + 0.22 * lit - 0.20 * dim);
	// between the piers the wall lies 0.35 m back, the glass 0.65 m
	vec2 back = deepHole(u, du, a, b, slope.x * 0.35 / pitch), pane = deepHole(u, du, a, b, slope.x * 0.65 / pitch);
	vec3 flank = stone * light * ((slope.x > 0.0) == (key < 0.0) ? 0.92 : 0.36);
	float shed = 0.75 / pitch, shade = key > 0.0 ? skyBand(u, du, b - shed, b) : skyBand(u, du, a, a + shed);
	if (isLantern) return mix(plain, pier * (1.0 - back.x - back.y) + flank * back.y + vec3(0.030, 0.034, 0.042) * back.x, inside);
	vec2 tier = deepHole(v, dv, plan.sill, plan.head, slope.y * 0.30 / story);
	float sill = skyBand(v, dv, plan.sill - 0.085, plan.sill), glass = pane.x * tier.x;
	// the wall over and under a window: the pier's own, darker by the front's number, or a dark metal band; where floors are joined, each strong band is stone again
	bool isStrong = plan.floors > 1.0 && mod(floor(v + 0.5), plan.floors) < 0.5;
	float tone = isStrong ? 1.0 : plan.panel, isMetal = 1.0 - smoothstep(0.32, 0.40, tone);
	vec3 pale = vec3(0.70, 0.66, 0.60) * light;
	vec3 panel = mix(stone * light * vec3(1.0, 0.95, 0.93) * tone, vec3(0.120, 0.135, 0.155) * light * 1.1, isMetal) * (1.0 - 0.45 * shade / max(0.05, back.x));
	// a sill of pale stone, on brick too; a metal band has only its own thin edge
	panel = mix(panel, isMetal > 0.5 ? vec3(0.24, 0.26, 0.28) * light : isBrick ? pale : stone * light * 1.06, sill);
	// the strong band stands out as far as the piers do
	if (isStrong) panel *= 1.12;
	float opening = (b - a) * pitch, t = (fract(u) - a) * pitch;
	// dark glass keeps a little of the sky, each pane another bit
	vec3 inner = vec3(0.034, 0.047, 0.066) * (0.65 + 0.8 * hash1(vec2(floor(u) + 0.5, deepFloor(v, plan)) + own * 0.0137 + out1.x));
	inner += deepRooms(t, opening, floor(u) * plan.rooms, true, v, w, story, slope.y, plan);
	float bar = skyBand(t / opening * plan.panes + 0.5, w.x / opening * plan.panes, 0.5 - 0.07 * plan.panes / opening, 0.5 + 0.07 * plan.panes / opening);
	inner *= 1.0 - 0.62 * bar;
	float closed = max(0.0, 1.0 - tier.x - tier.y);
	vec3 wall = pier * max(0.0, 1.0 - back.x - back.y);
	// what of the opening is not seen as glass or as the wall set back is its flank
	wall += flank * (back.y * closed + (back.x + back.y - pane.x) * (tier.x + tier.y));
	wall += panel * back.x * closed + stone * light * 0.24 * pane.x * tier.y + inner * glass;
	if (plan.post > 0.0) {
		// a post of wall between windows of one group
		float at1 = plan.split * opening, at2 = opening - at1, h = 0.5 * plan.post, post = skyStrip(t, w.x, at1 - h, at1 + h);
		if (at2 - at1 > h) post += skyStrip(t, w.x, at2 - h, at2 + h);
		wall = mix(wall, plain * 0.84, min(1.0, post));
	}
	return mix(plain, wall, inside);
}
`;var number2=value=>value.toFixed(3),KEY_WAY=`vec2(${number2(KEY[0])}, ${number2(KEY[2])})`,layoutText=({pitch:pitch3,pier,sill,head:head3,panes:panes2,rooms:rooms2,floors,panel:panel2,post=0,split=.5,rib=0})=>`Layout(${[pitch3,pier,sill,head3,panes2,rooms2,floors,panel2,post,split,rib].map(number2).join(", ")})`,evenings={office:{dark:.36,busy:.2,much:2.4},hotel:{dark:.14,busy:.2,much:1.4},apartment:{dark:.12,busy:.22,much:1.6},security:{dark:.5,busy:.2,much:3}},quietOf=({dark,busy,much})=>(1-busy*much)/(1-dark-busy),perUse=text=>Object.keys(uses).map((use2,i)=>`if (tenant == ${i}) return ${text(use2)};`).join(`
	`),LIT4={office:NIGHT2.lit[0],hotel:NIGHT2.lit[1],apartment:NIGHT2.lit[2],security:NIGHT2.lit[2]},WALLS_SURFACE=`
struct Layout { float pitch, pier, sill, head, panes, rooms, floors, panel, post, split, rib; };
Layout deepLayout(int place) {
	${places.map(({place:place2,one:one2})=>`if (place == ${place2}) return ${layoutText(one2)};`).join(`
	`)}
	// not reached: layoutOf stops the build of a wall that has no layout
	return ${layoutText({pitch:1,pier:1,sill:0,head:0,panes:1,rooms:1,floors:1,panel:0})};
}
int deepSkin() { return ((int(seen.y) - 1) % ${field.use}) / ${field.skin}; }
int deepPlace() {
	int skin = deepSkin(), front = (int(seen.y) - 1) % ${field.skin};
	return front * ${KINDS3.length} + ${Object.keys(skins).slice(0,-1).map((skin2,i)=>`(skin == ${i} ? ${KINDS3.indexOf(materialOf(skin2))} : `).join("")}${KINDS3.indexOf(materialOf(Object.keys(skins).at(-1)))}${")".repeat(Object.keys(skins).length-1)};
}
// 1: this wall looks to where the light comes from, 0: away
float deepFacing() { return smoothstep(-0.10, 0.95, dot(out1.xz, normalize(${KEY_WAY}))); }
// the side of an opening the light comes from: 1 along the wall, -1 against it
float deepKey() { return dot(vec2(-out1.z, out1.x), ${KEY_WAY}) < 0.0 ? -1.0 : 1.0; }
// how far a look moves along the wall and up it for each meter it goes in
vec2 deepSlope() {
	vec3 way = at - cameraPosition;
	return vec2(dot(way, vec3(-out1.z, 0.0, out1.x)), way.y) / max(0.08, -dot(way, out1));
}
// An opening from a to b in each unit of p, what lies in it set back by so much that the look moves by move.
// x: the share of the dot that sees the bottom of it, y: the share that sees its far side
vec2 deepHole(float p, float w, float a, float b, float move) {
	float all = skyBand(p, w, a, b), s = clamp(move, a - b, b - a);
	float open = s > 0.0 ? skyBand(p, w, a, b - s) : skyBand(p, w, a - s, b);
	return vec2(open, max(0.0, all - open));
}
// The tone of one block or panel of a wall, 0 to 1: the same all over it, with an edge to the next. p: counted in blocks, w: a dot in blocks. No tone is left where a dot covers more than one.
float deepTone(vec2 p, vec2 w, float salt) {
	vec2 e = floor(p + 0.5), k = clamp((p - e) / clamp(w, 0.001, 1.0) + 0.5, 0.0, 1.0), s = vec2(salt, salt * 1.7) + own * 0.0137 + dot(out1.xz, vec2(7.7, 23.9));
	float low = mix(hash1(e + s - 1.0), hash1(e + s + vec2(0.0, -1.0)), k.x), high = mix(hash1(e + s + vec2(-1.0, 0.0)), hash1(e + s), k.x);
	return mix(mix(low, high, k.y), 0.5, smoothstep(0.7, 1.6, max(w.x, w.y)));
}
// lamps on a ledge, up: meters over it
vec3 deepLamps(float up) { return vec3(0.66, 0.44, 0.23) * exp(-max(up, 0.0) / 5.5); }
// the light on a wall: the night's own fill, the city's warm glow on the side that looks to it, more of it near the streets
vec3 deepLight(vec3 n) {
	float side = deepFacing();
	vec3 light = nightFill(n, at, 1.0) * mix(0.80, 1.10, side);
	light += vec3(0.250, 0.195, 0.140) * side;
	return light + vec3(0.300, 0.200, 0.110) * exp(-max(at.y, 0.0) / 75.0) * mix(0.45, 1.0, side);
}
// which floor's window a dot shows: the change lies in the middle of the closed wall, or a lit room leaves a spark on the window under it
float deepFloor(float v, Layout plan) { return floor(v - 0.5 * (plan.sill + plan.head - 1.0)); }
// how far the evening of this use differs on a floor: x: a dark one's share, y: from here on busy, z: quiet, w: busy
vec4 deepEvening(int tenant) {
	${perUse(use2=>{let one2=evenings[use2];return`vec4(${[one2.dark,1-one2.busy,quietOf(one2),one2.much].map(number2).join(", ")})`})}
	return vec4(0.0);
}
float deepShare(int tenant) {
	${perUse(use2=>LIT4[use2])}
	return 0.0;
}
// Who is still there: x of the room, y of its floor. No floor is lit from end to end.
vec3 deepLamp(vec2 cell, float fade) {
	int tenant = (int(seen.y) - 1) / ${field.use};
	float share = fract(seen.y) * deepShare(tenant);
	vec4 evening = deepEvening(tenant);
	float side = dot(out1.xz, vec2(7.7, 23.9));
	vec3 story = hash3(vec3(cell.y + 0.5, own * 0.031, 4.0)), one = hash3(vec3(cell + vec2(side, 0.5), own * 0.0171));
	float amount = min(0.75, share * (story.x < evening.x ? 0.0 : story.x < evening.y ? evening.z : evening.w));
	vec3 mean = mix(vec3(1.0, 0.72, 0.38), vec3(1.0, 0.86, 0.60), one.x);
	vec3 lamp = skyLamp(cell, story, side, amount, tenant, share, mean);
	return mix(lamp, vec3(0.92, 0.72, 0.45) * amount * 0.9, fade);
}
// A lit room as one sees it from below: its ceiling bright, the wall behind it less, dark things on its floor. y: meters over the sill, high: the window's
float deepRoom(float y, float w, float high, float rise, vec3 luck) {
	float roof = clamp(rise * 5.0, 0.25 * high, 0.72 * high);
	float room = 0.60 + 0.62 * skyStrip(y, w, high - roof, high);
	room *= 1.0 - (0.30 + 0.45 * luck.x) * skyStrip(y, w, 0.0, 0.30 * high);
	// a blind let down some of the way
	return luck.y > 0.72 ? mix(room, 0.72, skyStrip(y, w, high * (0.25 + 0.6 * luck.z), high)) : room;
}
// The lit rooms behind one dot, for both walls. t: meters from the opening's left side, wide: the opening, first: the number of its first room, isShut: a pier on both sides hides the next opening's rooms
vec3 deepRooms(float t, float wide, float first, bool isShut, float v, vec2 w, float story, float rise, Layout plan) {
	float one = wide / plan.rooms, r = t / one, dr = w.x / one, edge = floor(r + 0.5), right = clamp((r - edge) / min(dr, 1.0) + 0.5, 0.0, 1.0), level = deepFloor(v, plan), high = (plan.head - plan.sill) * story;
	float fade = smoothstep(0.8, 1.5, max(dr, w.y / story));
	vec3 sum = vec3(0.0);
	for (int k = 0; k < 2; k += 1) {
		float much = k == 0 ? 1.0 - right : right, room = edge - 1.0 + float(k);
		if (much <= 0.0) continue;
		if (isShut) room = clamp(room, 0.0, plan.rooms - 1.0);
		vec2 cell = vec2(first + room, level);
		vec3 luck = hash3(vec3(cell + 0.5, own * 0.0137 + out1.x));
		sum += much * deepLamp(cell, fade) * mix(deepRoom((v - level - plan.sill) * story, w.y, high, rise, luck), 0.85, fade);
	}
	return sum;
}
${STONE_WALL}
${GLASS_WALL}
vec3 deepWall(int part) {
	// the size of a dot before the first choice
	// in the wide view a rib is about one dot: edges a little softer there, so it does not jump between one dot and two
	vec2 w = max(fwidth(bay), vec2(0.001));
	w *= 1.0 + 0.6 * smoothstep(vec2(0.55), vec2(0.95), w);
	vec2 slope = deepSlope();
	vec3 result = part >= ${WALL.GLASS} ? deepGlass(part, w, slope) : deepStone(part, w, slope);
	// downtown's own air, less of it than before the older walls, or it eats what is drawn here
	float depth = smoothstep(480.0, 875.0, distance(cameraPosition, at));
	return deepAir(mix(result, ${v3(NIGHT2.air)}, ${number2(NIGHT2.depth*.4)} * depth), at);
}
`;var SKYLINE_SURFACE=`
${NIGHT_SURFACE}
${SKY_SURFACE}
${WALLS_SURFACE}
vec3 skylineColor(int part) {
	return part >= ${WALL.STONE} ? deepWall(part) : deepAir(skyWall(part), at);
}
`;var STYLES=[LOFT,FLATS,RETAIL],VERTEX=`attribute vec3 face;
attribute vec4 paint;
attribute vec2 spot;
attribute vec4 look;
attribute float number;
varying vec3 at;
varying vec2 bay;
centroid varying vec4 toned;
flat varying vec3 out1;
flat varying vec4 seen;
flat varying float own;
void main() {
	at = position; bay = spot; toned = paint; out1 = normalize(face); seen = look; own = number;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,SEEN2=`varying vec3 at;
varying vec2 bay;
centroid varying vec4 toned;
flat varying vec3 out1;
flat varying vec4 seen;   // which window, how many are lit, how wide a bay is, how high a floor is
flat varying float own;
`,skylineText=`${NIGHT}
${SEEN2}${SKYLINE_SURFACE}
void main() {
	stepAway();
	gl_FragColor = vec4(dusk(skylineColor(int(seen.x + 0.5))), 1.0);
}`,kitText=styles=>`${NIGHT}
uniform vec4 holes[${KINDS2.length}];
uniform vec2 bars[${KINDS2.length}];
${SEEN2}const int SHOP = ${windowNumber("shop")};
// a window of the kit: its style says how it looks. The number only gives its lamps their luck
const float KIT_LAMP_SEED = 3.0;
${kitSurface(styles)}
vec3 lampColor(float luck) {
	return luck < 0.50 ? vec3(1.0, 0.76, 0.45) : luck < 0.76 ? vec3(0.98, 0.86, 0.64) : luck < 0.88 ? vec3(0.88, 0.60, 0.36) : luck < 0.95 ? vec3(0.80, 0.88, 0.84) : vec3(0.42, 0.60, 0.80);
}
${ROOMS2}
// how much light the street leaves a wall at this height, and a dressed stone in it
float wallShade(float y) { return 0.72 + 0.28 * smoothstep(0.0, 7.0, y); }
float dressedShade(float y) { return mix(wallShade(y), 1.0, 0.72); }
void main() {
	vec3 base = toned.rgb, glow = vec3(0.0);
	int which = int(seen.x + 0.5), style = which / ${EACH};
	which -= style * ${EACH};
	int part = which >= ${PART.BAY} ? which : 0;
	bool stacked = part == ${PART.STACK} || part == ${PART.LIME_STACK} || part == ${PART.SMALL_STACK};
	bool isSmall = part == ${PART.SMALL_STACK} || part == ${PART.SMALL} || part == ${PART.SMALL_GLASS};
	if (needsStyle(part)) takeStyle(style, isSmall);
	bool painted = stacked || part == ${PART.BAY} || part == ${PART.SMALL};
	bool kitGlassFace = part == ${PART.GLASS} || part == ${PART.SMALL_GLASS};
	bool kitWindowFace = kitGlassFace || (painted && seen.y >= 0.0);
	if (part > 0) which = part == ${PART.SHOP} ? SHOP : 0;
	vec4 lamps = lampsAt(at.xz + out1.xz * 1.6);
	float foot = out1.y > 0.5 ? 0.10 * exp(-max(at.y, 0.0) * 0.10) : 0.95 * exp(-max(at.y - 1.5, 0.0) * 0.17);
	vec3 way = at - cameraPosition;
	float deep = 1.0;
	vec2 cell = floor(bay), size = seen.zw, local = bay - cell;
	bool flatShop = part == ${PART.SHOP} && size.x < 0.0;
	if (flatShop) size = abs(size);
	if (stacked) kitStack(bay, seen.zw, cell, size, local);
	vec2 onBay = (local - vec2(0.5, 0.0)) * size, onGlass = onBay;
	// a painted window's own depth: how much of this dot is a side of its hole
	float side1 = 0.0;
	vec3 sideColor = vec3(0.0), sideWay = out1;
	if (part > 0) {
		vec2 p = abs(out1.y) > 0.5 ? at.xz : vec2(dot(at.xz, vec2(-out1.z, out1.x)), at.y);
		if (painted) {
			// brick and stone are worked out for every dot, before the ways part
			bool isShut = !kitWindowFace;
			vec2 dot1 = stacked ? fwidth(bay) : fwidth(bay) * size;
			vec3 brick = kitBrick(p, base), stone = stacked ? kitDressed(p, kStone.rgb) * dressedShade(at.y) / wallShade(at.y) : kitStone(p, kStone.rgb, vec2(0.0), vec2(0.0));
			if (!isShut) { onGlass = kitHole(onBay, kitWindow(size), kDeep.y, normalize(way), dot1, brick, side1, sideColor, sideWay); side1 *= 1.0 - smoothstep(0.15, 0.3, max(dot1.x / size.x, dot1.y / size.y)); }
			base = isSmall ? kitSmall(onBay, onGlass, size, p, dot1, brick, stone, isShut, deep) : kitPainted(onBay, onGlass, size, p, dot1, brick, stone, isShut, deep);
		}
		else if (part == ${PART.SHOP}) base = toned.rgb;
		else if (part == ${PART.CLOTH}) { float s = bay.x * 0.5; base = mix(base, cream[style], clamp((abs(fract(s) - 0.5) - 0.25) / -max(fwidth(s), 1e-4) + 0.5, 0.0, 1.0)); }
		else if (part == ${PART.TEETH}) base = kitTeeth(onBay, size, p, base);
		else if (part == ${PART.ROOF}) base = kitFelt(bay, base);
		else if (part == ${PART.ARCH}) base = kitRings(p, bay, size, base);
		else if (part == ${PART.CASING}) base = kitCasing(p, bay, size.x, base);
		else if (part >= ${PART.ASHLAR}) base = kitFinish(part, p, bay, size, base);
		else if (part >= ${PART.WALL}) base = kitBay(kitGlassFace, onBay, size, p, base, deep);
		else base = part == ${PART.STONE} ? kitStone(p, base, bay * size, size) : kitBrick(p, base);
	} else {
		float grain = texture2D(noiseMap, out1.y > 0.5 ? at.xz * 0.043 : vec2(bay.x * seen.z, at.y) * 0.06).g - 0.5;
		base *= 1.0 + grain * (out1.y > 0.5 ? 0.16 : 0.06);
	}
	float share = 0.0;
	if (kitWindowFace || which > 0) {
		bool isShop = which == SHOP;
		vec4 hole = kitWindowFace ? vec4(kHole.xyz, 0.0) : holes[which];
		vec2 f = local, soft = max(stacked ? fwidth(bay) / size : fwidth(bay), vec2(1e-4));
		vec2 low = hole.xy, high = vec2(1.0 - hole.x, hole.z);
		float blur = max(soft.x, soft.y);
		vec2 edge = smoothstep(low - soft * 0.6, low + soft * 0.6, f) * (1.0 - smoothstep(high - soft * 0.6, high + soft * 0.6, f));
		float open = kitGlassFace || part == ${PART.SHOP} ? 1.0 : edge.x * edge.y;
		// from here on f is where on the bay one sees the glass
		if (painted) f = onGlass / size + vec2(0.5, 0.0);
		vec3 luck = hash3(vec3(cell + 0.5, own * 0.0137 + (kitWindowFace ? KIT_LAMP_SEED : float(which))));
		bool isLit = luck.x < seen.y;
		vec3 lamp = lampColor(fract(luck.y * 7.13)) * (0.62 + 0.42 * luck.z);
		// no shop keeper lights his goods in blue
		if (part == ${PART.SHOP}) lamp = lampColor(fract(luck.y * 7.13) * 0.76) * (0.72 + 0.32 * luck.z);
		vec2 p = clamp((f - low) / (high - low), 0.0, 1.0);
		// a pale sill and lintel, and a course at each floor
		float close = 1.0 - smoothstep(0.05, 0.20, blur);
		if (close > 0.0 && hole.w > 0.5) {
			float sill = step(abs(f.x - 0.5), 0.5 - hole.x + 0.04) * (step(abs(f.y - low.y + 0.025), 0.022) + step(abs(f.y - high.y - 0.025), 0.022));
			base = mix(base, base * 1.25 + 0.075, sill * close * 0.9);
		}
		// bricks in their bond, as long as one can tell them apart
		if (part == 0) {
			vec2 b = vec2(bay.x * seen.z, at.y) / BRICK_SIZE;
			float row = floor(b.y), fades = 1.0 - smoothstep(0.25, 0.6, max(fwidth(b.x), fwidth(b.y)));
			b.x += 0.5 * mod(row, 2.0);
			vec2 joint = abs(fract(b) - 0.5);
			base *= 1.0 + fades * (0.26 * (hash1(vec2(floor(b.x), row)) - 0.5) - 0.24 * max(smoothstep(0.44, 0.47, joint.x), smoothstep(0.38, 0.43, joint.y)));
		}
		vec3 glass = vec3(0.050, 0.092, 0.128) + vec3(0.05, 0.075, 0.09) * p.y + 0.35 * lamps.rgb * exp(-max(at.y, 0.0) * 0.25);
		vec3 toPark = parkAt - at;
		glass += vec3(0.16, 0.19, 0.19) * max(0.0, dot(out1, normalize(toPark))) / (1.0 + pow(length(toPark.xz) / 170.0, 3.0));
		vec3 darkRoom = vec3(0.0);
		if (kitWindowFace && !kIsSash) darkRoom = kitRoom(onGlass, size, normalize(way), cell, luck, deep, lamps.rgb * foot * 0.6, !isLit && blur < 0.045);
		if (part == ${PART.SHOP} && style == ${RETAIL.id}) {
			if (flatShop) {
				bool leaf = seen.w < 0.0;
				float y = f.y * size.y;
				float stile = leaf ? (y < 2.20 ? 0.105 : 0.055) : (abs(seen.y) > 1.0 ? 0.14 : 0.10);
				float head = leaf ? 2.20 : 2.40;
				float edgeX = min(f.x, 1.0 - f.x) * size.x - stile;
				float edgeY = min(y - (leaf ? 0.57 : 0.32), max(head - y - (leaf ? 0.105 : 0.0), y - head - 0.08));
				vec2 aa = max(vec2(0.001), soft * size * 0.5);
				vec2 rim = smoothstep(-aa, aa, vec2(edgeX, edgeY));
				open = rim.x * rim.y;
				f.x = clamp((f.x * size.x - stile) / max(0.01, size.x - 2.0 * stile), 0.0, 1.0);
				size.x -= 2.0 * stile;
			}
			glow = showWindow(f, size, normalize(way), luck.yzx, lamp, glass, blur);
		} else if (kitWindowFace && seen.y > 1.0) glow = kitLanding(onGlass, size, normalize(way), deep, blur);
		else if (isLit) {
			vec3 room = lamp * (0.62 + 0.34 * p.y);
			if (blur < 0.035) room = mix(roomAt(f, size, normalize(way), luck.yzx, lamp, isShop), room, smoothstep(0.018, 0.035, blur));
			// a blind let down some of the way, or curtains at the sides
			if (kitWindowFace && kIsSash) room = kitDress(room, lamp * 1.02, onGlass, size, normalize(way), soft * size, luck);
			else {
			float blind = isShop ? 0.0 : step(0.52, luck.y) * step(1.0 - 0.75 * fract(luck.z * 5.7), p.y), curtain = isShop ? 0.0 : step(luck.y, 0.30) * step(0.33, abs(p.x - 0.5));
			room = mix(room, lamp * (0.74 + 0.10 * sin(p.y * 60.0) * close), max(blind, curtain * 0.8));
			}
			glow = room;
		} else {
			glow = glass;
			// a shop that is shut: its room in the light of the street, with nobody in it
			if (part == ${PART.SHOP}) glow = glass * 0.4 + roomAt(f, size, normalize(way), vec3(0.9, luck.y, 0.2), vec3(0.13, 0.15, 0.17), true);
			// a dark window of the kit: the room, the curtains and the sky in its panes, as long as one can tell them apart
			else if (kitWindowFace && kIsSash) {
				vec3 wash = lightOn(out1, at, lamps.rgb, foot) * mix(1.0, deep, 0.25);
				glow = kitDress(kitDark(onGlass, size, normalize(way), wash), wash, onGlass, size, normalize(way), soft * size, luck);
			}
			else if (part > 0) {
				glow = mix(glow, vec3(0.24, 0.25, 0.25), 0.8 * max(step(luck.y, 0.62) * step(0.30, abs(p.x - 0.5)), 0.8 * step(0.80, luck.y) * step(1.0 - 0.7 * luck.z, p.y))) * mix(1.0, deep, 0.8);
				if (blur < 0.045) glow = mix(darkRoom, glow, smoothstep(0.020, 0.045, blur));
			}
		}
		if (part == 0) {
			vec2 count = bars[which], gap = abs(fract(p * count + 0.5) - 0.5) / count, thick = vec2(0.03, 0.022) / (high - low) * (isShop ? 0.7 : 1.0);
			float bar = max(1.0 - smoothstep(thick.x * 0.5, thick.x * 0.5 + soft.x / (high.x - low.x), gap.x), 1.0 - smoothstep(thick.y * 0.5, thick.y * 0.5 + soft.y / (high.y - low.y), gap.y)) * (1.0 - smoothstep(0.03, 0.16, blur));
			vec3 wood = hole.w > 0.5 ? vec3(0.34, 0.40, 0.42) : vec3(0.075, 0.115, 0.145);
			glow = mix(glow, wood * (0.5 + lamps.rgb * foot + (isLit ? 0.25 : 0.0)), bar);
		} else if (part == ${PART.SHOP}) {
			// the board over it throws its shade on the head of the pane, and the street lies faintly in the glass
			glow *= 1.0 - 0.35 * smoothstep(0.90, 1.0, f.y);
			glow += vec3(0.055, 0.075, 0.090) * smoothstep(0.42, 0.80, cloudAt(vec2(onBay.x + onBay.y * 0.55, onBay.y * 0.12) / 0.85 + own));
		} else {
			float glassy;
			vec4 frame1;
			if (kIsSash) frame1 = kitSash(onGlass, size, normalize(way), soft * size, glassy);
			else frame1 = kitBars(onGlass, size, glassy);
			if (isLit) glow *= mix(1.0, deep, 0.35) * (1.0 + 0.35 * smoothstep(0.012, 0.03, blur));
			float frameLight = (1.0 - kFrameShade) + kFrameShade * deep;
			glow = mix(glow * glassy, frame1.rgb * (lightOn(out1, at, lamps.rgb, foot) * frameLight + (isLit ? 0.12 : 0.0)), frame1.a);
		}
		// too far to tell one window from the next: what they are together
		float together = smoothstep(0.55, 1.15, blur);
		if (part == ${PART.SHOP} && style == ${RETAIL.id}) together = 0.0;
		float area = (high.x - low.x) * (high.y - low.y);
		vec3 mean = mix(vec3(0.06, 0.10, 0.14), vec3(0.92, 0.68, 0.40), seen.y * 0.75);
		glow = mix(glow, mean, together);
		share = mix(open, area, together);
	}
	// what glows by itself: signs, lamps, roof windows
	glow = mix(glow, toned.rgb, toned.a);
	share = max(share, toned.a);
	float groundShade = out1.y > 0.5 ? 1.0 : wallShade(at.y);
	if (part == ${PART.ASHLAR}) groundShade = out1.y > 0.5 ? 0.84 : dressedShade(at.y);
	#ifndef DAYLIGHT
	if (part == ${PART.ASHLAR}) base *= nightTrim(${STONE_NIGHT});
	#endif
	vec3 c = mix(base * (painted ? 1.0 : deep) * lightOn(out1, at, lamps.rgb, foot) * groundShade, glow, share);
	// the sides of a painted hole stand before its glass
	if (side1 > 0.0) c = mix(c, sideColor * lightOn(sideWay, at, lamps.rgb, foot) * groundShade, side1 * share);
	stepAway();
	gl_FragColor = vec4(dusk(inHaze(c, at)), 1.0);
}`;function houseMaterials(uniforms,styles=STYLES){let shared={...uniforms,...styleUniforms(styles),holes:{value:KINDS2.map(name2=>{let{side:side4,foot:foot3,head:head3,frame}=WINDOWS[name2];return new Vector45(side4,foot3,head3,frame)})},bars:{value:KINDS2.map(name2=>new Vector23(...WINDOWS[name2].panes))}},texts={skyline:skylineText,kit:kitText(styles)};return PROGRAMS.map(({name:name2,isSkyline,kinds})=>new ShaderMaterial9({name:`houses, ${name2}`,uniforms:shared,vertexShader:VERTEX,fragmentShader:answered(isSkyline?texts.skyline:texts.kit,kinds)}))}import{DoubleSide as DoubleSide3,IcosahedronGeometry,InstancedBufferAttribute as InstancedBufferAttribute2,InstancedBufferGeometry as InstancedBufferGeometry2,Mesh as Mesh5,ShaderMaterial as ShaderMaterial10}from"three";function plantMaterial(uniforms,isNear){return new ShaderMaterial10({name:"plants",uniforms,side:isNear?DoubleSide3:0,defines:isNear?{NEAR:1}:{},vertexShader:`uniform float time;
attribute vec3 face;
attribute vec4 paint;
attribute vec4 place;   // where, and how big
attribute vec3 turned;  // its turn as cosine and sine, and its own luck
varying vec3 at;
varying vec3 out1;
varying vec4 toned;
varying vec3 own;
varying float up;
void main() {
	vec3 p = position * vec3(1.0, 0.94 + 0.16 * fract(turned.z * 13.0), 1.0), n = face;
	p.xz = vec2(p.x * turned.x + p.z * turned.y, p.z * turned.x - p.x * turned.y);
	n.xz = vec2(n.x * turned.x + n.z * turned.y, n.z * turned.x - n.x * turned.y);
	own = position;
	up = position.y;
	p *= place.w;
	float air = paint.a * (p.y * 0.006);
	p.xz += air * vec2(sin(time * 1.1 + place.x * 0.31 + p.y * 0.4), cos(time * 0.9 + place.z * 0.27));
	at = p + place.xyz;
	out1 = n;
	toned = paint;
	// from yellow green to blue green, light and dark
	vec3 off = vec3(0.92 + 0.44 * turned.z, 0.92 + 0.20 * fract(turned.z * 7.0), 0.66 + 0.22 * fract(turned.z * 3.0));
	if (paint.a > 0.5) toned.rgb *= off;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}`,fragmentShader:`${NIGHT}
varying vec3 at;
varying vec3 out1;
varying vec4 toned;
varying vec3 own;
varying float up;
// leaves in the round: two sheets of the noise, one over the other
float leavesAt(vec3 p) {
	float k = floor(p.y), f = p.y - k;
	return mix(texture2D(noiseMap, p.xz / 256.0 + k * vec2(0.371, 0.613)).r, texture2D(noiseMap, p.xz / 256.0 + (k + 1.0) * vec2(0.371, 0.613)).r, f * f * (3.0 - 2.0 * f));
}
void main() {
	stepAway();
	vec3 n = normalize(out1), c = toned.rgb;
	vec4 lamps = lampsAt(at.xz);
	if (toned.a > 0.5) {
		float leaf = leavesAt(own * 9.0), broad = leavesAt(own * 2.6 + 40.0);
#ifdef NEAR
		// the edge is leaves, not a line
		float rim = abs(dot(normalize(cameraPosition - at), n));
		float ragged = leavesAt(own * 6.0 + 90.0);
		if (rim < 0.42 && ragged > 0.42 + rim * 1.4) discard;
		c *= 0.70 + 0.60 * smoothstep(0.2, 0.8, leaf);
#else
		c *= 0.80 + 0.40 * leaf;
#endif
		c *= 0.80 + 0.40 * broad;
	}
	// a lamp stands under a street tree: its crown is lit from below and through its leaves
	float below = exp(-max(at.y - 3.0, 0.0) * 0.21) * (0.62 - 0.38 * n.y);
	vec3 light = lightOn(n, at, lamps.rgb, below * 1.25);
	c *= light;
	// trial: by night leaves are nearly as dark as the game's own trees
	if (toned.a > 0.5) c *= vec3(0.44, 0.52, 0.66);
	c += toned.a * lamps.rgb * vec3(0.10, 0.11, 0.03) * below;
	gl_FragColor = vec4(dusk(inHaze(c, at)), 1.0);
}`})}import{BackSide,IcosahedronGeometry as IcosahedronGeometry2,Mesh as Mesh6,ShaderMaterial as ShaderMaterial11,Vector3 as Vector34}from"three";function makeSky(uniforms){let own2={...uniforms,moonAt:{value:new Vector34(.4,.42,-.8).normalize()},starry:{value:.4},cloudy:{value:.6}},mesh=new Mesh6(new IcosahedronGeometry2(1,3),new ShaderMaterial11({name:"sky",side:BackSide,depthWrite:!1,depthTest:!1,uniforms:own2,vertexShader:`varying vec3 way;
void main() {
	way = position;
	gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 1000.0, 1.0);
}`,fragmentShader:`${NIGHT}
uniform vec3 moonAt;
uniform float starry;
uniform float cloudy;
varying vec3 way;
float softly(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return texture2D(noiseMap, (i + f + 0.5) / 256.0).r; }
float heaped(vec2 p) { return softly(p) * 0.50 + softly(p * 2.13 + 17.0) * 0.27 + softly(p * 4.41 + 41.0) * 0.15 + softly(p * 9.1 + 7.0) * 0.08; }
// clouds in level banks: noise round the sky and up it, finer toward the horizon; it closes on itself behind one's back. The sharp level of the noise by name: where the ring closes, the jump would pick the blurred one and leave a line
float ringed(vec2 p, float around) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, around), b = mod(i.x + 1.0, around); return mix(textureLod(noiseMap, (vec2(a, i.y + f.y) + 0.5) / 256.0, 0.0).r, textureLod(noiseMap, (vec2(b, i.y + f.y) + 0.5) / 256.0, 0.0).r, f.x); }
float banked(float turn, float v) {
	return ringed(vec2(turn * 13.0, v), 13.0) * 0.46 + ringed(vec2(turn * 31.0, v * 1.9 + 9.0), 31.0) * 0.27 + ringed(vec2(turn * 71.0, v * 3.9 + 23.0), 71.0) * 0.17 + ringed(vec2(turn * 157.0, v * 7.7 + 51.0), 157.0) * 0.10;
}
void main() {
	vec3 d = normalize(way);
	float up = max(d.y, 0.0);
	vec3 c = skyAt(d);
	float toward = towardTown(d.xz);
	// two sheets of cloud: a high thin one drawn out by the wind, and low banks whose undersides take the town's light
	vec2 flat1 = d.xz / (up + 0.10);
	float high = heaped(vec2(flat1.x * 1.1 + flat1.y * 0.5, flat1.y * 2.9 - flat1.x * 0.7) * 1.25 + vec2(time * 0.006, 0.0));
	float turn = atan(d.x, -d.z) / 6.2831853 + 0.5 + time * 0.00022, rise = 3.3 * log(up + 0.10) + 40.0;
	float low = banked(turn, rise), beyond = banked(turn, rise - 0.42);
	high = smoothstep(0.46, 0.80, high) * smoothstep(0.03, 0.22, up);
	float thick = smoothstep(0.60 - 0.18 * cloudy, 0.84 - 0.16 * cloudy, low);
	float below = clamp(0.5 + (low - beyond) * 3.2, 0.0, 1.0);
	low = thick * smoothstep(0.01, 0.07, up) * (1.0 - smoothstep(0.42, 0.80, up));
	float cover = clamp(high * 0.26 + low * 0.92, 0.0, 1.0);
	// stars: few over a town, more overhead
	vec2 q = d.xz / (1.0 + up) * 120.0, cell = floor(q);
	vec3 luck = hash3(vec3(cell, 3.0));
	float near = length(q - cell - 0.25 - 0.5 * luck.xy), wide = max(0.07, fwidth(q.x) * 0.9), many = mix(0.955, 0.80, starry * smoothstep(0.1, 0.7, up));
	float star = step(many, luck.z) * (1.0 - smoothstep(wide * 0.25, wide, near)) * smoothstep(0.10, 0.50, up) * (0.35 + 0.65 * hash1(cell + 9.0));
	star *= 0.86 + 0.14 * sin(time * (1.0 + 2.0 * luck.x) + luck.y * 40.0);
	c += mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.90, 0.74), luck.x) * star * (0.45 + 0.55 * starry) * (1.0 - cover);
	// the moon, three days old
	float off = acos(clamp(dot(d, moonAt), -1.0, 1.0));
	vec3 side = normalize(vec3(-moonAt.z, 0.55, moonAt.x));
	float edge = fwidth(off) + 0.0004, disc = 1.0 - smoothstep(0.0235 - edge, 0.0235 + edge, off);
	float dark = 1.0 - smoothstep(0.0235 - edge, 0.0235 + edge, acos(clamp(dot(d, normalize(moonAt + side * 0.0115)), -1.0, 1.0)));
	c = mix(c, vec3(0.070, 0.118, 0.176), disc * dark);
	c += vec3(0.98, 0.94, 0.82) * disc * (1.0 - dark) * (1.0 - cover * 0.7);
	c += vec3(0.13, 0.145, 0.14) * (exp(-off * 26.0) + 0.35 * exp(-off * 7.0));
	// clouds take the town's light on their undersides, more the nearer it is
	float under = (0.16 + 0.84 * exp(-up * 2.1)) * (0.30 + 0.70 * pow(toward, 2.5)) * townGlow;
	// the thin edge lets the light through, the heavy middle keeps its own shade
	vec3 lit = mix(vec3(0.060, 0.115, 0.170), vec3(0.105, 0.175, 0.235), 1.0 - thick * 0.6);
	lit += vec3(0.32, 0.195, 0.115) * under * (0.22 + 0.78 * below) * (0.55 + 0.45 * thick);
	lit += vec3(0.42, 0.46, 0.46) * exp(-off * 5.5) * (1.0 - thick * 0.75);
	c = mix(c, lit, cover * 0.86);
	// a plane on its way in, its lights blinking
	float a = time * 0.011 - 0.9;
	vec3 plane = normalize(vec3(sin(a), 0.30 + 0.05 * sin(a * 2.0), -cos(a)));
	float gap = length(d - plane), dotty = max(0.0016, fwidth(gap) * 1.2);
	c += (1.0 - smoothstep(dotty * 0.4, dotty, gap)) * (step(0.86, fract(time * 0.9)) * vec3(1.0, 1.0, 0.96) + vec3(0.55, 0.16, 0.12)) * (1.0 - 0.6 * cover);
	// a grain finer than a color step, so that no bands show
	c += (hash1(gl_FragCoord.xy) - 0.5) / 200.0;
	gl_FragColor = vec4(dusk(c), 1.0);
}`}));return mesh.frustumCulled=!1,mesh.renderOrder=-20,{mesh,uniforms:own2}}function makeLook(quiet,noise){let object=new Group2,built=new Group2,uniforms=nightUniforms(quiet,noise),sky=makeSky(uniforms),materials2={ground:groundMaterial(uniforms),houses:houseMaterials(uniforms),near:plantMaterial(uniforms,!0),far:plantMaterial(uniforms,!1),things:thingMaterial(uniforms),beams:beamMaterial(uniforms),lights:lightMaterial(uniforms),signs:signMaterial(uniforms),arrivalSigns:signMaterial(uniforms)},{houses,...others}=materials2,named=new Map([...Object.entries(others),...houses.map(one2=>[one2.name,one2])]),names=new Map([...named].map(([name2,one2])=>[one2,name2])),{townGlow,townWay,gridWay,parkAt,lampMap}=uniforms,{starry,cloudy}=sky.uniforms,numbers={townGlow,starry,cloudy},vectors2={townWay,gridWay,parkAt};return object.add(sky.mesh,built),{object,built,uniforms,sky,materials:materials2,named(name2){let one2=named.get(name2);if(!one2)throw new Error(`the city has no material ${name2}`);return one2},nameOf(material){let name2=names.get(material);if(!name2)throw new Error(`${material.name} is no material of the city`);return name2},samples:()=>houses.map(houseSample),*painting(){yield*paintSigns(materials2.signs,SHOPS),yield*paintSigns(materials2.arrivalSigns,ARRIVAL)},values:()=>({numbers:Object.fromEntries(Object.entries(numbers).map(([name2,{value}])=>[name2,value])),vectors:Object.fromEntries(Object.entries(vectors2).map(([name2,{value}])=>[name2,value.toArray()]))}),setValues(given,lamps){for(let[name2,one2]of Object.entries(numbers))one2.value=given.numbers[name2];for(let[name2,one2]of Object.entries(vectors2))one2.value.fromArray(given.vectors[name2]);lampMap.value?.dispose(),lampMap.value=lampTexture(lamps)},clear(){for(let mesh of[...built.children])built.remove(mesh),mesh.geometry.dispose();lampMap.value?.dispose()},dispose(){this.clear();for(let one2 of[...named.values(),sky.mesh.material])one2.dispose();sky.mesh.geometry.dispose()}}}var KINDS4={Float32Array,Uint32Array,Uint16Array,Uint8Array,Int8Array},START=8,upTo4=n=>Math.ceil(n/4)*4;function fromBlock(buffer){let view=new DataView(buffer),long=view.getUint32(4,!0);if(view.getUint32(0,!0)!==buffer.byteLength)throw new Error(`the block says it has ${view.getUint32(0,!0)} bytes, and has ${buffer.byteLength}`);let{head:head3,lists}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,START,long))),start2=upTo4(START+long);return{head:head3,arrays:lists.map(([kind,from,length])=>new KINDS4[kind](buffer,start2+from,length))}}import{BufferAttribute as BufferAttribute6,BufferGeometry as BufferGeometry6,InstancedBufferAttribute as InstancedBufferAttribute3,InstancedBufferGeometry as InstancedBufferGeometry3,Sphere as Sphere2}from"three";var isStepped=mesh=>Object.hasOwn(mesh,"onBeforeRender");function rebuilt({meshes,attributes},arrays,meshOf2){let made2=attributes.map(({array,size,isShare,isEach})=>new(isEach?InstancedBufferAttribute3:BufferAttribute6)(arrays[array],size,isShare));return meshes.map(({name:name2,kind,isStepped:wasStepped,material,renderOrder,frustumCulled,isRest,count,sphere:[x,y,z,radius],index,attributes:own2})=>{let geometry=count===null?new BufferGeometry6:new InstancedBufferGeometry3;count!==null&&(geometry.instanceCount=count),index!==null&&geometry.setIndex(made2[index]);for(let[key,i]of Object.entries(own2))geometry.setAttribute(key,made2[i]);geometry.boundingSphere=new Sphere2,geometry.boundingSphere.center.set(x,y,z),geometry.boundingSphere.radius=radius;let mesh=meshOf2(geometry,material);if(mesh.type!==kind||isStepped(mesh)!==wasStepped)throw new Error(`${name2} was stored as another kind of mesh`);return Object.assign(mesh,{name:name2,renderOrder,frustumCulled,matrixAutoUpdate:!1}),mesh.userData.isRest=isRest,mesh})}function makeCity({noise}){let object=new Group3,look2=makeLook({value:0},noise),{built}=look2;object.add(look2.object);let meshOf2=(geometry,name2)=>(name2==="lights"?lightPoints:(...both)=>new Mesh7(...both))(geometry,look2.named(name2));return{object,samples:look2.samples,painting:look2.painting,show(buffer,key){let{head:head3,arrays}=fromBlock(buffer);if(head3.park!==key)throw new Error("the stored city was made for another shape of this park");look2.clear(),look2.setValues(head3.values,arrays[0]),object.position.fromArray(head3.at),built.add(...rebuilt(head3,arrays,meshOf2))},meshes:()=>[look2.sky.mesh,...built.children],showRest(isOn){for(let mesh of built.children)mesh.userData.isRest&&(mesh.visible=isOn)},dispose:()=>look2.dispose()}}export{fromBlock,makeCity};
