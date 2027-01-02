/* Era v1.30 — missed-workout pot: rules only, no screen code. The money is pretend: Era counts misses and nothing else.
   storage.pot {on,cents,start,end,fund (id of a savings goal),off:{date:'hurt'|'fix'},past:[]} */
const EraPot=(()=>{
 const E=typeof EraAthlete!=='undefined'?EraAthlete:require('./athlete-core.js');
 const {addDays,isDate}=E,obj=v=>v&&typeof v==='object'&&!Array.isArray(v),MAX=100000;
 function normalize(p){
  p=obj(p)?p:{};
  if(!Number.isSafeInteger(p.cents)||p.cents<1||p.cents>MAX)p.cents=2000;
  if(!obj(p.off))p.off={};for(const d of Object.keys(p.off))if(!isDate(d))delete p.off[d];
  p.past=(Array.isArray(p.past)?p.past:[]).filter(obj);
  p.on=p.on===true&&isDate(p.start)&&isDate(p.end)&&p.start<=p.end;
  return p;
 }
 /* Three calendar months. In the last week of a month it starts on the 1st, otherwise tomorrow. */
 function suggest(today){
  const [y,m]=today.split('-').map(Number),last=new Date(y,m,0).getDate(),near=last-Number(today.slice(8))<7;
  const start=near?E.iso(new Date(y,m,1,12)):addDays(today,1),[sy,sm]=start.split('-').map(Number);
  return {start,end:E.iso(new Date(sy,sm+2,0,12))};
 }
 /* Was anything logged on the training side that day? The morning list alone is not the session. */
 function trained(s,d){
  if(E.road.trained(s.athlete?.road?.log?.[d]))return true;
  const r=s.athlete?.log?.[d];
  if(r&&(r.done===true||Object.values(r.ex||{}).some(e=>e&&(e.on===true||e.v!=null||(e.sets||[]).some(Boolean)))))return true;
  if((s.athlete?.climbs||[]).some(c=>c?.d===d))return true;
  if((Array.isArray(s.custom)?s.custom:[]).some(c=>c?.date===d))return true;
  const o=s.sessions?.[d];return !!o&&(o.complete===true||Object.values(o.done||{}).some(Boolean));
 }
 const planned=(s,d)=>E.road.active(s.athlete,d)?!E.road.day(s.athlete,d,s.tests).rest:E.active(s.athlete,d)&&!E.WEEK[E.code(d)].rest;
 /* Days that are over, had a session planned, and have nothing logged. Worked out fresh each time, so a late log clears a miss. */
 function misses(p,s,today){
  p=normalize(p);const out=[];if(!p.on)return out;
  for(let d=p.start;d<=p.end&&d<today;d=addDays(d,1))if(planned(s,d)&&!trained(s,d)&&!p.off[d])out.push(d);
  return out;
 }
 const goalOf=(p,s)=>(Array.isArray(s.funds)?s.funds:[]).find(f=>f&&f.id&&f.id===p.fund)||null;
 function state(p,s,today){
  p=normalize(p);const days=misses(p,s,today),goal=goalOf(p,s),pot=days.length*p.cents,real=goal?Math.max(0,(goal.log||[]).reduce((n,x)=>n+x.c,0)):0,target=goal?.target||0;
  const a=target?Math.min(100,real/target*100):0;
  return {days,pot,real,target,name:goal?.name||'',bar:{real:a,pretend:target?Math.min(100-a,pot/target*100):0},over:p.on&&today>p.end,before:p.on&&today<p.start,
   today:p.on&&today>=p.start&&today<=p.end&&planned(s,today)?(trained(s,today)?'done':p.off[today]?'off':'open'):null};
 }
 return {normalize,suggest,trained,planned,misses,state,goalOf};
})();
if(typeof module!=='undefined')module.exports=EraPot;
