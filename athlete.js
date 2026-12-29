/* Era v1.25 — comeback plan on screen: today's session, goals and levels.
   Rules live in athlete-core.js. Data: storage.athlete (included in backups). Pull-up results share storage.tests.pullups. */
(function(){
 const E=EraAthlete,todayIso=()=>iso(new Date());
 const A=()=>storage.athlete=E.normalize(storage.athlete);
 const tests=()=>storage.tests||{};
 const buzz=()=>{try{navigator.vibrate?.(12)}catch{}};
 const toast=t=>{const x=document.querySelector('.eraToast');if(!x)return;x.textContent=t;x.classList.add('show');clearTimeout(x._h);x._h=setTimeout(()=>x.classList.remove('show'),2800)};
 const shortDate=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
 let picked=null; // {date,id,i}: the set being adjusted

 /* ---------- hooks used by the rest of the app ---------- */
 window.eraAthleteDay=d=>E.day(A(),d,tests());
 window.eraPlanGrind=(item,d)=>E.grindDetail(A(),item,d,tests());
 window.eraPlanPullDays=d=>E.pullDays(A(),d);
 window.eraLevels=()=>E.levels(A(),tests());
 window.eraAthleteAwards=()=>E.awards(A(),todayIso(),{strength:n=>strengthXP(n,false),activity:activityXP},tests());

 const rec=d=>{const l=A().log;return l[d]||(l[d]={ex:{}})};
 const exOf=d=>{const r=rec(d);return r.ex||(r.ex={})};
 function changed(before){
  save();buzz();
  const after=E.levels(A(),tests());
  for(const a of E.AREAS)if(before&&after[a.k].level>before[a.k].level){toast('⬆ '+a.name+' is now level '+after[a.k].level);break}
  render();renderGoals();if(!$('bodyView').hidden)renderBodyProgress();
 }
 function saveResult(k,date,text){
  const n=E.parse(k,text);
  if(n==null){alert(E.AREA[k].unit==='time'?'Enter your time like 13:45.':'Enter a number, 0 or more.');return false}
  const before=E.levels(A(),tests());
  if(k==='back'){if(!storage.tests||typeof storage.tests!=='object')storage.tests={};(storage.tests.pullups||(storage.tests.pullups={}))[date]=n}
  else (A().results[k]||(A().results[k]={}))[date]=n;
  return before;
 }

 /* ---------- session ---------- */
 const host=document.createElement('div');host.id='athleteSession';$('exerciseList').before(host);
 function entry(d,it){const x=exOf(d);return x[it.id]||(x[it.id]=it.kind==='task'||it.kind==='test'?{}:Object.assign({k:it.t.k,t:it.t.r,n:it.n,sets:[]},it.light?{light:true}:{}))}
 function checkBtn(parent,on,name,fn){const b=make('button',{class:'athCheck'+(on?' yes':''),type:'button','aria-pressed':String(on),'aria-label':(on?'Undo ':'Mark done: ')+name,text:'✓'},parent);b.onclick=fn;return b}
 function exercise(d,plan,it){
  const w=make('div',{class:'athEx','data-ex':it.id},host),top=make('div',{class:'athTop'},w),copy=make('div',{},top);
  make('div',{class:'athName',text:it.name},copy);make('div',{class:'athDose',text:it.dose},copy);
  it.light=plan.light;
  if(it.why)make('div',{class:'athHint',text:it.why},copy);
  const e=it.entry;
  if(it.kind==='task'){checkBtn(top,it.done,it.name,()=>{const x=exOf(d);if(it.done)delete x[it.id];else x[it.id]={on:true};changed()})}
  else if(it.kind==='test'){
   const row=make('div',{class:'athLog'},w),t=E.AREA[it.area].unit==='time';
   const i=make('input',{type:'text',inputmode:t?'text':'numeric',placeholder:t?'min:sec':E.AREA[it.area].unit==='sec'?'seconds':'how many','aria-label':it.name+' result'},row);
   if(e?.v!=null)i.value=t?E.clock(e.v):e.v;
   const b=make('button',{class:'btn small main',type:'button',text:it.done?'Update':'Save'},row);
   b.onclick=()=>{const before=saveResult(it.area,d,i.value);if(!before)return;exOf(d)[it.id]={on:true,v:E.parse(it.area,i.value)};changed(before)};
  }else if(it.kind==='mins'||it.kind==='stage'){
   checkBtn(top,it.done,it.name,()=>{const x=exOf(d);if(it.done){delete x[it.id]}else{const n=entry(d,it);n.on=true;n.sets=[{r:it.kind==='mins'?it.t.r:1}]}changed()});
   if(it.done&&it.kind==='mins'){const s=make('div',{class:'athStep'},w),mv=n=>()=>{e.sets[0].r=Math.max(5,Math.min(240,e.sets[0].r+n));changed()};
    make('button',{type:'button',text:'−','aria-label':'5 minutes less'},s).onclick=mv(-5);make('strong',{text:e.sets[0].r+' min'},s);make('button',{type:'button',text:'+','aria-label':'5 minutes more'},s).onclick=mv(5)}
  }else{
   const sets=e?.sets||[],row=make('div',{class:'athSets'},w),unit=it.kind==='secs'?'sec':'reps';
   let wt=null;
   if(it.kind==='load'){
    const lab=make('label',{class:'athWeight'});wt=make('input',{type:'number',inputmode:'decimal',min:'0',max:'900',step:'2.5',placeholder:'lb','aria-label':it.name+' weight in pounds'},lab);make('span',{text:'lb'},lab);
    const cur=e?.w??it.t.w;if(cur!=null)wt.value=cur;row.append(lab);
    wt.onchange=()=>{const n=Number(wt.value);if(wt.value===''||!Number.isFinite(n)||n<0||n>900)return;const x=entry(d,it);x.w=n;x.sets.forEach(s=>{if(s)s.w=n});save()};
   }
   for(let i=0;i<Math.max(it.n,sets.length);i++){
    const s=sets[i],on=s&&Number(s.r)>0,b=make('button',{class:'athSet'+(on?' yes':'')+(picked&&picked.date===d&&picked.id===it.id&&picked.i===i?' pick':''),type:'button','aria-label':it.name+' set '+(i+1)+(on?', '+s.r+' '+unit+' logged. Tap to change.':'. Tap when done.')},row);
    make('span',{text:on?'✓ '+s.r:String(it.t.r)},b);make('small',{text:unit},b);
    b.onclick=()=>{
     if(on){picked=picked&&picked.id===it.id&&picked.i===i&&picked.date===d?null:{date:d,id:it.id,i};renderSession();return}
     const x=entry(d,it);
     if(it.kind==='load'){if(wt.value===''){wt.focus();toast('Add the weight first. Use 0 for no weight.');return}x.w=Number(wt.value)}
     const before=E.levels(A(),tests());
     for(let j=0;j<i;j++)if(!x.sets[j])x.sets[j]=null;
     x.sets[i]=it.kind==='load'?{r:it.t.r,w:x.w}:{r:it.t.r};changed(before);
    };
   }
   if(picked&&picked.date===d&&picked.id===it.id&&sets[picked.i]){
    const s=sets[picked.i],st=make('div',{class:'athStep'},w),mv=n=>()=>{const before=E.levels(A(),tests());s.r=Math.max(1,Math.min(600,Number(s.r)+n));changed(before)};
    make('button',{type:'button',text:'−','aria-label':'One less'},st).onclick=mv(-1);make('strong',{text:s.r+' '+unit},st);make('button',{type:'button',text:'+','aria-label':'One more'},st).onclick=mv(1);
    make('button',{class:'wide',type:'button',text:'Clear set'},st).onclick=()=>{sets[picked.i]=null;picked=null;if(!sets.some(Boolean))delete exOf(d)[it.id];changed()};
   }
  }
  if(it.done&&it.t){
   const f=make('div',{class:'athFeel',role:'group','aria-label':'How did '+it.name+' go?'},w);
   for(const [k,t] of [['clean','Clean'],['tough','Tough'],['pain','Something hurt']]){const b=make('button',{type:'button',text:t,'aria-pressed':String((e.feel||'clean')===k)},f);b.onclick=()=>{e.feel=k;changed()}}
   const nt=E.target(A(),it.id,E.addDays(d,1),tests()),up=nt.k!==it.t.k||nt.r>it.t.r||(nt.w||0)>(it.t.w??nt.w??0);
   make('div',{class:'athNext',text:(e.feel==='pain'?'Next time, eased back: ':up?'Next time, up a step: ':'Next time: ')+(nt.k!==it.t.k?nt.name+', ':'')+E.dose(it.ex,nt,it.n)},w);
  }
  if(it.t?.waiting)make('div',{class:'athHint',text:'🔒 '+it.t.waiting.name+' opens at '+it.t.waiting.gate+'.'},w);
  if(it.cue){const x=make('details',{},w);x.open=it.kind==='test'&&!it.done;make('summary',{text:'How to do it'},x);make('div',{class:'athHint',text:it.cue},x);if(it.home)make('div',{class:'athHint',text:'No gym today: '+it.home},x)}
 }
 // At the gym the session comes first: after noon it moves above the morning list, and challenges move to the bottom.
 function arrange(on){
  const panel=document.querySelector('.workoutSessionPanel'),grind=$('dailyGrind'),ch=$('challengeCard'),first=on&&new Date().getHours()>=12;
  if(first&&panel.nextElementSibling!==grind)grind.before(panel);
  if(!first&&grind.nextElementSibling!==panel)grind.after(panel);
  if(ch&&on&&ch.parentNode.lastElementChild!==ch)ch.parentNode.append(ch);
  if(ch&&!on&&$('todayCard')&&$('todayCard').nextElementSibling!==ch)$('todayCard').after(ch);
 }
 function renderSession(){
  const d=iso(dateFor(selected,week)),plan=E.day(A(),d,tests());
  document.body.classList.toggle('athleteOn',!!plan);host.replaceChildren();host.hidden=!plan;
  arrange(!!plan);
  if(!plan)return;
  $('type').textContent=plan.type;$('dayTitle').textContent=plan.title;$('duration').textContent=plan.rest?'Rest':'About '+plan.minutes+' min';
  $('progressLabel').textContent=plan.count+'/'+plan.total;$('progressBar').style.width=Math.round((plan.done?1:plan.count/plan.total)*100)+'%';
  make('p',{class:'athWhy',text:plan.why},host);
  if(plan.light&&!plan.rest)make('div',{class:'athNote',text:'Light week. Same weights, fewer sets, plus your checks. This is where the last three weeks turn into strength.'},host);
  if(plan.rest){
   const r=make('div',{class:'athRest'},host);make('div',{class:'big','aria-hidden':'true',text:'☾'},r);
   make('p',{class:'athWhy',text:'No Daily Grind, no climbing, no hangs. A slow walk or a stretch is welcome if it feels good.'},r);
   const b=make('button',{class:'btn'+(plan.done?'':' main'),type:'button',text:plan.done?'✓ Rested. Undo':'I rested'},r);b.onclick=()=>{const x=rec(d);if(plan.done)delete x.rest;else x.rest=true;changed()};
   return;
  }
  const chips=make('div',{class:'athChips'},host);
  if(plan.choices)for(const [k,t] of Object.entries(plan.choices)){const c=make('button',{class:'chip',type:'button','aria-pressed':String(plan.choice===k),text:t},chips);c.onclick=()=>{rec(d).choice=k;changed()}}
  if(!plan.choice||plan.choice==='climb'){const c=make('button',{class:'chip',type:'button','aria-pressed':String(plan.short),text:plan.short?'Short day on':'Short on time? 25 min'},chips);c.onclick=()=>{const r=rec(d);r.short=!r.short;changed()}}
  plan.items.forEach(it=>exercise(d,plan,it));
  const f=make('div',{class:'athFinish'},host),r=rec(d),b=make('button',{class:'btn main',type:'button',text:r.done?'✓ Session finished. Undo':plan.done?'✓ All done':'Finish with what I did'},f);
  b.onclick=()=>{if(plan.done&&!r.done)return;if(!r.done&&!plan.count){toast('Log at least one thing first.');return}r.done=!r.done;changed()};
 }
 function renderIntro(){
  const d=iso(dateFor(selected,week)),on=E.active(A(),d),a=A();
  const eb=document.querySelector('.physicalIntro .eyebrow'),h=document.querySelector('.physicalIntro h1'),sb=document.querySelector('.physicalIntro .sub'),small=$('phase').nextElementSibling;
  if(!on){if(eb.dataset.old){eb.textContent=eb.dataset.old;h.textContent=h.dataset.old;sb.textContent=sb.dataset.old;small.textContent=small.dataset.old}return}
  for(const x of [eb,h,sb,small])if(!x.dataset.old)x.dataset.old=x.textContent;
  const n=E.weekNo(a,d),light=E.isLight(n),wk=E.week(a,d,tests());
  eb.textContent='YOUR COMEBACK PLAN';h.textContent='Build it back.';sb.textContent='Climb · Tools · Ice · Snowboard';
  $('phasePill').textContent=light?'LIGHT WEEK':'WEEK '+n;$('phase').textContent=n;small.textContent=light?'light week':'build week';
  $('completed').textContent=wk.train+(wk.rested?1:0);
  const marks={STRENGTH:'◆',CLIMBING:'△',ENGINE:'↝',SPORT:'★',RECOVERY:'☾'};
  $('days').querySelectorAll('.day').forEach((b,i)=>{const x=wk.days[i],m=b.querySelector('.mark');if(x&&m)m.textContent=x.done?'✓':marks[x.type]});
 }

 /* ---------- start card ---------- */
 const begin=d=>{const a=A(),started=Object.keys(storage.grind?.[d]?.done||{}).length;a.start=d;delete a.end;if(started)a.grindFrom=E.addDays(d,1);else delete a.grindFrom};
 const setup=document.createElement('section');setup.className='panel athSetup';setup.id='athleteSetup';setup.hidden=true;document.querySelector('#physicalView .physicalIntro').before(setup);
 function renderSetup(){
  const a=A(),t=todayIso(),mon=E.code(t)==='Mon'?t:E.addDays(E.mondayOf(t),7);
  setup.replaceChildren();
  if(a.start&&(!a.end||a.end>=t)){
   setup.hidden=a.start<=t;if(!setup.hidden){make('div',{class:'eyebrow',text:'COMEBACK PLAN'},setup);make('h2',{text:'Starts '+shortDate(a.start)},setup);make('p',{class:'athWhy',text:'Until then your current plan stays as it is.'},setup);
    const b=make('button',{class:'btn small main',type:'button',text:'Start today instead'},setup);b.onclick=()=>{begin(t);changed()}}
   return;
  }
  setup.hidden=false;
  make('div',{class:'eyebrow',text:'NEW'},setup);make('h2',{text:a.start?'Start the comeback plan again':'Your comeback plan is ready'},setup);
  const ul=make('ul',{},setup);for(const x of ['Six training days and one real rest day','Every exercise sets its own next step from what you log','Each body part reaches level 1 when you hit its goal'])make('li',{text:x},ul);
  const field=(k,label,ph,mode)=>{const l=make('label',{class:'athField'},setup),s=make('span',{text:label},l);make('small',{text:'Leave blank to test it in week 1'},s);return [k,make('input',{type:'text',inputmode:mode,placeholder:ph},l)]};
  const fs=[field('back','Clean pull-ups right now','0','numeric'),field('grip','20 mm edge hang, feet off','sec','numeric'),field('engine','Mile time','min:sec','text')];
  make('p',{class:'fine',text:'This is a big step up in training, so a quick check with a doctor first is a good idea. Stop for chest pain, dizziness or sharp joint pain.'},setup);
  const act=make('div',{class:'athFinish'},setup);
  const go=start=>()=>{
   for(const [k,i] of fs)if(i.value.trim()&&E.parse(k,i.value)==null){alert(k==='engine'?'Enter your mile like 13:45, or leave it blank.':'Enter a number, or leave it blank.');i.focus();return}
   for(const [k,i] of fs)if(i.value.trim())saveResult(k,t,i.value);
   begin(start);week=monday(new Date());selected=PLAN[(new Date().getDay()+6)%7].d;changed();toast(start===t?'Week 1 starts now':'Plan set for '+shortDate(start));
  };
  const m=make('button',{class:'btn main',type:'button',text:mon===t?'Start today':'Start '+shortDate(mon)},act);m.onclick=go(mon);
  if(mon!==t){const n=make('button',{class:'btn',type:'button',text:'Start today'},act);n.onclick=go(t)}
 }

 /* ---------- goals and levels ---------- */
 const gv=$('goalsView');let openArea=null,openSport=null;
 function lvBadge(parent,n){const b=make('div',{class:'athLv'+(n?' on':'')},parent);make('small',{text:'LEVEL'},b);b.append(String(n));return b}
 function goalCard(parent,k,lv){
  const a=E.AREA[k],x=lv[k],w=make('div',{class:'athGoal','data-area':k},parent),r=make('div',{class:'athRow'},w),c=make('div',{},r);
  const t=make('div',{class:'athName',text:a.name},c);make('span',{class:'athTag'+(a.own?' own':''),text:a.own?'Your goal':A().goals[k]?'Changed by you':'Suggested'},t);
  const target=E.show(k,x.next)+(a.unit==='reps'||a.unit==='pull-ups'?' '+(a.unit==='reps'?'reps':a.unit):''),cmp=a.down?' or faster':'';
  make('div',{class:'athHint',text:a.label+' · '+(x.level?'level '+(x.level+1)+' at ':'level 1 at ')+target+cmp},c);
  lvBadge(r,x.level);
  const bar=make('div',{class:'bar'},w);make('div',{},bar).style.width=Math.round(x.pct*100)+'%';
  make('div',{class:'athHint',text:x.tested?'Best so far: '+E.show(k,x.best):'Not tested yet'},w);
  const open=openArea===k,b=make('button',{class:'btn small',type:'button',text:open?'Close':'Log or change','aria-expanded':String(open)},w);b.style.marginTop='8px';b.onclick=()=>{openArea=open?null:k;renderGoals()};
  if(!open)return;
  make('p',{class:'athHint',text:a.how},w);
  const time=a.unit==='time',row=make('div',{class:'athLog'},w),d=make('input',{type:'date',max:todayIso(),'aria-label':'Date'},row);d.value=todayIso();
  const i=make('input',{type:'text',inputmode:time?'text':'numeric',placeholder:time?'min:sec':a.unit,'aria-label':a.label+' result'},row),s=make('button',{class:'btn small main',type:'button',text:'Save result'},row);
  s.onclick=()=>{const before=saveResult(k,E.isDate(d.value)?d.value:todayIso(),i.value);if(before)changed(before)};
  const g=make('div',{class:'athLog'},w);g.style.marginTop='8px';const gi=make('input',{type:'text',inputmode:time?'text':'numeric','aria-label':'Level 1 goal for '+a.name},g);gi.value=time?E.clock(x.goal):x.goal;
  const gb=make('button',{class:'btn small',type:'button',text:'Set level 1 goal'},g);gb.onclick=()=>{const n=E.parse(k,gi.value);if(!n){alert(time?'Enter a time like 12:00.':'Enter a number above 0.');return}if(n===a.goal)delete A().goals[k];else A().goals[k]=n;changed()};
  const own=k==='back'?storage.tests?.pullups||{}:A().results[k]||{};
  for(const [dt,val] of Object.entries(own).sort().reverse().slice(0,6)){const l=make('div',{class:'athRow'},w);make('span',{class:'athHint',text:shortDate(dt)+' · '+E.show(k,Number(val))},l);const x2=make('button',{class:'iconbtn',type:'button',text:'×','aria-label':'Delete result from '+dt},l);x2.onclick=()=>{if(confirm('Delete this result?')){delete own[dt];changed()}}}
 }
 function weightCard(parent){
  const w=make('div',{class:'athGoal'},parent),r=make('div',{class:'athRow'},w),c=make('div',{},r);
  const all=Object.entries(storage.weights||{}).filter(([d,n])=>E.isDate(d)&&Number(n)>0).sort(),goal=window.eraGoalWeight?.()||0,last=all.length?Number(all[all.length-1][1]):0,first=all.length?Number(all[0][1]):0;
  make('div',{class:'athName',text:'Weight'},c);make('div',{class:'athHint',text:last&&goal?last+' lb now · goal '+goal+' lb':last?last+' lb now · set a goal in Nutrition':'Add your weight and goal in Nutrition'},c);
  make('div',{class:'athTag',text:'No level'},r);
  if(last&&goal&&first>goal){const b=make('div',{class:'bar'},w);make('div',{},b).style.width=Math.round(Math.max(0,Math.min(1,(first-last)/(first-goal)))*100)+'%'}
  make('p',{class:'athHint',text:'Kept apart from your levels on purpose. Lean with strong arms and abs comes from lifting, sleep and regular meals with protein. Go slowly enough that your numbers in the gym keep rising.'},w);
  const b=make('button',{class:'btn small',type:'button',text:'Open Nutrition'},w);b.onclick=()=>switchTab('nutrition');
 }
 function panel(id,title,sub){const p=make('section',{class:'panel',id},gv),h=make('div',{class:'heading'},p);make('h2',{text:title},h);if(sub)make('p',{class:'athWhy',text:sub},p);return [p,h]}
 function renderGoals(){
  if(gv.hidden)return;
  const a=A(),lv=E.levels(a,tests()),t=todayIso();gv.replaceChildren();
  const [p1]=panel('goalsFirst','Your first goals','Hit a goal and that body part reaches level 1. Every level after that is one small step past your best.');
  for(const k of ['back','grip','engine'])goalCard(p1,k,lv);weightCard(p1);
  const parts=E.AREAS.filter(x=>x.k!=='engine'),at1=parts.filter(x=>lv[x.k].level>0).length;
  const [p2,h2]=panel('goalsParts','Every body part','These goals are suggestions to get you going. Change any of them.');make('span',{class:'pill',text:at1+' of '+parts.length+' at level 1'},h2);
  for(const x of E.AREAS)if(!x.own)goalCard(p2,x.k,lv);
  const climbs=E.climbSessions(a,storage.custom),[p3]=panel('goalsSports','Your four sports','Finish every step on a rung to reach that level. Dashed boxes tick themselves from your logs.');
  for(const s of E.SPORTS){
   const x=E.sport(a,s,lv,climbs),dt=make('details',{class:'athSport'},p3);dt.open=openSport===s.k;
   const sm=make('summary',{},dt);make('span',{text:s.icon+' '+s.name},sm);lvBadge(sm,x.level);sm.addEventListener('click',()=>{openSport=openSport===s.k?null:s.k});
   if(s.k==='ice'||s.k==='dry')make('div',{class:'athNote',text:'Outdoors, go with a qualified guide or instructor and a partner until you have finished a course.'},dt);
   for(const row of x.rows){
    const g=make('div',{class:'athRung'+(row.n<=x.level?' done':row.n===x.level+1?' now':'')},dt);make('strong',{text:'Level '+row.n+' · '+row.name},g);
    for(const st of row.steps){const b=make(st.auto?'div':'button',Object.assign({class:'athTick'+(st.done?' yes':'')+(st.auto?' auto':'')},st.auto?{}:{type:'button','aria-pressed':String(st.done)}),g);make('i',{text:'✓','aria-hidden':'true'},b);make('span',{text:st.text},b);if(!st.auto)b.onclick=()=>{if(st.done)delete a.path[st.id];else a.path[st.id]=true;changed()}}
   }
  }
  const [p4]=panel('goalsLater','Moves that open later','Good moves from your older plans. Each one opens when your body is ready for it.');
  for(const m of E.LATER){const on=E.gateOpen(m.gate,lv),r=make('div',{class:'athLater'+(on?' open':'')},p4);make('span',{text:m.name},r);make('span',{text:on?'Open':'🔒 '+E.gateText(m.gate)},r)}
  if(a.start&&(!a.end||a.end>=t)){
   const [p5]=panel('goalsPlan','Plan','Started '+shortDate(a.start)+'. Your older plan and all its logs are still here.');
   const b=make('button',{class:'btn small',type:'button',text:'Go back to my old plan'},p5);b.onclick=()=>{if(!confirm('Switch back to the older weekly plan from today? Everything you logged stays.'))return;if(a.start>=t){delete a.start;delete a.end}else a.end=E.addDays(t,-1);changed()};
  }
 }
 window.eraRenderGoals=renderGoals;
 const baseRender=render;render=function(){baseRender.apply(this,arguments);renderSession();renderIntro();renderSetup()};
 render();
})();
