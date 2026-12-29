// The training plan on the Schedule tab. Made-up numbers only.
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../schedule-plan.js');
const x=o=>Object.assign({weekday:1,plan:{title:'Climb',minutes:75,count:0,total:8,done:false},grind:{n:10,done:0,move:'14 min easy walk'},creatine:false,logLeft:['steps'],logStarted:false,review:'none',times:null},o);
const get=(r,k)=>r.find(z=>z.plan===k);
test('a training day has the morning, creatine, the session and the evening log in time order',()=>{
 const r=S.rows(x());assert.deepEqual(r.map(z=>z.plan),['grind','creatine','session','log']);assert.ok(r.every((z,i)=>!i||z.start>=r[i-1].start));assert.equal(get(r,'session').title,'Climb');
});
test('rows follow the live plan: short day, light week, progress and done',()=>{
 const s=p=>get(S.rows(x({plan:Object.assign({title:'Climb',minutes:75,count:0,total:8,done:false},p)})),'session');
 assert.match(s({short:true,minutes:25}).note,/25-minute/);assert.equal(s({short:true,minutes:25}).duration,25);assert.match(s({light:true}).note,/Light week/);assert.match(s({count:3}).note,/3 of 8/);assert.equal(s({done:true}).done,true);
});
test('Sunday is a rest day at the weekend time, with no morning list',()=>{
 const r=S.rows(x({weekday:6,plan:{rest:true,done:false},grind:{n:0,done:0},review:'wait'}));
 assert.deepEqual(r.map(z=>z.plan),['creatine','session','log','review']);assert.equal(get(r,'session').title,'Rest day');assert.equal(get(r,'session').start,S.DEFAULTS.weekend);
});
test('before the comeback plan starts, the older plan shows',()=>{
 const r=get(S.rows(x({plan:null,old:{title:'Old day',minutes:60,done:true}})),'session');assert.equal(r.title,'Old day');assert.equal(r.done,true);
});
test('times can be changed and rows hidden; bad values fall back',()=>{
 const r=S.rows(x({times:{weekday:900,morning:'x',evening:5000,off:['creatine','nope']}}));
 assert.equal(get(r,'session').start,900);assert.equal(get(r,'grind').start,S.DEFAULTS.morning);assert.equal(get(r,'log').start,S.DEFAULTS.evening);assert.equal(get(r,'creatine'),undefined);
 for(const bad of [null,[],'x',{off:'x'}])assert.doesNotThrow(()=>S.rows(x({times:bad})));
});
test('a late evening never runs past midnight',()=>{const r=S.rows(x({review:'ready',times:{evening:1439}}));assert.ok(r.every(z=>z.start<1440))});
