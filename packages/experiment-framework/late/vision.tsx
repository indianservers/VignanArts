import {useEffect,useRef,useState} from 'react';
import {downloadCanvas} from '../../export-engine';
import './late.css';

const kernels=[
 [0,0,0,0,1,0,0,0,0],[1,2,1,2,4,2,1,2,1].map(v=>v/16),[-1,0,1,-2,0,2,-1,0,1],[0,-1,0,-1,5,-1,0,-1,0]
];
const modes=['Grayscale','Gaussian blur','Sobel gradient magnitude','Sharpen','Threshold','Red channel','Green channel','Blue channel'];
export function filterImage(input:Uint8ClampedArray,width:number,height:number,mode:number,threshold:number){
 const output=new Uint8ClampedArray(input.length);
 const intensity=(i:number)=>.2126*input[i]+.7152*input[i+1]+.0722*input[i+2];
 const at=(x:number,y:number)=>4*(Math.max(0,Math.min(y,height-1))*width+Math.max(0,Math.min(x,width-1)));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const target=at(x,y);let value=intensity(target);
  if(mode>=1&&mode<=3){
   let horizontal=0,vertical=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const v=intensity(at(x+dx,y+dy));horizontal+=v*kernels[mode][3*(dy+1)+dx+1];vertical+=v*kernels[mode][3*(dx+1)+dy+1];
   }
   value=mode===2?Math.hypot(horizontal,vertical):horizontal;
  }
  if(mode===4)value=value>=threshold?255:0;
  if(mode>=5)value=input[target+mode-5];
  output.set([value,value,value,255],target);
 }
 return output;
}
export default function Vision(){
 const source=useRef<HTMLCanvasElement>(null),result=useRef<HTMLCanvasElement>(null);
 const [image,setImage]=useState<ImageData>(),[mode,setMode]=useState(2),[threshold,setThreshold]=useState(130),[message,setMessage]=useState('');
 const [pixel,setPixel]=useState<{x:number;y:number;before:number[];after:number}|null>(null);
 useEffect(()=>{
  const canvas=document.createElement('canvas');canvas.width=300;canvas.height=220;
  const ctx=canvas.getContext('2d')!;const gradient=ctx.createLinearGradient(0,0,300,220);gradient.addColorStop(0,'#9e39e6');gradient.addColorStop(1,'#284d6d');ctx.fillStyle=gradient;ctx.fillRect(0,0,300,220);
  ctx.fillStyle='#f2c06a';ctx.beginPath();ctx.arc(106,105,63,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#69e7e8';ctx.fillRect(152,76,102,88);
  setImage(ctx.getImageData(0,0,300,220));
 },[]);
 useEffect(()=>{
  if(!image||!source.current||!result.current)return;
  for(const canvas of [source.current,result.current]){canvas.width=image.width;canvas.height=image.height;}
  source.current.getContext('2d')?.putImageData(image,0,0);
  const ctx=result.current.getContext('2d')!,out=ctx.createImageData(image.width,image.height);
  out.data.set(filterImage(image.data,image.width,image.height,mode,threshold));ctx.putImageData(out,0,0);
  setPixel(null);
 },[image,mode,threshold]);
 return <section className="panel late-lab"><h2>Local image processing</h2><div className="action-row"><label>Load an image <input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
  const file=e.currentTarget.files?.[0];if(!file)return;
  try{if(file.size>12e6||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
   const bitmap=await createImageBitmap(file);const size=Math.min(1,420/Math.max(bitmap.width,bitmap.height));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*size));canvas.height=Math.max(1,Math.round(bitmap.height*size));
   const ctx=canvas.getContext('2d')!;ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();setImage(ctx.getImageData(0,0,canvas.width,canvas.height));setMessage('Image loaded locally.');
  }catch{setMessage('Choose a PNG, JPEG or WebP file under 12 MB.');}
 }}/></label><label>Operation <select value={mode} onChange={e=>setMode(Number(e.target.value))}>{modes.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>{mode===4&&<label>Threshold <input type="range" min="0" max="255" value={threshold} onChange={e=>setThreshold(e.target.valueAsNumber)}/></label>}<button onClick={()=>{if(result.current)downloadCanvas('processed-image.png',result.current);}}>Export PNG</button></div>
 <div className="late-visual-grid"><canvas className="late-image" ref={source} aria-label="Original image" role="img"/><canvas className="late-image" ref={result} aria-label="Processed image" role="img" onPointerDown={e=>{
  const canvas=e.currentTarget,box=canvas.getBoundingClientRect(),x=Math.min(canvas.width-1,Math.floor((e.clientX-box.left)*canvas.width/box.width)),y=Math.min(canvas.height-1,Math.floor((e.clientY-box.top)*canvas.height/box.height));
  if(image&&x>=0&&y>=0)setPixel({x,y,before:Array.from(image.data.slice(4*(y*image.width+x),4*(y*image.width+x)+3)),after:canvas.getContext('2d')!.getImageData(x,y,1,1).data[0]});
 }}/></div>
 {mode>=1&&mode<=3&&<p>Kernel rows {kernels[mode].slice(0,3).join(', ')} / {kernels[mode].slice(3,6).join(', ')} / {kernels[mode].slice(6).join(', ')}. Sobel also applies its transpose.</p>}
 <p>Tap an output pixel to inspect its source RGB and processed intensity.</p>{pixel&&<p>Pixel ({pixel.x}, {pixel.y}) · RGB ({pixel.before.join(', ')}) · output {pixel.after}</p>}<p role="status">{message}</p></section>;
}
