import {D,L,M,P,lab,model,rad,response,select,surface,cyan,gold,type Bank,type Point,type XYZ} from './tools';

export function pavilion([radius,height,twist,mode]:number[]){
 return surface(36,14,(u,v)=>{
  const angle=2*Math.PI*u+twist*rad*v;
  const r=radius*(mode===1?Math.cos(v*Math.PI*.49):1-.35*v);
  return [r*Math.cos(angle),height*v,r*Math.sin(angle)];
 });
}

export const architectureBuilder=model([P('Base radius',2,20,.1,8,'m'),P('Height',2,24,.1,12,'m'),P('Twist',-180,180,1,50,'°'),select('Surface',['Tapered shell','Dome']),P('Camera azimuth',0,360,1,35,'°')],String.raw`r(v)=r_0(1-0.35v),\quad\theta(u,v)=2\pi u+\phi v`,'Rotate the projected geometry and compare taper and twist. The ideal surfaces describe geometry without predicting structural resistance.',(values)=>{
 const mesh=pavilion(values), scale=Math.max(values[0],values[1])*.74;
 const a=values[4]*rad;
 const screen=([x,y,z]:XYZ):Point=>[(x*Math.cos(a)+z*Math.sin(a))/scale*.55,((y-values[1]/2)*.9+(z*Math.cos(a)-x*Math.sin(a))*.34)/scale*.8];
 const lines=[];
 for(let j=0;j<=14;j++)lines.push(L(mesh.vertices.slice(j*37,(j+1)*37).map(screen),cyan,1));
 for(let i=0;i<36;i+=3)lines.push(L(Array.from({length:15},(_,j)=>screen(mesh.vertices[j*37+i])),gold,1.2));
 const perimeter=mesh.vertices.slice(0,37).map(([x,,z]):Point=>[x,z]);
 return {lines,dots:[D(0,0,3)],metrics:[M('Base diameter',2*values[0],'m'),M('Triangular faces',mesh.faces.length)],data:[{label:'Base profile (m)',points:perimeter}]};
});
export const architecture:Bank={};
lab(architecture,'Geometry Studio',architectureBuilder);
lab(architecture,'Funicular Arch',response([P('Distance',0,20,.1,10,'m'),P('Rise',1,12,.1,5,'m')],String.raw`y=4h(x/L)(1-x/L)`,'A parabola represents a funicular arch under uniform load per horizontal distance. Span is fixed at 20 m.','m','Arch elevation','m',([,h],x)=>4*h*x/20*(1-x/20)));
lab(architecture,'Column Euler buckling',response([P('Column length',.5,10,.1,3,'m'),P('Flexural rigidity',10,500,5,100,'kN m²'),P('Effective length factor',.5,2,.05,1)],String.raw`P_{cr}=\pi^2EI/(KL)^2`,'Compare elastic buckling loads for ideal slender columns. Material failure and imperfections are outside the model.','m','Critical load','kN',([,ei,k],x)=>Math.PI**2*ei/(k*x)**2));
lab(architecture,'Wall layer thermal resistance',response([P('Layer thickness',1,30,.1,10,'cm'),P('Conductivity',.02,2,.01,.04,'W/(m K)')],String.raw`R=d/k`,'Steady one-dimensional conduction through one homogeneous layer.','cm','Thermal resistance','m² K/W',([,k],x)=>x/(100*k)));
lab(architecture,'Glazing heat gain',response([P('Glazed area',0,40,.5,12,'m²'),P('Incident radiation',0,1000,10,600,'W/m²'),P('Solar heat gain coefficient',0,1,.01,.45)],String.raw`Q=A I\,SHGC`,'An instantaneous estimate using a constant solar heat gain coefficient.','m²','Heat gain','W',([,i,s],x)=>x*i*s));
lab(architecture,'Accessible ramp slope and landing',response([P('Ramp run',.5,20,.1,12,'m'),P('Elevation change',.1,2,.05,1,'m')],String.raw`S=100\,h/L`,'Compare geometric ramp grades. Landings are treated as level and excluded from the run.','m','Grade','%',([,h],x)=>100*h/x));
