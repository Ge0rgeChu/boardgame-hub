'use client';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Timer} from 'lucide-react';
import {Switch} from './ui/switch';
import {Progress} from './ui/progress';
import type {Action,GameView} from '@/lib/game';
import {validClockSettings} from '@/lib/clock-settings';

export function ClockFields({turn,step,onTurn,onStep,disabled=false}:{turn:number;step:number;onTurn:(n:number)=>void;onStep:(n:number)=>void;disabled?:boolean}){
 return <div className="isle-clock-settings"><label className="isle-clock-toggle"><span><Timer size={18}/>回合计时</span><Switch aria-label="回合计时" checked={turn!==0} disabled={disabled} onCheckedChange={on=>onTurn(on?120:0)}/></label>{turn!==0?<><div className="isle-time-inputs"><label>每回合<input aria-label="每回合秒数" type="number" min={30} max={900} step={1} value={turn>0?turn:''} disabled={disabled} onChange={e=>onTurn(Number(e.target.value)||-1)}/><span>秒 · 30–900</span></label><label>特殊操作<input aria-label="特殊操作秒数" type="number" min={30} max={180} step={1} value={step||''} disabled={disabled} onChange={e=>onStep(Number(e.target.value))}/><span>秒 · 30–180</span></label></div><p>弃牌、强盗与免费道路单独计时；掷骰动画不占用操作时间。超时自动完成必要操作。开局每组村庄和道路使用一回合时长。</p></>:<p>不限时，由玩家主动结束回合。</p>}</div>;
}
export function LobbyClock({g,send,busy}:{g:GameView;send:(a:Action)=>Promise<boolean>;busy:boolean}){
 const [turn,setTurn]=useState(g.turnSeconds),[step,setStep]=useState(g.stepSeconds);const host=g.players[g.self].id===g.host;
 useEffect(()=>{setTurn(g.turnSeconds);setStep(g.stepSeconds)},[g.turnSeconds,g.stepSeconds]);
 const changed=turn!==g.turnSeconds||step!==g.stepSeconds;
 return <section className="isle-lobby-clock"><ClockFields turn={turn} step={step} onTurn={setTurn} onStep={setStep} disabled={!host||busy}/>{host&&changed&&<><button className="secondary compact" disabled={busy||!validClockSettings(turn,step)} onClick={()=>send({type:'configure-clock',turnSeconds:turn,stepSeconds:step})}>保存计时设置</button><small>保存后朋友需要重新准备。</small></>}{!host&&<small>由房主在开局前设置。</small>}</section>;
}
export function TurnClock({g}:{g:GameView}){
 const [now,setNow]=useState(g.serverNow),base=useRef({server:g.serverNow,local:0});
 useEffect(()=>{base.current={server:g.serverNow,local:performance.now()};const tick=()=>setNow(base.current.server+performance.now()-base.current.local);tick();const id=setInterval(tick,200);return()=>clearInterval(id)},[g.serverNow]);
 if(!g.turnSeconds||!g.clock)return null;
 const c=g.clock,left=Math.max(0,Math.ceil((c.deadline-Math.max(now,c.startedAt))/1000)),waiting=now<c.startedAt,urgent=left<=10&&!waiting;
 const label=c.key==='discard'?'弃牌时间':c.key==='robber'?'移动强盗与偷取':c.key==='free-roads'?'免费修路时间':c.key.startsWith('setup')?'开局落子时间':g.paired?.stage===2?'额外行动剩余':'回合剩余';
 const text=waiting?'正在结算 · 计时暂停':left===0?'时间到 · 正在同步自动操作':c.ending?'本回合已超时，完成必要步骤后结束':c.key==='discard'?'只为仍需弃牌的玩家计时':g.current===g.self?'轮到你行动':`等待 ${g.players[g.current].name}`;
 return <section className={'isle-turn-clock'+(urgent?' urgent':'')} aria-label="回合倒计时"><div><span><Clock3 size={17}/>{label}</span><strong aria-label={`剩余 ${left} 秒`}>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</strong></div><Progress value={waiting?100:Math.min(100,Math.max(0,(c.deadline-now)/Math.max(1,c.durationMs)*100))} aria-label={label}/><p>{text}</p></section>;
}
