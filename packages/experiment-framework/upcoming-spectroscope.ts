import {D,L,M,P,S,cyan,gold,model,select,violet,white,type Point} from './combined/tools';

const stellarLines=[
 [{wavelength:410.2,depth:.45},{wavelength:434.0,depth:.62},{wavelength:486.1,depth:.85},{wavelength:656.3,depth:.88}],
 [{wavelength:516.7,depth:.50},{wavelength:517.3,depth:.71},{wavelength:518.4,depth:.78},{wavelength:589.0,depth:.74},{wavelength:589.6,depth:.65}]
];
const ink='#475b82';
const gauss=(displacement:number,fwhm:number)=>Math.exp(-4*Math.log(2)*(displacement/fwhm)**2);

export function gratingAngle(wavelengthNm:number,linesPerMm:number,order:number){
 const sine=wavelengthNm*linesPerMm*order/1e6;
 return Math.abs(sine)<=1?Math.asin(sine):null;
}

export const spectroscope=model([
 P('Grating rulings',300,1500,10,750,'lines/mm'),
 P('Slit angular width',.08,2.5,.02,.40,'mrad'),
 P('Detector wavelength probe',400,680,.5,517.5,'nm'),
 select('Diffraction order',['First order','Second order']),
 select('Synthetic source',['Hydrogen-rich','Metal-line pair'],1)
],String.raw`\sin\theta=m\lambda/d,\qquad
 \Delta\lambda_{\rm slit}\simeq d\cos\theta\,\Delta\theta/m`,
 'Slide the detector probe through a synthetic stellar spectrum. Grating density spreads the lines farther apart on the detector. Narrowing the angular slit resolves nearby absorptions. This normal-incidence model combines ideal grating resolution with an approximate Gaussian slit response and a fixed 8 mm illuminated width.',
 ([density,slit,probe,choice,source])=>{
  const order=choice+1,spacing=1e6/density;
  const limit=spacing/order,max=Math.min(680,limit);
  const angle=(λ:number)=>gratingAngle(λ,density,order);
  const width=(λ:number,θ:number)=>Math.hypot(spacing*Math.cos(θ)*slit/1000/order,λ/(8*density*order));
  const allowed=stellarLines[source].flatMap(({wavelength,depth})=>{
   const θ=angle(wavelength);
   return θ===null?[]:[{wavelength,depth,width:width(wavelength,θ)}];
  });
  const absorption=(λ:number)=>Math.max(.06,1-allowed.reduce((sum,item)=>sum+item.depth*gauss(λ-item.wavelength,item.width),0));
  const x=(λ:number)=>-.82+1.64*(λ-400)/280;
  const ray=(θ:number,distance:number):Point=>[-.42+distance*Math.cos(θ),.37+distance*.43*Math.sin(θ)];
  const θ=angle(probe), full=max>400;
  const graph=full?Array.from({length:561},(_,i):Point=>{
   const λ=400+(max-400)*i/560;
   return [x(λ),-.64+.35*absorption(λ)];
  }):[];
  const e:Point=[x(probe),-.83];
  return {lines:[L([[-.87,.37],[-.42,.37]],white,2),L([[-.42,.18],[-.42,.70]],violet,5),
   ...(θ===null?[]:[L([[-.42,.37],ray(θ,1.05)],gold,2.4)]),
   ...allowed.map(item=>L([[-.42,.37],ray(angle(item.wavelength)!,1.05)],cyan,1)),
   L([[-.82,-.64],[.82,-.64]],ink),...(!full?[]:[L(graph,cyan,2.7)]),L([[x(probe),-.66],[x(probe),-.25]],gold,1),
   L([[-.82,-.83],[.82,-.83]],ink)],
   dots:[D(...e,5,gold),D(-.86,.54,3,white,'Slit beam'),D(-.42,.82,3,violet,'Grating'),
    D(-.81,-.12,3,cyan,'Synthetic detector strip'),...(θ===null?[]:[D(...ray(θ,1.05),5,gold)])],
   handles:[{label:'the wavelength detector probe',at:e,parameter:2,min:[-.82,-.83],max:[.82,-.83]}],
   metrics:[['Diffraction angle',θ===null?'No propagating order':M('',θ*180/Math.PI,'°')[1]],
    ['Approximate spectral width',θ===null?'Outside order':M('',width(probe,θ),'nm')[1]],M('Longest propagating wavelength',limit,'nm')],
   data:[S('Synthetic normalized detector intensity by wavelength (nm)',680,λ=>angle(λ)===null?0:absorption(λ),400)]};
 });
