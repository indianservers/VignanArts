import type {XYZ} from './tools';

const rad = Math.PI / 180;
function cross(a: XYZ, b: XYZ): XYZ {
 return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
const unit = ([x,y,z]:XYZ): XYZ => {
 const length=Math.hypot(x,y,z);
 return [x/length,y/length,z/length];
};

/** Equally spaced cleavage planes around the origin in right-handed, z-up coordinates. */
export function cleavageGeometry([mineral,requested,gap]:number[]) {
 const family=mineral===0?2:requested;
 const angle=mineral===2?75:90;
 const c=Math.cos(75*rad),s=Math.sin(75*rad),y=(c-c*c)/s;
 const normals:XYZ[]=mineral===2?[[1,0,0],[c,s,0],[c,y,Math.sqrt(1-c*c-y*y)]]:[[1,0,0],[0,1,0],[0,0,1]];
 const normal=normals[family];
 const basis=normals.map((_,i)=>unit(cross(normals[(i+1)%3],normals[(i+2)%3])));
 const stretch=mineral===0?[.95,.74,.19]:[.72,.72,.72];
 const halves=[-1,1].map(which=>Array.from({length:8},(_,i):XYZ=>{
  const coordinates=stretch.map((extent,axis)=>{
   const bit=(i>>axis)&1;
   return axis===family?extent*(bit+(which-1)/2):extent*(2*bit-1);
  });
  return [0,1,2].map(axis=>basis.reduce((sum,row,j)=>sum+row[axis]*coordinates[j],0)+which*.33*gap/100*normal[axis]) as XYZ;
 }));
 return {halves,normal,angle,family};
}

export const cleavageFaces = [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
