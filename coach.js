/* Era v1.27 — coach review on screen, the quick daily log, and the check-in you can copy.
   Rules live in coach-core.js. Data: storage.coach {since,off,reviews,focus}, storage.sleep, storage.energy (all in backups). */
(function(){
 const C=EraCoach,E=EraAthlete,todayIso=()=>iso(new Date());
 const S=()=>storage.coach=C.normalize(storage.coach);
 const toast=t=>{const x=document.querySelector('.eraToast');if(!x)return;x.textContent=t;x.classList.add('show');clearTimeout(x._h);x._h=setTimeout(()=>x.classList.remove('show'),2800)};
 const nice=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
 for(const k of ['sleep','energy'])if(!storage[k]||typeof storage[k]!=='object'||Array.isArray(storage[k]))storage[k]={};
 if(!S().since){S().since=todayIso();save()}

 function snapshot(end){
  storage.athlete=E.normalize(storage.athlete);
  return {athlete:storage.athlete,tests:storage.tests||{},nutrition:storage.nutrition||{},weights:storage.weights||{},steps:storage.steps||{},sleep:storage.sleep||{},energy:storage.energy||{},custom:Array.isArray(storage.custom)?storage.custom:[],
   goals:{water:waterGoalOz(end),waterTop:Math.max(80,window.eraWaterTop?.()||0),steps:stepGoalOn(end),protein:window.eraProteinTarget?.()||100},food:window.eraFood?.()||null,creatineSince:window.eraCreatineSince?.()||null,creatine:storage.habits?.creatine||{},extra:window.eraCheckinExtra?.()||[],
   grindFull:d=>{const it=grindItemsFor(d),done=storage.grind?.[d]?.done||{};return it.length>0&&it.every(i=>done[i.key]===true)}};
 }
 function refresh(){save();render();window.eraRenderPlan?.();renderNutrition();window.eraRenderGoals?.()}

 /* ---------- applying a change, and taking it back ---------- */
 function apply(ch){
  const a=storage.athlete,p=ch.apply;
  if(ch.kind==='water'||ch.kind==='steps')setDailyGoal(ch.kind,p.to,ch.from);
  else if(ch.kind==='kcal'){storage.nutritionPlan.kcalAdj=(Number(storage.nutritionPlan.kcalAdj)||0)+p.add}
  else if(ch.kind==='lift')a.tune.push(Object.assign({id:ch.id,ex:ch.key,d:ch.from},p));
  else if(ch.kind==='rest')a.tune.push({id:ch.id,ex:ch.key,d:ch.from,kind:'rest',until:p.until});
  else if(ch.kind==='climb')a.mix=p.mix;
  else if(ch.kind==='focus')S().focus={id:ch.id,key:p.key,need:p.need,from:ch.from,until:E.addDays(ch.from,6)};
 }
 function undo(ch){
  const a=storage.athlete,p=ch.apply,t=todayIso();
  if(ch.kind==='water'||ch.kind==='steps')setDailyGoal(ch.kind,p.was,ch.from>t?ch.from:t);
  else if(ch.kind==='kcal')storage.nutritionPlan.kcalAdj=(Number(storage.nutritionPlan.kcalAdj)||0)-p.add;
  else if(ch.kind==='lift'||ch.kind==='rest')a.tune=a.tune.filter(x=>x.id!==ch.id);
  else if(ch.kind==='climb'){if(p.was)a.mix=p.was;else delete a.mix}
  else if(ch.kind==='focus'&&S().focus?.id===ch.id)S().focus=null;
  ch.undone=true;
 }
 // Only the newest change of a kind can be taken back, so an old undo never overwrites a newer choice.
 const canUndo=ch=>!ch.undone&&!ch.closed&&!S().reviews.some(r=>r.changes.some(z=>z!==ch&&!z.undone&&z.kind===ch.kind&&(ch.kind!=='lift'||z.key===ch.key)&&z.from>ch.from));
 function runReview(){
  const c=S(),end=C.due(c,new Date());if(!end)return false;
  const r=C.review(snapshot(end),c,end,E.addDays(todayIso(),1));
  for(const ch of r.changes)apply(ch);
  c.reviews.push(r);c.reviews=c.reviews.slice(-24);save();return true;
 }

 /* ---------- quick daily log ---------- */
 const logCard=document.createElement('section');logCard.className='panel dayLog';logCard.id='dayLog';logCard.setAttribute('aria-labelledby','dayLogTitle');
 const card=document.createElement('section');card.className='panel coachCard';card.id='coachCard';card.setAttribute('aria-labelledby','coachTitle');
 $('todayCard').after(logCard);
 // At the gym the session comes first, so the review sits below it and only moves up while it is new.
 window.eraPlaceCards=()=>{
  const l=S().reviews.slice(-1)[0],p=document.querySelector('.workoutSessionPanel'),g=$('dailyGrind'),low=p.compareDocumentPosition(g)&4?g:p,life=$('lifeCard'),spot=l&&!l.seen?logCard:low;
  if($('todayCard').nextElementSibling!==logCard)$('todayCard').after(logCard);
  if(spot.nextElementSibling!==card)spot.after(card);
  if(life){const at=spot===low?card:low;if(at.nextElementSibling!==life)at.after(life);const pot=$('potCard');if(pot&&life.nextElementSibling!==pot)life.after(pot)}
 };
 const eaten=k=>(nutritionToday().entries||[]).reduce((n,x)=>n+(Number(x[k])||0),0);
 function renderLog(){
  const t=todayIso(),late=new Date().getHours()>=17,simple=storage.nutritionPlan?.mode==='simple';logCard.replaceChildren();
  const h=make('div',{class:'heading'},logCard);make('h2',{id:'dayLogTitle',text:late?'Tonight’s log':'Quick log'},h);
  const left=[];if(late&&!(Number(storage.steps?.[t])>0))left.push('steps');if(!(storage.sleep[t]>0))left.push('sleep');if(!storage.energy[t])left.push('energy');if(!simple&&!eaten('kcal'))left.push('food');
  make('span',{class:'pill'+(left.length?'':' grindDone'),text:left.length?left.length+' left':'All in ✓'},h);
  window.eraLogTop?.(logCard,t);
  const r=make('div',{class:'dayRow nightRow'},logCard);
  const leftSide=make('div',{},r);make('span',{text:'Sleep last night'},leftSide);
  const status=make('small',{'aria-live':'polite'},leftSide);
  const fields=make('div',{class:'nightFields',role:'group','aria-label':'Sleep last night'},r);
  const parts=C.sleepParts(storage.sleep[t]);
  const unit=(i,unit,label)=>{
   const l=make('label',{},fields);
   const input=make('input',{type:'text',inputmode:'numeric',placeholder:'00',autocomplete:'off','aria-label':label+' of sleep last night',enterkeyhint:i?'done':'next'},l);
   input.value=parts[i];l.append(unit);input.onfocus=()=>input.select();return input;
  };
  const hours=unit(0,'hr','Hours'),minutes=unit(1,'min','Minutes');
  function commit(){
   const v=C.sleepHours(hours.value,minutes.value),bad=Number.isNaN(v);
   for(const f of [hours,minutes])f.setAttribute('aria-invalid',String(bad));
   if(bad){status.textContent='Use 0–59 min, up to 16h. Not saved.';return}
   if(v===null){delete storage.sleep[t]}else storage.sleep[t]=v;
   if(!save()){status.textContent='Not saved';return}
   status.textContent=v===null?'Cleared':'Saved · '+C.sleepText(v);
   // Don't re-render while moving from hours to minutes: it destroys focus.
   const n=left.filter(k=>k!=='sleep').length+(v===null?1:0),pill=h.querySelector('.pill');
   pill.textContent=n?n+' left':'All in ✓';pill.classList.toggle('grindDone',!n);
   window.renderSchedule?.();drawNights();
  }
  hours.onchange=minutes.onchange=commit;
  hours.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();minutes.focus()}};
  minutes.onkeydown=e=>{if(e.key==='Enter')minutes.blur()};
  const history=make('details',{class:'nightHistory'},logCard);
  make('summary',{text:'Last 7 nights · sleep & energy'},history);
  const nights=make('div',{},history);
  function drawNights(){
   nights.replaceChildren();
   for(const day of C.span(t,7).reverse()){
    const n=Number(storage.sleep[day]),row=make('div',{class:'nightLog'},nights);
    make('span',{text:E.code(day)},row);
    const bar=make('div',{class:'bar'},row);make('div',{},bar).style.width=Math.max(0,Math.min(100,(n||0)*10))+'%';
    make('strong',{text:C.sleepText(n)},row);
    make('span',{text:['—','Low','OK','Good'][storage.energy[day]]||'—'},row);
   }
  }
  drawNights();
  const e=make('div',{class:'dayRow'},logCard);make('span',{text:'Energy today'},e);const g=make('div',{class:'logChips',role:'group','aria-label':'Energy today'},e);
  for(const [v,n] of [[1,'Low'],[2,'OK'],[3,'Good']]){const b=make('button',{class:'chip',type:'button','aria-pressed':String(storage.energy[t]===v),text:n},g);b.onclick=()=>{if(storage.energy[t]===v)delete storage.energy[t];else storage.energy[t]=v;save();renderLog()}}
  const goal=window.eraProteinTarget?.()||100,p=Math.round(eaten('protein')),pr=make('div',{class:'dayRow'},logCard);
  make('span',{text:p>=goal?'Protein '+p+' g, goal hit ✓':'Protein '+p+' of '+goal+' g, '+(goal-p)+' to go'},pr);
  const pc=make('div',{class:'logChips'},pr);for(const n of [15,30]){const b=make('button',{class:'chip',type:'button',text:'+'+n+' g'},pc);b.onclick=()=>{nutritionToday().entries.push({protein:n,water:0,source:'quick:log',time:new Date().toISOString()});refresh()}}
  if(!simple){
   const f=window.eraFood?.(),k=Math.round(eaten('kcal')),fr=make('div',{class:'dayRow'},logCard),fl=make('label',{},fr);make('span',{text:'Food '+(k?k.toLocaleString():'0')+(f?.kcal?' of about '+f.kcal.toLocaleString():'')+' calories'},fl);
   const i=make('input',{type:'number',inputmode:'numeric',min:'0',max:'5000',step:'10',placeholder:'add','aria-label':'Add calories'},fl);
   const b=make('button',{class:'btn small',type:'button',text:'Add'},fr);b.onclick=()=>{const n=Math.round(Number(i.value));if(!(n>0&&n<=5000)){i.focus();return}nutritionToday().entries.push({protein:0,water:0,kcal:n,time:new Date().toISOString()});refresh()};
  }
  if(late&&!(Number(storage.steps?.[t])>0))make('p',{class:'fine',text:'Steps go in the box on the Today card, just above.'},logCard);
 }

 /* ---------- review card ---------- */
 let open=false,showCopy=false,ticks={};
 function changeRow(parent,ch){
  const w=make('div',{class:'coachChange'+(ch.undone?' off':'')},parent),c=make('div',{},w);make('strong',{text:ch.title},c);make('p',{class:'fine',text:ch.undone?'Undone. It stays as it was.':ch.why},c);
  if(canUndo(ch)){const b=make('button',{class:'btn small',type:'button',text:'Undo','aria-label':'Undo: '+ch.title},w);b.onclick=()=>{undo(ch);refresh();toast('Put back as it was.')}}
 }
 function body(parent,r){
  make('div',{class:'logLabel',text:'WHAT WENT WELL'},parent);const ul=make('ul',{class:'coachList'},parent);for(const x of r.good)make('li',{text:x},ul);
  if(r.changes.length){make('div',{class:'logLabel',text:r.changes.length===1?'ONE CHANGE':'TWO CHANGES'},parent);for(const x of r.changes)changeRow(parent,x)}
  for(const x of r.notes)make('p',{class:'athNote',text:x},parent);
 }
 function renderCoach(){
  const c=S(),t=todayIso(),last=c.reviews[c.reviews.length-1],fresh=last&&!last.seen;window.eraPlaceCards();card.replaceChildren();
  const h=make('div',{class:'heading'},card);make('h2',{id:'coachTitle',text:last?E.code(last.d)==='Wed'?'Wednesday review':'Sunday review':'Your coach review'},h);
  make('span',{class:'pill',text:c.off?'Paused':fresh?'New':'Next: '+E.code(C.nextSlot(new Date()))+' 6 PM'},h);
  const f=C.focusState(snapshot(t),c.focus,t);
  if(f&&!f.over){const w=make('div',{class:'coachFocus'},card),r=make('div',{class:'athRow'},w);make('strong',{text:c.focus.key==='proteinHit'?'Hit your protein goal':c.focus.key==='creatine'?'Take your creatine':'Log '+C.COUNT[c.focus.key].name.toLowerCase()},r);make('span',{class:'athHint',text:f.hit?'Done ✓':f.have+' of '+f.need+' days'},r);make('div',{},make('div',{class:'bar'},w)).style.width=Math.min(100,f.have/f.need*100)+'%'}
  if(!last)make('p',{class:'fine',text:'Every Wednesday and Sunday evening, or the next time you open Era after that, your logs get read and one or two things change. You see why each time, and every change has an undo.'},card);
  else if(fresh){make('p',{class:'fine',text:nice(last.d)},card);body(card,last);const b=make('button',{class:'btn main',type:'button',text:'Got it'},card);b.onclick=()=>{last.seen=true;save();renderCoach()}}
  else{const d=make('details',{},card);d.open=open;d.addEventListener('toggle',()=>{open=d.open});make('summary',{text:nice(last.d)+': '+(last.changes.filter(x=>!x.undone).length||'no')+' change'+(last.changes.filter(x=>!x.undone).length===1?'':'s')},d);body(d,last)}
  const a=make('div',{class:'actions'},card),cp=make('button',{class:'btn small',type:'button',text:showCopy?'Close check-in':'Copy my check-in','aria-expanded':String(showCopy)},a);cp.onclick=()=>{showCopy=!showCopy;renderCoach()};
  const off=make('button',{class:'btn small',type:'button',text:c.off?'Turn reviews on':'Pause reviews'},a);off.onclick=()=>{c.off=!c.off;if(!c.off)c.since=t;save();renderCoach()};
  if(showCopy)copyBox();
 }
 function copyBox(){
  const t=todayIso(),parts=C.checkin(snapshot(t),S(),t);for(const p of parts)if(p.k in ticks)p.on=ticks[p.k];
  const w=make('div',{class:'coachCopy'},card);make('p',{class:'fine',text:'A short summary of the last 7 days to paste to your coach. Tick what goes in. Nothing leaves this phone until you paste it somewhere.'},w);
  for(const p of parts){const l=make('label',{class:'resetCheck'},w),i=make('input',{type:'checkbox'},l);i.checked=p.on;make('span',{text:p.name},l);i.onchange=()=>{ticks[p.k]=p.on=i.checked;ta.value=C.checkinText(parts,t)}}
  const ta=make('textarea',{class:'coachText',rows:'10',readonly:'','aria-label':'Check-in text'},w);ta.value=C.checkinText(parts,t);
  const b=make('button',{class:'btn main',type:'button',text:'Copy'},w);
  b.onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true}catch{ta.focus();ta.select();try{ok=document.execCommand('copy')}catch{}}toast(ok?'Copied. Paste it in your chat.':'Press and hold the text to copy it.')};
 }
 window.eraCoachNudge=()=>{const r=S().reviews,l=r[r.length-1];return l&&!l.seen?{id:'coach',title:'Your review is ready',detail:l.changes.length?l.changes[0].title+'.':'See what went well.',action:'Open review'}:null};
 window.eraOpenCoach=()=>{switchTab('physical');card.scrollIntoView({behavior:'smooth',block:'start'})};
 // A new weight goal starts its calories fresh, so the old steps can't be undone on top of it.
 window.eraCoachGoalChanged=()=>{for(const r of S().reviews)for(const c of r.changes)if(c.kind==='kcal')c.closed=true};
 window.eraRenderLog=renderLog;
 function all(){runReview();renderLog();renderCoach()}
 const baseRender=render;render=function(){baseRender.apply(this,arguments);if(!logCard.contains(document.activeElement)||document.activeElement.tagName==='BUTTON')renderLog();if(!card.contains(document.activeElement)||document.activeElement.tagName==='BUTTON')renderCoach()};
 const baseFood=renderNutrition;renderNutrition=function(){baseFood.apply(this,arguments);if(!logCard.contains(document.activeElement)||document.activeElement.tagName==='BUTTON')renderLog()};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&runReview())refresh()});
 if(runReview())refresh();else all();
 renderNudges();
})();
