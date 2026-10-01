'use client';
import {useEffect,useState} from 'react';
import {BookOpen,Dices,Users} from 'lucide-react';
import Isle from './isle';
import WorldApp from './world/app';

const GAMES = [
  {id:'world' as const, title:'大富翁', edition:'世界巡游', players:'2–6 人', image:'/world-print.webp', alt:'世界巡游的城市与港口', description:'买地收租，和朋友谈一笔交易。踩中自己的地产可以升级，翻开机会与命运，留一张道具应对意外。', detail:'48 张事件 · 8 种普通道具'},
  {id:'isle' as const, title:'卡坦岛', edition:'海屿棋局', players:'3–6 人', image:'/isle-print.webp', alt:'卡坦岛的森林、麦田与海岸', description:'用手里的资源交换所需，修路、建村庄。选好落脚点，率先拿到 10 分。', detail:'基础版 / 5–6 人扩展'},
];

export default function GameHall(){
  const [selected,setSelected]=useState<'world'|'isle'|null>(null),[ready,setReady]=useState(false);
  useEffect(()=>{
    const p=new URL(location.href).searchParams,game=p.get('game'),room=p.get('room');
    setSelected(game==='world'||room?.startsWith('W')&&room.length===9?'world':game==='isle'||room?'isle':null);
    setReady(true);
  },[]);
  function choose(game:'world'|'isle'|null){
    const u=new URL(location.href);u.searchParams.delete('room');
    if(game)u.searchParams.set('game',game);else u.searchParams.delete('game');
    history.replaceState(null,'',u);setSelected(game);window.scrollTo(0,0);
  }
  if(!ready)return <div className="loading-room">正在打开棋牌室…</div>;
  if(selected==='world')return <WorldApp onExit={()=>choose(null)}/>;
  if(selected==='isle')return <Isle onExit={()=>choose(null)}/>;
  return <main className="game-hall print-hall">
    <header className="hall-header">
      <div className="hall-brand"><span aria-hidden="true"><Dices size={25}/></span><h1>棋牌室</h1></div>
      <p className="hall-access">无需注册 · 凭房间码加入</p>
    </header>
    <div className="hall-section-heading"><h2>选择游戏</h2><span><BookOpen size={16}/>两款均有实战教学</span></div>
    <section className="hall-games" aria-label="选择桌游">
      {GAMES.map((game,index)=><article className={`hall-game ${game.id}`} key={game.id}>
        <button className="hall-art" onClick={()=>choose(game.id)} aria-label={`进入${game.title}`}>
          <img src={game.image} alt={game.alt} width={1200} height={800} fetchPriority={index===0?'high':'auto'}/>
        </button>
        <div className="hall-game-body">
          <div className="hall-game-label"><span>{game.edition}</span><span><Users size={15}/>{game.players}</span></div>
          <h2>{game.title}</h2>
          <p>{game.description}</p>
          <div className="hall-game-bottom"><span>{game.detail}</span><button onClick={()=>choose(game.id)}>进入游戏</button></div>
        </div>
      </article>)}
    </section>
    <footer className="hall-footer"><p>创建房间后，把邀请链接发给朋友。</p><span>非官方桌游改编 · 原创美术</span></footer>
  </main>;
}
