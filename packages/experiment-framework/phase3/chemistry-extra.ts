import { circle,curve } from '../../geometry-engine';
import { D,L,M,P,S,cyan,gold,model,pink,rad,violet,white,type Model,type Point } from '../phase2/tools';
const result:Record<string,Model>={};
const put=(n:number,m:Model)=>{result['CHEM-'+String(n).padStart(3,'0')]=m;};
const count=P('Electron markers',2,8,1,4);
for(const i of [11,13,14,15,19]){
 const names:Record<number,[string,string,string]>={11:['Sodium','Chlorine','One electron is transferred in this ion-accounting diagram. Ionic solids generally consist of extended lattices rather than isolated molecular pairs.'],13:['Donor lone pair','Acceptor site','A Lewis acid accepts an electron pair supplied by a Lewis base. After formation, a coordinate bond is not intrinsically different from another covalent bond.'],14:['Metal centers','Delocalized carriers','Mobile carriers are shown as an analogy for delocalized electrons. Marker paths do not represent classical electron orbits.'],15:['Carbon center','Hydrogen sites','A methane Lewis diagram counts four shared bonding pairs and no carbon lone pairs.'],19:['Donor O–H','Acceptor O','Hydrogen bonding is an attraction between a donor hydrogen and an acceptor site. The dotted connection does not change either molecule’s covalent bond count.']};
 const [left,right,note]=names[i];
 const stage={...P('Display step',0,1,1,0),choices:['Initial arrangement','Completed diagram']};
 put(i,model(i===14?[count,P('Center rows',2,4,1,3)]:[stage,P('Diagram separation',.4,1.4,.05,.85)],'\\text{Electron and site accounting}',note,([a,b],t)=>{
  if(i===14){
    const dots=Array.from({length:b*b},(_,k)=>D(-.58+(k%b)*1.16/(b-1),.57-Math.floor(k/b)*1.14/(b-1),11,violet));
    for(let j=0;j<a;j++)dots.push(D(-.66+1.32*((t*.19+j*.613)%1),-.55+1.1*((j*.207+t*.052)%1),4,cyan));
    return {lines:[],dots,metrics:[M('Lattice centers in section',b*b),M('Illustrative carrier markers',a)]};
  }
  const half=b/2,lines=[],dots=[D(-half,0,15,pink,left),D(half,0,15,cyan,right)];
  if(i===15){
    for(let k=0;k<4;k++){
      const q=k*Math.PI/2,d:Point=[b*.45*Math.cos(q),b*.45*Math.sin(q)];
      dots.push(D(...d,10,white,'H'));
      if(a)lines.push(L([[-half,0],d],cyan,2));
    }
    return {lines,dots,metrics:[M('Shared electron pairs',a?4:0),M('Carbon valence electrons',4)]};
  }
  if(i===11)dots.push(D(a?half+.09:-half+.10,.15,5,gold,'e−'));
  if(i===13)for(const y of [-.055,.055])dots.push(D(a?0:-half+.14,y,4,gold));
  if(i===13&&a)lines.push(L([[-half,0],[half,0]],gold));
  if(i===19){
    dots.push(D(-half+.21,0,8,white,'H'));
    lines.push(L([[-half,0],[-half+.21,0]],white,3));
    if(a)for(let k=1;k<=9;k++)dots.push(D(-half+.21+k*(b-.21)/10,0,3,gold));
  }
  return {lines,dots,metrics:[['Display',a?'Completed diagram':'Initial arrangement'],...(i===11?[M('Cation charge',a,'e'),M('Anion charge',-a,'e')]:i===13?[M('Donated electron count',a?2:0)]:[M('Covalent donor O–H bonds',1)])]};
 }));
}
for(const i of [26,27,28,29,30]){
 const adjustable=i===26||i===30;
 put(i,model(adjustable?[P('Dihedral angle',0,360,1,60,'°')]:[{...P('Compare form',0,1,1,0),choices:i===28?['Cis','Trans']:i===29?['Left-handed arrangement','Mirror arrangement']:['Unbranched','Branched']}],
 adjustable?'E(\u005cphi)\u005cpropto1+\u005ccos(3\u005cphi)':'\\text{Same composition, distinct arrangement}',
 adjustable?'A Newman-style projection of a rotatable bond. The threefold torsional profile is normalized and illustrative.':i===27?'Butane and isobutane share C₄H₁₀ and differ in carbon connectivity. Hydrogen positions are omitted.':i===28?'A restricted double bond holds substituents on the same side (cis) or opposite sides (trans).': 'Four distinct substituents around a center produce non-superimposable mirror arrangements.',
 ([a])=>{
  if(adjustable){
    const x=a*rad,lines=[L(circle(0,0,.23),white)],dots=[D(0,0,5,white)];
    for(let k=0;k<3;k++){const th=2*Math.PI*k/3;lines.push(L([[0,0],[.52*Math.cos(th),.52*Math.sin(th)]],pink,3),L([[.23*Math.cos(th+x),.23*Math.sin(th+x)],[.68*Math.cos(th+x),.68*Math.sin(th+x)]],cyan,2));}
    const at=(q:number)=>(1+Math.cos(3*q*rad))/2;
    return {lines,dots,metrics:[M('Dihedral angle',a,'°'),M('Normalized torsional profile',at(a))],data:[S('Illustrative torsional profile',360,at)]};
  }
  const sites:Point[]=i===27?(a?[[-.58,0],[0,0],[.58,0],[0,.52]]:[[-.69,0],[-.23,.28],[.23,0],[.69,.28]]):i===28?[[-.27,0],[.27,0],[-.63,.46],[.63,a?-.46:.46]]:[[0,0],[-.58,-.44],[.58,-.44],[0,.61]];
  const links=i===27&&!a?[[0,1],[1,2],[2,3]]:i===27?[[0,1],[1,2],[1,3]]:i===28?[[0,1],[0,2],[1,3]]:[[0,1],[0,2],[0,3]];
  return {lines:links.map(([j,k])=>L([sites[j],sites[k]],white,j===0&&i===28?5:2.5)),dots:sites.map((p,j)=>D(...p,10,j<2?cyan:j===2?(i===29&&a?pink:gold):(i===29&&a?gold:pink),i===27?'C':j===0&&i===29?'Center':String(j+1))),metrics:[['Arrangement',i===27?(a?'Branched':'Unbranched'):i===28?(a?'Trans':'Cis'):(a?'Mirror ordering':'Original ordering')]]};
 }));
}
for(const i of [37,38,39,40]){
 put(i,model([P('Center separation',.4,1.6,.05,.9),{...P('Lobe alignment or phase',0,1,1,0),choices:['Same phase','Opposite phase']}],
 '\\psi_{+/-}\\propto\\phi_A\\pm\\phi_B',
 'Qualitative linear combinations of local orbital shapes. Phase colors indicate signs, not electrical charge. Energy levels are illustrative rather than computed molecular energies.',
 ([a,b])=>{
   const lines=[L([[-.85,0],[.85,0]],white,1)],dots=[];
   if(i===40){
     lines.push(L([[-.72,-.35],[-.31,-.35]],cyan),L([[.31,-.35],[.72,-.35]],cyan),L([[-.2,b?.48:-.59],[.2,b?.48:-.59]],pink,3));
   }else{
     for(let side=-1;side<=1;side+=2){
       const x=side*a*.36;
       lines.push(L(curve(80,u=>{const q=u*2*Math.PI;return i===37?[x+.27*Math.cos(q),.18*Math.sin(q)]:[x+.18*Math.cos(q)*Math.sin(q),.45*Math.sin(q)];}),side>0&&b?pink:cyan,3));
       dots.push(D(x,0,6,gold));
     }
     if(i===39)for(let k=0;k<4;k++)lines.push(L([[0,0],[.51*Math.cos(k*Math.PI/2),.51*Math.sin(k*Math.PI/2)]],violet,2));
   }
   return {lines,dots,metrics:[['Relative phase',b?'Opposite':'Same'],['Model',i===40?'Qualitative energy levels':i===39?'Hybrid-orientation sketch':'Lobe overlap sketch'],M('Normalized separation',a)]};
 }));
}
for(const i of [74,75,76]){
 put(i,model([P('Orientation',0,180,1,35,'°'),P('Repeated cells',1,3,1,2),...(i===76?[{...P('Carbon structure',0,1,1,0),choices:['Diamond motif','Graphite layer']}]:[])],'\\text{Periodic basis + translated lattice}',
 i===74?'Two offset close-packed triangular layers illustrate the AB stacking basis of HCP.':i===75?'A projected rocksalt basis with alternating ions. Coordination is six in the ideal bulk structure.':'Layered graphite and tetrahedral diamond are represented by a unit-cell motif. Bond directions in the projected sketch are conceptual.',
 ([a,n,structure=0])=>{
   const q=a*rad,proj=(x:number,y:number,z:number):Point=>[(x*Math.cos(q)+z*Math.sin(q))*.77,(y+.31*(-x*Math.sin(q)+z*Math.cos(q)))*.7];
   const dots=[],lines=[];
   if(i===76){
     if(structure===0){
       const sites=[[.4,.4,.4],[-.4,-.4,.4],[-.4,.4,-.4],[.4,-.4,-.4]];
       for(const [x,y,z] of sites){const p=proj(x,y,z);dots.push(D(...p,9,cyan,'C'));lines.push(L([[0,0],p],violet,2.5));}
       dots.push(D(0,0,11,pink,'C'));
     }else for(let k=0;k<n;k++){
       const z=(k-(n-1)/2)*.38;
       const ring=curve(6,u=>proj(.52*Math.cos(2*Math.PI*u),.52*Math.sin(2*Math.PI*u),z));
       ring.slice(0,-1).forEach(p=>dots.push(D(...p,8,k%2?pink:cyan)));
       lines.push(L(ring,violet,2));
     }
     return {lines,dots,metrics:[['Carbon motif',structure?'Graphite ring layers':'Diamond local tetrahedron'],M('Nearest neighbor count',structure?3:4)]};
   }
   for(let k=0;k<n;k++)for(let j=0;j<3;j++)for(let h=0;h<3;h++){
     const x=(h-1)*.34+(i===74?.17*((j+k)%2):0),y=(j-1)*(i===74?.29445:.34)+(i===74?.09815*(k%2):0),z=(k-(n-1)/2)*.48,p=proj(x,y,z);
     dots.push(D(...p,8,i===75?(k+j+h)%2?cyan:pink:k%2?pink:cyan));
     if(h>0)lines.push(L([p,proj(x-.34,y,z)],violet,1));
     if(j>0&&i!==74)lines.push(L([p,proj(x,y-.34,z)],violet,1));
   }
   return {lines,dots,metrics:[M('Layers displayed',n),['Geometry',i===74?'AB stacked section':i===75?'Alternating ions':'Carbon motif'],...(i===75?[M('Bulk nearest-neighbor coordination',6)]:[])]};
 }));
}
export const chemistryExtra=result;
