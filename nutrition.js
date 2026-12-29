/* Era v1.16 — nutrition plan.
   Protein: 0.8 g per lb of body weight (≈1.8 g/kg), inside the 1.6–2.2 g/kg range shown to support muscle
   while training, including during fat loss. Calories: Mifflin–St Jeor × 1.55 (training 5–6 days a week),
   then −15% for fat loss or +8% for muscle gain, never below 1,500 (male) / 1,200 (female).
   Fat ≈25% of calories, carbs fill the rest. Weekly weigh-ins adjust the plan; the formula is only a starting point. */
(function(){
 const P=()=>storage.nutritionPlan||(storage.nutritionPlan={goal:'lose'});
 if(!storage.weights||typeof storage.weights!=='object'||Array.isArray(storage.weights))storage.weights={};
 const GOALS={lose:{name:'Lose fat',adj:-.15,rate:'0.5–1% of body weight per week'},maintain:{name:'Recomp / maintain',adj:0,rate:'steady weight, strength going up'},build:{name:'Build muscle',adj:.08,rate:'about 0.25–0.5% per week'}};
 const QUICK=[['Protein shake',30],['Greek yogurt cup',15],['Chicken 4 oz',30],['Burrito bowl',30],['Protein Alfredo',40],['2 eggs',12]];
 const num=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:0};
 function latestWeight(){
  const d=Object.keys(storage.weights).sort().pop();
  return d?num(storage.weights[d]):num(P().weightLb);
 }
 /* Goal weight: pace is capped at 1% of body weight per week (the usual upper limit for keeping muscle and
    strength while cutting). Deficit = pace × 3,500 kcal/lb ÷ 7, never more than 25% below maintenance. */
 function goalPace(){
  const p=P(),lb=latestWeight(),goal=num(p.goalWeight);
  if(p.mode==='simple'||!lb||!goal||goal>=lb||p.goal!=='lose')return null;
  const toLose=lb-goal,maxPace=lb*0.01;
  const end=p.goalDate?new Date(p.goalDate+'T12:00:00'):null;
  const weeks=end?Math.max(0.1,(end-new Date())/6048e5):null;
  const needed=weeks?toLose/weeks:null;
  const td=tdee(lb);
  // the 25%-below-maintenance cap also limits the pace
  const capPace=td?td*.25*7/3500:Infinity;
  const pace=Math.min(maxPace,capPace,needed||maxPace*0.75);
  // a shrinking body loses ~1%/week more slowly in pounds, so project week by week
  let w=lb,n=0;while(w>goal&&n<520){w-=Math.min(w*0.01,pace);n++}
  const limitedBy=pace<(needed||0)-0.01?(pace===capPace?'calories':'pace'):null;
  const realistic=new Date();realistic.setDate(realistic.getDate()+n*7);
  const inches=num(p.heightFt)*12+num(p.heightIn);
  const goalBmi=inches?goal/(inches*inches)*703:null;
  return {toLose,needed,pace,maxPace,weeks,realistic,goalBmi,limitedBy,tooFast:needed!=null&&needed>Math.min(maxPace,capPace)};
 }
 function tdee(lb){const p=P(),inches=num(p.heightFt)*12+num(p.heightIn),age=num(p.age);if(!lb||!inches||!age||!(p.sex==='male'||p.sex==='female'))return null;return (10*lb*0.45359237+6.25*inches*2.54-5*age+(p.sex==='male'?5:-161))*1.55}
 function targets(){
  const p=P(),lb=latestWeight();
  if(p.mode==='simple'||!lb)return null;
  const protein=Math.round(lb*0.8/5)*5;
  let kcal=null;
  const inches=num(p.heightFt)*12+num(p.heightIn),age=num(p.age);
  if(inches&&age&&(p.sex==='male'||p.sex==='female')){
   const bmr=10*lb*0.45359237+6.25*inches*2.54-5*age+(p.sex==='male'?5:-161);
   const tdee=bmr*1.55;kcal=tdee*(1+(GOALS[p.goal]||GOALS.lose).adj);
   const gp=goalPace();if(gp)kcal=tdee-Math.min(gp.pace*3500/7,tdee*.25);
   kcal=Math.max(p.sex==='male'?1500:1200,Math.round(kcal/50)*50);
  }
  // Small steps from the twice-weekly review, kept inside the same floor and the 25%-below-maintenance cap.
  const base=kcal,adj=Number(p.kcalAdj)||0;if(kcal&&adj)kcal=Math.max(Math.min(base,lowest(lb)),kcal+adj);
  const fat=kcal?Math.round(kcal*.25/9):null;
  const carbs=kcal?Math.max(0,Math.round((kcal-protein*4-fat*9)/4)):null;
  const water=Math.min(130,Math.max(64,Math.round(lb/2/8)*8));
  return {lb,protein,kcal,base,fat,carbs,water};
 }
 function lowest(lb){const p=P();return Math.max(p.sex==='male'?1500:1200,Math.ceil((tdee(lb)||0)*.75/50)*50)}
 /* What the review needs to know about food, including when it must leave it alone. */
 window.eraFood=()=>{
  const p=P(),t=targets();if(p.mode==='simple')return {simple:true};if(!t||!t.kcal)return null;
  const goal=GOALS[p.goal]?p.goal:'lose',inches=num(p.heightFt)*12+num(p.heightIn),bmi=t.lb/(inches*inches)*703,gw=num(p.goalWeight);
  const noCut=num(p.age)<18?'Era doesn’t lower food for anyone under 18. Talk to a doctor about weight goals.':bmi<19?'Your weight is already on the low side for your height, so food stays where it is.':goal==='lose'&&gw&&t.lb<=gw?'You are at your goal weight. Switch the goal to Recomp / maintain in Nutrition when you’re ready.':null;
  return {kcal:t.kcal,floor:p.sex==='male'?1500:1200,low:lowest(t.lb),goal,noCut};
 };
 window.eraWaterTop=()=>targets()?.water||null;
 // Your own daily protein goal (default 120 g, set by you) overrides the 0.8 g/lb suggestion.
 if(P().proteinGoal===undefined){P().proteinGoal=120;save()}
 const proteinGoal=()=>num(P().proteinGoal)||targets()?.protein||100;
 window.eraProteinTarget=proteinGoal;

 /* weight trend: 7-day average now vs 7-day average two weeks earlier */
 function trend(){
  const entries=Object.entries(storage.weights).map(([d,w])=>[d,num(w)]).filter(x=>x[1]).sort();
  if(entries.length<2)return null;
  const avg=(from,to)=>{const xs=entries.filter(([d])=>d>from&&d<=to).map(x=>x[1]);return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null};
  const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};
  const now=avg(day(7),day(0)),then=avg(day(21),day(14));
  if(now==null||then==null)return {now,then:null};
  return {now,then,perWeek:(now-then)/2,pct:((now-then)/2)/then*100};
 }
 function advice(t){
  if(!t||t.pct==null)return 'Weigh in 3+ mornings a week (after the bathroom, before food). After two weeks you’ll get a clear trend and a recommendation here.';
  const g=P().goal||'lose',pct=t.pct;
  const line='Trend: '+(t.perWeek>0?'+':'')+t.perWeek.toFixed(1)+' lb/week ('+(pct>0?'+':'')+pct.toFixed(2)+'%). ';
  if(g==='lose'){
   if(pct>-0.25)return line+'Slower than the 0.5–1% target. A daily walk helps first. Your Wednesday or Sunday review takes off about 100 calories once enough days are logged.';
   if(pct<-1)return line+'Faster than 1% a week risks losing muscle and climbing power. Add about 100 calories a day, mostly carbs around training. Your review does this for you.';
   return line+'Right on target. Keep doing exactly this.';
  }
  if(g==='build'){
   if(pct<0.1)return line+'Not gaining yet. Add about 150 calories a day (an extra shake or a bigger lunch).';
   if(pct>0.6)return line+'Gaining fast, so more of it will be fat. Pull back about 100–150 calories a day.';
   return line+'Right on target. Keep going.';
  }
  if(Math.abs(pct)>0.3)return line+'Drifting '+(pct>0?'up':'down')+'. Adjust about 100–150 calories a day to hold steady.';
  return line+'Steady. Keep adding weight or reps in the gym and this becomes a recomp.';
 }

 /* ---------- rework the Today's nutrition panel ---------- */
 const waterLabel=$('waterInput')?.closest('label');
 if(waterLabel){waterLabel.firstChild.textContent='Water (oz)';const w=$('waterInput');w.step='1';w.max='340';w.placeholder='e.g. 16'}
 $('logNutrition').onclick=()=>{
  const protein=Number($('proteinInput').value||0),oz=Number($('waterInput').value||0),kcal=P().mode==='simple'?0:Number($('kcalInput').value||0);
  if(!Number.isFinite(protein)||!Number.isFinite(oz)||protein<0||oz<0||!Number.isFinite(kcal)||kcal<0||kcal>5000||protein>500||oz>340||(!protein&&!oz&&!kcal)){alert('Enter calories, protein (g) or water (oz).');return}
  nutritionToday().entries.push(Object.assign({protein,water:oz*WATER_ML_PER_OZ,time:new Date().toISOString()},kcal?{kcal:Math.round(kcal)}:{}));save();
  $('kcalInput').value='';$('proteinInput').value='';$('waterInput').value='';renderNutrition();
 };
 const todayPanel=$('proteinSum').closest('section');
 const quick=document.createElement('div');quick.className='quickAdd';
 todayPanel.querySelector('.bar').after(quick);
 make('div',{class:'logLabel',text:'ONE-TAP ADD (protein and water estimates; type calories from the label)'},quick);
 const chips=make('div',{class:'logChips'},quick);
 const addEntry=(protein,ml,label)=>{nutritionToday().entries.push({protein,water:ml,source:'quick:'+label,time:new Date().toISOString()});save();try{navigator.vibrate?.(12)}catch{}renderNutrition()};
 for(const [label,g] of QUICK){const c=make('button',{class:'chip',type:'button',text:label+' +'+g+'g'},chips);c.onclick=()=>addEntry(g,0,label)}
 for(const oz of [8,16]){const c=make('button',{class:'chip waterChip',type:'button',text:'💧 +'+oz+' oz'},chips);c.onclick=()=>addEntry(0,oz*WATER_ML_PER_OZ,oz+'oz')}

 /* ---------- daily nutrition to-dos ---------- */
 const todoBox=document.createElement('div');todoBox.className='nutriTodos';todoBox.setAttribute('aria-label','Nutrition to-dos');
 todayPanel.querySelector('.heading').after(todoBox);
 function renderTodos(){
  const day=nutritionToday(),entries=day.entries||[];
  const protein=entries.reduce((n,x)=>n+(Number(x.protein)||0),0),goal=proteinGoal();
  if(!day.todos)day.todos={};
  todoBox.replaceChildren();
  make('div',{class:'logLabel',text:'TO-DO TODAY'},todoBox);
  const items=[];
  const today=iso(new Date());
  if(P().mode!=='simple'&&grindItemsFor(today).some(x=>x.key==='protein')){
   const on=storage.grind?.[today]?.done?.protein===true;
   items.push({key:'postGrind',label:'20 g protein after your morning routine',done:on,detail:on?'Logged 20 g.':'A shake or Greek yogurt right after the Daily Grind. Checking it logs 20 g.',toggle:()=>{eraGrindSet(today,'protein',!on);if(typeof render==='function')render()}});
  }
  const kc=entries.reduce((n,x)=>n+(Number(x.kcal)||0),0),kt=targets()?.kcal;
  if(kt)items.push({key:'kcal',label:'Log your food',done:kc>=kt*.7,info:true,detail:kc?kc.toLocaleString()+' of about '+kt.toLocaleString()+' calories logged':'Rough numbers are fine. The review uses the two-week average.'});
  items.push({key:'protein',label:'Eat '+goal+' g protein',auto:protein>=goal,bar:true,detail:protein>=goal?protein+' g eaten. Goal hit.':protein+' / '+goal+' g · '+(goal-protein)+' g to go'});
  for(const it of items){
   const done=it.done??(it.auto||day.todos[it.key]===true);
   const row=make('div',{class:'grindRow nutriTodo'+(done?' isDone':'')},todoBox);
   const c=make('div',{class:'grindCopy'},row);make('div',{class:'ex-title',text:it.label},c);make('div',{class:'hint',text:it.detail},c);
   if(it.bar){const bar=make('div',{class:'bar'},c);const f=make('div',{},bar);f.style.width=Math.min(100,protein/goal*100)+'%'}
   if(it.info){if(done)make('span',{class:'athTag sent',text:'✓'},row);continue}
   const b=make('button',{class:'done'+(done?' yes':''),type:'button','aria-pressed':String(done),'aria-label':(done?'Undo: ':'Mark done: ')+it.label},row);
   b.textContent=done?'✓':'Mark done';
   b.disabled=it.auto;
   b.onclick=()=>{if(it.auto)return;if(it.toggle){it.toggle();renderNutrition();return}day.todos[it.key]=!day.todos[it.key];save();renderNutrition()};
  }
 }

 /* ---------- plan panel ---------- */
 const planPanel=document.createElement('section');planPanel.className='panel nutritionPlan';planPanel.id='nutritionPlan';
 todayPanel.after(planPanel);
 function input(parent,label,key,attrs){
  const l=make('label',{class:'logField'},parent);make('span',{text:label},l);
  const i=make('input',Object.assign({type:'number',inputmode:'decimal'},attrs),l);i.value=P()[key]??'';
  i.onchange=()=>{const v=i.value===''?'':Number(i.value);P()[key]=v;save();renderPlan();renderNutrition()};return i;
 }
 let profileOpen=null;
 function renderPlan(){
  planPanel.replaceChildren();
  const p=P(),t=targets();
  const head=make('div',{class:'heading'},planPanel);make('h2',{text:'Your nutrition plan'},head);
  const simple=p.mode==='simple';
  const mode=make('div',{class:'logChips',role:'group','aria-label':'Nutrition plan mode'},planPanel);
  for(const [key,label] of [['simple','Simple / low activity'],['training','Training plan']]){const b=make('button',{class:'chip',type:'button','aria-pressed':String(simple===(key==='simple')),text:label},mode);b.onclick=()=>{p.mode=key;save();renderPlan();renderNutrition()}}
  const guide=document.querySelector('#nutritionView .foodGuide');if(guide)guide.hidden=simple;
  const heroCopy=document.querySelector('#nutritionView .nutritionhero p');if(heroCopy)heroCopy.textContent=simple?'Everyday fuel, independent of training. Eat regularly, drink water and use a protein goal that works for you.':'Hit your protein, drink your water, and let the weekly weigh-in tell you when to adjust.';
  if(simple){
   const g=make('div',{class:'logGrid'},planPanel);input(g,'Daily protein goal (g)','proteinGoal',{min:'40',max:'300',step:'5',inputmode:'numeric'});
   make('p',{class:'sub',text:'This mode does not estimate calories, prescribe a deficit, or automatically cut intake based on workouts or weight changes. If you have specific nutrition guidance from your clinician, use that.'},planPanel);
   make('p',{class:'fine',text:'Breakfast: homemade latte and protein yogurt. Lunch: protein-rich soup. Dinner: protein pasta or mac and cheese with vegetables and tofu or beans. Include fruit, snacks and other foods as needed.'},planPanel);
   const b=make('button',{class:'btn small',type:'button',text:'Open monthly reset meal plan'},planPanel);b.onclick=()=>window.eraOpenReset?.();return;
  }
  make('span',{class:'pill',text:(GOALS[p.goal]||GOALS.lose).name},head);
  const goal=make('div',{class:'logChips',role:'group','aria-label':'Goal'},planPanel);
  for(const [k,g] of Object.entries(GOALS)){const c=make('button',{class:'chip',type:'button','aria-pressed':String((p.goal||'lose')===k),text:g.name},goal);c.onclick=()=>{if((p.goal||'lose')!==k){p.goal=k;delete p.kcalAdj;window.eraCoachGoalChanged?.()}save();renderPlan();renderNutrition()}}
  const det=make('details',{class:'planProfile'},planPanel);det.open=profileOpen??!t;det.addEventListener('toggle',()=>{profileOpen=det.open});
  make('summary',{text:t?'Your details':'Add your details to get your targets'},det);
  const grid=make('div',{class:'logGrid'},det);
  input(grid,'Body weight (lb)','weightLb',{min:'60',max:'600',step:'0.1'});
  input(grid,'Daily protein goal (g)','proteinGoal',{min:'40',max:'300',step:'5',inputmode:'numeric'});
  input(grid,'Age','age',{min:'14',max:'100',step:'1',inputmode:'numeric'});
  input(grid,'Height (ft)','heightFt',{min:'3',max:'8',step:'1',inputmode:'numeric'});
  input(grid,'Height (in)','heightIn',{min:'0',max:'11',step:'1',inputmode:'numeric'});
  const sexL=make('label',{class:'logField'},grid);make('span',{text:'Sex (for the calorie formula)'},sexL);
  const sex=make('select',{},sexL);for(const [v,l] of [['','—'],['female','Female'],['male','Male']])make('option',{value:v,text:l},sex);sex.value=p.sex||'';sex.onchange=()=>{p.sex=sex.value;save();renderPlan()};
  make('p',{class:'fine',text:'Weight sets your protein. Age, height and sex add a calorie estimate. All of it stays on this phone.'},det);
  if(!t)return;
  const stats=make('div',{class:'stats planStats'},planPanel);
  const stat=(label,val,sub)=>{const d=make('div',{class:'stat'},stats);make('small',{text:label},d);make('b',{text:val},d);make('small',{text:sub},d)};
  stat('PROTEIN',proteinGoal()+' g',num(p.proteinGoal)?'your goal · suggested '+t.protein:'0.8 g per lb');
  stat('CALORIES',t.kcal?t.kcal.toLocaleString():'—',t.kcal?(t.kcal!==t.base?'per day, '+(t.kcal>t.base?'+':'−')+Math.abs(t.kcal-t.base)+' from your reviews':'per day, estimate'):'add age/height/sex');
  stat('WATER',t.water+' oz','rule of thumb');
  if(t.kcal)make('p',{class:'fine',text:'Carbs about '+t.carbs+' g and fat about '+t.fat+' g a day. Eat more of the carbs on climbing and lifting days, less on Sunday.'},planPanel);
  if(waterGoalOz()!==t.water){const b=make('button',{class:'btn small',type:'button',text:'Use '+t.water+' oz as my water goal'},planPanel);b.onclick=()=>{setDailyGoal('water',t.water);save();renderHydration();renderPlan()}}
  // meals
  const split=[['Breakfast',.25,'Protein shake + bagel, or Greek yogurt + fruit. Add pre-cooked sausages if you want them.'],['Lunch',.3,'Costco chicken burrito bowl, or pre-cooked chicken/tofu + rice, beans, salsa, veg.'],['Pre-climb / pre-lift snack',0,'60–90 min before training: bagel, banana or rice cakes. Mostly carbs, little fat.'],['Dinner',.3,'Protein pasta Alfredo with chicken or white beans + peas/spinach, or tofu curry with rice.'],['Evening snack',.15,'Greek yogurt or a protein drink. Popcorn stays if calories allow.']];
  const meals=make('div',{class:'planMeals'},planPanel);make('h3',{text:'A training day'},meals);
  for(const [name,share,food] of split){const m=make('div',{class:'nutrition-meal'},meals);make('b',{text:name+(share?' · ~'+Math.round(proteinGoal()*share/5)*5+' g protein':'')},m);make('p',{text:food},m)}
  make('p',{class:'fine',text:'Rest day (Sunday): same protein, skip the pre-training snack and keep rice/pasta portions smaller.'},meals);
  make('p',{class:'fine',text:'Tuesday is dyno day: don’t cut that day. Eat the pre-climb snack and a normal dinner; take your deficit on other days so you jump fresh.'},meals);
  // goal weight
  if((p.goal||'lose')==='lose'){
   const gw=make('div',{class:'goalWeight'},planPanel);make('h3',{text:'Goal weight'},gw);
   const g=make('div',{class:'logGrid'},gw);
   input(g,'Goal (lb)','goalWeight',{min:'60',max:'600',step:'0.1'});
   const dl=make('label',{class:'logField'},g);make('span',{text:'By'},dl);
   const di=make('input',{type:'date'},dl);di.value=p.goalDate||'';di.onchange=()=>{p.goalDate=di.value;save();renderPlan();renderNutrition()};
   const gp=goalPace();
   if(gp){
    const fmtD=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
    const lines=[];
    lines.push(gp.toLose.toFixed(1)+' lb to go.');
    if(gp.needed!=null)lines.push('That date needs '+gp.needed.toFixed(1)+' lb/week ('+(gp.needed/t.lb*100).toFixed(1)+'% of your weight).');
    if(gp.tooFast)lines.push('That’s faster than you can lose while keeping muscle, grip and jump power, so your plan aims for '+gp.pace.toFixed(1)+' lb/week'+(gp.limitedBy==='calories'?' (the most your calories can safely drop)':' (1% of your weight, shrinking as you get lighter)')+'.');
    lines.push('At a safe pace you’d reach it around '+fmtD(gp.realistic)+'.');
    make('p',{class:'sub',text:lines.join(' ')},gw);
    if(gp.goalBmi!=null&&gp.goalBmi<18.5)make('p',{class:'warnNote',text:'At your height, '+num(p.goalWeight)+' lb is below the healthy weight range (BMI '+gp.goalBmi.toFixed(1)+'). Consider a higher goal or check with a doctor.'},gw);
    else if(gp.goalBmi!=null)make('p',{class:'fine',text:'Goal BMI for your height: '+gp.goalBmi.toFixed(1)+'.'},gw);
    const start=Object.entries(storage.weights).sort()[0];
    if(start&&num(start[1])>t.lb)make('p',{class:'fine',text:'Down '+(num(start[1])-t.lb).toFixed(1)+' lb since '+new Date(start[0]+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})+'.'},gw);
   }
  }
  // weigh-ins live in the Weight card (weight.js); the plan shows the adjustment advice
  const wi=make('div',{class:'weighIn'},planPanel);make('h3',{text:'Plan check'},wi);
  make('p',{class:'sub',text:advice(trend())},wi);
  // grocery list
  const g=make('details',{class:'grocery'},planPanel);make('summary',{text:'Weekly grocery list'},g);
  const ul=make('ul',{},g);
  ['Protein shakes (about 1 a day)','Greek yogurt cups (5–7)','Pre-cooked or frozen cooked chicken (2–3 lb)','Tofu (1–2 blocks)','Eggs (1 dozen)','Costco chicken burrito bowls (3–4)','Protein pasta + Alfredo sauce','Rice, bagels, rice cakes, bananas','Frozen veg: peas, spinach, peppers, edamame','Beans (black + white), salsa, curry paste','Popcorn'].forEach(x=>make('li',{text:x},ul));
 }

 /* ---------- fold the reading material into one guide ---------- */
 const view=$('nutritionView');
 const guideSections=[...view.querySelectorAll(':scope > section.panel')].filter(sec=>sec!==todayPanel&&sec!==planPanel);
 if(guideSections.length){
  const guide=document.createElement('details');guide.className='panel foodGuide';
  make('summary',{text:'Food guide: daily rhythm, standby foods, easy meals'},guide);
  planPanel.after(guide);guideSections.forEach(sec=>{sec.classList.add('guideInner');guide.append(sec)});
 }
 const hero=view.querySelector('.nutritionhero');
 if(hero){hero.querySelector('.eyebrow').textContent='FUEL YOUR ERA';hero.querySelector('.pill')?.remove()}
 todayPanel.querySelector('.fine')?.remove();

 /* ---------- totals in oz and against your target ---------- */
 const baseNutrition=renderNutrition;
 renderNutrition=function(){
  baseNutrition.apply(this,arguments);
  const entries=nutritionToday().entries||[];
  const protein=entries.reduce((n,x)=>n+(Number(x.protein)||0),0);
  const goal=eraProteinTarget();
  $('kcalField').hidden=P().mode==='simple';
  $('waterSum').textContent=Math.round(Math.max(0,waterTodayOz()))+' oz';
  $('proteinSum').nextElementSibling.textContent='of '+goal+' g goal';
  $('waterSum').nextElementSibling.textContent='of '+waterGoalOz()+' oz goal';
  $('proteinBar').style.width=Math.min(100,protein/goal*100)+'%';
  renderTodos();
 };
 window.eraRenderPlan=renderPlan;window.eraLatestWeight=latestWeight;window.eraGoalWeight=()=>P().mode==='simple'?0:num(P().goalWeight);window.eraGoalPace=goalPace;
 renderPlan();renderNutrition();
})();
