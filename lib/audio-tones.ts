import type {TableCue} from './audio-cues';

// Original synthesized cues: no network fetch or decoded audio is needed.
export const CUE_NOTES:Record<TableCue,{at:number;hz:number;length:number;gain:number}[]>={
 turn:[{at:0,hz:392,length:.18,gain:.065},{at:.13,hz:294,length:.24,gain:.045}],
 own:[{at:0,hz:659.25,length:.32,gain:.18},{at:.18,hz:830.61,length:.32,gain:.18},{at:.36,hz:987.77,length:.56,gain:.2},{at:.74,hz:1318.51,length:.62,gain:.14}],
 attention:[{at:0,hz:880,length:.2,gain:.2},{at:.22,hz:1174.66,length:.32,gain:.2},{at:.67,hz:880,length:.2,gain:.2},{at:.89,hz:1174.66,length:.5,gain:.2}],
 action:[{at:0,hz:523.25,length:.12,gain:.035}],
};

export function playTableCue(context:BaseAudioContext,cue:TableCue){
 const start=context.currentTime+.012,voices:OscillatorNode[]=[],gains:GainNode[]=[];
 const bright=cue==='own'||cue==='attention';
 for(const note of CUE_NOTES[cue]){
  // A quiet second partial gives the alerts presence on small speakers.
  for(const partial of bright?[1,2]:[1]){
   const oscillator=context.createOscillator(),gain=context.createGain(),at=start+note.at;
   oscillator.type='sine';oscillator.frequency.value=note.hz*partial;
   gain.gain.setValueAtTime(0,at);
   gain.gain.linearRampToValueAtTime(note.gain*(partial===1?1:.22),at+.009);
   gain.gain.exponentialRampToValueAtTime(.0001,at+note.length);
   oscillator.connect(gain);gain.connect(context.destination);
   oscillator.start(at);oscillator.stop(at+note.length+.02);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};
   voices.push(oscillator);gains.push(gain);
  }
 }
 return ()=>{
  for(const gain of gains){gain.gain.cancelScheduledValues(context.currentTime);gain.gain.setValueAtTime(0,context.currentTime)}
  for(const voice of voices)try{voice.stop()}catch{/* Already stopped. */}
 };
}
