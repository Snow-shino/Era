/* Era v1.29 — puts the training plan on the Schedule tab by itself.
   Nothing is copied: the rows are worked out from the live plan each time, so a short day, a light week or a new start date shows at once.
   Data: storage.planTimes {morning,weekday,weekend,evening (minutes after midnight), off:[ids]} (in backups). */
const EraSchedule=(()=>{
 const DEFAULTS={morning:390,weekday:1020,weekend:720,evening:1230};
 const NAMES={grind:'Morning activation',creatine:'Creatine',session:'Training and rest day',log:'Evening log',review:'Coach review'};
 const valid=m=>Number.isInteger(m)&&m>=0&&m<1440;
 function times(t){
  t=t&&typeof t==='object'&&!Array.isArray(t)?t:{};const o={off:Array.isArray(t.off)?t.off.filter(k=>NAMES[k]):[]};
  for(const k of Object.keys(DEFAULTS))o[k]=valid(t[k])?t[k]:DEFAULTS[k];
  return o;
 }
 /* x: {weekday 0-6 from Monday, plan, old:{title,minutes,done}, grind:{n,done,move}, creatine, logLeft, logStarted, review:'none'|'wait'|'ready'|'seen', times} */
 function rows(x){
  const t=times(x.times),out=[],late=m=>Math.min(1435,m),add=(k,start,duration,title,note,done,extra)=>{if(!t.off.includes(k))out.push(Object.assign({id:'plan-'+k,plan:k,start,duration,title,note,done:!!done},extra))};
  if(x.grind?.n)add('grind',t.morning,40,NAMES.grind,x.grind.done>=x.grind.n?'All '+x.grind.n+' done':(x.grind.done?x.grind.done+' of '+x.grind.n+' done':x.grind.n+' items')+(x.grind.move?' · '+x.grind.move:''),x.grind.done>=x.grind.n);
  add('creatine',x.grind?.n?late(t.morning+40):x.plan?.morning?late(t.morning+x.plan.minutes):t.morning,5,'Creatine','The amount is on your label',x.creatine);
  const p=x.plan,at=p?.morning?t.morning:x.weekday>4?t.weekend:t.weekday;
  if(p?.rest)add('session',at,0,p.road?p.title:'Rest day','No training. It counts toward your week.',p.done,{rest:true});
  else if(p)add('session',at,p.minutes,p.title,(p.short?'25-minute version':'About '+p.minutes+' min')+(p.light?' · Light week':'')+(p.done?'':p.count?' · '+p.count+' of '+p.total+' done':''),p.done);
  else if(x.old)add('session',at,x.old.minutes,x.old.title,x.old.minutes?'About '+x.old.minutes+' min':'No training',x.old.done);
  if(p?.primer&&!p.rest&&!t.off.includes('session'))add('primer',p.primer.start,p.primer.minutes,p.primer.title,'Optional · '+p.primer.dose,p.primer.done);
  add('log',t.evening,5,'Log your day',x.logLeft?.length?(x.logStarted?'Left: ':'To log: ')+x.logLeft.join(', '):'All in',!x.logLeft?.length);
  if(x.review&&x.review!=='none')add('review',late(t.evening+5),5,'Coach review',x.review==='seen'?'Read':x.review==='ready'?'Ready to read':'One or two changes from your logs',x.review==='seen');
  return p?.morning?out.sort((a,b)=>a.start-b.start):out;
 }
 return {DEFAULTS,NAMES,times,rows,valid};
})();
if(typeof module!=='undefined')module.exports=EraSchedule;
if(typeof window!=='undefined'&&typeof storage!=='undefined')(function(){
 const today=()=>iso(new Date()),noon=d=>new Date(d+'T12:00:00');
 const grindOf=d=>{const it=grindItemsFor(d),done=storage.grind?.[d]?.done||{};return {it,done:it.filter(i=>done[i.key]===true).length}};
 const food=d=>(storage.nutrition?.[d]?.entries||[]);
 function logState(d){
  const left=[],e=food(d),sum=k=>e.reduce((n,x)=>n+(Number(x?.[k])||0),0),steps=Number(storage.steps?.[d])>0,sleep=storage.sleep?.[d]>0,energy=!!storage.energy?.[d],kcal=sum('kcal')>0;
  if(!steps)left.push('steps');if(!(sum('water')>0))left.push('water');if(!(sum('protein')>0))left.push('protein');
  if(storage.nutritionPlan?.mode!=='simple'&&!kcal)left.push('food');if(!sleep)left.push('sleep');if(!energy)left.push('energy');
  return {left,started:left.length<(storage.nutritionPlan?.mode==='simple'?5:6)};
 }
 function reviewState(d){
  const c=storage.coach||{};if(c.off||!['Wed','Sun'].includes(EraAthlete.code(d)))return 'none';
  const r=(c.reviews||[]).find(x=>x.d===d);if(r)return r.seen?'seen':'ready';
  return d<today()||d<=(c.since||'')?'none':'wait';
 }
 function minutesOf(p){const n=String(p.duration).match(/\d+/g);return n?Math.min(180,Math.max(...n.map(Number))):0}
 window.eraPlanRows=d=>{
  const plan=window.eraAthleteDay?.(d)||null,wd=(noon(d).getDay()+6)%7,old=PLAN[wd],g=grindOf(d),run=g.it.find(i=>i.key==='run'),move=run?String(grindDetail(run,d)||'').split(' · ').slice(0,1)[0]:'',l=logState(d);
  return EraSchedule.rows({weekday:wd,plan,old:plan||!old?null:{title:old.title,minutes:minutesOf(old),done:!!storage.sessions?.[d]?.complete},grind:{n:g.it.length,done:g.done,move},creatine:!!storage.habits?.creatine?.[d],logLeft:l.left,logStarted:l.started,review:reviewState(d),times:storage.planTimes});
 };
 const toast=t=>{const x=document.querySelector('.eraToast');if(!x)return;x.textContent=t;x.classList.add('show');clearTimeout(x._h);x._h=setTimeout(()=>x.classList.remove('show'),2800)};
 window.eraPlanOpen=(row,d)=>{
  week=monday(noon(d));selected=PLAN[(noon(d).getDay()+6)%7].d;switchTab('physical');render();
  const el=row.plan==='primer'?document.querySelector('.rfPrimer'):row.plan==='grind'?$('dailyGrind'):row.plan==='review'?$('coachCard'):row.plan==='session'?document.querySelector('.workoutSessionPanel'):$('dayLog');
  el?.scrollIntoView({behavior:'smooth',block:'start'});
 };
 // What the tick on a row does. It uses the same records as the Training page, so the two always agree.
 window.eraPlanTick=(row,d)=>{
  if(d>today()){toast('That day isn’t here yet.');return}
  if(row.plan==='grind'){
   const g=grindOf(d),on=g.done<g.it.length;if(!on&&!confirm('Clear the whole morning list for this day?'))return;
   for(const i of g.it)eraGrindSet(d,i.key,on);
  }else if(row.plan==='creatine'){EraLife.normalize(storage);if(row.done)delete storage.habits.creatine[d];else storage.habits.creatine[d]=true}
  else if(row.plan==='session'&&window.eraAthleteDay?.(d)){const r=window.eraAthleteFinish(d);if(r==='open'){window.eraPlanOpen(row,d);toast('Log what you do and this ticks itself.');return}}
  else{window.eraPlanOpen(row,d);return}
  save();render();renderNutrition();window.renderSchedule?.();
 };
 window.eraPlanTickLabel=row=>row.plan==='primer'?'Open practice':row.plan==='session'?(row.rest?'I rested':'Open session'):row.plan==='log'?'Log it now':row.plan==='review'?'Open review':row.plan==='creatine'?'✓  Took it':'✓  Mark all done';
})();
