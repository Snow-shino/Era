/* Era v1.13 — log your own workouts (hikes, runs, lifting, climbing, anything).
   Saved in storage.custom inside the main training record, so it is included in backups.
   XP rules and muscle maps live in index.html (XP_RULES, ERA_ACTIVITIES, DB_TO_GROUP). */
(function(){
 if(!Array.isArray(storage.custom))storage.custom=[];
 const GROUP_NAME=Object.fromEntries(BODY_GROUPS.map(g=>[g.key,g.name]));
 const ORDER=['hike','run','walk','bike','climb','ski','snowshoe','swim','row','yoga','boxing','strength','other'];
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

 /* ---------- Exercise history: last time + personal records ----------
    Combines plan sets (storage.sessions) and logged lifting workouts, matched by exercise name. */
 function exerciseHistory(name,skipId){
  const key=norm(name),out=[];
  for(const w of storage.custom){
   if(!w||w.type!=='strength'||w.id===skipId)continue;
   for(const ex of w.exercises||[])if(norm(ex.name)===key){
    const sets=(ex.sets||[]).filter(st=>Number(st.reps)>0);
    if(sets.length)out.push({date:w.date,sets});
   }
  }
  for(const [date,sess] of Object.entries(storage.sessions||{})){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!sess?.sets)continue;
   const plan=PLAN[(new Date(date+'T12:00:00').getDay()+6)%7];if(!plan)continue;
   if(['Mon','Wed','Fri'].includes(plan.d)&&sess.planRevision!==3)continue;
   plan.ex.forEach((ex,i)=>{
    if(norm(ex[0])!==key||!Array.isArray(sess.sets[i]))return;
    const sets=sess.sets[i].filter(st=>st&&Number(st.reps)>0);
    if(sets.length)out.push({date,sets});
   });
  }
  return out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
 }
 // Best before a date: heaviest weight, or most reps if never loaded.
 function bestBefore(hist,date){
  let weight=0,reps=0;
  for(const h of hist){if(h.date>=date)continue;for(const st of h.sets){weight=Math.max(weight,Number(st.weight)||0);if(!(Number(st.weight)>0))reps=Math.max(reps,Number(st.reps)||0)}}
  return {weight,reps};
 }
 function isPR(ex,date,hist){
  if(ex.stretch||ex.timed)return false;
  const sets=(ex.sets||[]).filter(st=>Number(st.reps)>0);if(!sets.length)return false;
  const prior=hist.filter(h=>h.date<date);if(!prior.length)return false; // first log is a baseline, not a PR
  const best=bestBefore(hist,date);
  const topW=Math.max(0,...sets.map(st=>Number(st.weight)||0));
  if(topW>0)return topW>best.weight;
  return best.weight===0&&Math.max(...sets.map(st=>Number(st.reps)||0))>best.reps;
 }
 const fmtSets=sets=>{
  const groups=[];
  for(const st of sets){const label=(Number(st.reps)||0)+(Number(st.weight)>0?' @ '+st.weight+' lb':'');const g=groups[groups.length-1];if(g&&g.label===label)g.n++;else groups.push({label,n:1})}
  return groups.map(g=>(g.n>1?g.n+'×':'')+g.label).join(', ');
 };
 const shortDate=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
 function workoutPRs(w){
  if(w.type!=='strength')return [];
  return (w.exercises||[]).filter(ex=>isPR(ex,w.date,exerciseHistory(ex.name,w.id))).map(ex=>ex.name);
 }

 /* ---------- Day list under the training session ---------- */
 function renderLogged(){
  const list=$('loggedList');if(!list)return;
  const date=iso(dateFor(selected,week));
  const items=storage.custom.filter(w=>w&&w.date===date);
  list.replaceChildren();
  const imported=window.eraDrawClimbs?.(list,date);
  if(!items.length&&!imported){make('p',{class:'fine',text:'Hikes, runs, extra lifts, anything outside the plan. Logged workouts earn body XP.'},list);return}
  for(const w of items){
   const meta=TYPE_META[w.type]||TYPE_META.other;
   const b=make('button',{class:'loggedCard',type:'button','aria-label':'Edit '+meta.name+(w.title?' '+w.title:'')},list);
   make('span',{class:'loggedIcon','aria-hidden':'true',text:meta.icon},b);
   const body=make('span',{class:'loggedBody'},b);
   const bits=[];
   if(w.minutes)bits.push(w.minutes+' min');
   if(w.distance)bits.push(w.distance+' mi');
   if(w.elevation)bits.push(Number(w.elevation).toLocaleString()+' ft gain');
   if(w.type==='strength')bits.push((w.exercises||[]).length+' item'+((w.exercises||[]).length===1?'':'s'));
   make('strong',{text:meta.name+(w.title?' · '+w.title:'')},body);
   make('span',{class:'loggedMeta',text:bits.join(' · ')},body);
   make('span',{class:'loggedXp',text:xpLine(w)},body);
   const prs=workoutPRs(w);if(prs.length)make('span',{class:'loggedPr',text:'🏆 New PR: '+prs.join(', ')},body);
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
  if(typeof ERA_ROUTINES!=='undefined'){
   const lab=make('label',{class:'logField routinePick'},root);make('span',{text:'Start from a routine'},lab);
   const sel=make('select',{'aria-label':'Start from a routine'},lab);
   make('option',{value:'',text:w.routine?'— keep current —':'None, log from scratch'},sel);
   const groups={};
   for(const r of ERA_ROUTINES){const g=groups[r.group]||(groups[r.group]=make('optgroup',{label:r.group},sel));make('option',{value:r.id,text:r.name},g)}
   sel.value='';
   sel.onchange=()=>{const r=ERA_ROUTINES.find(x=>x.id===sel.value);if(r)applyRoutine(r)};
   const r=ERA_ROUTINES.find(x=>x.id===w.routine);
   if(r){
    const g=make('details',{class:'routineGuide'},root);g.open=!!r.guide;
    make('summary',{text:r.name},g);
    make('p',{class:'fine',text:r.focus},g);
    if(r.guide){const ol=make('ol',{},g);r.guide.forEach(t=>make('li',{text:t},ol))}
   }
  }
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
  if(act?.distance&&w.type!=='swim'){
   const g=make('div',{class:'gpxRow'},root);
   const file=make('input',{type:'file',accept:'.gpx,application/gpx+xml,application/xml,text/xml',hidden:''},g);
   const btn=make('button',{class:'btn small',type:'button',text:'Import GPX file'},g);
   const msg=make('span',{class:'fine',role:'status'},g);
   btn.onclick=()=>file.click();
   file.onchange=async()=>{const f=file.files?.[0];if(!f)return;try{const r=parseGpx(await f.text());if(r.date)draft.date=r.date;if(r.minutes)draft.minutes=r.minutes;draft.distance=r.miles;if(act.elevation)draft.elevation=r.gainFt;if(r.name&&!draft.title)draft.title=r.name.slice(0,60);drawSheet();sheet.querySelector('.gpxRow .fine').textContent='Imported '+r.points+' GPS points. Check the numbers before saving.'}catch(e){msg.textContent=e.message||'Could not read that file.'}};
  }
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
  if(editingId){const again=make('button',{class:'btn',type:'button',text:'Log again'},actions);again.onclick=()=>{const copy=JSON.parse(JSON.stringify(draft));copy.id=null;copy.date=iso(new Date());editingId=null;draft=copy;$('logTitle').textContent='Log again';drawSheet();sheet.scrollTop=0};}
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
   const hist=ex.timed?[]:exerciseHistory(ex.name,editingId),prev=hist.filter(h=>h.date<=w.date).slice(-1)[0];
   if(prev&&!ex.stretch&&!ex.timed)make('div',{class:'exLast',text:'Last ('+shortDate(prev.date)+'): '+fmtSets(prev.sets)},t);
   if(!ex.stretch&&!ex.timed){const best=bestBefore(hist,'9999-12-31');if(best.weight>0)make('div',{class:'exLast',text:'Best: '+best.weight+' lb'},t)}
   const prTag=make('div',{class:'exPr','aria-live':'polite'},t);prTag.dataset.ex=String(i);
   const rm=make('button',{class:'iconbtn',type:'button','aria-label':'Remove '+ex.name,text:'×'},top);
   rm.onclick=()=>{w.exercises.splice(i,1);drawSheet()};
   if(ex.target||ex.note)make('div',{class:'exTarget',text:[ex.target?'Target: '+(ex.sets?.length||'')+' × '+ex.target:'',ex.note||''].filter(Boolean).join(' · ')},t);
   if(ex.timed){
    const row=make('div',{class:'exTimed'},card);
    const lab=make('label',{class:'logField'},row);make('span',{text:'Minutes'},lab);
    const inp=make('input',{type:'number',min:'0',max:'600',step:'1',inputmode:'numeric','aria-label':ex.name+' minutes'},lab);
    inp.value=ex.minutes??'';inp.oninput=()=>{ex.minutes=inp.value===''?'':Number(inp.value);updatePreview()};
    if(ex.p?.length){const chips=make('div',{class:'logChips',role:'group','aria-label':ex.name+' effort'},row);
     for(const [v,label] of [['easy','Easy'],['moderate','Moderate'],['hard','Hard']]){const c=make('button',{class:'chip',type:'button','aria-pressed':String(ex.intensity===v),text:label},chips);c.onclick=()=>{ex.intensity=v;drawSheet()}}}
    return;
   }
   const table=make('div',{class:'exSets'},card);
   if(ex.sets.length){const h=make('div',{class:'exSetRow exSetHead','aria-hidden':'true'},table);for(const t of ['','Reps / sec','Weight (lb)',''])make('span',{class:'fine',text:t},h)}
   ex.sets.forEach((st,j)=>{
    const row=make('div',{class:'exSetRow'},table);
    make('span',{class:'fine',text:'Set '+(j+1)},row);
    for(const [k,label,step] of [['reps','Reps or sec','1'],['weight','lb','0.5']]){
     const inp=make('input',{type:'number',min:'0',max:k==='reps'?'1000':'2000',step,inputmode:k==='reps'?'numeric':'decimal',placeholder:k==='reps'&&ex.target?ex.target:label,'aria-label':ex.name+' set '+(j+1)+' '+label},row);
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
 function applyRoutine(r){
  const keep={date:draft.date,notes:draft.notes,id:draft.id};
  draft=Object.assign(blank(r.type),keep,{type:r.type,routine:r.id,title:r.name.replace(/^Day \d+ · /,'').replace(/^Boxing workout (\d) · .*/,'Boxing $1').slice(0,60)});
  if(r.intensity)draft.intensity=r.intensity;
  if(r.minutes)draft.minutes=r.minutes;
  if(r.items)draft.exercises=r.items.map(it=>it.timed
   ?{id:'routine-'+uid(),name:it.name,timed:true,minutes:it.minutes,intensity:it.intensity,p:it.p,s:it.s,note:it.note||''}
   :{id:'routine-'+uid(),name:it.name,p:it.p,s:it.s,target:it.target,note:it.note||'',sets:Array.from({length:it.sets},()=>({reps:'',weight:''}))});
  drawSheet();
 }
 function updatePreview(){
  if(draft?.type==='strength')sheet.querySelectorAll('.exPr').forEach(tag=>{const ex=draft.exercises[Number(tag.dataset.ex)];tag.textContent=ex&&isPR(ex,draft.date,exerciseHistory(ex.name,editingId))?'🏆 New PR':''});
  const el=$('logPreview');if(!el||!draft)return;
  const t=xpSummary(draft);
  el.replaceChildren();
  make('span',{class:'logPreviewLabel',text:'BODY XP'},el);
  make('span',{text:t.length?t.map(([g,n])=>GROUP_NAME[g]+' +'+n).join(' · '):(draft.type==='strength'?'Add exercises and sets with reps to earn XP.':draft.type==='other'&&!draft.muscles.length?'Pick muscles and enter minutes to earn XP.':'Enter minutes to earn XP.')},el);
 }
 /* GPX (Strava, AllTrails, Garmin, Gaia exports). Distance uses the haversine formula.
    Elevation gain is smoothed and counts climbs of 3 m or more, so GPS jitter is not counted as climbing. */
 function parseGpx(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.getElementsByTagName('parsererror').length)throw Error('That file is not a valid GPX file.');
  let pts=[...doc.getElementsByTagName('trkpt')];if(!pts.length)pts=[...doc.getElementsByTagName('rtept')];
  pts=pts.map(p=>({lat:+p.getAttribute('lat'),lon:+p.getAttribute('lon'),ele:parseFloat(p.getElementsByTagName('ele')[0]?.textContent),t:Date.parse(p.getElementsByTagName('time')[0]?.textContent||'')})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));
  if(pts.length<2)throw Error('No track points found in that GPX file.');
  const R=6371008.8,rad=x=>x*Math.PI/180;let m=0;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dl=rad(b.lat-a.lat),dn=rad(b.lon-a.lon);const h=Math.sin(dl/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dn/2)**2;m+=2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
  const ele=pts.map(p=>p.ele).filter(Number.isFinite);let gain=0;
  if(ele.length>2){
   const sm=ele.map((_,i)=>{const w=ele.slice(Math.max(0,i-2),i+3);return w.reduce((x,y)=>x+y,0)/w.length});
   let low=sm[0];for(const e of sm){if(e<low)low=e;else if(e-low>=3){gain+=e-low;low=e}}
  }
  const times=pts.map(p=>p.t).filter(Number.isFinite);
  const minutes=times.length>1?Math.round((Math.max(...times)-Math.min(...times))/60000):0;
  const date=times.length?iso(new Date(Math.min(...times))):'';
  const name=(doc.querySelector('trk > name')||doc.querySelector('metadata > name'))?.textContent?.trim()||'';
  return {miles:Math.round(m/1609.344*10)/10,gainFt:Math.round(gain*3.28084/10)*10,minutes,date,name,points:pts.length};
 }
 function clean(w){
  const num=(v,max)=>{const n=Number(v);return v===''||v==null||!Number.isFinite(n)||n<0?'':Math.min(n,max)};
  const out={id:w.id||uid(),date:w.date,type:w.type,title:String(w.title||'').trim().slice(0,60),minutes:num(w.minutes,1440),notes:String(w.notes||'').slice(0,500)};
  const act=ERA_ACTIVITIES[w.type];
  if(act){out.intensity=XP_RULES.rates[w.intensity]?w.intensity:act.intensity;if(act.distance)out.distance=num(w.distance,500);if(act.elevation)out.elevation=num(w.elevation,30000)}
  if(w.type==='other')out.muscles=w.muscles.filter(g=>GROUP_NAME[g]);
  if(w.routine)out.routine=w.routine;
  if(w.type==='strength')out.exercises=w.exercises.map(ex=>ex.timed?Object.assign({},ex,{minutes:num(ex.minutes,600),intensity:XP_RULES.rates[ex.intensity]?ex.intensity:'moderate'}):Object.assign({},ex,{sets:(ex.sets||[]).map(st=>({reps:num(st.reps,1000),weight:num(st.weight,2000)})).filter(st=>st.reps!==''||st.weight!=='')}));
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
 $('quickLogWorkout').onclick=()=>{if(!$('bodyView').hidden)switchTab('physical');openSheet(null)};
 const baseRender=render;
 render=function(){baseRender.apply(this,arguments);renderLogged()};
 renderLogged();
 window.eraCustomWorkouts={loadDb,searchDb,xpSummary,openSheet,parseGpx,exerciseHistory,isPR};
})();
