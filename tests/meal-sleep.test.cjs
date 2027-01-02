const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../coach-core.js'),M=require('../meal-log.js');
const d='2030-05-03',packet=(...rows)=>'#meals='+d+rows.map(row=>'&item='+encodeURIComponent(row.join('|'))).join('');
test('sleep is minute-precise including old quarter-hour entries and short nights',()=>{
 for(let i=1;i<=960;i++){
  const [h,m]=C.sleepParts(i/60);assert.equal(C.sleepHours(h,m),i/60);
 }
 assert.equal(C.sleepText(8.75),'8h 45m');
 assert.equal(C.sleepText(C.sleepHours('7','03')),'7h 03m');
 assert.equal(C.sleepText(C.sleepHours('','4')),'0h 04m');
 assert.equal(C.sleepHours('7',''),7);assert.equal(C.sleepHours('',''),null);
 for(const a of [['0','0'],['7.5',''],['-1','0'],['16','01'],['7','60'],['1e1','0']])assert.ok(Number.isNaN(C.sleepHours(...a)));
});
test('meal cards retain unknown vs zero and avoid a second write for the same daily item',()=>{
 const p=M.parse(packet(['a','Small wrap','E',405,17,43,18],['b','Fruit + milk','L',190,12,22,6,2,60,0]),d);
 const x=M.totals(p.entries);assert.equal(x.protein,29);assert.equal(x.kcal,595);assert.ok(x.approx);
 assert.equal(x.addedSugar,0);assert.ok(x.partial.addedSugar);assert.equal(x.sodium,60);assert.equal(p.entries[1].label,'Fruit + milk');
 assert.deepEqual(M.fresh(p.entries,p.entries),[]);assert.deepEqual(M.fresh(p.entries.slice(0,1),p.entries),p.entries.slice(1));
 assert.equal(M.totals([{water:8,protein:0},{protein:12}]).count,1);
 assert.equal(M.totals([{water:8,protein:0},{protein:12}]).kcal,null);
});
test('reject invalid dates, invalid units, duplicate ids and future imports',()=>{
 const row=['a','test','E',120,4];
 for(const hash of [packet(row,row),packet(row).replace(d,'2030-02-30'),packet(row).replace(d,'2031-01-01'),packet(['_a','test','L','NaN',2]),packet(['a','test','L',-1,2]),packet(['a','test','L',120,900])])assert.throws(()=>M.parse(hash,d));
 assert.equal(M.parse('#schedule',d),null);
});
