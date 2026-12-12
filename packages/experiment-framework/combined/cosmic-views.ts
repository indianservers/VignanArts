import {D,L,M,S,cyan,gold,green,violet,white,type Frame,type Point} from './tools';

export function externalFrame(mode:number,time:number,span:number):Frame|undefined{
 if(mode<9||mode>14)return;
 const galaxy=mode===9,group=mode===10,cmb=mode===11;
 const velocity:Point=galaxy?[0,0]:group?[100,-145]:cmb?[275,246]:[180,90];
 const domain=galaxy?220:group?900:400;
 if(mode===14){
  const lengths=[1.5e8,4.5e9,9.46e12,1e17,9.46e17,2.4e19,9.46e20],labels=['1 AU','Neptune orbit','Light-year','Stellar neighborhood','Milky Way','Local Group','Supercluster'];
  const x=(v:number)=>-.85+1.7*(Math.log10(v)-8)/13;
  return {lines:[L([[-.85,0],[.85,0]],white)],dots:lengths.map((v,i)=>D(x(v),i%2?.13:-.13,5,cyan,labels[i])),metrics:[M('Smallest scale',lengths[0],'km'),M('Largest scale',lengths.at(-1)!,'km')],data:[{label:'Distance by reference index (km)',points:lengths.map((d,i)=>[i,d])}]};
 }
 if(mode===12||mode===13){
  const expansion=Math.exp(.07*Math.min(time/10,4)),nodes:Point[]=[[-.45,-.25],[-.23,.13],[.08,.24],[.3,-.06],[.47,.22],[.03,-.29],[-.41,.36]];
  const project=([x,y]:Point):Point=>[x*expansion,y*expansion];
  const lines=mode===13?[[0,1],[0,5],[1,2],[1,6],[2,3],[2,4],[3,4],[3,5]].map(([a,b])=>L([project(nodes[a]),project(nodes[b])],violet)):[];
  return {lines,dots:nodes.map((p,i)=>D(...project(p),i===5?8:5,i===5?gold:cyan)),metrics:[M('Toy scale factor',expansion),M('Scenario time',time,'Gyr')],data:[S('Exponential toy scale factor',Math.max(10,span),t=>Math.exp(.007*t))]};
 }
 const secondsPerMillionYears=3.15576e13,kmPerKpc=3.085677581e16;
 const path=S('Modeled transverse position (kpc)',domain,t=>galaxy?8.2*Math.sin(t/36.5):velocity[0]*t*secondsPerMillionYears/kmPerKpc);
 const project=(t:number):Point=>galaxy?[.68*Math.cos(t/36.5),.68*Math.sin(t/36.5)]:[-.72+1.4*t/domain,-.45+1.2*t/domain*velocity[1]/Math.max(250,Math.abs(velocity[1]))];
 const points=path.points.map(([t])=>project(t));
 return {lines:[L(points,cyan,3)],dots:[D(...project((time*4)%domain),6,gold,galaxy?'Sun':'Illustrative observer'),D(0,0,4,green,'Frame origin')],metrics:[M('Reference interval',domain,'Myr'),M('Assigned component x',galaxy?0:velocity[0],'km/s'),M('Assigned component y',galaxy?0:velocity[1],'km/s')],data:[path]};
}

export function mutualOrbit(years:number,count:number,mass:number,secondMass:number){
 const g=4*Math.PI**2,dt=years/count,eps=.006;
 let a:Point=[-mass/(mass+1),0],b:Point=[1/(mass+1),0],sun:Point=[0,0];
 let va:Point=[0,-2*Math.PI*mass],vb:Point=[0,2*Math.PI],vs:Point=[0,0];
 const pathA:Point[]=[],pathB:Point[]=[];
 const initialDistance=2.1;
 for(let i=0;i<=count;i++){
  pathA.push([b[0]-a[0],b[1]-a[1]]);pathB.push([sun[0]-a[0],sun[1]-a[1]]);
  if(i===0){sun=[initialDistance,0];vs=[0,2*Math.PI/Math.sqrt(initialDistance)];pathB[0]=[sun[0]-a[0],0];}
  const bodies=[a,b,sun],m=[1,mass,secondMass],velocities=[va,vb,vs];
  for(let j=0;j<3;j++){
   for(let k=0;k<3;k++)if(k!==j){
    const dx=bodies[k][0]-bodies[j][0],dy=bodies[k][1]-bodies[j][1];
    const f=g*m[k]*dt/(dx*dx+dy*dy+eps*eps)**1.5;
    velocities[j][0]+=f*dx;velocities[j][1]+=f*dy;
   }
  }
  for(let j=0;j<3;j++){bodies[j][0]+=dt*velocities[j][0];bodies[j][1]+=dt*velocities[j][1];}
  [a,b,sun]=bodies;[va,vb,vs]=velocities;
 }
 return [pathA,pathB];
}
