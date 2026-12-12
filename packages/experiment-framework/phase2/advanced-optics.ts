import { circle,curve } from '../../geometry-engine';
import { reflect,sinc,transmit,unit } from '../../physics-engine/phase2';
import { cyan,D,gold,graph,L,M,model,P,pink,rad,S,white,type Model,type Point } from './tools';
const nm=P('Wavelength',380,730,1,550,'nm');
const material=P('Refractive index',1.1,2.2,.01,1.52);
const spectral=(x:number)=>'hsl('+Math.max(0,280*(700-x)/320)+' 100% 67%)';
export const advancedOptics:Record<string,Model>={
 'OPT-018':model([material,P('Prism apex angle',15,50,1,38,'°'),P('Incidence angle',10,85,1,47,'°')],
 '\u005cdelta=i+e-A,\u005cquad \u005cdelta_{min}=2\u005carcsin(n\u005csin(A/2))-A',
 'At minimum deviation the ray path is symmetric. The output is unavailable if the second face produces total internal reflection.',
 ([n,a,i])=>{
  const apex=a*rad,incident=i*rad,inner=Math.asin(Math.sin(incident)/n),exitSine=n*Math.sin(apex-inner);
  const result=Math.abs(exitSine)<=1?incident+Math.asin(exitSine)-apex:null;
  const minimum=2*Math.asin(n*Math.sin(apex/2))-apex;
  const lines=[L([[-.49,-.56],[0,.67],[.49,-.56],[-.49,-.56]],white,3),L([[-.87,.29],[-.24,0],[.20,-.025]],pink,2.6)];
  if(result!==null)lines.push(L([[.20,-.025],[.88,-.025-Math.tan(result)*.43]],cyan,3));
  return {lines,dots:[D(-.24,0,4,gold)],metrics:[M('Minimum deviation',minimum/rad,'°'),M('Symmetric incidence',(minimum+apex)/(2*rad),'°'),['Current deviation',result===null?'Total internal reflection':M('',result/rad,'°')[1]]]};
 }),
 'OPT-019':model([P('Droplet index',1.28,1.40,.001,1.333),P('Incidence angle',10,77,1,59,'°')],
 '\u005cdelta=\u005cpi+2i-4r',
 'A primary rainbow ray refracts into a spherical droplet, reflects once inside and refracts out. The drawing traces a circular cross section using surface normals.',
 ([n,a])=>{
  const i=a*rad,y=.62*Math.sin(i),x=-.62*Math.cos(i),at:Point=[x,y],inside=transmit([1,0],unit(at),1,n)!;
  const next=(p:Point,d:Point):Point=>{const k=-2*(p[0]*d[0]+p[1]*d[1]);return [p[0]+k*d[0],p[1]+k*d[1]];};
  const hit=next(at,inside),back=reflect(inside,unit(hit)),exit=next(hit,back),out=transmit(back,unit(exit),n,1)!;
  return {lines:[L(circle(0,0,.62),cyan,3),L([[-.93,y],at,hit,exit,[exit[0]+out[0]*.72,exit[1]+out[1]*.72]],gold,2.8)],dots:[D(...at),D(...hit),D(...exit)],metrics:[M('Deviation',180+2*a-4*Math.asin(Math.sin(i)/n)/rad,'°'),M('Refracted angle',Math.asin(Math.sin(i)/n)/rad,'°')]};
 }),
 'OPT-020':model([P('Index gradient',-.004,.004,.0001,.0018,'m⁻¹'),P('Initial slope',-.18,.18,.005,-.08)],
 'y(x)\u005csimeq y_0+\u005ctheta_0x+\u005cfrac12(n\u005cprime/n_0)x^2',
 'Paraxial ray in a vertically graded medium with nearly constant refractive-index gradient. The trajectory bends toward higher refractive index. This is a local small-angle approximation.',
 ([g,s],t)=>{
  const at=(x:number)=>s*x+g*x*x/2,x=(t%5)*5.2,plot=S('Ray height (m) vs range (m)',26,at);
  return graph(plot,[x,at(x)],[M('Horizontal distance',x,'m'),M('Height change',at(x),'m'),M('Index gradient',g,'m⁻¹')]);
 }),
 'OPT-040':model([nm,P('Slit half-width',20,250,5,95,'µm'),P('Screen distance',.03,2,.01,.20,'m')],
 'U(x)\u005cpropto\u005cint_{-a}^{a}e^{i\u005cpi(x-u)^2/(\u005clambda z)}\u005c,du',
 'Fresnel amplitude is integrated by midpoint quadrature across the slit. The far-field comparison removes the quadratic aperture phase. Curves are normalized to the incident aperture amplitude.',
 ([n,a,z])=>{
  const l=n*1e-9,half=a*1e-6,span=3*l*z/half*1000;
  const fresnel=(mm:number)=>{
    const x=mm/1000,count=180;
    let re=0,im=0;
    for(let i=0;i<count;i++){
      const u=(2*(i+.5)/count-1)*half,phase=Math.PI*(u*u-2*x*u)/(l*z);
      re+=Math.cos(phase);im+=Math.sin(phase);
    }
    return (re*re+im*im)/count**2;
  };
  const far=(x:number)=>sinc(2*Math.PI*half*x*.001/(l*z))**2;
  const nearData=S('Fresnel intensity vs screen position (mm)',span,fresnel,-span);
  return {lines:[L(nearData.points.map(([x,y])=>[x/span*.84,y*1.32-.66]),cyan,2.4),L(curve(160,u=>[(2*u-1)*.84,far((2*u-1)*span)*1.32-.66]),pink,1.6)],dots:[D(0,fresnel(0)*1.32-.66)],metrics:[M('Fresnel number',half*half/(l*z)),M('Fresnel on-axis intensity',fresnel(0))],data:[nearData,S('Fraunhofer intensity vs screen position (mm)',span,far,-span)]};
 }),
 'OPT-058':model([P('Focal length',12,95,1,35,'mm'),P('F-number',1.4,16,.1,4),P('Sensor width',10,40,1,36,'mm'),nm],
 'D=f/N,\u005cquad \u005ctheta_{FOV}=2\u005carctan(w/(2f))',
 'Ideal thin-lens imaging of a distant object. Aperture changes diffraction and relative throughput. The field-of-view formula uses sensor width.',
 ([f,n,w,lambda])=>{
  const aperture=f/n,span=.16+.58*(16-n)/14.6,air=2.44*lambda*.001*n;
  return {lines:[L([[0,-span],[0,span]],cyan,4),L([[.63,-.52],[.63,.52]],white,4),...[-1,-.5,0,.5,1].map(i=>L([[-.90,i*span],[0,i*span],[.63,0]],spectral(lambda),2))],dots:[D(.63,0,7)],metrics:[M('Aperture diameter',aperture,'mm'),M('Horizontal field of view',2*Math.atan(w/(2*f))/rad,'°'),M('Airy disk diameter',air,'µm'),M('Relative throughput',1/n**2)]};
 }),
 'OPT-059':model([P('Object distance',20,300,1,100,'cm'),P('Screen distance',4,45,1,18,'cm'),P('Object height',2,25,.5,9,'cm')],
 'h_i=-h_o d_i/d_o','An ideal zero-width pinhole forms an inverted geometric projection. Aperture diffraction and blur are omitted.',
 ([a,b,h])=>{
  const k=.62/Math.max(a,b),x=-a*k,y=.16+.013*h,img=-y*b/a;
  return {lines:[L([[0,-.76],[0,-.03]],white,3),L([[0,.03],[0,.76]],white,3),L([[x,y],[0,0],[b*k,img]],cyan,2.8),L([[x,-y],[0,0],[b*k,-img]],pink,2.8)],dots:[D(x,y),D(b*k,img,5,pink)],metrics:[M('Image height',-h*b/a,'cm'),M('Linear magnification',-b/a)]};
 }),
 'OPT-060':model([P('Grating lines per mm',200,1200,10,600),P('Diffraction order',1,3,1,1),nm],
 'm\u005clambda=d\u005csin\u005ctheta',
 'Normal-incidence transmission grating. A diffraction order appears only when the grating equation gives a real angle.',
 ([linesPerMm,order,lambda])=>{
  const d=1e6/linesPerMm,lines=[L([[0,-.74],[0,.74]],white,4),L([[-.87,0],[0,0]],white,2)];
  for(let n=400;n<=700;n+=20){
    const s=order*n/d;
    if(s<=1)lines.push(L([[0,0],[.87*Math.sqrt(1-s*s),.75*s]],spectral(n),lambda>=n-10&&lambda<n+10?4:1.6));
  }
  const s=order*lambda/d;
  return {lines,dots:[D(0,0,5)],metrics:[M('Grating spacing',d,'nm'),['Selected angle',s>1?'Order absent':M('',Math.asin(s)/rad,'°')[1]]]};
 })
};

export { opticalBench } from './bench';
