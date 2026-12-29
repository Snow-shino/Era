/* Era v1.28 — small daily promises, creatine and savings goals. Rules only, no screen code.
   A blank day is just blank: nothing here ever takes points away. */
const EraLife=(()=>{
 const E=typeof EraAthlete!=='undefined'?EraAthlete:require('./athlete-core.js');
 const {addDays,isDate}=E,obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const XP={promise:5,all:5,week:20,save:5},PER_LEVEL=100;
 const DEFAULTS=[['coffee','No coffee out'],['money','Stayed inside my spending limits'],['plan','Stuck to my plan today']];
 function normalize(s){
  if(!obj(s.habits))s.habits={};if(!obj(s.habits.creatine))s.habits.creatine={};
  if(!obj(s.promises))s.promises={};const p=s.promises;
  if(!Array.isArray(p.list))p.list=DEFAULTS.map(([id,name])=>({id,name}));
  p.list=p.list.filter(x=>obj(x)&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.trim());
  if(!obj(p.kept))p.kept={};for(const d of Object.keys(p.kept))if(!isDate(d)||!obj(p.kept[d]))delete p.kept[d];
  s.funds=(Array.isArray(s.funds)?s.funds:[]).filter(f=>obj(f)&&Number.isSafeInteger(f.target)&&f.target>0).map(f=>{f.name=String(f.name||'Savings goal');f.log=(Array.isArray(f.log)?f.log:[]).filter(x=>obj(x)&&isDate(x.d)&&Number.isSafeInteger(x.c));return f});
  return s;
 }
 const open=p=>p.list.filter(x=>!x.off);
 const keptOn=(p,d)=>Object.entries(p.kept[d]||{}).filter(([k,v])=>v&&k!=='_all');
 /* Finished weeks of Monthly Reset where every limit that was set also has a number spent, and none is over. */
 function moneyWeeks(planner,today){
  const out=[];if(!obj(planner?.months))return out;
  for(const [key,m] of Object.entries(planner.months)){
   if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)||!obj(m))continue;const [y,mo]=key.split('-').map(Number),n=new Date(y,mo,0).getDate();
   for(const [i,w] of Object.entries(m.weeks||{})){
    const a=Number(i)*7+1,b=Math.min(a+6,n),end=key+'-'+String(b).padStart(2,'0');if(!(a<=n)||end>=today)continue;
    const set=Object.entries(m.limits||{}).filter(([,v])=>Number.isSafeInteger(v));
    if(set.length&&set.every(([k,v])=>Number.isSafeInteger(w?.spent?.[k])&&w.spent[k]<=Math.round(v*(b-a+1)/7)))out.push(end);
   }
  }
  return out;
 }
 const saved=f=>f.log.reduce((n,x)=>n+x.c,0);
 function score(s,today){
  normalize(s);const p=s.promises;let xp=0;
  for(const d of Object.keys(p.kept)){if(d>today)continue;const n=keptOn(p,d).length;xp+=n*XP.promise;if(p.kept[d]._all)xp+=XP.all}
  const weeks=moneyWeeks(s.resetPlanner,today).length;xp+=weeks*XP.week;
  const saveDays=new Set(s.funds.flatMap(f=>f.log.filter(x=>x.c>0&&x.d<=today).map(x=>x.d))).size;xp+=saveDays*XP.save;
  return {xp,level:Math.floor(xp/PER_LEVEL),into:xp%PER_LEVEL,per:PER_LEVEL,weeks,saveDays};
 }
 function toggle(s,d,id){
  normalize(s);const p=s.promises,k=p.kept[d]||(p.kept[d]={});if(k[id])delete k[id];else k[id]=true;
  const o=open(p);if(o.length>=2&&o.every(x=>k[x.id]))k._all=true;else delete k._all;
  if(!Object.keys(k).length)delete p.kept[d];
 }
 const last=(today,n)=>Array.from({length:n},(_,i)=>addDays(today,i-n+1));
 const count=(p,id,today,n=7)=>last(today,n).filter(d=>p.kept[d]?.[id]).length;
 /* Today doesn't break a streak until it is over. */
 function creatine(s,today){
  normalize(s);const c=s.habits.creatine;let n=0,d=c[today]?today:addDays(today,-1);while(c[d]){n++;d=addDays(d,-1)}
  const all=Object.keys(c).filter(k=>isDate(k)&&c[k]).sort();let since=all[all.length-1]||null;
  for(let i=all.length-1;i>0;i--){if((new Date(all[i])-new Date(all[i-1]))/864e5>28)break;since=all[i-1]}
  return {today:!!c[today],streak:n,since,week:last(today,7).filter(k=>c[k]).length};
 }
 return {XP,DEFAULTS,normalize,open,score,toggle,count,creatine,moneyWeeks,saved};
})();
if(typeof module!=='undefined')module.exports=EraLife;
