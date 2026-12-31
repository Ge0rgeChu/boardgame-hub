import assert from 'node:assert/strict';
const base=process.env.TEST_ORIGIN||'http://localhost:5174';
function guest(){let cookie='';return{async request(body,path='/api/world'){const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:new URL(base).origin,...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return{status:r.status,data:await r.json()};},async read(code){const r=await fetch(`${base}/api/world?code=${code}`,{headers:{Cookie:cookie}});return{status:r.status,data:await r.json()};}};}
const guests=Array.from({length:4},guest),host=guests[0];
let result=await host.request({operation:'create',name:'API 房主',capacity:3});assert.equal(result.status,200);let g=result.data.game;const code=g.code;assert.match(code,/^W[A-HJ-NP-Z2-9]{8}$/);
assert.ok(!JSON.stringify(g).includes('"key"'));assert.ok(!('decks'in g));
const joined=await Promise.all([1,2].map(i=>guests[i].request({operation:'join',code,name:`API 朋友 ${i}`})));assert.ok(joined.every(x=>x.status===200));g=(await host.read(code)).data.game;assert.equal(g.players.length,3);assert.equal(new Set(g.players.map(p=>p.token)).size,3);
assert.equal((await guests[3].request({operation:'join',code,name:'满房访客'})).status,409);
assert.equal((await guests[3].read(code)).status,401);
async function action(i,a,revision,requestId=crypto.randomUUID()){return guests[i].request({operation:'action',code,revision,requestId,action:a});}
for(let i=0;i<3;i++){g=(await guests[i].read(code)).data.game;result=await action(i,{type:'ready'},g.revision);assert.equal(result.status,200);}
g=(await host.read(code)).data.game;assert.equal((await action(1,{type:'start'},g.revision)).status,400);
result=await action(0,{type:'start'},g.revision);assert.equal(result.status,200);g=result.data.game;const actor=g.players[g.current].name==='API 房主'?0:Number(g.players[g.current].name.at(-1)),nonce=crypto.randomUUID(),revision=g.revision;
result=await action(actor,{type:'roll'},revision,nonce);assert.equal(result.status,200,JSON.stringify(result.data));const rolled=result.data.game;
const duplicate=await action(actor,{type:'roll'},revision,nonce);assert.equal(duplicate.status,200);assert.equal(duplicate.data.game.revision,rolled.revision);
assert.equal((await action(actor,{type:'end'},revision)).status,409);
const fresh=(await guests[(actor+1)%3].read(code)).data.game;assert.equal(fresh.revision,rolled.revision);assert.deepEqual(fresh.dice,rolled.dice);assert.ok(fresh.self!==(await guests[actor].read(code)).data.game.self);
assert.equal((await guests[3].request({operation:'join',code,name:'迟到访客'})).status,409);
const origin=await fetch(base+'/api/world',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://invalid.example'},body:JSON.stringify({operation:'create',name:'x',capacity:2})});assert.equal(origin.status,403);
const legacy=await host.request({operation:'create',name:'Catan 兼容',capacity:3},'/api/game');assert.equal(legacy.status,200);assert.equal(legacy.data.game.code.length,8);
const emptyHost=guest(),replacement=guest();let empty=(await emptyHost.request({operation:'create',name:'即将离开的房主',capacity:2})).data.game;
assert.equal((await emptyHost.request({operation:'action',code:empty.code,revision:empty.revision,requestId:crypto.randomUUID(),action:{type:'leave'}})).data.left,true);
empty=(await replacement.request({operation:'join',code:empty.code,name:'新房主'})).data.game;assert.equal(empty.host,empty.players[0].id);
empty=(await replacement.request({operation:'action',code:empty.code,revision:empty.revision,requestId:crypto.randomUUID(),action:{type:'token',token:1}})).data.game;
empty=(await emptyHost.request({operation:'join',code:empty.code,name:'返回的朋友'})).data.game;assert.equal(new Set(empty.players.map(p=>p.token)).size,2);
console.log(JSON.stringify({checks:'passed',worldRoom:code,players:3,reconnection:true,deduplication:true,staleWritesRejected:true,sourceValidation:true,legacyCatanRoom:true}));
