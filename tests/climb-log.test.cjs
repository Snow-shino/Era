const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../climb-log.js'),E=require('../athlete-core.js');
const d='2031-07-02',h='#climbs='+d+'.Bfg10.3fb70.3rb70.4ax';
test('a climb preview preserves flashes, repeats and unknown points',()=>{
 const x=C.parse(h,d);assert.equal(x.d,d);assert.equal(x.entries.length,4);
 assert.deepEqual(C.summary(x.entries),{sent:3,best:'V3',flashes:2,repeats:1,points:null});
 assert.equal(C.summary(x.entries.slice(0,3)).points,150);
 assert.equal(C.summary(x.entries.slice(0,1)).best,'VB');
});
test('one dated workout, no invented time and no change to the next day',()=>{
 const a=E.normalize({road:{start:E.addDays(d,1),log:{}}});
 assert.equal(C.status({athlete:a},d),'new');
 a.climbs=C.parse(h,d).entries;assert.equal(C.status({athlete:a},d),'saved');
 assert.equal(C.imported(a,d).length,4);assert.equal(E.climbSessions(a,[]),1);
 assert.equal(E.climbStats(a,d).recent,3);assert.equal(E.day(a,a.road.start).count,0);
 assert.ok(a.climbs.every(x=>!('minutes' in x)));
});
test('avoid overlaps and reject future dates or malformed workout data',()=>{
 assert.equal(C.status({custom:[{date:d,type:'climb'}]},d),'overlap');
 assert.equal(C.status({athlete:{climbs:[{d,g:'V1',s:true}]}},d),'overlap');
 assert.equal(C.parse('#schedule',d),null);
 for(const x of ['#climbs='+d,h+'.20fx',h.replace(d,'2031-02-29'),h+'.<tag>',h.replace(d,'2031-07-03')])assert.throws(()=>C.parse(x,d));
});
