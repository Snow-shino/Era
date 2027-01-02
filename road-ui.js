// Training view and set logger. No network, no external assets, no URL writes to storage.
(function(){
 const E=EraAthlete,R=EraRoad,A=()=>storage.athlete=E.normalize(storage.athlete);
 const now=()=>iso(new Date()),label=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
 const banner=make('section',{class:'panel flight',id:'road5','aria-label':'Road to five pull-ups'});
 $('physicalView').prepend(banner);
 const button=(p,t,fn,cls='btn small',attrs={})=>{
  const b=make('button',{type:'button',class:cls,text:t,...attrs},p);b.onclick=fn;return b
 };
 const line=(p,t,c='athHint')=>make('div',{class:c,text:t},p);
 const details=(p,t)=>{const box=make('details',{class:'rfMore'},p);make('summary',{text:t},box);return box};
 const sel=()=>iso(dateFor(selected,week));
 const to=d=>{const x=new Date(d+'T12:00:00');week=monday(x);selected=PLAN[(x.getDay()+6)%7].d};
 const panel=()=>document.querySelector('.workoutSessionPanel');
 const show=d=>{to(d);switchTab('physical');render();panel().scrollIntoView({block:'start'})};
 const update=()=>{save();render();window.renderSchedule?.();window.eraRenderGoals?.();window.eraRenderPot?.();renderNudges()};
 const record=d=>{const r=A().road;r.log??={};return r.log[d]??={}};
 const tick=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
 const preset=()=>{const s=location.hash.split('=')[1];return location.hash.startsWith('#road5=')&&R.valid(s)&&s>=E.addDays(now(),-90)&&s<=E.addDays(now(),365)?s:E.addDays(now(),1)};
 let expanded=location.hash.startsWith('#road5'),openMap=false,openSettings=false;
 // Small movement plates. Co-ordinates are in a fixed viewBox; user text is never markup.
 const poses={
  walk:['M6 66H68','36,22 21,35 18,44 M36,22 42,33 53,33 M36,22 34,43 15,64 22,64 M34,43 47,55 49,65 56,65',37,12],
  support:['M6 6H68 M7 56H60V66','18,6 17,19 31,26 31,41 22,46 24,55 32,55 M31,26 46,19 47,6 M31,41 42,46 44,55 52,55',32,16],
  pull:['M6 9H70','24,9 19,23 31,30 32,49 21,57 34,65 M31,30 45,23 47,9 M32,49 43,57 54,62',32,21],
  hinge:['M4 66H68','13,38 15,24 42,31 34,48 42,65 M15,24 27,40 M42,31 42,47 48,65',8,21],
  row:['M8 47H33V65 M10 47V65','19,46 20,36 24,27 49,35 54,48 58,66 M24,27 39,24 39,41 M49,35 40,48 38,66 M34,41H44',17,21],
  curl:['M9 66H63','28,24 22,37 36,30 M28,24 43,37 52,26 M28,24 33,44 25,66 M33,44 44,66 M32,26 40,34 M48,22 56,30',28,14],
  press:['M5 65H70 M5 53H24V65','13,52 15,38 24,31 42,20 52,39 63,65 M42,20 45,41 55,65',15,25],
  pike:['M4 65H71','11,65 17,49 23,36 41,17 51,40 62,65 M41,17 46,40 54,65',25,46],
  invert:['M5 66H69 M55 5V66','21,65 18,54 29,44 38,28 46,17 54,5 M29,44 42,54 41,65 M38,28 49,29 54,15',31,53],
  grip:['M4 24H17L25 15H45L55 25H69','15,64 14,38 14,28 21,28 23,42 23,21 30,21 31,38 32,17 39,17 40,38 41,20 48,20 49,41 51,27 57,27 56,48 47,63',0,0],
  legs:['M3 66H69 M39 48H69V66','26,26 42,32 52,22 M26,26 30,42 48,34 51,48 58,48 M30,42 23,54 11,66 M26,26 14,38 7,34',29,16],
  calf:['M5 66H70 M54 9V66','23,20 39,23 54,19 M23,20 26,40 23,58 35,66 M26,40 40,49 35,57',24,11],
  core:['M4 59H70','18,49 30,49 47,50 57,33 68,23 M47,50 47,26 60,26 M24,48 18,33 8,21 M24,48 25,25',10,48],
  side:['M4 63H70','12,61 25,61 25,30 27,10 M25,30 45,45 64,61',17,23],
  spring:['M8 66H65 M54 27V8L48 15 M54 8L60 15','27,22 39,19 43,9 M27,22 16,30 7,25 M27,22 30,38 43,41 33,53 M30,38 22,50 13,53',27,12],
  land:['M5 66H69','33,30 48,30 58,25 M33,30 22,44 42,47 37,65 M22,44 13,53 9,65',37,20],
  run:['M7 66H69 M5 31H14 M3 38H11','36,24 46,34 59,25 M36,24 22,28 16,39 M36,24 29,43 47,43 54,59 M29,43 21,57 9,49',41,14],
  warm:['M11 66H62','36,27 20,25 12,13 M36,27 50,25 59,13 M36,27 36,44 23,66 M36,44 49,66',36,17],
  mobility:['M3 63H70','36,29 42,16 31,7 M36,29 32,45 52,41 54,63 M32,45 14,60 5,62 M36,29 48,35 52,41',27,24],
  slab:['M50 6 68 66 M29 19H36 M55 42H65 M43 65H52','29,19 21,30 34,32 41,45 56,31 58,41 M34,32 47,21 50,11 M41,45 36,53 46,64',34,23],
  steep:['M8 6 69 44 M10 15H20 M45 37H55 M60 53H70','14,15 13,30 21,40 35,54 44,45 50,37 M21,40 37,34 34,24 M35,54 52,59 64,53',22,32],
  wall:['M5 36H14 M53 9H64 M14 65H25 M49 53H59','10,36 22,32 32,34 39,47 48,42 54,53 M32,34 46,24 58,10 M39,47 24,48 20,65',32,24]
 };
 function art(p,it){
  const ghost=window.EraGhostView?.enabled();
  const id=ghost&&(it.id==='walk'||it.id==='cool')?'walk':
   ghost&&(it.id==='pull'&&!it.strict||it.id==='prep'||it.id==='test'&&it.name==='Assisted benchmark'||!it.id&&it.icon==='pull')?'support':it.id==='press'?(it.level>=7?'invert':it.level>=3?'pike':'press'):it.id==='spring'&&it.level<2?'land':it.icon;
  const [base,body,x,y]=poses[id]||poses.warm;
  const box=make('div',{class:'rfArt','aria-hidden':'true'},p);
  box.innerHTML='<svg viewBox="0 0 74 74" fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="var(--orange)" stroke-width="3" d="'+base+'"/><path stroke="currentColor" stroke-width="4" d="M'+body+'"/>'+(x?'<circle cx="'+x+'" cy="'+y+'" r="5.8" fill="currentColor"/>':'')+'</svg>';
 }
 function skyline(p,w){
  const pts=[[9,61],[21,54],[33,56],[47,41],[58,45],[71,33],[82,39],[95,26],[108,31],[119,21],[131,25],[144,10],[157,15]];
  const path='M'+pts.map(v=>v.join(' ')).join('L');
  const s=make('div',{class:'rfPeak','aria-hidden':'true'},p);
  s.innerHTML='<svg viewBox="0 0 168 73"><path fill="currentColor" opacity=".1" d="'+path+'V73H9Z"/><path d="'+path+'" fill="none" stroke="currentColor" stroke-opacity=".38" stroke-width="2"/><path d="M'+pts.slice(0,w).map(v=>v.join(' ')).join('L')+'" fill="none" stroke="var(--orange)" stroke-width="2.5"/>'+pts.map(([cx,cy],i)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+(i===w-1?4.5:2.5)+'" fill="'+(i<w?'var(--orange)':'currentColor')+'"/>').join('')+'</svg>';
 }
 function setup(){
  const a=A(),t=now(),r=a.road;
  banner.replaceChildren();
  const top=make('div',{class:'rfHeader'},banner),titles=make('div',{},top);
  const live=r&&R.valid(r.start)&&!r.paused;
  const d=live?(t<r.start?r.start:t>E.addDays(r.start,90)?E.addDays(r.start,90):t):null;
  const p=live?E.day(a,d,storage.tests):null;
  line(titles,live?(t<d?'STARTS '+label(d).toUpperCase():d<t?'BLOCK COMPLETE':'WEEK '+p.week+' / 13 · '+p.phase.toUpperCase()):'CLIMBING  /  13 WEEKS','eyebrow');
  make('h2',{text:'Road to 5'},titles);
  skyline(top,p?.week||1);
  if(R.hold(a,t)&&(!live||t>d)){
   line(titles,'Recovery is still active.','rfSub');
   button(banner,'Open recovery',()=>show(t),'btn main small');
   if(r.paused)button(banner,'Resume original dates',()=>{delete r.paused;update()});
   return;
  }
  if(!p){
   line(titles,'Pull-ups  /  V4  /  Agility','rfSub');
   if(r?.paused){
    line(banner,'Paused · saved sessions stay on this device.');
    button(banner,'Resume original dates',()=>{delete r.paused;update()},'btn small main');return;
   }
   window.EraGhostView?.teaser(banner,setup);
   if(!expanded){button(banner,'View climbing plan',()=>{expanded=true;setup()});return}
   line(banner,'Start with assisted pulls, easy runs and footwork. Unlock power drills with smooth sessions, not just time.','rfBrief');
   const l=make('label',{class:'rfStart'},banner);l.append('Day 1');
   const input=make('input',{type:'date',min:E.addDays(t,-90),max:E.addDays(t,365)},l);input.value=preset();
   button(l,'Start plan',()=>{
    if(!input.value||!input.checkValidity()){input.reportValidity();return}
    a.road={start:input.value,log:{}};
    to(input.value>t?input.value:t);update();
    if(location.hash.startsWith('#road5'))history.replaceState(null,'',location.pathname+location.search);
    banner.scrollIntoView({block:'start'});
   },'btn main');
   line(banner,'Replaces Training and Daily Grind for 91 days here. Your existing logs stay. Pause to switch back.','athHint');
   button(banner,'Not now',()=>{expanded=false;setup()});
   return;
  }
  const n=R.best(r,storage.tests,t),marks=make('div',{class:'rfMarks'},banner);
  line(marks,n+' / 5 strict','rfValue');
  for(let j=0;j<5;j++)make('i',{class:j<n?'hit':''},marks);
  const cl=a.climbs.filter(x=>x?.s&&x.d>=r.start&&x.d<=t&&/^V(B|[0-9]+)$/.test(x.g)).map(x=>E.V_GRADES.indexOf(x.g));
  line(marks,(cl.length?E.V_GRADES[Math.max(...cl)]:'—')+' / V4','rfValue');
  const row=make('div',{class:'rfNav'},banner);
  button(row,(t<d?'Preview':t>d?'Review':'Day '+p.day)+' · '+p.title+'  →',()=>show(d),'btn small main');
  button(row,'13 weeks',()=>{openMap=!openMap;setup()},'btn small',{'aria-expanded':String(openMap)});
  if(openMap){
   const map=make('div',{class:'rfMap'},banner);
   R.weeks.forEach((title,i)=>{
    const day=E.addDays(r.start,i*7),b=button(map,'',()=>show(day),'rfWeek');
    line(b,String(i+1).padStart(2,'0'),'rfNum');line(b,title,'rfWTitle');line(b,label(day),'rfDate');tick(b,p.week===i+1);
   });
  }
  if(t<d)line(banner,'Start fresh. No need to catch up on the old workout below.','athHint');
  if(p.primer)button(banner,(p.primer.done?'✓ ':'')+'Later · pull-up practice →',()=>{show(d);document.querySelector('.rfPrimer')?.scrollIntoView({block:'start'})},'btn small');
  const strip=make('div',{class:'rfStrip'},banner);
  const symbols={run:'↝',off:'☾',power:'↟',wall:'△',strength:'◆'};
  const words={run:'Run',off:'Rest',power:'Pull',wall:'Wall',strength:'Pull'};
  const focus=R.inBlock(a,sel())?sel():d;
  const first=E.addDays(focus,-((E.day(a,focus,storage.tests).day-1)%7));
  for(let i=0;i<7;i++){
   const when=E.addDays(first,i),s=E.day(a,when,storage.tests),id=s.rest?'off':s.kind;
   const b=button(strip,'',()=>show(when),'rfSlot',{'aria-label':label(when)+' · '+s.title});
   line(b,s.code,'rfDow');line(b,s.done?'✓':symbols[id],'rfSymbol');line(b,s.check&&!s.rest?'Test':words[id],'rfWord');
   tick(b,when===focus);
  }
  const tools=details(banner,'Progressions & settings');
  button(banner,'+ Log another workout',()=>$('openLogWorkout')?.click(),'rfExtra');tools.open=openSettings;tools.ontoggle=()=>{if(tools.isConnected)openSettings=tools.open};
  line(tools,'Tap sets as you finish. Smooth = full control with 2–3 reps left. Most steps need two smooth sessions. Grip needs three. Start with a controlled rock-over before going dynamic. Tough holds the level, two misses ease it. Weeks 4, 8 and 12 reduce work.','rfBrief');
  line(tools,'Week 2 is a check, not a deadline. 0–1 strict: build with help. 2–4: use submaximal sets. 5: own them with clean form. Log strict results in the checks or Goals → Back.','rfBrief');
  line(tools,'V3 practice opens after two separate V2 days in the last five weeks, V4 after two V3 days. Log the grades on wall days. Hard moves stay optional.','rfBrief');
  for(const [k,desc] of [['dyno','Coach present for mini dynos + landings checked'],['invert','Coach present for inversions + safe exit practiced'],['fullPress','Coach cleared full-range strict wall presses']]){
   const l=make('label',{class:'rfOpt'},tools),c=make('input',{type:'checkbox'},l);l.append(desc);c.checked=!!r[k];
   c.onchange=()=>{r[k]=c.checked;openSettings=true;update()};
  }
  const refs=details(tools,'Why this progression?');
  for(const [name,url] of [
   ['NSCA · returning after time off','https://www.nsca.com/about-us/position-statements/safe-return-to-training/'],
   ['ACSM · strength and power','https://pubmed.ncbi.nlm.nih.gov/41843416/'],
   ['BMC + Lattice · movement drills','https://thebmc.co.uk/en/how-to-train-for-bouldering'],
   ['Climbing overuse review','https://pmc.ncbi.nlm.nih.gov/articles/PMC10756908/'],
   ['NSCA · plyometric volume','https://www.nsca.com/education/articles/kinetic-select/plyometric-exercises/'],
   ['NHS · run / walk','https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/'],
   ['Handstand progressions','https://www.crossfit.com/essentials/crossfit-handstand-push-up-rx-plan']
  ])make('a',{href:url,text:name,rel:'noopener noreferrer',target:'_blank'},refs);
  line(refs,'These principles inform the plan. Its exact doses and gates are coaching choices, not tests of tendon readiness.','athHint');
  button(tools,'Pause · show previous plan',()=>{if(confirm('Switch to your previous plan? Road to 5 dates and logs stay saved.')){r.paused=true;update()}});
  window.EraGhostView?.decorate(banner,p,{show,today:t,label,start:r.start,art,refresh:render});
 }
 // The interval display follows elapsed time, not timer ticks. It never auto-logs a run.
 let timer=null;
 function intervals(root,it,d,p){
  const speed=window.EraGhostView?.enabled()&&d===now()&&p.target?.offsets&&p.items[0]?.done?p.target:null;
  const [jog,walk]=R.runSeconds[it.level],period=jog+walk,total=it.n*period;
  const row=make('div',{class:'rfTimer'},root),read=line(row,'','rfValue');
  const key=[d,it.level,it.n].join('/');
  let pace;
  if(speed&&(!it.entry?.count||timer?.key===key)){
   pace=button(root,'Optional · Fast feet',()=>{
    if(timer?.key!==key)timer={key,elapsed:0};
    timer.quick=!timer.quick;draw();
   });
  }
  const go=button(row,'Start',()=>{
   if(timer?.key!==key||timer.elapsed>=total)timer={key,elapsed:0};
   if(timer.since){timer.elapsed+=(Date.now()-timer.since)/1000;delete timer.since}
   else timer.since=Date.now();
   draw();
  });
  button(row,'Reset',()=>{timer=null;draw()});
  function draw(){
   const t=timer?.key===key?timer:null,sec=Math.floor((t?.elapsed||0)+(t?.since?(Date.now()-t.since)/1000:0));
   const round=sec%period,moving=round<jog,left=(moving?jog:period)-round,done=sec>=total;
   read.textContent=done?'Walk 5 min':(moving?'Jog ':'Walk ')+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' · '+(1+Math.floor(sec/period))+'/'+it.n;
   if(pace){
    const on=!!t?.quick&&!done;tick(pace,on);pace.disabled=done;
    pace.textContent=on?'Fast feet · on':'Optional · Fast feet';
    const start=on?speed.offsets.find(s=>sec>=s&&sec<s+10):undefined;
    row.dataset.quick=String(start!==undefined);
    if(start!==undefined)read.textContent='Quick steps · '+(start+10-sec)+'s';
   }
   if(t&&done){t.elapsed=total;delete t.since}
   go.textContent=done?'Again':t?.since?'Pause':sec?'Resume':'Start';
  }
  row.draw=draw;draw();
 }
 setInterval(()=>{if(!document.hidden)document.querySelector('.rfTimer')?.draw?.()},500);
 function session(host,p,climbBox){
  const d=p.date,r=A().road,rec=r.log?.[d]||{},preview=d>now();
  const stop=()=>{if(confirm('Stop loading and switch to recovery? Logged work stays.')){timer=null;record(d).pain=true;update()}};
  const place=make('div',{class:'rfSession'},host);
  if(!p.outside){
  const nav=make('div',{class:'rfPager'},place);
  button(nav,'‹',()=>show(E.addDays(d,-1)),'btn small',{'aria-label':'Previous program day'}).disabled=p.day===1;
  const mid=make('div',{},nav);
  line(mid,label(d)+' · Day '+p.day+' / 91','rfValue');
  line(mid,p.theme+(p.light?' · Light':''),'athHint');
  button(nav,'›',()=>show(E.addDays(d,1)),'btn small',{'aria-label':'Next program day'}).disabled=p.day===91;
  }else line(place,label(d)+' · Recovery stays on across plans','rfValue');
  if(preview)line(place,'Preview only · targets update from your logs.','rfPreview');
  window.EraGhostView?.ribbon(place,p,art);
  line(place,p.why,'rfBrief');
  if(p.rest){
   if(!preview){
    if(p.paused&&!rec.pain&&d===now())button(place,'I’ve recovered · resume gently',()=>{
     if(confirm('Resume only if daily movement and warm-up are pain-free, with clinical clearance for an injury.'+(p.outside?' The previous plan will appear. Scale it down; don’t restart at full load.':''))){record(d).cleared=true;update()}
    });
    button(place,p.done?'✓ Rested · undo':'I rested',()=>{record(d).rest=!p.done;update()},'btn main');
    if(rec.restInstead&&!rec.pain)button(place,'Show planned day',()=>{delete record(d).restInstead;delete record(d).rest;update()});
    if(rec.pain)button(place,'Undo accidental pain flag',()=>{if(confirm('Only undo an accidental log.')){delete record(d).pain;delete record(d).rest;update()}});
   }
   return;
  }
  if(!preview){
   const bar=make('div',{class:'rfActions'},place);
   if(!p.done)button(bar,'Sore or tired · rest',()=>{timer=null;record(d).restInstead=true;update()});
   button(bar,'Pain · stop',stop);
  }
  for(const it of p.items){
   const block=make('section',{class:'rfExercise','data-move':it.id},place),head=make('div',{class:'rfLead'},block);
   art(head,it);
   const copy=make('div',{},head);
   line(copy,it.name,'athName');line(copy,it.dose,'athDose');
   if(it.rest)line(copy,'Rest '+it.rest+'s','athHint');
   if(it.stat){
    const stat=it.stat,next=R.ladders[it.id][it.level+1];
    const prog=make('div',{class:'rfProgress'},block);
    for(let j=0;j<R.ladders[it.id].length;j++)make('i',{class:j<=it.level?'hit':''},prog);
    const goal=it.level<stat.level?'Protect form':stat.clean+' / '+stat.need+' smooth';
    line(block,goal+(next&&it.level>=it.cap?' · Hold this level':next?' · Next: '+next[0]+' '+next[1]+' × '+next[2]:' · Maintain control'),'athHint');
    if(stat.why&&stat.why!=='Repeat for control')line(block,stat.why,'athHint');
   }
   if(p.target?.id===it.id&&window.EraGhostView?.enabled()&&d===now()){
    const t=p.target,aim=make('div',{class:'gsAimRow'},block);
    line(aim,t.name,'gsGoalName');line(aim,t.goal,'gsGoalValue');
    line(block,t.tip,'gsHint');
   }
   if(it.guard)line(block,it.guard,'rfGuard');
   if(['test','run','wall','route','slab','steep','spring'].includes(it.id))line(block,it.cue,'rfBrief');
   else {const how=details(block,'How to do it');line(how,it.cue,'rfBrief')}
   if(it.stat){
    const list=details(block,'Skill ladder');
    for(const [i,[name,count,rep]] of R.ladders[it.id].entries())line(list,(i===it.level?'● ':i<it.level?'✓ ':'○ ')+name+' · '+count+' × '+rep,i===it.level?'athDose':'athHint');
   }
   if(preview)continue;
   const edit=()=>{const q=record(d);return (q.ex??={})[it.id]??={}};
   const count=it.entry?.count||0;
   if(it.id==='run')intervals(block,it,d,p);
   if(it.id==='pull'&&!it.strict)line(block,'Feet on a sturdy step or use an assisted machine. Keep at least two good reps in reserve.','athHint');
   if(it.track||it.metric){
    const field=make('label',{class:'rfInput'},block);field.append(it.track||it.metric);
    const x=make('input',{type:it.metric?'number':'text',maxlength:32,placeholder:it.stat?.load?'Last: '+it.stat.load:it.metric?'0–10':'Optional'},field);
    if(it.metric){x.min=0;x.max=10;x.step=1}
    x.value=it.entry?.load||'';
    x.onchange=()=>{if(!x.checkValidity()){x.reportValidity();return}edit().load=x.value.trim().slice(0,32);save()};
   }
   const write=n=>{R.setCount(r,d,it,n,p.light);update()};
   if(it.id==='test'&&p.eligible){
    const row=make('div',{class:'rfActions'},block),v=storage.tests?.pullups?.[d];
    line(block,'Clean reps · zero is a valid result. Skip if not ready.','athHint');
    for(let j=0;j<=(p.week===2?1:5);j++){
     const b=button(row,String(j),()=>{
      const a=(storage.tests??={}).pullups??={};
      if(a[d]!=null&&a[d]!==j&&!confirm('Replace the strict result saved for this date?'))return;
      a[d]=j;write(1)
     },'btn small',{'aria-label':'Log '+j+' strict pull-ups'});tick(b,v===j);
    }
    if(v==null)button(row,it.done?'Undo skip':'Skip',()=>write(it.done?0:1));
   }else{
    const buttons=make('div',{class:'rfSets'},block);
    for(let i=1;i<=it.n;i++){
     const b=button(buttons,(count>=i?'✓ ':'')+(it.n===1?(it.done?'Done':'Mark done'):(it.id==='run'?'Lap ':'Set ')+i),
      ()=>write(count>=i?i-1:i),'btn small',{'aria-label':it.name+' · '+i+' of '+it.n});
     tick(b,count>=i);b.disabled=i>count+1;
    }
    if((it.strict||rec.easier?.[it.id]||it.stat&&it.k>0)&&!count)button(buttons,rec.easier?.[it.id]?'Usual':it.strict?'Use assistance':'Easier',()=>{(record(d).easier??={})[it.id]=!rec.easier?.[it.id];update()});
    if(it.done&&(it.stat||it.strict)){
     if(p.light)line(block,'Light week · no automatic increase.','athHint');
     const row=make('div',{class:'rfActions'},block);
     for(const [key,name] of [['clean','Smooth'],['hard','Tough'],['pain','Pain']]){
      const b=button(row,name,()=>{if(key==='pain'){stop();return}edit().feel=it.entry?.feel===key?'':key;update()});tick(b,it.entry?.feel===key)
     }
     const next=it.stat&&R.progress(r,it.id,E.addDays(d,1));
     line(block,!it.entry?.feel?'Smooth only if controlled, pain-free and well short of failure.':it.entry.feel==='hard'?'Hold or ease the next session.':next?.level>it.level&&it.level<it.cap?'Step earned. Recovery and skill gates still apply.':'Logged. Back off if sore tomorrow.','athHint');
    }
   }
  }
  if(p.primer){
   const block=make('section',{class:'rfExercise rfPrimer','data-move':'primer'},place);
   line(block,'LATER · OPTIONAL · 6 MIN','eyebrow');
   const head=make('div',{class:'rfLead'},block);art(head,{icon:'pull'});
   const copy=make('div',{},head);line(copy,p.primer.title,'athName');line(copy,p.primer.dose,'athDose');
   line(block,p.primer.cue,'rfGuard');
   if(!preview){
    button(block,p.primer.done?'✓ Practiced · undo':'Mark practice done',()=>{record(d).primer=!p.primer.done;update()},'btn small');
    button(block,'Pain · stop',stop,'btn small');
   }
  }
  if(!preview&&p.kind==='wall')climbBox(place,d);
  if(!preview){
   const b=button(place,rec.done?'Undo early finish':p.done?'✓ Complete':'Finish with what I did',()=>{record(d).done=!rec.done;update()},'btn main');
   b.disabled=!R.trained(rec)||p.done&&!rec.done;
  }
 }
 function intro(p){
  const eb=document.querySelector('.physicalIntro .eyebrow'),h=document.querySelector('.physicalIntro h1'),sub=document.querySelector('.physicalIntro .sub'),small=$('phase').nextElementSibling;
  for(const x of [eb,h,sub,small])if(!x.dataset.old)x.dataset.old=x.textContent;
  eb.textContent='ROAD TO 5 · DAY '+p.day;h.textContent=p.theme;sub.textContent='Climb · Pull · Move';small.textContent='of 13';
  $('phase').textContent=p.week;$('phasePill').textContent=p.phase.toUpperCase();
  if(p.outside){
   eb.textContent='RECOVERY';h.textContent='Rest today';sub.textContent='Training on hold';
   $('phase').textContent='–';small.textContent='on hold';$('phasePill').textContent='REST';
  }
  const days=E.week(A(),p.date,storage.tests).days;
  $('completed').textContent=days.filter(x=>x?.done&&!x.rest).length;
  $('cardioSum').textContent=days.reduce((s,v)=>s+(v?.items?.find(x=>x.id==='run')?.done&&v.road?v.runMins:0),0);
  const mark={run:'↝',off:'☾',wall:'△',power:'↟',strength:'◆'};
  $('days').querySelectorAll('.day').forEach((b,i)=>{
   const x=days[i];if(!x?.road)return;b.querySelector('.mark').textContent=x.done?'✓':x.rest?'☾':mark[x.kind];
   b.title=x.title;
  });
 }
 function finish(d){
  const p=E.day(A(),d,storage.tests);if(!p?.road)return 'open';
  if(p.rest){record(d).rest=!p.done;return 'ok'}
  if(!R.trained(A().road.log?.[d])||p.done&&!record(d).done)return 'open';
  record(d).done=!p.done;return 'ok';
 }
 // An incoming day link is a review, never permission for a URL to edit logs.
 // Only today's active plan can change. Re-check the tab and date at the tap.
 const restCard=make('section',{class:'panel',id:'restPreview',hidden:'','aria-live':'polite'});
 $('physicalView').prepend(restCard);
 function closeRest(){
  if(location.hash.startsWith('#rest='))history.replaceState(null,'',location.pathname+location.search);
  restCard.hidden=true;restCard.replaceChildren();
 }
 function reviewRest(){
  restCard.hidden=true;restCard.replaceChildren();
  if(!location.hash.startsWith('#rest='))return;
  const hash=location.hash,d=hash.slice(6),s=R.restStatus(A(),d,now(),storage.tests);
  switchTab('physical');restCard.hidden=false;
  line(restCard,'ROAD TO 5  /  '+(s==='date'?'REST':label(d)),'eyebrow');
  const title={date:'This link is not for today',inactive:'No active Road to 5 here',rest:'Already a rest day',complete:'Workout already finished',offer:'Rest today?'};
  make('h2',{text:title[s]},restCard);
  if(s==='inactive')line(restCard,'Open in the same browser as your active plan.','rfBrief');
  if(s==='offer'){
   const shown=A().road.start;
   line(restCard,'Keep logged sets and XP. No make-up workout.','rfBrief');
   button(restCard,'Rest today',()=>{
    if(location.hash!==hash||d!==now()){reviewRest();return}
    try{
     if(!sharedLog.current())throw Error();
    }catch{return alert('Another tab changed or storage is unavailable. Reload to check today before trying again.')}
    if(A().road.start!==shown||R.restStatus(A(),d,now(),storage.tests)!=='offer'){reviewRest();return}
    const log=A().road.log??={},prev=log[d];
    log[d]={...prev,restInstead:true};
    if(!save()){if(prev)log[d]=prev;else delete log[d];return}
    timer=null;closeRest();show(d);window.renderSchedule?.();window.eraRenderGoals?.();window.eraRenderPot?.();renderNudges();
   },'btn main');
  }
  button(restCard,s==='offer'?'Keep workout':'Close',closeRest);
  restCard.scrollIntoView({block:'start'});
 }
 window.addEventListener('hashchange',reviewRest);
 window.eraFlight={setup,session,intro,finish};
 const base=render;render=function(){base.apply(this,arguments);setup()};
 const open=()=>{if(location.hash.startsWith('#road5')){expanded=true;switchTab('physical');setup();banner.scrollIntoView({block:'start'})}};
 let last=now();
 function rollover(){const t=now();if(t!==last&&!document.hidden){if(sel()===last||R.active(A(),t))to(t);last=t;render()}}
 window.addEventListener('hashchange',open);document.addEventListener('visibilitychange',rollover);
 setInterval(rollover,60000);render();open();reviewRest();
})();
