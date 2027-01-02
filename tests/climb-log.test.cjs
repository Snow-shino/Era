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
const groups={p:['grip','back'],s:['biceps','core','shoulders']};
const rules={secondaryShare:.5,activityCap:45};
const score=(rows,paid={})=>C.awards(rows,d,paid,groups,rules);
test('imports pay directly from saved ticks without needing duration, gym points or a plan',()=>{
 const rows=C.parse(h,d).entries;
 const before=JSON.stringify(rows);
 const x=score(rows);
 assert.deepEqual(x,[{date:d,credit:{grip:14,back:14,biceps:7,core:7,shoulders:7},total:49}]);
 assert.deepEqual(x,score(rows));assert.equal(JSON.stringify(rows),before);
 assert.deepEqual(score(rows.map(r=>({...r,points:9999}))),x);
 assert.deepEqual(score([]),[]);
});
test('only saved imports earn these points; no early or duplicate wall credit',()=>{
 const xs=C.parse(h,d).entries;
 assert.deepEqual(score([{d,g:'V1',s:true}, {...xs[0],d:'2031-07-03'},{...xs[0],d:'2030-02-30'}]),[]);
 assert.equal(score(xs,{[d]:{grip:24,back:24,biceps:12,core:12,shoulders:12}})[0].total,0);
 assert.equal(score(xs,{[d]:{grip:8,back:8,biceps:4,core:4,shoulders:4}})[0].total,21);
 assert.equal(score(xs,{[d]:{back:100}})[0].total,35);
});
test('climb XP uses the daily activity cap, copies across backups and is reversible',()=>{
 const x=C.parse(h,d).entries[0];
 const list=Array.from({length:20},()=>({...x}));
 const saved=JSON.parse(JSON.stringify(list));
 assert.equal(score(saved)[0].credit.grip,45);
 assert.equal(score(saved)[0].credit.biceps,23);
 assert.equal(score(saved.slice(0,2))[0].total,28);
 assert.equal(score(saved.slice(0,1))[0].total,14);
});
