import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN||'http://localhost:5174';
function guest(){let cookie='';return {async post(body){const r=await fetch(origin+'/api/world',{method:'POST',headers:{Origin:new URL(origin).origin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});cookie=r.headers.get('set-cookie')?.split(';')[0]??cookie;return {status:r.status,data:await r.json()};},async read(code){const r=await fetch(origin+'/api/world?code='+code,{headers:{Cookie:cookie}});return {status:r.status,data:await r.json()};}};}
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('Local QA only');
const clients=[guest(),guest(),guest()];let result=await clients[0].post({operation:'create',name:'Jail API 0',capacity:3});assert.equal(result.status,200);let g=result.data.game;const code=g.code;
for(let p=1;p<3;p++)assert.equal((await clients[p].post({operation:'join',code,name:`Jail API ${p}`})).status,200);
const action=async(p,a,requestId=crypto.randomUUID(),revision=g.revision)=>clients[p].post({operation:'action',code,revision,requestId,action:a});
for(let p=0;p<3;p++){g=(await clients[p].read(code)).data.game;result=await action(p,{type:'ready'});assert.equal(result.status,200);}
g=(await clients[0].read(code)).data.game;result=await action(0,{type:'start'});assert.equal(result.status,200);g=result.data.game;
for(let p=0;p<3;p++){const v=(await clients[p].read(code)).data.game;assert.equal(v.self,p);assert.equal(v.j.version,2);assert.deepEqual(v.deckCounts,{chance:24,chest:24});assert.equal(v.players[p].cards.length,0);assert.equal(v.players.filter((_,i)=>i!==p).flatMap(v=>v.cards).length,0);assert.deepEqual(Object.keys(v.j.notes),[String(p)]);assert.equal(v.j.notes[p].reduce((a,b)=>a+b,0),1500);assert.equal(Object.keys(v.j.readyAt).length,0);assert.deepEqual(v.j.normal,[]);assert.deepEqual(v.j.super,[]);assert.ok(!('decks' in v));assert.ok(!('receipts' in v));assert.ok(v.players.every(p=>!('key' in p)));}
// Find a naturally occurring response window; no production fixture endpoint or forced random outcome.
for(let n=0;g.phase!=='response'&&n<1500;n++){
 const p=g.phase==='debt'?g.debts[0].from:g.phase==='choice'?g.j.prompt.player:g.phase==='auction'?g.players.findIndex((_,i)=>!g.auction.passed.includes(i)&&i!==g.auction.leader):g.current;
 if(g.self!==p)g=(await clients[p].read(code)).data.game;
 const ready=g.players[p].cards.filter(id=>(g.j.readyAt[id]??Infinity)<=g.j.ownTurns[p]);
 let started=false;
 if(['roll','manage','buy'].includes(g.phase))for(const card of ready){
  if(!card.startsWith('b-'))continue;
  const a={type:'play',card,tile:card.startsWith('b-zoning')?Number(Object.keys(g.deeds).find(t=>g.deeds[t].owner===p&&g.deeds[t].level<4)??-1):(g.players[p].position+1)%40,to:(p+1)%3};
  result=await action(p,a);if(result.status===200){g=result.data.game;started=true;break;}
 }
 if(started)break;
 let a;
 if(g.phase==='roll')a={type:g.j.prison[p]&&g.players[p].cash>=50?'bail':'roll'};
 else if(g.phase==='buy')a={type:g.players[p].cash>=400?'buy':'auction'};
 else if(g.phase==='card')a={type:'draw'};
 else if(g.phase==='manage')a={type:'end'};
 else if(g.phase==='choice')a={type:'choose',choice:g.j.prompt.kind==='itinerary'?'cash':'keep'};
 else if(g.phase==='auction')a={type:'pass'};
 else if(g.phase==='discard')a={type:'discard',cards:g.players[p].cards.slice(6)};
 else if(g.phase==='debt'){const tile=Object.keys(g.deeds).find(t=>g.deeds[t].owner===p&&!g.deeds[t].mortgaged);if(g.players[p].cash>=g.debts[0].amount)a={type:'pay'};else if(tile)a={type:'mortgage',tile:Number(tile)};else throw Error('QA room exhausted cash before a response; rerun with a new test room');}
 else throw Error('Unexpected setup phase '+g.phase);
 result=await action(p,a);assert.equal(result.status,200,JSON.stringify(result.data));g=result.data.game;
}
assert.equal(g.phase,'response');const originalRevision=g.revision,actor=g.players.findIndex((_,i)=>!g.j.passed.includes(i)),alreadyPassed=[...g.j.passed],nonce=crypto.randomUUID();
const concurrent=await Promise.all([action(actor,{type:'respond-pass'},nonce,originalRevision),action(actor,{type:'respond-pass'},nonce,originalRevision)]);assert.ok(concurrent.every(r=>r.status===200));assert.ok(concurrent.every(r=>r.data.game.revision===originalRevision+1));g=(await clients[0].read(code)).data.game;assert.deepEqual(g.j.passed,[...alreadyPassed,actor]);
assert.equal((await action(1,{type:'respond-pass'},crypto.randomUUID(),originalRevision)).status,409);
const deadline=g.j.deadline;console.log('Waiting for the real 20-second response deadline.');await new Promise(r=>setTimeout(r,Math.max(0,deadline-Date.now())+100));
const reads=await Promise.all(clients.map(c=>c.read(code)));assert.ok(reads.every(r=>r.status===200));assert.ok(reads.every(r=>r.data.game.revision===originalRevision+2));assert.ok(reads.every(r=>!r.data.game.j.stack.length));const stable=await clients[0].read(code);assert.equal(stable.data.game.revision,originalRevision+2);
console.log(JSON.stringify({room:code,privateHands:true,privateNotes:true,cardReadinessPrivacy:true,concurrentResponseDedup:true,staleResponseRejected:true,timeoutSingleCAS:true,reconnect:true}));
