// Flight School | a reversible overlay on the existing training program.
// Pure day builder. Personal data stays inside athlete.road in the usual backup.
const EraRoad = (() => {
 const DAYS=91, gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
 const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const inBlock=(a,d)=>valid(a?.road?.start)&&valid(d)&&d>=a.road.start&&gap(a.road.start,d)<DAYS;
 // Changing plans must never stand in for acknowledging a stop.
 function hold(a,d){
  const r=a?.road;if(!valid(r?.start)||!valid(d)||d<r.start)return false;
  const entry=r.log?.[d];
  return !!entry?.pain||(!entry?.cleared&&!safe(r,d));
 }
 const active=(a,d)=>(inBlock(a,d)&&!a.road.paused)||hold(a,d);
 const names=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];
 const phases=['Rebuild','Control','Spring','Flow'];
 const phase=w=>phases[w<=4?0:w<=8?1:w<=12?2:3];
 const weeks=[
  'Finish fresh','First pull check','Find balance','Absorb the work',
  'Push through the feet','Build tension','Aim before takeoff','Reset',
  'Recruit speed','Link precise moves','Project with intent','Taper','Show control'
 ];
 const muscles={
  pull:['back','biceps','grip'],row:['back','biceps'],curl:['biceps'],press:['shoulders','triceps','chest'],
  grip:['grip'],legs:['quads','glutes','hamstrings'],calf:['calves'],core:['core','hips'],
  spring:['calves','quads','glutes'],run:['calves','quads','glutes'],wall:['grip','back','core']
 };
 // name, sets, reps/time and one cue. The rung changes only with logged evidence.
 const ladders={
  pull:[
   ['Supported pull-up',2,'4','Use both feet on a stable platform or a counterweight machine. Press through feet only as needed.'],
   ['Supported pull-up',2,'5','Keep the same help. Lower for two seconds.'],
   ['Supported pull-up',3,'4','Same support. Add a short set, not more effort per rep.'],
   ['Supported pull-up',3,'5','Keep the last rep as smooth as the first.'],
   ['Less support',3,'4','Reduce assistance by one small step only. If you strain, put it back.'],
   ['Less support',3,'5','Pause with chin clear, then lower to straight arms.'],
   ['Light assistance',3,'4','Ease off foot pressure or reduce machine help one notch. No kicking.'],
   ['Light assistance',3,'5','When this feels smooth twice, reduce help a little and repeat with four reps.']
  ],
  press:[
   ['Incline push-up',2,'6','Hands on a stable high bench. Straight body, elbows diagonally back.'],
   ['Low incline push-up',2,'6','Lower the bench slightly. Keep ribs down and neck long.'],
   ['High-hands pike',2,'4','Hands on a sturdy bench. Hips up. Bend elbows, press tall.'],
   ['Floor pike',2,'4','Hips up, knees soft. Travel slightly forward, head stays clear of the floor.'],
   ['Floor pike',2,'6','Slow lower, push the floor away. Keep the same range.'],
   ['Low feet-up pike',2,'4','Feet on a low stable step. Never rest on your head.'],
   ['Low feet-up pike',3,'4','Control every inch. Stay here until inversion is coached.'],
   ['Coached wall hold',3,'10s','With your coach and a clear exit, hold straight elbows and push tall. Come down before shaking.'],
   ['Coached wall hold',3,'20s','Only with a coach. Safe entry and controlled exit every time.'],
   ['Coached partial handstand press',3,'1','Coach spotting, small range only. No head contact, kipping or failed reps.'],
   ['Coached partial handstand press',3,'2','Increase depth in tiny steps with a coach. Keep neck unloaded.'],
   ['Coached strict handstand push-up',2,'1','Only after full-range clearance with your coach. No head loading. Otherwise repeat partials.']
  ],
  legs:[
   ['Supported split squat',2,'5/side','Use a rail for balance, lower slowly. Front knee follows toes.'],
   ['Split squat',2,'6/side','Smooth three-second descent, steady front foot.'],
   ['Low step-up',2,'6/side','Whole foot on a sturdy step. Stand without springing off the other foot.'],
   ['Step-up + balance',2,'6/side','Lift the free knee, freeze for two seconds and lower slowly.'],
   ['Higher step-up',2,'5/side','Increase height slightly only if the pelvis stays level.'],
   ['Light loaded step-up',2,'5/side','Use a snug, light backpack. No twisting. Add a little load only after two easy days.']
  ],
  calf:[
   ['Calf raise',2,'8','Both feet. Pause high, lower for three seconds, no bouncing.'],
   ['Calf raise',2,'10','One set knees straight, one slightly bent. Use a rail.'],
   ['Staggered calf raise',2,'8/side','Bias the front leg. Keep pressure through the big toe.'],
   ['Supported single calf raise',2,'6/side','Fingertips on rail, flat floor. Slow return.'],
   ['Supported single calf raise',2,'8/side','Pause at the top and the bottom.']
  ],
  spring:[
   ['Snap to balance',2,'3','Rise on toes, then settle into a shallow squat. No jump. Hold still for two seconds.'],
   ['Lateral step + stick',2,'3/side','Step across a line. Freeze on one foot, knee tracking over toes. No flight.'],
   ['Tiny jump + stick',3,'2','Low two-foot jump on a flat, clear floor. Land quietly and freeze for two seconds.'],
   ['Low ankle springs',3,'3','Tiny two-foot bounces in place. Soft knees. Quick, quiet contacts, then freeze.'],
   ['Lateral hop + stick',2,'2/side','Hop a few inches sideways. Land stable for two seconds. No height goal.'],
   ['Target jumps',3,'3','Two feet. Pick a nearby line, swing arms, land on it and freeze. Accuracy over distance.'],
   ['Reactive line hops',3,'3','Call left or right before takeoff. Small two-foot hops, reset after each trio.']
  ],
  grip:[
   ['Supported jug pulls',2,'6s','Feet flat. Wrap a big rounded hold or bar, open hand. Pull lightly at 3/10.'],
   ['Supported jug pulls',2,'8s','Keep both feet down and shoulders active. Gentle open hand, 3/10.'],
   ['Supported jug pulls',3,'6s','Same hold, both feet planted. Light tension only.'],
   ['Supported jug pulls',3,'8s','Relax the thumb. Stop well before slipping.'],
   ['Supported jug pulls',3,'8s','Increase force a little to 4/10, not time. No added weight.'],
   ['Supported jug pulls',3,'10s','Stay on a jug, both feet planted, 4/10. No max test.']
  ],
  wall:[
   ['Rock-over reach',2,'2/side','Low on vertical jugs: shift hips over one foot, stand and touch the next hold.'],
   ['Hip pulse',2,'2/side','Feet stay on. Dip once through hips and legs, then float a hand to a big target.'],
   ['Deadpoint touch',3,'1/side','Both feet on. Tap a jug at the instant you feel weightless. Return in control.'],
   ['Deadpoint catch',3,'1/side','On a low wall, keep a foot on. Meet the jug softly with an active shoulder.'],
   ['One-foot release',2,'2','One hand and one foot stay connected. Let only the trailing foot float. Set it back silently.'],
   ['Coached mini dyno',3,'1','Coach present, clear mat, low and close jug to jug. Tiny pop, both hands, soft active shoulders. No max reach.']
  ],
  run:[
   ['Outdoor run / walk',4,'1m / 90s','Jog for 1 minute, walk for 90 seconds.'],
   ['Outdoor run / walk',5,'1m / 90s','Jog for 1 minute, walk for 90 seconds.'],
   ['Outdoor run / walk',5,'90s / 90s','Jog for 90 seconds, walk for 90 seconds.'],
   ['Outdoor run / walk',5,'2m / 1m','Jog for 2 minutes, walk for 1 minute.'],
   ['Outdoor run / walk',4,'3m / 1m','Jog for 3 minutes, walk for 1 minute.'],
   ['Outdoor run / walk',3,'5m / 1m','Jog for 5 minutes, walk for 1 minute.'],
   ['Outdoor run / walk',2,'8m / 1m','Jog for 8 minutes, walk for 1 minute.'],
   ['Easy outdoor run',1,'18 min','Run conversationally. Take walk breaks whenever needed.'],
   ['Easy outdoor run',1,'20 min','Comfortable pace. No hills or sprints needed.']
  ]
 };
 for(const [id,title,cue] of [
  ['row','Supported row','Support one hand on a bench. Pull a dumbbell or backpack toward your hip. Reps per arm.'],
  ['curl','Hammer curl','Dumbbells or bottles, thumbs up. Keep elbows still, lower for two seconds.']
 ])ladders[id]=[8,9,10,11,12].map(n=>[title,2,String(n),cue]);
 const runSeconds=[[60,90],[60,90],[90,90],[120,60],[180,60],[300,60],[480,60],[1080,0],[1200,0]];
 const cleanNeed=(id,level)=>id==='grip'?3:id==='wall'&&level===0?1:2;
 const history=(r,d)=>Object.entries(r?.log||{}).filter(([k,v])=>valid(k)&&k>=r.start&&k<d&&v).sort(([a],[b])=>a.localeCompare(b));
 const completed=e=>e?.n>0&&e.count>=e.n;
 function progress(r,id,d){
  const last= ladders[id].length-1;
  let level=0,clean=0,miss=0,prev=null,why='',load='',raise=false;
  for(const [date,rec] of history(r,d)){
   const x=rec.ex?.[id];if(!x?.count)continue;
   if(prev&&gap(prev,date)>=14){level=Math.max(0,level-2);clean=miss=0;raise=false}
   prev=date;
   if(x.load)load=x.load;
   if(rec.pain||x.feel==='pain'){level=Math.max(0,level-2);clean=miss=0;raise=false;why='Reset after pain';continue}
   // Deloads neither advance nor erase progress. A clean rehearsal below a gate
   // can't unlock the next rung; it isn't equivalent to a missed working set.
   if(x.light||x.strict)continue;
   if(Number.isInteger(x.level)&&x.level!==level){
    if(x.level<level&&rec.easier?.[id]){level=Math.max(0,x.level);clean=0}
    else if(x.feel==='clean')continue;
   }
   if(!completed(x)||x.feel==='hard'){
    clean=0;raise=false;why='Repeat with more help';
    if(++miss>=2){level=Math.max(0,level-1);miss=0;why='Easier after two misses'}
    continue;
   }
   if(x.feel!=='clean'){clean=0;continue}
   miss=0;why='Repeat for control';
   if(++clean>=cleanNeed(id,level)){
    clean=0;why='Smooth sessions earned';
    if(level<last)level++;
    else if(id==='row'||id==='curl'||id==='pull'){
     level=id==='pull'?last-1:0;raise=true;why=id==='pull'?'One notch less help if smooth':'Smallest load increase if smooth';
    }
   }else raise=false;
  }
  if(prev&&gap(prev,d)>=14){level=Math.max(0,level-2);clean=0;raise=false;why='Easier after a break'}
  return {level,clean,need:cleanNeed(id,level),why,load,raise};
 }
 const best=(r,tests,d)=>Math.max(0,...Object.entries(tests?.pullups||{}).filter(([k,n])=>k>=r.start&&k<=d&&valid(k)&&Number.isInteger(n)&&n>=0).map(([,n])=>n));
 const safe=(r,d)=>history(r,d).reduce((on,[,v])=>v.pain?false:v.cleared?true:on,true);
 const trained=rec=>Object.values(rec?.ex||{}).some(x=>x?.count>0);
 const wallGrades=(a,d)=>{
  const sends=(a.climbs||[]).filter(x=>x?.s&&x.d>=a.road.start&&x.d<d&&gap(x.d,d)<=35);
  const days=g=>new Set(sends.filter(x=>x.g===g).map(x=>x.d)).size;
  return {two:days('V2'),three:days('V3')};
 };
 // A score to chase within today's prescribed work. A challenge is never a new
 // exercise and never changes a ladder, the actual set count, or an XP award.
 function target(p,r){
  if(p.rest||p.outside||p.done||p.light)return null;
  const recent=history(r,p.date).reverse().filter(([d])=>gap(p.date,d)<=14);
  const rec=r.log?.[p.date]||{};
  const backedOff=x=>x.pain||x.cleared||x.restInstead||Object.values(x.ex||{}).some(v=>['hard','pain'].includes(v?.feel));
  if(rec.cleared||backedOff(rec)||Object.values(rec.easier||{}).some(Boolean)||
    recent.some(([d,x])=>gap(p.date,d)<=7&&(x.pain||x.cleared)))return null;
  const step=id=>p.items.find(it=>it.id===id);
  function clean(id,item){
   const pair=recent.filter(([,x])=>x.ex?.[id]?.count).slice(0,2);
   return pair.length===2&&pair[0][1].ex[id].level===item.level&&
    pair.every(([,x])=>{const y=x.ex[id];return !backedOff(x)&&!y.light&&!y.strict&&completed(y)&&y.feel==='clean'})&&
    !recent.some(([d,x])=>gap(p.date,d)<=3&&backedOff(x));
  }
  const result=(id,name,goal,tip,extra={})=>({id,name,goal,tip,...extra});
  if(p.kind==='run'){
   const run=step('run');
   if(!run||run.done)return null;
   if(p.week>=5&&p.day%7===4&&run.level>=4&&clean('run',run)){
    // Same total time. Both windows are inside jogging, including at the
    // longer continuous stages. The user chooses them after warming up.
    const [j,w]=runSeconds[run.level],offsets=w?[j-30,2*j+w-30]:[300,600];
    return result('run','Fast feet','2 × 10 sec','Fresh legs only. Shorter, quicker steps at easy effort. Flat ground, no sprint.',{offsets});
   }
   return result('run','Pacing',run.n>1?run.n+' steady rounds':run.rep+' steady','Keep the last minute as smooth as the first. You can still talk.');
  }
  if(p.kind==='wall'){
   if(!step('slab')||step('slab').done)return null;
   const last=history(r,p.date).reverse().find(([,x])=>x.ex?.slab?.count&&/^(?:[0-9]|10)$/.test(String(x.ex.slab.load)));
   const prev=last?Number(last[1].ex.slab.load):null;
   const aim=prev===null?8:Math.min(10,prev+1);
   return result('slab','Silent feet',aim+' / 10',prev===null?'Count the first 10 toe placements on easy slab. No retaps.':
    'Last: '+prev+'/10. Same grade. One try per step, no extra laps.');
  }
  const pull=step('pull'),curl=step('curl');
  if(p.check&&step('test')&&!step('test').done)return null;
  if(pull&&!pull.done){
   const dose=pull.strict?pull.n+' × '+pull.strict:pull.dose;
   if(!pull.strict&&p.week>=3&&pull.cap>2&&clean('pull',pull)){
    return result('pull','Tempo pulls',dose,'Use the same help. Lower for 3 seconds. Leave 2 clean reps in reserve.');
   }
   return result('pull',pull.strict?'Strict pulls':'Assisted pulls',dose,
    pull.strict?'No swing. Keep a clean rep in reserve.':p.week<=2?'Match all reps without kicking. Keep 3 in reserve. Log the help you used.':'Chin clear, smooth return. Leave 2 good reps. Log the help you used.');
  }
  if(curl&&!curl.done)return result('curl','Hammer curls',curl.dose,'Elbows still. Take 2 seconds to lower. Keep the last rep clean.');
  return null;
 }
 function restStatus(a,d,today,tests){
  if(!valid(d)||d!==today)return 'date';
  const p=day(a,d,tests);
  if(!p||p.outside)return 'inactive';
  if(p.rest)return 'rest';
  return p.done?'complete':'offer';
 }
 const ids=['run','off','power','run','wall','off','strength'];
 function day(a,d,tests){
  if(!active(a,d))return null;
  const r=a.road,i=gap(r.start,d),week=Math.floor(i/7)+1,slot=i%7,rec=r.log?.[d]||{};
  const code=names[(new Date(d+'T12:00:00').getDay()+1)%7],kind=ids[slot],light=week%4===0;
  const check=slot===6&&[2,4,6,8,10,12,13].includes(week);
  const paused=!safe(r,d)&&!rec.cleared,stop=paused||rec.pain||rec.restInstead;
  const outside=!inBlock(a,d)||r.paused;
  const p={road:true,outside,date:d,code,week,day:i+1,phase:phase(week),theme:outside?'Recovery':weeks[week-1],light,kind,check,
   title:'',why:'',type:'RECOVERY',items:[],minutes:0,rest:kind==='off'||!!stop,paused};
  const add=(id,name,dose,cue,n=1,extra={})=>{
   const entry=rec.ex?.[id],m=muscles[id]||muscles[extra.icon];
   p.items.push({id,name,dose,cue,n,ex:{m:m?{p:m,s:[]}:null},entry,kind:'task',done:(entry?.count||0)>=n,...extra});
  };
  const move=(id,cap=99,opts={})=>{
   const stat=progress(r,id,d),e=rec.ex?.[id],last=ladders[id].length-1;
   const k=Math.min(last,stat.level,cap);
   const level=e?.count?Math.min(last,Math.max(0,e.level||0)):Math.max(0,k-(rec.easier?.[id]?1:0));
   const [name,count,rep,cue]=ladders[id][level];
   const n=e?.count?e.n:Math.max(1,Math.min(count,opts.limit||count)-(light&&id!=='run'?1:0));
   add(id,name,n+' × '+rep,cue,n,{stat,level,cap,k,rep,icon:id,rest:90,...opts});
  };
  const finish=()=>{
   p.count=p.rest?Number(!!rec.rest):p.items.filter(x=>x.done).length;
   p.total=p.rest?1:p.items.length;p.done=p.count===p.total||(!p.rest&&!!rec.done&&trained(rec));
   p.target=target(p,r);
   return p;
  };
  if(p.rest){
   p.title=stop?'Recovery day':slot===1?'Full rest':'Mobility + rest';
   p.why=rec.restInstead&&!rec.pain&&!paused?'Rest today. Any logged sets stay saved. No catch-up session.':stop?'No loading today. A pop, swelling, weakness, or pain that persists or returns needs a clinician. Do not test through it.':
     slot===1?(week===2?'Nothing to add. If you have a sports class, let that be your only activity. Take tomorrow easy if sore.':'No required training. Sleep, eat regularly and let your hands recover.'):
     'No pulling, jumping or running. Optional: 2 gentle rounds of 5 ankle rocks per side, 5 hip switches and 5 wall slides. No forced stretch.';
   return finish();
  }
  const prior=history(r,d).reverse();
  const easing=rec.cleared||prior.some(([date,x])=>gap(date,d)<=7&&(x.pain||x.cleared));
  if(kind==='run'){
   p.title='Outdoor run / walk';p.type='ENGINE';p.morning=true;
   p.why='Flat, well-lit loop. Keep a full sentence easy. Walk if sore, dark or slick. Never make up missed miles.';
   add('walk','Brisk walk','5 min','Build speed gradually. Choose safe footing and wear something visible.',1,{icon:'run'});
   move('run',easing?0:light?1:week<=2?1:week<=4?3:week<=8?6:8,{rest:0});
   const it=p.items[1],secs=runSeconds[it.level];
   p.runMins=it.n*secs[0]/60;p.minutes=10+Math.ceil((secs[0]+secs[1])*it.n/60);
   add('cool','Walk it out','5 min','Ease back to a stroll. Optional afterwards: 20 seconds each side for calf and hip flexor, twice.',1,{icon:'mobility'});
   // Optional skill rehearsal: not a strength set or a progression credit.
   if(i===0&&!easing)p.primer={start:990,minutes:6,title:'Pull-up practice',done:!!rec.primer,
    dose:'1 × 3 · feet supported',
    cue:'Only if fresh and pain-free. Walk 3 min, roll shoulders, then stand on a stable step at a bar. Keep both feet planted. Stand up with your legs, gently guiding elbows down. Keep nearly all weight on your feet. No hanging, slow negatives or max attempts. If you feel yesterday’s climb, skip. No bar? Rehearse the motion standing without resistance.'};
   return finish();
  }
  const wall=kind==='wall',power=kind==='power',early=week<=2;
  const grade=wallGrades(a,d);
  const spring=progress(r,'spring',d),grip=progress(r,'grip',d);

  const lastStrength=prior.find(([,x])=>x.ex?.pull?.count);
  const lastWall=prior.find(([,x])=>x.ex?.wall?.count);
  const lastRelevant=wall?lastWall:lastStrength;
  const reset=week>1&&(!lastRelevant||gap(lastRelevant[0],d)>12);
  const cautious=easing||reset;
  const base=early||cautious;
  const wallReady=grade.two>=2&&week>=5&&!light&&!cautious;
  const project4=wallReady&&grade.three>=2&&week>=9;
  add('warm',wall?'Warm up on jugs':'Raise the temperature',wall?'15 min · 3 easy climbs':'7 min · move + prime',
   wall?'Walk briskly for 5 min. Circle wrists and shoulders, open and close hands. Build through three very easy VB–V0 climbs on big holds. Downclimb.':
   'Walk briskly for 4 min, then 6 ankle rocks and 5 shallow squats, shoulder circles and 5 wall slides. Add time if still stiff.',1,{icon:'warm'});
  if(wall){
   p.type='CLIMBING';p.title=light?'Easy wall · technique':week%2?'Slab + silent feet':'Overhang + tension';
   p.minutes=light?30:base?35:week<=8?45:55;
   p.why='Stop at '+(light?5:base?7:week<=8?9:10)+' problems or '+p.minutes+' min, whichever comes first, warm-ups included. Big holds, open hand. Rest 2–3 min. Downclimb before grip fades.';
   const dyno=r.dyno&&week>=9&&spring.level>=3&&grip.level>=2&&grade.three>=2;
   move('wall',cautious||light?0:early?1:week<=4?2:dyno?5:4,{rest:120,
    guard:'Only on big holds over a clear pad. No full release without a coach and controlled landings. Stop on the first uncontrolled catch.'});
   add('slab','Slab · silent feet','10 placements','Pick a tiny spot. Look at it until your toe lands. Shift your belt buckle over it. Count hits with no tap or readjustment.',1,{icon:'slab',metric:'Quiet steps / 10'});
   if(!light)add('steep','Overhang · keep tension',base?'1 × 3 moves':'2 × 4 moves','Shallow overhang, big holds. Straight arms, pull inward with toes, turn a hip toward the wall. If feet cut, use vertical terrain.',1,{icon:'steep'});
   if(!light)add('route',project4?'Explore a V4':wallReady?'Link a V3':'Repeat a smooth V1',project4?'1–2 tries · one sequence':wallReady?'2 tries · 3 min apart':'1–2 easy problems',
    (project4?'Only if two V3 days felt controlled. Rehearse one low sequence, no desperate catches.':wallReady?'Only if V2 feels comfortable. Read the feet, rest, change one thing.':'If V1 feels easy and fingers are happy, choose one friendly V2 instead. No need to top out.')+' Use easy holds if your gym grades differently. Skip if you reached the cap.',1,{icon:'wall'});
   return finish();
  }
  p.type='STRENGTH';p.title=check?'Pull-up checkpoint':power?'Pull + spring':'Pull + balance';
  p.minutes=light?30:base?35:check?40:50;
  p.why=(cautious?'Use easy assistance and half your normal load. ':light?'Lighter week. No added load. ':base?'Keep 3 reps in reserve. ':'Keep 2 good reps in reserve. ')+
   'Rest 2–3 min on pulls, 60–90s on accessories. Leave ~48 hours between hard hand sessions. Skip, don’t stack.';
  if(!check){
   const canJump=week>=3&&!light&&!cautious&&progress(r,'calf',d).level>=1&&progress(r,'legs',d).level>=1;
   move('spring',canJump?(week<=4?2:week<=8?4:6):early&&week===1?0:1,{rest:90,
    guard:'Jump only if walking, squats and calf raises are comfortable. Stop at the first noisy, stiff or off-balance landing. Step instead.'});
  }
  add('prep','Shoulder-blade pulls','1 × 5 + 2 easy assisted reps','Use feet for support, shoulders away from ears. Arms stay straight for five small lifts. Then do two easy supported pull-ups. Rest 2 min.',1,{icon:'pull'});
  const lastTest=Object.keys(tests?.pullups||{}).filter(k=>valid(k)&&k>=r.start&&k<d&&gap(k,d)<=21&&Number.isInteger(tests.pullups[k])).sort().pop();
  const bestSet=lastTest?tests.pullups[lastTest]:0;
  const recent=prior.filter(([date,x])=>gap(date,d)<=14&&!x.pain&&completed(x.ex?.pull)&&x.ex.pull.feel==='clean');
  const lastPull=prior.find(([,x])=>x.ex?.pull?.count)?.[1].ex.pull;
  const ready=!cautious&&recent.length>=2&&lastPull?.feel==='clean'&&completed(lastPull);
  if(check){
   p.eligible=!!ready;
   add('test',ready?'One strict set':'Assisted benchmark',ready?(week===2?'Stop at 1 clean rep':'One set · cap at 5'):'Compare support · no max test',
    ready?'Only if very light assistance feels easy today and joints are comfortable. Start still, straight arms, overhand. Bring chin over bar, no swing. Lower with control. Stop before a grind. If unsure, skip and compare assistance instead.':
    'No need to force a rep. Compare your first assisted set with your last one at the same support. Earn two recent smooth pull sessions first.',1,{icon:'pull'});
  }
  // One max rep is not a working weight. Keep assistance until there is a margin.
  const strict=rec.ex?.pull?.count?rec.ex.pull.strict:(!check&&bestSet>=2&&ready&&!light&&!rec.easier?.pull?Math.min(3,bestSet-1):0);
  if(strict){
   add('pull','Strict pull-ups','3 × '+strict,'No swing. Keep one rep in reserve. Switch to assistance if speed drops. Never add a failed attempt.',3,{icon:'pull',strict,rest:150,level:progress(r,'pull',d).level});
  }else move('pull',cautious?0:early?2:7,{limit:check||base?2:3,rest:150,track:'Help used · band, feet or machine lb',
    guard:'Overhand grip. Start still with straight arms, chin over bar, lower slowly. Use a solid bar. No bar? Substitute an easy lat pulldown; don’t count it as a pull-up.'});
  const extraWall=!power&&!check&&wallReady&&week>=5&&grip.level>=1;
  // This is an alternative to the accessory row, never extra grip volume.
  if(extraWall)add('bonusWall','Second wall · easy feet','10 min · 3 easy climbs','Instead of grip and rows. Easy slab only, quiet feet and downclimb. No gym? Do two sets of five slow supported step-ups per leg.',1,{icon:'slab'});
  else if(!check&&power)move('grip',cautious?0:early?1:week<=4?2:5,{rest:90,guard:'Feet carry most of the weight. No small edges, fingerboard maxes, full crimps or campus work. Skip with any finger tenderness.'});
  else if(!check)move('row',cautious?0:4,{track:'Load per arm · lb',limit:base?1:2});
  if(!check||!light)move('curl',cautious?0:4,{track:'Load per arm · lb',limit:base||check?1:2});
  const pressCap=cautious?0:early?1:week<=4?3:week<=8?6:!r.invert?6:!r.fullPress?10:11;
  move('press',pressCap,{limit:base?1:3,guard:'Advance only with comfortable wrists and shoulders. All inversions require a coach, an exit you’ve practiced and a clear space. No coach? Stay with pikes.'});
  move('legs',base?1:week<=4?2:5,{limit:check||base?1:2});
  if(!power&&!light&&!check)add('hinge','Hip hinge',base?'1 × 8':'2 × 8','Soft knees. Reach hips back with a long spine. Push through feet to stand tall. Start unweighted. Add a light backpack only after two smooth sessions.',1,{icon:'hinge'});
  if(power||!check)move('calf',base?1:4,{limit:base?1:2});
  add('core',power?'Dead bug':'Side plank',power?(early||light?'1 × 5/side':'2 × 6/side'):(early||light?'1 × 15s/side':'2 × 20s/side'),
   power?'Exhale. Reach opposite arm and leg away. Keep ribs down, stop before your back arches.':'Elbow under shoulder. Start knees bent. When easy, lengthen the lever by extending legs. Hips stay stacked.',1,{icon:power?'core':'side'});
  add('mobility','High-step mobility','4 min · both sides','5 gentle 90/90 hip switches, 5 knee-to-wall ankle rocks per side, 5 wall slides. Repeat without forcing range.',1,{icon:'mobility'});
  return finish();
 }
 function setCount(road,d,it,n,light){
  const rec=road.log[d]??={};const ex=rec.ex??={};
  if(!n){delete ex[it.id];delete rec.done;return}
  const x=ex[it.id]??={};Object.assign(x,{count:Math.min(n,it.n),n:it.n,level:it.level||0,strict:it.strict||0,light,rep:it.rep||it.dose});
  if(x.count<it.n){delete x.feel;delete rec.done}
 }
 return {DAYS,inBlock,restStatus,hold,active,valid,progress,best,day,trained,phase,weeks,ladders,runSeconds,setCount,completed};
})();
if(typeof module!=='undefined')module.exports=EraRoad;
