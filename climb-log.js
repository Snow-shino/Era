// A private, review-first handoff for bouldering ticks. The URL fragment stays
// client-side. Keep a single copy in athlete.climbs, including in JSON backups.
const EraClimbLog=(()=>{
 const colors={y:'Yellow',g:'Green',p:'Pink',u:'Purple',r:'Red',b:'Blue',o:'Orange',w:'White',k:'Black',x:''};
 const styles={f:'Flash',r:'Repeat',s:'Send',a:'Attempt'};
 const dateOK=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 function parse(hash,today){
  if(!hash.startsWith('#climbs='))return null;
  const [d,...rows]=hash.slice(8).split('.');
  if(!dateOK(d)||d>today||!rows.length||rows.length>120)throw Error('Check the date and climb count.');
  const entries=rows.map(row=>{
   const m=/^(B|[0-9]|10)([frsa])([ygpurbowkx])(\d{1,4})?$/.exec(row);
   if(!m)throw Error('Check the grades and results.');
   return {d,g:'V'+m[1],s:m[2]!=='a',style:styles[m[2]],color:colors[m[3]],points:m[4]?Number(m[4]):null,via:'climb-log'};
  });
  return {d,entries};
 }
 const imported=(a,d)=>(a?.climbs||[]).filter(x=>x?.d===d&&x.via==='climb-log');
 function status(s,d){
  if(imported(s.athlete,d).length)return 'saved';
  if(s.athlete?.climbs?.some(x=>x?.d===d)||s.custom?.some(x=>x?.date===d&&x.type==='climb'))return 'overlap';
  return 'new';
 }
 function summary(rows){
  const sent=rows.filter(x=>x.s);
  return {sent:sent.length,flashes:sent.filter(x=>x.style==='Flash').length,repeats:sent.filter(x=>x.style==='Repeat').length,
   best:sent.map(x=>x.g).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).filter(g=>g!=='VB').at(-1)||(sent.length?'VB':'—'),
   points:rows.every(x=>x.points!=null)?rows.reduce((s,x)=>s+Number(x.points),0):null};
 }
 // Dated imports often have no duration. Score work, not the gym's points
 // or grade. A timed/plan entry for the same wall day already paid some XP:
 // top each muscle up to the import value instead of stacking the two.
 function awards(climbs,today,paid,muscles,rules){
  const byDay=new Map();
  for(const x of Array.isArray(climbs)?climbs:[]){
   if(x?.via!=='climb-log'||!dateOK(x.d)||x.d>today||typeof x.s!=='boolean')continue;
   byDay.set(x.d,Math.min(rules.activityCap,(byDay.get(x.d)||0)+(x.s?4:2)));
  }
  return Array.from(byDay,([date,base])=>{
   const credit={},already=paid[date]||{};
   for(const key of new Set([...muscles.p,...muscles.s])){
    const amount=muscles.p.includes(key)?base:Math.round(base*rules.secondaryShare);
    credit[key]=Math.max(0,amount-(already[key]||0));
   }
   return {date,credit,total:Object.values(credit).reduce((n,x)=>n+x,0)};
  }).sort((a,b)=>b.date.localeCompare(a.date));
 }
 return {parse,imported,status,summary,awards};
})();
if(typeof module!=='undefined')module.exports=EraClimbLog;
if(typeof window!=='undefined'&&typeof storage!=='undefined')(function(){
 const C=EraClimbLog,now=()=>iso(new Date()),host=make('section',{class:'panel',id:'climbPreview',hidden:''});
 $('physicalView').prepend(host);
 const title=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
 const btn=(parent,text,fn,main=false)=>{const b=make('button',{type:'button',class:'btn small'+(main?' main':''),text},parent);b.onclick=fn};
 const clear=()=>{if(location.hash.startsWith('#climbs='))history.replaceState(null,'',location.pathname+location.search);host.hidden=true;host.replaceChildren()};
 window.eraImportedAwards=C.awards;
 const xpLabel=x=>x.total?'+'+x.total+' body XP':'Already counted in wall training';
 function xpLine(parent,d){
  const x=bodyXPData().climbXP?.find(row=>row.date===d);
  if(x)make('div',{class:'loggedXp',text:xpLabel(x)},parent);
 }
 window.eraClimbReceipt=rows=>{
  const host=$('climbReceipt'),x=rows[0];
  if(!host)return;host.replaceChildren();host.hidden=!x;if(!x)return;
  make('div',{class:'bodyEyebrow',text:'BOULDERING · '+title(x.date)},host);
  make('strong',{text:xpLabel(x)},host);
  const chips=make('div',{class:'athPills'},host);
  for(const [key,n] of Object.entries(x.credit))if(n)make('span',{class:'athTag sent',text:BODY_GROUPS.find(g=>g.key===key).name+' +'+n},chips);
  make('div',{class:'athHint',text:'XP tracks training. Level percentages track skill goals.'},host);
 };
 function draw(parent,d,rows){
  const s=C.summary(rows);
  make('div',{class:'eyebrow',text:'BOULDERING · '+title(d)},parent);
  make('h3',{text:s.sent+' / '+rows.length+' sent · Best '+s.best},parent);
  make('p',{class:'athHint',text:s.flashes+(s.flashes===1?' flash · ':' flashes · ')+s.repeats+(s.repeats===1?' repeat':' repeats')+(s.points==null?'':' · '+s.points+' pts')},parent);
  if(C.imported(storage.athlete,d).length)xpLine(parent,d);
  const group=make('div',{class:'athPills'},parent);
  for(const x of rows)make('span',{class:'athTag'+(x.s?' sent':''),text:[x.color,x.g,x.style].filter(Boolean).join(' · ')},group);
 }
 function commit(d,transform){
  // Merge only the climb log into the most recent snapshot. Reject stale edits.
  const before=localStorage.getItem(KEY),state=JSON.parse(before||'{}');
  if(!state.sessions)state.sessions=storage.sessions||{};
  const a=state.athlete=EraAthlete.normalize(state.athlete);
  if(JSON.stringify(storage.athlete?.climbs||[])!==JSON.stringify(a.climbs))throw Error();
  a.climbs=transform(a.climbs,state);
  const value=JSON.stringify(state);
  if(localStorage.getItem(KEY)!==before)throw Error();
  localStorage.setItem(KEY,value);
  if(localStorage.getItem(KEY)!==value)throw Error();
  storage={...storage,...state};sharedLog.adopt(value);
  week=monday(new Date(d+'T12:00:00'));selected=EraAthlete.code(d);
  render();window.eraRenderGoals?.();window.renderSchedule?.();
 }
 const warn=()=>alert('Could not confirm this change. Reload and check Logged workouts before retrying.');
 window.eraHasClimbLog=d=>C.imported(storage.athlete,d).length>0;
 window.eraDrawClimbs=(list,d)=>{
  const rows=C.imported(storage.athlete,d);if(!rows.length)return false;
  const block=make('div',{class:'loggedCard'},list),copy=make('div',{class:'loggedBody'},block);
  draw(copy,d,rows);
  btn(copy,'Remove imported climbs',()=>{
   if(!confirm('Remove just the imported climbs for '+title(d)+'? Other records stay.'))return;
   try{commit(d,l=>l.filter(x=>x?.d!==d||x.via!=='climb-log'));clear()}catch{warn()}
  });
  return true;
 };
 function open(){
  host.hidden=true;host.replaceChildren();
  if(location.hash==='#body'){switchTab('body');$('bodyView').scrollIntoView({block:'start'});return}
  if(!location.hash.startsWith('#climbs='))return;
  switchTab('physical');host.hidden=false;
  try{
   const {d,entries}=C.parse(location.hash,now()),status=C.status(storage,d);
   const view=()=>{clear();week=monday(new Date(d+'T12:00:00'));selected=EraAthlete.code(d);render();$('loggedList').scrollIntoView({block:'center'})};
   if(status==='new'){
    draw(host,d,entries);
    make('p',{class:'athHint',text:'One workout. No duration assumed. Your training plan stays as it is.'},host);
    const actions=make('div',{class:'foodButtons'},host);
    btn(actions,'Save to ERA',()=>{
     try{
      commit(d,(rows,state)=>{if(C.status(state,d)!=='new')throw Error();return [...rows,...entries]});
      clear();host.hidden=false;
      make('strong',{role:'status',text:'✓ Saved · '+title(d)},host);
      xpLine(host,d);btn(host,'View workout',view);host.scrollIntoView({block:'start'});
     }catch{warn()}
    },true);
    btn(actions,'Cancel',clear);
   }else{
    if(status==='saved')draw(host,d,C.imported(storage.athlete,d));
    make('p',{text:status==='saved'?'Already saved for this date. Nothing added.':'Climbing is already logged on '+title(d)+'. Nothing added to avoid a duplicate.'},host);
    btn(host,'View workout',view);
   }
  }catch{make('p',{text:'Invalid climb link. Nothing saved.'},host);btn(host,'Close',clear)}
  host.scrollIntoView({block:'start'});
 }
 window.addEventListener('hashchange',open);render();open();
})();
