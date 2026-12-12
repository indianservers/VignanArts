import {cosmic} from './space-earth-life';
import {sedovRadius} from './astronomy-geometry';
import {cyan,D,gold,L,lab,M,model,P,pink,rad,S,select,violet,white,type Point} from './tools';

const tau=2*Math.PI, dim='#455777';
const add=(name:string,...args:Parameters<typeof model>)=>lab(cosmic,name,model(...args));
const path=(fn:(u:number)=>Point,n=96)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const oval=(x:number,y:number,r:number)=>path(u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]);
const map=(x:number,a:number,b:number,lo:number,hi:number)=>lo+(hi-lo)*(x-a)/(b-a);

add('Atmospheric retention',[
 P('Planet escape speed',2,22,.1,5,'km/s'),P('Exobase temperature',200,5500,50,1700,'K'),
 select('Gas',['Hydrogen atoms','Helium atoms','Nitrogen molecules'])
],'\\lambda=v_{esc}^2/(2\\sigma^2),\\quad\\sigma=\\sqrt{k_BT/m}',
 'Change gas species to see why light particles are more likely to exceed escape speed in the same atmosphere. Gold highlights the Maxwell speed distribution above escape speed. This fraction measures how many particles move fast enough to escape, without modeling the escape rate or replenishment.',
 ([escape,temp,gas],time)=>{
  const mass=[1.008,4.0026,28.0134][gas]*1.660539e-27;
  const sigma=Math.sqrt(1.380649e-23*temp/mass)/1e3,lambda=(escape/sigma)**2/2;
  const density=(v:number)=>Math.sqrt(2/Math.PI)*(v/sigma)**2*Math.exp(-.5*(v/sigma)**2)/sigma;
  const high=Math.max(escape*1.14,5.5*sigma),peak=density(Math.sqrt(2)*sigma);
  const xy=(v:number,y:number):Point=>[map(v,0,high,-.76,.77),map(y,0,peak,-.58,.11)];
  const step=sigma*.02;
  let fraction=0;
  for(let i=0;i<550;i++) fraction+=step*density(escape+(i+.5)*step);
  const particles=Array.from({length:15},(_,i)=>{
   const a=tau*i/15,speed=(.55+.18*i)*sigma,canEscape=speed>=escape,f=(time*.5+i*.41)%1;
   const r=.15+(canEscape?.19*f:.075*Math.sin(Math.PI*f));
   return D(r*Math.cos(a),.45+r*Math.sin(a)*.7,3,canEscape?gold:cyan);
  });
  return {lines:[L(oval(0,.45,.15),violet,3),L([xy(0,peak),xy(0,0),xy(high,0)],dim),
   L(path(u=>xy(high*u,density(high*u)),150),cyan,3),
   L(path(u=>{const v=escape+(high-escape)*u;return xy(v,density(v));}),gold,4),L([xy(escape,0),xy(escape,peak)],gold)],
   dots:[...particles,D(...xy(escape,peak),4,gold,'Escape threshold'),D(-.75,.22,4,cyan,'Molecular speeds')],
   metrics:[M('Jeans escape parameter',lambda),M('Particles above escape speed',100*fraction,'%')],
   data:[S('Maxwell speed density versus km/s',high,density)]};
 });

add('Supernova expanding shell',[
 P('Remnant age',500,20000,100,2400,'yr'),P('Explosion energy',.25,3,.05,1,'10⁴⁴ J'),
 P('Ambient hydrogen density',.1,8,.1,1,'cm⁻³'),P('Sightline impact radius',0,1,.01,.8,'shell radii')
],'R_s\\simeq1.15(E t^2/\\rho)^{1/5},\\quad v_s=2R_s/(5t)',
 'Age a Sedov–Taylor blast wave and select a sightline through its shell. A longer path through an optically thin shell appears brighter. The ideal remnant has a fixed fractional shell thickness and uniform ambient density. Radiative cooling is omitted.',
 ([age,energy,n,impact],time)=>{
  const radius=(years:number)=>sedovRadius(years,energy,n);
  const pc=radius(age)/3.08567758e16,speed=.4*radius(age)/(age*31557600*1000),display=.117+.18*pc/(pc+9);
  const inner=.89,chord=(b:number)=>2*(Math.sqrt(Math.max(0,1-b*b))-Math.sqrt(Math.max(0,inner*inner-b*b)));
  const filaments=Array.from({length:84},(_,i)=>{
   const a=i*2.39996,r=display*(inner+(1-inner)*(i*.414214%1));
   return D(-.44+r*Math.cos(a),.12+r*Math.sin(a),1.7+(i%6)/2,i%3?cyan:violet);
  });
  const x=-.44+impact*display,y=display*Math.sqrt(1-impact*impact);
  const xy=(x:number,y:number):Point=>[map(x,0,1,.03,.79),-.4+1.08*y];
  const curve=S('Relative shell brightness versus impact radius',1,chord);
  return {lines:[L(oval(-.44,.12,display*(1+.12*(time*.38%1))),dim),
   L(oval(-.44,.12,display*inner),cyan),L(oval(-.44,.12,display),violet,3),
   L([[x,.12-y],[x,.12+y]],gold,4),L([xy(0,.97),xy(0,0),xy(1,0)],dim),
   L(curve.points.map(([u,v])=>xy(u,v)),pink,3)],
   dots:[...filaments,D(...xy(impact,chord(impact)),6,gold),D(-.71,-.37,3,cyan,'Shell cross-section'),
    D(.08,.62,4,pink,'Projected brightness')],
   handles:[{label:'the sightline marker',at:xy(impact,chord(impact)),parameter:3,min:xy(0,0),max:xy(1,0)}],
   metrics:[M('Shock radius',pc,'pc'),M('Shock velocity',speed,'km/s'),M('Sightline length inside shell',pc*chord(impact),'pc')],
   data:[curve,S('Shock radius (pc) versus age (yr)',20000,x=>radius(x)/3.08567758e16,500)]};
 });

add('Gas-to-star surface density relation',[
 P('Mean gas surface density',1,100,1,20,'M☉/pc²'),P('Gas clumping contrast',0,2,.05,.75),
 P('Star formation power-law index',1,1.8,.02,1.4)
],'\\Sigma_{\\rm SFR}=A\\,(\\Sigma_{\\rm gas}/\\Sigma_0)^N',
 'Compare gas and newly forming stars in matching synthetic patches. Raising the power-law index makes dense patches contribute more of the total star formation. All slopes share the same reference value at 10 solar masses of gas per square parsec.',
 ([density,contrast,index])=>{
  const patches=Array.from({length:32},(_,i)=>Math.exp(contrast*(.49*Math.sin(i*2.7)+.4*Math.cos(i*.58))));
  const mean=patches.reduce((sum,x)=>sum+x,0)/patches.length,gas=patches.map(f=>density*f/mean);
  const sfr=(x:number)=>.00628*(x/10)**index,meanRate=gas.reduce((sum,x)=>sum+sfr(x),0)/gas.length;
  const mosaic=(offset:number,v:(x:number)=>number,rgb:string)=>gas.map((density,i)=>{
   const x=offset+i%8*.086,y=.34-Math.floor(i/8)*.163,alpha=.12+.84*v(density);
   return L([[x-.031,y],[x+.031,y]],'rgba('+rgb+','+alpha+')',18);
  });
  return {lines:[...mosaic(-.76,x=>x/(x+35),'80,221,250'),...mosaic(.09,x=>sfr(x)/(sfr(x)+.05),'255,201,115')],
   dots:[D(-.78,.57,3,cyan,'Gas column'),D(.07,.57,3,gold,'Star formation'),
    D(-.78,-.43,3,white,'Each square is the same patch in both maps')],
   metrics:[M('Mean star formation surface density',meanRate,'M☉/yr/kpc²'),M('Clumping multiplier',meanRate/sfr(density))],
   data:[{label:'Patch gas and star formation surface densities',points:gas.map(x=>[x,sfr(x)])}]};
 });

add('Photometric airmass correction',[
 P('Target altitude',15,90,1,35,'°'),P('Extinction coefficient',.04,.55,.01,.22,'mag/airmass'),
 P('Instrumental magnitude',4,15,.1,8.2,'mag')
],'X\\simeq\\sec z,\\quad m_0=m_{obs}-kX',
 'Lower a star toward the horizon and watch its light cross a longer path through the atmosphere. The signal bars show observed flux as a fraction of above-atmosphere flux. A separate detector spot uses a compressed brightness scale. The plane-parallel approximation applies here at altitudes of 15° or higher.',
 ([alt,k,observed],time)=>{
  const a=alt*rad,airmass=1/Math.sin(a),transmission=10**(-.4*k*airmass);
  const corrected=observed-k*airmass;
  const site:Point=[-.7,-.53],vertical=.37,end:Point=[site[0]+vertical/Math.tan(a),site[1]+vertical];
  const slab=(y:number)=>L([[-.76,y],[.8,y]],dim,2);
  const bars=[{x:.4,f:transmission,color:gold,label:'Observed'},{x:.63,f:1,color:cyan,label:'Corrected'}];
  const rays=Array.from({length:7},(_,i)=>{
   const f=1-(time*.7+i/7)%1;
   return D(site[0]+f*(end[0]-site[0]),site[1]+f*vertical,2.5,gold);
  });
  return {lines:[slab(site[1]),slab(end[1]),L([site,[site[0],end[1]]],cyan,2),L([site,end],gold,3),
    ...bars.map(bar=>L([[bar.x,.1],[bar.x,.1+.51*bar.f]],bar.color,12))],
   dots:[...rays,D(...site,5,white,'Observer'),D(...end,6,gold,'Star ray'),
    ...bars.map(bar=>D(bar.x-.025,.02,3,bar.color,bar.label)),D(-.72,.46,3+10*(15-observed)/11,white,'Detector image')],
   metrics:[M('Airmass',airmass),M('Above-atmosphere magnitude',corrected,'mag'),M('Transmitted flux',100*transmission,'%')],
   data:[S('Atmospheric extinction (mag) by altitude (°)',90,x=>k/Math.sin(x*rad),15)]};
 });


