/* Era v1.14 — Daily Grind: morning activation checklist, Mon–Sat.
   Items and XP live in index.html (GRIND_ITEMS, grindItemsFor, grindAwards). Saved in storage.grind[date]. */
(function(){
 if(!storage.grind||typeof storage.grind!=='object'||Array.isArray(storage.grind))storage.grind={};
 const card=$('dailyGrind');if(!card)return;
 let openDate=null; // a completed day collapses unless the user opens it
 const dayRec=date=>{if(!storage.grind[date])storage.grind[date]={done:{}};if(!storage.grind[date].done)storage.grind[date].done={};return storage.grind[date]};
 // One place to check/uncheck a Daily Grind item. The protein drink also logs (or removes) its protein.
 window.eraGrindSet=(date,key,on)=>{
  const r=dayRec(date),item=GRIND_ITEMS.find(x=>x.key===key);
  if(on)r.done[key]=true;else delete r.done[key];
  if(item?.protein){
   if(!storage.nutrition)storage.nutrition={};
   const day=storage.nutrition[date]||(storage.nutrition[date]={entries:[]});if(!day.entries)day.entries=[];
   const ix=day.entries.findIndex(e=>e.source==='grind-protein');
   if(on&&ix<0)day.entries.push({protein:item.protein,water:0,source:'grind-protein',time:new Date().toISOString()});
   if(!on&&ix>=0)day.entries.splice(ix,1);
  }
  save();
 };
 function lastHang(date){
  const dates=Object.keys(storage.grind).filter(d=>d<date&&Number(storage.grind[d]?.hangSec)>0).sort();
  const d=dates[dates.length-1];return d?{date:d,sec:Number(storage.grind[d].hangSec)}:null;
 }
 function refresh(){
  renderGrind();
  if(typeof renderNutrition==='function')renderNutrition();
  if(typeof renderNudges==='function')renderNudges();
  if(!$('bodyView').hidden)renderBodyProgress();
  if($('reviewContent')?.childNodes.length&&typeof renderWeeklyReview==='function')renderWeeklyReview();
 }
 function renderGrind(){
  // Re-read in case storage was replaced by a backup import.
  if(!storage.grind||typeof storage.grind!=='object')storage.grind={};
  const date=iso(dateFor(selected,week)),items=grindItemsFor(date);
  card.replaceChildren();card.hidden=!items.length;
  if(!items.length)return;
  const rec=storage.grind[date]||{done:{}},done=rec.done||{};
  const count=items.filter(x=>done[x.key]===true).length;
  const head=make('div',{class:'heading'},card);
  const t=make('div',{},head);
  make('div',{class:'eyebrow',text:'DAILY GRIND · NON-NEGOTIABLE'},t);
  make('h2',{id:'grindTitle',text:'Morning activation'},t);
  make('span',{class:'pill'+(count===items.length?' grindDone':''),text:count===items.length?'Done ✓':count+'/'+items.length},head);
  make('p',{class:'fine',text:'First thing after waking up, Mon–Sat.'+(items.some(x=>x.pullup)?' Pull-up progression today.':' No pull-up progression today ('+GRIND_PULLUP_DAYS.join(', ')+').')},card);
  const bar=make('div',{class:'bar'},card);const fill=make('div',{},bar);fill.style.width=Math.round(count/items.length*100)+'%';
  const complete=count===items.length;
  if(complete&&openDate!==date){const show=make('button',{class:'btn small',type:'button',text:'Show checklist','aria-expanded':'false'},card);show.onclick=()=>{openDate=date;renderGrind()};return}
  let pullLabel=false;
  for(const item of items){
   if(item.pullup&&!pullLabel){make('div',{class:'grindSub',text:'PULL-UP PROGRESSION'},card);pullLabel=true}
   const row=make('div',{class:'grindRow'+(done[item.key]?' isDone':'')},card);
   const copy=make('div',{class:'grindCopy'},row);
   make('div',{class:'ex-title',text:item.name},copy);
   const code=PLAN[(new Date(date+'T12:00:00').getDay()+6)%7].d;
   make('div',{class:'hint',text:item.dayDetail?.[code]||item.detail},copy);
   if(item.seconds){
    const prev=lastHang(date);
    const lab=make('label',{class:'grindSec'},copy);
    make('span',{text:'Seconds per hang'},lab);
    const inp=make('input',{type:'number',min:'0',max:'600',step:'5',inputmode:'numeric',placeholder:prev?String(prev.sec):'30'},lab);
    inp.value=rec.hangSec??'';
    inp.onchange=()=>{const r=dayRec(date);const v=Number(inp.value);if(inp.value===''||!(v>0))delete r.hangSec;else r.hangSec=Math.min(600,Math.round(v));save()};
    if(prev)make('span',{class:'fine',text:'Last: '+prev.sec+' sec on '+new Date(prev.date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})+(prev.date<iso(new Date(new Date(date+'T12:00:00').getTime()-6*864e5))?' · try +5 sec this week':'')},copy);
   }
   const b=make('button',{class:'done'+(done[item.key]?' yes':''),type:'button','aria-pressed':String(!!done[item.key]),'aria-label':(done[item.key]?'Undo ':'Mark done: ')+item.name},row);
   b.textContent=done[item.key]?'✓':'Mark done';
   b.onclick=()=>{openDate=date;eraGrindSet(date,item.key,!dayRec(date).done[item.key]);refresh()};
  }
  const actions=make('div',{class:'actions grindActions'},card);
  if(count<items.length){const all=make('button',{class:'btn small',type:'button',text:'Mark all done'},actions);all.onclick=()=>{items.forEach(x=>eraGrindSet(date,x.key,true));refresh()}}
  else{const hide=make('button',{class:'btn small',type:'button',text:'Hide checklist','aria-expanded':'true'},actions);hide.onclick=()=>{openDate=null;renderGrind()};const undo=make('button',{class:'btn small',type:'button',text:'Reset'},actions);undo.onclick=()=>{if(confirm('Clear today’s Daily Grind checks?')){const r=dayRec(date);r.done={};save();refresh()}}}
 }
 const baseRender=render;
 render=function(){baseRender.apply(this,arguments);renderGrind()};
 renderGrind();
})();
