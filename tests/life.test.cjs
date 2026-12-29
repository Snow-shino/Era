// Promises, creatine and savings goals. Made-up names and numbers only.
const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../life-core.js'),C=require('../coach-core.js'),E=require('../athlete-core.js');
const T='2030-03-06';
test('a kept promise earns, a blank day takes nothing away',()=>{
 const s={};L.normalize(s);L.toggle(s,T,'coffee');const a=L.score(s,T).xp;assert.equal(a,5);
 assert.equal(L.score(s,'2030-04-06').xp,a);
 L.toggle(s,T,'coffee');assert.equal(L.score(s,T).xp,0);assert.deepEqual(s.promises.kept,{});
});
test('keeping all of them adds a little, and removing a promise keeps what it earned',()=>{
 const s={};L.normalize(s);for(const p of s.promises.list)L.toggle(s,T,p.id);
 const n=s.promises.list.length,x=L.score(s,T).xp;assert.equal(x,n*5+5);s.promises.list[0].off=true;assert.equal(L.score(s,T).xp,x);
});
test('money weeks count only when finished, filled in and inside every limit',()=>{
 const pl={months:{'2030-02':{limits:{pleasure:4000,gas:3000},weeks:{0:{spent:{pleasure:4000,gas:100}},1:{spent:{pleasure:4001,gas:0}},2:{spent:{pleasure:10}},3:{spent:{pleasure:0,gas:0}}}},'2030-03':{limits:{gas:1000},weeks:{0:{spent:{gas:0}}}}}};
 assert.deepEqual(L.moneyWeeks(pl,T),['2030-02-07','2030-02-28']);assert.deepEqual(L.moneyWeeks(pl,'2030-03-08').length,3);
});
test('savings add up in cents and pay once a day',()=>{
 const s={funds:[{name:'Goal',target:10000,log:[{d:T,c:1050},{d:T,c:2000},{d:T,c:-50}]}]};L.normalize(s);
 assert.equal(L.saved(s.funds[0]),3000);assert.equal(L.score(s,T).xp,5);
});
test('creatine streak: today is not a miss until it is over',()=>{
 const s={habits:{creatine:{'2030-03-03':true,'2030-03-04':true,'2030-03-05':true}}};
 assert.deepEqual(L.creatine(s,T),{today:false,streak:3,since:'2030-03-03',week:3});
 assert.equal(L.creatine(s,'2030-03-07').streak,0);
});
test('damaged records are repaired',()=>{
 for(const bad of [{habits:[],promises:'x',funds:{}},{promises:{list:[null,{id:1}],kept:{x:1,'2030-03-01':5}},funds:[null,{target:-1},{target:5,log:'no'}]}])assert.doesNotThrow(()=>{L.normalize(bad);L.score(bad,T);L.creatine(bad,T)});
});
test('the review nudges creatine only once it has been started',()=>{
 const ds=C.span('2030-03-05',7),x={athlete:{},nutrition:Object.fromEntries(ds.map(d=>[d,{entries:[{water:80*29.5735295625,protein:130}]}])),weights:{},steps:Object.fromEntries(ds.map(d=>[d,7000])),goals:{water:80,waterTop:80,steps:8000,protein:120},food:null,creatine:{'2030-02-20':true,'2030-03-01':true}};
 const run=o=>C.review(Object.assign({},x,o),{since:'2030-01-01',reviews:[]},T,E.addDays(T,1)).changes.map(c=>c.key);
 assert.ok(run({creatineSince:'2030-02-20'}).includes('creatine'));assert.ok(!run({creatineSince:null,creatine:{}}).includes('creatine'));
});
