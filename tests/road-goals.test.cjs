const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=require('../athlete-core.js'), read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const start='2030-02-02',prior=A.addDays(start,-1);

// Capture the actual Goals renderer's panels and labels without a browser dependency.
function goals(a,today){
 const fields=[],node=()=>({style:{},dataset:{},before(){},after(){},append(){},replaceChildren(){},addEventListener(){}});
 const window={addEventListener(){}},document={createElement:node,querySelector:node,body:{classList:{toggle(){}}}};
 const make=(tag,props={})=>{fields.push(props);return node()};
 vm.runInNewContext(read('athlete.js'),{
  EraAthlete:A,window,document,make,storage:{athlete:a},$:id=>id==='challengeCard'?null:node(),
  render(){},selected:'Sat',week:null,dateFor:()=>today,iso:()=>today
 });
 fields.length=0;
 window.eraRenderGoals();
 return fields.flatMap(({id,text})=>[id,text]).filter(Boolean);
}

test('older levels cannot unlock extra training on Road, chosen rest, or a continuing hold',()=>{
 const a=A.normalize({results:{engine:{[prior]:720},back:{[prior]:3}},road:{start,log:{}}});
 const lv=A.levels(a,{});assert.equal(lv.engine.level,1);assert.equal(lv.back.level,1);
 assert.equal(A.day(a,start,{}).target.goal,'4 steady rounds');
 function check(d){
  const before=JSON.stringify(a),ui=goals(a,d);
  for(const id of ['goalsFirst','goalsSports','goalsClimbs'])assert.ok(ui.includes(id));
  for(const label of ['goalsLater','goalsBosses','Hill sprints','Big-hold dynos in every climbing session'])assert.ok(!ui.includes(label));
  assert.equal(JSON.stringify(a),before);
 }
 check(start);
 a.road.log[start]={restInstead:true};check(start);
 a.road.paused=true;
 const old=goals(a,start);
 assert.ok(old.includes('Hill sprints')&&old.includes('goalsLater')&&!old.includes('Open'));
 a.road.log[start]={pain:true};check(start);check(A.addDays(start,91));
 a.road.log[A.addDays(start,92)]={cleared:true};
 assert.ok(goals(a,A.addDays(start,92)).includes('goalsLater'));
});

test('the Goals renderer is versioned and available offline',()=>{
 const app=read('index.html'),entry=app.match(/src="(\.\/athlete\.js\?v=[\d.]+)"/)[1];
 assert.ok(read('sw.js').includes("'"+entry+"'"));
});
