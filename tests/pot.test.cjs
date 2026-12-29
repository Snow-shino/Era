// Missed-workout pot. Made-up dates and amounts only.
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../pot-core.js'),L=require('../life-core.js'),E=require('../athlete-core.js');
// 2030-03-04 is a Monday; the plan runs from January.
const pot=o=>Object.assign({id:'p1',on:true,cents:2000,start:'2030-03-04',end:'2030-05-31',fund:'f1'},o),s=o=>Object.assign({athlete:E.normalize({start:'2030-01-07',log:{}})},o),log=(...d)=>E.normalize({start:'2030-01-07',log:Object.fromEntries(d.map(x=>[x,{ex:{curl:{sets:[{r:8,w:10}]}}}]))});
test('a miss is a planned day that is over with nothing logged; today is never one',()=>{
 assert.deepEqual(P.misses(pot(),s({athlete:log('2030-03-05')}),'2030-03-07'),['2030-03-04','2030-03-06']);
 assert.equal(P.state(pot(),s({athlete:log('2030-03-05')}),'2030-03-07').pot,4000);
});
test('rest days never count, and nothing counts before the pot or the plan starts',()=>{
 const m=P.misses(pot(),s(),'2030-03-18');assert.ok(!m.includes('2030-03-10')&&!m.includes('2030-03-17'));assert.equal(m.length,12);
 assert.equal(P.misses(pot({start:'2030-03-07'}),s(),'2030-03-07').length,0);
 assert.equal(P.misses(pot(),s({athlete:E.normalize({start:'2030-03-11'})}),'2030-03-12').length,1);
 assert.equal(P.misses(pot(),s({athlete:E.normalize({})}),'2030-03-18').length,0);
});
test('a short session, a climb, a rest-of-app workout or a late log all clear the day',()=>{
 const d='2030-03-04',t='2030-03-05',a=x=>E.normalize(Object.assign({start:'2030-01-07',log:{}},x));
 for(const x of [{athlete:a({log:{[d]:{short:true,ex:{climbwarm:{on:true}}}}})},{athlete:a({log:{[d]:{done:true,ex:{}}}})},{athlete:a({climbs:[{d,g:'V1',s:false}]})},{custom:[{date:d}]}])assert.equal(P.misses(pot(),s(x),t).length,0);
 assert.equal(P.misses(pot(),s({grind:{[d]:{done:{plank:true}}}}),t).length,1);
});
test('hurt or sick days and corrections come off, and can go back on',()=>{
 const p=pot({off:{'2030-03-04':'hurt'}});assert.equal(P.misses(p,s(),'2030-03-05').length,0);delete p.off['2030-03-04'];assert.equal(P.misses(p,s(),'2030-03-05').length,1);
 assert.equal(P.state(pot({off:{'2030-03-05':'hurt'}}),s(),'2030-03-05').today,'off');
});
test('pretend money and real savings share the bar but never mix',()=>{
 const f={id:'f1',name:'Goal',target:50000,log:[{d:'2030-03-06',c:10000}]},x=P.state(pot({fund:'f1'}),s({funds:[f]}),'2030-03-07');
 assert.equal(x.pot,6000);assert.equal(x.real,10000);assert.equal(x.target,50000);assert.deepEqual(x.bar,{real:20,pretend:12});assert.equal(L.saved(f),10000);assert.equal(f.log.length,1);
 const full=P.state(pot({fund:'f1',cents:100000}),s({funds:[f]}),'2030-03-07');assert.equal(full.bar.real+full.bar.pretend,100);assert.equal(P.state(pot({fund:'gone'}),s({funds:[f]}),'2030-03-07').target,0);
});
test('it stops at the last day',()=>{const x=P.state(pot({end:'2030-03-05'}),s(),'2030-04-01');assert.equal(x.over,true);assert.equal(x.days.length,2)});
test('suggested dates cover three calendar months',()=>{
 assert.deepEqual(P.suggest('2030-12-29'),{start:'2031-01-01',end:'2031-03-31'});assert.deepEqual(P.suggest('2030-03-05'),{start:'2030-03-06',end:'2030-05-31'});
});
test('off by default, and damaged records are repaired',()=>{
 assert.equal(P.normalize(undefined).on,false);for(const b of [null,[],'x',{on:true},{on:true,start:'x',end:5},{cents:-4,off:[],past:5}]){const p=P.normalize(b);assert.equal(p.on,false);assert.doesNotThrow(()=>P.state(p,{},'2030-03-05'))}
});
