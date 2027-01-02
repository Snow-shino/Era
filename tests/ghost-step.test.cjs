const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../athlete-core.js'), G=require('../ghost-step.js'), S=require('../schedule-plan.js');
const start='2030-03-02', date=d=>A.addDays(start,d);
const state=()=>A.normalize({road:{start,log:{}},climbs:[{d:start,g:'V2',s:true}]});
test('seven arcs read the same local dates, including DST; no new workload, XP or progress writes',()=>{
 const a=state(), copy=JSON.stringify(a),map=new Map(),shapes=new Set();
 for(let i=0;i<91;i++){
  const p=A.day(a,date(i)), old=JSON.stringify(p), rows=S.rows({plan:p});
  const m=G.mission(p);map.set(m.name,(map.get(m.name)||0)+1);
  assert.ok(m.hint);assert.equal(m.arc,Math.floor(i/14));
  if(p.rest){assert.equal(m.next,undefined);assert.equal(m.option,undefined)}
  else assert.equal(m.next,p.items[0]);
  if(p.light)assert.equal(m.option,undefined);
  assert.deepEqual(S.rows({plan:p}),rows);assert.equal(JSON.stringify(p),old);
  const pattern=G.pattern(p.day);assert.ok(pattern.every(x=>x>=0&&x<=3));shapes.add(pattern.join(''));
 }
 assert.equal(shapes.size,91);assert.deepEqual([...map.values()],[14,14,14,14,14,14,7]);assert.equal(JSON.stringify(a),copy);
 assert.equal(G.mission(null),null);assert.equal(G.mission({road:false}),null);
});
test('partial sets, early finish, opt-out and recovery override arc suggestions',()=>{
 const a=state(),d=date(16),day=()=>A.day(a,d),m=()=>G.mission(day());
 assert.equal(m().option,undefined,'no prior workout: cautious return');
 const dayBefore=date(13),pull=A.day(a,dayBefore).items.find(x=>x.id==='pull');
 A.road.setCount(a.road,dayBefore,pull,pull.n,false);
 assert.match(m().option,/bottles/);
 const mark=it=>A.road.setCount(a.road,d,it,1,false);
 mark(day().items[0]);mark(day().items[1]);assert.equal(m().next.id,'spring');
 a.road.log[d].done=true;assert.equal(m().next,null);assert.equal(m().option,undefined);
 for(const x of [{restInstead:true},{pain:true}]){
  a.road.log[d]=x;assert.equal(m().hold,true);assert.equal(m().next,undefined);assert.equal(m().option,undefined);
 }
 assert.equal(G.mission(A.day(a,date(17))).hold,true);
 a.road.log[date(17)]={cleared:true};
 assert.equal(G.mission(A.day(a,date(17))).option,undefined);
 a.road.paused=true;assert.equal(G.mission(A.day(a,date(18))),null);
});
test('no unearned strict test or personal date assumptions, no bonus session on sports day',()=>{
 const a=state(), d=A.day(a,date(8));
 assert.ok(d.rest);assert.equal(G.mission(d).next,undefined);
 assert.match(G.mission(A.day(a,date(13))).hint,/No max/);
 assert.equal(G.mission(A.day(a,start)).next.id,'walk');
 assert.equal(G.mission(A.day(a,date(2))).next.id,'warm');
 assert.equal(G.mission(A.day(a,date(4))).next.id,'warm');
});
test('static bundle supports cold + cached startup in version order',()=>{
 const fs=require('node:fs'),read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
 const app=read('index.html'),sw=read('sw.js');
 for(const name of ['ghost-step.js','ghost-step.css','road-ui.js']){
  const entry=app.match(new RegExp('[.]/'+name+'[?]v=[0-9.]+'))[0];assert.ok(sw.includes(entry));
 }
 assert.ok(app.indexOf('./ghost-step.js')<app.indexOf('./road-ui.js'));
});
