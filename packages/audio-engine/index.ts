import type {AudioPreview} from '../experiment-framework/models';

export async function playPreview({channels,sampleRate}:AudioPreview,onEnded:()=>void) {
  const audio=new AudioContext();
  try {
    await audio.resume();
    const buffer=audio.createBuffer(channels.length,channels[0].length,sampleRate);
    channels.forEach((channel,i)=>buffer.getChannelData(i).set(channel));
    const source=audio.createBufferSource(),volume=audio.createGain();
    source.buffer=buffer;
    volume.gain.value=.17;
    source.connect(volume);
    volume.connect(audio.destination);
    let finished=false;
    const close=()=>{
      if(finished)return;
      finished=true;
      source.onended=null;
      void audio.close();
    };
    source.onended=()=>{close();onEnded();};
    const started=audio.currentTime;
    source.start(started);
    return {stop:close,duration:buffer.duration,elapsed:()=>Math.min(buffer.duration,Math.max(0,audio.currentTime-started))};
  }catch(error){
    void audio.close();
    throw error;
  }
}

export async function listen(rhythm:boolean, first:number, second:number) {
  const audio = new AudioContext();
  try {
    await audio.resume();
    const gain = audio.createGain();
    gain.gain.value = 0.045;
    gain.connect(audio.destination);
    if (!rhythm) {
      const oscillator = audio.createOscillator();
      oscillator.frequency.value = first;
      oscillator.type = (['sine','square','triangle','sawtooth'] as const)[second-1];
      oscillator.connect(gain);
      oscillator.start();
      return () => { void audio.close(); };
    }
    const patterns=[[0,1,1,0,0,1,1,0,2,1,1,0,0,1,1,0],[0,1,2,0,2,1],[0,2,1,2]];
    const pattern=patterns[second-1];
    let n=0;
    const tap=()=>{
      const at=audio.currentTime, tone=audio.createOscillator(), envelope=audio.createGain(), beat=pattern[n++%pattern.length];
      tone.frequency.setValueAtTime([150,258,355][beat],at);
      tone.frequency.exponentialRampToValueAtTime([59,108,180][beat],at+.07);
      envelope.gain.setValueAtTime(.85,at);
      envelope.gain.exponentialRampToValueAtTime(.001,at+.15);
      tone.connect(envelope).connect(gain);
      tone.start(at);tone.stop(at+.16);
    };
    tap();
    const timer=setInterval(tap,60000/first);
    return ()=>{clearInterval(timer);void audio.close();};
  } catch (error) {
    void audio.close();
    throw error;
  }
}
