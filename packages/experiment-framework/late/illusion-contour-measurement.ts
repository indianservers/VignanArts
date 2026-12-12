import {D,L,M,P,cyan,gold,lab,model,select,white,type Bank,type Point} from '../combined/tools';

export const cueMeasurementIllusions:Bank={};

const dim='#566985',night='#192941',cream='#f3dbac',rose='#a95369';
const tau=Math.PI*2;
const add=(name:string,...args:Parameters<typeof model>)=>lab(cueMeasurementIllusions,name,model(...args));
const path=(f:(u:number)=>Point,n=72)=>Array.from({length:n+1},(_,i)=>f(i/n));
const shape=(points:Point[],fill:string,stroke=fill)=>({...L([...points,points[0]],stroke,1),fill});
const rect=(a:number,b:number,c:number,d:number,fill:string)=>shape([[a,b],[c,b],[c,d],[a,d]],fill);
const disc=(x:number,y:number,r:number,fill:string,stroke=fill)=>shape(path(t=>[x+r*Math.cos(tau*t),y+r*Math.sin(tau*t)]),fill,stroke);
const label=(x:number,y:number,caption:string,color=white)=>D(x,y,3,color,caption);
const ruler=(name:string,parameter:number,value:number,min:number,max:number,y=-.88)=>({
 label:name,parameter,
 at:[-.78+1.56*(value-min)/(max-min),y] as Point,
 min:[-.78,y] as Point,max:[.78,y] as Point
});

const boundary=(y:number)=>.145*Math.cos(5.2*y)+.06*Math.sin(11*y);
add('Figure–ground reversal',[
 P('Border attachment',-1,1,.025,.65),
 select('Border ownership guide',['Hide guide','Highlight left','Highlight right']),
 select('Surround palette',['Warm study','Reversed study'])
],String.raw`x_{\rm border}(y)=0.145\cos(5.2y)+0.06\sin(11y)`,
 'Open the enclosing attachment on one side and close the other. Compare which surface seems to own the central border. The border itself holds its shape. The optional guide marks the two alternative interpretations.',
 ([attachment,guide,palette])=>{
  const edge=path(t=>{const y=-.56+1.12*t;return [boundary(y),y];});
  const left=palette?cream:rose,right=palette?rose:cream;
  const box=rect(-.78,-.66,.78,.66,night);
  const side=(sign:number)=>{
   const color=sign<0?left:right;
   const pts=sign<0?[[ -.59,-.56],...edge,[-.59,.56]] as Point[]:[...edge,[.59,.56],[.59,-.56]] as Point[];
   const amount=(1+attachment*sign)/2;
   const extensions=Array.from({length:2},(_,i)=>{
    const y=(i?1:-1)*.39;
    return sign<0?rect(-.59-.19*amount,y-.046,-.58,y+.046,color):rect(.58,y-.046,.59+.19*amount,y+.046,color);
   });
   return [shape(pts,color),...extensions];
  };
  const control=ruler('the boundary attachment',0,attachment,-1,1);
  return {lines:[box,...side(-1),...side(1),
   ...(guide?[-.26,0,.26].map(y=>{
    const x=boundary(y),end=x+(guide===1?-.16:.16);
    return L([[x,y],[end,y]],cyan,2);
   }):[]),L([control.min,control.max],dim)],
   dots:[label(-.76,.78,'Which side owns the edge?'),D(...control.at,5,gold)],
   metrics:[M('Left attachment',(1-attachment)/2),M('Right attachment',(1+attachment)/2)],
   data:[{label:'Unchanged shared border coordinates',points:edge}],handles:[control]};
 });

const wrapped=(x:number,d:number)=>x-d*Math.floor((x+d/2)/d);
add('Wheel aliasing',[
 P('Physical spin',.1,3,.01,.55,'rev/s'),
 P('Samples per second',3,21,1,8,'Hz'),
 P('Spokes',4,14,1,12),
 P('Observation time',0,2,.01,.47,'s')
],String.raw`\Delta_{\rm seen}=\operatorname{wrap}_{[-p/2,p/2)}(2\pi f/f_s),\qquad p=2\pi/N`,
 'Change the sample clock and compare a continuously rotating wheel with sampled frames. Equally spaced spokes only reveal rotation modulo a spoke pitch. The apparent nearest-spoke step can be backward even though the wheel turns forward.',
 ([frequency,rate,n,probe],time)=>{
  const now=probe+time*.2,period=tau/n;
  const step=tau*frequency/rate,revealed=wrapped(step,period);
  const actual=tau*frequency*now,strobe=Math.floor(now*rate)*step;
  const wheel=(x:number,phase:number,color:string)=>{
   const spokes=Array.from({length:n},(_,i)=>{
    const a=phase+i*period;
    return L([[x,0],[x+.315*Math.cos(a),.315*Math.sin(a)]],color,2);
   });
   return [disc(x,0,.36,'#212b48',color),...spokes];
  };
  const control=ruler('the frame timeline',3,probe,0,2,-.76);
  const ticks=Array.from({length:Math.min(43,2*rate+1)},(_,i)=>{
   const x=-.78+1.56*i/(2*rate);
   return L([[x,-.62],[x,-.65]],dim);
  });
  const sign=revealed>1e-8?'Forward':revealed< -1e-8?'Backward':'Stationary';
  return {lines:[...wheel(-.44,actual,cyan),...wheel(.44,strobe,gold),...ticks,L([control.min,control.max],dim)],
   dots:[label(-.76,.58,'Continuous view',cyan),label(.08,.58,'Sampled view',gold),
    D(-.44,0,5,cyan),D(.44,0,5,gold),D(...control.at,5,white)],
   metrics:[M('Actual angle per frame',step*180/Math.PI,'°'),M('Nearest-spoke step',revealed*180/Math.PI,'°'),['Apparent direction',sign]],
   data:[{label:'Continuous angle in degrees by time',points:path(t=>[2*t,720*frequency*t])},
    {label:'Wrapped spoke phase in degrees by sample time',points:Array.from({length:2*rate+1},(_,i)=>[i/rate,wrapped(i*step,period)*180/Math.PI])}],
   handles:[control]};
 });

add('Titchener circles',[
 P('Left inducer radius',.04,.115,.001,.105),
 P('Right inducer radius',.04,.115,.001,.050),
 P('Ring spacing beyond targets',.035,.12,.001,.07),
 P('Detached comparison radius',.085,.23,.001,.139),
 select('Observation',['Inducers visible','Isolate targets'])
],String.raw`r_A=r_B,\qquad d_{\rm gap}=r_{\rm orbit}-r_{\rm target}-r_{\rm inducer}`,
 'Adjust the surrounding disks and compare the apparent size of the two centers. Fit the detached disk to one target, then hide the surrounds. Both centers retain the same measured radius across all conditions.',
 ([left,right,gap,match,isolate])=>{
  const target=.14,centers=[-.47,.47];
  const surrounds=isolate?[]:centers.flatMap((x,i)=>{
   const r=i===0?left:right,orbit=target+r+gap;
   return Array.from({length:6},(_,j)=>{
    const phase=j*tau/6+Math.PI/6;
    return disc(x+orbit*Math.cos(phase),.22+orbit*Math.sin(phase),r,i===0?'#486e91':'#8e596e');
   });
  });
  const control=ruler('the detached match radius',3,match,.085,.23,-.91);
  return {lines:[...surrounds,...centers.map(x=>disc(x,.22,target,cream)),disc(0,-.50,match,'#bb9d65',gold),
    L([control.min,control.max],dim)],
   dots:[label(-.79,.82,'Fixed centers, movable surrounds'),label(.27,-.48,'Detached match',gold),D(...control.at,5,gold)],
   metrics:[M('Fixed center radius',target),M('Minimum target-to-inducer gap',gap),M('Detached match ratio',match/target)],
   data:[{label:'Fixed center and chosen match radii',points:[[1,target],[2,target],[3,match]]}],handles:[control]};
 });

add('Plaid aperture problem',[
 P('Second normal angle',0,150,1,57,'°'),
 P('Second normal speed',-.8,.8,.02,.36),
 P('Candidate tangential speed',-1.1,1.1,.025,.25),
 select('Measurement',['One grating','Add second grating'],1)
],String.raw`\mathbf n_i\cdot\mathbf v=s_i`,
 'Drag candidate velocities along the first grating’s constraint. A single aperture does not reveal motion along the stripes. Add another orientation and compare the crossing of two velocity constraints with the moving plaid.',
 ([degrees,speed,tangent,second],time)=>{
  const angle=degrees*Math.PI/180,normal=[Math.cos(angle),Math.sin(angle)];
  const s1=.35,center:Point=[.43,.07],scale=.36;
  const graph=(x:number,y:number):Point=>[center[0]+x*scale,center[1]+y*scale];
  const velocity=(speed-s1*normal[0])/normal[1];
  const unique=second&&Math.abs(normal[1])>1e-6;
  const plotRange=1.20;
  const estimate=second?(unique?(Math.abs(velocity)<=plotRange?'Unique intersection':'Unique intersection, off scale'):
   Math.abs(speed-s1)<1e-6?'Coincident constraints':'Parallel incompatible constraints'):'One component constrained';
  const clipLine=(nx:number,ny:number,s:number)=>{
   const roots:Point[]=[];
   if(Math.abs(ny)>1e-7){
    for(const x of [-plotRange,plotRange]){
     const y=(s-nx*x)/ny;
     if(Math.abs(y)<=plotRange)roots.push(graph(x,y));
    }
   }
   if(Math.abs(nx)>1e-7){
    for(const y of [-plotRange,plotRange]){
     const x=(s-ny*y)/nx;
     if(Math.abs(x)<=plotRange)roots.push(graph(x,y));
    }
   }
   return roots.slice(0,2);
  };
  const size=18,tile=.74/size;
  const texture=Array.from({length:size*size},(_,i)=>{
   const col=i%size,row=Math.floor(i/size),x=col*tile,y=row*tile;
   const first=Math.sin(tau*4*(x/.74-.48)-time*s1*2);
   const added=second?Math.sin(tau*4*((normal[0]*x+normal[1]*y)/.74-.48)-time*speed*2):0;
   const l=Math.round(118+43*(first+added));
   return rect(-.86+x,-.30+y,-.86+x+tile+.001,-.30+y+tile+.001,'rgb('+l+' '+l+' '+l+')');
  });
  const graphCandidate=graph(s1,tangent);
  const handle={label:'the velocity candidate',parameter:2,at:graphCandidate,min:graph(s1,-1.1),max:graph(s1,1.1)};
  return {lines:[...texture,rect(0,-.37,.86,.51,'#203149'),
   L([graph(-plotRange,0),graph(plotRange,0)],dim),L([graph(0,-plotRange),graph(0,plotRange)],dim),
   L(clipLine(1,0,s1),cyan,2),...(second?[L(clipLine(normal[0],normal[1],speed),gold,2)]:[]),
   L([graph(0,0),graphCandidate],white,2)],
   dots:[label(-.85,.61,'Moving aperture'),label(.02,.65,'Velocity constraints'),D(...graphCandidate,6,cyan),
    ...(unique&&Math.abs(velocity)<=plotRange?[D(...graph(s1,velocity),6,gold)]:[])],
   metrics:[['Constraint state',estimate],M('Candidate tangential component',tangent),
    ...(unique?[M('Solved tangential component',velocity)]:[])],
   data:[{label:'First grating velocity constraint',points:[[-plotRange,s1],[plotRange,s1]]},
    ...(unique?[{label:'Solved velocity components',points:[[0,s1],[1,velocity]] as Point[]}]:[])],
   handles:[handle]};
 });
