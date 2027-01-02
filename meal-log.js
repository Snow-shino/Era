// Local-only meal cards. Fragments are not HTTP parameters. Always preview;
// no automatic writes, scripts, network calls or markup from incoming text.
const EraMeals=(()=>{
 const keys=['kcal','protein','carbs','fat','satFat','sodium','addedSugar'];
 const limits=[5000,500,1000,500,500,20000,500];
 const has=(e,k)=>e?.[k]!=null&&e[k]!==''&&Number.isFinite(+e[k]);
 const isoDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 function parse(hash,today){
  if(!hash.startsWith('#meals='))return null;
  if(hash.length>5400)throw Error('This meal link is too long.');
  const q=new URLSearchParams(hash.slice(1)),d=q.get('meals'),items=q.getAll('item'),seen=new Set();
  if(!isoDate(d)||d>today||!items.length||items.length>8)throw Error('Check the meal date and items.');
  const entries=items.map(s=>{
   const parts=s.split('|'),[id,name,basis,...nums]=parts;
   if(parts.length<5||nums.length>keys.length||!/^[A-Za-z0-9_-]{1,32}$/.test(id)||seen.has(id)||!name?.trim()||name.length>140||/[\x00-\x1f]/.test(name)||!['E','L'].includes(basis))throw Error('Invalid or repeated meal.');
   seen.add(id);
   const e={mealId:id,label:name.trim(),estimate:basis==='E',water:0,source:'meal'};
   nums.forEach((v,i)=>{
    if(v==='')return;
    if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(v)||Number(v)>limits[i])throw Error('Check the nutrition values.');
    e[keys[i]]=Number(v);
   });
   if(!has(e,'protein')&&!has(e,'kcal'))throw Error('A meal needs calories or protein.');
   return e;
  });
  return {date:d,entries};
 }
 function totals(entries){
  const list=entries.filter(e=>e&&(e.mealId||+e.kcal>0||+e.protein>0||+e.carbs>0||+e.fat>0));
  const t={count:list.length,approx:list.some(e=>e.estimate),partial:{}};
  for(const k of keys){
   const found=list.filter(e=>has(e,k));t.partial[k]=found.length!==list.length;
   t[k]=found.length?Math.round(100*found.reduce((s,e)=>s+Number(e[k]),0))/100:null;
  }
  return t;
 }
 function fresh(existing,incoming){
  const saved=new Set(existing.map(x=>x?.mealId));
  return incoming.filter(x=>!saved.has(x.mealId));
 }
 return {keys,parse,totals,fresh,has};
})();
if(typeof module!=='undefined')module.exports=EraMeals;
if(typeof window!=='undefined'&&typeof storage!=='undefined')(function(){
 const M=EraMeals,now=()=>iso(new Date()),view=$('nutritionView');
 const dashboard=make('section',{id:'fuel',class:'panel fuel','aria-label':'Nutrition dashboard'});
 view.prepend(dashboard);
 const review=make('section',{id:'mealReview',class:'panel fuel',hidden:''});view.prepend(review);
 const list=d=>Array.isArray(storage.nutrition?.[d]?.entries)?storage.nutrition[d].entries:[];
 const val=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
 const stamp=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
 const el=(parent,tag,cls,text)=>make(tag,{class:cls,...text!=null?{text}:{}},parent);
 const btn=(parent,text,fn,cls='btn small')=>{const b=make('button',{class:cls,type:'button',text},parent);b.onclick=fn;return b};
 const pct=(v,g)=>g>0?Math.min(100,Math.max(0,100*v/g)):0;
 const macro=(e,k,unit)=>M.has(e,k)?val(e[k])+unit:'—';
 const portions=e=>[M.has(e,'kcal')?val(e.kcal)+' kcal':null,...[['protein','protein'],['carbs','carbs'],['fat','fat']].map(([k,t])=>M.has(e,k)?val(e[k])+' g '+t:null)].filter(Boolean).join(' · ');
 const notes=e=>[['satFat',' g saturated fat'],['sodium',' mg sodium'],['addedSugar',' g added sugar']].filter(([k])=>M.has(e,k)).map(([k,t])=>val(e[k])+t).join(' · ');
 let selectedDate=null;
 function entry(parent,e){
  const card=el(parent,'div','foodEntry');
  el(card,'strong','foodName',e.label||String(e.source||'Nutrition entry').replace(/^quick:/,''));
  const values=el(card,'div','foodSummary',(e.estimate?'Estimate · ':'')+portions(e));
  if(notes(e))el(card,'div','foodMicro',notes(e));
  return card;
 }
 function paint(){
  const today=now(),d=selectedDate||today,entries=list(d),s=M.totals(entries),plan=storage.nutritionPlan||{};
  const g=Number(plan.displayKcal)||window.eraFood?.()?.kcal||0,pg=window.eraProteinTarget?.()||0;
  dashboard.replaceChildren();
  const head=el(dashboard,'div','fuelHead');
  el(head,'div','eyebrow',d===today?'TODAY · '+stamp(d):stamp(d));
  if(d!==today)btn(head,'Today',()=>{selectedDate=null;paint()});
  const main=el(dashboard,'div','fuelMain'),copy=el(main,'div','fuelCopy');
  el(copy,'div','fuelLabel','Calories');
  const number=el(copy,'div','fuelNumbers');
  el(number,'b','fuelBig',(s.approx?'≈':'')+(s.kcal==null&&s.count?'—':val(s.kcal||0)));
  if(g)el(number,'span','fuelGoal',' / '+val(g));
  el(copy,'small','foodMicro',s.partial.kcal?'Some foods lack calories':!g?'kcal logged':s.kcal>g?val(s.kcal-g)+' kcal over target':val(g-(s.kcal||0))+' kcal to target');
  const ring=el(main,'div','fuelRing');
  ring.style.setProperty('--fill',pct(s.kcal,g)+'%');
  el(ring,'b','',g&&s.kcal!=null?Math.round(s.kcal/g*100)+'%':g&&!s.count?'0%':'kcal');
  const stats=el(dashboard,'div','fuelStats');
  for(const [k,name] of [['protein','Protein'],['carbs','Carbs'],['fat','Fat']]){
   const tile=el(stats,'div','fuelTile');el(tile,'span','fuelLabel',name);
   el(tile,'b','',macro(s,k,'g'));el(tile,'small','foodMicro',k==='protein'&&pg?'of '+val(pg)+'g':s.partial[k]?'partial':'logged');
  }
  const bar=el(dashboard,'div','fuelProtein');el(bar,'i','').style.width=pct(s.protein,pg)+'%';
  el(dashboard,'div','fuelLabel chartTitle','7 days · tap a day for its meals');
  const history=el(dashboard,'div','fuelChart'),ds=EraCoach.span(today,7);
  const data=ds.map(x=>M.totals(list(x))),max=Math.max(g,1,...data.map(t=>t.kcal||0));
  ds.forEach((day,i)=>{
   const v=data[i].kcal;
   const b=btn(history,'',()=>{selectedDate=day===today?null:day;paint()},'fuelColumn');
   b.setAttribute('aria-label',stamp(day)+': '+(v==null?'no calories logged':v+' kcal'));
   b.setAttribute('aria-pressed',String(d===day));
   const bg=el(b,'span','fuelTrack');el(bg,'i','').style.height=pct(v,max)+'%';
   el(b,'span','',EraAthlete.code(day).slice(0,2));
  });
  const target=el(dashboard,'details','fuelTarget');
  el(target,'summary','',g?'Change chart target':'Set chart target');
  el(target,'p','foodMicro','Display only. Leave blank to use your plan. This does not change coaching or nutrition mode.');
  const form=el(target,'form','fuelHead');
  const input=make('input',{type:'number',inputmode:'numeric',min:'1',max:'20000',step:'1',placeholder:'Daily kcal','aria-label':'Daily calorie chart target'},form);
  input.value=plan.displayKcal||'';
  make('button',{class:'btn small',type:'submit',text:'Save target'},form);
  form.onsubmit=event=>{event.preventDefault();if(input.value==='')delete plan.displayKcal;else plan.displayKcal=+input.value;storage.nutritionPlan=plan;save();paint()};
  if(s.count){
   el(dashboard,'div','fuelLabel chartTitle','Food log · '+stamp(d));
   entries.forEach((e,i)=>{
    if(!e||!(e.mealId||e.protein||e.kcal||e.carbs||e.fat))return;
    const card=entry(dashboard,e);
    if(e.mealId)btn(card,'Remove',()=>{
     if(!confirm('Remove this food from '+stamp(d)+'?'))return;
     if(list(d)[i]!==e){paint();return}
     entries.splice(i,1);save();renderNutrition();window.renderSchedule?.()
    },'foodRemove');
   });
   if(s.approx||Object.values(s.partial).some(Boolean))el(dashboard,'div','foodMicro','≈ Estimate · Missing values are not assumed to be zero.');
  }
 }
 const old=renderNutrition;renderNutrition=function(){old.apply(this,arguments);paint()};
 function clearLink(){
  history.replaceState(null,'',location.pathname+location.search);
  review.hidden=true;review.replaceChildren();
 }
 function incoming(){
  review.hidden=true;review.replaceChildren();
  if(!location.hash.startsWith('#meals='))return;
  switchTab('nutrition');review.hidden=false;
  let packet;
  try{packet=M.parse(location.hash,now())}catch(error){
   el(review,'p','',error.message+' No meals saved.');btn(review,'Dismiss',clearLink);review.scrollIntoView();return;
  }
  const d=packet.date,missing=M.fresh(list(d),packet.entries);
  selectedDate=d===now()?null:d;paint();
  el(review,'div','eyebrow',stamp(d)+' · REVIEW');
  el(review,'h2','',missing.length?'Add to food log':'Already in your log');
  if(missing.length){
   missing.forEach(e=>entry(review,e));
   const t=M.totals(missing);
   el(review,'div','foodTotal',(t.approx?'≈ ':'')+portions(t));
   if(missing.length<packet.entries.length)el(review,'p','foodMicro','Already saved items will not be added twice.');
   const row=el(review,'div','foodButtons');
   btn(row,'Save to ERA',()=>{
    // Never overwrite another tab’s newer day or report a save if storage failed.
    try{
     const before=localStorage.getItem(KEY),snapshot=JSON.parse(before||'{}');
     if(JSON.stringify(snapshot.nutrition?.[d]?.entries||[])!==JSON.stringify(list(d)))throw Error('Changed day');
     const incoming=M.fresh(list(d),missing);
     if(!incoming.length){clearLink();paint();return}
     const next=[...list(d),...incoming.map(e=>({...e,time:new Date().toISOString()}))];
     const data={...storage,nutrition:{...storage.nutrition,[d]:{...storage.nutrition?.[d],entries:next}}};
     if(before!==localStorage.getItem(KEY))throw Error('Changed data');
     // Keep all unrelated records from the latest on-disk snapshot.
     if(before){
      snapshot.nutrition??={};snapshot.nutrition[d]={...snapshot.nutrition[d],entries:next};
     }
     const raw=JSON.stringify(before?snapshot:data);
     localStorage.setItem(KEY,raw);if(localStorage.getItem(KEY)!==raw)throw Error('Storage');
     storage={...storage,...JSON.parse(raw)};
    }catch{
     review.querySelector('.foodError')||el(review,'p','foodError','Save not confirmed. Check device storage and reload this link to review the log.');return;
    }
    clearLink();renderNutrition();window.renderSchedule?.();
    const msg=el(review,'strong','','✓ Saved to '+stamp(d));review.hidden=false;review.setAttribute('role','status');
    msg.scrollIntoView({block:'center'});
   },'btn main');
   btn(row,'Cancel',clearLink);
  }else btn(review,'View log',clearLink);
  review.scrollIntoView({block:'start'});
 }
 // A link may open a new mobile tab. Mirror saved nutrition there and back
 // so the older open tab doesn't clobber a meal with its next quick log.
 window.addEventListener('storage',event=>{
  if(event.key!==KEY||!event.newValue)return;
  try{
   const data=JSON.parse(event.newValue);
   if(data.nutrition&&JSON.stringify(storage.nutrition)!==JSON.stringify(data.nutrition)){
    storage.nutrition=data.nutrition;renderNutrition();window.renderSchedule?.();
   }
  }catch{}
 });
 window.addEventListener('hashchange',incoming);
 paint();incoming();
})();
