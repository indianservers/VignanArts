const categories=['Planetary and Orbital Geometry','Mathematical Flowers and Curves','Spirographs and Rotational Geometry','Fractals and Infinite Geometry','Fibonacci and Mathematics in Nature','Number Theory and Geometric Art','Waves and Mathematical Harmonics','Symmetry and Tessellation','Chaos Theory','Advanced 3D Geometry'];
export function reconcileMathverse(items,source){
 const library=source.slice(0,80).map((entry,index)=>({...entry,category:categories[Math.floor(index/8)]}));
 if(library.length!==80||items.length!==80)throw Error('Mathematics needs 80 mapped catalogue experiments');
 const aliases={'rose-curves':'13.1','planetary-stitching':'13.2','fourier-series':'13.3',julia:'13.4',voronoi:'13.5','hyperbolic-tiling':'13.8',lissajous:'lissajous-ratios',epicycloid:'epicycloid-rolling-circles','game-of-life':'conway-life-gliders','klein-bottle':'klein-bottle-immersion','mobius-strip':'mobius-strip-cut'};
 const reservations=new Map();
 for(const entry of library){
  const target=items.find(e=>e.id===aliases[entry.slug]||e.slug===aliases[entry.slug]);
  if(target)reservations.set(target.id,entry);
 }
 const mapped=new Set(reservations.values());
 const unassigned=library.filter(entry=>!mapped.has(entry));
 for(const item of items){
  const entry=reservations.get(item.id)??unassigned.shift();
  item.category=entry.category;
  if(item.phase===1)continue;
  Object.assign(item,{name:entry.name,phase:8,status:'Beta',description:entry.description,model:entry.description,formulaMetadata:entry.formula,renderer:'MATHVERSE Canvas / WebGL',engineDependencies:['mathverse'],limitations:'See the equation, assumptions and interpretation in MATHVERSE.',objectives:[entry.description],mathverseRoute:entry.route});
 }
 return items;
}
