const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../athlete-core.js'),R=A.road,S=require('../schedule-plan.js');
const base='2030-02-02',date=i=>A.addDays(base,i),empty=()=>A.normalize({road:{start:base,log:{}}});
function record(a,i,select=()=>true){
 const d=date(i),p=R.day(a,d);
 for(const x of p.items.filter(select)){
  R.setCount(a.road,d,x,x.n,p.light);
  a.road.log[d].ex[x.id].feel='clean';
 }
}
test('no calendar-only progression and no target on easy weeks, recovery or completion',()=>{
 const a=empty();
 for(let i=0;i<91;i++){
  const d=date(i),p=R.day(a,d);
  if(p.rest||p.light)assert.equal(p.target,null);
  assert.equal(p.target?.offsets,undefined);
  assert.notEqual(p.target?.name,'Tempo pulls');
 }
 assert.equal(R.day(a,base).target.goal,'4 steady rounds');
 assert.equal(R.day(a,date(2)).target.goal,'2 × 4');
 record(a,0);assert.equal(R.day(a,base).target,null);
 a.road.log[date(2)]={pain:true};assert.equal(R.day(a,date(2)).target,null);
 assert.equal(R.day(a,date(3)).target,null);
 a.road.log[date(3)]={cleared:true};assert.equal(R.day(a,date(3)).target,null);
});
test('tempo and fast feet are possible, gated and contained in the actual scheduled work',()=>{
 const a=empty();let windows=0,tempo=0;
 for(let i=0;i<91;i++){
  const d=date(i),p=R.day(a,d);
  if(p.target?.offsets){
   const it=p.items[1],[j,w]=R.runSeconds[it.level];
   assert.ok(p.week>=5&&!p.light&&p.day%7===4&&it.level>=4);
   assert.equal(p.target.offsets.length,2);
   for(const sec of p.target.offsets){
    assert.ok(sec+10<=it.n*(j+w));
    assert.ok(sec%(j+w)+10<=j);
   }
   assert.ok(p.target.offsets[1]-p.target.offsets[0]>=120);
   windows++;
  }
  if(p.target?.name==='Tempo pulls'){
   assert.ok(p.week>=3&&!p.light&&!p.check);
   assert.equal(p.target.goal,p.items.find(x=>x.id==='pull').dose);tempo++;
  }
  record(a,i);
 }
 assert.ok(windows>0&&tempo>0);
});
test('tough effort, missed warm-up readiness records or backing off suppress advanced cues',()=>{
 const a=empty();for(let i=0;i<38;i++)record(a,i);
 assert.ok(R.day(a,date(38)).target.offsets);
 a.road.log[date(37)].ex.pull.feel='hard';
 assert.ok(!R.day(a,date(38)).target?.offsets);
 a.road.log[date(37)].ex.pull.feel='clean';a.road.log[date(38)]={easier:{run:true}};
 assert.ok(!R.day(a,date(38)).target);
 delete a.road.log[date(38)];delete a.road.log[date(35)];
 assert.ok(!R.day(a,date(38)).target?.offsets);
});
test('quiet step target reads past recorded score, does not treat empty as zero and caps at 10',()=>{
 const a=empty();record(a,4);const slab=a.road.log[date(4)].ex.slab;
 for(const [entry,n] of [['',8],['5',6],['0',1],['9',10],['10',10]]){
  slab.load=entry;assert.equal(R.day(a,date(11)).target.goal,n+' / 10');
 }
});
test('rest review only offers today’s unfinished Road workout, no write on open',()=>{
 const a=empty(),before=JSON.stringify(a);
 for(const [d,t,s] of [[date(-1),date(-1),'inactive'],[base,base,'offer'],[date(1),date(1),'rest'],[date(2),base,'date'],[base,date(2),'date'],['','', 'date'],[date(91),date(91),'inactive']]){
  assert.equal(R.restStatus(a,d,t),s);
 }
 assert.equal(JSON.stringify(a),before);
 record(a,0);assert.equal(R.restStatus(a,base,base),'complete');
 a.road.paused=true;assert.equal(R.restStatus(a,base,base),'inactive');
});
test('opting out mid-session preserves earned XP, no duplicate schedule row; pain still prevents loading',()=>{
 const rules={strength:n=>n,activity:n=>n};
 for(const [i,id] of [[0,'run'],[2,'pull'],[4,'wall']]){
  const a=empty(),d=date(i),p=R.day(a,d),it=p.items.find(x=>x.id===id);
  R.setCount(a.road,d,it,1,p.light);
  const rec=a.road.log[d], points=()=>A.awards(a,d,rules,{}),before=points();
  assert.ok(before.length);
  rec.restInstead=true;
  assert.equal(R.restStatus(a,d,d),'rest');
  assert.deepEqual(points(),before);
  const rows=S.rows({plan:R.day(a,d)}).filter(x=>['session','primer'].includes(x.plan));
  assert.equal(rows.length,1);assert.ok(rows[0].rest&&!rows[0].done);
  delete rec.restInstead;assert.deepEqual(points(),before);
  rec.pain=true;assert.deepEqual(points(),before);
  assert.ok(R.hold(a,date(i+1)));assert.equal(R.day(a,date(i+1)).items.length,0);
 }
});
