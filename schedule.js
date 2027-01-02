/* The web schedule stays on this device. Calendar access belongs to Android.
   Two kinds of row: your own (added here or imported, kept in era.schedule.v1) and the training plan's, which schedule-plan.js works out live. */
(()=>{
 const root=document.getElementById('scheduleView'),key='era.schedule.v1';
 const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
 const stamp=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const weekday=d=>(d.getDay()+6)%7;
 const clock=m=>new Date(2000,0,1,0,m).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
 const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 let date=plus(new Date(),0),state={routines:[],days:{}},lastDay=stamp(new Date());
 try{state=JSON.parse(localStorage.getItem(key))||state}catch{root.textContent='Could not load your schedule. Check browser storage.';return}
 function save(next){
  try{localStorage.setItem(key,JSON.stringify(next));state=next;render()}
  catch{alert('Could not save. Check available device storage.')}
 }
 function updateDay(change){
  const id=stamp(date),day={...state.days[id],...change};
  save({...state,days:{...state.days,[id]:day}});
 }
 const rows=d=>{
  const day=state.days[stamp(d)]||{};
  return state.routines.filter(r=>r.days&(1<<weekday(d))).concat(day.extra||[]).map(r=>({...r,done:!!day.done?.includes(r.id)}))
   .concat(window.eraPlanRows?.(stamp(d))||[])
   .filter(r=>!day.hidden?.includes(r.id)).map(r=>({...r,...day.edit?.[r.id]}))
   .sort((a,b)=>a.start-b.start);
 };
 function el(parent,tag,cls='',str=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=str;parent.append(node);return node
 }
 function btn(parent,cls,str,fn,aria){
  const b=el(parent,'button',cls,str);b.type='button';b.onclick=fn;if(aria)b.setAttribute('aria-label',aria);return b
 }
 function pick(d){date=d;render()}
 function mark(r){
  if(r.plan){window.eraPlanTick(r,stamp(date));return}
  const done=new Set(state.days[stamp(date)]?.done||[]);
  if(done.has(r.id))done.delete(r.id);else done.add(r.id);
  updateDay({done:[...done]})
 }
 // Times of the plan's rows. An empty list of rows to hide means everything shows.
 function planTimes(){
  const S=EraSchedule,t=S.times(storage.planTimes),dialog=el(root,'dialog'),form=el(dialog,'form');
  el(form,'h2','','Training plan on your schedule');el(form,'small','','Titles and lengths follow the plan. Set the times that suit you.');
  const box=el(form,'div','sch-times'),inputs={};
  for(const [k,n] of [['morning','Morning activation or outdoor run'],['weekday','Training, Monday to Friday'],['weekend','Weekend training or rest'],['evening','Evening log']]){const l=el(box,'label','',n),i=el(l,'input');i.type='time';i.required=true;i.value=hm(t[k]);inputs[k]=i}
  const shows={};for(const [k,n] of Object.entries(S.NAMES)){const l=el(form,'label','sch-tick'),i=el(l,'input');i.type='checkbox';i.checked=!t.off.includes(k);el(l,'span','','Show '+n.toLowerCase());shows[k]=i}
  const actions=el(form,'div','sch-line');btn(actions,'sch-btn','Cancel',()=>dialog.close());el(actions,'button','sch-main','Save').type='submit';
  form.onsubmit=e=>{e.preventDefault();const next={off:Object.keys(shows).filter(k=>!shows[k].checked)};for(const k in inputs)next[k]=Math.round(inputs[k].valueAsNumber/60000);storage.planTimes=next;window.save();dialog.close();render()};
  dialog.onclose=()=>dialog.remove();dialog.showModal();
 }
 // A plan row can move or be skipped for one day. What is in it changes on the Training page.
 function planEditor(r){
  const id=stamp(date),day=state.days[id]||{},dialog=el(root,'dialog'),form=el(dialog,'form');
  el(form,'h2','',r.title);el(form,'small','',r.note||'');
  const l=el(form,'label','','Start on this day'),i=el(l,'input');i.type='time';i.required=true;i.value=hm(r.start);l.style.display='block';l.style.marginTop='14px';
  btn(form,'sch-btn sch-wide','Open in Training',()=>{dialog.close();window.eraPlanOpen(r,id)});
  btn(form,'sch-btn sch-wide','Change the time for every day',()=>{dialog.close();planTimes()});
  const actions=el(form,'div','sch-line');
  btn(actions,'sch-btn','Skip this day',()=>{dialog.close();updateDay({hidden:[...day.hidden||[],r.id]})});
  el(actions,'button','sch-main','Save').type='submit';
  form.onsubmit=e=>{e.preventDefault();const start=Math.round(i.valueAsNumber/60000);dialog.close();if(start!==r.start)updateDay({edit:{...day.edit,[r.id]:{start}}})};
  dialog.onclose=()=>dialog.remove();dialog.showModal();
 }
 function editor(r){
  if(r?.plan){planEditor(r);return}
  const day=state.days[stamp(date)]||{},dialog=el(root,'dialog'),form=el(dialog,'form');
  el(form,'h2','',r?'Edit this day':'Add task');
  el(form,'small','',date.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}));
  function field(p,name,type,value){
   const l=el(p,'label','',name),i=el(l,'input');i.type=type;i.value=value;i.required=true;return i
  }
  const name=field(form,'Task','text',r?.title||'');name.maxLength=150;
  const line=el(form,'div','sch-line'),time=field(line,'Start','time',hm(r?.start??540)),minutes=field(line,'Minutes','number',r?.duration??30);
  minutes.min=1;minutes.max=1440;
  const actions=el(form,'div','sch-line');
  btn(actions,'sch-btn','Cancel',()=>dialog.close());
  if(r)btn(actions,'sch-btn','Skip today',()=>{dialog.close();updateDay({hidden:[...day.hidden||[],r.id]})});
  el(actions,'button','sch-main','Save').type='submit';
  form.onsubmit=e=>{
   e.preventDefault();const title=name.value.trim(),start=time.valueAsNumber/60000,duration=+minutes.value;
   if(!title||start+duration>1440){alert('Use a task name and a finish time within this day.');return}
   const task={title,start,duration};dialog.close();
   if(r)updateDay({edit:{...day.edit,[r.id]:task}});
   else updateDay({extra:[...day.extra||[],{...task,id:'local-'+Date.now()}]})
  };
  dialog.onclose=()=>dialog.remove();dialog.showModal();name.focus()
 }
 function importPlan(){
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';
  file.onchange=async()=>{
   if(!file.files.length)return;
   try{
    const f=file.files[0];if(f.size>262144)throw Error();
    const data=JSON.parse(await f.text()),list=data.routines,ids=new Set();
    if(data.version!==1||!Array.isArray(list)||!list.length||list.length>250)throw Error();
    const routines=list.map(({id,title,start,duration,days,fixed})=>{
     if(typeof id!=='string'||!id||ids.has(id)||typeof title!=='string'||!title.trim()||
      ![start,duration,days].every(Number.isInteger)||start<0||duration<1||start+duration>1440||days<1||days>127)throw Error();
     ids.add(id);return {id,title,start,duration,days,fixed:fixed===true}
    });
    if(state.routines.length&&!confirm('Replace your weekly routines? Daily changes and checkmarks will stay.'))return;
    save({...state,routines})
   }catch{alert('Choose a valid Era weekly plan JSON file. Your schedule is unchanged.')}
  };file.click()
 }
 function render(){
  const now=new Date(),today=stamp(now),selectedDate=stamp(date),isToday=selectedDate===today;
  const items=rows(date),day=state.days[selectedDate]||{},done=items.filter(r=>r.done).length;
  const minute=now.getHours()*60+now.getMinutes();
  const next=items.find(r=>!r.done&&(!isToday||r.start+r.duration>minute||r.rest));
  root.replaceChildren();
  const header=el(root,'div','sch-line');
  el(header,'div','sch-head',date.toLocaleDateString(undefined,{month:'long',year:'numeric'}));
  const nav=el(header,'div','sch-line');
  btn(nav,'sch-nav','‹',()=>pick(plus(date,-7)),'Previous week');
  btn(nav,'sch-btn','Today',()=>pick(plus(new Date(),0)));
  btn(nav,'sch-nav','›',()=>pick(plus(date,7)),'Next week');
  const week=el(root,'div','sch-week');
  for(let i=0;i<7;i++){
   const d=plus(date,i-weekday(date)),list=rows(d);
   const b=btn(week,'sch-day',d.toLocaleDateString('en-US',{weekday:'short'}),()=>pick(d),d.toDateString());
   b.setAttribute('aria-pressed',stamp(d)===selectedDate);
   if(stamp(d)===today)b.setAttribute('aria-current','date');
   el(b,'b','',d.getDate());const dot=el(b,'i');if(!list.length)dot.style.visibility='hidden';else if(list.every(x=>x.done))dot.style.color='var(--green)'
  }
  const hero=el(root,'div','sch-hero'),line=el(hero,'div','sch-line'),copy=el(line,'div');
  const empty=!items.length&&!state.routines.length&&!day.hidden?.length;
  const active=isToday&&next&&next.start<=minute;
  el(copy,'div','sch-kicker',empty?'WEEKLY PLAN':active?'RIGHT NOW':next?(isToday?'UP NEXT':'FIRST UP'):date.toLocaleDateString('en-US',{weekday:'long'}).toUpperCase());
  el(copy,'h2','',next?.title||(empty?'Bring in your week':!items.length?'Open day':done===items.length?'All done':'No more scheduled tasks'));
  if(items.length){
   const ring=el(line,'div','sch-ring');ring.style.setProperty('--pct',done/items.length*100+'%');el(ring,'b','',done+'/'+items.length);ring.setAttribute('aria-label',done+' completed out of '+items.length);
  }
  if(next){
   el(copy,'small','',clock(next.start)+(next.duration?' – '+clock(next.start+next.duration):'')+(next.plan&&next.note?' · '+next.note:''));
   btn(hero,'sch-main',next.plan?window.eraPlanTickLabel(next):'✓  Mark complete',()=>mark(next))
  }else if(empty){
   el(copy,'small','','Choose your saved Era weekly plan to load your routines on this device.');
   btn(hero,'sch-main','Import weekly plan',importPlan)
  }else if(done<items.length)el(copy,'small','',(items.length-done)+' unfinished below');
  const bar=el(root,'div','sch-line');bar.style.marginTop='18px';
  el(bar,'strong','',date.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'}));
  btn(bar,'sch-btn','＋ Add task',()=>editor());
  let group='';
  for(const r of items){
   const part=r.start<720?'Morning':r.start<1020?'Afternoon':'Evening';
   if(group!==part){group=part;el(root,'div','sch-group',group)}
   const row=el(root,'div','sch-row'+(r.done?' sch-done':''));
   el(row,'time','',clock(r.start));
   const box=el(row,'div','sch-task');
   box.style.setProperty('--tone',r.done?'var(--green)':r===next?'var(--orange)':r.fixed?'#829aca':'var(--stroke)');
   const title=btn(box,'sch-copy',r.title,()=>editor(r),'Edit '+r.title);
   el(title,'small','',(r.plan?r.note:r.duration+' min')+(r.fixed?' · Fixed':'')+(r===next&&active?' · Now':''));
   const check=btn(box,'sch-check',r.done?'✓':'○',()=>mark(r),(r.done?'Undo ':'Complete ')+r.title);
   check.setAttribute('aria-pressed',!!r.done)
  }
  const tools=el(root,'div','sch-line');tools.style.marginTop='18px';
  if(window.eraPlanRows)btn(tools,'sch-btn','Plan times',planTimes);
  if(!empty)btn(tools,'sch-btn','Import plan',importPlan);
  if(day.hidden?.length)btn(tools,'sch-btn','Restore skipped',()=>updateDay({hidden:[]}));
 }
 window.renderSchedule=()=>{if(!root.querySelector('dialog'))render()};
 if(location.hash==='#schedule')switchTab('schedule');
 window.addEventListener('hashchange',()=>{if(location.hash==='#schedule')switchTab('schedule')});
 setInterval(()=>{
  if(root.querySelector('dialog')||document.hidden)return;
  const today=stamp(new Date());if(today!==lastDay&&stamp(date)===lastDay)date=plus(new Date(),0);
  lastDay=today;if(!root.hidden&&!root.contains(document.activeElement))render()
 },60000)
})();
