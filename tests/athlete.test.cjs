// Run with: node --test tests/athlete.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const E=require('../athlete-core.js');
const START='2027-01-04'; // a Monday
const at=(week,day)=>E.addDays(START,(week-1)*7+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(day));
const plan=(x={})=>E.normalize(Object.assign({start:START},x));
const sets=(n,r,w)=>Array.from({length:n},()=>w==null?{r}:{r,w});
const put=(a,d,id,e)=>{const r=a.log[d]||(a.log[d]={});(r.ex||(r.ex={}))[id]=e;return a};

test('a body part stays at level 0 until its goal is met, then goes up one small step at a time',()=>{
 const a=plan();
 assert.equal(E.level(a,'back',{}).level,0);
 assert.equal(E.level(a,'back',{pullups:{'2027-01-04':0}}).level,0);
 assert.equal(E.level(a,'back',{pullups:{'2027-01-04':2}}).level,0);
 assert.equal(E.level(a,'back',{pullups:{'2027-01-04':3}}).level,1);
 assert.equal(E.level(a,'back',{pullups:{'2027-01-04':3}}).next,4);
 assert.equal(E.level(a,'back',{pullups:{'2027-01-04':8,'2027-02-04':5}}).level,6);
 assert.equal(E.level(a,'grip',{}).goal,10);
});
test('mile is faster-is-better and reads min:sec',()=>{
 const a=plan({results:{engine:{'2027-01-06':14*60}}});
 assert.equal(E.level(a,'engine',{}).level,0);assert.ok(E.level(a,'engine',{}).pct>.8);
 a.results.engine['2027-02-06']=12*60;assert.equal(E.level(a,'engine',{}).level,1);
 assert.equal(E.level(a,'engine',{}).next,11*60+30);
 assert.equal(E.parse('engine','13:45'),825);assert.equal(E.parse('engine','abc'),null);assert.equal(E.parse('engine','0:30'),null);
 assert.equal(E.parse('back','0'),0);assert.equal(E.parse('back','-1'),null);
});
test('goals can be changed, and a clean set in training counts as a result',()=>{
 const a=plan({goals:{chest:12}});put(a,at(1,'Mon'),'pushup',{k:1,t:10,n:3,sets:sets(3,10)});
 assert.equal(E.level(a,'chest',{}).level,0);delete a.goals.chest;assert.equal(E.level(a,'chest',{}).level,1);
 a.log[at(1,'Mon')].ex.pushup.feel='pain';assert.equal(E.level(a,'chest',{}).level,0);
});
test('weight never feeds a level',()=>assert.ok(!E.AREAS.some(x=>/weight/i.test(x.label))));

test('the week: six training days, one rest day, fingers and hard pulling never on back-to-back days',()=>{
 const a=plan(),hard=[];
 for(const d of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){
  const x=E.day(a,at(2,d),{});
  if(d==='Sun'){assert.equal(x.rest,true);continue}
  assert.ok(x.items.length>=4);
  hard.push(x.items.some(i=>i.ex.cls==='fingers'||['assisted','negative','curl','hammer','row','boulder','mileage'].includes(i.id)));
 }
 assert.deepEqual(hard,[false,true,false,true,false,true]);
 const fingers=['Mon','Tue','Wed','Thu','Fri','Sat'].filter(d=>E.day(a,at(2,d),{}).items.some(i=>i.id==='edge'));
 assert.deepEqual(fingers,['Tue','Sat']);
});
test('ramp: week 1 is small, week 3 is full, week 4 is light with checks',()=>{
 const a=plan(),n=(w,d,id)=>E.day(a,at(w,d),{}).items.find(i=>i.id===id)?.n;
 assert.equal(n(1,'Mon','squat'),2);assert.equal(n(2,'Mon','squat'),3);assert.equal(n(2,'Thu','assisted'),2);assert.equal(n(3,'Thu','assisted'),3);assert.equal(n(4,'Mon','squat'),2);
 assert.ok(E.day(a,at(1,'Wed'),{}).items.some(i=>i.id==='tMile'));assert.ok(E.day(a,at(4,'Thu'),{}).items.some(i=>i.id==='tPull'));
 assert.ok(!E.day(a,at(2,'Wed'),{}).items.some(i=>i.kind==='test'));
});
test('a start in the middle of a week still gets a full first week',()=>{
 const a=E.normalize({start:'2026-12-30'});
 assert.equal(E.day(a,'2026-12-29',{}),null);assert.equal(E.day(a,'2026-12-30',{}).week,1);assert.equal(E.day(a,'2027-01-05',{}).week,1);assert.equal(E.day(a,'2027-01-11',{}).week,2);
});

const step=(id,list,extra={})=>{const a=plan();list.forEach(([d,e])=>put(a,d,id,Object.assign({k:0,n:3},e)));return E.target(a,id,extra.on||E.addDays(list[list.length-1][0],3),{})};
test('big muscles go up after one clean session; weight goes up once reps top out',()=>{
 let t=step('squat',[[at(2,'Mon'),{t:8,sets:sets(3,8,25)}]]);assert.equal(t.r,9);assert.equal(t.w,25);
 t=step('squat',[[at(2,'Mon'),{t:8,sets:sets(3,12,25)}]]);assert.equal(t.w,30);assert.equal(t.r,8);
});
test('pulling needs two clean sessions, fingers three',()=>{
 const one=[[at(2,'Tue'),{t:3,sets:sets(3,3)}]],two=[...one,[at(2,'Thu'),{t:3,sets:sets(3,3)}]];
 assert.equal(step('assisted',one).r,3);assert.equal(step('assisted',two).r,4);
 const f=[at(2,'Tue'),at(2,'Sat'),at(3,'Tue')].map(d=>[d,{t:10,sets:sets(3,10)}]);
 assert.equal(step('edge',f.slice(0,2)).k,0);assert.equal(step('edge',f).k,1);
});
test('tough or missed: hold once, ease back the second time',()=>{
 const m=(d,r)=>[d,{t:10,sets:sets(3,r,30)}];
 const base=[at(2,'Mon'),{t:8,sets:sets(3,10,30)}];
 assert.equal(step('squat',[base]).r,11);
 assert.equal(step('squat',[base,m(at(3,'Mon'),7)]).r,11);
 assert.equal(step('squat',[base,m(at(3,'Mon'),7),m(at(3,'Fri'),7)]).r,10);
 assert.equal(step('squat',[[at(2,'Mon'),{t:8,sets:sets(3,8,30),feel:'tough'}]]).r,8);
});
test('pain and long breaks ease back; light weeks change nothing',()=>{
 const good=[at(2,'Mon'),{t:8,sets:sets(3,11,30)}];
 assert.equal(step('squat',[good]).r,12);
 assert.equal(step('squat',[good,[at(3,'Mon'),{t:12,sets:sets(3,12,30),feel:'pain'}]]).r,10);
 assert.equal(step('squat',[good],{on:at(5,'Mon')}).r,11);
 assert.equal(step('squat',[good,[at(3,'Mon'),{t:12,n:2,light:true,sets:sets(2,12,30)}]]).r,12);
});
test('harder versions wait for their body part, and say so',()=>{
 const a=plan();for(let w=2;w<5;w++)put(a,at(w,'Mon'),'jump',{k:0,t:5,n:3,sets:sets(3,5)});
 let t=E.target(a,'jump',at(5,'Mon'),{});assert.equal(t.k,0);assert.match(t.waiting.gate,/Quads level 1/);
 a.results.quads={[at(4,'Fri')]:60};a.results.calves={[at(4,'Fri')]:20};
 t=E.target(a,'jump',at(5,'Mon'),{});assert.equal(t.k,1);
});
test('no pull-ups yet starts on the band; a tested hang sets the finger start but never past a full hang',()=>{
 const a=plan();assert.equal(E.target(a,'assisted',at(1,'Thu'),{pullups:{[START]:0}}).k,0);
 assert.equal(E.target(a,'edge',at(1,'Tue'),{}).k,0);a.results.grip={[START]:20};assert.equal(E.target(a,'edge',at(1,'Tue'),{}).k,2);
});
test('steady weeks need the rest day, and short days count',()=>{
 const a=plan();
 for(const d of ['Mon','Tue','Wed','Thu'])a.log[at(1,d)]={short:true,done:true,ex:{warm:{on:true}}};
 assert.equal(E.week(a,START,{}).steady,false);a.log[at(1,'Sun')]={rest:true};assert.equal(E.week(a,START,{}).steady,true);
 const x=E.awards(a,at(1,'Sun'),{strength:n=>9*n,activity:m=>m},{});assert.ok(x.some(y=>y.base===10));assert.ok(x.some(y=>y.base===15));
 assert.ok(E.day(plan({log:{[at(2,'Thu')]:{short:true}}}),at(2,'Thu'),{}).items.length<=4);
});
test('Daily Grind keeps every item; only the amounts and pull-up mornings follow the plan',()=>{
 const a=plan(),item=key=>({key});
 assert.deepEqual(E.pullDays(a,at(1,'Tue')),['Tue','Sat']);assert.equal(E.pullDays(a,'2027-01-01'),null);
 assert.match(E.grindDetail(a,item('hang'),at(1,'Mon')),/feet on the floor/);assert.match(E.grindDetail(a,item('run'),at(1,'Tue')),/walk/);
 assert.equal(E.grindDetail(a,item('protein'),at(1,'Tue')),null);
 a.grindFrom=E.addDays(START,1);assert.equal(E.pullDays(a,START),null);
});
test('broken or missing saved data does not break a day',()=>{
 for(const bad of [null,[],'x',{start:'soon'},{start:START,log:{x:1,[START]:null},results:{back:{[START]:'?'}}}]){const a=E.normalize(bad);assert.doesNotThrow(()=>{E.day(a,START,{});E.levels(a,{});E.awards(a,START,{strength:()=>1,activity:()=>1},{})})}
});
test('every plan item exists and is wired into the offline app and backups',()=>{
 for(const w of Object.values(E.WEEK)){for(const id of [...w.list,...w.core])assert.ok(E.EX[id],id);assert.ok(w.core.every(x=>w.list.includes(x)))}
 for(const s of E.SPORTS)assert.equal(s.levels.length,5);
 const sw=read('sw.js'),html=read('index.html');
 for(const f of ['athlete-core.js','athlete.js','athlete.css']){assert.ok(sw.includes("'./"+f+"'"));assert.ok(html.includes('./'+f))}
 assert.match(html,/athlete:storage\.athlete\|\|\{\}/);assert.match(html,/athlete:obj\.athlete/);
});
test('the 25-minute version warms up, keeps two sets and never counts short wall time as a miss',()=>{
 const a=plan({log:{[at(3,'Tue')]:{short:true}}}),x=E.day(a,at(3,'Tue'),{});
 assert.equal(x.minutes,25);assert.deepEqual(x.items.map(i=>i.id),['climbwarm','edge','boulder']);assert.equal(x.items[1].n,2);assert.equal(x.items[2].t.r,10);assert.equal(x.items[2].half,true);
 for(const c of ['Mon','Wed','Thu','Fri','Sat'])assert.ok(E.day(plan({log:{[at(3,c)]:{short:true}}}),at(3,c),{}).items.length<=4,c);
 put(a,at(3,'Tue'),'boulder',{k:0,t:10,n:1,light:true,on:true,sets:[{r:10}]});assert.equal(E.target(a,'boulder',at(4,'Tue'),{}).r,20);
});
test('boss dates match the light week when the plan starts mid-week',()=>{
 for(let i=0;i<7;i++){const start=E.addDays('2030-01-07',i),a=E.normalize({start});let d=E.boss(a,'plank',start,{}).wakes;assert.equal(E.isLight(E.weekNo(a,d)),true,start);assert.equal(E.isLight(E.weekNo(a,E.addDays(d,-7))),false,start)}
});
test('bosses wake only in light weeks, one a day, and a miss costs nothing',()=>{
 const a=plan(),t={pullups:{[at(1,'Mon')]:2},plank:{[at(1,'Mon')]:60}};
 for(const b of E.BOSSES){const d=E.day(a,at(4,b.day),t);assert.equal(d.items.filter(i=>i.kind==='test').length,1,b.day);assert.equal(d.items.find(i=>i.kind==='test').bossKey,b.k);assert.ok(d.items.find(i=>i.kind==='test').boss.open);assert.equal(E.boss(a,b.k,at(3,b.day),t).open,false)}
 assert.equal(E.boss(a,'plank',at(2,'Wed'),t).wakes,at(4,'Mon'));
 t.plank[at(4,'Mon')]=50;let x=E.boss(a,'plank',at(4,'Mon'),t);assert.equal(x.won,false);assert.equal(x.record,60);assert.ok(x.hp>0);assert.equal(x.trophies,0);
 t.plank[at(4,'Tue')]=61;x=E.boss(a,'plank',at(4,'Tue'),t);assert.equal(x.won,true);assert.equal(x.hp,0);assert.equal(x.trophies,1);
 t.pullups[at(4,'Thu')]=1;assert.equal(E.level(a,'back',t).best,2);
 assert.equal(E.boss(a,'hang',at(4,'Sat'),t).first,true);
 a.results.engine={[at(1,'Wed')]:900,[at(4,'Wed')]:880};assert.equal(E.boss(a,'engine',at(4,'Wed'),t).won,true);
 const pay=E.awards(a,at(4,'Sun'),{strength:()=>1,activity:()=>1},t).filter(y=>y.base===40);assert.equal(pay.length,1);assert.equal(pay[0].date,at(4,'Wed'));
 assert.equal(E.boss(E.normalize({}),'plank',at(4,'Mon'),t).open,false);
});
test('climb log keeps grades in order, V or the gym’s own, and finds the hardest send',()=>{
 const a=E.normalize({climbs:[{d:'2027-01-05',g:'V1',s:true},{d:'2027-01-05',g:'V3',s:false},{d:'2027-02-20',g:'V2',s:true}]}),s=E.climbStats(a,'2027-02-21');
 assert.equal(s.best,'V2');assert.equal(s.recentTop,'V2');assert.equal(s.beforeTop,'V1');assert.equal(s.rows.find(x=>x.g==='V3').sent,0);
 a.grades=E.parseGrades('easy, medium , hard, easy');assert.deepEqual(a.grades,['easy','medium','hard']);a.climbs.push({d:'2027-02-21',g:'medium',s:true});assert.equal(E.climbStats(a,'2027-02-21').best,'medium');
 assert.equal(E.climbSessions(a,[]),3);
});
