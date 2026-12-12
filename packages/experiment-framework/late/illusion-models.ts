import {D,L,M,P,S,lab,model,rad,select,cyan,gold,pink,violet,white,type Bank,type Point} from '../combined/tools';
import {circle,curve} from '../../geometry-engine';

export const illusions:Bank={};
const reveal=select('Measurement overlay',['Hidden','Reveal']);
export const illusionBuilder=model([select('Illusion',['Müller–Lyer','Ponzo','Ebbinghaus','Delboeuf']),P('First length',20,82,1,56,'units'),P('Second length',20,82,1,56,'units'),P('Context angle',15,75,1,34,'°'),P('Context scale',.2,1.4,.05,.8),reveal],String.raw`\Delta L=L_2-L_1`,'Adjust lengths until they appear equal, then reveal the measured geometry. The result measures the stimulus. Your response is collected only in the separate perception task.',([mode,a,b,angle,scale,show])=>{
 const lines=[],dots=[];
 if(mode<2){
  for(const [i,len] of [a,b].entries()){
   const y=i?-.33:.34,x=len*.0085;
   lines.push(L([[-x,y],[x,y]],white,3));
   if(mode===0)for(const sign of [-1,1]){
    const arrowDir=(i?1:-1)*sign;
    const f=.2*scale;
    lines.push(L([[sign*x+arrowDir*f*Math.cos(angle*rad),y+f*Math.sin(angle*rad)],[sign*x,y],[sign*x+arrowDir*f*Math.cos(angle*rad),y-f*Math.sin(angle*rad)]],cyan,2.6));
   }
   if(show)dots.push(D(0,y+.13,3,gold,len+' units'));
  }
  if(mode===1)for(const sign of [-1,1])lines.push(L([[sign*.88,-.8],[sign*.15*scale,.8]],violet,2));
 }else{
  for(const [i,len] of [a,b].entries()){
   const x=i?.47:-.47,r=len*.00255;
   lines.push(L(circle(x,0,r),gold,3));
   if(mode===2){
    const context=(i?.043:.101)*scale;
    for(let k=0;k<6;k++){const theta=k*Math.PI/3,f=r+context+.052;lines.push(L(circle(x+f*Math.cos(theta),f*Math.sin(theta),context),cyan,2));}
   }else lines.push(L(circle(x,0,r+(i?.052:.18)*scale),cyan,2));
   if(show)lines.push(L([[x-r,0],[x+r,0]],white,2.5));
  }
 }
 return {lines,dots,metrics:show?[M('First',a,'units'),M('Second',b,'units'),M('Signed difference',b-a,'units')]:[['Measurement overlay','Hidden']],data:show?[{label:'Length by stimulus',points:[[1,a],[2,b]]}]:[]};
});
const initial=(mode:number)=>({...illusionBuilder,parameters:illusionBuilder.parameters.slice(1).map(p=>({...p})),frame:(v:number[],time:number,points:Point[])=>illusionBuilder.frame([mode,...v],time,points)});
lab(illusions,'Ponzo Illusion',initial(1));
lab(illusions,'Ebbinghaus Illusion',initial(2));
lab(illusions,'Delboeuf rings',initial(3));
lab(illusions,'Illusion Playground',illusionBuilder);
lab(illusions,'Moiré Patterns',model([P('Relative rotation',0,22,.1,6,'°'),P('Line count',8,40,1,22),P('Offset',-.3,.3,.01,0)],String.raw`p_{\rm moiré}=p/[2\sin(\theta/2)]`,'Two equal line gratings interfere visually. A zero-angle overlay has no angular fringe period.',([angle,count,offset])=>{
 const lines=[],a=angle*rad;
 for(let i=0;i<count;i++){
  const x=-.8+1.6*i/(count-1);
  lines.push(L([[x,-.72],[x,.72]],cyan,1));
  const point=(y:number):Point=>[(x+offset)*Math.cos(a)-y*Math.sin(a),(x+offset)*Math.sin(a)+y*Math.cos(a)];
  lines.push(L([point(-.72),point(.72)],pink,1));
 }
 return {lines,dots:[],metrics:[M('Grating interval',1.6/(count-1)),['Fringe interval',angle?M('',1.6/(count-1)/(2*Math.sin(a/2)))[1]:'No angular fringes']],data:[S('Relative grating offset',.72,y=>y*Math.tan(a),-.72)]};
}));
lab(illusions,'Necker cube',model([P('Oblique offset',.12,.72,.01,.43),select('Depth cues',['None','Highlight front A','Highlight front B'])],String.raw`\mathcal P(x,y,z)=(x+sz,y+sz/2)`,'The wireframe permits competing depth interpretations. Optional face cues bias the visible interpretation.',([s,cue])=>{
 const vertices=Array.from({length:8},(_,i):Point=>[(i&1?.37:-.37)+s*(i&4?.5:-.5),(i&2?.37:-.37)+s*(i&4?.25:-.25)]);
 const lines=vertices.flatMap((p,i)=>[1,2,4].flatMap(bit=>i&bit?[]:[L([p,vertices[i|bit]],cue===1&&i<4&&bit!==4?gold:cue===2&&i>=4?gold:cyan,2.5)]));
 return {lines,dots:[],metrics:[M('Offset',s),M('Edges',lines.length)],data:[{label:'Projected vertices',points:vertices}]};
}));
lab(illusions,'Kanizsa Triangle',model([P('Inducer radius',.09,.34,.01,.23),P('Triangle radius',.36,.7,.01,.57),P('Inducer rotation',-70,70,1,0,'°'),reveal],String.raw`p_i=R(\cos(2\pi i/3),\sin(2\pi i/3))`,'Aligned open sectors can induce an apparent triangle. Revealing the contour draws a real edge over the coincident gap.',([radius,spread,angle,show])=>{
 const vertices=Array.from({length:3},(_,i):Point=>{const a=Math.PI/2+i*(2*Math.PI/3);return [spread*Math.cos(a),spread*Math.sin(a)];});
 const lines=vertices.flatMap(([x,y])=>{
  const start=Math.atan2(-y,-x)+Math.PI/6+angle*rad;
  return Array.from({length:15},(_,i)=>L(curve(54,u=>{const a=start+u*5*Math.PI/3,r=radius*(i+1)/15;return [x+r*Math.cos(a),y+r*Math.sin(a)];}),white,2));
 });
 if(show)lines.push(L([...vertices,vertices[0]],gold,1));
 return {lines,dots:[],metrics:[M('Inducer opening',60,'°'),M('Triangle radius',spread)],data:[{label:'Inducer coordinates',points:vertices}]};
}));
lab(illusions,'Horizontal–vertical illusion',model([P('Horizontal length',.2,1.5,.01,.85),P('Vertical length',.2,1.5,.01,.85),reveal],String.raw`r=L_v/L_h`,'A T configuration can bias judgments of equal lengths. Measurements report only geometric length.',([h,v,show])=>({lines:[L([[-h/2,-.6],[h/2,-.6]],white,4),L([[0,-.6],[0,v-.6]],white,4)],dots:show?[D(h/2,-.6,4,gold),D(0,v-.6,4,gold)]:[],metrics:show?[M('Ratio',v/h)]:[['Measurement overlay','Hidden']]})));
lab(illusions,'Hermann grid',model([P('Grid count',3,10,1,6),P('Street fraction',.11,.6,.01,.23)],String.raw`w_{\rm street}=s\,p`,'Observers may see gray patches near some peripheral intersections. Grid spacing determines the stimulus geometry.',([n,w])=>{
 const lines=[],p=1.52/n;
 for(let i=0;i<=n;i++){const x=-.76+i*p;lines.push(L([[x,-.76],[x,.76]],white,180*w/n),L([[-.76,x],[.76,x]],white,180*w/n));}
 return {lines,dots:[],metrics:[M('Grid pitch',p),M('Street fraction',w)],data:[S('Nominal street width',1,x=>x*p)]};
}));
