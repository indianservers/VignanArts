import { circle,curve } from '../../geometry-engine';
import { malus,raySegment,reflect,sinc,transmit } from '../../physics-engine/phase2';
import { arrow,cyan,D,gold,graph,L,M,model,P,pink,rad,S,violet,white,type Model,type Point } from './tools';

const incidence=P('Incidence angle',0,85,1,36,'°');
const index=P('Refractive index',1,2.5,.01,1.5);
const wavelength=P('Wavelength',380,720,1,532,'nm');
const rayColor=(nm:number)=>'hsl('+Math.max(0,280*(700-nm)/320)+' 100% 70%)';
const directions=(angle:number):Point=>[Math.sin(angle),-Math.cos(angle)];

function interfaceModel(kind:number){
  const fromDense=[14,15,16].includes(kind);
  return model([incidence,index,...(kind===12||kind===13?[P('Thickness or depth',1,12,.1,5,'cm')]:[])],
    kind===1?'\u005ctheta_r=\u005ctheta_i':'n_1\u005csin\u005ctheta_1=n_2\u005csin\u005ctheta_2',
    kind===12?'Two parallel interfaces bend a ray twice. The exiting ray is parallel to the incident ray and laterally displaced.':kind===13?'A ray reaching the observer is extended backward. Near normal incidence a submerged object appears at depth d/n.':kind===1?'Angles are measured from the normal. The reflected direction has the opposite normal component.':'The model uses a flat dielectric interface. A transmitted ray exists only when Snell’s law has a real angle.',
    ([a,n,d=5],_t,points)=>{
      const p=points.at(-1),theta=p?Math.atan2(Math.abs(p[0]-.5),Math.max(.04,.5-p[1])):a*rad;
      const incident=directions(theta);
      const r=reflect(incident,[0,1]);
      const transmitted=transmit(incident,[0,1],fromDense?n:1,fromDense?1:n);
      const critical=Math.asin(1/n);
      const lines=[L([[-.94,0],[.94,0]],white),L([[0,-.75],[0,.75]],violet,1),...arrow([-incident[0]*.79,-incident[1]*.79],[0,0],pink),...arrow([0,0],[r[0]*.76,r[1]*.76],gold)];
      if(transmitted&&kind!==1){
        if(kind===12){
          const depth=.06+d*.024,shift=depth*transmitted[0]/Math.max(.03,-transmitted[1]);
          lines.push(L([[-.94,-depth],[.94,-depth]],white),L([[0,0],[shift,-depth]],cyan,3),L([[shift,-depth],[shift+incident[0]*.42,-depth+incident[1]*.42]],cyan,3));
        }else lines.push(L([[0,0],[transmitted[0]*.82,transmitted[1]*.82]],cyan,3));
      }
      if(kind===13){
        lines.push(L([[0,0],[-.68*Math.sin(theta),-.68*Math.cos(theta)]],violet,1));
        return {lines,dots:[D(0,-.58,8,gold,'Object'),D(0,-.58/n,5,cyan,'Paraxial apparent depth')],metrics:[M('True depth',d,'cm'),M('Near-normal apparent depth',d/n,'cm')]};
      }
      if(kind===16){
        lines.push(L([[-.92,-.45],[.92,-.45]],white));
        if(!transmitted){
          const dx=.45*Math.tan(theta),path:Point[]=[[0,0]];
          for(let i=1;i<=6&&i*dx<.92;i++)path.push([i*dx,i%2?-.45:0]);
          lines.push(L(path,cyan,3));
        }
      }
      return {lines,dots:[D(0,0,5)],metrics:[M('Incident angle',theta/rad,'°'),M('Reflection angle',theta/rad,'°'),...(kind===1?[]:[M('Dense-to-air critical angle',critical/rad,'°'),['Transmitted angle',transmitted?String((Math.acos(Math.min(1,Math.abs(transmitted[1])))/rad).toFixed(2))+'°':'Total internal reflection'] as [string,string]])]};
    });
}

function mirror(kind:number){
  const parameters=kind<=4||kind===10?[P('Mirror angle',-40,40,1,0,'°'),P('Source elevation',-60,60,1,-24,'°'),P('Second mirror angle',-70,70,1,48,'°')]:
    [P('Object distance',3,25,.1,12,'cm'),P('Focal length magnitude',2,12,.1,5,'cm'),P('Object height',.4,4,.1,1.4,'cm')];
  return model(parameters,kind<=4||kind===10?'\u005cmathbf r=\u005cmathbf d-2(\u005cmathbf d\u005ccdot\u005cmathbf n)\u005cmathbf n':'\u005cfrac1f=\u005cfrac1{d_o}+\u005cfrac1{d_i}',
    kind<=4||kind===10?'Trace finite plane mirror segments by their actual surface intersections. Rotating a mirror changes its normal and reflected direction.':'Paraxial spherical mirror diagram using positive object distance and focal length for concave mirrors. Negative image distance denotes a virtual image. The parabolic view uses its analytic surface normal.',
    ([a,b,c],_t,points)=>{
      if(kind<=4||kind===10){
        const origin:Point=[-.81,(points.at(-1)?.[1]??.5)*-1.3+.65];
        const build=(x:number,y:number,theta:number):[Point,Point,Point]=>{
          const t=theta*rad,c=Math.cos(t),s=Math.sin(t);
          return [[x+s*.5,y-c*.5],[x-s*.5,y+c*.5],[c,s]];
        };
        const surfaces=[build(.15,0,a),...(kind===3||kind===4||kind===10?[build(-.24,.53,c)]:[])];
        const lines=surfaces.map(([p,q])=>L([p,q],white,4));
        let position=origin,dir:Point=[Math.cos(b*rad),Math.sin(b*rad)],hits=0;
        for(let i=0;i<7;i++){
          const hit=surfaces.flatMap(([start,end,normal])=>{
            const p=raySegment(position,dir,start,end);
            return p?[{p,normal,d:Math.hypot(p[0]-position[0],p[1]-position[1])}]:[];
          }).sort((a,b)=>a.d-b.d)[0];
          if(!hit){lines.push(L([position,[position[0]+2*dir[0],position[1]+2*dir[1]]],cyan,2.6));break;}
          lines.push(L([position,hit.p],i%2?gold:pink,3));
          dir=reflect(dir,hit.normal);position=hit.p;hits++;
        }
        const dots=[D(...origin,7,gold,'Source')];
        if(kind===2){
          const [, , n]=surfaces[0],d=(origin[0]-.15)*n[0]+origin[1]*n[1];
          const image:Point=[origin[0]-2*d*n[0],origin[1]-2*d*n[1]];
          dots.push(D(...image,6,violet,'Virtual image'));
          lines.push(L([origin,image],'#7963b8',1));
        }
        return {lines,dots,metrics:[M('Mirror angle',a,'°'),M('Reflections',hits)]};
      }
      if(kind===9){
        const f=.23+a/120;
        const lines=[L(curve(80,u=>{const y=u*1.35-.675;return [.62-y*y/(4*f),y];}),white,3)];
        const dots=[D(.62-f,0,6,gold,'Focus')];
        for(const y of [-.62,-.4,-.2,0,.2,.4,.62]){
          const x=.62-y*y/(4*f),p:Point=[x,y],r=reflect([1,0],[1,y/(2*f)]);
          lines.push(L([[-.94,y],p,[x+r[0]*1.05,y+r[1]*1.05]],cyan));
        }
        return {lines,dots,metrics:[M('Normalized focal length',f)]};
      }
      const f=kind===6?-b:b,den=1/f-1/a;
      const image=Math.abs(den)<1e-9?null:1/den;
      const scale=.65/Math.max(a,Math.abs(f),Math.min(Math.abs(image??0),40));
      const x=-a*scale,h=c*.12;
      const lines=[L([[-.94,0],[.94,0]],white,1),L(curve(60,u=>{const y=1.3*u-.65;return [-.14*y*y*Math.sign(f),y];}),white,3),...arrow([x,0],[x,h],gold)];
      lines.push(L([[x,h],[0,h],[-.85,h-.85*h/(f*scale)]],cyan));
      lines.push(L([[x,h],[0,0],[-.85,-.85*h/(-x)]],pink));
      const dots=[D(-f*scale,0,5,gold,'F')];
      if(image!==null){
        const xx=-image*scale,yy=-image/a*h;
        if(Math.abs(xx)<1&&Math.abs(yy)<.9){
          lines.push(...arrow([xx,0],[xx,yy],image>0?gold:violet));
          if(image<0)lines.push(L([[0,h],[xx,yy],[0,0]],violet,1));
        }
      }
      return {lines,dots,metrics:[['Image distance',image===null?'At infinity':M('',image,'cm')[1]],['Magnification',image===null?'Undefined at focus':M('',-image/a)[1]],M('Signed focal length',f,'cm')]};
    });
}

function lens(kind:number){
  const negative=[22,52].includes(kind);
  const two=[26,30,55,56,57].includes(kind);
  return model([P('Object distance',3,55,.1,14,'cm'),P('Focal length magnitude',2,20,.1,8,'cm'),P('Object height',.3,4,.1,1.4,'cm'),...(two?[P('Lens separation',.5,24,.1,10,'cm'),P('Second focal length',2,20,.1,5,'cm')]:[])],
    '1/f=1/d_o+1/d_i,\u005cqquad m=-d_i/d_o',
    'Uses the paraxial thin-element approximation. A negative focal length denotes a diverging element. Back-projected rays show virtual image formation. Eye configurations are simplified optical diagrams.',
    ([distance,base,height,separation=0,second=1],_t,points)=>{
      if(points.length)distance=3+Math.max(0,Math.min(1,points.at(-1)![0]))*52;
      const f=negative?-base:base,xMin=-distance-2,xMax=Math.max(30,separation+20);
      const x=(u:number)=>-.88+1.76*(u-xMin)/(xMax-xMin);
      const y=(u:number)=>Math.max(-.95,Math.min(.95,u*.12));
      const lensShape=(at:number,shade:string)=>L(curve(96,u=>[x(at)+.039*Math.sin(u*2*Math.PI),.74*Math.cos(u*2*Math.PI)]),shade,2.8);
      const lines=[L([[-.94,0],[.94,0]],white,1),lensShape(0,cyan),...arrow([x(-distance),0],[x(-distance),y(height)],gold)];
      if(two)lines.push(lensShape(separation,violet));
      const colors=[pink,cyan,gold];
      for(const [i,entrance] of [-1,0,1].entries()){
        const distanceSlope=(entrance-height)/distance;
        const deflection=kind===28?1+.30*entrance**2:kind===29?1+.12*entrance:1;
        let slope=distanceSlope-deflection*entrance/f;
        const path:Point[]=[[x(-distance),y(height)],[x(0),y(entrance)]];
        let exit=entrance;
        if(two){exit+=separation*slope;path.push([x(separation),y(exit)]);slope-=exit/(kind===30?-second:second);}
        path.push([x(xMax),y(exit+(xMax-separation)*slope)]);
        lines.push(L(path,colors[i],2.2));
      }
      const a=1-distance/f;
      const b=distance+separation*a;
      const d=a-(two?b/(kind===30?-second:second):0);
      const image=Math.abs(d)<1e-9?null:-b/d;
      const magnification=image===null?null:1/(d||1);
      const dots=[D(x(f),0,5,cyan,'F')];
      if(image!==null&&image+separation>=xMin&&image+separation<=xMax){
        const coordinate=x(image+separation),h=y(height*magnification!);
        lines.push(...arrow([coordinate,0],[coordinate,h],gold));
        if(image<0)lines.push(L([[x(separation),0],[coordinate,h]],violet,1));
      }
      return {lines,dots,metrics:[M('Signed focal length',f,'cm'),['Image from last element',image===null?'At infinity':M('',image,'cm')[1]],['Magnification',magnification===null?'Undefined at focus':M('',magnification)[1]]]};
    });
}
function waves(kind:number){
  return model([wavelength,P('Slit width',5,140,1,25,'µm'),P('Slit separation',25,450,1,145,'µm'),P('Screen distance',.2,3,.05,1,'m'),P('Relative phase',0,360,1,0,'°')],
    kind===32?'I/I_0=\u005cmathrm{sinc}^2(\u005cpi a\u005csin\u005ctheta/\u005clambda)':'I/I_0=\u005cmathrm{sinc}^2(\u005calpha)\u005cleft|\u005cfrac1N\u005csum_{k=0}^{N-1}e^{ik\u005cdelta}\u005cright|^2',
    kind>=35?'Two coherent paths combine through a phase difference. This scalar, equal-amplitude model neglects detector imperfections and losses.':'Far-field scalar diffraction and interference. The slit envelope and array factor are computed independently. Near-field diffraction is outside this model.',
    ([nm,a,d,z,p],_t)=>{
      const lambda=nm*1e-9;
      const evaluate=(mm:number)=>{
        const sine=Math.sin(Math.atan(mm*.001/z));
        const delta=2*Math.PI*d*1e-6*sine/lambda+p*rad;
        if(kind===35||kind===36)return Math.cos((p*rad+mm*.62)/2)**2;
        if(kind===37)return Math.sin((p*rad+mm*mm*.11)/2)**2;
        if(kind===38)return Math.cos((p*rad+4*Math.PI*1.45*a*1e-9/lambda+mm*.014)/2)**2;
        if(kind===39)return .5+.5*Math.exp(-Math.abs(mm)/5)*Math.cos(delta);
        const count=kind===32?1:kind===33?4:kind===34?12:2;
        let re=0,im=0;
        for(let j=0;j<count;j++){re+=Math.cos(j*delta);im+=Math.sin(j*delta);}
        return sinc(Math.PI*a*1e-6*sine/lambda)**2*(re*re+im*im)/count**2;
      };
      const s=S('Normalized intensity vs screen coordinate (mm)',12,evaluate,-12);
      const color=rayColor(nm);
      const frame=graph(s,[0,evaluate(0)],[M('Center intensity',evaluate(0)),M('Wavelength',nm,'nm'),...(kind<=34?[M('Paraxial fringe spacing',lambda*z/(d*1e-6)*1000,'mm')]:[])]);
      frame.lines.push(...curve(160,u=>[u,evaluate(24*u-12)]).map(([u,intensity])=>L([[1.6*u-.8,.50],[1.6*u-.8,.76]],color.replace(')', ' / '+Math.max(.04,intensity*.9)+')'),2.5)));
      return frame;
    });
}
function polarization(kind:number){
  return model([P('Analyzer orientation',0,180,1,45,'°'),P('Component ratio',.1,1,.01,.6),P('Phase retardance',0,360,1,90,'°'),...(kind===45?[index]:[])],
    kind===45?'\u005ctan\u005ctheta_B=n_2/n_1':'I/I_0=|E_x\u005ccos\u005ctheta+E_y\u005csin\u005ctheta|^2',
    'The component fields are combined coherently, and the analyzer intensity is normalized by incident intensity. This ideal model neglects optical losses.',
    ([a,b,p,n=1.5],t)=>{
      const ratio=kind===41||kind===44||kind===46?0:kind===42?1:b;
      const phase=kind===42?Math.PI/2:kind===41?0:p*rad;
      const intensity=(theta:number)=>{
        const x=Math.cos(theta)+ratio*Math.cos(phase)*Math.sin(theta),y=ratio*Math.sin(phase)*Math.sin(theta);
        return (x*x+y*y)/(1+ratio*ratio);
      };
      if(kind===45){
        const beta=Math.atan(n),r=transmit(directions(beta),[0,1],1,n)!;
        return {lines:[L([[-.9,0],[.9,0]],white),L([[-.7*Math.sin(beta),.7*Math.cos(beta)],[0,0],[.7*Math.sin(beta),.7*Math.cos(beta)]],pink),L([[0,0],[.82*r[0],.82*r[1]]],cyan)],dots:[D(0,0,5)],metrics:[M('Brewster angle',beta/rad,'°'),M('Index ratio',n)]};
      }
      const path=(u:number):Point=>[.6*Math.cos(u),.6*ratio*Math.cos(u+phase)];
      const i=kind===44||kind===46?malus(a*rad):intensity(a*rad);
      return {lines:[L(curve(110,u=>path(u*2*Math.PI)),cyan),...arrow([0,0],path(t*3),gold),L([[-.72*Math.cos(a*rad),-.72*Math.sin(a*rad)],[.72*Math.cos(a*rad),.72*Math.sin(a*rad)]],pink,1)],dots:[D(...path(t*3))],metrics:[M('Normalized transmitted intensity',i),M('Analyzer orientation',a,'°'),M('Phase difference',phase/rad,'°')],data:[S('Analyzer intensity vs angle (°)',180,s=>intensity(s*rad))]};
    });
}

export const optics:Record<string,Model>={};
for(let i=1;i<=16;i++){
  if(i===11)continue; // The existing Phase 1 refraction lab remains on its original route.
  optics['OPT-'+String(i).padStart(3,'0')]=i===1||i>=12?interfaceModel(i):mirror(i);
}
for(let i=21;i<=30;i++)optics['OPT-'+String(i).padStart(3,'0')]=lens(i);
for(let i=31;i<=39;i++)optics['OPT-'+String(i).padStart(3,'0')]=waves(i);
for(let i=41;i<=47;i++)optics['OPT-'+String(i).padStart(3,'0')]=polarization(i);
for(let i=51;i<=57;i++)optics['OPT-'+String(i).padStart(3,'0')]=lens(i);

optics['OPT-048']=model([P('Red',0,255,1,220),P('Green',0,255,1,105),P('Blue',0,255,1,205)],'C=(R,G,B)','Controls set the three displayed RGB intensities. A display primary is a device-dependent color representation.',([r,g,b])=>({lines:[L(circle(0,0,.62),`rgb(${r},${g},${b})`,18)],dots:[D(0,0,38,`rgb(${r},${g},${b})`)],metrics:[M('Red',r),M('Green',g),M('Blue',b)]}));
optics['OPT-049']=model([P('Cyan coverage',0,1,.01,.6),P('Magenta coverage',0,1,.01,.25),P('Yellow coverage',0,1,.01,.4)],'R=1-C,\u005c;G=1-M,\u005c;B=1-Y','Ideal complementary filters attenuate display channels independently. Real pigments have overlapping absorption spectra.',([c,m,y])=>{const hue=`rgb(${255*(1-c)},${255*(1-m)},${255*(1-y)})`;return {lines:[L(circle(0,0,.62),hue,18)],dots:[D(0,0,38,hue)],metrics:[M('Red transmission',1-c),M('Green transmission',1-m),M('Blue transmission',1-y)]};});
optics['OPT-050']=model([wavelength,P('Scattering angle',0,180,1,90,'°')],'I\u005cpropto(1+\u005ccos^2\u005ctheta)/\u005clambda^4','Ideal Rayleigh angular distribution for unpolarized incident light and particles much smaller than the wavelength.',([nm,a])=>{const at=(x:number)=>(550/nm)**4*(1+Math.cos(x*rad)**2)/2;return graph(S('Relative scattering vs angle (°)',180,at),[a,at(a)],[M('Relative intensity',at(a))]);});
