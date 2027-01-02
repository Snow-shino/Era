/* Era v1.20 — challenges: daily challenges, weekly quests, monthly fitness tests and a Daily Grind streak.
   XP is derived from what you log (nothing to farm): each challenge pays once per day/week/phase,
   into the body parts it trains. Manual ones (like sticking a new dyno) are claimed with one tap. */
(function(){
 if(!storage.challenges||typeof storage.challenges!=='object')storage.challenges={claims:{}};
 if(!storage.challenges.claims)storage.challenges.claims={};
 if(!storage.tests||typeof storage.tests!=='object'||Array.isArray(storage.tests))storage.tests={};
 const ALL={p:BODY_GROUPS.map(g=>g.key),s:[]};
 const GRIND_M={p:['chest','quads','glutes','core','grip'],s:['back','biceps','triceps','shoulders','calves']};
 const DYNO_M={p:['grip','back','quads','glutes'],s:['core','shoulders']};
 const addDays=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return iso(x)};
 const todayIso=()=>iso(new Date());
 const codeOf=d=>PLAN[(new Date(d+'T12:00:00').getDay()+6)%7].d;
 const claimed=key=>storage.challenges.claims[key]===true;

 /* ---------- facts from your logs ---------- */
 const grindFull=d=>{const items=grindItemsFor(d),done=storage.grind?.[d]?.done||{};return items.length>0&&items.every(x=>done[x.key]===true)};
 function sessionDone(d){
  const ath=window.eraAthleteDay?.(d);if(ath)return ath.done;
  const plan=PLAN.find(p=>p.d===codeOf(d)),s=storage.sessions?.[d];if(!plan||!s||plan.d==='Sun')return false;
  if(['Mon','Wed','Fri'].includes(plan.d)&&s.planRevision!==3)return false;
  return s.complete===true||visibleIx(plan,s).every(i=>s.done?.[i]);
 }
 function dayMuscles(d){
  const ath=window.eraAthleteDay?.(d);
  if(ath){const p=new Set(),s=new Set();for(const x of ath.items){(x.ex.m?.p||[]).forEach(g=>p.add(g));(x.ex.m?.s||[]).forEach(g=>s.add(g))}return p.size?{p:[...p],s:[...s].filter(g=>!p.has(g))}:ALL}
  const plan=PLAN.find(p=>p.d===codeOf(d));const p=new Set(),s=new Set();
  plan.ex.forEach(ex=>{const m=bodyMusclesForExercise(ex);m.p.forEach(g=>p.add(g));m.s.forEach(g=>s.add(g))});
  return p.size?{p:[...p],s:[...s].filter(g=>!p.has(g))}:ALL;
 }
 const proteinOn=d=>(storage.nutrition?.[d]?.entries||[]).reduce((n,x)=>n+(Number(x.protein)||0),0);
 const proteinHit=d=>proteinOn(d)>=(window.eraProteinTarget?.()||120);
 const waterHit=d=>(storage.nutrition?.[d]?.entries||[]).reduce((n,x)=>n+(Number(x.water)||0),0)/WATER_ML_PER_OZ>=waterGoalOz(d);
 const weighed=d=>Number(storage.weights?.[d])>0;
 const extra=(d,types,min)=>(storage.custom||[]).find(w=>w&&w.date===d&&(!types||types.includes(w.type))&&Number(w.minutes)>=min);

 /* ---------- daily challenges: two a day ---------- */
 const D={
  grind:{name:'Finish the whole Daily Grind',xp:10,muscles:GRIND_M,check:grindFull},
  protein:{name:'Hit your protein goal',xp:4,muscles:ALL,check:proteinHit},
  water:{name:'Hit your water goal',xp:3,muscles:ALL,check:waterHit},
  session:{name:'Finish every item in today’s session',xp:15,muscles:null,check:sessionDone},
  dyno:{name:'Stick a dyno you haven’t stuck before',xp:20,muscles:DYNO_M,manual:true},
  bonus:{name:'Log an extra run, hike or ride (20+ min)',xp:10,muscles:{p:['quads','glutes','calves'],s:['hamstrings']},check:d=>!!extra(d,['run','hike','bike','walk','snowshoe','ski','row','swim'],20)},
  walk:{name:'Recovery walk or hike (20+ min)',xp:10,muscles:{p:['calves','glutes'],s:['quads','hamstrings']},check:d=>!!extra(d,['walk','hike','snowshoe'],20)}
 };
 const stepsHit=d=>Number(storage.steps?.[d])>=stepGoalOn(d);
 D.steps={name:'',xp:8,muscles:{p:['calves','glutes'],s:['quads','hamstrings']},check:stepsHit};
 const DAILY_BY_DAY={Mon:['grind','protein'],Tue:['grind','dyno'],Wed:['grind','session'],Thu:['grind','water'],Fri:['grind','session'],Sat:['grind','bonus'],Sun:['walk','protein']};
 // On the comeback plan the day's own session is the challenge, and on Sunday that is resting.
 const inFlight=d=>EraAthlete.road.active(storage.athlete,d);
 const dailyKeys=d=>inFlight(d)?['session','protein']:window.eraAthleteDay?.(d)?(codeOf(d)==='Sun'?['session','protein']:['grind','session']):DAILY_BY_DAY[codeOf(d)]||[];
 const dailyFor=d=>[...dailyKeys(d),'steps'].map(k=>{const c=D[k],key=k+':'+d;const done=c.manual?claimed(key):c.check(d);return {k,key,date:d,name:k==='steps'?'Hit '+stepGoalOn(d).toLocaleString()+' steps (log them tonight)':k==='session'&&(inFlight(d)?window.eraAthleteDay(d).rest:codeOf(d)==='Sun')?'Take your rest day':c.name,xp:c.xp,manual:!!c.manual,done,muscles:c.muscles||dayMuscles(d)}});

 /* ---------- weekly quests (Mon–Sun) ---------- */
 const weekDays=mon=>Array.from({length:7},(_,i)=>addDays(mon,i));
 const hangMax=days=>Math.max(0,...days.map(d=>Number(storage.grind?.[d]?.hangSec)||0));
 function weeklyFor(mon){
  const days=weekDays(mon),upTo=todayIso();
  const firstWhere=(pred,need)=>{let n=0;for(const d of days){if(pred(d)){n++;if(n===need)return d}}return null};
  const q=[];
  const count=(pred)=>days.filter(pred).length;
  q.push({k:'grind6',name:'Daily Grind 6/6',need:6,have:count(grindFull),xp:25,muscles:GRIND_M,doneOn:firstWhere(grindFull,6)});
  q.push({k:'protein6',name:'Protein goal on 6 of 7 days',need:6,have:count(proteinHit),xp:8,muscles:ALL,doneOn:firstWhere(proteinHit,6)});
  q.push({k:'sessions4',name:window.eraAthleteDay?.(days[6])?'Finish 4 plan days, rest day included':'Finish 4 plan sessions',need:4,have:count(sessionDone),xp:10,muscles:ALL,doneOn:firstWhere(sessionDone,4)});
  const stepGoal=stepGoalOn(days[6]),stepHit=stepsHit;
  q.push({k:'steps5',name:'Hit '+stepGoal.toLocaleString()+' steps on 5 days',need:5,have:count(stepHit),xp:12,muscles:{p:['calves','glutes'],s:['quads','hamstrings']},doneOn:firstWhere(stepHit,5)});
  q.push({k:'weigh4',name:'Weigh in 4 times',need:4,have:count(weighed),xp:4,muscles:ALL,doneOn:firstWhere(weighed,4)});
  const last=hangMax(weekDays(addDays(mon,-7))),target=last?last+5:35,best=hangMax(days);
  const hangDay=days.find(d=>(Number(storage.grind?.[d]?.hangSec)||0)>=target)||null;
  q.push({k:'hang',name:'Dead hang '+target+' sec'+(last?' (last week '+last+')':''),need:target,have:best,unit:' sec',xp:25,muscles:{p:['grip'],s:['back','shoulders']},doneOn:hangDay});
  return q.filter(x=>!days.some(inFlight)||!['hang','grind6'].includes(x.k)).map(x=>Object.assign(x,{key:x.k+':'+mon,done:!!x.doneOn&&x.doneOn<=upTo}));
 }

 /* ---------- monthly tests (one PR award per test per 4-week phase) ---------- */
 const TESTS={
  hang:{name:'Max dead hang',unit:'sec',step:'1',muscles:{p:['grip'],s:['back','shoulders']},how:'Two hands on a bar, hang as long as you can with good form.'},
  pullups:{name:'Max pull-ups',unit:'reps',step:'1',muscles:{p:['back','biceps'],s:['grip','shoulders']},how:'Strict reps from a dead hang. If you can’t do one yet, log your slowest negative in seconds as a note and enter 0.'},
  broadjump:{name:'Broad jump',unit:'in',step:'1',muscles:{p:['quads','glutes'],s:['calves','hamstrings']},how:'Both feet, jump forward as far as you can, land and stick it. Measure toes to heels. Best of 3.'},
  plank:{name:'Plank hold',unit:'sec',step:'5',muscles:{p:['core'],s:['shoulders']},how:'Forearm plank, straight line from head to heels. Stop when your hips sag.'}
 };
 const phaseOf=d=>Math.floor((new Date(d+'T12:00:00')-monday(start))/(28*864e5));
 const weekNo=()=>Math.min(16,Math.max(1,Math.round((monday(new Date())-monday(start))/6048e5)+1));
 function testAwards(){
  const out=[];
  for(const [k,t] of Object.entries(TESTS)){
   const es=Object.entries(storage.tests[k]||{}).map(([d,v])=>[d,Number(v)]).filter(([d,v])=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&v>=0).sort((a,b)=>a[0]<b[0]?-1:1);
   let best=null;const paid=new Set();
   for(const [d,v] of es){
    if(best==null){out.push({id:'test:'+k+':base',date:d,muscles:t.muscles,base:15,label:t.name+' baseline'});paid.add(phaseOf(d));best=v;continue}
    if(v>best){if(!paid.has(phaseOf(d))){out.push({id:'test:'+k+':'+d,date:d,muscles:t.muscles,base:40,label:t.name+' PR'});paid.add(phaseOf(d))}best=v}
   }
  }
  return out;
 }

 /* ---------- habit streaks: steps, protein and water count every day ---------- */
 const HABITS=[
  {k:'steps',icon:'👟',name:'Steps',check:stepsHit,muscles:{p:['calves','glutes'],s:['quads','hamstrings']},ms:[[3,6],[7,12],[14,20],[30,35],[60,50],[100,75]]},
  {k:'protein',icon:'🥩',name:'Protein',check:proteinHit,muscles:ALL,ms:[[3,2],[7,4],[14,8],[30,12],[60,18],[100,25]]},
  {k:'water',icon:'💧',name:'Water',check:waterHit,muscles:ALL,ms:[[3,2],[7,3],[14,6],[30,10],[60,15],[100,20]]}
 ];
 function habitStreak(h){
  const first=Object.keys(h.k==='steps'?storage.steps||{}:storage.nutrition||{}).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).sort()[0];
  const awards=[];let run=0;
  if(first)for(let d=first;d<=todayIso();d=addDays(d,1)){
   if(h.check(d)){run++;const m=h.ms.find(x=>x[0]===run);if(m)awards.push({id:'streak-'+h.k+':'+d,date:d,muscles:h.muscles,base:m[1]})}
   else if(d<todayIso()&&!(h.k==='steps'&&d===addDays(todayIso(),-1)&&!(Number(storage.steps?.[d])>0)))run=0; // today (and yesterday's unlogged steps) are still in progress
  }
  return {current:run,next:h.ms.find(x=>x[0]>run),awards};
 }

 /* ---------- Daily Grind streak (Sundays don't count or break it) ---------- */
 const MILESTONES=[[3,10],[6,15],[12,25],[24,40],[48,60],[96,80]];
 function streakInfo(){
  // walk forward through every day that has grind data
  const dates=Object.keys(storage.grind||{}).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  const awards=[];let run=0,prev=null;
  if(dates.length){
   for(let d=dates[0];d<=todayIso();d=addDays(d,1)){
    if(codeOf(d)==='Sun'||inFlight(d))continue;
    if(grindFull(d)){run++;const m=MILESTONES.find(x=>x[0]===run);if(m)awards.push({id:'streak:'+d,date:d,muscles:GRIND_M,base:m[1],label:run+'-day streak'})}
    else if(d<todayIso())run=0; // today still counts as "in progress"
   }
  }
  const next=MILESTONES.find(x=>x[0]>run);
  return {current:run,next,awards};
 }

 /* ---------- XP awards for the body map ---------- */
 window.eraChallengeAwards=function(){
  const out=[];
  const first=[...Object.keys(storage.grind||{}),...Object.keys(storage.sessions||{}),...Object.keys(storage.nutrition||{}),...Object.keys(storage.weights||{})].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).sort()[0];
  if(first){
   for(let d=first;d<=todayIso();d=addDays(d,1))for(const c of dailyFor(d))if(c.done)out.push({id:c.key,date:d,muscles:c.muscles,base:c.xp});
   for(let m=iso(monday(new Date(first+'T12:00:00')));m<=todayIso();m=addDays(m,7))for(const q of weeklyFor(m))if(q.done)out.push({id:q.key,date:q.doneOn,muscles:q.muscles,base:q.xp});
  }
  out.push(...testAwards(),...streakInfo().awards,...HABITS.flatMap(h=>habitStreak(h).awards));
  return out;
 };
 const xpText=(base,m)=>{const n=(m.p||[]).length;return '+'+base+' XP'+(n===BODY_GROUPS.length?' to every muscle':n?' · '+m.p.map(g=>BODY_GROUPS.find(x=>x.key===g)?.name).join(', '):'')};

 /* ---------- UI: challenges card on Physical ---------- */
 const card=document.createElement('section');card.className='panel challengeCard';card.id='challengeCard';card.setAttribute('aria-labelledby','chTitle');
 const today=$('todayCard');(today||$('dailyGrind')).after?.(card);
 let seen=null;
 function toast(msg){const t=document.querySelector('.eraToast');if(!t)return;t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2800)}
 function row(parent,{name,detail,done,xp,muscles,manual,onClaim,progress}){
  const r=make('div',{class:'chRow'+(done?' isDone':'')},parent);
  const icon=make('span',{class:'chIcon','aria-hidden':'true',text:done?'✓':manual?'☆':'○'},r);
  const c=make('div',{class:'chCopy'},r);
  make('strong',{text:name},c);
  if(detail)make('span',{class:'fine',text:detail},c);
  if(progress!=null){const b=make('div',{class:'bar'},c);const f=make('div',{},b);f.style.width=Math.round(Math.min(1,progress)*100)+'%'}
  make('span',{class:'chXp',text:xpText(xp,muscles)},c);
  if(manual&&!done){const b=make('button',{class:'btn small main',type:'button',text:'I did it'},r);b.onclick=onClaim}
  else if(manual&&done){const b=make('button',{class:'btn small',type:'button',text:'Undo','aria-label':'Undo: '+name},r);b.onclick=onClaim}
 }
 function renderCard(){
  const d=todayIso(),mon=iso(monday(new Date()));
  const daily=dailyFor(d),weekly=weeklyFor(mon),st=streakInfo();
  card.replaceChildren();
  const head=make('div',{class:'heading'},card);
  make('h2',{id:'chTitle',text:'Challenges'},head);
  if(!inFlight(d))make('span',{class:'pill streakPill'+(st.current?' hot':''),text:'🔥 Grind '+st.current},head);
  const sr=make('div',{class:'streakRow','aria-label':'Streaks'},card);
  for(const h of HABITS){const hs=habitStreak(h);make('span',{class:'pill streakPill'+(hs.current?' hot':''),title:hs.next?hs.next[0]-hs.current+' more days for +'+hs.next[1]+' XP':'',text:h.icon+' '+h.name+' '+hs.current},sr)}
  if(!inFlight(d)&&st.next)make('p',{class:'fine',text:'Finish the Daily Grind '+(st.next[0]-st.current)+' more day'+(st.next[0]-st.current===1?'':'s')+' in a row for +'+st.next[1]+' XP. Sundays don’t break it. Steps, protein and water streaks pay XP at 3, 7, 14, 30, 60 and 100 days.'},card);
  make('div',{class:'logLabel',text:'TODAY'},card);
  for(const c of daily)row(card,{name:c.name,done:c.done,xp:c.xp,muscles:c.muscles,manual:c.manual,onClaim:()=>{storage.challenges.claims[c.key]=!c.done;if(!storage.challenges.claims[c.key])delete storage.challenges.claims[c.key];save();refresh()}});
  make('div',{class:'logLabel',text:'THIS WEEK'},card);
  for(const q of weekly)row(card,{name:q.name,done:q.done,xp:q.xp,muscles:q.muscles,progress:q.have/q.need,detail:q.done?'Complete':Math.min(q.have,q.need)+' / '+q.need+(q.unit||'')});
  const wk=weekNo(),tested=Object.values(storage.tests).some(v=>v&&Object.keys(v).length);
  const ap=storage.athlete&&EraAthlete.normalize(storage.athlete),bossDay=ap&&EraAthlete.active(ap,todayIso())?EraAthlete.boss(ap,'plank',todayIso(),storage.tests):null;
  const tb=make('div',{class:'testPrompt'},card);tb.hidden=inFlight(d);
  make('strong',{text:(bossDay?bossDay.open:wk%4===0)?'Test week: set your monthly records':'Monthly tests'},tb);
  make('span',{class:'fine',text:(tested?'New personal records earn +40 XP once per 4-week phase.':'Log a baseline for +15 XP each, then beat it every 4 weeks for +40.')+(bossDay?bossDay.open?' The boss fights this week count here too.':' Boss week starts '+new Date(bossDay.wakes+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})+', and those results count here too.':' Next test week: week '+Math.ceil(wk/4)*4+'.')},tb);
  const go=make('button',{class:'btn small',type:'button',text:'Open tests'},tb);go.onclick=()=>{switchTab('body');setTimeout(()=>$('testCard')?.scrollIntoView({behavior:'smooth',block:'start'}),60)};
  // celebrate newly finished challenges (this session only)
  const doneNow=new Set([...daily.filter(c=>c.done).map(c=>c.key),...weekly.filter(q=>q.done).map(q=>q.key)]);
  if(seen){for(const k of doneNow)if(!seen.has(k)){const c=[...daily,...weekly].find(x=>x.key===k);toast('⭐ Challenge complete: +'+c.xp+' XP');break}}
  seen=doneNow;
 }

 /* ---------- UI: fitness tests on Body progression ---------- */
 const testCard=document.createElement('section');testCard.className='panel testCard';testCard.id='testCard';testCard.setAttribute('aria-labelledby','testTitle');
 $('bodyView').append(testCard);
 let testKey='hang';
 function renderTests(){
  testCard.replaceChildren();
  if(inFlight(todayIso())){make('p',{text:'Road to 5 · follow the checkpoints in Training. No extra max tests.'},testCard);return}
  const head=make('div',{class:'heading'},testCard);make('h2',{id:'testTitle',text:'Fitness tests'},head);
  const plan=storage.athlete&&EraAthlete.active(EraAthlete.normalize(storage.athlete),todayIso());
  if(!plan)make('span',{class:'pill',text:'Week '+weekNo()+' of 16'},head);
  make('p',{class:'fine',text:(plan?'Test in boss weeks, every fourth week of your plan, fresh, after a warm-up.':'Test every 4 weeks (weeks 4, 8, 12 and 16), fresh, after a warm-up.')+' These numbers show real progress better than XP does.'},testCard);
  const chips=make('div',{class:'logChips',role:'group','aria-label':'Choose a test'},testCard);
  for(const [k,t] of Object.entries(TESTS)){const c=make('button',{class:'chip',type:'button','aria-pressed':String(testKey===k),text:t.name},chips);c.onclick=()=>{testKey=k;renderTests()}}
  const t=TESTS[testKey],es=Object.entries(storage.tests[testKey]||{}).sort();
  make('p',{class:'sub',text:t.how},testCard);
  const r=make('div',{class:'weighRow'},testCard);
  const di=make('input',{type:'date',max:todayIso(),'aria-label':'Test date'},r);di.value=todayIso();
  const vi=make('input',{type:'number',min:'0',max:'2000',step:t.step,inputmode:'numeric',placeholder:t.unit,'aria-label':t.name+' in '+t.unit},r);
  const sb=make('button',{class:'btn main small',type:'button',text:'Save'},r);
  sb.onclick=()=>{const v=Number(vi.value);if(vi.value===''||!Number.isFinite(v)||v<0){alert('Enter your result in '+t.unit+'.');return}(storage.tests[testKey]||(storage.tests[testKey]={}))[di.value]=v;save();try{navigator.vibrate?.(12)}catch{}refresh();
   const best=Math.max(...Object.values(storage.tests[testKey]).map(Number));toast(v>=best&&Object.keys(storage.tests[testKey]).length>1?'🏆 New '+t.name+' record: '+v+' '+t.unit:t.name+' saved')};
  if(es.length){
   const best=Math.max(...es.map(x=>Number(x[1]))),first=Number(es[0][1]);
   const s=make('div',{class:'stats planStats'},testCard);
   const st=(l,v,u)=>{const d=make('div',{class:'stat'},s);make('small',{text:l},d);make('b',{text:v},d);make('small',{text:u},d)};
   st('BEST',String(best),t.unit);st('FIRST',String(first),t.unit);st('CHANGE',(best-first>=0?'+':'')+(best-first),t.unit);
   const list=make('div',{class:'weekAvgs'},testCard);
   for(const [d,v] of es.slice().reverse()){const row=make('div',{class:'weekAvgRow'},list);make('span',{text:new Date(d+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})},row);make('strong',{text:v+' '+t.unit},row);const del=make('button',{class:'iconbtn',type:'button','aria-label':'Delete '+t.name+' result from '+d,text:'×'},row);del.onclick=()=>{if(confirm('Delete this result?')){delete storage.tests[testKey][d];save();refresh()}}}
  }
 }
 function refresh(){renderCard();renderTests();if(!$('bodyView').hidden)renderBodyProgress()}
 const baseRender=render;render=function(){baseRender.apply(this,arguments);renderCard()};
 const baseNutrition=renderNutrition;renderNutrition=function(){baseNutrition.apply(this,arguments);renderCard()};
 const baseBody=renderBodyProgress;renderBodyProgress=function(){baseBody.apply(this,arguments);renderTests()};
 renderCard();renderTests();
})();
