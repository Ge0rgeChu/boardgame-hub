'use client';
import {useState,useEffect,useRef,type CSSProperties} from 'react';
import {ArrowRight,ArrowLeft,BookOpen,Check,Compass,Dices,Flag,ArrowRightLeft,Play,RotateCcw,Shield,Star,Route,LockKeyhole} from 'lucide-react';
import {Progress} from './ui/progress';
import {RESOURCES,LABEL,COLOR,PLAYERS,blankHand} from '@/lib/board';
import {handCount,projectGame} from '@/lib/game';
import {buildTutorialGuide,guideMove,type GuideMove} from '@/lib/tutorial-guide';
import Board,{ResourceIcon} from './board';
import {Counter,ResourceGrid,ResourceChips} from './game-panels';
import {Cost} from './cost-display';
import DevelopmentCard from './development-card';
import {DicePair,ResourceFlights,useTableMotion} from './table-motion';

const SAVE_KEY='isle-guided-voyage-v3';
export default function Tutorial({onExit}:{onExit:()=>void}){
  const [scenes]=useState(buildTutorialGuide),[index,setIndex]=useState(0);
  const [game,setGame]=useState(()=>structuredClone(scenes[0].game));
  const [done,setDone]=useState(false),[busy,setBusy]=useState(false),[actionIndex,setActionIndex]=useState(0);
  const [counter,setCounter]=useState(2),[discard,setDiscard]=useState(blankHand),[error,setError]=useState(''),[activity,setActivity]=useState('');
  const [resume,setResume]=useState<number|null>(null);
  const root=useRef<HTMLElement>(null),liveGame=useRef(game),epoch=useRef(0),delay=useRef<ReturnType<typeof setTimeout>|null>(null),stepTitle=useRef<HTMLHeadingElement>(null);
  const scene=scenes[index],g={...projectGame(game,game.players[0].id),code:`GUIDE-${index}`},me=g.players[0];
  const motion=useTableMotion(g),rolling=motion.stage==='rolling',blocked=busy||rolling;
  const chapters=[...new Set(scenes.map(s=>s.chapter))];
  const expected=!done&&!blocked?scene.moves[actionIndex]?.action:undefined;
  const harvest=motion.stage==='harvest'?motion.roll?.harvest??[]:[];
  const gain=(player:number)=>harvest.filter(h=>h.player===player).reduce((n,h)=>n+h.amount,0);
  const buildKind=['road','settlement','city'].includes(scene.mode)?scene.mode as 'road'|'settlement'|'city':null;
  useEffect(()=>{root.current?.scrollIntoView({block:'start'});try{const saved=Number(localStorage.getItem(SAVE_KEY));if(saved>0&&saved<scenes.length-1)setResume(saved)}catch{}return()=>{epoch.current++;if(delay.current)clearTimeout(delay.current)}},[scenes.length]);
  function save(i:number){try{localStorage.setItem(SAVE_KEY,String(i))}catch{}}
  function enter(i:number,continueGame=false){
    epoch.current++;if(delay.current)clearTimeout(delay.current);
    const next=continueGame&&!scenes[i].preparation?liveGame.current:structuredClone(scenes[i].game);
    liveGame.current=next;setGame(next);setIndex(i);setDone(false);setBusy(false);setActionIndex(0);setCounter(2);setDiscard(blankHand());setError('');setActivity('');setResume(null);save(i);
    requestAnimationFrame(()=>{stepTitle.current?.focus({preventScroll:true});if(innerWidth<760)root.current?.scrollIntoView({behavior:'instant',block:'start'})});
  }
  function apply(move:GuideMove){const next=guideMove(liveGame.current,move);liveGame.current=next;setGame(next);setActivity(`${next.players[move.actor].name} · ${next.log.at(-1)?.text||'已完成操作'}`)}
  function run(moves:GuideMove[]){
    if(blocked||done)return;const id=++epoch.current;setBusy(true);setError('');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(at:number){
      if(epoch.current!==id)return;
      try{apply(moves[at]);setActionIndex(at+1)}catch(e){setError(e instanceof Error?e.message:'这一步暂时无法执行，请重新练习本节。');setBusy(false);return}
      const pause=moves[at].action.type==='roll'?(reduced?600:3000):reduced?250:650;
      delay.current=setTimeout(()=>{if(epoch.current!==id)return;if(at+1<moves.length)tick(at+1);else{setBusy(false);setDone(true)}},pause);
    }
    tick(0);
  }
  function choose(type:string,at:number){
    if(!expected||expected.type!==type||expected.at!==at)return;
    try{apply(scene.moves[actionIndex]);const next=actionIndex+1;setActionIndex(next);if(next===scene.moves.length)setDone(true)}catch(e){setError(e instanceof Error?e.message:'请点击高亮的位置。')}
  }
  const newCard=done&&scene.mode==='buy'?me.dev?.at(-1):null;
  const task=scene.mode==='robber'&&actionIndex===1?'现在，从海风手中随机拿 1 张资源。':scene.task;
  const boardAction=!done&&['settlement','road','city','robber'].includes(scene.mode);
  const dice=motion.roll?.dice??(g.dice.length===2?g.dice:[1,1]);
  return <section className="voyage-shell" ref={root} aria-label="与两位朋友一起完成的引导教学">
    <header className="voyage-header"><div><div className="eyebrow"><Compass size={17}/> YOUR FIRST VOYAGE</div><h1>一起，学会这张棋桌</h1><p>{scenes.length} 个互动步骤 · 两位模拟朋友 · 可随时暂停与复习</p></div><button className="text-button" onClick={onExit}>保存进度并退出 <ArrowRight size={15}/></button></header>
    <nav className="voyage-chapters" aria-label="教学章节">{chapters.map((chapter,i)=><button key={chapter} aria-current={scene.chapter===chapter?'step':undefined} onClick={()=>enter(scenes.findIndex(s=>s.chapter===chapter))}><span>{String(i+1).padStart(2,'0')}</span>{chapter.slice(3)}</button>)}</nav>
    <aside className="voyage-lesson">
      <div className="split-row"><span className="voyage-section-label">{scene.chapter.slice(3)}</span><span className="gold">{index+1} / {scenes.length}</span></div>
      <Progress value={(index+(done||scene.mode==='finish'?1:0))/scenes.length*100} className="tutorial-progress"/>
      <h2 ref={stepTitle} tabIndex={-1}>{scene.title}</h2><p className="voyage-copy">{scene.body}</p>
      {resume!==null&&index===0&&<button className="secondary voyage-resume" onClick={()=>enter(resume)}>继续上次 · 第 {resume+1} 步<ArrowRight size={16}/></button>}
      {scene.preparation&&<div className="voyage-preparation"><Compass size={15}/><p>{scene.preparation}</p></div>}
      {!done&&<div className="voyage-task"><span>这一小步</span><p>{task}</p></div>}
      {buildKind&&!done&&g.phase==='main'&&<div className="voyage-cost"><span>本次费用</span><Cost kind={buildKind} hand={me.hand!}/></div>}
      {!done&&scene.mode==='welcome'&&<button className="primary" onClick={()=>enter(index+1,true)}>开始第一步<ArrowRight size={18}/></button>}
      {!done&&scene.mode==='roll'&&<button className="primary" disabled={blocked} onClick={()=>run(scene.moves)}>{blocked?'骰子正在落定…':'掷出本节骰点'}<Dices size={20}/></button>}
      {!done&&scene.mode==='npc'&&<button className="primary" disabled={blocked} onClick={()=>run(scene.moves)}>{busy?'朋友们正在行动…':'观看朋友行动'}<Play size={18}/></button>}
      {!done&&scene.mode==='accept'&&<div className="voyage-trade"><span>海风的报价</span><div><ResourceChips hand={{wool:1}}/><ArrowRightLeft size={18}/><ResourceChips hand={{grain:1}}/></div><small>他给你羊毛，你给他麦子</small><button className="primary" disabled={blocked} onClick={()=>run(scene.moves)}>接受报价<Check size={18}/></button></div>}
      {!done&&scene.mode==='counter'&&<div className="voyage-trade"><span>你的反报价</span><div><span>付出木材</span><Counter label="还价木材" value={counter} max={2} onChange={setCounter}/></div><small>希望得到：1 砖块 · 对方：海风</small><button className="primary" disabled={blocked||counter!==1} onClick={()=>run(scene.moves)}>发送还价<ArrowRightLeft size={18}/></button></div>}
      {!done&&scene.mode==='bank'&&<div className="voyage-trade"><span>木材港口 · 2:1</span><div><ResourceChips hand={{wood:2}}/><ArrowRight size={18}/><ResourceChips hand={{ore:1}}/></div><button className="primary" disabled={blocked} onClick={()=>run(scene.moves)}>确认港口兑换<ArrowRightLeft size={18}/></button></div>}
      {!done&&scene.mode==='buy'&&<><div className="voyage-cost"><span>发展卡费用</span><Cost kind="development" hand={me.hand!}/></div><button className="primary" disabled={blocked} onClick={()=>run(scene.moves)}>购买发展卡<Star size={18}/></button></>}
      {!done&&scene.mode==='knight'&&<div className="voyage-card"><DevelopmentCard kind="knight" status="之前回合购买 · 当前可以使用"><button className="card-action" disabled={blocked} onClick={()=>run(scene.moves)}>使用骑士</button></DevelopmentCard></div>}
      {boardAction&&expected?.type!=='steal'&&<div className="board-instruction"><span className="breathing-dot"/>点击棋盘上唯一的高亮位置<button className="voyage-go-board" onClick={()=>root.current?.querySelector('.voyage-table')?.scrollIntoView({behavior:'smooth',block:'start'})}>前往棋盘 ↓</button></div>}
      {!done&&scene.mode==='robber'&&actionIndex===1&&<button className="primary" disabled={blocked} onClick={()=>run(scene.moves.slice(1))}>从海风拿 1 张<Shield size={18}/></button>}
      {!done&&scene.mode==='discard'&&<div className="voyage-discard"><ResourceGrid value={discard} onChange={setDiscard} max={me.hand!} label="教学弃掉"/><button className="primary" disabled={blocked||handCount(discard)!==4} onClick={()=>run([{actor:0,action:{type:'discard',cards:discard}},scene.moves[1]])}>确认弃牌 · {handCount(discard)} / 4<Check size={18}/></button></div>}
      {error&&<p className="voyage-error" role="alert">{error}</p>}
      {done&&<div className="voyage-success" role="status"><Check size={18}/><p>{scene.result}</p></div>}
      {newCard&&<div className="voyage-card drawn-card-reveal"><DevelopmentCard kind={newCard.kind} status={newCard.kind==='vp'?'胜利点自动计入你的总分':'新购 · 下次自己的回合可用'}/></div>}
      {done&&index<scenes.length-1&&<button className="primary" disabled={blocked} onClick={()=>enter(index+1,true)}>下一步<ArrowRight size={18}/></button>}
      {scene.mode==='finish'&&<button className="primary" onClick={onExit}>和朋友开始一局<Flag size={18}/></button>}
      <details className="voyage-tip" open={scene.mode==='welcome'||scene.mode==='finish'}><summary><BookOpen size={16}/>为什么会这样</summary><p>{scene.tip}</p></details>
      <div className="voyage-navigation"><button className="text-button" disabled={index===0} onClick={()=>enter(index-1)}><ArrowLeft size={13}/>上一节</button><button className="text-button" onClick={()=>enter(index)}><RotateCcw size={13}/>重练本节</button></div>
    </aside>
    <div className="voyage-table">
      <div className="voyage-mobile-task">{done?'本步完成，可以继续下一步。':task}</div>
      <div className="voyage-players">{g.players.map((p,i)=><div key={p.id} data-player-target={i} className={`${g.current===i?'is-active':''} ${gain(i)?'received-resources':''}`} style={{'--player-color':PLAYERS[p.color]} as CSSProperties}><span className="avatar small">{p.name[0]}</span><div><strong>{p.name}<small>{i===0?'你来操作':'模拟玩家'}</small></strong><span>{p.points} 分 · {p.handCount} 资源 · {p.devCount} 卡</span></div>{gain(i)>0&&<b className="voyage-player-gain">+{gain(i)}</b>}{g.current===i&&<i>行动中</i>}</div>)}</div>
      <div className="voyage-board-heading"><span>{g.phase==='finished'?'你赢了！':g.current===0?'你的行动':'轮到 '+g.players[g.current].name}</span><div><DicePair values={dice} rolling={rolling}/><span>{g.dice.length===2||motion.roll?rolling?'…':dice[0]+dice[1]:'—'}</span></div><small>固定教学棋桌</small></div>
      <div className="voyage-board" data-guide-step={index+1}>
        <Board board={g.board} buildings={g.buildings} roads={g.roads} robber={g.robber} legalVertices={expected&&['settlement','city'].includes(expected.type)?[expected.at!]:[]} legalEdges={expected?.type==='road'?[expected.at!]:[]} legalTiles={expected?.type==='robber'?[expected.at!]:[]} selectRobber={expected?.type==='robber'} producing={motion.stage==='harvest'&&motion.roll?motion.roll.dice[0]+motion.roll.dice[1]:0} onVertex={id=>choose(scene.mode,id)} onEdge={id=>choose('road',id)} onTile={id=>choose('robber',id)}/>
        {rolling&&<div className="dice-theater"><div className="dice-theater-tray"><DicePair values={dice} rolling/></div><span>轻轻一掷，新的可能</span></div>}
        {g.phase==='finished'&&<div className="voyage-win"><Star size={22}/><strong>10 分 · 首次航程完成</strong><span>建筑 4 + 荣誉 4 + 胜利点 2</span></div>}
      </div>
      <div className="voyage-feedback" role="status">{rolling?'骰子正在翻滚…':motion.summary||motion.notice||activity||(done?scene.result:task)}</div>
      <div className="voyage-hand-heading"><span>你的资源 · {me.handCount} 张</span><small><LockKeyhole size={12}/>朋友只看到数量</small></div>
      <div className="hand-row voyage-hand">{RESOURCES.map(r=><div className={`resource-card ${harvest.some(h=>h.player===0&&h.resource===r)?'received-resources':''}`} data-resource-target={r} key={r} style={{'--resource-color':COLOR[r]} as CSSProperties}><ResourceIcon type={r} size={24}/><strong>{me.hand![r]}</strong><span>{LABEL[r]}</span></div>)}</div>
      <div className="voyage-bank"><span>银行余量</span>{RESOURCES.map(r=><span key={r} title={LABEL[r]} style={{color:COLOR[r]}}><ResourceIcon type={r} size={13}/>{g.bank[r]}</span>)}</div>
      <div className="voyage-honors"><span><Route size={15}/>最长道路：{g.longest===null?'暂无':g.players[g.longest].name}</span><span><Shield size={15}/>最大军队：{g.army===null?'暂无':g.players[g.army].name}</span><span><Star size={15}/>你的骑士：{me.knights}</span></div>
      <details className="voyage-log"><summary>展开棋桌记录</summary><ol>{g.log.slice(-6).reverse().map((entry,i)=><li key={`${entry.id}-${i}`}>{entry.text}</li>)}</ol></details>
    </div>
    {done&&index<scenes.length-1&&<button className="primary voyage-mobile-next" disabled={blocked} onClick={()=>enter(index+1,true)}>完成，下一步<ArrowRight size={17}/></button>}
    {harvest.length>0&&<ResourceFlights harvest={harvest} root={root} g={g}/>}
  </section>;
}
