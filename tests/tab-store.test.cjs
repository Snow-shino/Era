const test=require('node:test'),assert=require('node:assert/strict');
const {create,merge,Conflict}=require('../tab-store.js');
function fixture(initial={}) {
 let raw=JSON.stringify(initial);
 const client=()=>{const store=create('test',()=>raw,(k,s)=>{raw=s}),s=store.load();return {
  s,save:()=>store.refresh(s,true),refresh:()=>store.refresh(s),adopt:store.adopt,current:store.current
 }};
 return {client,disk:()=>JSON.parse(raw),change:x=>{raw=x}};
}
test('a stale quick log preserves newer Road sets even without a storage event',()=>{
 const {client,disk}=fixture({athlete:{road:{log:{}}},sleep:{},energy:{}});
 const a=client(),b=client(),sleepRef=a.s.sleep;
 b.s.athlete.road.log.d={ex:{pull:{count:1}}};b.save();
 a.s.sleep.d=421/60;a.s.energy.d=2;a.save();
 assert.equal(disk().athlete.road.log.d.ex.pull.count,1);
 assert.equal(a.s.sleep,sleepRef);
 b.refresh();assert.equal(b.s.energy.d,2);assert.equal(b.s.sleep.d,421/60);
 assert.deepEqual(a.s,b.s);
});
test('separate edits in one newly created record survive; delayed events read latest',()=>{
 const {client,disk}=fixture(),a=client(),b=client();
 a.s.day={ex:{warm:{count:1}}};b.s.day={ex:{run:{count:2}}};a.save();b.save();
 assert.deepEqual(disk(),{day:{ex:{warm:{count:1},run:{count:2}}}});
 assert.equal(a.refresh(),true);assert.equal(a.refresh(),false);
 assert.deepEqual(a.s,b.s);
});
test('a stale tab cannot resurrect deleted entries or clear another tab’s meals',()=>{
 const {client,disk}=fixture({athlete:{climbs:[{g:'V0'}]},nutrition:{d:{entries:[]}},sleep:{d:8}}),a=client(),b=client();
 b.s.athlete.climbs=[];b.s.nutrition.d.entries.push({kcal:10});b.save();
 delete a.s.sleep.d;a.save();assert.deepEqual(disk(),{athlete:{climbs:[]},nutrition:{d:{entries:[{kcal:10}]}},sleep:{}});
});
test('reject conflicting fields, arrays and delete vs edit without a partial write',()=>{
 const {client,disk}=fixture({sleep:{d:6}}),a=client(),b=client();
 a.s.sleep.d=8;a.save();b.s.sleep.d=7;b.s.energy=2;assert.throws(b.save,Conflict);
 assert.deepEqual(disk(),{sleep:{d:8}});
 assert.throws(()=>merge(['a'],['b'],['c']),Conflict);
 assert.throws(()=>merge({k:{n:1}},{},{k:{n:2}}),Conflict);
});
test('reviewed imports establish a new baseline and stale tabs cannot restore cleared storage',()=>{
 const {client,disk,change}=fixture(),a=client();const packet=JSON.stringify({climbs:[1]});
 change(packet);a.s.climbs=[1];a.adopt(packet);a.s.climbs.push(2);a.save();
 assert.deepEqual(disk().climbs,[1,2]);change(null);
 assert.equal(a.current(),false);assert.throws(a.save,Conflict);assert.equal(disk(),null);
});
test('corrupt and unavailable storage never silently replaces saved records',()=>{
 const store=create('test',()=>'{invalid',()=>assert.fail('unexpected write'));
 assert.throws(store.load);assert.throws(()=>store.refresh({},true),Conflict);
});
