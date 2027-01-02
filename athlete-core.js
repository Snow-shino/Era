/* Era v1.25 — comeback plan: the plan, the progression rules and the levels. No screen code here, so it can be tested.
   Everything personal (results, weights, start date, goal changes) lives in storage.athlete on the device, never in this file. */
const EraAthlete=(()=>{
 const road=typeof EraRoad!=='undefined'?EraRoad:require('./road-core.js');
 const DAY=864e5,noon=d=>new Date(d+'T12:00:00');
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const addDays=(d,n)=>{const x=noon(d);x.setDate(x.getDate()+n);return iso(x)};
 const dayGap=(a,b)=>Math.round((noon(b)-noon(a))/DAY);
 const isDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'');
 const code=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][noon(d).getDay()];
 const mondayOf=d=>addDays(d,-((noon(d).getDay()+6)%7));

 /* ---------- body-part goals ----------
    Level 0 until the goal is met. Each level after that asks for one more small step.
    own:true are the goals the user set; the rest are starter suggestions. Every target can be edited in the app. */
 const AREAS=[
  {k:'back',name:'Back',goal:3,step:1,unit:'pull-ups',own:true,label:'Clean pull-ups in a row',how:'Start from a still hang. Chin over the bar, no kicking, all the way down.'},
  {k:'grip',name:'Grip',goal:10,step:5,unit:'sec',own:true,label:'Hang on a 20 mm edge',how:'Both hands, feet off the floor, elbows and shoulders switched on. Warm up first and stop the moment anything hurts.'},
  {k:'engine',name:'Heart + lungs',goal:720,step:30,unit:'time',down:true,own:true,label:'One mile',how:'Track, flat path or treadmill. Walking breaks are fine, the clock keeps running.'},
  {k:'biceps',name:'Biceps',goal:15,step:5,unit:'sec',label:'Hold your chin over the bar',how:'Step or jump up to the top, then hold still. Count until your chin drops.'},
  {k:'chest',name:'Chest',goal:10,step:2,unit:'reps',label:'Full push-ups in a row',how:'Hands and toes, body straight, chest to a fist off the floor.'},
  {k:'shoulders',name:'Shoulders',goal:8,step:1,unit:'reps',label:'Pike push-ups in a row',how:'Hips high, head travels down in front of your hands.'},
  {k:'triceps',name:'Triceps',goal:8,step:1,unit:'reps',label:'Close-hands push-ups in a row',how:'Hands under your chest, elbows brush your sides.'},
  {k:'core',name:'Core',goal:30,step:5,unit:'sec',label:'Hollow hold',how:'Lower back stays pressed into the floor, arms and legs long.'},
  {k:'quads',name:'Quads',goal:60,step:10,unit:'sec',label:'Wall sit',how:'Thighs level, back flat on the wall, hands off your legs.'},
  {k:'glutes',name:'Glutes',goal:15,step:2,unit:'reps',label:'Single-leg bridges, each side',how:'Full height every rep. Count your weaker side.'},
  {k:'hamstrings',name:'Hamstrings',goal:10,step:2,unit:'reps',label:'Single-leg reaches, each side',how:'Hinge at the hip with a flat back, touch the floor or a block, stand up without putting the other foot down.'},
  {k:'hips',name:'Hips',goal:20,step:3,unit:'reps',label:'Side-lying leg raises, each side',how:'Body in one line, toes forward, two seconds down.'},
  {k:'calves',name:'Calves',goal:20,step:2,unit:'reps',label:'Single-leg calf raises, each side',how:'All the way up, slow all the way down, fingertips on a wall for balance only.'}
 ];
 const AREA=Object.fromEntries(AREAS.map(a=>[a.k,a]));

 /* ---------- exercises ----------
    pace: how many clean sessions before a step up. Big muscles 1, pulling and elbows 2, fingers 3.
    variants are harder versions of the same move; gate holds one back until a body part reaches a level.
    counts: a clean set of that version is also a result for that body part's goal. */
 const PACE={big:1,arms:2,fingers:3};
 const M=(p,s=[])=>({p,s}),CLIMB=M(['grip','back'],['biceps','core','shoulders']),RUN=M(['quads','hamstrings','glutes','calves'],['core','hips']);
 const v=(name,min,max,inc,x={})=>Object.assign({name,min,max,inc},x);
 const EX={
  warm:{kind:'task',min:8,name:'Warm-up',cue:'Easy bike or brisk walk, then hips, ankles, shoulders and wrists.'},
  climbwarm:{kind:'task',min:12,name:'Climbing warm-up',cue:'5 min easy cardio, shoulder circles, 10 gentle finger curls, then 4 very easy climbs on big holds.'},
  cool:{kind:'task',min:12,name:'Cool-down',cue:'Slow walk, then hips, hamstrings, chest and forearms. Easy breathing, nothing forced.'},
  mobility:{kind:'task',min:15,name:'Mobility',cue:'Ankles to the wall, deep squat hold, hip openers, thoracic twists. Good for boarding and high feet.'},
  jump:{kind:'reps',cls:'big',sets:3,m:M(['quads','glutes'],['calves','hamstrings']),cue:'Do these fresh. Land quietly, step down, rest a minute.',home:'Jump up onto a sturdy step, or jump and land softly on the spot.',
   v:[v('Low box jumps',3,5,1),v('Higher box jumps',3,5,1,{gate:{quads:1,calves:1}}),v('Depth jumps',3,5,1,{gate:{quads:3,calves:3}})]},
  squat:{kind:'load',cls:'big',sets:3,wstep:5,m:M(['quads','glutes'],['core','hamstrings']),cue:'Hold the weight at your chest, sit between your knees, drive up.',home:'Slow squats with a loaded backpack.',
   v:[v('Goblet squat',8,12,1),v('Barbell squat',5,8,1,{gate:{quads:2,core:1}})]},
  hinge:{kind:'load',cls:'big',sets:3,wstep:5,m:M(['hamstrings','glutes'],['back','grip']),cue:'Push your hips back, flat back, feel your hamstrings, stand tall.',home:'Single-leg reaches, slow.',
   v:[v('Dumbbell Romanian deadlift',8,12,1),v('Trap-bar or barbell deadlift',5,8,1,{gate:{hamstrings:1,core:1}})]},
  split:{kind:'load',cls:'big',sets:3,wstep:5,m:M(['quads','glutes'],['hips','hamstrings']),cue:'Reps are per leg. Start with no weight if that is hard enough: enter 0.',home:'No weight, 3 seconds down.',
   v:[v('Split squat',8,12,1),v('Bulgarian split squat',8,12,1,{gate:{quads:1}})]},
  wallsit:{kind:'secs',cls:'big',sets:2,m:M(['quads'],['glutes']),cue:'Snowboard legs. Shift your weight heel to toe while you hold.',v:[v('Wall sit',25,60,5,{counts:'quads'})]},
  bridge:{kind:'reps',cls:'big',sets:2,m:M(['glutes'],['hamstrings','core']),cue:'Pause for a second at the top.',v:[v('Two-leg bridge',12,20,2),v('Single-leg bridge',6,15,1,{counts:'glutes'})]},
  reach:{kind:'reps',cls:'big',sets:2,m:M(['hamstrings','glutes'],['hips','core']),cue:'Per leg. Fingertips on a wall until your balance is steady.',v:[v('Single-leg reach',5,10,1,{counts:'hamstrings'})]},
  hips:{kind:'reps',cls:'big',sets:2,m:M(['hips'],['glutes','core']),cue:'Per side, slow on the way down.',v:[v('Side-lying leg raise',10,20,2,{counts:'hips'})]},
  calf:{kind:'reps',cls:'big',sets:3,m:M(['calves']),cue:'For standing on front points and small footholds. Slow on the way down.',v:[v('Two-leg calf raise',12,20,2),v('Single-leg calf raise',8,20,2,{counts:'calves'})]},
  skater:{kind:'reps',cls:'big',sets:2,m:M(['hips','glutes'],['quads','calves']),cue:'Per side. Stick each landing for two seconds.',v:[v('Side step and balance',6,10,1),v('Skater hops',4,8,1,{gate:{hips:1}}),v('Skater jumps',6,10,1,{gate:{hips:2,quads:2}})]},
  pushup:{kind:'reps',cls:'big',sets:3,m:M(['chest'],['triceps','shoulders','core']),cue:'Stop with one good rep left.',
   v:[v('Push-ups, hands on a bench',6,12,1),v('Push-ups',4,12,1,{counts:'chest'}),v('Explosive push-ups',4,8,1,{gate:{chest:1}})]},
  pike:{kind:'reps',cls:'big',sets:2,m:M(['shoulders'],['triceps','core']),cue:'Hips high. A press with light dumbbells is a fine swap.',v:[v('Pike push-ups',3,10,1,{counts:'shoulders'})]},
  close:{kind:'reps',cls:'big',sets:2,m:M(['triceps'],['chest','shoulders']),cue:'Elbows close to your sides.',v:[v('Close push-ups, hands on a bench',6,12,1),v('Close push-ups',3,10,1,{counts:'triceps'})]},
  hollow:{kind:'secs',cls:'big',sets:2,m:M(['core']),cue:'If your back lifts off the floor, bend your knees.',v:[v('Tucked hollow hold',15,30,5),v('Hollow hold',15,40,5,{counts:'core'})]},
  sideplank:{kind:'secs',cls:'big',sets:2,m:M(['core'],['hips','shoulders']),cue:'Each side.',v:[v('Side plank',15,45,5)]},
  balance:{kind:'secs',cls:'big',sets:2,m:M(['calves'],['hips','core']),cue:'Each leg, soft knee, arms out like you are on a board.',v:[v('Single-leg balance',20,40,5),v('Single-leg balance, eyes closed',10,30,5)]},
  boxing:{kind:'mins',cls:'big',type:'boxing',rate:'moderate',m:M(['shoulders','core'],['back','chest','triceps','calves']),cue:'2 min rounds with 1 min rest. Light feet, loose shoulders, snap back to your guard.',v:[v('Shadowboxing',8,20,2)]},
  run:{kind:'stage',cls:'arms',rate:'moderate',m:RUN,cue:'You should be able to talk the whole time. 5 min walk before and after.',
   stages:[['Run 1 min, walk 90 sec × 8',20],['Run 90 sec, walk 2 min × 6',21],['Run 90 sec, walk 90 sec, run 3 min, walk 3 min × 2',18],['Run 3, walk 1½, run 5, walk 2½ × 2',24],['Run 5 min, walk 3 min × 3',24],['Run 8 min, walk 5 min, run 8 min',21],['Run 10 min, walk 3 min, run 10 min',23],['Run 20 min, no stopping',20],['Run 25 min, no stopping',25],['Run 25 min with 4 × 1 min faster',25]]},
  assisted:{kind:'reps',cls:'arms',sets:3,m:M(['back'],['biceps','grip']),cue:'Full hang to chin over the bar. Rest 2 min. Use the band or machine that leaves one rep in the tank.',home:'Feet on a chair for help.',
   v:[v('Pull-ups with a strong band',3,8,1),v('Pull-ups with a light band',3,8,1),v('Clean pull-ups',1,12,1,{counts:'back'}),v('Pull-ups with added weight',3,5,1,{gate:{back:6}})]},
  negative:{kind:'secs',cls:'arms',sets:2,m:M(['back','biceps'],['grip','shoulders']),cue:'2 lowers each set. Step up to the top, then lower as evenly as you can.',v:[v('Slow lowers',3,8,1)]},
  tophold:{kind:'secs',cls:'arms',sets:2,m:M(['biceps','back'],['grip']),cue:'Step up, do not jump. Shoulders down, breathe.',v:[v('Chin-over-bar hold',5,20,5,{counts:'biceps'})]},
  row:{kind:'load',cls:'arms',sets:3,wstep:5,m:M(['back'],['biceps','shoulders']),cue:'Per arm. Pull your elbow to your hip, pause, lower slowly.',home:'Rows with a loaded backpack.',v:[v('One-arm dumbbell row',8,12,1)]},
  facepull:{kind:'load',cls:'arms',sets:2,wstep:2.5,m:M(['shoulders','back']),cue:'Light. Pull toward your eyes, thumbs back. Balances all the climbing.',home:'Band pull-aparts.',v:[v('Face pulls',12,20,2)]},
  wrist:{kind:'load',cls:'arms',sets:2,wstep:2.5,m:M(['grip']),cue:'Very light and slow. This is elbow care.',v:[v('Reverse wrist curls',12,20,2)]},
  curl:{kind:'load',cls:'arms',sets:3,wstep:2.5,m:M(['biceps'],['grip']),cue:'Elbows still, 3 seconds down. Keep two good reps in the tank so your elbows stay happy for pull-ups.',home:'Curl a loaded backpack.',v:[v('Dumbbell curls',8,15,1)]},
  hammer:{kind:'load',cls:'arms',sets:2,wstep:2.5,m:M(['biceps'],['grip']),cue:'Thumbs up, no swinging. After climbing, never before.',home:'Curl a loaded backpack.',v:[v('Hammer curls',10,15,1)]},
  tricep:{kind:'load',cls:'arms',sets:2,wstep:2.5,m:M(['triceps'],['shoulders']),cue:'One dumbbell overhead, elbows point forward, full stretch.',home:'Close push-ups, hands on a bench.',v:[v('Overhead triceps extension',10,15,1)]},
  crunch:{kind:'load',cls:'big',sets:3,wstep:5,m:M(['core']),cue:'Curl your ribs to your hips. This is the one that builds visible abs, so load it like any lift.',home:'Slow crunches with a backpack on your chest.',v:[v('Cable crunch',10,15,1)]},
  legraise:{kind:'reps',cls:'big',sets:2,m:M(['core'],['hips']),cue:'Lower back stays down. Slow on the way down.',v:[v('Lying leg raises',6,15,1)]},
  scap:{kind:'reps',cls:'arms',sets:2,m:M(['back'],['grip','shoulders']),cue:'Arms stay straight. Only your shoulder blades move.',v:[v('Shoulder-blade pulls on a bar',5,10,1)]},
  knees:{kind:'reps',cls:'arms',sets:2,m:M(['core'],['grip','hips']),cue:'No swinging.',v:[v('Hanging knee raises',5,12,1),v('Hanging leg raises',4,10,1,{gate:{core:1}})]},
  edge:{kind:'secs',cls:'fingers',sets:3,m:M(['grip']),cue:'20 mm edge, open hand or half crimp, 2 to 3 min rest. No pain, ever. Skip it if a finger is tender.',home:'Skip it. Never swap in a door frame.',
   v:[v('Edge hold, feet on the floor, light pull',10,10,1),v('Edge hold, feet on the floor, half your weight',10,10,1),v('Edge hold, toes just touching',6,10,4),v('Full edge hang',4,10,2,{counts:'grip'}),v('Full edge hang, longer',12,30,2,{gate:{grip:1},counts:'grip'})]},
  technique:{kind:'mins',cls:'arms',type:'climb',rate:'easy',m:CLIMB,cue:'Easy problems, twice each. First time silent feet, second time straight arms and turned hips.',v:[v('Easy climbing, quiet feet',15,30,5)]},
  boulder:{kind:'mins',cls:'arms',type:'climb',rate:'moderate',m:CLIMB,cue:'Pick problems you get in 1 to 3 tries. Rest 2 min between tries. Stop while you still feel sharp.',v:[v('Problems you can do in 1 to 3 tries',20,35,5),v('Harder problems, up to 5 tries',25,40,5,{gate:{grip:1,back:1}})]},
  easyclimb:{kind:'mins',cls:'arms',type:'climb',rate:'easy',m:CLIMB,cue:'Big holds only. Your fingers are resting today.',home:'Do your balance work instead.',v:[v('Easy climbing on big holds',15,25,5)]},
  mileage:{kind:'mins',cls:'arms',type:'climb',rate:'moderate',m:CLIMB,cue:'Lots of easy problems on every wall angle. Climb down when you can. Finish on a big-hold dyno or two if you feel fresh.',v:[v('Easy mileage on the wall',30,60,5)]},
  board:{kind:'task',min:120,rate:'moderate',m:M(['quads','glutes'],['core','hips','hamstrings']),name:'Snowboard day',cue:'First run easy. Practise both edges and a little switch. Stop before tired legs make you sloppy.'},
  tools:{kind:'task',min:90,rate:'moderate',m:M(['grip','back'],['shoulders','core','calves']),name:'Ice or dry tooling, with an instructor',cue:'Class, guide or a club night with someone experienced, plus a partner and a helmet. Keep your shoulders switched on in every hang.'},
  hike:{kind:'task',min:90,rate:'easy',m:M(['quads','glutes','calves'],['hamstrings','hips']),name:'Hike',cue:'Talking pace, some uphill.'},
  tMile:{kind:'test',boss:'engine',name:'Timed mile'},
  tEdge:{kind:'test',boss:'grip',name:'Edge hang check'},
  tPull:{kind:'test',boss:'back',name:'Clean pull-up check'},
  tPlank:{kind:'test',boss:'plank',name:'Plank check'},
  tJump:{kind:'test',boss:'broadjump',name:'Broad jump check'},
  tHang:{kind:'test',boss:'hang',name:'Bar hang check'}
 };

 /* ---------- other angles ---------- used for four weeks when a lift stops moving, then back to the main one. */
 const ALTS={
  curl:[['Spider curls','Lie chest-down on an incline bench with your arms hanging straight down. Curl without swinging, 3 seconds down.'],['Incline dumbbell curls','Sit back on an incline bench and let your arms hang behind you. Go lighter than usual, 3 seconds down.']],
  hammer:[['Cross-body hammer curls','Thumbs up, curl toward the opposite shoulder, one arm at a time.'],['Rope cable hammer curls','Low cable, thumbs up, elbows pinned to your sides.']],
  tricep:[['Rope pushdowns','Elbows at your sides, spread the rope at the bottom, slow on the way up.'],['Lying dumbbell triceps extension','On your back, elbows still, lower beside your ears.']],
  row:[['Chest-supported row','Chest on an incline bench, both dumbbells, pull your elbows to your hips.'],['Seated cable row','Tall chest, no leaning back, pause at the end.']],
  facepull:[['Bent-over rear raises','Light dumbbells, flat back, thumbs slightly down, no swinging.']],
  squat:[['Dumbbell step-ups','Knee-high box, whole foot on it, no push from the back leg. Reps are per leg.'],['Leg press','Feet shoulder width, lower until your hips want to curl, then drive.']],
  hinge:[['Hip thrusts','Upper back on a bench, weight on your hips, pause at the top.'],['Single-leg Romanian deadlift','Per leg, one hand on a rail if you need it, flat back.']],
  split:[['Reverse lunges','Step back, front foot flat, drive up through the heel. Reps are per leg.'],['Dumbbell step-ups','Knee-high box, whole foot on it. Reps are per leg.']],
  crunch:[['Decline crunch with a plate','Plate on your chest, curl your ribs to your hips, slow down.']]
 };
 for(const [k,l] of Object.entries(ALTS))EX[k].alts=l.map(([name,cue])=>({name,cue}));
 const nameOf=(id,e)=>{const x=EX[id];return x.alts?.[e?.alt]?.name||x.v?.[e?.k||0]?.name||x.name||'Run + walk'};

 /* ---------- boss fights ---------- the monthly tests as six bosses, one a day in the light week.
    A win is a new record. A miss costs nothing. test:true ones are kept in storage.tests, the rest with the goals. */
 const BOSSES=[
  {k:'plank',id:'tPlank',day:'Mon',test:true,name:'Slabback',title:'Plank hold',unit:'sec',how:'Forearm plank, straight line from head to heels. Stop when your hips sag.',line:'A hillside that decided to lie down on you.'},
  {k:'grip',id:'tEdge',day:'Tue',name:'Crimpjaw',title:'20 mm edge hang',unit:'sec',how:AREA.grip.how+' Up to 3 tries, 3 min rest.',line:'Lives in the thinnest crack on the wall. Bites back.'},
  {k:'engine',id:'tMile',day:'Wed',name:'Longstride',title:'One mile',unit:'time',down:true,how:AREA.engine.how,line:'Never sprints. Never stops.'},
  {k:'back',id:'tPull',day:'Thu',name:'The Ledgekeeper',title:'Clean pull-ups',unit:'reps',how:AREA.back.how+' Up to 3 tries, 3 min rest.',line:'Sits on the top of the bar and will not move over.'},
  {k:'broadjump',id:'tJump',day:'Fri',test:true,name:'Gapmaw',title:'Broad jump',unit:'in',how:'Both feet, jump forward, land and stick it. Measure toes to heels, best of 3.',line:'All mouth. Only gets you if you land short.'},
  {k:'hang',id:'tHang',day:'Sat',test:true,name:'Ironvine',title:'Dead hang from a bar',unit:'sec',how:'Two hands on a bar, shoulders switched on. Let go before your grip slips.',line:'Slow, patient, and it only has to hold on longer than you.'}
 ];
 const BOSS=Object.fromEntries(BOSSES.map(b=>[b.k,b]));

 /* ---------- the week ---------- fingers and pulling: Tue, Thu, Sat. Runs: Mon, Wed, Fri. Sunday is a real rest day.
    core: what stays on a short day. */
 const WEEK={
  Mon:{title:'Legs, push + abs',type:'STRENGTH',minutes:75,why:'Arms and fingers rest. Legs for the board, chest and triceps, and the heavy ab work.',list:['warm','jump','squat','hinge','pushup','tricep','crunch','hollow','wallsit','hips','cool'],core:['warm','squat','pushup','crunch']},
  Tue:{title:'Climb: fingers + skill',type:'CLIMBING',minutes:75,why:'Your freshest climbing day. Fingers first, then movement.',list:['climbwarm','edge','technique','boulder','scap','hammer','cool'],core:['climbwarm','edge','boulder']},
  Wed:{title:'Run + boxing + core',type:'ENGINE',minutes:70,why:'Arms and fingers rest. This is the day that builds the mile.',list:['run','boxing','legraise','sideplank','balance','mobility'],core:['run','legraise']},
  Thu:{title:'Pull-ups + arms',type:'CLIMBING',minutes:75,why:'Pull-ups, rows and biceps on one day, so your elbows get the next one off. Climbing stays on big holds.',list:['warm','assisted','negative','tophold','row','curl','wrist','easyclimb','cool'],core:['warm','assisted','negative','curl']},
  Fri:{title:'Board legs + shoulders',type:'STRENGTH',minutes:70,why:'Single-leg strength and balance for snowboarding and front points.',list:['warm','split','bridge','reach','calf','skater','pike','facepull','close','cool'],core:['warm','split','calf','pike']},
  Sat:{title:'Sport day',type:'SPORT',minutes:90,why:'The fun one. Climb, ride or learn tools.',list:['climbwarm','edge','mileage','knees','cool'],core:['climbwarm','mileage'],choices:{climb:'Climb',board:'Snowboard',tools:'Ice or tools',hike:'Hike'}},
  Sun:{title:'Rest day',type:'RECOVERY',minutes:0,rest:true,why:'Muscles and tendons get stronger while you rest. It counts toward your week like any session.',list:[],core:[]}
 };
 const PULL_DAYS=['Tue','Sat'],RUN_DAYS=['Mon','Fri'];

 /* ---------- state ---------- */
 function normalize(a){
  const o=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const r=o(a)?a:{};
  if(!isDate(r.start))delete r.start;if(!isDate(r.end))delete r.end;
  for(const k of ['goals','results','log','path'])if(!o(r[k]))r[k]={};
  for(const k of ['climbs','tune','rounds'])if(!Array.isArray(r[k]))r[k]=[];
  return r;
 }
 const active=(a,d)=>!!a.start&&d>=a.start&&(!a.end||d<=a.end);
 // A start in the middle of a week is a run-up: the first full week is still week 1.
 const weekNo=(a,d)=>{const m=mondayOf(a.start);return Math.max(1,Math.floor(dayGap(m===a.start?m:addDays(m,7),d)/7)+1)};
 const isLight=n=>n%4===0;
 const testWeek=n=>n===1||isLight(n);

 /* ---------- results and levels ---------- */
 const goalOf=(a,k)=>{const g=Number(a.goals?.[k]);return g>0?g:AREA[k].goal};
 function results(a,k,tests){
  const out=[];
  const add=(d,x)=>{const n=Number(x);if(isDate(d)&&x!==''&&x!=null&&Number.isFinite(n)&&n>=0&&!(AREA[k].down&&n===0))out.push({d,v:n})};
  for(const [d,x] of Object.entries(a.results?.[k]||{}))add(d,x);
  if(k==='back')for(const [d,x] of Object.entries(tests?.pullups||{}))add(d,x);
  for(const [d,day] of Object.entries(a.log||{}))for(const [id,e] of Object.entries(day?.ex||{})){
   const vr=EX[id]?.v?.[e?.k||0];
   if(vr?.counts!==k||e.feel==='pain')continue;
   const best=Math.max(0,...(e.sets||[]).map(s=>Number(s.r)||0));if(best>0)add(d,best);
  }
  return out.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0);
 }
 function level(a,k,tests){
  const A=AREA[k],goal=goalOf(a,k),rs=results(a,k,tests);
  if(!rs.length)return {level:0,best:null,goal,next:goal,pct:0,tested:false};
  const best=A.down?Math.min(...rs.map(x=>x.v)):Math.max(...rs.map(x=>x.v));
  const over=A.down?goal-best:best-goal;
  const lv=over>=0?1+Math.floor(over/A.step+1e-9):0;
  let next=lv?(A.down?goal-lv*A.step:goal+lv*A.step):goal;if(A.down)next=Math.max(1,next);
  let pct;
  if(!lv)pct=A.down?goal/best:best/goal;
  else pct=(over-(lv-1)*A.step)/A.step;
  return {level:lv,best,goal,next,pct:Math.max(0,Math.min(.99,pct)),tested:true,last:rs[rs.length-1]};
 }
 const levels=(a,tests)=>Object.fromEntries(AREAS.map(x=>[x.k,level(a,x.k,tests)]));
 const gateOpen=(gate,lv)=>!gate||Object.entries(gate).every(([k,n])=>(lv[k]?.level||0)>=n);
 const gateText=gate=>Object.entries(gate).map(([k,n])=>AREA[k].name+' level '+n).join(' + ');
 const clock=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
 const showBoss=(b,x)=>x==null?'none yet':b.unit==='time'?clock(x):x+' '+(b.unit==='reps'&&x===1?'rep':b.unit);
 const show=(k,x)=>x==null?'not tested':AREA[k].unit==='time'?clock(x):x+(AREA[k].unit==='sec'?' sec':'');
 function parse(k,t){
  t=String(t).trim();if(!t)return null;
  if((AREA[k]||BOSS[k]).unit==='time'){const m=t.match(/^(\d{1,2}):([0-5]?\d)$/);const n=m?Number(m[1])*60+Number(m[2]):/^\d{1,2}(\.\d+)?$/.test(t)?Math.round(Number(t)*60):NaN;return n>=180&&n<=3600?n:null}
  const n=Number(t);return Number.isFinite(n)&&n>=0&&n<=600?Math.round(n):null;
 }

 /* One boss on one date: is its week open, what is the record to beat, what happened this time. */
 function boss(a,k,date,tests){
  a=normalize(a);const b=BOSS[k],on=active(a,date),w=on?weekNo(a,date):0,open=on&&isLight(w),m=mondayOf(date);
  const all=b.test?Object.entries(tests?.[k]||{}).map(([d,x])=>({d,v:Number(x)})).filter(x=>isDate(x.d)&&Number.isFinite(x.v)&&x.v>=0):results(a,k,tests);
  const best=l=>l.length?(b.down?Math.min:Math.max)(...l.map(x=>x.v)):null;
  const record=best(open?all.filter(x=>x.d<m):all),now=open?best(all.filter(x=>x.d>=m&&x.d<=addDays(m,6))):null;
  const beat=(x,r)=>b.down?x<r:x>r;
  const won=now!=null&&record!=null&&beat(now,record);
  // Trophies: light weeks so far in which this boss's record fell.
  let trophies=0;
  if(a.start)for(let n=4;;n+=4){const s=addDays(a.start===mondayOf(a.start)?a.start:addDays(mondayOf(a.start),7),(n-1)*7);if(s>date||(a.end&&s>a.end))break;const r=best(all.filter(x=>x.d<s)),x=best(all.filter(y=>y.d>=s&&y.d<=addDays(s,6)));if(r!=null&&x!=null&&beat(x,r))trophies++}
  let hp=1;if(now!=null)hp=won||record==null?0:Math.max(.04,Math.min(1,b.down?(now-record)/record*4:1-now/(record+1)));
  return {b,open,record,now,won,first:record==null,hp,trophies,wakes:on?[1,2,3,4,5].map(i=>addDays(m,i*7)).find(d=>isLight(weekNo(a,d))):null};
 }

 /* ---------- climb log ---------- entries {d,g,s}: date, grade, sent. Grades run easiest to hardest and can be the gym's own names. */
 const V_GRADES=['VB','V0','V1','V2','V3','V4','V5','V6','V7','V8','V9','V10'];
 // Color circuits, easiest to hardest, with the rough V range of each. They overlap on purpose and differ from gym to gym.
 const COLORS=[['Yellow','V0'],['Red','V0 to V2'],['Green','V1 to V3'],['Purple','V2 to V4'],['Orange','V3 to V5'],['Black','V4 to V6'],['Blue','V5 to V7'],['Pink','V6 to V8'],['White','V8 to V10']];
 const COLOR_GRADES=COLORS.map(x=>x[0]),usesColors=a=>grades(a).join()===COLOR_GRADES.join();
 const gradeLabel=(a,g)=>{const c=usesColors(a)&&COLORS.find(x=>x[0]===g);return c?g+' ('+c[1]+')':g};
 // A round: every problem of one grade that is up right now. up and done are counts, so a wall reset is two taps.
 const round=a=>{const r=(a.rounds||[])[(a.rounds||[]).length-1];return r&&!r.end&&r.g&&r.up>0?r:null};
 const grades=a=>Array.isArray(a.grades)&&a.grades.length>1?a.grades:V_GRADES;
 const parseGrades=t=>[...new Set(String(t).split(/[,\n]/).map(x=>x.trim().slice(0,16)).filter(Boolean))].slice(0,20);
 function climbStats(a,today){
  const G=grades(a),list=(a.climbs||[]).filter(x=>x&&isDate(x.d)&&G.includes(x.g)),ix=x=>G.indexOf(x.g),sent=list.filter(x=>x.s);
  const span=(from,to)=>sent.filter(x=>x.d>=from&&x.d<=to),now=span(addDays(today,-27),today),before=span(addDays(today,-55),addDays(today,-28));
  const top=l=>l.length?G[Math.max(...l.map(ix))]:null;
  const rows=G.map(g=>{const all=list.filter(x=>x.g===g);return {g,tried:all.length,sent:all.filter(x=>x.s).length,recent:now.filter(x=>x.g===g).length}}).filter(x=>x.tried);
  return {best:top(sent),recentTop:top(now),beforeTop:top(before),recent:now.length,before:before.length,rows,total:list.length};
 }

 /* ---------- progression ----------
    Replays the log, so fixing an old entry fixes every target after it.
    Clean: step up once there are enough clean sessions in a row. Tough or short: stay. Twice: ease back.
    Pain: ease back two steps. A break of two weeks or more: ease back. Light weeks change nothing. */
 function entries(a,id,before){
  return Object.entries(a.log||{}).filter(([d,x])=>isDate(d)&&d<before&&x?.ex?.[id]&&x.ex[id].on!==false&&(EX[id].stages||x.ex[id].sets?.length)).sort((x,y)=>x[0]<y[0]?-1:1).map(([d,x])=>[d,x.ex[id]]);
 }
 function target(a,id,date,tests,lv){
  const ex=EX[id];if(!ex||!['load','reps','secs','mins','stage'].includes(ex.kind))return null;
  const need=PACE[ex.cls];lv=lv||levels(a,tests);
  const st={k:0,r:ex.stages?0:ex.v[0].min,w:null,clean:0,miss:0,alt:null};
  const tunes=(a.tune||[]).filter(t=>t&&t.ex===id&&t.kind!=='rest'&&isDate(t.d)&&t.d<=date).sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0);let mainW=null,moved=null;
  const V=()=>ex.v[st.k];
  const down=()=>{
   st.clean=0;
   if(ex.stages){st.r=Math.max(0,st.r-1);return}
   if(st.r>V().min)st.r=Math.max(V().min,st.r-V().inc);
   else if(ex.kind==='load'&&st.w>0)st.w=Math.max(0,st.w-ex.wstep);
   else if(st.k>0){st.k--;st.r=V().max}
  };
  let waiting=null;
  const up=()=>{
   st.clean=0;st.miss=0;
   if(ex.stages){st.r=Math.min(ex.stages.length-1,st.r+1);return}
   if(st.r<V().max){st.r=Math.min(V().max,st.r+V().inc);return}
   const nx=ex.v[st.k+1];
   if(nx&&st.alt==null&&gateOpen(nx.gate,lv)&&!(ex.kind==='load'&&nx.gate&&st.w==null)){st.k++;st.r=nx.min;if(ex.kind==='load')st.w=null;return}
   if(ex.kind==='load'){st.w=(st.w||0)+ex.wstep;st.r=V().min;return}
  };
  let prev=null,why='start';
  // Changes from the twice-weekly review sit in the timeline like the logs do, so undoing one simply removes it.
  const tuneTo=d=>{while(tunes.length&&tunes[0].d<=d){const t=tunes.shift();st.clean=0;st.miss=0;
   if(t.kind==='add'&&st.w!=null){st.w+=t.add;st.r=V().min}else if(t.kind==='reps')st.r=Math.min(V().max,st.r+t.reps);
   else if(t.kind==='alt'&&ex.alts?.[t.alt]){if(st.alt==null)mainW=st.w;st.alt=t.alt;st.w=null;st.r=V().min}
   else if(t.kind==='main'&&st.alt!=null){st.alt=null;st.w=mainW;st.r=V().min}else continue;
   moved=t.kind}};
  for(const [d,e] of entries(a,id,date)){
   if(prev&&dayGap(prev,d)>=14){down();why='break'}
   tuneTo(d);prev=d;moved=null;
   if(!ex.stages&&e.k!=null&&ex.v[e.k]&&e.k!==st.k){st.k=e.k;st.r=Math.max(V().min,Math.min(V().max,e.t||V().min))}
   const done=(e.sets||[]).filter(s=>Number(s.r)>0),got=done.length?Math.min(...done.map(s=>Number(s.r))):0;
   if(ex.kind==='load'){const ws=done.map(s=>Number(s.w)).filter(n=>Number.isFinite(n)&&n>=0);if(ws.length)st.w=Math.min(...ws)}
   if(e.feel==='pain'){down();down();st.miss=0;why='pain';continue}
   if(e.light){why='light';continue}
   const full=ex.stages?true:done.length>=(e.n||1)&&got>=st.r;
   if(!full||e.feel==='tough'){st.clean=0;st.miss++;why='hold';if(st.miss>=2){down();st.miss=0;why='ease'}continue}
   if(!ex.stages&&got>st.r)st.r=Math.min(V().max,got);
   st.miss=0;st.clean++;why='clean';
   if(st.clean>=need){up();why='up'}
  }
  if(prev){const gap=dayGap(prev,date);if(gap>=14){down();if(gap>=28)down();why='break'}}
  tuneTo(date);if(moved)why='t-'+moved;
  if(!prev&&id==='edge'){ // a real hang result sets the starting point, never higher than the full-hang version
   const g=lv.grip;if(g?.tested&&g.best>=6){st.k=2;st.r=6}else if(g?.tested&&g.best>=3){st.k=1;st.r=10}
  }
  if(!prev&&id==='assisted'){const b=lv.back;if(b?.tested&&b.best>=1){st.k=1}}
  if(!ex.stages){const nx=ex.v[st.k+1];if(nx&&nx.gate&&!gateOpen(nx.gate,lv)&&st.r>=V().max)waiting={name:nx.name,gate:gateText(nx.gate)}}
  return {k:st.k,r:st.r,w:st.w,clean:st.clean,need,why,alt:st.alt,first:!prev,waiting,name:ex.stages?'Run + walk':nameOf(id,st)};
 }
 function setsFor(ex,week){
  const n=ex.sets||1;if(n===1)return 1;
  if(isLight(week))return Math.max(1,n-1);
  if(week===1)return Math.min(2,n);
  if(week===2&&ex.cls!=='big')return Math.min(2,n);
  return n;
 }
 const WHY={start:'Your starting point. Easy is right for the first one.',hold:'Same as last time. Get this one clean, then it goes up.',ease:'A small step back after two tough ones.',pain:'Eased back because something hurt. Skip it if it still does, and get it looked at if it does not settle.',break:'A little lighter after your time off.',light:'Light week: same level, fewer sets.',up:'Up a small step. You earned it.',clean:'Clean last time. Same again before it goes up.','t-add':'A little heavier, from your last review.','t-reps':'A couple more reps, from your last review.','t-alt':'A new angle for four weeks, from your last review.','t-main':'Back to the main lift. See what the four weeks did.'};
 function dose(ex,t,n){
  if(ex.stages)return ex.stages[t.r][0];
  if(ex.kind==='mins')return t.r+' min';
  const u=ex.kind==='secs'?' sec':'';
  return n+' × '+t.r+u+(ex.kind==='load'?(t.w==null?' · pick a weight you could lift 3 more times':t.w===0?' · no weight':' · '+t.w+' lb'):'');
 }

 /* ---------- one day ---------- */
 function day(a,date,tests){
  a=normalize(a);if(road.active(a,date))return road.day(a,date,tests);if(!active(a,date))return null;
  const c=code(date),W=WEEK[c],week=weekNo(a,date),light=isLight(week),rec=a.log[date]||{},lv=levels(a,tests);
  const short=rec.short===true,choice=W.choices?(W.choices[rec.choice]?rec.choice:'climb'):null;
  if(W.rest)return {date,code:c,week,light,rest:true,title:W.title,type:W.type,why:W.why,minutes:0,items:[],total:1,count:rec.rest?1:0,done:rec.rest===true};
  const off=(a.tune||[]).filter(t=>t?.kind==='rest'&&t.d<=date&&date<=t.until).map(t=>t.ex),keep=x=>!off.includes(x);
  let ids=choice&&choice!=='climb'?['warm',choice,'cool']:(short?W.list.filter(x=>W.core.includes(x)):W.list.slice());
  // Checks: week 1 finds the starting point, then every fourth week. Never on a short day.
  if(testWeek(week)&&!short){
   if(c==='Tue')ids.splice(ids.indexOf('edge')+(week===1?1:0),week===1?0:1,'tEdge');
   if(c==='Wed')ids.splice(ids.indexOf('run'),1,'tMile');
   if(c==='Thu'&&light)ids.splice(ids.indexOf('assisted'),1,'tPull');
   if(c==='Mon'&&light)ids.splice(1,0,'tPlank');
   if(c==='Fri'&&light)ids.splice(1,0,'tJump');
   if(c==='Sat'&&light&&ids.includes('edge'))ids.splice(ids.indexOf('edge'),1,'tHang');
  }
  const resting=ids.filter(x=>!keep(x)).map(x=>nameOf(x));
  if(!keep('edge'))ids=ids.filter(x=>x!=='tEdge');if(!keep('assisted'))ids=ids.filter(x=>x!=='tPull');
  const items=ids.filter(keep).map(id=>{
   const ex=EX[id],e=rec.ex?.[id],it={id,ex,kind:ex.kind,entry:e,cue:ex.cue,home:ex.home};
   if(ex.kind==='task'){it.name=ex.name;it.dose=(short?6:ex.min)+' min';it.done=e?.on===true;return it}
   if(ex.kind==='test'){const B=BOSS[ex.boss];it.name=ex.name;it.boss=light?boss(a,ex.boss,date,tests):null;it.bossKey=ex.boss;it.cue=B.how+(ex.boss==='grip'&&week===1?' Ease your weight on with your feet first. Lift them only if that feels easy, and stop at 10 seconds. Feet stayed down? Enter 0.':'');
    it.dose=ex.boss==='engine'?(light?'Your best steady mile':'Easy effort the first time, write down the clock'):'Up to 3 tries, 3 min rest';it.done=e?.on===true;return it}
   const t=target(a,id,date,tests,lv),n=ex.kind==='mins'||ex.kind==='stage'?1:short?Math.min(2,setsFor(ex,week)):setsFor(ex,week),half=short&&ex.kind==='mins';
   if(ex.alts?.[t.alt]){it.cue=ex.alts[t.alt].cue;it.home=null}
   if(id==='boulder'&&a.mix&&grades(a).includes(a.mix.main))it.mix=a.mix;
   if(half){t.r=Math.max(10,Math.round(t.r/10)*5);it.half=true}
   Object.assign(it,{t,n,name:t.name,dose:dose(ex,t,n),why:light&&!t.first&&!t.why.startsWith('t-')?WHY.light:WHY[t.why]});
   it.done=ex.kind==='mins'||ex.kind==='stage'?e?.on===true:(e?.sets||[]).filter(s=>s&&Number(s.r)>0).length>=n;
   return it;
  });
  const count=items.filter(x=>x.done).length;
  return {date,code:c,week,light,rest:false,short,choice,choices:W.choices,title:choice&&choice!=='climb'?EX[choice].name:W.title,type:W.type,why:W.why,minutes:short?25:W.minutes,resting,items,count,total:items.length,done:rec.done===true||count===items.length};
 }

 /* ---------- Daily Grind on plan days: same items and checks, sized to the week ---------- */
 function grindDetail(a,item,date,tests){
  a=normalize(a);if(!grindOn(a,date))return null;
  const c=code(date),w=weekNo(a,date),easy=w<=2||isLight(w),arms=['Tue','Thu','Sat'].includes(c),sets=easy?2:3;
  switch(item.key){
   case 'pushups':return ['Mon','Fri'].includes(c)?'1 easy set of 6 · you push again in today’s session':sets+' × 6 · hands on a bench if you need to, quick on the way up';
   case 'squatjumps':return ['Tue','Sat'].includes(c)?'2 × 3 small · your legs worked yesterday':sets+' × '+(easy?3:5)+' · soft landings, full reset';
   case 'plank':return sets+' × '+(easy?20:30)+' sec';
   case 'hang':return arms?sets+' × '+(easy?20:30)+' sec on the bar, shoulders switched on':'2 × 20 sec with your feet on the floor · arms and fingers are resting';
   case 'negatives':{const t=target(a,'negative',date,tests);return '2 × 2, lowering for '+t.r+' sec'}
   case 'assisted':{const t=target(a,'assisted',date,tests);return '2 × '+Math.max(1,t.r-1)+' · '+t.name.toLowerCase()}
   case 'tophold':{const t=target(a,'tophold',date,tests);return '2 × '+t.r+' sec, chin over the bar'}
   case 'run':{const s=target(a,'run',date,tests);return RUN_DAYS.includes(c)?'14 min · '+(s.r>=7?'easy run':EX.run.stages[s.r][0].replace(/ × \d+$/,'')+', repeat'):c==='Wed'?'14 min easy walk · the longer run is in today’s session':'14 min easy walk · no running two days in a row yet'}
  }
  return null;
 }
 // grindFrom: if the plan starts on a morning already checked off, that morning keeps its old list.
 const grindOn=(a,d)=>active(a,d)&&(!isDate(a.grindFrom)||d>=a.grindFrom);
 const pullDays=(a,date)=>{a=normalize(a);return grindOn(a,date)?PULL_DAYS:null};

 /* ---------- steady weeks: rest counts the same as training ---------- */
 function week(a,date,tests){
  const m=mondayOf(date),ds=Array.from({length:7},(_,i)=>day(a,addDays(m,i),tests)),on=ds.filter(Boolean);
  const train=on.filter(x=>!x.rest&&x.done).length,rested=on.some(x=>x.rest&&x.done);
  return {monday:m,days:ds,train,rested,steady:train>=4&&rested};
 }
 function awards(a,today,rules,tests){
  a=normalize(a);const out=[],ALL=M(AREAS.filter(x=>x.k!=='engine').map(x=>x.k));
  // Replay earned sets even while the user is looking at the previous plan.
  const earned=a.road?.paused?{...a,road:{...a.road,paused:false}}:a;
  for(const d of Object.keys(a.road?.log||{})){
   if(d>today||!road.inBlock(a,d))continue;
   // Switching a partial day to rest hides the workout but not earned sets.
   // Replay only the saved entries for XP, never clear a real recovery hold.
   const rec=earned.road.log[d];
   let p=road.day(earned,d,tests);
   if(p.rest&&rec&&(rec.restInstead||rec.pain)&&road.trained(rec)){
    const log={...earned.road.log,[d]:{...rec,restInstead:false,pain:false}};
    p=road.day({...earned,road:{...earned.road,log}},d,tests);
   }
   for(const it of p.items)if(it.ex.m&&it.entry?.count)out.push({date:d,wall:['wall','route','slab','steep','bonusWall'].includes(it.id),muscles:it.ex.m,base:it.id==='run'?rules.activity(p.runMins*it.entry.count/it.n,'easy'):rules.strength(it.entry.count)});
  }
  if(!a.start)return out;
  // The bar hang, pull-up, jump and plank records already pay through the monthly tests; the mile and the edge pay here.
  for(let m=mondayOf(a.start);m<=today;m=addDays(m,7))for(const [k,mu] of [['engine',RUN],['grip',M(['grip'],['back'])]]){const x=boss(a,k,m,tests);if(x.open&&x.won){const hit=results(a,k,tests).find(y=>y.d>=m&&y.v===x.now);if(hit&&hit.d<=today)out.push({date:hit.d,muscles:mu,base:40})}}
  for(const [d,rec] of Object.entries(a.log)){
   if(!isDate(d)||d>today||!rec)continue;
   if(rec.rest===true&&code(d)==='Sun')out.push({date:d,muscles:ALL,base:10});
   for(const [id,e] of Object.entries(rec.ex||{})){
    const ex=EX[id];if(!ex?.m)continue;
    if(ex.kind==='task'){if(e.on)out.push({date:d,muscles:ex.m,base:rules.activity(ex.min,ex.rate)});continue}
    if(ex.kind==='mins'||ex.kind==='stage'){if(e.on)out.push({date:d,wall:ex.type==='climb',muscles:ex.m,base:rules.activity(ex.kind==='mins'?e.sets?.[0]?.r:ex.stages[e.t||0]?.[1],ex.rate)});continue}
    const n=(e.sets||[]).filter(s=>s&&Number(s.r)>0).length;if(n)out.push({date:d,muscles:ex.m,base:rules.strength(n)});
   }
  }
  for(let m=mondayOf(a.start);m<=today;m=addDays(m,7))if(!road.active(a,m)&&week(a,m,tests).steady)out.push({date:addDays(m,6)<=today?addDays(m,6):today,muscles:ALL,base:15});
  return out.filter(x=>x.base>0);
 }

 /* ---------- moves that open later ---------- */
 const LATER=[
  ['Explosive push-ups',{chest:1}],['Big-hold dynos in every climbing session',{back:1}],['Harder bouldering',{grip:1,back:1}],['Jump rope intervals',{calves:1}],['Hill sprints',{engine:1}],
  ['Parkour vaults and rolls',{quads:1,calves:1}],['Burpees',{chest:1,engine:1}],['Rope climbs and towel pull-ups',{back:2,grip:1}],['L-sit pull-ups',{back:3,core:2}],['Power cleans, taught by a coach',{hamstrings:2,quads:2}],
  ['Depth jumps',{quads:3,calves:3}],['Pull-ups with added weight',{back:6}],['Campus board',{grip:5,back:6}],['One-arm hangs',{grip:6,back:8}]
 ].map(([name,gate])=>({name,gate}));

 /* ---------- sport paths ---------- a: body part level, n: logged climbing sessions, otherwise ticked by hand. */
 const SPORTS=[
  {k:'climb',name:'Climbing',icon:'🧗',levels:[
   ['Back on the wall',[{n:12,t:'12 climbing sessions logged'},{a:'back',lv:1},{a:'grip',lv:1},{t:'Fall and land safely from the top of an easy problem'}]],
   ['Solid all-rounder',[{t:'Same grade done on slab, vertical and overhang'},{a:'back',lv:3},{a:'core',lv:2},{t:'One technique class or coached session'}]],
   ['First competition',[{t:'Enter a local open or beginner-friendly comp'},{t:'Film 5 climbs and fix one habit'},{a:'grip',lv:3}]],
   ['Regional open',[{t:'Reach a final or top half in an open category'},{t:'Work with a coach on a yearly plan'},{a:'back',lv:8}]],
   ['National ranking',[{t:'Score points at a North American Cup event'},{t:'Two ranked events in one season'}]]]},
  {k:'dry',name:'Dry tooling',icon:'⛏',levels:[
   ['Safe with tools',[{t:'Class or club night with an experienced instructor'},{t:'Helmet and eye protection every time'},{a:'back',lv:1},{a:'shoulders',lv:1}]],
   ['Strong hangs',[{t:'10 indoor tool sessions with a partner'},{a:'back',lv:3},{a:'core',lv:2}]],
   ['Steep and calm',[{t:'Climb an overhanging tool route on top rope, no falls'},{t:'Watch or volunteer at a tooling comp'},{a:'grip',lv:2}]],
   ['First tooling comp',[{t:'Enter a dry tooling cup or local tooling comp'},{t:'Coach or team athlete reviews your movement'}]],
   ['Team trials',[{t:'Compete at the national ice climbing team trials'}]]]},
  {k:'ice',name:'Ice climbing',icon:'🧊',levels:[
   ['First ice',[{t:'Guided day or intro course on top rope'},{a:'calves',lv:1},{a:'back',lv:1}]],
   ['Good feet',[{t:'5 top-rope days with someone qualified'},{t:'Swing, kick and rest without over-gripping'},{a:'calves',lv:3}]],
   ['Seconding',[{t:'Follow and clean pitches behind a qualified leader'},{t:'Avalanche awareness course'}]],
   ['Leading',[{t:'Finish an ice leading course'},{t:'Lead easy ice with an experienced partner'}]],
   ['Competing',[{t:'Dry tooling path at level 4'},{t:'Enter an ice speed or lead event'}]]]},
  {k:'snow',name:'Snowboarding',icon:'🏂',levels:[
   ['In control',[{t:'Link turns on both edges on an easy run'},{t:'Stop on both edges, helmet on'},{a:'quads',lv:1}]],
   ['Both ways',[{t:'Ride a full easy run switch'},{t:'Carve a groomed blue run'},{a:'hips',lv:1},{a:'calves',lv:1}]],
   ['Whole mountain',[{t:'Ride black runs in control'},{t:'Small jumps and boxes, landed clean'},{t:'Avalanche course before any riding outside the resort'}]],
   ['First event',[{t:'Enter a regional series event in your age group'},{t:'Lesson or coach for your main event'}]],
   ['Ranked',[{t:'Qualify for amateur nationals, or score freeride qualifier points'}]]]}
 ];
 function climbSessions(a,custom){
  const days=new Set((a.climbs||[]).map(x=>x?.d).filter(isDate));for(const [d,x] of Object.entries(a.log||{}))if(['technique','boulder','easyclimb','mileage'].some(id=>x?.ex?.[id]?.on))days.add(d);
  for(const [d,x] of Object.entries(a.road?.log||{}))if(x?.ex?.wall?.count||x?.ex?.bonusWall?.count)days.add(d);
  return days.size+(Array.isArray(custom)?custom:[]).filter(w=>w?.type==='climb').length;
 }
 function sport(a,s,lv,climbs){
  let reached=0,open=true;
  const rows=s.levels.map(([name,steps],i)=>{
   const st=steps.map((x,j)=>{const id=s.k+'-'+(i+1)+'-'+j;return x.a?{id,auto:true,text:AREA[x.a].name+' at level '+x.lv,done:(lv[x.a]?.level||0)>=x.lv}:x.n?{id,auto:true,text:x.t+' ('+Math.min(climbs,x.n)+'/'+x.n+')',done:climbs>=x.n}:{id,auto:false,text:x.t,done:a.path?.[id]===true}});
   const done=st.every(x=>x.done);if(open&&done)reached=i+1;else open=false;
   return {n:i+1,name,steps:st,done};
  });
  return {level:reached,rows};
 }
 return {road,COLORS,COLOR_GRADES,usesColors,gradeLabel,round,ALTS,nameOf,BOSSES,BOSS,boss,showBoss,V_GRADES,grades,parseGrades,climbStats,AREAS,AREA,EX,WEEK,LATER,SPORTS,PACE,WHY,iso,addDays,mondayOf,code,isDate,normalize,active,weekNo,isLight,goalOf,results,level,levels,gateOpen,gateText,show,parse,clock,target,setsFor,dose,day,grindDetail,pullDays,week,awards,climbSessions,sport};
})();
if(typeof module!=='undefined')module.exports=EraAthlete;
