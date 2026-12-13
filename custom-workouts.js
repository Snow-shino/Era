/* Era v1.13 — log your own workouts (hikes, runs, lifting, climbing, anything).
   Saved in storage.custom inside the main training record, so it is included in backups.
   XP rules and muscle maps live in index.html (XP_RULES, ERA_ACTIVITIES, DB_TO_GROUP). */
(function(){
 if(!Array.isArray(storage.custom))storage.custom=[];
 const GROUP_NAME=Object.fromEntries(BODY_GROUPS.map(g=>[g.key,g.name]));
 const ORDER=['hike','run','walk','bike','climb','ski','snowshoe','swim','row','yoga','strength','other'];
 const TYPE_META=Object.assign({strength:{name:'Lifting',icon:'🏋'}},ERA_ACTIVITIES);
 const ALIASES={rdl:'romanian deadlift',ohp:'overhead press',db:'dumbbell',bb:'barbell',kb:'kettlebell',pullup:'pullups',pushup:'pushups',bench:'bench press',dips:'dips'};
 // Everyday gym staples float to the top of search results.
 const COMMON=new Set(['Barbell_Squat','Goblet_Squat','Barbell_Deadlift','Romanian_Deadlift','Barbell_Bench_Press_-_Medium_Grip','Dumbbell_Bench_Press','Incline_Dumbbell_Press','Pushups','Pullups','Chin-Up','Wide-Grip_Lat_Pulldown','Seated_Cable_Rows','Bent_Over_Barbell_Row','One-Arm_Dumbbell_Row','Standing_Military_Press','Dumbbell_Shoulder_Press','Side_Lateral_Raise','Dumbbell_Bicep_Curl','Hammer_Curls','Triceps_Pushdown','Dips_-_Triceps_Version','Leg_Press','Leg_Extensions','Lying_Leg_Curls','Dumbbell_Lunges','Barbell_Hip_Thrust','Barbell_Glute_Bridge','Standing_Calf_Raises','Plank','Hanging_Leg_Raise','Cable_Crunch','Face_Pull','Farmers_Walk','One-Arm_Kettlebell_Swings','Dumbbell_Step_Ups','Split_Squat_with_Dumbbells']);
 let db=null,dbPromise=null,draft=null,editingId=null;
 const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]/g,'');
 const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

 function loadDb(){
  if(db)return Promise.resolve(db);
  if(!dbPromise)dbPromise=fetch('./exercises.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(j=>{
   db=j.exercises.map(x=>Object.assign(x,{key:norm(x.n)}));return db;
  }).catch(e=>{dbPromise=null;throw e});
  return dbPromise;
 }
 function searchDb(q){
  if(!db)return [];
  const words=q.toLowerCase().split(/\s+/).filter(Boolean).flatMap(w=>(ALIASES[w]||w).split(' ')).map(norm).filter(Boolean);
  if(!words.length)return [];
  const hits=[];
  for(const x of db){
   if(!words.every(w=>x.key.includes(w)))continue;
   let score=x.n.length;
   if(COMMON.has(x.id))score-=60;
   if(x.key.startsWith(words[0]))score-=20;
   if(x.c==='x')score+=30;
   if(x.c==='o'||x.c==='m')score+=15;
   hits.push([score,x]);
  }
  return hits.sort((a,b)=>a[0]-b[0]).slice(0,8).map(h=>h[1]);
 }
 const muscleText=m=>{
  const p=(m.p||[]).map(g=>GROUP_NAME[g]).join(', '),s=(m.s||[]).map(g=>GROUP_NAME[g]).join(', ');
  return p?(p+(s?' · also '+s:'')):'No tracked muscle group';
 };
 function xpSummary(w){
  const totals={};
  for(const a of customWorkoutAwards(w)){
   const second=Math.round(a.base*XP_RULES.secondaryShare);
   for(const g of a.muscles.p)totals[g]=(totals[g]||0)+a.base;
   for(const g of a.muscles.s)if(!a.muscles.p.includes(g))totals[g]=(totals[g]||0)+second;
  }
  return Object.entries(totals).sort((a,b)=>b[1]-a[1]);
 }
 const xpLine=w=>{const t=xpSummary(w);return t.length?t.map(([g,n])=>GROUP_NAME[g]+' +'+n).join(' · '):'No XP yet'};

 /* ---------- Day list under the training session ---------- */
 function renderLogged(){
  const list=$('loggedList');if(!list)return;
  const date=iso(dateFor(selected,week));
  const items=storage.custom.filter(w=>w&&w.date===date);
  list.replaceChildren();
  if(!items.length){make('p',{class:'fine',text:'Hikes, runs, extra lifts, anything outside the plan. Logged workouts earn body XP.'},list);return}
  for(const w of items){
   const meta=TYPE_META[w.type]||TYPE_META.other;
   const b=make('button',{class:'loggedCard',type:'button','aria-label':'Edit '+meta.name+(w.title?' '+w.title:'')},list);
   make('span',{class:'loggedIcon','aria-hidden':'true',text:meta.icon},b);
   const body=make('span',{class:'loggedBody'},b);
   const bits=[];
   if(w.minutes)bits.push(w.minutes+' min');
   if(w.distance)bits.push(w.distance+' mi');
   if(w.elevation)bits.push(Number(w.elevation).toLocaleString()+' ft gain');
   if(w.type==='strength')bits.push((w.exercises||[]).length+' exercise'+((w.exercises||[]).length===1?'':'s'));
   make('strong',{text:meta.name+(w.title?' · '+w.title:'')},body);
   make('span',{class:'loggedMeta',text:bits.join(' · ')},body);
   make('span',{class:'loggedXp',text:xpLine(w)},body);
   b.onclick=()=>openSheet(w.id);
  }
 }

 /* ---------- Log / edit sheet ---------- */
 const overlay=document.createElement('div');
 overlay.id='logOverlay';overlay.className='logOverlay';overlay.hidden=true;
 overlay.innerHTML='<button class="logBackdrop" type="button" aria-label="Close workout log"></button><section class="logSheet" role="dialog" aria-modal="true" aria-labelledby="logTitle"><div class="logHead"><h2 id="logTitle">Log workout</h2><button class="logClose" type="button" aria-label="Close workout log">×</button></div><div id="logBody"></div></section>';
 document.body.append(overlay);
 const sheet=overlay.querySelector('.logSheet');
 overlay.querySelector('.logBackdrop').onclick=()=>closeSheet();
 overlay.querySelector('.logClose').onclick=()=>closeSheet();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden){e.stopImmediatePropagation();closeSheet()}});

 function blank(type){
  const t=type||'hike';
  return {id:null,date:iso(dateFor(selected,week)),type:t,title:'',minutes:'',intensity:(ERA_ACTIVITIES[t]||{}).intensity||'moderate',distance:'',elevation:'',muscles:[],exercises:[],notes:''};
 }
 function openSheet(id){
  const found=id&&storage.custom.find(w=>w.id===id);
  editingId=found?found.id:null;
  draft=found?JSON.parse(JSON.stringify(found)):blank();
  $('logTitle').textContent=found?'Edit workout':'Log workout';
  overlay.hidden=false;document.body.classList.add('log-open');
  $('openLogWorkout')?.setAttribute('aria-expanded','true');
  drawSheet();
  sheet.querySelector('.typeChip[aria-pressed="true"]')?.focus();
 }
 function closeSheet(){
  overlay.hidden=true;document.body.classList.remove('log-open');draft=null;
  const t=$('openLogWorkout');if(t){t.setAttribute('aria-expanded','false');t.focus()}
 }
 function field(parent,label,attrs,key,after){
  const wrap=make('label',{class:'logField'},parent);
  make('span',{text:label},wrap);
  const input=make('input',attrs,wrap);
  input.value=draft[key]??'';
  input.oninput=()=>{draft[key]=input.type==='number'?(input.value===''?'':Number(input.value)):input.value;updatePreview();after&&after()};
  return input;
 }
 function chipRow(parent,label,options,isOn,onToggle){
  const group=make('div',{class:'logChips',role:'group','aria-label':label},parent);
  for(const [value,text] of options){
   const c=make('button',{class:'chip',type:'button','aria-pressed':String(isOn(value))},group);
   c.textContent=text;
   c.onclick=()=>{onToggle(value);drawSheet()};
  }
  return group;
 }
 function drawSheet(){
  const root=$('logBody');root.replaceChildren();
  const w=draft,act=ERA_ACTIVITIES[w.type];
  // type picker
  const types=make('div',{class:'typeGrid',role:'radiogroup','aria-label':'Workout type'},root);
  for(const t of ORDER){
   const meta=TYPE_META[t];
   const b=make('button',{class:'typeChip',type:'button',role:'radio','aria-checked':String(w.type===t),'aria-pressed':String(w.type===t)},types);
   make('span',{'aria-hidden':'true',text:meta.icon},b);make('span',{text:meta.name},b);
   b.onclick=()=>{w.type=t;if(ERA_ACTIVITIES[t])w.intensity=ERA_ACTIVITIES[t].intensity;drawSheet()};
  }
  const grid=make('div',{class:'logGrid'},root);
  field(grid,'Date',{type:'date',max:'2100-12-31',required:''},'date');
  field(grid,'Name (optional)',{type:'text',maxlength:'60',placeholder:w.type==='hike'?'e.g. Mount Sanitas':w.type==='strength'?'e.g. Push day':'Optional'},'title');
  field(grid,w.type==='strength'?'Minutes (optional)':'Minutes',{type:'number',min:'0',max:'1440',step:'1',inputmode:'numeric'},'minutes');
  if(act?.distance)field(grid,w.type==='swim'?'Distance (mi)':'Distance (mi)',{type:'number',min:'0',max:'500',step:'0.1',inputmode:'decimal'},'distance');
  if(act?.elevation)field(grid,'Elevation gain (ft)',{type:'number',min:'0',max:'30000',step:'10',inputmode:'numeric'},'elevation');
  if(act){
   make('div',{class:'logLabel',text:'Effort'},root);
   chipRow(root,'Effort',[['easy','Easy'],['moderate','Moderate'],['hard','Hard']],v=>w.intensity===v,v=>{w.intensity=v});
  }
  if(w.type==='other'){
   make('div',{class:'logLabel',text:'Main muscles worked'},root);
   chipRow(root,'Main muscles worked',BODY_GROUPS.map(g=>[g.key,g.name]),v=>w.muscles.includes(v),v=>{w.muscles=w.muscles.includes(v)?w.muscles.filter(x=>x!==v):[...w.muscles,v]});
  }
  if(w.type==='strength')drawStrength(root);
  const notes=make('label',{class:'logField logNotes'},root);make('span',{text:'Notes'},notes);
  const ta=make('textarea',{rows:'2',maxlength:'500'},notes);ta.value=w.notes||'';ta.oninput=()=>{w.notes=ta.value};
  const prev=make('div',{class:'logPreview',id:'logPreview','aria-live':'polite'},root);
  const actions=make('div',{class:'actions logActions'},root);
  const save=make('button',{class:'btn main',type:'button',text:editingId?'Save changes':'Save workout'},actions);
  save.onclick=saveDraft;
  if(editingId){const del=make('button',{class:'btn',type:'button',text:'Delete'},actions);del.onclick=()=>{if(confirm('Delete this logged workout?')){storage.custom=storage.custom.filter(x=>x.id!==editingId);persist();closeSheet()}}}
  updatePreview();
 }
 function drawStrength(root){
  const w=draft;
  make('div',{class:'logLabel',text:'Exercises'},root);
  w.exercises.forEach((ex,i)=>{
   const card=make('div',{class:'exCard'},root);
   const top=make('div',{class:'exCardTop'},card);
   const t=make('div',{},top);
   make('strong',{text:ex.name},t);
   make('div',{class:'fine',text:ex.stretch?'Stretch · no muscle XP':muscleText(ex)},t);
   const rm=make('button',{class:'iconbtn',type:'button','aria-label':'Remove '+ex.name,text:'×'},top);
   rm.onclick=()=>{w.exercises.splice(i,1);drawSheet()};
   const table=make('div',{class:'exSets'},card);
   if(ex.sets.length){const h=make('div',{class:'exSetRow exSetHead','aria-hidden':'true'},table);for(const t of ['','Reps / sec','Weight (lb)',''])make('span',{class:'fine',text:t},h)}
   ex.sets.forEach((st,j)=>{
    const row=make('div',{class:'exSetRow'},table);
    make('span',{class:'fine',text:'Set '+(j+1)},row);
    for(const [k,label,step] of [['reps','Reps or sec','1'],['weight','lb','0.5']]){
     const inp=make('input',{type:'number',min:'0',max:k==='reps'?'1000':'2000',step,inputmode:k==='reps'?'numeric':'decimal',placeholder:label,'aria-label':ex.name+' set '+(j+1)+' '+label},row);
     inp.value=st[k]??'';inp.oninput=()=>{st[k]=inp.value===''?'':Number(inp.value);updatePreview()};
    }
    const x=make('button',{class:'iconbtn',type:'button','aria-label':'Remove set '+(j+1),text:'−'},row);
    x.onclick=()=>{ex.sets.splice(j,1);drawSheet()};
   });
   const add=make('button',{class:'btn small',type:'button',text:'+ Set'},card);
   add.onclick=()=>{const last=ex.sets[ex.sets.length-1]||{};ex.sets.push({reps:last.reps??'',weight:last.weight??''});drawSheet()};
  });
  const search=make('div',{class:'exSearch'},root);
  const box=make('input',{type:'search',placeholder:'Search exercises: squat, pull up, RDL','aria-label':'Search exercises',autocomplete:'off'},search);
  const results=make('div',{class:'exResults',role:'listbox','aria-label':'Exercise results'},search);
  const status=make('p',{class:'fine',text:''},search);
  const show=()=>{
   results.replaceChildren();
   const q=box.value.trim();if(!q){status.textContent='';return}
   if(!db){status.textContent='Loading exercise list…';loadDb().then(show).catch(()=>{status.textContent='Exercise list unavailable offline until the app has loaded it once online. You can still add a custom exercise below.'});return}
   const hits=searchDb(q);
   status.textContent=hits.length?'':'No match. Add it as a custom exercise below.';
   for(const x of hits){
    const m=dbMusclesToGroups(x.p,x.s);
    const r=make('button',{class:'exResult',type:'button',role:'option'},results);
    make('strong',{text:x.n},r);
    make('span',{class:'fine',text:(x.c==='x'?'Stretch · no XP':muscleText(m))+' · '+x.e},r);
    r.onclick=()=>{draft.exercises.push({id:x.id,name:x.n,p:m.p,s:m.s,stretch:x.c==='x',sets:[{reps:'',weight:''}]});drawSheet();sheet.querySelector('.exSearch input')?.focus()};
   }
  };
  box.oninput=show;
  loadDb().catch(()=>{});
  // custom exercise
  const det=make('details',{class:'exCustom'},root);
  make('summary',{text:'Can’t find it? Add a custom exercise'},det);
  const nm=make('input',{type:'text',maxlength:'60',placeholder:'Exercise name','aria-label':'Custom exercise name'},det);
  const picked=new Set();
  make('div',{class:'logLabel',text:'Main muscles'},det);
  const chips=make('div',{class:'logChips',role:'group','aria-label':'Main muscles for custom exercise'},det);
  for(const g of BODY_GROUPS){
   const c=make('button',{class:'chip',type:'button','aria-pressed':'false',text:g.name},chips);
   c.onclick=()=>{picked.has(g.key)?picked.delete(g.key):picked.add(g.key);c.setAttribute('aria-pressed',String(picked.has(g.key)))};
  }
  const addC=make('button',{class:'btn small',type:'button',text:'Add exercise'},det);
  addC.onclick=()=>{
   const name=nm.value.trim();
   if(!name){nm.focus();return}
   if(!picked.size){alert('Pick at least one muscle group so the exercise can earn XP.');return}
   draft.exercises.push({id:'custom-'+uid(),name,p:[...picked],s:[],custom:true,sets:[{reps:'',weight:''}]});drawSheet();
  };
 }
 function updatePreview(){
  const el=$('logPreview');if(!el||!draft)return;
  const t=xpSummary(draft);
  el.replaceChildren();
  make('span',{class:'logPreviewLabel',text:'BODY XP'},el);
  make('span',{text:t.length?t.map(([g,n])=>GROUP_NAME[g]+' +'+n).join(' · '):(draft.type==='strength'?'Add exercises and sets with reps to earn XP.':draft.type==='other'&&!draft.muscles.length?'Pick muscles and enter minutes to earn XP.':'Enter minutes to earn XP.')},el);
 }
 function clean(w){
  const num=(v,max)=>{const n=Number(v);return v===''||v==null||!Number.isFinite(n)||n<0?'':Math.min(n,max)};
  const out={id:w.id||uid(),date:w.date,type:w.type,title:String(w.title||'').trim().slice(0,60),minutes:num(w.minutes,1440),notes:String(w.notes||'').slice(0,500)};
  const act=ERA_ACTIVITIES[w.type];
  if(act){out.intensity=XP_RULES.rates[w.intensity]?w.intensity:act.intensity;if(act.distance)out.distance=num(w.distance,500);if(act.elevation)out.elevation=num(w.elevation,30000)}
  if(w.type==='other')out.muscles=w.muscles.filter(g=>GROUP_NAME[g]);
  if(w.type==='strength')out.exercises=w.exercises.map(ex=>Object.assign({},ex,{sets:ex.sets.map(st=>({reps:num(st.reps,1000),weight:num(st.weight,2000)})).filter(st=>st.reps!==''||st.weight!=='')}));
  return out;
 }
 function saveDraft(){
  const w=draft;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(w.date||'')){alert('Choose a date.');return}
  if(w.type==='strength'&&!w.exercises.length){alert('Add at least one exercise.');return}
  if(w.type!=='strength'&&!(Number(w.minutes)>0)){alert('Enter how many minutes it took.');return}
  if(w.type==='other'&&!w.muscles.length&&!confirm('No muscles picked, so this workout will not earn body XP. Save anyway?'))return;
  const out=clean(w);
  if(editingId){const i=storage.custom.findIndex(x=>x.id===editingId);if(i>=0)storage.custom[i]=out;else storage.custom.push(out)}
  else storage.custom.push(out);
  storage.custom.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  persist();closeSheet();
 }
 function persist(){
  save();renderLogged();
  if(typeof renderWeeklyReview==='function'&&$('reviewContent')?.childNodes.length)renderWeeklyReview();
  if(!$('bodyView').hidden)renderBodyProgress();
 }

 $('openLogWorkout').onclick=()=>openSheet(null);
 const baseRender=render;
 render=function(){baseRender.apply(this,arguments);renderLogged()};
 renderLogged();
 window.eraCustomWorkouts={loadDb,searchDb,xpSummary,openSheet};
})();
