import { D, L, M, P, S, arrow, cyan, gold, lab, model, pink, rad, select, violet, white, type Point } from './tools';

import { cosmic } from './space-earth-life';
const tau = 2 * Math.PI;
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const polar = (r: number, angle: number, x = 0, y = 0): Point => [x + r * Math.cos(angle), y + r * Math.sin(angle)];
const ellipse = (x: number, y: number, rx: number, ry: number, angle = 0): Point[] => Array.from({ length: 65 }, (_, i) => {
  const phase = i * tau / 64;
  const u = rx * Math.cos(phase), v = ry * Math.sin(phase);
  return [x + u * Math.cos(angle) - v * Math.sin(angle), y + u * Math.sin(angle) + v * Math.cos(angle)];
});
const fraction = (x: number) => x - Math.floor(x);

add('Orbital element clustering', [select('Synthetic population', ['Uniform perihelia', 'Intrinsic cluster', 'Survey window only'],1), P('Cluster direction', 0, 359, 1, 48, '°'), P('Angular scatter scale', 8, 110, 1, 33, '°'), P('Survey window width', 40, 360, 5, 165, '°')],
  String.raw`\varpi=\Omega+\omega,\quad R=\left|\frac1N\sum_{j=1}^N e^{i\varpi_j}\right|`,
  'Each point marks a simulated orbit using longitude of perihelion as angle and eccentricity as radius. The vector measures angular concentration while treating 359° and 1° as neighbors. Compare an intrinsic cluster against a uniformly distributed population seen through a limited survey window. A concentration in the detected sample can come from either effect.', ([mode,direction,scatter,window])=>{
    const halfWindow=window*rad/2, center=direction*rad;
    const orbits=Array.from({length:112},(_,i)=>{
      const u=fraction((i+.5)*.61803398874989), v=fraction((i+.5)*.414213562373095);
      const gaussian=Math.sqrt(-2*Math.log(Math.max(.0001,u)))*Math.cos(tau*v);
      const angle=mode===1?center+scatter*rad*gaussian:tau*(i+.5)/112;
      const eccentricity=.12+.74*fraction((i+.5)*.75487766624669);
      const offset=Math.atan2(Math.sin(angle-center),Math.cos(angle-center));
      return {angle,eccentricity,detected:mode!==2||Math.abs(offset)<=halfWindow};
    });
    const observed=orbits.filter(o=>o.detected), mean=observed.reduce<Point>(([x,y],o)=>[x+Math.cos(o.angle)/observed.length,y+Math.sin(o.angle)/observed.length],[0,0]);
    const radii=[.2,.4,.6,.8], ring=.68;
    const windowBoundary=Array.from({length:65},(_,i)=>polar(ring,center-halfWindow+2*halfWindow*i/64));
    const windowLines=mode===2?[L([[0,0],windowBoundary[0]],pink,1),L([[0,0],windowBoundary.at(-1)!],pink,1),L(windowBoundary,pink,3)]:[];
    return {lines:[...radii.map(r=>L(ellipse(0,0,r*ring,r*ring),'#48405f',1)),L(ellipse(0,0,ring,ring),violet,1),...windowLines,...arrow([0,0],[mean[0]*ring,mean[1]*ring],gold)],
      dots:[...orbits.map(o=>D(...polar(o.eccentricity*ring,o.angle),o.detected?3.4:2.3,o.detected?cyan:'#635e83')),...[0,90,180,270].map(a=>D(...polar(ring*1.09,a*rad),2,white,`${a}°`))],
      metrics:[M('Detected objects',observed.length),M('Angular concentration',Math.hypot(...mean)),['Mean direction',Math.hypot(...mean)>.001?`${((Math.atan2(mean[1],mean[0])/rad+360)%360).toFixed(1)}°`:'No preferred direction']],
      data:[{label:'Detected eccentricity by perihelion longitude (degrees)',points:observed.map(o=>[((o.angle/rad)%360+360)%360,o.eccentricity])}]};
  });

add('Cosmic void geometry', [P('Equatorial radius', 16, 58, .5, 34, 'Mpc'), P('Depth / radius', .4, 1.65, .025, .725), P('Slice offset', -.95, .95, .025, .475, 'fractional depth'), select('Display', ['Rotatable projection', 'Slice through galaxy sample']), P('Viewing angle', 0, 88, 1, 34, '°')],
  String.raw`\frac{x^2+y^2}{R^2}+\frac{z^2}{C^2}=1,\quad A(z)=\pi R^2(1-z^2/C^2)`,
  'Extract a plane through a three-dimensional underdensity. An off-center slice looks smaller even when the full void is unchanged. Rotate the ellipsoid to see its depth, then switch to the observed slice to compare the sparse interior with galaxies outside the boundary. The void has a prescribed shape and synthetic tracers.', ([radius,depth,section,mode,tilt],time)=>{
    const c=radius*depth,z=section*c,cut=radius*Math.sqrt(1-section**2);
    const angle=Math.min(88,tilt)*rad, azimuth=time*.25+.35;
    const scale=.84/84;
    const project=(x:number,y:number,h:number):Point=>{
      if(mode)return [x*scale,y*scale];
      const across=y*Math.cos(azimuth)+x*Math.sin(azimuth), forward=x*Math.cos(azimuth)-y*Math.sin(azimuth);
      return [across*scale,(h*Math.cos(angle)+forward*Math.sin(angle))*scale];
    };
    const ring=(r:number,h:number)=>Array.from({length:65},(_,i)=>{const [x,y]=polar(r,tau*i/64);return project(x,y,h);});
    const points=Array.from({length:350},(_,i)=>{
      const r=75*Math.sqrt(fraction((i+.5)*.61803398874989)), theta=i*2.39996323;
      const [x,y]=polar(r,theta), h=c*(2*fraction((i+.5)*.414213562373095)-1)*1.35;
      const inside=(x*x+y*y)/radius**2+h*h/c**2<1;
      return {x,y,h,inside,i};
    }).filter(p=>(!p.inside||p.i%9===0)&&(!mode||Math.abs(p.h-z)<.24*c));
    const parallels=mode?[]:[-.8,-.4,0,.4,.8].map(s=>L(ring(radius*Math.sqrt(1-s*s),s*c),'#594591',1));
    const meridians=mode?[]:[0,Math.PI/3,2*Math.PI/3].map(a=>L(Array.from({length:65},(_,i)=>{
      const t=tau*i/64;
      return project(radius*Math.cos(t)*Math.cos(a),radius*Math.cos(t)*Math.sin(a),c*Math.sin(t));
    }),'#594591',1));
    const sliceMarker:Point=[.8*section/.95,-.9];
    return {lines:[...parallels,...meridians,L(ring(cut,z),cyan,3),L([[-.8,-.9],[.8,-.9]],'#594591',1)],dots:[...points.map(p=>D(...project(p.x,p.y,p.h),p.inside?2.5:2.8,p.inside?gold:mode?white:'#7a709b')),D(...project(0,0,z),5,cyan,'Slice center'),D(...sliceMarker,5,gold,'Slice offset')],
      handles:[{label:'the slice offset',parameter:2,at:sliceMarker,min:[-.8,-.9],max:[.8,-.9]}],
      metrics:[M('Slice radius',cut,'Mpc'),M('Slice area',Math.PI*cut**2,'Mpc²'),M('Ellipsoid volume',4*Math.PI*radius**2*c/3,'Mpc³'),M('Tracers shown',points.length)],data:[S('Cross-sectional area (Mpc²) vs slice offset (Mpc)',c,h=>Math.PI*radius**2*(1-h*h/c**2),-c)]};
  });

add('Luminosity function', [P('Faint-end slope α', -1.8, -.5, .05, -1.2), P('Survey magnitude limit', 15, 26, .25, 19), P('Population distance modulus', 33, 42, .25, 37)],
  String.raw`\Phi(M)\propto X^{\alpha+1}e^{-X},\quad X=10^{0.4(M_*-M)},\quad m=M+\mu`,
  'The Schechter luminosity function describes how common galaxies of different luminosities are. Gold bars show the part of this synthetic population a magnitude-limited survey would detect. Make the survey shallower to see how it loses faint galaxies first. The sample spans absolute magnitudes −24 to −13.', ([alpha,limit,modulus])=>{
    const min=-24, max=-13, n=22, cutoff=limit-modulus;
    const phi=(m:number)=>{const x=10**(.4*(-21-m));return x**(alpha+1)*Math.exp(-x);};
    const bins=Array.from({length:n},(_,i)=>{
      const m=min+(i+.5)*(max-min)/n;
      return {m,count:phi(m),visible:Math.max(0,Math.min(1,(cutoff-m+.25)/.5))};
    });
    const peak=Math.max(...bins.map(b=>b.count)), x=(m:number)=>-.82+1.64*(m-min)/(max-min);
    const visible=bins.reduce((sum,b)=>sum+b.count*b.visible,0)/bins.reduce((sum,b)=>sum+b.count,0);
    const boundary=x(Math.max(min,Math.min(max,cutoff)));
    const bar=(m:number, count:number, color:string)=>L([[x(m),-.63],[x(m),-.63+1.27*count/peak]],color,9);
    const limitMarker:Point=[-.82+1.64*(limit-15)/11,-.91];
    return {lines:[L([[-.86,-.64],[.86,-.64]],white,1),...bins.map(b=>bar(b.m,b.count,violet)),...bins.filter(b=>b.visible>0).map(b=>bar(b.m,b.count*b.visible,gold)),L([[boundary,-.65],[boundary,.73]],cyan,1),L([[-.82,-.91],[.82,-.91]],'#594591',1)],
      dots:[D(-.82,-.72,2,white,'−24 bright'),D(.65,-.72,2,white,'−13 faint'),D(boundary,.73,3,cyan,'Survey cutoff'),D(...limitMarker,4,cyan,'Survey limit')],
      handles:[{label:'the survey limit',parameter:1,at:limitMarker,min:[-.82,-.91],max:[.82,-.91]}],
      metrics:[M('Faintest detectable absolute magnitude',cutoff),M('Estimated fraction detected',100*visible,'%')],data:[{label:'Relative count vs absolute magnitude',points:bins.map(b=>[b.m,b.count])},{label:'Relative detected count',points:bins.map(b=>[b.m,b.count*b.visible])}]};
  });

add('Radio interferometer baseline', [P('Antenna separation', 10, 180, 1, 60, 'm'), P('Wavelength', 3, 24, .5, 12, 'cm'), P('Zenith angle', 0, 75, 1, 30, '°')],
  String.raw`B_\perp=B\cos Z,\quad \Delta\theta\simeq\lambda/B_\perp`,
  'A pair of radio antennas measures how the wave phase differs between two sites. The projected baseline perpendicular to the line of sight controls the angular spacing of fringes. Point lower in the sky to shorten the projected baseline in this observing plane. Geometric delay is removed at the center of the fringe panel.', ([baseline, wavelengthCm, zenith])=>{
    const wavelength=wavelengthCm/100, z=zenith*rad, projected=baseline*Math.cos(z), fringe=wavelength/projected;
    const half=.16+.38*baseline/180, left:Point=[-half,.07], right:Point=[half,.07];
    const s:Point=[Math.sin(z),Math.cos(z)], offset:Point=[Math.cos(z)*Math.cos(z)*half*2,-Math.sin(z)*Math.cos(z)*half*2];
    const project:Point=[left[0]+offset[0],left[1]+offset[1]];
    const extent=2400, chartX=(arcsec:number)=>.79*arcsec/extent;
    const fringes={label:'Normalized fringe response vs sky angle (arcsec)',points:Array.from({length:601},(_,i):Point=>{
      const a=extent*(i/300-1);
      return [a,Math.cos(tau*a*rad/3600/fringe)];
    })};
    return {lines:[L([left,right],white,2),L([left,project],cyan,4),L([project,right],violet,1),...arrow(left,[left[0]+s[0]*.47,left[1]+s[1]*.47],pink),...arrow(right,[right[0]+s[0]*.47,right[1]+s[1]*.47],pink),L([[-.79,-.53],[.79,-.53]],white,1),L(fringes.points.map(([a,v])=>[chartX(a),-.53+.18*v]),gold,2)],
      dots:[D(...left,7,cyan,'Antenna A'),D(...right,7,cyan,'Antenna B'),D(0,-.31,3,gold,'Phase center')],metrics:[M('Projected baseline',projected,'m'),M('Fringe spacing',fringe/rad*3600,'arcsec'),M('Geometric delay',baseline*Math.sin(z)/299792458*1e9,'ns')],data:[fringes]};
  });

add('Light pressure on dust', [P('Dust grain radius', .1, 5, .05, .55, 'µm'), P('Grain density', .8, 5, .1, 2.6, 'g/cm³'), P('Radiation pressure efficiency', .2, 1.8, .05, 1)],
  String.raw`\beta=F_{\rm radiation}/F_{\rm gravity}\simeq\frac{0.574 Q_{\rm pr}}{\rho\,s}`, 
  'Starlight pushes a dust grain outward while gravity pulls it inward. Release a grain from a parent object in a circular orbit and watch its new track. For this solar model the orbit opens at β = 0.5 because the grain keeps the parent’s starting velocity. The efficiency is prescribed and drag is omitted.', ([size,density,q], time)=>{
    const beta=.574*q/(density*size), mu=1-beta;
    let x=1,y=0,vx=0,vy=1;
    const points:Point[]=[[x,y]];
    for(let i=0;i<360;i++){
      const factor=-mu/Math.hypot(x,y)**3, dt=.025;
      vx+=factor*x*dt; vy+=factor*y*dt; x+=vx*dt; y+=vy*dt;
      if (Math.hypot(x,y)>4) break;
      points.push([x,y]);
    }
    const project=([u,v]:Point):Point=>[.2*u,.2*v];
    const current=points[Math.floor((time*34)%points.length)];
    const track=beta>=.5?'Escaping from the star':'Bound to the star';
    return {lines:[L(ellipse(0,0,.2,.2),violet,1),L(points.map(project),gold,2.5),...arrow([.2,0],[.2+.1*Math.min(beta,3),0],pink),...arrow([.2,0],[.065,0],cyan)],
      dots:[D(0,0,13,gold,'Star'),D(.2,0,3,white,'Release point'),D(...project(current),6,pink,track)],metrics:[M('Radiation / gravity',beta), M('Orbital specific energy',beta-.5,'v₀²'),['Trajectory',track]],data:[{label:'Grain trajectory (AU)',points}]};
  });

add('Matter–radiation equality', [P('Present matter density Ωm', .1, .6, .01, .31), P('Present radiation density Ωr × 10⁵', 4, 18, .25, 9.25), P('Log₁₀ scale factor', -5, -2, .01, -3.5)],
  String.raw`\rho_m\propto a^{-3},\quad \rho_r\propto a^{-4},\quad a_{\rm eq}=\Omega_r/\Omega_m`,
  'Both components dilute as space expands. Radiation also loses energy as photons redshift, so its density falls faster than matter density. Move the epoch through the crossover. The radiation density includes relativistic species through a single effective parameter.', ([matter,radiationUnits,epoch])=>{
    const radiation=radiationUnits*1e-5, equality=radiation/matter, a=10**epoch;
    const m=(e:number)=>Math.log10(matter)-3*e, r=(e:number)=>Math.log10(radiation)-4*e;
    const project=(e:number,d:number):Point=>[-.79+(e+5)*1.58/3,-.66+(d-3)*1.4/14];
    const eq=project(Math.log10(equality),m(Math.log10(equality))), current=project(epoch,3)[0];
    return {lines:[L([[-.79,-.66],[-.79,.76]],white,1),L([[-.79,-.66],[.79,-.66]],white,1),L([project(-5,m(-5)),project(-2,m(-2))],gold,3),L([project(-5,r(-5)),project(-2,r(-2))],cyan,3),L([[current,-.66],[current,.76]],violet,1)],
      dots:[D(...eq,6,white,'Equality'),D(...project(epoch,m(epoch)),6,gold,'Matter'),D(...project(epoch,r(epoch)),6,cyan,'Radiation')],metrics:[M('Equality redshift',1/equality-1),M('Radiation / matter',equality/a),M('Selected redshift',1/a-1)],data:[S('log density: matter vs log scale factor',-2,m,-5),S('log density: radiation vs log scale factor',-2,r,-5)]};
  });
