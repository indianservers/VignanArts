import { circle,curve } from '../../geometry-engine';
import { add,dot,magnitude,raySegment,reflect,scale,subtract,transmit,unit } from '../../physics-engine/phase2';
import { cyan,D,gold,L,M,model,P,pink,rad,violet,white,type Point } from './tools';
import type { Parameter } from '../models';

const labels=['Empty','Converging lens','Diverging lens','Plane mirror','Concave mirror','Convex mirror','Glass slab','Prism','Aperture'];
const sourceLabels=['Monochromatic bundle','Monochromatic point source','White-light bundle','White-light point source'];
const selector=(label:string,values:string[],value:number):Parameter=>({...P(label,0,values.length-1,1,value),choices:values});
const waveColor=(x:number)=>'hsl('+Math.max(0,280*(700-x)/320)+' 100% 69%)';
export const benchPositions:Point[]=[[-.42,0],[.02,0],[.45,0]];
type Element={kind:number;position:Point;index:number};
type Hit={point:Point;distance:number;normal:Point;surface?:Element;screen?:boolean};
type Ray={origin:Point;direction:Point;glass:number|null};
type Trace={points:Point[];landed?:number;blocked:boolean;reflections:number};
const normalForSegment=(a:Point,b:Point):Point=>unit([a[1]-b[1],b[0]-a[0]]);

function opticalPolygon(element:Element,aperture:number):Point[]{
 const [x,y]=element.position;
 return element.kind===6?[[x-.075,y-aperture],[x+.075,y-aperture],[x+.075,y+aperture],[x-.075,y+aperture]]:
  [[x-.11,y-aperture],[x+.15,y-aperture],[x+.045,y+aperture]];
}
function segmentFor(element:Element,aperture:number,tilt:number):[Point,Point]{
 const [x,y]=element.position;
 const dx=element.kind===3?Math.sin(tilt)*aperture:0,dy=element.kind===3?Math.cos(tilt)*aperture:aperture;
 return [[x-dx,y-dy],[x+dx,y+dy]];
}
function mirrorAt(element:Element,aperture:number,curvature:number){
 const radius=Math.max(aperture+.09,curvature*2),sign=element.kind===4?-1:1;
 const center:Point=[element.position[0]+sign*radius,element.position[1]];
 return {radius,sign,center};
}
function findHit(ray:Ray,elements:Element[],aperture:number,tilt:number,curvature:number,screen:number):Hit|undefined{
 const {origin,direction}=ray;
 const hits:Hit[]=[];
 function push(p:Point|null,n:Point,surface?:Element){
  if(!p)return;
  hits.push({point:p,normal:n,distance:magnitude(subtract(p,origin)),surface,screen:!surface});
 }
 push(raySegment(origin,direction,[screen,-.83],[screen,.83]),[-1,0]);
 for(const surface of elements){
   if(surface.kind===6||surface.kind===7){
     const shape=opticalPolygon(surface,aperture);
     for(let i=0;i<shape.length;i++){
       const a=shape[i],b=shape[(i+1)%shape.length];
       push(raySegment(origin,direction,a,b),normalForSegment(a,b),surface);
     }
   }else if(surface.kind===4||surface.kind===5){
     const {center,radius,sign}=mirrorAt(surface,aperture,curvature),offset=subtract(origin,center);
     const b=dot(direction,offset),c=dot(offset,offset)-radius*radius,discriminant=b*b-c;
     if(discriminant<0)continue;
     for(const d of [-b-Math.sqrt(discriminant),-b+Math.sqrt(discriminant)]){
       if(d<1e-7)continue;
       const p=add(origin,scale(direction,d));
       if(Math.abs(p[1]-center[1])<=aperture&&(p[0]-center[0])*sign<0)push(p,unit(subtract(p,center)),surface);
     }
   }else{
     const limit=surface.kind===8?.93:aperture;
     const [a,b]=segmentFor(surface,limit,tilt);
     push(raySegment(origin,direction,a,b),normalForSegment(a,b),surface);
   }
 }
 return hits.sort((a,b)=>a.distance-b.distance)[0];
}
function trace(ray:Ray,elements:Element[],aperture:number,tilt:number,curvature:number,screen:number,wavelength:number):Trace{
 const points:Point[]=[ray.origin];
 let reflections=0;
 const material=1.49+.0038*(1/(wavelength*.001)**2-1/.55**2);
 for(let step=0;step<14;step++){
   const result=findHit(ray,elements,aperture,tilt,curvature,screen);
   if(!result){
     const p=add(ray.origin,scale(ray.direction,1.9));
     points.push(p);break;
   }
   const {point,normal,surface}=result;
   points.push(point);
   if(!surface)return {points,landed:point[1],blocked:false,reflections};
   let direction=ray.direction,glass=ray.glass;
   if(surface.kind===8&&Math.abs(point[1]-surface.position[1])>aperture*.42)return {points,blocked:true,reflections};
   if(surface.kind===1||surface.kind===2){
     const f=(surface.kind===1?1:-1)*curvature;
     const sign=Math.sign(direction[0])||1,slope=direction[1]/Math.max(1e-6,Math.abs(direction[0]));
     direction=unit([sign,slope-(point[1]-surface.position[1])/f]);
   }else if(surface.kind>=3&&surface.kind<=5){
     direction=reflect(direction,normal);reflections++;
   }else if(surface.kind===6||surface.kind===7){
     const exiting=ray.glass===surface.index;
     const through=transmit(direction,normal,exiting?material:1,exiting?1:material);
     if(through){direction=through;glass=exiting?null:surface.index;}
     else{direction=reflect(direction,normal);reflections++;}
   }
   ray={origin:add(point,scale(direction,1e-6)),direction,glass};
 }
 return {points,blocked:false,reflections};
}

export const opticalBench=model([
  selector('Source',sourceLabels,0),P('Wavelength',380,730,1,550,'nm'),
  P('Source height',-.6,.6,.01,-.14),P('Source spread',0,.4,.01,.16),
  selector('First component',labels,1),selector('Second component',labels,7),selector('Third component',labels,1),
  P('Focal length or half mirror radius',.14,1.2,.01,.56,'bench units'),P('Mirror inclination',-70,70,1,15,'°'),
  P('Screen location',.62,.98,.01,.91,'bench units'),P('Aperture half-height',.13,.64,.01,.45,'bench units')
 ],
 '\u005ctheta_{out}\u005csimeq\u005ctheta_{in}-y/f,\u005cquad n_1\u005csin\u005ctheta_1=n_2\u005csin\u005ctheta_2',
 'Choose components in the controls and drag them on the bench. Plane and spherical mirrors use surface normals. Slabs and prisms refract at polygon edges. The thin-lens model is paraxial; the screen reports ray positions rather than wave intensity. Overlapping glass should be avoided.',
 ([source,wavelength,height,spread,first,second,third,f,angle,screen,aperture],_t,positions)=>{
  const elements=[first,second,third].flatMap((kind,index)=>{
   if(!kind)return [];
   const normalized=positions[index];
   const position:Point=normalized?[Math.max(-.66,Math.min(screen-.11,(normalized[0]-.5)/.43)),(.5-normalized[1])/.43]:benchPositions[index];
   return [{kind,index,position}];
  });
  const lines=[L([[-.93,0],[.97,0]],violet,1),L([[screen,-.83],[screen,.83]],white,4)];
  const labelsAt=[D(-.85,height,7,gold,'Source')];
  for(const element of elements){
   const [x,y]=element.position;
   labelsAt.push(D(x,y+aperture,3,white,labels[element.kind]));
   if(element.kind===1||element.kind===2){
     lines.push(L(curve(60,u=>[x+(element.kind===1?.037:.019)*Math.sin(2*Math.PI*u),y+aperture*Math.cos(2*Math.PI*u)]),cyan,2.6));
   }else if(element.kind===6||element.kind===7){
     const shape=opticalPolygon(element,aperture);lines.push(L([...shape,shape[0]],cyan,2.4));
   }else if(element.kind===4||element.kind===5){
     const {center,radius,sign}=mirrorAt(element,aperture,f);
     lines.push(L(curve(70,u=>{const dy=aperture*(2*u-1);return [center[0]-sign*Math.sqrt(radius*radius-dy*dy),center[1]+dy];}),white,3.1));
   }else if(element.kind===8){
     lines.push(L([[x,y-.90],[x,y-aperture*.42]],violet,4),L([[x,y+aperture*.42],[x,y+.9]],violet,4));
   }else lines.push(L(segmentFor(element,aperture,angle*rad),white,3.1));
  }
  const wavelengths=source>=2?[430,490,550,610,680]:[wavelength];
  const pointSource=source%2===1,raysPerColor=source>=2?5:15;
  const rays=wavelengths.flatMap(n=>Array.from({length:raysPerColor},(_,i)=>{
   const delta=(i/(raysPerColor-1)-.5)*2*spread;
   const ray:Ray={origin:[-.85,height+(pointSource?0:delta)],direction:unit([1,pointSource?delta:0]),glass:null};
   return {wavelength:n,...trace(ray,elements,aperture,angle*rad,f,screen,n)};
  }));
  const landings=rays.flatMap(ray=>ray.landed===undefined?[]:[ray.landed]);
  for(const ray of rays)lines.push(L(ray.points,waveColor(ray.wavelength),ray.blocked?.7:1.7));
  const dots=[...labelsAt,...landings.map(y=>D(screen,y,2.8,gold))];
  lines.push(L(circle(screen,-.88,.018),pink,1));
  return {lines,dots,metrics:[M('Transmitted rays',landings.length),M('Total rays',rays.length),M('Reflections',rays.reduce((sum,ray)=>sum+ray.reflections,0)),M('Blocked rays',rays.filter(ray=>ray.blocked).length),...(landings.length?[M('Bundle width at screen',Math.max(...landings)-Math.min(...landings),'bench units')]:[])]};
 });
