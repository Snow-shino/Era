const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../athlete-core.js'),R=E.road,C=require('../coach-core.js'),S=require('../schedule-plan.js'),P=require('../pot-core.js');
const start='2030-01-05',date=i=>E.addDays(start,i),create=()=>E.normalize({road:{start,log:{}}});
function log(a,i,id,feel='clean',count){
 const d=date(i),p=E.day(a,d),it=p.items.find(x=>x.id===id);assert.ok(it,id+' on '+d);
 R.setCount(a.road,d,it,count??it.n,p.light);a.road.log[d].ex[id].feel=feel;
}
const move=(a,i,id,t)=>E.day(a,date(i),t).items.find(x=>x.id===id);
test('91 local days, 13 weeks with two recovery days, no legacy tests or daily maxes',()=>{
 const a=create();assert.equal(E.day(a,date(-1)),null);assert.equal(E.day(a,date(91)),null);
 for(let i=0;i<91;i++){
  const p=E.day(a,date(i));assert.equal(p.day,i+1);assert.equal(p.week,1+Math.floor(i/7));
  assert.equal(p.rest,[1,5].includes(i%7));assert.equal(p.light,[4,8,12].includes(p.week));
  assert.equal(p.code,E.code(date(i)));assert.ok(p.title&&p.total>0);
  if(!p.rest)assert.ok(p.items.every(x=>x.n>0&&!x.level&&!['edge','negative','hang'].includes(x.id)));
  if(p.check)assert.equal(p.eligible,false);
 }
 assert.ok(!R.valid('2030-02-31'));assert.ok(!R.active({road:{start:'2030-02-31'}},date(80)));
});
test('activation preserves earlier workouts, tests and base progression, and is reversible',()=>{
 const a=create();a.start=date(-10);a.log[date(-5)]={ex:{curl:{t:8,k:0,sets:[{r:8,w:15}]}}};
 const old=JSON.stringify(a.log);const tests={pullups:{[date(-1)]:8}};
 assert.ok(!E.day(a,date(-1)).road);assert.equal(R.best(a.road,tests,date(2)),0);
 log(a,2,'pull');assert.ok(E.day(a,date(2)).road);assert.equal(JSON.stringify(a.log),old);
 a.road.paused=true;assert.ok(!E.day(a,date(2)).road);a.road.paused=false;
 assert.ok(move(JSON.parse(JSON.stringify(a)),2,'pull').done);
});
test('morning schedule, completion, custom times, off switch and no missed rest charges',()=>{
 const a=create(),s={athlete:a},plan=()=>E.day(a,start);
 const rows=t=>S.rows({plan:plan(),weekday:5,times:t,logLeft:[]});
 assert.equal(rows()[0].start,390);assert.equal(rows()[0].duration,20);assert.equal(rows()[1].start,410);
 assert.equal(rows({morning:485})[0].start,485);assert.ok(rows({off:['session']}).every(x=>x.plan!=='session'));
 assert.deepEqual(plan().items.map(i=>i.n),[1,4,1]);assert.ok(P.planned(s,date(0)));assert.ok(!P.planned(s,date(1)));
 for(const it of plan().items)log(a,0,it.id);
 assert.ok(plan().done&&rows()[0].done&&P.trained(s,start));a.road.log[date(2)]={restInstead:true};assert.ok(!P.planned(s,date(2)));
});
test('genuine completed smooth sessions progress; a partial, an unrated day, two tough days and a gap do not',()=>{
 const a=create();log(a,2,'pull');log(a,6,'pull','clean',1);assert.equal(move(a,9,'pull').level,0);
 log(a,6,'pull','');assert.equal(move(a,9,'pull').level,0);log(a,6,'pull');
 assert.equal(move(a,9,'pull').level,1);assert.equal(move(a,9,'pull').dose,'2 × 5');
 log(a,9,'pull','hard');assert.equal(move(a,13,'pull').level,1);log(a,13,'pull','hard');
 assert.equal(move(a,16,'pull').level,0);
 const b=create();log(b,2,'pull');log(b,6,'pull');assert.equal(move(b,23,'pull').level,0);
});
test('pain halts training until explicit clearance and an easier return',()=>{
 const a=create();log(a,2,'pull');log(a,6,'pull');log(a,9,'pull');a.road.log[date(9)].pain=true;
 assert.ok(E.day(a,date(9)).rest);assert.ok(E.day(a,date(10)).paused);assert.ok(E.day(a,date(13)).rest);
 a.road.log[date(13)]={cleared:true};assert.equal(move(a,13,'pull').level,0);
 assert.ok(!E.day(a,date(13)).eligible);assert.ok(!E.day(a,date(14)).paused);
});
test('day 14 needs fresh successful sessions. Zero stays supported. Recent check beats a stale record.',()=>{
 const a=create();log(a,2,'pull');log(a,6,'pull');log(a,9,'pull');
 assert.ok(E.day(a,date(13)).eligible);const tests={pullups:{[date(-5)]:8,[date(13)]:0}};
 assert.ok(!move(a,16,'pull',tests).strict);tests.pullups[date(13)]=2;
 assert.equal(move(a,16,'pull',tests).strict,1);tests.pullups[date(15)]=0;
 assert.ok(!move(a,16,'pull',tests).strict);a.road.log[date(9)].ex.pull.feel='hard';assert.ok(!E.day(a,date(13)).eligible);
});
test('V grade gates need separate recent days, not two attempts, elapsed weeks or old sends',()=>{
 const a=create(),i=60;log(a,53,'wall');
 const send=(day,g)=>a.climbs.push({d:date(day),g,s:true});
 send(30,'V2');send(30,'V2');send(2,'V3');send(30,'V3');
 assert.doesNotMatch(move(a,i,'route').name,/V[34]/);
 send(40,'V2');assert.match(move(a,i,'route').name,/V3/);
 send(45,'V3');assert.match(move(a,i,'route').name,/V4/);
});
test('full run-through: easier weeks preserve skill, no unsupported progressions without coaching flags',()=>{
 const a=create();
 for(let i=0;i<88;i++){
  const d=date(i),p=E.day(a,d);
  for(const x of p.items){
   if(x.id==='press')assert.ok(x.level<=6);
   if(x.id==='wall')assert.ok(x.level<=4);
   if(x.id==='spring'&&(p.week<3||p.light))assert.ok(x.level<2);
   log(a,i,x.id);
  }
  if(p.kind==='wall')for(const g of ['V2','V3'])a.climbs.push({d,g,s:true});
 }
 assert.equal(move(a,88,'wall').level,4);a.road.dyno=true;assert.equal(move(a,88,'wall').level,5);
 assert.equal(move(a,90,'press').level,6);a.road.invert=true;assert.equal(move(a,90,'press').level,7);
 assert.equal(move(a,90,'pull').level>0,true);assert.ok(R.progress(a.road,'spring',date(90)).level>=3);
});
test('coach summary and XP use road records; no old-plan lift escalations',()=>{
 const a=create();log(a,2,'pull');const x={athlete:a,tests:{},nutrition:{},weights:{},sleep:{},energy:{},goals:{water:80,protein:120,steps:8000},steps:{},custom:[],extra:[]};
 const c={since:start,reviews:[]};const result=C.review(x,c,date(4),date(5));
 assert.ok(result.notes.some(x=>x.includes('Road to 5')));assert.ok(!result.changes.some(x=>x.kind==='lift'));
 assert.match(JSON.stringify(C.checkin(x,c,date(4))),/Supported pull-up/);
 assert.ok(E.awards(a,date(4),{strength:n=>n,activity:n=>n},{}).some(x=>x.base===2));
});
test('service worker preloads the training block and the index loads it',()=>{
 const fs=require('node:fs'),read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
 for(const f of ['road-ui.js','road-core.js','road.css'])for(const page of ['sw.js','index.html'])assert.ok(read(page).includes('./'+f));
});
test('day one offers gentle practice separate from the run, never a readiness credit',()=>{
 const a=create(),rows=()=>S.rows({weekday:5,plan:E.day(a,start)});
 assert.deepEqual(rows().filter(x=>['session','primer'].includes(x.plan)).map(x=>[x.plan,x.start,x.duration]),[['session',390,20],['primer',990,6]]);
 a.road.log[start]={primer:true};assert.ok(rows().find(x=>x.plan==='primer').done);
 assert.equal(E.day(a,start).done,false);assert.equal(R.progress(a.road,'pull',date(2)).level,0);
 assert.ok(!E.day(a,date(3)).primer);
 a.road.log[start].pain=true;assert.ok(!rows().some(x=>x.plan==='primer'));
});
test('switching programs or expiring cannot bypass a recovery hold, with or without the old plan',()=>{
 for(const fallback of [false,true])for(const stop of [0,90]){
  const a=create();if(fallback)a.start=date(-10);
  a.road.log[date(stop)]={pain:true};a.road.paused=stop===0;
  for(const i of [stop,stop+2,stop+5]){
   const p=E.day(a,date(i));assert.ok(p.rest&&p.road);assert.ok(!p.items.length);
   assert.equal(P.planned({athlete:a},date(i)),false);
   const row=S.rows({plan:p}).find(x=>x.plan==='session');assert.ok(row.rest);assert.equal(row.duration,0);
  }
  assert.ok(!R.active(a,date(-1)));
  a.road.log[date(stop+2)]={cleared:true};
  assert.ok(!E.day(a,date(stop+2))?.road);assert.ok(!R.active(a,date(stop+4)));
  assert.ok(E.day(a,date(stop+1)).rest);
 }
});
test('a normal pause restores legacy training and preserves earned set XP',()=>{
 const a=create();a.start=date(-10);log(a,2,'pull');
 const points=()=>E.awards(a,date(2),{strength:n=>n,activity:n=>n},{}).map(x=>x.base);
 const before=points();assert.ok(before.includes(2));
 a.road.paused=true;assert.ok(!E.day(a,date(2)).road);assert.deepEqual(points(),before);
});
