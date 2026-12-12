import {D,L,M,P,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from './tools';

export const architectureNextSite:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(architectureNextSite,name,model(...args));
const dim='#677b92', slate='#22374e', mint='#68d9bd', rose='#fa9d88', tau=Math.PI*2;
const limit=(x:number,low:number,high:number)=>Math.min(high,Math.max(low,x));
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const shape=(points:Point[],ink:string,edge=ink)=>({...L([...points,points[0]],edge,1),fill:ink});
const box=(x:number,y:number,w:number,h:number,ink:string,edge=ink)=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],ink,edge);
const label=(x:number,y:number,name:string,color=white)=>D(x,y,1,color,name);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.78+1.56*(value-min)/(max-min),y] as Point,min:[-.78,y] as Point,max:[.78,y] as Point
});
const guide=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.3);
const hue=(a:number[],b:number[],t:number)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],limit(t,0,1)))).join(',')+')';
const signed=(u:number)=>u>=0?hue([30,48,62],[224,142,103],u):hue([30,48,62],[85,187,192],-u);

const thermalW=25,thermalH=21;
export function solveThermalBridge(outside:number,breakDepth:number,slabThickness:number){
 const inside=22,dx=.43/(thermalW-1),dy=1.08/(thermalH-1);
 const k=Array.from({length:thermalW*thermalH},(_,i)=>{
  const x=i%thermalW*dx,y=Math.abs(Math.floor(i/thermalW)*dy-.54);
  return y<slabThickness/2&&x<.43-breakDepth?1.65:.047;
 });
 const temperature=k.map((_,i)=>lerp(inside,outside,(i%thermalW)/(thermalW-1)));
 const interfaceK=(a:number,b:number)=>2*a*b/(a+b);
 const weights=k.map((a,i)=>{
  const r=Math.floor(i/thermalW);
  return [interfaceK(a,k[i-1]??a)/dx**2,interfaceK(a,k[i+1]??a)/dx**2,
   r?interfaceK(a,k[i-thermalW])/dy**2:0,r<thermalH-1?interfaceK(a,k[i+thermalW])/dy**2:0];
 });
 for(let sweep=0;sweep<650;sweep++){
  let change=0;
  for(let y=0;y<thermalH;y++)for(let x=1;x<thermalW-1;x++){
   const i=y*thermalW+x,[l,r,b,t]=weights[i];
   const value=(l*temperature[i-1]+r*temperature[i+1]+b*(temperature[i-thermalW]??0)+t*(temperature[i+thermalW]??0))/(l+r+b+t);
   const update=1.42*(value-temperature[i]);temperature[i]+=update;
   change=Math.max(change,Math.abs(update));
  }
  if(change<1e-6)break;
 }
 const rowFlux=Array.from({length:thermalH},(_,y)=>{
  const i=y*thermalW;return interfaceK(k[i],k[i+1])*(inside-temperature[i+1])/dx;
 });
 const heat=rowFlux.reduce((q,f,y)=>q+f*dy*(y===0||y===thermalH-1?.5:1),0);
 return {temperature,k,rowFlux,heat,reference:.047*(inside-outside)/.43*1.08};
}
add('Thermal bridge at a slab edge',[
 P('Outdoor boundary',-15,17,1,1,'°C'),P('Continuous exterior insulation',0,.22,.01,.07,'m'),
 P('Conductive slab thickness',.10,.42,.01,.23,'m'),P('Section probe height',0,100,1,52,'%')
],String.raw`\nabla\cdot(k\nabla T)=0,\qquad q''=-k\,\partial T/\partial x`,
 'Add continuous insulation outside a conductive slab edge. Follow the heat map and compare flux down the indoor boundary with an insulated reference wall. The steady 2D calculation uses fixed-temperature faces, perfect contact, and insulated top and bottom.',
 ([outside,layer,slab,probe])=>{
  const {temperature,k,rowFlux,heat,reference}=solveThermalBridge(outside,layer,slab),row=Math.round(probe/100*(thermalH-1));
  const cell=(x:number,y:number):Point=>[-.78+x*.041,-.55+y*.057];
  const scale=Math.max(1,...rowFlux.map(Math.abs));
  const flux=(y:number):Point=>[.35+.43*rowFlux[y]/scale,cell(0,y)[1]];
  const h={label:'section probe height',parameter:3,at:[-.87,cell(0,row)[1]] as Point,min:[-.87,cell(0,0)[1]] as Point,max:[-.87,cell(0,thermalH-1)[1]] as Point};
  return {lines:[...temperature.map((t,i)=>box(...cell(i%thermalW,Math.floor(i/thermalW)),.043,.059,
    hue([40,90,167],[245,151,100],(t-outside)/(22-outside)))),
    L([[.35,-.55],[.35,.64]],dim),L(rowFlux.map((_,i)=>flux(i)),gold,2.6),
    L([[h.at[0],h.at[1]],[.80,h.at[1]]],white,1.1),L([h.min,h.max],dim)],
   dots:[D(...h.at,5,gold),D(...flux(row),5,gold),label(-.79,.84,'Slab-edge temperature'),label(.37,.83,'Indoor heat flux',gold)],
   handles:[h],metrics:[M('Probe boundary flux',rowFlux[row],'W/m²'),M('Heat per meter of slab edge',heat,'W/m'),
    M('Extra heat over insulated wall',heat-reference,'W/m'),M('Conductivity at midwall probe',k[row*thermalW+12],'W/(m·K)')],
   data:[{label:'Indoor-boundary heat flux by elevation fraction',points:rowFlux.map((q,i)=>[i/(thermalH-1),q])}]};
 });

type Segment=[Point,Point];
const room:Point[]=[[-.91,-.72],[.91,-.72],[.91,.70],[-.91,.70]];
const roomEdges:Segment[]=room.map((p,i)=>[p,room[(i+1)%room.length]]);
const backdrop:Segment[]=[[[-.48,-.72],[-.48,-.12]],[[.15,-.07],[.15,.70]],[[.59,-.16],[.91,-.16]],
 [[-.91,.34],[-.61,.34]],[[.54,.24],[.68,.54]]];
const cross=([ax,ay]:Point,[bx,by]:Point)=>ax*by-ay*bx;
export function isovist(x:number,y:number,facing:number,aperture:number,partition:number){
 const eye:Point=[x,y],doors:Segment[]=partition?[[[-.48,-.12],[-.05,-.12]]]:[];
 const walls=[...roomEdges,...backdrop,...doors];
 const cast=(angle:number):Point=>{
  const direction:Point=[Math.cos(angle),Math.sin(angle)];
  let nearest=3;
  for(const [[ax,ay],[bx,by]] of walls){
   const side:Point=[bx-ax,by-ay],delta:Point=[ax-x,ay-y],denominator=cross(direction,side);
   if(Math.abs(denominator)<1e-9)continue;
   const t=cross(delta,side)/denominator,u=cross(delta,direction)/denominator;
   if(t>1e-7&&u>=0&&u<=1&&t<nearest)nearest=t;
  }
  return [x+nearest*direction[0],y+nearest*direction[1]];
 };
 const start=(facing-aperture*.5)*rad,size=aperture*rad;
 const angles=Array.from({length:181},(_,i)=>size*i/180);
 for(const segment of walls)for(const [xx,yy] of segment){
  const a=(Math.atan2(yy-y,xx-x)-start+tau*3)%tau;
  for(const epsilon of [-1e-5,1e-5])if(a+epsilon>0&&a+epsilon<size)angles.push(a+epsilon);
 }
 const points=angles.sort((a,b)=>a-b).map(a=>cast(start+a));
 const boundary=aperture===360?points:[eye,...points];
 const area=Math.abs(boundary.reduce((s,p,i)=>s+cross(p,boundary[(i+1)%boundary.length]),0))/2;
 return {eye,points,walls,boundary,area};
}
add('View corridor isovist',[
 P('Observer x',-.37,.77,.01,-.28),P('Observer y',-.56,-.21,.01,-.41),
 P('Facing direction',-180,180,1,48,'°'),P('Field of view',30,360,1,145,'°'),
 select('Corridor screen',['Open','Closed'])
],String.raw`\mathcal V(p)=\{q:[p,q]\cap\text{wall}=\varnothing\}`,
 'Move the observer and rotate the sight cone through the plan. A wall stops each ray at the first hit. Compare what the open corridor reveals with the screen closed, then widen the cone to a full isovist.',
 ([x,y,facing,aperture,screen])=>{
  const view=isovist(x,y,facing,aperture,screen);
  const h={label:'observer x',parameter:0,at:view.eye,min:[-.37,y] as Point,max:[.77,y] as Point};
  return {lines:[shape(room,slate,dim),shape(view.boundary,'#3a7473',mint),
    ...view.points.filter((_,i)=>i%11===0).map(p=>L([view.eye,p],'#64ada7',.8)),...view.walls.map(w=>L(w,white,3.5))],
   dots:[D(...view.eye,5,gold),label(-.86,.87,'First-hit viewshed')],
   handles:[h],metrics:[M('Visible plan area',view.area,'plan units²'),
    M('Share of plan',view.area/(1.82*1.42)*100,'%'),M('Maximum visible ray',Math.max(...view.points.map(p=>Math.hypot(p[0]-x,p[1]-y))),'plan units')],
   data:[{label:'Visible polygon x/y coordinates',points:view.boundary}]};
 });

export function gradingSurface(x:number,z:number,crown:number,pitch:number){
 const existing=.83*Math.exp(-((x+.41)**2+(z-.17)**2)*3.8)-.71*Math.exp(-((x-.56)**2+(z+.30)**2)*3.5)+.24*z;
 return {existing,proposed:crown+pitch*x};
}
add('Cut and fill earthworks',[
 P('Proposed level offset',-.60,.60,.01,.13,'m'),P('Cross slope',-.36,.36,.01,.11),
 P('Section station',-1,1,.02,.18),select('Map overlay',['Cut and fill','Existing elevation'])
],String.raw`V_{\rm fill}=\sum_i A_i\max(0,h_i^*-h_i),\quad V_{\rm cut}=\sum_i A_i\max(0,h_i-h_i^*)`,
 'Move the proposed plane up or down and balance cut and fill on a 36 m square site. The plan highlights where to excavate or add material. The section shows both surfaces at the selected station. Cell quantities omit compaction and shrinkage.',
 ([level,pitch,station,mode])=>{
  let cut=0,fillVolume=0;
  const n=28,tiles=Array.from({length:n*n},(_,i)=>{
   const a=i%n,b=Math.floor(i/n),x=-1+(a+.5)*2/n,z=-1+(b+.5)*2/n,{existing,proposed}=gradingSurface(x,z,level,pitch);
   const diff=proposed-existing,cellArea=(36/n)**2;
   cut+=Math.max(0,-diff)*cellArea;fillVolume+=Math.max(0,diff)*cellArea;
   return box(-.85+a*1.05/n,-.56+b*1.20/n,1.05/n+.001,1.20/n+.001,
    mode?hue([25,43,74],[226,184,117],(existing+.83)/1.7):signed(diff/.83));
  });
  const h=rail('section station',2,station,-1,1);
  const plot=(x:number,v:number):Point=>[.29+(x+1)*.26,.14+v*.40];
  const section=(proposed:boolean)=>path(88,u=>{const x=lerp(-1,1,u),g=gradingSurface(x,station,level,pitch);return plot(x,proposed?g.proposed:g.existing);});
  return {lines:[...tiles,L([[-.85,.04+.6*station],[.20,.04+.6*station]],gold,1.6),L(section(false),cyan,2.2),L(section(true),gold,2.2),guide(h)],
   dots:[D(...h.at,5,gold),label(-.83,.83,mode?'Existing elevation':'Cut / fill map'),label(.29,.83,'Site section'),
    label(.29,-.43,'Existing',cyan),label(.29,-.56,'Proposed',gold)],
   handles:[h],metrics:[M('Cut volume',cut,'m³'),M('Fill volume',fillVolume,'m³'),M('Net imported volume',fillVolume-cut,'m³')],
   data:[{label:'Proposed minus existing elevation by section coordinate',points:path(88,u=>{const x=lerp(-1,1,u),g=gradingSurface(x,station,level,pitch);return [x,g.proposed-g.existing];})}]};
 });

const saturation=(t:number)=>610.94*Math.exp(17.625*t/(243.04+t));
const dew=(pressure:number)=>{const a=Math.log(pressure/610.94);return 243.04*a/(17.625-a);};
export function wallMoisture(indoorRH:number,outside:number,retarder:number,placement:number){
 const layerT=[.21,1.7,.14,.31],baseV=[.38,.21,1.7,.14];
 const rV=baseV.map((v,i)=>v+(i===(placement?2:0)?retarder:0));
 const totalT=layerT.reduce((a,b)=>a+b),totalV=rV.reduce((a,b)=>a+b);
 const pin=saturation(22)*indoorRH/100,pout=.72*saturation(outside);
 let heat=0,vapor=0;
 const profiles=[{t:22,p:pin,d:dew(pin)}];
 for(let i=0;i<4;i++){
  heat+=layerT[i]/totalT;vapor+=rV[i]/totalV;
  const t=lerp(22,outside,heat),p=lerp(pin,pout,vapor);
  profiles.push({t,p,d:dew(p)});
 }
 return profiles;
}
add('Condensation dew point in a wall',[
 P('Indoor relative humidity',28,83,1,61,'%'),P('Outdoor temperature',-20,12,1,-7,'°C'),
 P('Vapor retarder resistance',0,12,.25,4.75),select('Retarder position',['Warm side','Cold side'],1)
],String.raw`p_v>p_{\rm sat}(T)\quad\Leftrightarrow\quad T<T_{\rm dew}(p_v)`,
 'Move the vapor retarder between the warm and cold sides. Compare local temperature with the dew point implied by the modeled vapor pressure. The steady teaching model flags an interface when its temperature is below its dew point. It omits drying, air leaks, and moisture storage.',
 ([rh,outside,retarder,placement])=>{
  const profiles=wallMoisture(rh,outside,retarder,placement),colors=['#485472','#334b5a','#49546a','#2a4562'];
  const x=(i:number)=>-.81+i*.406,y=(temp:number)=>-.56+1.17*(temp+28)/54;
  const series=(key:'t'|'d')=>profiles.map((p,i):Point=>[x(i),y(p[key])]);
  const risk=profiles.map((p,i)=>({gap:p.t-p.d,i})).sort((a,b)=>a.gap-b.gap)[0];
  const h=rail('indoor humidity',0,rh,28,83);
  return {lines:[...colors.map((c,i)=>box(x(i),-.58,.406,1.26,c)),
    L([[x(placement?3:1),-.58],[x(placement?3:1),.68]],violet,3),L(series('t'),cyan,2.8),L(series('d'),gold,2.6),guide(h)],
   dots:[...profiles.map((p,i)=>D(x(i),y(p.t),p.t<p.d?6:3,p.t<p.d?rose:cyan)),D(...h.at,5,gold),
    label(-.82,.86,'Layer temperature',cyan),label(.22,.86,'Local dew point',gold)],
   handles:[h],metrics:[M('Indoor dew point',profiles[0].d,'°C'),M('Smallest temperature margin',risk.gap,'°C'),
    M('Interface with smallest margin',risk.i),['Modeled interface result',risk.gap<0?'Potential condensation':'Above local dew point']],
   data:[{label:'Interface temperature (°C)',points:profiles.map((p,i)=>[i,p.t])},{label:'Interface dew point (°C)',points:profiles.map((p,i)=>[i,p.d])}]};
 });

const junctions:Point[]=[[-.70,-.47],[-.65,.03],[-.61,.58],[-.13,-.42],[-.14,.06],[-.09,.59],[.49,-.52],[.45,.05],[.67,.47]];
const routes:[number,number,number][]=[[0,1,.02],[1,2,.10],[0,3,.03],[1,4,.042],[2,5,.056],
 [3,4,.08],[3,6,.016],[4,5,.02],[4,7,.031],[5,8,.05],[6,7,.046],[7,8,.04],[2,4,.09],[4,6,.10]];
export function accessibilityRoute(start:number,gradeLimit:number,closeGate:number){
 const distances=junctions.map(()=>Infinity),parent=junctions.map(()=>-1),done=new Set<number>();
 distances[start]=0;
 while(done.size<junctions.length){
  const next=distances.map((d,i)=>({d,i})).filter(a=>!done.has(a.i)).sort((a,b)=>a.d-b.d)[0];
  if(!Number.isFinite(next.d))break;
  const s=next.i;done.add(s);
  for(const [a,b,grade] of routes){
   if(grade>gradeLimit||(closeGate&&a===4&&b===7))continue;
   const neighbor=a===s?b:b===s?a:-1;
   if(neighbor<0)continue;
   const distance=Math.hypot(junctions[s][0]-junctions[neighbor][0],junctions[s][1]-junctions[neighbor][1])*174;
   const cost=distance/(1.4/(1+6*grade))/60;
   if(next.d+cost<distances[neighbor]){distances[neighbor]=next.d+cost;parent[neighbor]=s;}
  }
 }
 return {distances,parent};
}
add('Path network accessibility',[
 P('Start junction',1,9,1,1),P('Destination junction',1,9,1,9),P('Grade permitted in this model',.02,.11,.001,.062),
 P('Time budget',1,8,.1,4.6,'min'),select('Central gate',['Open','Closed'])
],String.raw`d(v)=\min_{u\to v}(d(u)+\mathrm{time}_{uv})`,
 'Close a central gate or restrict the permitted grade, then compare the highlighted route and the junctions reachable within a time budget. Allowed edges are weighted by a synthetic grade-based effort model. The thresholds are experiment controls.',
 ([start,dest,grade,time,gate])=>{
  const {distances,parent}=accessibilityRoute(start-1,grade,gate),end=dest-1,points:Point[]=[];
  if(Number.isFinite(distances[end]))for(let i=end;i>=0;i=parent[i])points.push(junctions[i]);
  const h=rail('time budget',3,time,1,8);
  return {lines:[box(-.84,-.60,1.66,1.30,slate),...routes.map(([a,b,s])=>L([junctions[a],junctions[b]],s>grade||(gate&&a===4&&b===7)?rose:dim,1.35)),
    ...(points.length>1?[L(points,gold,4)]:[]),guide(h)],
   dots:[...junctions.map((p,i)=>D(...p,i===start-1||i===end?6:4,distances[i]<=time?mint:white,String(i+1))),
    D(...h.at,5,gold),label(-.82,.87,'Walkable junctions'),label(.21,-.65,'Red · blocked link',rose)],
   handles:[h],metrics:[M('Junctions within budget',distances.filter(d=>d<=time).length),
    ['Destination travel time',Number.isFinite(distances[end])?M('',distances[end],'min')[1]:'Unreachable']],
   data:[{label:'Reachable travel time (min) by junction',points:distances.flatMap((d,i)=>Number.isFinite(d)?[[i+1,d] as Point]:[])}]};
 });

const roofW=21,roofH=15;
const drainCoordinates:Point[]=[[4,4],[16,10]];
export function drainageGrid(pitch:number,bias:number,obstruction:number){
 const index=(x:number,z:number)=>z*roofW+x;
 const drains=drainCoordinates.map(([x,y])=>index(x,y));
 const heights=Array.from({length:roofW*roofH},(_,i)=>{
  const x=i%roofW,y=Math.floor(i/roofW);
  const a=pitch*Math.hypot(x-4,y-4),b=pitch*Math.hypot(x-16,y-10)+bias;
  return Math.min(a,b)+(obstruction&&i===drains[0]?.33:0);
 });
 const sinks=heights.map((height,i)=>{
  if((!obstruction&&i===drains[0])||i===drains[1])return -1;
  const x=i%roofW,y=Math.floor(i/roofW);let next=-1,slope=1e-10;
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if((!u&&!v)||x+u<0||x+u>=roofW||y+v<0||y+v>=roofH)continue;
   const neighbor=index(x+u,y+v),fall=(height-heights[neighbor])/Math.hypot(u,v);
   if(fall>slope){slope=fall;next=neighbor;}
  }
  return next;
 });
 const out=sinks.map((_,i)=>{while(sinks[i]!==-1)i=sinks[i];return i;});
 return {heights,sinks,out,drains};
}
add('Roof drainage catchments',[
 P('Roof pitch per grid cell',.025,.11,.001,.055),P('East facet elevation bias',-.25,.25,.005,.025,'m'),
 P('Rain rate',5,100,1,42,'mm/h'),select('West outlet',['Clear','Blocked']),
 P('Rainfall probe column',0,20,1,10)
],String.raw`Q_i=I\sum_{c\rightarrow i}A_c`,
 'Move the facet dividing line and follow the downhill route from a selected roof tile. Colors report which outlet receives each cell, with blocked low spots shown separately. Rainfall is uniform and all water follows the steepest descent to a neighboring tile.',
 ([pitch,bias,rain,block,column])=>{
  const g=drainageGrid(pitch,bias,block),at=(i:number):Point=>[-.84+(i%roofW+.5)*.079,-.58+(Math.floor(i/roofW)+.5)*.084],
   h=rail('rainfall probe column',4,column,0,20);
  const colors=['#3a8e8e','#796cb0','#ab694c'];
  const type=(s:number)=>s===g.drains[0]&&!block?0:s===g.drains[1]?1:2;
  const cells=g.out.map(type);
  const visited:number[]=[];let p=7*roofW+column;
  while(p>=0){visited.push(p);p=g.sinks[p];}
  const volumes=colors.map((_,i)=>cells.filter(c=>c===i).length*rain/3600);
  return {lines:[...cells.map((c,i)=>{const [x,y]=at(i);return box(x-.037,y-.040,.074,.081,colors[c]);}),L(visited.map(at),gold,3),guide(h)],
   dots:[D(...at(g.drains[0]),5,block?rose:mint),D(...at(g.drains[1]),5,violet),D(...at(visited[0]),5,gold),D(...h.at,5,gold),
    label(-.82,.86,'Outlet catchments'),label(.16,.86,'Copper · ponding',rose)],
   handles:[h],metrics:[M('West outlet flow',volumes[0],'L/s'),M('East outlet flow',volumes[1],'L/s'),M('Initial ponding inflow',volumes[2],'L/s')],
   data:[{label:'Downstream sink index by roof cell',points:g.out.map((dest,i)=>[i,dest])}]};
 });

export function gradeMesh(level:number,pitch:number,resolution=34):{existing:XYZ[];proposed:XYZ[]}{
 const existing:XYZ[]=[],proposed:XYZ[]=[];
 for(let i=0;i<(resolution+1)**2;i++){
  const x=-1+2*(i%(resolution+1))/resolution,z=-1+2*Math.floor(i/(resolution+1))/resolution;
  const sample=gradingSurface(x,z,level,pitch);
  existing.push([x,sample.existing,z]);proposed.push([x,sample.proposed,z]);
 }
 return {existing,proposed};
}
