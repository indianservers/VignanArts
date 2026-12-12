import { createContext, useContext, useMemo } from 'react';
import { Canvas, orb, stroke } from '../canvas-engine';
import { circle, curve, tau } from '../geometry-engine';
import type { Point } from '../geometry-engine';
import { studios } from '../experiment-registry';

const spectrum = ['#8c6aff','#bf61ff','#fa78ff','#51d6ff','#61ffcd'];
export const Motion = createContext(true);
const stars = Array.from({length:175}, (_, i) => [((i*173.39)%1000)/1000,((i*i*49.23)%1000)/1000,(i%7)/7]);
function drawSubject(c: CanvasRenderingContext2D, id: number, t: number, size: number) {
  const color = studios[id-1]?.color ?? '#ab73ff';
  const line = (p:Point[], hue = color, w = 1.6) => stroke(c,p,hue,w,11);
  const path = (f:(u:number)=>Point,hue=color,w=1.6) => line(curve(110,f),hue,w);
  const node = (x:number,y:number,r:number,hue=color) => orb(c,x,y,r,hue);
  c.save();
  c.scale(size,size);
  if(id===30){
    for(let i=0;i<16;i++){
      const x=-93+i*11.5,y=46+i*.32,h=18+10*Math.sin(i*.37);
      line([[x,y],[x+9,y],[x+9,y+h],[x,y+h],[x,y]],'#f7bde9',1.45);
      if(![2,6].includes(i%7))line([[x+7,y-1],[x+7,y+10]],'#fff0a4',4);
    }
    for(let n=0;n<8;n++)path(u=>[(u-.5)*190,22*Math.sin(u*9+n*.42+t*.45)+n*3-26],n%2?'#ed73ff':'#ffd27a',n===1?2:.8);
  }else if(id===31){
    for(let row=-4;row<=4;row++)for(let column=-6;column<=6;column++){
      const wave=12*Math.sin(row*.7+column*.6+t*.2),x=column*14+wave,y=row*12+4*Math.sin(column*.55);
      const r=5+2*Math.sin(row*.55+column*.7);
      line([[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]],(row+column)%2?'#d7fa73':'#c085ff',1.4);
    }
  }else if(id===32){
    for(let i=0;i<30;i++){
      const a=i*2.3999632297+t*.08,r=11.2*Math.sqrt(i);
      node(Math.cos(a)*r*1.4,Math.sin(a)*r,2.6+i%4*.46,spectrum[i%5]);
    }
    for(let i=0;i<7;i++)path(u=>{
      const a=u*tau+i*.5+t*.15,r=25+7*i;
      return [r*Math.cos(a)*1.37,(r*.45+3*Math.sin(3*a))*Math.sin(a)];
    },spectrum[i%5],.8);
  }else if(id===33){
    const palette=['#c386ff','#53e2ff','#ff77cf'];
    for(let i=0;i<55;i++){
      const k=i%3,a=k*2.09,r=39,angle=i*2.3999632297;
      const x=r*1.52*Math.cos(a)+16*Math.cos(i+t*.17)*Math.cos(angle),y=r*Math.sin(a)+15*Math.sin(i+t*.23)*Math.sin(angle);
      node(x,y,2.3,palette[k]);
    }
  }else if(id===26){
    const helix=(u:number,side:number):Point=>[(u-.5)*180,27*Math.sin(15*u+t+side*Math.PI)];
    for(let i=0;i<=19;i++){const u=i/19;line([helix(u,0),helix(u,1)],i%3===0?'#f1a677':'#6bedba',1.4);}
    for(const side of [0,1])path(u=>helix(u,side),side?'#eb9eff':'#55fbd2',3);
  }else if(id===27){
    for(let j=0;j<4;j++)for(let i=1;i<=9;i++)path(u=>{const a=u*2*Math.PI,r=i*4,xx=r*(.86+Math.cos(a)),yy=r*.42*Math.sin(a),q=j*Math.PI/2+t*.14;return [xx*Math.cos(q)-yy*Math.sin(q),xx*Math.sin(q)+yy*Math.cos(q)];},j%2?'#ef8df9':'#5fe9df',.9);
    node(0,0,6,'#deccff');
  }else if(id===28){
    line(circle(0,0,62),'#69dcff',2);for(let i=-4;i<=4;i++)path(u=>[Math.sqrt(1-(i/5)**2)*62*Math.cos(u*2*Math.PI),i*11+Math.sqrt(1-(i/5)**2)*14*Math.sin(u*2*Math.PI)],i%2?'#c291ff':'#5899e9',.85);
    const x=48*Math.cos(t*.55),y=-32+18*Math.sin(t*.55);line([[0,0],[x,y]],'#e58afa',3);node(x,y,8,'#ec9fff');
  }else if(id===29){
    for(let row=-1;row<=1;row++)line([[-90,row*24],[90,row*24]],'#b8a0ff',1.4);
    for(let i=0;i<7;i++){const x=-73+i*24,y=(i%3-1)*24;line([[x-8,y-8],[x+8,y-8],[x+8,y+8],[x-8,y+8],[x-8,y-8]],i%2?'#99edfc':'#d493ff',1.8);}
    node((t%3)*58-86,24,5,'#65efff');
  }else if(id===21){
    const a=.68*Math.cos(t*1.85),x=69*Math.sin(a),y=69*Math.cos(a)-37;
    line([[-35,-37],[35,-37]],'#aeb7ff',3);line([[0,-37],[x,y]],'#d0cbff',2.5);
    path(u=>{const a=-.68+1.36*u;return [69*Math.sin(a),69*Math.cos(a)-37];},'#b27afa',1.4);
    node(x,y,13,'#f384ff');
  } else if(id===22){
    for(let n=0;n<9;n++)path(u=>{const p=.08+u*(Math.PI-.16),r=(9+5*n)*Math.sin(p)**2;return [r*Math.cos(p),r*Math.sin(p)];},'#68bcff',1);
    for(let n=0;n<9;n++)path(u=>{const p=.08+u*(Math.PI-.16),r=(9+5*n)*Math.sin(p)**2;return [r*Math.cos(p),-r*Math.sin(p)];},'#e27efb',1);
    line([[-21,0],[21,0]],'#dee0ff',6);node(-17,0,8,'#fa73dc');node(17,0,8,'#59ddff');
  } else if(id===23){
    path(u=>[0+12*Math.sin(u*tau),61*Math.cos(u*tau)],'#a5d8ff',3);
    for(let j=-3;j<=3;j++)line([[-83,j*12],[0,j*12],[83,0]],j%2?'#f79bff':'#64e5fb',1.8);
    node(83,0,5+2*Math.sin(t*3),'#ffe7a0');
  } else if(id===24){
    line([[-65,-58],[65,58]],'#bb83ff',1.7);line([[-65,58],[65,-58]],'#66dfff',1.7);
    path(u=>[53*Math.cos(u*tau),-54+11*Math.sin(u*tau)],'#65dfff',2);
    path(u=>[53*Math.cos(u*tau),54+11*Math.sin(u*tau)],'#bf73ff',2);
    node(21*Math.cos(t),-27,5,'#f3bbff');
  } else if(id===25){
    for(let k=0;k<12;k++)path(u=>{const a=u*tau,r=21+k*4;return [r*Math.cos(a),.60*r*Math.sin(a)];},k%2?'#6ca3ff':'#a779ff',.75);
    path(u=>[80*u-40,19*Math.sin(2*t+u*6)-8],'#ffad65',3);node(0,0,16,'#e39169');
  } else if (id === 1 || id === 2 || id === 6 || id === 15) {
    const orbit = (a:number,b:number,rot:number,u:number):Point => {
      const x=a*Math.cos(u),y=b*Math.sin(u);
      return [x*Math.cos(rot)-y*Math.sin(rot),x*Math.sin(rot)+y*Math.cos(rot)];
    };
    if (id === 2) {
      const sites: Point[] = [[-80,24],[-48,-30],[20,-46],[71,-5],[40,54],[-26,63],[12,20]];
      sites.forEach(([x,y],i) => {if(i) line([sites[i-1],[x,y]],'#aebaff',4);});
      line([sites[0],sites[5],sites[6],sites[3]],'#aebaff',3);
      sites.forEach(([x,y],i) => node(x,y,9+i%3*3,i%2?'#a982ff':'#42ffda'));
    } else {
      for(let i=0;i<(id===6?8:6);i++) {
        const a=id===6?34+i*9:83, b=id===6?(10+i*5):24, rot=id===6?-.24:i*Math.PI/6+t*.09;
        path(u=>orbit(a,b,rot,u*tau),spectrum[i%5]);
        const [x,y]=orbit(a,b,rot,t*(.5+i*.12)+i*1.12);
        node(x,y,4+i%3,spectrum[(i+2)%5]);
      }
      node(0,0,id===6?21:13,id===6?'#ffa853':'#d48aff');
    }
  } else if (id === 3) {
    [[-31,4,49],[48,-9,31],[29,52,22]].forEach(([x,y,r],i)=>{
      path(u=>{const angle=u*tau+t*(i%2?-1:1)*.35;const radius=r*(Math.floor(u*(i===0?80:48))%4<2?1:.87);return [x+radius*Math.cos(angle),y+radius*Math.sin(angle)]},i===0?'#ad82ff':'#ffd098',2.5);
      line(circle(x,y,r*.65),'#8ba8ff'); line(circle(x,y,r*.22)); node(x,y,5);
      for(let j=0;j<6;j++){const a=j*tau/6+t*.35;line([[x+Math.cos(a)*r*.24,y+Math.sin(a)*r*.24],[x+Math.cos(a)*r*.64,y+Math.sin(a)*r*.64]],'#91a8ed');}
    });
  } else if (id === 5) {
    line([[-47,48],[0,-68],[56,48],[-47,48]],'#c0a0ff',2.5);
    line([[-107,15],[-27,-5],[24,-12]],'#eae7ff',3);
    ['#ff5b85','#ffab4c','#eaff6b','#54ffbd','#5bcfff','#ae81ff'].forEach((h,i)=>line([[24,-12],[105,-57+i*12]],h,3));
  } else if (id === 7) {
    const hues=['#64e7b4','#e19d65','#ff8252','#ff9a52','#ffcb57','#fff99f'];
    for(let i=0;i<6;i++){
      const r=77-i*12;
      path(u=>{const a=u*5.5+.45;return [r*Math.cos(a),r*.86*Math.sin(a)];},hues[i],i%2?2:4);
      line([[0,0],[r*.9,r*.38]],hues[i]);
    }
    for(let i=0;i<6;i++)path(u=>{const x=-96+u*128;return [x,57+i*4+14*Math.sin(x*.048+i*.64+t*.25)];},hues[i]+'65',.7);
  } else if(id===14) {
    for(let i=0;i<5;i++)path(u=>{const a=u*tau,r=74-i*3+(3+Math.sin(t*.7))*Math.cos(a*5+t*.35);return [r*Math.cos(a),r*.81*Math.sin(a)];},i%2?'#84ddb0':'#ca8dff',1.3);
    node(-7,2,24,'#e17afa');node(-10,-2,7,'#bb80ff');
    for(let j=0;j<7;j++){
      const a=j*tau/7+t*.075,x=49*Math.cos(a),y=41*Math.sin(a);
      node(x,y,6+j%3,j%2?'#6dffbe':'#ff88c9');
      path(u=>[x+(7+u*3)*Math.cos(u*tau),y+(4+u*2)*Math.sin(u*tau)],'#f3aafa',.7);
    }
  } else if(id === 11) {
    for(let i=0;i<14;i++) {
      const r=13+i*4;
      path(u=>{const a=u*tau+t*.09;return [r*Math.cos(a)*(1+.2*Math.cos(3*a)),r*Math.sin(a)*(1+.2*Math.cos(3*a))]}, i%2?'#dfff62':'#b75cff',2);
    }
    line([[-74,64],[0,-76],[77,64],[-74,64]],'#dccaee',3);
  } else if(id === 16) {
    const pts:Point[] = [[-64,61],[-64,36],[-42,-35],[16,-66],[56,-28],[77,3+13*Math.sin(t)]];
    line([[-83,63],[-10,63]],'#75aaff',5);
    line(pts,'#b58dff',14); line(pts,'#ffd393',4);
    pts.forEach(([x,y],i)=>node(x,y,i===0?10:6));
    line([[70,3+13*Math.sin(t)],[70,26+13*Math.sin(t)],[85,26+13*Math.sin(t)],[85,3+13*Math.sin(t)]],'#45e9ff');
  } else if(id === 17 || id === 8) {
    const layers = [3,5,5,3];
    const points = layers.map((n,i)=>Array.from({length:n},(_,j):Point=>[(i-1.5)*54,(j-(n-1)/2)*26+5*Math.sin(t+j+i)]));
    points.slice(1).forEach((group,i)=>group.forEach(([x,y],j)=>points[i].filter((_,k)=>id===17||Math.abs(j-k)<2).forEach(p=>line([p,[x,y]],spectrum[(j+i)%5]+'70',.65))));
    points.forEach((group,i)=>group.forEach(([x,y],j)=>node(x,y,3+Math.sin(t*2+j)*1.4,id===8?'#70ffac':spectrum[i])));
  } else if(id === 19 || id === 12) {
    const map = (u:number,v:number):Point=>{
      const x=(u-.5)*177 + (v-.5)*42,y=(v-.5)*88;
      const z=id===19?48*Math.sin(u*Math.PI)*Math.cos(v*tau): -45*Math.exp(-8*((u-.55)**2+(v-.5)**2));
      return [x,y-z+10];
    };
    for(let i=0;i<=16;i++){
      path(u=>map(u,i/16),i%4===0?'#ffd98f':'#ad79ff',i%4===0?1.7:.7);
      path(v=>map(i/16,v),'#63a9f8',.7);
    }
  } else if(id===4) {
    for(let i=-10;i<=10;i++)path(u=>{const x=211*u-105;const y=i*5+Math.sign(i||1)*23*Math.exp(-x*x/1100)*(1-Math.abs(i)/13)+Math.sin(u*18+t)*2;return [x,y];},spectrum[(i+10)%5],1.1);
    line(circle(0,0,19),'#bbd6ff',2);
  } else if(id===18){
    for(let i=0;i<15;i++)path(u=>{const x=u*220-110;return [x,(i-7)*6+12*Math.cos(u*13+i*.22+t*.26)+9*Math.sin(u*22-i*.28-t*.32)];},i%5===0?'#ffc089':i%2?'#6cf4e6':'#5e88ff',1);
    for(let i=0;i<32;i++){const u=(i*.231+t*.07)%1;node(u*216-108,((i*19)%115)-58,1.6,'#92e8ff');}
  } else if(id===9) {
    for(let i=0;i<12;i++)path(u=>{
      const a=u*tau*1.26+i*tau/12+t*.18, r=3+u*77;
      return [r*Math.cos(a)*1.22,r*Math.sin(a)*.74 + i*.8];
    },spectrum[i%5],1.3);
  } else {
    for(let i=0;i<13;i++) path(u=>{
      const a=u*tau;
      if(id===13){const r=68*Math.cos(3*a+i*.045+t*.12);return [r*Math.cos(a),r*Math.sin(a)];}
      const x=(u-.5)*201;
      return [x, (9+i*2.1)*Math.sin(u*22+t+i*.25)*Math.sin(a*.5)+i*2-12];
    },spectrum[i%5],i%3===0?2:.68);
  }
  c.restore();
}
export function Scene({id, preview=false,variant=0}: {id:number;preview?:boolean;variant?:number}) {
  const motion=useContext(Motion);
  const paint = useMemo(()=>(c:CanvasRenderingContext2D,w:number,h:number,t:number)=>{
    const base=c.createLinearGradient(0,0,w,h);
    base.addColorStop(0,'#171039'); base.addColorStop(.52,'#120c32');base.addColorStop(1,'#080d28');
    c.fillStyle=base;c.fillRect(0,0,w,h);
    const cloud=c.createRadialGradient(w*.75,h*.52,0,w*.75,h*.52,w*.64);
    cloud.addColorStop(0,'#8b42ef52'); cloud.addColorStop(.48,'#4b2d9c28'); cloud.addColorStop(1,'#10092b00');
    c.fillStyle=cloud;c.fillRect(0,0,w,h);
    stars.forEach(([x,y,b],i)=>{
      if(preview&&i%2)return;
      c.fillStyle=i%4===0?'#bc88ff':'#e3deff';
      c.globalAlpha=.2+b*.46+.12*Math.sin(t+i);
      c.fillRect(x*w,y*h,i%13===0?2:1,i%13===0?2:1);
    }); c.globalAlpha=1;
    if(!preview) for(let j=0;j<16;j++){
      stroke(c,curve(86,u=>[w*u,h*(.93-j*.012)+h*.105*Math.sin(u*13+t*.42+j*.105)*(.2+u)]),j%3===0?'#3ed9fa57':'#a15aff5c',.65,3);
    }
    const subjects:Record<number,number[]>={1:[21,3,1,4,6,22,22,17,7,15],2:[1,2,2,27,29,4,5,17],5:[23,5,23,4,22,23],12:[24,24,1,25,12],14:[14,14,26,26,8,10,14,8],15:[28,29,1,4,17]};
    const feature:Record<number,number[][]>={1:[[22,.53,.46,h/174],[21,.70,.57,h/138],[6,.88,.32,h/162],[4,.90,.80,h/255]],2:[[27,.54,.52,h/156],[2,.73,.51,h/140],[17,.94,.52,h/200]],5:[[5,.61,.43,h/152],[23,.83,.43,h/170],[4,.95,.72,h/250]],12:[[25,.52,.57,h/156],[24,.71,.44,h/145],[12,.91,.55,h/170]],14:[[14,.58,.49,h/146],[26,.79,.45,h/170],[8,.97,.64,h/240]],15:[[28,.55,.48,h/155],[29,.76,.53,h/177],[4,.97,.68,h/235]]};
    subjects[10]=[30,21,4,10,32,27,29];subjects[11]=[11,19,31,5,23,30,28,24,4,32,27];
    subjects[13]=[13,6,10,32,31,27,26,29,24,19];subjects[17]=[17,33,29,21,24,32,27,23,16];
    feature[10]=[[30,.63,.54,h/164],[10,.89,.54,h/166],[27,.94,.34,h/285]];
    feature[11]=[[11,.60,.52,h/164],[31,.83,.53,h/148],[24,.97,.38,h/277]];
    feature[13]=[[13,.58,.56,h/145],[32,.77,.48,h/145],[19,.94,.53,h/232]];
    feature[17]=[[17,.61,.53,h/164],[33,.81,.49,h/178],[29,.95,.64,h/242]];
    const placements = preview?[[subjects[id]?.[variant]??id,.5,.52,Math.min(w/185,h/122)*.95]]:id===0?[[6,.49,.25,h/330],[1,.61,.48,h/200],[17,.79,.24,h/300],[5,.88,.54,h/280],[4,.78,.8,h/300],[3,.96,.25,h/355],[13,.98,.82,h/360]]:feature[id]??[[id,.74,.46,Math.min(w/430,h/174)],[id,.94,.27,h/400]];
    for(const [subject,x,y,scale] of placements){
      c.save();c.translate(x*w,y*h);drawSubject(c,subject,t,scale);c.restore();
    }
  },[id,preview,variant]);
  return <Canvas paint={paint} label="Procedural scientific artwork" className="scene" running={motion}/>;
}
