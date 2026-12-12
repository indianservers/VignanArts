import {D,L,M,P,arrow,cyan,gold,lab,model,select,violet,white,type Bank,type MeshData,type Point,type XYZ} from './tools';

export const architectureNextStructures:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(architectureNextStructures,name,model(...args));
const dim='#6a829a', panel='#24364c', mint='#74dec3', rose='#ffa18c';
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const polygon=(points:Point[],fill:string)=>({...L([...points,points[0]],fill,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const label=(x:number,y:number,name:string,color=white)=>D(x,y,1,color,name);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.78+1.56*(value-min)/(max-min),y] as Point,min:[-.78,y] as Point,max:[.78,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.3);

const phi=(1+Math.sqrt(5))/2;
const original:XYZ[]=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],
 [0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]];
const sub=([x,y,z]:XYZ,[u,v,w]:XYZ):XYZ=>[x-u,y-v,z-w];
const cross=([x,y,z]:XYZ,[u,v,w]:XYZ):XYZ=>[y*w-z*v,z*u-x*w,x*v-y*u];
const dot=([x,y,z]:XYZ,[u,v,w]:XYZ)=>x*u+y*v+z*w;
const originalFaces:MeshData['faces']=[];
for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)for(let c=b+1;c<12;c++){
 const p=original[a],n=cross(sub(original[b],p),sub(original[c],p));
 if(Math.hypot(...n)<1e-8)continue;
 const other=original.filter((_,i)=>i!==a&&i!==b&&i!==c).map(q=>dot(n,sub(q,p)));
 if(other.every(v=>v< -1e-6)||other.every(v=>v>1e-6))originalFaces.push(dot(n,p)>0?[a,b,c]:[a,c,b]);
}

export function domeMesh(frequency:number,radius:number,hemisphere:number):MeshData{
 const vertices:XYZ[]=[],faces:MeshData['faces']=[],known=new Map<string,number>();
 const addVertex=(p:XYZ)=>{
  const key=p.map(x=>Math.round(x*1e8)).join(',');
  const knownIndex=known.get(key);
  if(knownIndex!==undefined)return knownIndex;
  const index=vertices.length;vertices.push(p);known.set(key,index);return index;
 };
 const emit=(tri:XYZ[])=>{
  const poly=hemisphere?tri.flatMap((p,i)=>{
   const q=tri[(i+1)%3],a=p[1]>=0,b=q[1]>=0;
   const point:XYZ=[lerp(p[0],q[0],p[1]/(p[1]-q[1])),0,lerp(p[2],q[2],p[1]/(p[1]-q[1]))];
   return a&&b?[p]:a?[p,point]:b?[point]:[];
  }):tri;
  const ids=[...new Set(poly.map(addVertex))];
  for(let i=1;i<ids.length-1;i++){
   const a=vertices[ids[0]],b=vertices[ids[i]],c=vertices[ids[i+1]];
   if(Math.hypot(...cross(sub(b,a),sub(c,a)))>1e-9)faces.push([ids[0],ids[i],ids[i+1]]);
  }
 };
 for(const face of originalFaces){
  const [a,b,c]=face.map(i=>original[i]);
  const point=(i:number,j:number):XYZ=>{
   const u=i/frequency,w=j/frequency,raw=a.map((p,m)=>p*(1-u-w)+b[m]*u+c[m]*w) as XYZ;
   const scale=radius/Math.hypot(...raw);
   return raw.map(v=>Math.abs(v)<1e-9?0:v*scale) as XYZ;
  };
  for(let i=0;i<frequency;i++)for(let j=0;j<frequency-i;j++){
   emit([point(i,j),point(i+1,j),point(i,j+1)]);
   if(i+j<frequency-1)emit([point(i+1,j),point(i+1,j+1),point(i,j+1)]);
  }
 }
 return {vertices,faces};
}
const meshEdges=({faces}:MeshData):[number,number][]=>{
 const ids=new Set<string>(),edges:[number,number][]=[];
 for(const f of faces)for(let i=0;i<3;i++){
  const a=Math.min(f[i],f[(i+1)%3]),b=Math.max(f[i],f[(i+1)%3]),key=a+','+b;
  if(!ids.has(key)){ids.add(key);edges.push([a,b]);}
 }
 return edges;
};
add('Geodesic dome subdivision',[
 P('Subdivision frequency',1,7,1,3),P('Sphere radius',2,9,.25,5,'m'),select('Cut plane',['Whole sphere','Upper dome'],1),
 select('Edge evidence',['All edges','Radius and cut rim'])
],String.raw`p_{ij}=R\,q_{ij}/\|q_{ij}\|,\quad q_{ij}=(1-u-v)a+ub+vc`,
 'Raise the subdivision frequency and compare the faceted surface with its reference sphere. Each new lattice vertex is projected onto the sphere. The dome cut intersects crossing edges at the equator. Inspect both the segment lengths and the open rim in 3D.',
 ([f,r,hemisphere,rim])=>{
  const mesh=domeMesh(f,r,hemisphere),edges=meshEdges(mesh);
  const at=([x,y,z]:XYZ):Point=>[-.05+(.62*x-.19*z)/r,(hemisphere?-.31:.05)+(.60*y+.17*z)/r];
  const lengths=edges.map(([a,b])=>Math.hypot(...sub(mesh.vertices[a],mesh.vertices[b]))),h=rail('subdivision frequency',0,f,1,7);
  return {lines:[...edges.map(([a,b])=>{
    const u=mesh.vertices[a],v=mesh.vertices[b],base=u[1]===0&&v[1]===0;
    return L([at(u),at(v)],rim&&base?gold:(u[2]+v[2]>0?mint:dim),rim&&base?2.8:1.3);
   }),...(rim?[L([at([0,0,0]),at([0,r,0])],gold,2.4)]:[]),track(h)],
   dots:[D(...h.at,5,gold),label(-.84,.86,'Projected triangular lattice')],
   handles:[h],metrics:[M('Vertices',mesh.vertices.length),M('Facets',mesh.faces.length),
    M('Shortest edge',Math.min(...lengths),'m'),M('Longest edge',Math.max(...lengths),'m')],
   data:[{label:'Chord length (m) by edge index',points:lengths.map((v,i)=>[i+1,v])}]};
 });

export function settledBeam([span,load,rigidity,settlement]:number[]){
 const d=settlement/1000,mid=-load*span*span/8+3*rigidity*d/span**2;
 const outer=(mid+load*span**2/2)/span,center=2*load*span-2*outer;
 const c=(-rigidity*d-outer*span**3/6+load*span**4/24)/span;
 const local=(x:number)=>x<=span?x:2*span-x;
 return {mid,outer,center,moment:(x:number)=>{const a=local(x);return outer*a-load*a*a/2;},
  deflection:(x:number)=>{const a=local(x);return (outer*a**3/6-load*a**4/24+c*a)/rigidity;}};
}
add('Continuous beam support settlement',[
 P('Equal span length',3,9,.25,5.5,'m'),P('Uniform load',1,24,.5,11,'kN/m'),
 P('Flexural rigidity',12000,52000,500,30500,'kN·m²'),P('Middle support downward movement',-15,45,1,15,'mm')
],String.raw`M_B=-wL^2/8+3EI\delta/L^2,\quad R_A=R_C=wL/2+M_B/L`,
 'Lower the shared support and compare the exaggerated deflection with the bending-moment diagram. The load and the imposed movement both contribute to the support moment. This elastic equal-span model assumes the supports can maintain contact or carry a hold-down reaction.',
 (values)=>{
  const [span,load,,d]=values,beam=settledBeam(values),m=path(120,u=>[2*span*u,beam.moment(2*span*u)]);
  const def=path(120,u=>[2*span*u,beam.deflection(2*span*u)]);
  const scale=Math.max(.015,...def.map(p=>Math.abs(p[1]))),mScale=Math.max(1,...m.map(p=>Math.abs(p[1])));
  const x=(d:number)=>-.80+1.60*d/(2*span);
  const y=(d:number)=>.43+.17*d/scale;
  const h=rail('middle support movement',3,d,-15,45);
  const support=(p:number,dy:number)=>polygon([[p,y(dy)],[p-.07,y(dy)-.105],[p+.07,y(dy)-.105]],dim);
  return {lines:[rect(-.84,.17,1.68,.48,panel),L([[-.80,.43],[.80,.43]],dim),
    L(def.map(([p,d]):Point=>[x(p),y(d)]),cyan,3),support(x(0),0),support(x(span),-d/1000),support(x(2*span),0),
    ...Array.from({length:13},(_,i)=>L([[x(i*span/6),.65],[x(i*span/6),.61-Math.min(.095,load*.003)]],violet,1.4)),
    L([[-.80,-.34],[.80,-.34]],dim),L(m.map(([p,v]):Point=>[x(p),-.34+.26*v/mScale]),gold,2.7),track(h)],
   dots:[D(x(span),-.34+.26*beam.mid/mScale,5,gold),D(...h.at,5,gold),label(-.84,.88,'Settlement and deflection',cyan),
    label(-.84,.04,'Signed bending moment',gold)],
   handles:[h],metrics:[M('Middle support moment',beam.mid,'kN·m'),M('Outer reaction A or C',beam.outer,'kN'),M('Middle reaction',beam.center,'kN')],
   data:[{label:'Moment (kN·m) by position (m)',points:m},{label:'Deflection (m) by position (m)',points:def}]};
 });

export function relaxedGridshell(resolution:number,steps:number,saddle:number,lift:number){
 const side=resolution+1,n=side**2;
 const boundary=(i:number)=>i%side===0||i%side===resolution||i<side||i>=n-side;
 const coordinates=(i:number)=>[-1+2*(i%side)/resolution,-1+2*Math.floor(i/side)/resolution] as Point;
 let y=Array.from({length:n},(_,i)=>{
  const [x,z]=coordinates(i);
  return boundary(i)?saddle*x*z:.38*(1-x*x)*(1-z*z);
 });
 let movement=0;
 for(let iteration=0;iteration<steps;iteration++){
  movement=0;
  y=y.map((v,i)=>{
   if(boundary(i))return v;
   const next=(y[i-1]+y[i+1]+y[i-side]+y[i+side]+lift/resolution**2)/4;
   movement=Math.max(movement,Math.abs(next-v));
   return next;
  });
 }
 const vertices=y.map((v,i)=>{const [x,z]=coordinates(i);return [x,v,z] as XYZ;});
 return {vertices,side,movement};
}
add('Gridshell relaxed geometry',[
 P('Panels along each side',4,14,1,8),P('Relaxation sweeps',0,160,1,47),P('Pinned corner saddle',.15,.85,.01,.42),
 P('Uniform nodal lift',0,7,.05,2.35)
],String.raw`y_i^{(k+1)}=\tfrac14(\sum_{j\sim i}y_j^{(k)}+f_i)`,
 'Hold the boundary curve fixed and sweep the relaxation stepper. Each free node updates toward its four neighbors, with an optional upward offset. Watch the interior grid settle and inspect the pinned rim. This vertical-only spring analogy shows form finding without evaluating strength or buckling.',
 ([n,steps,saddle,lift])=>{
  const {vertices,side,movement}=relaxedGridshell(n,steps,saddle,lift),at=([x,y,z]:XYZ):Point=>[.61*x-.22*z,.61*y+.29*z];
  const edges=vertices.flatMap((p,i)=>[
   ...(i%side<n?[L([at(p),at(vertices[i+1])],i<side||i>=vertices.length-side?gold:mint,1.7)]:[]),
   ...(i<vertices.length-side?[L([at(p),at(vertices[i+side])],i%side===0||i%side===n?gold:cyan,1.7)]:[])
  ]);
  const h=rail('relaxation sweeps',1,steps,0,160);
  return {lines:[...edges,track(h)],dots:[D(...at(vertices[Math.floor(n/2)*side+Math.floor(n/2)]),5,violet),
    D(...h.at,5,gold),label(-.82,.86,'Pinned rim and relaxed grid'),label(.34,.73,'Pinned rim',gold)],
   handles:[h],metrics:[M('Free nodes',(n-1)**2),M('Highest node',Math.max(...vertices.map(p=>p[1]))),M('Last sweep maximum update',movement)],
   data:[{label:'Height by node index',points:vertices.map((p,i)=>[i,p[1]])}]};
 });

export function portalSway(load:number,height:number,width:number,column:number,beam:number){
 const jointStiffness=4*column/height+6*beam/width;
 const ratio=(6*column/height**2)/jointStiffness;
 const lateral=2*(12*column/height**3-6*column/height**2*ratio);
 const drift=load/lateral, rotation=ratio*drift;
 return {drift,rotation,lateral,displacement:(u:number)=>drift*(3*u*u-2*u**3)+height*rotation*(u**3-u*u)};
}
add('Portal frame sway',[
 P('Lateral load',-85,85,1,40,'kN'),P('Column height',2.5,6,.05,3.6,'m'),
 P('Beam span',3,9,.10,5.5,'m'),P('Beam to column rigidity ratio',.20,4,.05,1.1),
 select('Overlay',['Frame and displacement','Frame, displacement and joint rotation'])
],String.raw`\theta/\Delta=\frac{6EI_c/H^2}{4EI_c/H+6EI_b/L}`,
 'Push the frame sideways and compare its original and displaced outlines. A stiffer beam restrains the joint rotations and reduces sway. The symmetric elastic model holds both bases fixed and omits second-order effects.',
 ([load,height,width,ratio,overlay])=>{
  const f=portalSway(load,height,width,38000,38000*ratio),w=.27*width/5.5;
  const amp=.25/Math.max(.013,Math.abs(f.drift));
  const at=(side:number,u:number,deform:number):Point=>[side*w+(deform?amp*f.displacement(u):0),-.57+u*.99];
  const h=rail('lateral load',0,load,-85,85);
  return {lines:[L([at(-1,0,0),at(-1,1,0),at(1,1,0),at(1,0,0)],dim,3),
    ...[-1,1].map(s=>L(path(70,u=>at(s,u,1)),cyan,5)),L([at(-1,1,1),at(1,1,1)],cyan,4),
    L([[-.80,-.58],[.80,-.58]],dim,2.5),
    ...(load?arrow([at(-1,1,1)[0]-.28*Math.sign(load),.55],[at(-1,1,1)[0],.55],gold):[]),
    ...(overlay?[-1,1].map(s=>L(path(22,u=>{
     const a=at(s,1,1),ang=-.34+u*.68+Math.sign(load)*.18;
     return [a[0]+.15*Math.cos(ang),a[1]+.15*Math.sin(ang)];
    }),violet,2)):[]),track(h)],
   dots:[D(...at(-1,1,1),5,gold),D(...at(1,1,1),5,gold),D(...h.at,5,gold),
    label(-.83,.85,'Exaggerated lateral sway'),label(.35,.74,'Cyan · displaced',cyan)],
   handles:[h],metrics:[M('Top displacement',f.drift*1000,'mm'),M('Joint rotation',f.rotation,'rad'),M('Frame lateral stiffness',f.lateral,'kN/m')],
   data:[{label:'Column lateral displacement (mm) by height (m)',points:path(90,u=>[u*height,1000*f.displacement(u)])}]};
 });

export function cureProfile(thickness:number,ambient:number,heat:number,insulation:number,hours:number){
 const n=23,dx=thickness/(n-1),dt=10,dtHours=dt/3600,alpha=8.2e-7,k=1.72;
 const h=lerp(19,2.7,insulation),Fo=alpha*dt/dx**2,Bi=h*dx/k;
 let temps=Array.from({length:n},()=>19);
 const history:{time:number;core:number;surface:number}[]=[];
 const steps=Math.round(hours/dtHours);
 for(let i=0;i<=steps;i++){
  if(i%120===0||i===steps)history.push({time:i*dtHours,core:temps[(n-1)/2],surface:temps[0]});
  if(i===steps)break;
  const source=heat/18*Math.exp(-i*dtHours/18)*dtHours;
  temps=temps.map((t,j)=>{
   if(j===0)return t+2*Fo*(temps[1]-t-Bi*(t-ambient))+source;
   if(j===n-1)return t+2*Fo*(temps[n-2]-t-Bi*(t-ambient))+source;
   return t+Fo*(temps[j-1]+temps[j+1]-2*t)+source;
  });
 }
 return {temps,history};
}
add('Concrete curing temperature profile',[
 P('Pour thickness',.19,1.4,.01,.68,'m'),P('Ambient temperature',3,36,1,13,'°C'),
 P('Adiabatic heat rise estimate',0,48,1,28,'°C'),P('Insulation fraction',0,1,.01,.48),P('Hours since casting',0,86,1,28,'h')
],String.raw`\partial_t T=\alpha\,\partial_{zz}T+\dot T_{\rm hyd}(t),\quad -k\,\partial_n T=h(T-T_a)`,
 'Scrub the first days after casting and compare the center temperature with both surfaces. Hydration adds heat throughout the concrete while the surfaces exchange heat with the air. Changing thickness or insulation changes the temperature gradient in this one-dimensional example.',
 ([thickness,ambient,heat,ins,hours])=>{
  const {temps,history}=cureProfile(thickness,ambient,heat,ins,hours);
  const y=(-.59), h=rail('hours since casting',4,hours,0,86);
  const center=temps[(temps.length-1)/2],surface=temps[0];
  const color=(t:number)=>{
   const u=Math.min(1,Math.max(0,(t-5)/60));
   return 'rgb('+[Math.round(41+202*u),Math.round(83+58*u),Math.round(147-78*u)].join(',')+')';
  };
  const top=([x,t]:Point):Point=>[-.81+x*.73,.38+(t-19)*.0105];
  const timePlot=({time,core,surface}:typeof history[number],inside:boolean):Point=>[.10+time/86*.71,-.49+(inside?core:surface)*.014];
  return {lines:[rect(-.85,-.59,.83,1.27,panel),rect(.07,-.59,.78,1.27,'#263b55'),
    ...temps.map((t,i)=>rect(-.83+i*.034,-.45,.034,.51,color(t))),
    L(temps.map((t,i)=>top([i/(temps.length-1),t])),gold,2.5),
    L(history.map(d=>timePlot(d,true)),rose,2.6),L(history.map(d=>timePlot(d,false)),cyan,2.6),
    L([[.10,y],[.81,y]],dim),track(h)],
   dots:[D(...h.at,5,gold),D(...timePlot(history.at(-1)!,true),5,rose),D(...timePlot(history.at(-1)!,false),4,cyan),
    label(-.83,.84,'Through-slab section'),label(.08,.84,'Center and surface'),label(.14,.69,'Core',rose),label(.53,.69,'Face',cyan)],
   handles:[h],metrics:[M('Center temperature',center,'°C'),M('Surface temperature',surface,'°C'),M('Center minus face',center-surface,'°C')],
   data:[{label:'Through-slab temperature by distance from face (m)',points:temps.map((t,i)=>[thickness*i/(temps.length-1),t])},
    {label:'Center temperature by hour',points:history.map(p=>[p.time,p.core])}]};
 });
