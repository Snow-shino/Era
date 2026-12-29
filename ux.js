/* Era v1.16 — fewer taps: Today card, tap-anywhere rows, one-tap blocks, floating log button,
   haptics and a small celebration when something hits 100%. */
(function(){
 const todayIso=()=>iso(new Date());
 const todayCode=()=>PLAN[(new Date().getDay()+6)%7].d;
 const buzz=()=>{try{navigator.vibrate?.(12)}catch{}};

 /* ---------- toast ---------- */
 const toast=document.createElement('div');toast.className='eraToast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.append(toast);
 let toastTimer=null;
 function showToast(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2600)}
 window.eraCheered=buzz;

 /* ---------- Today numbers ---------- */
 function sessionFor(date){return storage.sessions?.[date]||{done:{}}}
 function todayStats(){
  const date=todayIso(),code=todayCode(),plan=PLAN.find(p=>p.d===code),s=sessionFor(date);
  const ath=window.eraAthleteDay?.(date)||null;
  const vis=ath?Array.from({length:ath.total},(_,i)=>i):visibleIx(plan,s),sessDone=ath?(ath.done?ath.total:ath.count):vis.filter(i=>s.done?.[i]).length;
  const gItems=grindItemsFor(date),gDone=storage.grind?.[date]?.done||{},grindDone=gItems.filter(x=>gDone[x.key]===true).length;
  const water=Math.round(Math.max(0,waterTodayOz())),waterGoal=waterGoalOz();
  const protein=(nutritionToday().entries||[]).reduce((n,x)=>n+(Number(x.protein)||0),0);
  const proteinGoal=typeof eraProteinTarget==='function'?eraProteinTarget():100;
  return {date,code,plan,ath,s,vis,sessDone,gItems,gDone,grindDone,water,waterGoal,protein,proteinGoal};
 }
 function ring(parent,label,value,goal,unit,onTap,aria){
  const pct=goal>0?Math.max(0,Math.min(1,value/goal)):0;
  const b=make('button',{class:'todayTile'+(pct>=1?' full':''),type:'button','aria-label':aria},parent);
  const r=17,c=2*Math.PI*r;
  b.innerHTML=`<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="${r}" class="ringBg"/><circle cx="22" cy="22" r="${r}" class="ringFg" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-pct)}"/></svg>`;
  const t=make('span',{class:'tileText'},b);
  make('strong',{text:pct>=1?'✓ '+value:value+'/'+goal},t);
  make('span',{text:unit?unit.trim()+' '+label.toLowerCase():label},t);
  b.onclick=onTap;
  return b;
 }
 function goToToday(){
  const m=monday(new Date());if(iso(week)!==iso(m)||selected!==todayCode()){week=m;selected=todayCode();render()}
 }
 function scrollToEl(el){if(el)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
 function nextUp(st){
  for(const item of st.gItems)if(st.gDone[item.key]!==true)return {kind:'grind',label:item.name,detail:grindDetail(item,st.date),key:item.key};
  if(st.ath){
   if(st.ath.done)return null;
   if(st.ath.rest)return {kind:'athlete',label:'Rest day',detail:'Tap below once you’ve taken it. It counts.'};
   const it=st.ath.items.find(x=>!x.done);return {kind:'athlete',label:it.name,detail:it.dose};
  }
  const order=DISPLAY_ORDER[st.code]||st.plan.ex.map((_,i)=>i);
  for(const i of order){if(!st.vis.includes(i)||st.s.done?.[i])continue;const ex=st.plan.ex[i];return {kind:'session',label:ex[0],detail:ex[1],ix:i,lift:ex[2]==='lift'}}
  return null;
 }
 const card=document.createElement('section');card.id='todayCard';card.className='panel todayCard';card.setAttribute('aria-labelledby','todayTitle');
 const intro=document.querySelector('#physicalView .physicalIntro');intro?.parentNode.insertBefore(card,intro);
 let prevState={};
 function renderToday(){
  const st=todayStats();
  card.replaceChildren();
  const head=make('div',{class:'todayHead'},card);
  make('h2',{id:'todayTitle',text:'Today'},head);
  make('span',{class:'fine',text:new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})+' · '+(st.ath?.title||st.plan.title)},head);
  const tiles=make('div',{class:'todayTiles'},card);
  if(st.gItems.length)ring(tiles,'Morning',st.grindDone,st.gItems.length,'',()=>{goToToday();scrollToEl($('dailyGrind'))},'Daily Grind '+st.grindDone+' of '+st.gItems.length+'. Open checklist.');
  ring(tiles,'Session',st.sessDone,st.vis.length,'',()=>{goToToday();scrollToEl(document.querySelector('.workoutSessionPanel'))},'Session '+st.sessDone+' of '+st.vis.length+'. Open session.');
  ring(tiles,'Water',st.water,st.waterGoal,' oz',()=>{$('addWater8').click();buzz();showToast('+8 oz water')},'Water '+st.water+' of '+st.waterGoal+' ounces. Tap to add 8 ounces.');
  ring(tiles,'Protein',st.protein,st.proteinGoal,'g',()=>switchTab('nutrition'),'Protein '+st.protein+' of '+st.proteinGoal+' grams. Open nutrition.');
  {const tw=storage.weights?.[st.date];const b=make('button',{class:'todayTile weighTile'+(tw?' full':''),type:'button','aria-label':tw?'Weight today '+tw+' pounds. Tap to change.':'Log today’s weight'},tiles);
   make('span',{class:'weighIcon','aria-hidden':'true',text:'⚖'},b);const t=make('span',{class:'tileText'},b);make('strong',{text:tw?String(tw):'—'},t);make('span',{text:tw?'lb today':'weigh in'},t);
   b.onclick=()=>{window.eraLogWeight?.();renderToday()}}
  {
   if(!storage.steps||typeof storage.steps!=='object')storage.steps={};
   const goal=Number(storage.stepGoal)||8000,h=new Date().getHours(),yd=iso(new Date(Date.now()-864e5));
   const target=h>=17?st.date:(!storage.steps[yd]?yd:null);
   if(target){
    const have=storage.steps[target];
    const row=make('div',{class:'stepsRow'},card);
    const lab=make('label',{class:'stepsLabel'},row);
    make('span',{text:(target===st.date?'Today’s steps':'Yesterday’s steps')+(have?' · '+(have>=goal?'goal hit ✓':Math.round(have/goal*100)+'% of '+goal.toLocaleString()):' · goal '+goal.toLocaleString())},lab);
    const inp=make('input',{type:'number',inputmode:'numeric',min:'0',max:'100000',step:'1',placeholder:'From Garmin','aria-label':(target===st.date?'Today’s':'Yesterday’s')+' steps'},lab);
    if(have)inp.value=have;
    const b=make('button',{class:'btn small main',type:'button',text:have?'Update':'Save'},row);
    const go=()=>{const v=Math.round(Number(inp.value));if(inp.value===''||!Number.isFinite(v)||v<0||v>100000){alert('Enter your step count.');return}storage.steps[target]=v;save();buzz();showToast(v>=goal?'👟 Step goal hit: '+v.toLocaleString():'👟 '+v.toLocaleString()+' steps saved');render()};
    b.onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()};
   }
  }
  const nu=nextUp(st);
  const next=make('div',{class:'todayNext'},card);
  if(!nu){make('strong',{text:'Everything for today is done. Nice work.'},next)}
  else{
   const copy=make('div',{class:'todayNextCopy'},next);
   make('span',{class:'eyebrow',text:'NEXT UP'},copy);
   make('strong',{text:nu.label},copy);
   make('span',{class:'fine',text:nu.detail},copy);
   const b=make('button',{class:'btn main todayDo',type:'button'},next);
   if(nu.kind==='athlete'){b.textContent='Open';b.onclick=()=>{goToToday();scrollToEl(document.querySelector('.workoutSessionPanel'))}}
   else if(nu.kind==='session'&&nu.lift){b.textContent='Log sets';b.onclick=()=>{goToToday();scrollToEl(document.querySelector('.workoutSessionPanel'))}}
   else{b.textContent='Done ✓';b.setAttribute('aria-label','Mark done: '+nu.label);b.onclick=()=>{
    if(nu.kind==='grind'){eraGrindSet(st.date,nu.key,true);renderNutrition()}
    else{if(!storage.sessions[st.date])storage.sessions[st.date]={done:{},sets:{},cardio:'',complete:false,planRevision:3};const s=storage.sessions[st.date];(s.done||(s.done={}))[nu.ix]=true}
    save();buzz();render();
   }}
  }
  // celebrate crossings to 100%
  const now={grind:st.gItems.length&&st.grindDone===st.gItems.length,sess:st.vis.length&&st.sessDone===st.vis.length,water:st.water>=st.waterGoal,protein:st.protein>=st.proteinGoal};
  if(prevState.date===st.date){
   if(now.grind&&!prevState.grind)showToast('🔥 Daily Grind done. That’s the non-negotiable handled.');
   else if(now.sess&&!prevState.sess)showToast('💪 Session complete.');
   else if(now.protein&&!prevState.protein)showToast('🥩 Protein goal hit.');
   else if(now.water&&!prevState.water)showToast('💧 Water goal hit.');
  }
  prevState=Object.assign({date:st.date},now);
 }

 /* ---------- one-tap block completion ---------- */
 function addBlockButtons(){
  document.querySelectorAll('#exerciseList details.circuitGroup').forEach(g=>{
   if(g.classList.contains('circuitComplete')||!g.dataset.members)return;
   const body=g.querySelector('.circuitBody');if(!body||body.querySelector('.blockDone'))return;
   const b=make('button',{class:'btn small blockDone',type:'button',text:'✓ Finish this block'},body);
   b.onclick=()=>{const s=data();g.dataset.members.split(',').map(Number).forEach(j=>s.done[j]=true);save();buzz();
    // keep the next unfinished block open
    render();const next=document.querySelector('#exerciseList details.circuitGroup:not(.circuitComplete)');if(next){next.open=true}};
  });
 }

 /* ---------- tap anywhere on a row to check it ---------- */
 document.addEventListener('click',e=>{
  if(e.target.closest('input,select,textarea,label,a,.iconbtn,.sets,.setBtns'))return;
  const btn=e.target.closest('button.done');
  if(btn){buzz();return}
  const row=e.target.closest('#exerciseList .exercise .ex-top, #dailyGrind .grindRow');
  if(!row)return;
  const b=row.querySelector('button.done');
  if(b&&!e.target.closest('button')){b.click()}
 });

 /* ---------- floating log button ---------- */
 const fab=make('button',{class:'eraFab',type:'button','aria-label':'Log a workout','aria-haspopup':'dialog'},document.body);
 fab.innerHTML='<span aria-hidden="true">+</span>';
 fab.onclick=()=>$('openLogWorkout')?.click();
 $('quickLogWorkout')?.remove();

 /* ---------- tab-aware layout ---------- */
 const baseSwitch=switchTab;
 switchTab=function(n){baseSwitch(n);const mode=['schedule','physical','nutrition','body','goals','boards','videos','studio'].includes(n)?n:'physical';
  document.body.dataset.tab=mode;fab.hidden=mode!=='physical';if(mode==='physical')renderToday()};
 for(const n of ['schedule','physical','nutrition','body','goals','boards','videos','studio'])$(n+'Tab').onclick=()=>switchTab(n);
 document.body.dataset.tab='physical';

 const baseRender=render;
 render=function(){baseRender.apply(this,arguments);addBlockButtons();renderToday()};
 const baseNutrition=renderNutrition;
 renderNutrition=function(){baseNutrition.apply(this,arguments);if(document.body.dataset.tab==='physical')renderToday()};
 render();
 // keep "today" honest after midnight or when the app returns from the background
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderToday()});
})();
