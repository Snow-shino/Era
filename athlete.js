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
 window.eraRoadActive=d=>E.road.active(A(),d);
 window.eraAthleteDay=d=>E.day(A(),d,tests());
 window.eraPlanGrind=(item,d)=>E.grindDetail(A(),item,d,tests());
 window.eraPlanPullDays=d=>E.pullDays(A(),d);
 // The Schedule tab ticks a session the same way its own button does. 'open' means there is nothing to tick yet.
 window.eraAthleteFinish=d=>{
  if(E.road.active(A(),d))return window.eraFlight.finish(d);
  const p=E.day(A(),d,tests());if(!p)return 'open';const r=rec(d);
  if(p.rest){if(p.done)delete r.rest;else r.rest=true;return 'ok'}
  if(p.done&&!r.done||!p.done&&!p.count)return 'open';
  r.done=!r.done;return 'ok';
 };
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
  if(n==null){alert((E.AREA[k]||E.BOSS[k]).unit==='time'?'Enter your time like 13:45.':'Enter a number, 0 or more.');return false}
  const before=E.levels(A(),tests());
  if(k==='back'||E.BOSS[k]?.test){const t=k==='back'?'pullups':k;if(!storage.tests||typeof storage.tests!=='object')storage.tests={};(storage.tests[t]||(storage.tests[t]={}))[date]=n}
  else (A().results[k]||(A().results[k]={}))[date]=n;
  return before;
 }

 /* ---------- bosses ---------- */
 const ART={plank:'<path d="M4 44c2-14 10-22 20-24 14-3 30 4 36 24z"/><path d="M14 30l6-9 6 7 7-11 7 10 7-5 3 11" class="l"/>',grip:'<path d="M6 8h52v14L48 34l-6-9-6 11-6-11-6 11-6-11-6 9L6 22z"/><path d="M6 52h52V44l-9-8-7 7-6-8-6 8-6-8-7 7-9-6z"/>',engine:'<path d="M20 6h22l6 16-8 8 4 24H34l-3-18-4 18H17l5-26-8-8z"/><path d="M4 18h10M2 28h10M5 38h9" class="l"/>',back:'<path d="M4 14h56v7H4z"/><path d="M14 14C12 4 24 0 32 6c8-6 20-2 18 8zM12 21c0 14 8 22 20 24 12-2 20-10 20-24z"/>',broadjump:'<path d="M4 20c10-14 46-14 56 0L50 30H14z"/><path d="M14 34h36l10 8c-8 14-48 14-56 0z"/>',hang:'<path d="M28 2h8c-6 10 8 14 2 24s8 14 0 28H26c8-12-6-16 0-26s-6-14 2-26z"/><path d="M36 14c10-4 16 0 20 8-10 2-16 0-20-8zM28 32c-10-4-16 0-20 8 10 2 16 0 20-8z"/>'};
 const EYES={plank:[24,34,40,34],grip:[22,15,42,15],engine:[27,17,37,17],back:[25,30,39,30],broadjump:[22,19,42,19],hang:[30,20,35,24]};
 function bossArt(parent,k,down){const s=make('div',{class:'athBossArt b-'+k+(down?' down':''),'aria-hidden':'true'},parent),e=EYES[k];s.innerHTML='<svg viewBox="0 0 64 60">'+ART[k]+(down?`<path class="x" d="M${e[0]-4} ${e[1]-4}l8 8m0-8l-8 8M${e[2]-4} ${e[3]-4}l8 8m0-8l-8 8"/>`:`<circle cx="${e[0]}" cy="${e[1]}" r="3.6"/><circle cx="${e[2]}" cy="${e[3]}" r="3.6"/>`)+'</svg>'}
 function bossHead(parent,x){
  const r=make('div',{class:'athBoss'},parent);bossArt(r,x.b.k,x.won);const c=make('div',{class:'athBossCopy'},r);
  if(x.open)make('div',{class:'eyebrow',text:x.won?'BOSS DEFEATED':'BOSS FIGHT'},c);
  make('div',{class:'athName',text:x.b.name},c);make('div',{class:'athHint',text:x.b.title+(x.record==null?' · first meeting, any result counts':' · beat '+E.showBoss(x.b,x.record))},c);
  if(x.open){const h=make('div',{class:'athHp',role:'img','aria-label':'Boss health '+Math.round(x.hp*100)+' percent'},c);make('i',{},h).style.width=Math.round(x.hp*100)+'%'}
  if(x.open&&x.now!=null)make('div',{class:'athHint',text:x.won?'New record: '+E.showBoss(x.b,x.now)+'.':x.record==null?'Record set: '+E.showBoss(x.b,x.now)+'. Beat it in four weeks.':'You got '+E.showBoss(x.b,x.now)+'. Nothing lost: your record and levels stay.'},c);
  return c;
 }

 /* ---------- climb log ---------- */
 let lastGrade=null;
 function climbBox(parent,d){
  const a=A(),G=E.grades(a),w=make('div',{class:'athClimb'},parent),mine=()=>a.climbs.filter(x=>x.d===d);
  make('div',{class:'athName',text:'Climb log'},w);
  const row=make('div',{class:'athLog'},w),s=make('select',{'aria-label':'Grade'},row);for(const g of G)make('option',{value:g,text:E.gradeLabel(a,g)},s);
  const l=a.climbs[a.climbs.length-1]?.g;s.value=G.includes(lastGrade)?lastGrade:G.includes(l)?l:G[Math.min(1,G.length-1)];const rd=E.round(a),btns=make('span',{class:'athLog'},row);
  const add=(sent,fresh)=>()=>{lastGrade=s.value;const top=E.climbStats(a,d).best,x={d,g:s.value,s:sent};if(fresh){x.r=1;rd.done++}a.climbs.push(x);const won=fresh&&rd.done>=rd.up;if(won)rd.end=d;changed();
   if(won)toast('🏆 Every '+rd.g+' cleared!');else if(fresh)toast(rd.g+': '+rd.done+' of '+rd.up+' cleared');else if(sent&&(top==null||G.indexOf(s.value)>G.indexOf(top)))toast('⛰ New hardest send: '+s.value)};
  const draw=()=>{btns.replaceChildren();const mine=rd&&s.value===rd.g,b=(t,c,f)=>{make('button',{class:'btn small'+c,type:'button',text:t},btns).onclick=f};
   if(mine){b('New send',' main',add(true,true));b('Repeat','',add(true))}else b('Sent it',' main',add(true));b('Not yet','',add(false))};
  s.onchange=()=>{lastGrade=s.value;draw()};draw();
  const m=mine();
  if(m.length){
   const c=make('div',{class:'athPills'},w);for(const g of G){const x=m.filter(y=>y.g===g);if(!x.length)continue;const n=x.filter(y=>y.s).length;make('span',{class:'athTag'+(n?' sent':''),text:g+(n?' ✓'+n:'')+(x.length-n?' ○'+(x.length-n):'')},c)}
   make('button',{class:'btn small',type:'button',text:'Undo last'},c).onclick=()=>{const i=a.climbs.map(x=>x.d).lastIndexOf(d);if(i>=0){const [x]=a.climbs.splice(i,1),l=a.rounds[a.rounds.length-1];if(x.r&&l?.g===x.g&&l.done>0){l.done--;if(l.end===x.d)delete l.end}}changed()};
  }else make('div',{class:'athHint',text:'Pick the grade, then tap whether you sent it.'},w);
 }

 /* ---------- session ---------- */
 const host=document.createElement('div');host.id='athleteSession';$('exerciseList').before(host);
 function entry(d,it){const x=exOf(d);return x[it.id]||(x[it.id]=it.kind==='task'||it.kind==='test'?{}:Object.assign({k:it.t.k,t:it.t.r,n:it.n,sets:[]},it.t.alt!=null?{alt:it.t.alt}:{},it.light||it.half?{light:true}:{}))}
 function checkBtn(parent,on,name,fn){const b=make('button',{class:'athCheck'+(on?' yes':''),type:'button','aria-pressed':String(on),'aria-label':(on?'Undo ':'Mark done: ')+name,text:'✓'},parent);b.onclick=fn;return b}
 function exercise(d,plan,it){
  const w=make('div',{class:'athEx','data-ex':it.id},host),top=make('div',{class:'athTop'},w),copy=make('div',{},top);
  make('div',{class:'athName',text:it.name},copy);make('div',{class:'athDose',text:it.dose},copy);
  it.light=plan.light;
  if(it.why)make('div',{class:'athHint',text:it.why},copy);
  if(it.mix)make('div',{class:'athNote',text:'This week: mostly '+it.mix.main+', 3 or 4 tries on '+it.mix.push+(it.mix.reach&&!plan.light?', and one or two on '+it.mix.reach+' if your fingers feel fresh':'')+'.'},copy);
  const e=it.entry;
  if(it.kind==='task'){checkBtn(top,it.done,it.name,()=>{const x=exOf(d);if(it.done)delete x[it.id];else x[it.id]={on:true};changed()})}
  else if(it.kind==='test'){
   const B=E.BOSS[it.bossKey],t=B.unit==='time';
   if(it.boss){w.classList.add('athBossDay');top.remove();bossHead(w,it.boss)}
   const row=make('div',{class:'athLog'},w);
   const i=make('input',{type:'text',inputmode:t?'text':'numeric',placeholder:t?'min:sec':B.unit==='sec'?'seconds':B.unit==='in'?'inches':'how many','aria-label':it.name+' result'},row);
   if(e?.v!=null)i.value=t?E.clock(e.v):e.v;
   const b=make('button',{class:'btn small main',type:'button',text:it.boss?(it.done?'Fight again':'Fight'):it.done?'Update':'Save'},row);
   b.onclick=()=>{const before=saveResult(it.bossKey,d,i.value);if(!before)return;exOf(d)[it.id]={on:true,v:E.parse(it.bossKey,i.value)};changed(before);const f=E.boss(A(),it.bossKey,d,tests());if(it.boss)toast(f.won?'🏆 '+B.name+' is down!':f.first?'Record set. '+B.name+' has seen you now.':B.name+' got away. You lose nothing.')};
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
   const nt=E.target(A(),it.id,E.addDays(d,1),tests()),up=nt.k!==it.t.k||nt.alt===it.t.alt&&nt.r>it.t.r||(nt.w||0)>(it.t.w??nt.w??0);
   make('div',{class:'athNext',text:(e.feel==='pain'?'Next time, eased back: ':up?'Next time, up a step: ':'Next time: ')+(nt.k!==it.t.k||nt.alt!==it.t.alt?nt.name+', ':'')+E.dose(it.ex,nt,it.n)},w);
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
  window.eraPlaceCards?.();
 }
 function renderSession(){
  const d=iso(dateFor(selected,week)),plan=E.day(A(),d,tests());
  document.body.classList.toggle('athleteOn',!!plan);host.replaceChildren();host.hidden=!plan;
  arrange(!!plan);
  if(!plan)return;
  $('type').textContent=plan.type;$('dayTitle').textContent=plan.title;$('duration').textContent=plan.rest?'Rest':'About '+plan.minutes+' min';
  $('progressLabel').textContent=plan.count+'/'+plan.total;$('progressBar').style.width=Math.round((plan.done?1:plan.count/plan.total)*100)+'%';
  if(plan.road){window.eraFlight?.session(host,plan,climbBox);return}
  make('p',{class:'athWhy',text:plan.why},host);
  if(plan.resting?.length)make('div',{class:'athNote',text:'Taking a week off: '+plan.resting.join(', ')+'. '+(plan.resting.length>1?'They':'It')+' hurt twice, so your last review rested '+(plan.resting.length>1?'them':'it')+'.'},host);
  if(plan.light&&!plan.rest)make('div',{class:'athNote',text:'Boss week. Same weights, fewer sets, one boss a day. Fight it fresh, right after your warm-up.'},host);
  if(plan.rest){
   const r=make('div',{class:'athRest'},host);make('div',{class:'big','aria-hidden':'true',text:'☾'},r);
   make('p',{class:'athWhy',text:'No Daily Grind, no climbing, no hangs. A slow walk or a stretch is welcome if it feels good.'},r);
   const b=make('button',{class:'btn'+(plan.done?'':' main'),type:'button',text:plan.done?'✓ Rested. Undo':'I rested'},r);b.onclick=()=>{const x=rec(d);if(plan.done)delete x.rest;else x.rest=true;changed()};
   return;
  }
  const chips=make('div',{class:'athChips'},host);
  if(plan.choices)for(const [k,t] of Object.entries(plan.choices)){const c=make('button',{class:'chip',type:'button','aria-pressed':String(plan.choice===k),text:t},chips);c.onclick=()=>{rec(d).choice=k;changed()}}
  if(!plan.choice||plan.choice==='climb'){const c=make('button',{class:'chip',type:'button','aria-pressed':String(plan.short),text:plan.short?'Short day on':'Short on time? 25 min'},chips);c.onclick=()=>{const r=rec(d);r.short=!r.short;changed()}}
  const lastWall=plan.items.map(x=>x.ex.type==='climb').lastIndexOf(true);
  plan.items.forEach((it,i)=>{exercise(d,plan,it);if(i===lastWall)climbBox(host,d)});
  const f=make('div',{class:'athFinish'},host),r=rec(d),b=make('button',{class:'btn main',type:'button',text:r.done?'✓ Session finished. Undo':plan.done?'✓ All done':'Finish with what I did'},f);
  b.onclick=()=>{if(plan.done&&!r.done)return;if(!r.done&&!plan.count){toast('Log at least one thing first.');return}r.done=!r.done;changed()};
 }
 function renderIntro(){
  const d=iso(dateFor(selected,week)),on=E.active(A(),d),a=A();
  const eb=document.querySelector('.physicalIntro .eyebrow'),h=document.querySelector('.physicalIntro h1'),sb=document.querySelector('.physicalIntro .sub'),small=$('phase').nextElementSibling;
  if(E.road.active(a,d)){window.eraFlight?.intro(E.day(a,d,tests()));return}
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
  if(E.road.hold(a,t)||a.road&&!a.road.paused&&E.isDate(a.road.start)&&t<=E.addDays(a.road.start,90)){setup.hidden=true;return}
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
 function goalCard(parent,k,lv,onRoad){
  const a=E.AREA[k],x=lv[k],w=make('div',{class:'athGoal','data-area':k},parent),r=make('div',{class:'athRow'},w),c=make('div',{},r);
  const t=make('div',{class:'athName',text:a.name},c);make('span',{class:'athTag'+(a.own?' own':''),text:a.own?'Your goal':A().goals[k]?'Changed by you':'Suggested'},t);
  const target=E.show(k,x.next)+(a.unit==='reps'||a.unit==='pull-ups'?' '+(a.unit==='reps'?'reps':a.unit):''),cmp=a.down?' or faster':'';
  const label=onRoad&&k==='grip'?'20 mm edge hang (later)':a.label;
  make('div',{class:'athHint',text:label+' · '+(x.level?'level '+(x.level+1)+' at ':'level 1 at ')+target+cmp},c);
  lvBadge(r,x.level);
  const bar=make('div',{class:'bar'},w);make('div',{},bar).style.width=Math.round(x.pct*100)+'%';
  make('div',{class:'athHint',text:x.tested?'Best so far: '+E.show(k,x.best):'Not tested yet'},w);
  const open=openArea===k,b=make('button',{class:'btn small',type:'button',text:open?'Close':'Log or change','aria-expanded':String(open)},w);b.style.marginTop='8px';b.onclick=()=>{openArea=open?null:k;renderGoals()};
  if(!open)return;
  make('p',{class:'athHint',text:onRoad?'Enter a result you already have. No extra test today.':a.how},w);
  const time=a.unit==='time',row=make('div',{class:'athLog'},w),d=make('input',{type:'date',max:todayIso(),'aria-label':'Date'},row);d.value=todayIso();
  const i=make('input',{type:'text',inputmode:time?'text':'numeric',placeholder:time?'min:sec':a.unit,'aria-label':label+' result'},row),s=make('button',{class:'btn small main',type:'button',text:'Save result'},row);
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
 // Clear every problem of one grade. Counts only, because walls get reset: change what is up at any time, or start over.
 function roundBox(parent,a,t,cs){
  const G=E.grades(a),rd=E.round(a),w=make('div',{class:'athClimb athRound'},parent),wins=a.rounds.filter(x=>x.end&&x.done>=x.up);
  const nice=x=>G.includes(x.g);
  if(!rd){
   const last=wins.filter(nice).pop(),next=last?G[Math.min(G.length-1,G.indexOf(last.g)+1)]:E.usesColors(a)?'Purple':cs.best&&G[Math.min(G.length-1,G.indexOf(cs.best)+1)]||G[1];
   make('div',{class:'athName',text:last?'Every '+last.g+' cleared. '+(next!==last.g?next+' is next.':'Go again.'):'Clear every one of a grade'},w);
   make('div',{class:'athHint',text:'Pick a grade, count how many are up on the wall, and tick them off as you send them.'},w);
   const r=make('div',{class:'athLog'},w),s=make('select',{'aria-label':'Grade to clear'},r);for(const g of G)make('option',{value:g,text:E.gradeLabel(a,g)},s);s.value=next;
   const n=make('input',{type:'number',inputmode:'numeric',min:'1',max:'200',placeholder:'how many up','aria-label':'How many are up'},r);
   make('button',{class:'btn small main',type:'button',text:'Start'},r).onclick=()=>{const v=Math.round(Number(n.value));if(!(v>=1&&v<=200)){alert('Enter how many are up on the wall, 1 to 200.');return}a.rounds.push({g:s.value,up:v,done:0,d:t});lastGrade=s.value;changed()};
  }else{
   const h=make('div',{class:'athRow'},w);make('div',{class:'athName',text:'Clear every '+E.gradeLabel(a,rd.g)},h);make('strong',{text:rd.done+' of '+rd.up},h);
   const dots=make('div',{class:'athDots',role:'img','aria-label':rd.done+' of '+rd.up+' cleared'},w);for(let i=0;i<Math.min(60,rd.up);i++)make('i',{class:i<rd.done?'on':''},dots);
   make('div',{class:'athHint',text:'Log a '+rd.g+' as New send and it counts here.'},w);
   const d=make('details',{},w);make('summary',{text:'The wall was reset'},d);
   make('p',{class:'athHint',text:'Fix the numbers for what is up now, or start a new round from zero.'},d);
   const r=make('div',{class:'athLog'},d),f=(l,v,m)=>{const x=make('label',{class:'athWeight'},r);make('span',{text:l},x);const i=make('input',{type:'number',inputmode:'numeric',min:'0',max:'200','aria-label':m},x);i.value=v;return i},up=f('Up now',rd.up,'How many are up now'),dn=f('Cleared',rd.done,'How many of those you have cleared');
   make('button',{class:'btn small',type:'button',text:'Save'},r).onclick=()=>{const u=Math.round(Number(up.value)),v=Math.round(Number(dn.value));if(!(u>=1&&u<=200)||!(v>=0&&v<=u)){alert('Cleared can’t be more than what is up.');return}rd.up=u;rd.done=v;if(v>=u)rd.end=t;changed()};
   make('button',{class:'btn small',type:'button',text:'New round'},r).onclick=()=>{if(!confirm('Start a new round? This one is kept as '+rd.done+' of '+rd.up+'.'))return;rd.end=t;changed()};
  }
  if(wins.length)make('div',{class:'athHint',text:'Rounds cleared: '+wins.map(x=>x.g).join(', ')},w);
 }
 function panel(id,title,sub){const p=make('section',{class:'panel',id},gv),h=make('div',{class:'heading'},p);make('h2',{text:title},h);if(sub)make('p',{class:'athWhy',text:sub},p);return [p,h]}
 function renderGoals(){
  if(gv.hidden)return;
  const a=A(),lv=E.levels(a,tests()),t=todayIso();gv.replaceChildren();
  // Use the same date and recovery holds as Training, regardless of the visual theme.
  const onRoad=E.road.active(a,t);
  const [p1]=onRoad
   ?panel('goalsFirst','Long-term goals','Road to 5 · Check Training for today’s workout or rest day. No max hangs or boss tests.')
   :panel('goalsFirst','Your first goals','Hit a goal and that body part reaches level 1. Every level after that is one small step past your best.');
  for(const k of ['back','grip','engine'])goalCard(p1,k,lv,onRoad);weightCard(p1);
  const parts=E.AREAS.filter(x=>x.k!=='engine'),at1=parts.filter(x=>lv[x.k].level>0).length;
  const [p2,h2]=panel('goalsParts','Every body part','These goals are suggestions to get you going. Change any of them.');make('span',{class:'pill',text:at1+' of '+parts.length+' at level 1'},h2);
  for(const x of E.AREAS)if(!x.own)goalCard(p2,x.k,lv,onRoad);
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
  if(!onRoad){
  const [pb,hb]=panel('goalsBosses','Boss fights','Every fourth week is light, and each day one boss wakes up. Beat your old record to win. A miss costs nothing.');
  const fights=E.BOSSES.map(b=>E.boss(a,b.k,t,tests())),won=fights.reduce((n,x)=>n+x.trophies,0);make('span',{class:'pill',text:'🏆 '+won},hb);
  for(const x of fights){const c=bossHead(make('div',{class:'athGoal'},pb),x);make('div',{class:'athHint',text:x.b.line},c);make('div',{class:'athHint',text:(x.trophies?'Beaten '+x.trophies+(x.trophies===1?' time':' times')+' · ':'')+(x.open?'Awake this week, '+x.b.day:x.wakes?'Sleeping until '+shortDate(E.addDays(E.mondayOf(x.wakes),['Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(x.b.day))):'Start the plan to wake it')},c)}
  }
  const cs=E.climbStats(a,t),[pc]=panel('goalsClimbs','Climb log',cs.total?'':'Log each problem on climbing days, or here.');
  if(cs.total){
   const st=make('div',{class:'stats'},pc),bx=(l,v,u)=>{const x=make('div',{class:'stat'},st);make('small',{text:l},x);make('b',{text:v},x);make('small',{text:u},x)};
   bx('HARDEST SEND',cs.best||'none yet','all time');bx('LAST 4 WEEKS',cs.recentTop||'—','hardest send');bx('SENDS',String(cs.recent),'last 4 weeks, '+cs.before+' before');
   for(const x of cs.rows.slice().reverse()){const r=make('div',{class:'athGrade'},pc);make('strong',{text:x.g},r);const b=make('div',{class:'bar'},r);make('div',{},b).style.width=Math.round(x.sent/x.tried*100)+'%';make('span',{class:'athHint',text:x.sent+' of '+x.tried+' sent'},r)}
  }
  climbBox(pc,t);
  roundBox(pc,a,t,cs);
  const gd=make('details',{class:'athEx'},pc);make('summary',{text:'My gym uses colors or its own grades'},gd);make('p',{class:'athHint',text:'Type them from easiest to hardest, with commas between. Leave it empty for V grades. Old entries stay saved.'},gd);
  if(!E.usesColors(a)){make('button',{class:'btn small main',type:'button',text:'Use color circuits'},gd).onclick=()=>{a.grades=E.COLOR_GRADES.slice();changed()};make('p',{class:'athHint',text:E.COLORS.map(x=>x[0]+' '+x[1]).join(', ')+'. The ranges are rough and overlap, so check the chart at your gym.'},gd)}
  const gr=make('div',{class:'athLog'},gd),gi=make('input',{type:'text','aria-label':'Grades, easiest to hardest',placeholder:'easy, medium, hard'},gr);gi.style.maxWidth='none';gi.style.flex='1 1 200px';gi.value=Array.isArray(a.grades)?a.grades.join(', '):'';
  make('button',{class:'btn small',type:'button',text:'Save grades'},gr).onclick=()=>{const g=E.parseGrades(gi.value);if(g.length===1){alert('Add at least two grades, or leave it empty.');return}if(g.length)a.grades=g;else delete a.grades;changed()};
  if(onRoad)return;
  const [p4]=panel('goalsLater','Older plan milestones','A check marks a level you reached, not an exercise to add.');
  for(const m of E.LATER){
   const met=E.gateOpen(m.gate,lv),r=make('div',{class:'athLater'+(met?' open':'')},p4);
   make('span',{text:m.name},r);make('span',{text:(met?'✓ ':'')+E.gateText(m.gate)},r);
  }
  if(a.start&&(!a.end||a.end>=t)){
   const [p5]=panel('goalsPlan','Plan','Started '+shortDate(a.start)+'. Your older plan and all its logs are still here.');
   const b=make('button',{class:'btn small',type:'button',text:'Go back to my old plan'},p5);b.onclick=()=>{if(!confirm('Switch back to the older weekly plan from today? Everything you logged stays.'))return;if(a.start>=t){delete a.start;delete a.end}else a.end=E.addDays(t,-1);changed()};
  }
 }
 window.eraRenderGoals=renderGoals;
 const baseRender=render;render=function(){baseRender.apply(this,arguments);renderSession();renderIntro();renderSetup()};
 render();
 window.addEventListener('load',()=>render()); // the challenges card arrives after this file
})();
