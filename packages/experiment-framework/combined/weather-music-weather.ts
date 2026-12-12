import {weather} from './water-air';
import {deformationGradient, dropFall, dryAdiabaticRate, reducedGravity, saturatedAscent, saturationPressure, squallLineState} from './weather-music-geometry';
import {arrow, cyan, D, gold, L, lab, M, model, P, pink, rad, S, select, violet, white, type Point} from './tools';

const dim = '#455b7e';
const board = '#27334d';
const frost = '#b7eafe';
const ground = '#769181';
const sample = (count: number, point: (fraction: number) => Point) => Array.from({length: count + 1}, (_, index) => point(index / count));
const indicator = (x: number, y: number, label: string, color = white) => D(x, y, 2.5, color, label);
const ellipse = (x: number, y: number, rx: number, ry: number) =>
  sample(48, u => [x + rx * Math.cos(2 * Math.PI * u), y + ry * Math.sin(2 * Math.PI * u)]);
const area = (points: Point[], fill: string, outline = dim, width = 1) => ({...L([...points, points[0]], outline, width), fill});
const clip = (input: number, low: number, high: number) => Math.max(low, Math.min(high, input));

lab(weather, 'Cold pool gust fronts', model([
  P('Cold-pool virtual temperature deficit', 2, 12, .25, 6, 'K'),
  P('Outflow depth', .2, 1.4, .05, .65, 'km'),
  P('Station distance from storm', 2, 10, .1, 6.6, 'km'),
  P('Minutes since spreading began', 0, 52, .25, 8.75, 'min'),
  P('Station B distance', 2, 10, .1, 8.1, 'km'),
  P('Station C distance', 2, 10, .1, 4.3, 'km')
], 'c=\\sqrt{g\\,h\\,\\Delta\\theta_v/\\theta_{v,0}},\\qquad t_{arrival}=x_s/c',
  'Arrange three surface stations, predict which sees the gust front first, then advance the outflow. Dense rain-cooled air spreads along the ground. Station A’s temperature drops and wind surges as the front passes. The model uses a constant-speed gravity current and schematic station responses.',
  ([deficit, depth, station, minutes, stationB, stationC]) => {
    const speed = Math.sqrt(reducedGravity(deficit) * depth * 1000);
    const arrival = station * 1000 / speed / 60;
    const front = speed * minutes * 60 / 1000;
    const wx = (distance: number) => -.83 + 1.62 * distance / 11;
    const track = (t: number) => -.83 + 1.62 * t / 52;
    const scale = (height: number) => .10 + .23 * height / 1.4;
    const nose = wx(Math.min(11, front));
    const after = (t: number) => 1 / (1 + Math.exp(-(t - arrival) * 3.4));
    const temperature = (t: number) => 24 - deficit * after(t);
    const wind = (t: number) => 2 + (5 + .65 * deficit) * Math.exp(-Math.abs(t - arrival) / 3.2);
    const temperatureTrace = S('Station air temperature (°C) by time (min)', 52, temperature);
    const windTrace = S('Schematic station wind (m/s) by time (min)', 52, wind);
    const currentTime = track(minutes);
    const routeY = -.57;
    const crest = Math.max(-.83, nose - .12);
    const stations = [
      {name:'A', parameter:2, x:station, y:.43, color:white},
      {name:'B', parameter:4, x:stationB, y:.54, color:violet},
      {name:'C', parameter:5, x:stationC, y:.32, color:pink}
    ].map(item=>({...item, arrival:item.x*1000/speed/60}));
    return {
      lines: [
        L([[-.88,.10],[.87,.10]], ground, 2),
        area([[-.83,.10],[nose,.10],[crest,scale(depth)],[-.83,scale(depth)]], '#204e73', cyan, 2),
        ...arrow([-.82,.60],[-.82,scale(depth) + .01], violet),
        ...Array.from({length:9},(_,i)=>L([[-.82+.016*i,.55],[-.83+.016*i,.30+.009*i]],board,1.4)),
        ...stations.map(({x,y,color})=>L([[wx(x),.10],[wx(x),y]],color,1.2)),
        L([[-.86,routeY],[.83,routeY]], dim),
        L(temperatureTrace.points.map(([time, value]) => [track(time), -.25 + .035 * (value - 24)]), cyan, 2.4),
        L(windTrace.points.map(([time, value]) => [track(time), routeY + .20 * (value - 2) / (5 + .65 * deficit)]), gold, 2.4),
        ...stations.filter(item=>item.arrival<=52).map(item=>{
          const x=track(item.arrival);
          return L([[x,-.61],[x,-.19]],item.color,1.4);
        }),
        L([[currentTime,-.72],[currentTime,-.18]], white, 1.3)
      ],
      dots: [
        indicator(-.86,.68,'Rain-cooled downdraft', violet), indicator(.16,.64,'Warm ambient air', gold),
        ...stations.map(({x,y,color,name,arrival:time})=>D(wx(x),y,minutes>=time?7:4,color,'Station '+name)), D(nose,.10,5,cyan),
        indicator(-.82,-.16,'A · air temperature', cyan), indicator(.23,-.16,'A · wind pulse', gold),
        D(currentTime,-.67,5,white), indicator(-.84,-.76,'Station time series →')
      ],
      handles: [
        ...stations.map(({name,parameter,x,y})=>({label:'station '+name,parameter,at:[wx(x),y] as Point,min:[wx(2),y] as Point,max:[wx(10),y] as Point})),
        {label:'the station clock',parameter:3,at:[currentTime,-.67],min:[track(0),-.67],max:[track(52),-.67]}
      ],
      metrics: [
        M('Estimated gust-front speed', speed, 'm/s'), ...stations.map(item=>M('Station '+item.name+' arrival',item.arrival,'min')),
        M('Air temperature at station', temperature(minutes), '°C'), M('Wind at station', wind(minutes), 'm/s')
      ],
      data: [temperatureTrace, windTrace, S('Gust front distance (km) by time (min)',52,t=>speed*t*.06),
        {label:'Station arrivals (distance km, time min)',points:stations.map(({x,arrival})=>[x,arrival])}]
    };
  }));

lab(weather, 'Snow-to-liquid ratio', model([
  P('Water collected', 4, 30, 1, 18, 'mm'),
  P('New snow bulk density', 50, 300, 5, 95, 'kg/m³'),
  P('Reference snow density', 50, 300, 5, 175, 'kg/m³'),
  P('Compress your snow core',0,60,1,0,'% of initial depth')
], 'SLR=\\rho_w/\\rho_s,\\qquad d_{snow}=SLR\\,d_{water}',
  'Fill a precipitation gauge and compare two snow cores made from the same water amount. Push the plunger to reduce the first core’s depth and watch its inferred density rise. The meltwater gauge stays fixed because the model conserves water mass. The drawing exaggerates the liquid gauge.',
  ([water, density, reference, compression]) => {
    const depth = (rho: number) => 100 * water / rho;
    const ly = (mm: number) => -.54 + mm / 30 * .95;
    const sy = (cm: number) => -.54 + cm / 60 * 1.16;
    const initial = depth(density);
    const c1 = initial*(1-compression/100);
    const c2 = depth(reference);
    const core = (x: number, height: number, color: string, fill: string) => {
      const top = sy(height);
      return [
        area([[x-.16,-.54],[x+.16,-.54],[x+.16,top],[x-.16,top]],fill,color,1.4),
        L(ellipse(x,top,.16,.037),color,2),
        L([[x-.16,-.54],[x-.16,.62],[x+.16,.62],[x+.16,-.54]],dim,1.3),
        ...Array.from({length:6},(_,index)=>{const y=sy((index+1)*10);return L([[x+.16,y],[x+.21,y]],dim,1);})
      ];
    };
    const grains = (x: number, height: number, color: string) =>
      Array.from({length:36},(_,i)=>D(x-.132 + (i*23%37)/37*.264,-.54+(sy(height)+.54)*(.08+.85*(i*19%37)/37),1.25,color));
    const fill = ly(water);
    return {
      lines: [
        L([[-.79,.43],[-.79,-.54],[-.54,-.54],[-.54,.43]], dim, 1.7),
        area([[-.785,-.54],[-.545,-.54],[-.545,fill],[-.785,fill]], '#244e72', cyan, 1.8),
        ...[0,10,20,30].map(mm=>L([[-.81,ly(mm)],[-.77,ly(mm)]],frost,1)),
        ...arrow([-.48,.07],[-.30,.07],gold), ...core(-.03,c1,frost,'#293e63'), ...core(.57,c2,violet,'#3b305f'),
        L([[-.87,-.54],[.83,-.54]],ground,1.3), L([[-.19,sy(c1)],[.13,sy(c1)]],gold,5),
        L([[-.03,sy(initial) + .038],[-.03,sy(c1) + .038]],gold,2)
      ],
      dots: [
        ...grains(-.03,c1,frost), ...grains(.57,c2,violet), D(-.665,fill,5,cyan),
        indicator(-.81,.64,'Meltwater gauge',cyan), indicator(-.20,.78,'Your snow core',frost),
        indicator(.38,.78,'Reference snow',violet), indicator(-.80,-.70,'Liquid scale'), indicator(-.13,-.70,'Shared snow scale')
      ],
      handles: [{label:'the meltwater level',parameter:0,at:[-.665,fill],min:[-.665,ly(4)],max:[-.665,ly(30)]},
        {label:'the snow-core plunger',parameter:3,at:[-.03,sy(c1)],min:[-.03,sy(initial)],max:[-.03,sy(initial*.4)]}],
      metrics: [M('Your snow-to-liquid ratio',1000/density*(1-compression/100),'×'),M('Your snow depth',c1,'cm'),
        M('Compressed bulk density',density/(1-compression/100),'kg/m³'),M('Reference depth',c2,'cm'), M('Water from either melted core',water,'mm')],
      data: [S('Snow depth (cm) by bulk density (kg/m³)',300,depth,50),S('Your snow depth (cm) by compression (%)',60,p=>initial*(1-p/100))]
    };
  }));

lab(weather, 'Squall line cold pool', model([
  P('Cold-pool virtual temperature deficit',2,12,.25,6,'K'),
  P('Cold-pool depth',.25,2.5,.05,1.1,'km'),
  P('Opposing low-level shear',4,45,.25,14.5,'m/s')
], 'C=\\sqrt{2g\\,h\\,\\Delta\\theta_v/\\theta_{v,0}},\\qquad \\text{compare }C/\\Delta U\\text{ with }1',
  'Balance a squall line’s cold pool against low-level wind shear. The two opposing circulations influence which way the leading updraft tilts. If they balance, the diagram’s updraft is upright. Rotate the 3D view to inspect the lifting curtain along the storm line. The angle illustrates the imbalance in an ideal cross-section.',
  ([deficit,depth,shear]) => {
    const {speed,ratio,tilt} = squallLineState(deficit,depth,shear);
    const h = -.49 + .25 * depth / 2.5;
    const toe: Point = [.02,-.47];
    const top: Point = [.02 + .72 * Math.sin(tilt),-.47 + .94 * Math.cos(tilt)];
    const plume = (offset: number) => sample(28,u=>[toe[0] + (top[0] - toe[0]) * u * u + offset * (.3 + u * .7),toe[1]+(top[1]-toe[1])*u]);
    const meter = (v: number) => -.76 + .64 * v / 45;
    const currentShear = meter(shear);
    const curl = (x: number, y: number, clockwise: boolean, color: string) => {
      const path = sample(28,u=>{const a = (clockwise ? -1 : 1) * 5.05 * u;return [x+.13*Math.cos(a),y+.075*Math.sin(a)];});
      return [L(path,color,2),...arrow(path[25],path[28],color)];
    };
    return {
      lines: [
        L([[-.88,-.49],[.86,-.49]],ground,2),
        area([[-.85,-.49],toe,[-.11,h],[-.41,h+.025],[-.85,h-.03]],'#1d4a6b',cyan,2),
        area([...plume(-.065),...plume(.065).reverse()],'#66523d',gold,1.6),
        L(plume(0),gold,2.6),...arrow(plume(0)[25],top,gold),
        L([[.02,-.48],[.02,.52]],dim,1),
        ...curl(-.43,-.12,false,cyan),...curl(.43,-.12,true,violet),
        ...arrow([.77,-.37],[.34,-.37],gold),
        L([[-.76,.51],[meter(speed),.51]],cyan,4),
        L([[-.76,.34],[currentShear,.34]],violet,4)
      ],
      dots: [
        D(currentShear,.34,5,violet), indicator(-.79,.61,'Cold-pool circulation',cyan), indicator(-.79,.43,'Line-normal shear',violet),
        indicator(-.70,-.34,'Cold pool',cyan), indicator(.43,-.31,'Inflow',gold), indicator(.45,.56,'Squall updraft',gold),
        D(...top,5,gold)
      ],
      handles:[{label:'the opposing shear',parameter:2,at:[currentShear,.34],min:[meter(4),.34],max:[meter(45),.34]}],
      metrics:[
        M('Cold-pool speed scale',speed,'m/s'),M('Cold pool / low-level shear',ratio),
        ['Updraft in idealized section',Math.abs(tilt)<.04?'Almost upright':tilt<0?'Leans over the cold pool':'Leans toward incoming air']
      ],
      data:[S('Cold pool / shear by opposing shear (m/s)',45,u=>speed/u,4),S('Illustrative tilt (°) by opposing shear (m/s)',45,u=>squallLineState(deficit,depth,u).tilt/rad,4)]
    };
  }));

lab(weather, 'Clausius–Clapeyron curve', model([
  P('Starting air temperature',-20,38,1,18,'°C'),
  P('Warming increment',1,15,1,7,'K'),
  select('Vertical scale',['Linear vapor pressure','Logarithmic vapor pressure']),
  P('Reference starting temperature',-20,38,1,5,'°C')
], '\\ln\\frac{e_s(T)}{e_s(T_0)}=\\frac{L_v}{R_v}\\left(\\frac{1}{T_0}-\\frac{1}{T}\\right)',
  'Move either bracket along the saturation vapor-pressure curve. The two brackets span the same warming, so compare how much more vapor pressure the warmer interval gains. Switch to the logarithmic view to compare fractional changes. The model uses constant latent heat and saturation over liquid water, including supercooled liquid.',
  ([start,increment,log,reference]) => {
    const end = start + increment;
    const first = saturationPressure(start);
    const last = saturationPressure(end);
    const x = (temperature: number) => -.79+1.57*(temperature+23)/78;
    const normalized = (pressure: number) => log ? Math.log(pressure / .8) / Math.log(175 / .8) : pressure / 175;
    const y = (pressure: number) => -.60 + 1.28 * normalized(pressure);
    const segment = sample(24,u=>{const t=start+increment*u;return [x(t),y(saturationPressure(t))];});
    const grids = log ? [1,2,5,10,20,50,100] : [0,25,50,75,100,125,150];
    const cap = (left: number, right: number, level: number,color:string) => [
      L([[left,level],[right,level]],color,2),L([[left,level-.035],[left,level+.035]],color,2),L([[right,level-.035],[right,level+.035]],color,2)
    ];
    const refSegment=sample(24,u=>{const t=reference+increment*u;return [x(t),y(saturationPressure(t))];});
    return {
      lines:[
        ...grids.map(p=>L([[x(-23),y(p)],[x(55),y(p)]],board,1)),
        L([[x(-23),.70],[x(-23),-.60],[x(55),-.60]],dim,1.4),
        L(sample(110,u=>{const t=-23+78*u;return [x(t),y(saturationPressure(t))];}),cyan,3),
        area([[x(start),-.60],...segment,[x(end),-.60]],'#534746',gold,2.3),
        L(refSegment,violet,2.4),...cap(x(start),x(end),-.74,gold),...cap(x(reference),x(reference+increment),-.84,violet)
      ],
      dots:[
        ...grids.map(p=>indicator(-.89,y(p),String(p),frost)),
        ...[-20,0,20,40].map(t=>indicator(x(t),-.66,String(t),frost)),
        D(x(start),y(first),5,frost),D(x(end),y(last),5,gold),D(x(start),-.74,5,gold),
        D(...refSegment[0],4,violet),D(...refSegment[refSegment.length-1],4,violet),D(x(reference),-.84,5,violet),
        indicator(-.78,.78,'Vapor pressure (hPa)'),indicator(.04,-.63,'Temperature (°C) →')
      ],
      handles:[{label:'the warming bracket',parameter:0,at:[x(start),-.74],min:[x(-20),-.74],max:[x(38),-.74]},
        {label:'the reference warming bracket',parameter:3,at:[x(reference),-.84],min:[x(-20),-.84],max:[x(38),-.84]}],
      metrics:[M('Starting saturation vapor pressure',first,'hPa'),M('Increase over bracket',last-first,'hPa'),
        M('Increase over reference bracket',saturationPressure(reference+increment)-saturationPressure(reference),'hPa'),
        M('Relative increase',100*(last/first-1),'%')],
      data:[S('Saturation vapor pressure (hPa) by temperature (°C)',55,saturationPressure,-23)]
    };
  }));

lab(weather, 'Sounding interpolation uncertainty', model([
  P('First additional sample',-.05,2,.05,-.05,'km'),
  P('Second additional sample',-.05,2,.05,-.05,'km'),
  P('Third additional sample',-.05,2,.05,-.05,'km'),
  select('Reference profile',['Hide synthetic reference','Reveal synthetic reference'])
], '\\hat T(z)=T_i+(T_{i+1}-T_i)\\frac{z-z_i}{z_{i+1}-z_i}',
  'Place up to three additional sample markers between the reported levels. Try to find the shallow inversion before revealing the synthetic sounding. Each added observation anchors the piecewise-linear reconstruction. Park a marker below zero to leave that sample unused.',
  ([first,second,third,showReference]) => {
    const reference = (z: number) => 20 - 6*z + 3*Math.max(0,1-Math.abs(z-1)/.2);
    const samples = [first,second,third];
    const levels = [...new Set([0,.5,1.5,2,...samples.filter(z=>z>=0)])].sort((a,b)=>a-b);
    const estimate = (z: number) => {
      const upper = Math.max(1,levels.findIndex(level=>level>=z));
      const lo = levels[upper-1], hi = levels[upper];
      return reference(lo) + (z-lo)/(hi-lo)*(reference(hi)-reference(lo));
    };
    const x = (t: number) => -.23 + .98*(t-7)/14;
    const y = (z: number) => -.60 + 1.22*z/2;
    const at = (z:number,t:number):Point=>[x(t),y(z)];
    const levelsPath = levels.map(z=>at(z,reference(z)));
    const referenceKnots = [0,.8,1,1.2,2];
    const maximumError = Math.max(...[...levels,...referenceKnots].map(z=>Math.abs(reference(z)-estimate(z))));
    const inversion = levels.some((z,i)=>i>0&&reference(z)>reference(levels[i-1]));
    const colors = [cyan,violet,pink];
    const sampleX = [-.88,-.70,-.52];
    const handles = samples.map((z,i)=>({
      label:'additional sample '+(i+1),parameter:i,
      at:[sampleX[i],y(z)] as Point,min:[sampleX[i],y(-.05)] as Point,max:[sampleX[i],y(2)] as Point
    }));
    const referenceTrace = referenceKnots.map(z=>at(z,reference(z)));
    return {
      lines:[
        ...[0,.5,1,1.5,2].map(z=>L([[-.87,y(z)],[.79,y(z)]],board,1)),
        ...handles.map(handle=>L([handle.min,handle.max],dim,1.5)),
        ...(showReference?[area([...levelsPath,...referenceTrace.slice().reverse()],'#544339',gold,1),L(referenceTrace,gold,2.2)]:[]),
        L(levelsPath,cyan,2.4),
        ...samples.flatMap((z,i)=>z<0?[]:[L([[sampleX[i],y(z)],at(z,reference(z))],colors[i],1)])
      ],
      dots:[
        ...levelsPath.map(pos=>D(...pos,4,white)),
        ...samples.map((z,i)=>D(sampleX[i],y(z),5,colors[i])),
        ...[0,.5,1,1.5,2].map(z=>indicator(-.42,y(z),z+' km',white)),
        indicator(-.86,.76,'Extra samples'),indicator(-.22,.76,'Reconstruction',cyan),
        ...(showReference?[indicator(.32,.76,'Reference',gold)]:[]),
        indicator(.11,-.78,'Temperature →')
      ],
      handles, metrics:[
        M('Additional samples used',samples.filter(z=>z>=0).length),
        ['Inversion in reconstruction',inversion?'Detected':'Unresolved'],
        ...(showReference?[M('Maximum absolute error',maximumError,'K')]:[])
      ],
      data:[
        {label:'Reported temperature (°C) by altitude (km)',points:levels.map(z=>[z,reference(z)])},
        S('Linear reconstruction (°C) by altitude (km)',2,estimate),
        ...(showReference?[S('Synthetic reference (°C) by altitude (km)',2,reference)]:[])
      ]
    };
  }));

lab(weather, 'Moist adiabatic ascent', model([
  P('Initial parcel temperature',4,34,.5,24,'°C'),
  P('Height lifted above launch',0,6,.05,2.4,'km'),
  P('Initial pressure',840,1030,5,950,'hPa'),
  P('Initial relative humidity',25,100,1,60,'%')
], '\\Gamma_m=g\\frac{1+L_v r_s/(R_d T)}{c_p+L_v^2\\epsilon r_s/(R_dT^2)}',
  'Lift a parcel from below cloud base and watch its temperature track coincide with the dry reference until saturation. The cloud then forms and condensation slows the cooling. The model uses a reference pressure profile, removes condensed water and treats saturation over liquid even at subfreezing temperatures.',
  ([temperature,height,pressure,humidity]) => {
    const pressureAt = (z:number)=>pressure*Math.exp(-z/8.2);
    const dry = (z:number)=>temperature-dryAdiabaticRate*z;
    const mixingRatio = (vapor:number,total:number)=>.622*vapor/(total-vapor);
    const saturation = (temperature:number,z:number)=>mixingRatio(saturationPressure(temperature),pressureAt(z));
    const initialWater = mixingRatio(saturationPressure(temperature)*humidity/100,pressure);
    let low=0, high=6;
    for(let i=0;i<28;i++){
      const mid=(low+high)/2;
      if(saturation(dry(mid),mid)>initialWater) low=mid;
      else high=mid;
    }
    const cloudBase=humidity===100?0:high;
    const wet=saturatedAscent(dry(cloudBase),pressureAt(cloudBase));
    const state=(z:number)=>{
      const unsaturated = z < cloudBase;
      const lifted=unsaturated?{moist:dry(z),lapse:dryAdiabaticRate}:wet(z-cloudBase);
      const water=unsaturated?initialWater:Math.min(initialWater,saturation(lifted.moist,z));
      return {...lifted,dry:dry(z),water};
    };
    const current = state(height);
    const x = (t: number) => -.28 + 1.03 * (t - temperature + 60) / 60;
    const y = (z: number) => -.62 + 1.22*z/6;
    const dryPath = sample(80,u=>[x(state(u*6).dry),y(u*6)]);
    const moistPath = sample(80,u=>[x(state(u*6).moist),y(u*6)]);
    const level = y(height);
    const pill = -.69;
    const vapor = Array.from({length:height<=cloudBase?0:84},(_,i)=>{
      const f = (i*53%89)/89;
      const z = cloudBase+(height-cloudBase)*f;
      const scatter = (i*13%23)/23 - .5;
      const width = .095 + .081 * z / 6;
      return D(pill+scatter*width*2,y(z),1.5+2*f,f>.68?frost:cyan);
    });
    return {
      lines:[
        ...[0,1,2,3,4,5,6].map(z=>L([[-.86,y(z)],[.83,y(z)]],board,1)),
        L([[pill,y(0)],[pill,y(6)]],dim,1.7),
        area([...dryPath,...moistPath.slice().reverse()],'#254256', dim,1.1),
        L(dryPath,gold,2.4),L(moistPath,cyan,3.3),
        L([[x(current.dry),level],[x(current.moist),level]],frost,3.5),
        L([[pill+.07,level],[x(current.dry),level]],dim,1.1),
        L([[pill-.11,y(cloudBase)],[.82,y(cloudBase)]],violet,1.3)
      ],
      dots:[
        ...vapor,D(pill,level,7,cyan),D(x(current.moist),level,5,cyan),D(x(current.dry),level,5,gold),
        indicator(-.85,.76,'Lift the cloud parcel',frost),indicator(-.23,.75,'Dry parcel',gold),
        indicator(.28,.75,'Selected parcel',cyan),indicator(-.83,y(cloudBase),'Cloud base',violet),
        indicator(-.27,-.74,'Colder'),indicator(.55,-.74,'Warmer')
      ],
      handles:[{label:'the cloud parcel',parameter:1,at:[pill,level],min:[pill,y(0)],max:[pill,y(6)]}],
      metrics:[
        M('Lifting condensation level',cloudBase,'km'),M('Selected parcel cooling rate',current.lapse,'K/km'),
        M('Selected parcel temperature',current.moist,'°C'),M('Selected minus dry parcel',current.moist-current.dry,'K'),
        M('Vapor condensed and removed',1000*(initialWater-current.water),'g/kg dry air')
      ],
      data:[S('Selected parcel temperature (°C) by height (km)',6,z=>state(z).moist),
        S('Dry parcel temperature (°C) by height (km)',6,z=>state(z).dry),
        S('Selected parcel cooling rate (K/km) by height (km)',6,z=>state(z).lapse),
        S('Water vapor (g/kg dry air) by height (km)',6,z=>1000*state(z).water)]
    };
  }));

lab(weather, 'Frontogenesis geometry', model([
  P('Initial temperature-gradient direction',0,90,1,26,'°'),
  P('Deformation rate',0,.22,.005,.12,'10⁻³ s⁻¹'),
  P('Elapsed deformation',0,3,.05,1.9,'h')
], '\\frac{|\\nabla\\theta(t)|}{|\\nabla\\theta(0)|}=\\sqrt{\\cos^2\\beta\\,e^{2st}+\\sin^2\\beta\\,e^{-2st}}',
  'Turn the initial temperature gradient and advance a horizontal deformation flow. Watch the two maps fill with temperature bands. When the gradient points along compression, isotherms pack together and the front strengthens. Stretching along the gradient spreads them out. This linear, nondivergent flow advects a smooth temperature field without heating.',
  ([degrees,rate,elapsed]) => {
    const angle = degrees * rad;
    const current = deformationGradient(rate,elapsed,angle);
    const radius = .38;
    const panel = (x: number, factor: number, bearing: number) => {
      const colors = ['#33497b','#4a6996','#688bb1','#7e9ab5','#a78b91','#bc8276','#bc9b78'];
      const field = (i: number,j: number) => {
        const u = (i-7.5)/8;
        const v = (j-9)/9.5;
        const t = Math.tanh(factor*(u*Math.cos(bearing)+v*Math.sin(bearing))*1.1);
        return colors[clip(Math.round((t+1)*3),0,6)];
      };
      const cells = Array.from({length:16*19},(_,index)=>{
        const i = index % 16;
        const j = Math.floor(index / 16);
        const l = x-radius+2*radius*i/16;
        const r = x-radius+2*radius*(i+1)/16;
        const low = -.47 + 1.04*j/19;
        const high = -.47 + 1.04*(j+1)/19;
        const c = field(i,j);
        return area([[l,low],[r,low],[r,high],[l,high]],c,c,.45);
      });
      const border = L([[x-radius,-.47],[x+radius,-.47],[x+radius,.57],[x-radius,.57],[x-radius,-.47]],dim,1.8);
      const normal: Point = [x+.25*Math.cos(bearing),.05+.34*Math.sin(bearing)];
      return [...cells,border,...arrow([x,.05],normal,white)];
    };
    const cursor = -.73 + 1.48 * elapsed / 3;
    const strain=rate*3.6*elapsed;
    const tracers=Array.from({length:7},(_,i):Point=>[-.18+.06*i,-.054+.018*i]);
    const tracerPosition=([x,y]:Point):Point=>[.44+x*Math.exp(-strain),.05+y*Math.exp(strain)];
    return {
      lines:[
        ...panel(-.44,1,angle),...panel(.44,current.factor,current.angle),
        L([[-.73,-.68],[.75,-.68]],dim,2),
        ...arrow([.09,.65],[.28,.65],pink),...arrow([.78,.65],[.59,.65],pink),
        ...arrow([.86,-.16],[.86,-.39],violet),...arrow([.86,.19],[.86,.42],violet)
      ],
      dots:[
        indicator(-.80,.74,'Initial temperature'),indicator(.09,.77,'Deformed temperature'),
        D(cursor,-.68,5,gold),indicator(-.72,-.81,'Deformation time →',gold),
        ...tracers.map(([x,y])=>D(-.44+x,.05+y,3,gold)), ...tracers.map(p=>D(...tracerPosition(p),3,gold))
      ],
      handles:[{label:'the deformation clock',parameter:2,at:[cursor,-.68],min:[-.73,-.68],max:[.75,-.68]}],
      metrics:[
        M('Initial gradient tendency',4*rate*3.6*Math.cos(2*angle),'K per 100 km per hour'),
        M('Final potential temperature gradient',4*current.factor,'K per 100 km'),
        M('Gradient relative to initial',current.factor,'×'),
        ['Temperature front',Math.abs(current.factor-1)<.005?'Unchanged':current.factor>1?'Strengthened':'Weakened']
      ],
      data:[S('Potential temperature gradient (K per 100 km) by time (h)',3,t=>4*deformationGradient(rate,t,angle).factor)]
    };
  }));

lab(weather, 'Virga evaporation', model([
  P('Reference drop diameter',.35,2,.05,1.45,'mm'),
  P('Subcloud relative humidity',20,100,1,55,'%'),
  P('Cloud-base height',.5,4,.05,1.65,'km'),
  P('Probe descent through dry layer',0,100,1,45,'%')
], 'd^2=d_0^2-K(1-RH)t,\\qquad m/m_0=(d/d_0)^3',
  'Move the probe down rain shafts below the cloud. The smallest streaks often vanish first because their drops evaporate before reaching the surface. Increasing the humidity lengthens the surviving rain shaft. This teaching model uses a simplified diameter-squared evaporation law with fall speed decreasing as drops shrink, uniform subcloud humidity and no mixing.',
  ([diameter,humidity,base,progress],time) => {
    const examples = [diameter*.65,diameter,diameter*1.35];
    const shades = [violet,cyan,frost];
    const y = (fraction: number) => .43-1.04*fraction;
    const meterX = (mass: number) => .19 + .58 * mass;
    const fraction = progress/100;
    const measure = dropFall(diameter,humidity,base*fraction);
    const landed = dropFall(diameter,humidity,base);
    const canopy = sample(80,u=>[-.89+.88*u,.43+.055*Math.sin(7*Math.PI*u)+.12*Math.sin(Math.PI*u)]);
    const plot = examples.map((d,i)=>L(sample(100,u=>[meterX(dropFall(d,humidity,u*base).massFraction),y(u)]),shades[i],i===1?3.0:1.85));
    const shafts = examples.flatMap((d,column)=>{
      const center = -.75 + column*.28;
      const path = dropFall(d,humidity,0).pathLength;
      const pct = path===null ? 1 : Math.min(1,path/base);
      const motion = Math.max(0,time)*.027;
      return Array.from({length:56},(_,i)=>{
        const spread = ((i*13%59)/59-.5)*.21;
        const depth = ((i*31%61)/61 + motion*(d+.35)) % 1 * pct;
        const scale = dropFall(d,humidity,base*depth).diameter/d;
        const w = .4+1.15*scale;
        const tip = Math.min(depth+.044*scale,pct);
        return L([[center+spread,y(depth)],[center+spread,y(tip)]],shades[column],w);
      });
    });
    const scan = y(fraction);
    return {
      lines:[
        area([...canopy,[-.01,.44],[-.89,.44]],'#4b607c',frost,1.7),...shafts,...plot,
        L([[-.91,y(1)],[.84,y(1)]],ground,2),
        L([[.19,y(0)],[.19,y(1)],[.77,y(1)]],dim,1.4),
        L([[-.88,scan],[.81,scan]],dim,1.4)
      ],
      dots:[
        indicator(-.86,.69,'Three drop sizes',frost),indicator(.18,.69,'Water remaining',white),
        D(.06,scan,5,gold),D(meterX(measure.massFraction),scan,5,cyan),
        indicator(-.82,-.72,'Small',violet),indicator(-.54,-.72,'Reference',cyan),indicator(-.25,-.72,'Large',frost),
        indicator(.18,-.72,'0%'),indicator(.66,-.72,'100%')
      ],
      handles:[{label:'the evaporation probe',parameter:3,at:[.06,scan],min:[.06,y(0)],max:[.06,y(1)]}],
      metrics:[
        M('Reference drop diameter at probe',measure.diameter,'mm'),M('Reference water arriving at ground',100*landed.massFraction,'%'),
        ['Evaporation distance',measure.pathLength===null?'No evaporation at saturation':M('',measure.pathLength,'km')[1]]
      ],
      data:examples.map((d,i)=>S(['Small','Reference','Large'][i]+' drop mass remaining (%) by fallen distance (km)',base,z=>100*dropFall(d,humidity,z).massFraction))
    };
  }));
