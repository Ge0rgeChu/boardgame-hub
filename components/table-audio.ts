'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {GameView} from '@/lib/game';
import {turnCueKey,discardCueKey} from '@/lib/audio-cues';
type Cue='turn'|'own'|'discard'|'action';
export function useTableAudio(g:GameView|null,enabled:boolean){
 const ctx=useRef<AudioContext|null>(null),enabledRef=useRef(enabled),pending=useRef<Cue|null>(null),seen=useRef(new Set<string>());const [ready,setReady]=useState(false);enabledRef.current=enabled;
 const play=useCallback((cue:Cue)=>{
  if(!enabledRef.current)return;const a=ctx.current;if(!a||a.state!=='running'){pending.current=cue;return}
  const notes=cue==='discard'?[660,440,660,440]:cue==='own'?[523,659,784]:cue==='turn'?[440,587]:[520];
  const start=a.currentTime;
  notes.forEach((n,i)=>{const o=a.createOscillator(),v=a.createGain(),t=start+i*.17;o.type='sine';o.frequency.value=n;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(cue==='action'?.035:.11,t+.015);v.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(v);v.connect(a.destination);o.start(t);o.stop(t+.24);o.onended=()=>{o.disconnect();v.disconnect()}});
 },[]);
 const activate=useCallback((force=false)=>{if(force)enabledRef.current=true;if(!enabledRef.current)return;try{if(!ctx.current||ctx.current.state==='closed')ctx.current=new AudioContext();void ctx.current.resume().then(()=>{setReady(ctx.current?.state==='running');if(pending.current){const cue=pending.current;pending.current=null;play(cue)}}).catch(()=>setReady(false))}catch{setReady(false)}},[play]);
 useEffect(()=>{const unlock=()=>activate();document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});return()=>{document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true)}},[activate]);
 const turn=turnCueKey(g),discard=discardCueKey(g),own=g?.self===g?.current;
 useEffect(()=>{
  if(!g){pending.current=null;return}if(!enabled){pending.current=null;return}
  const key=discard||turn;if(!key||seen.current.has(key))return;seen.current.add(key);if(turn)seen.current.add(turn);if(seen.current.size>100)seen.current=new Set([key,turn]);
  // Distinct cue for the person who must discard; polling the same state stays silent.
  play(discard?'discard':own?'own':'turn');
 },[turn,discard,own,enabled,play,!!g]);
 useEffect(()=>()=>{void ctx.current?.close()},[]);
 return {ready,activate,chime:()=>play('action')};
}
