import type {AudioPreview} from '../models';

/** Render deterministic, short PCM from the same model used by the visual. */
export function renderPreview(
 seconds:number,
 signal:(time:number)=>number|readonly [number,number],
 sampleRate=24000
):AudioPreview {
 const length=Math.max(1,Math.round(Math.min(12,seconds)*sampleRate));
 const first=signal(0),mono=typeof first==='number';
 const channels=Array.from({length:mono?1:2},()=>new Float32Array(length));
 let peak=1;
 const taper=Math.max(1,Math.round(.008*sampleRate));
 for(let i=0;i<length;i++){
  const value=i===0?first:signal(i/sampleRate),fade=Math.min(1,i/taper,(length-i-1)/taper);
  for(let channel=0;channel<channels.length;channel++){
   const sample=(typeof value==='number'?value:value[channel])*fade;
   channels[channel][i]=Number.isFinite(sample)?sample:0;
   peak=Math.max(peak,Math.abs(channels[channel][i]));
  }
 }
 if(peak>1)for(const channel of channels)for(let i=0;i<length;i++)channel[i]/=peak;
 return {sampleRate,channels};
}
