// The twice-weekly review: when it runs, what it may change, and what it must leave alone. Made-up numbers only.
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../athlete-core.js'),C=require('../coach-core.js');
const ML=29.5735295625,END='2030-03-06'; // a Wednesday
const days=(end,n)=>C.span(end,n);
const fill=(ds,v)=>Object.fromEntries(ds.map((d,i)=>[d,typeof v==='function'?v(i,d):v]));
const food=(ds,o)=>Object.fromEntries(ds.map(d=>[d,{entries:[{water:(o.oz||0)*ML,protein:o.p||0,kcal:o.k||0}]}]));
const snap=o=>Object.assign({athlete:{},tests:{},nutrition:{},weights:{},steps:{},sleep:{},energy:{},custom:[],goals:{water:80,waterTop:80,steps:8000,protein:120},food:null,creatineSince:null,grindFull:()=>false,extra:[]},o);
const state=o=>Object.assign({since:'2030-01-01',reviews:[],focus:null},o);
const run=(x,c=state(),end=END)=>C.review(x,c,end,E.addDays(end,1));
const kinds=r=>r.changes.map(c=>c.kind);
const FOOD={kcal:2000,floor:1500,low:1700,goal:'lose',noCut:null};
const flat=(extra={})=>{const d=days('2030-03-05',21);return snap(Object.assign({weights:fill(days(END,22),160),nutrition:food(d,{oz:80,p:130,k:1950}),steps:fill(d,8200),food:Object.assign({},FOOD)},extra))};
const lifts=(id,n,make,extra={})=>{const log={};for(let i=0;i<n;i++)log[E.addDays(END,-2-4*(n-1-i))]={done:true,ex:{[id]:make(i)}};return Object.assign({start:'2030-01-07',log},extra)};

test('a review is due on Wednesday and Sunday evening, or at the next open after',()=>{
 assert.equal(C.slot(new Date('2030-03-06T17:59:00')),'2030-03-03');
 assert.equal(C.slot(new Date('2030-03-06T18:00:00')),END);
 assert.equal(C.slot(new Date('2030-03-08T09:00:00')),END);
 assert.equal(C.due(state(),new Date('2030-03-08T09:00:00')),END);
 assert.equal(C.due(state({reviews:[{d:END}]}),new Date('2030-03-08T09:00:00')),null);
 assert.equal(C.due(state({since:END}),new Date('2030-03-08T09:00:00')),null); // the day it is switched on doesn't count
 assert.equal(C.due(state({since:'2030-03-07'}),new Date('2030-03-08T09:00:00')),null);
 assert.equal(C.due(state({off:true}),new Date('2030-03-08T09:00:00')),null);
});
test('with almost nothing logged it asks for one small logging goal and changes nothing else',()=>{
 const r=run(snap({food:FOOD}));assert.deepEqual(kinds(r),['focus']);assert.ok(r.good.length&&r.changes[0].why);
});
test('never more than two changes, each with a reason',()=>{
 const x=flat({athlete:lifts('curl',5,()=>({n:3,t:10,sets:[1,2,3].map(()=>({w:20,r:9})),feel:'tough'})),goals:{water:60,waterTop:90,steps:8000,protein:200}});
 const r=run(x);assert.equal(r.changes.length,2);assert.ok(r.changes.every(c=>c.why&&c.title&&c.id&&c.from==='2030-03-07'));
});
test('water climbs in small steps and stops at the full goal',()=>{
 const w=(oz,g)=>run(snap({nutrition:food(days('2030-03-05',7),{oz,p:130}),steps:fill(days(END,8),9000),goals:{water:g,waterTop:88,steps:8000,protein:120}})).changes.find(c=>c.kind==='water')?.apply.to;
 assert.equal(w(60,60),70);assert.equal(w(70,70),80);assert.equal(w(80,80),88);assert.equal(w(88,88),undefined);
 assert.equal(w(50,80),60);
});
test('calories drop by 100 only on a flat two-week trend with enough days logged',()=>{
 const c=run(flat()).changes.find(c=>c.kind==='kcal');assert.equal(c.apply.add,-100);
 const few=flat();few.nutrition=food(days('2030-03-05',5),{oz:80,p:130,k:1950});assert.ok(!kinds(run(few)).includes('kcal'));
 const one=flat({weights:{[END]:170,'2030-02-20':160}});assert.ok(!kinds(run(one)).includes('kcal'));
 const over=flat();over.nutrition=food(days('2030-03-05',21),{oz:80,p:130,k:2400});assert.ok(!kinds(run(over)).includes('kcal'));
});
test('calories never go under the floor, and never drop when they must not',()=>{
 for(const f of [{kcal:1750,low:1700},{noCut:'no'},{simple:true}])assert.ok(!kinds(run(flat({food:Object.assign({},FOOD,f)}))).includes('kcal'),JSON.stringify(f));
 assert.ok(!kinds(run(flat({creatineSince:'2030-02-20'}))).includes('kcal'));
 const tired=flat({sleep:fill(days(END,7),5.5),energy:fill(days(END,7),1)});assert.ok(!kinds(run(tired)).includes('kcal'));
 const recent=state({reviews:[{d:'2030-02-27',changes:[{kind:'kcal',key:'kcal'}]}]});assert.ok(!kinds(run(flat(),recent)).includes('kcal'));
 const undone=state({reviews:[{d:'2030-02-17',changes:[{kind:'kcal',key:'kcal',undone:true}]}]});assert.ok(!kinds(run(flat(),undone)).includes('kcal'));
});
test('falling too fast adds food',()=>{
 const x=flat({weights:fill(days(END,22),i=>170-i*.4)});assert.equal(run(x).changes.find(c=>c.kind==='kcal').apply.add,100);
});
test('a stalled curl gets a new angle, a held one gets reps, a clean one gets weight',()=>{
 const go=make=>run(snap({athlete:lifts('curl',5,make)})).changes.concat().find(c=>c.kind==='lift')?.apply;
 const full={nutrition:food(days('2030-03-05',7),{oz:80,p:130}),steps:fill(days(END,8),7000)};
 const go2=make=>run(snap(Object.assign({athlete:lifts('curl',5,make)},full))).changes.find(c=>c.kind==='lift')?.apply;
 assert.equal(go2(()=>({n:3,t:10,sets:[1,2,3].map(()=>({w:20,r:8})),feel:'tough'})).kind,'alt');
 assert.equal(go2(()=>({n:3,t:10,sets:[1,2,3].map(()=>({w:20,r:12})),feel:'clean'})).kind,'add');
 assert.equal(go2(i=>({n:3,t:10,sets:[1,2,3].map(()=>({w:20,r:i===3?8:10})),feel:'clean'})).kind,'reps');
 assert.equal(go2(i=>({n:3,t:10,sets:[1,2,3].map(()=>({w:15+i*2.5,r:10})),feel:'clean'})),undefined);
});
test('sore elbows or fingers stop arm changes, and pain twice rests the exercise',()=>{
 const x=snap({athlete:lifts('curl',5,i=>({n:3,t:10,sets:[1,2,3].map(()=>({w:20,r:8})),feel:i>2?'pain':'tough'}))});
 const r=run(x);assert.ok(!kinds(r).includes('lift'));const rest=r.changes.find(c=>c.kind==='rest');assert.equal(rest.key,'curl');assert.equal(rest.apply.until,'2030-03-13');
});
test('review changes replay in the plan, and removing one puts the plan back',()=>{
 const a=E.normalize(lifts('curl',3,()=>({n:3,t:10,sets:[1,2,3].map(()=>({w:20,r:10})),feel:'clean'})));
 const before=JSON.stringify(E.target(a,'curl','2030-03-08',{}));
 a.tune=[{id:'x',ex:'curl',d:'2030-03-07',kind:'alt',alt:0}];const t=E.target(a,'curl','2030-03-08',{});
 assert.equal(t.name,'Spider curls');assert.equal(t.w,null);
 a.tune.push({id:'y',ex:'curl',d:'2030-04-05',kind:'main'});assert.notEqual(E.target(a,'curl','2030-04-06',{}).name,'Spider curls');
 a.tune=[];assert.equal(JSON.stringify(E.target(a,'curl','2030-03-08',{})),before);
});
test('climbing mix follows the grade that goes most of the time',()=>{
 const climbs=[];for(let i=0;i<10;i++)climbs.push({d:E.addDays(END,-(i%4)*3-1),g:'Green',s:i<8});
 const x=snap({athlete:{grades:E.COLOR_GRADES,climbs}});assert.deepEqual(C.climbMix(x,END).mix,{main:'Green',push:'Purple',reach:'Orange'});
 x.athlete.climbs=climbs.slice(0,5);assert.equal(C.climbMix(x,END),null);
});
test('check-in leaves private notes out unless ticked',()=>{
 const x=snap({custom:[{date:END,notes:'secret thing'}],extra:[{k:'goal',name:'Savings',on:false,lines:['private pot']}]}),p=C.checkin(x,state(),END);
 let t=C.checkinText(p,END);assert.ok(!/secret|private/.test(t));assert.match(t,/^Era check-in/);
 p.forEach(s=>s.on=true);t=C.checkinText(p,END);assert.match(t,/secret thing/);assert.match(t,/private pot/);
});
test('damaged records are repaired, not thrown away',()=>{
 for(const bad of [null,[],'x',{reviews:'no',focus:5},{reviews:[null,{d:'x'},{d:END}]}])assert.doesNotThrow(()=>C.normalize(bad));
 assert.equal(C.normalize({reviews:[null,{d:'x'},{d:END}]}).reviews.length,1);
});
