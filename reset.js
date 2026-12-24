/* Monthly Reset — local-only spending, meals and routines. No bank connection or preset limits. */
(function(){
 'use strict';
 const root=$('resetPage');
 if(!root)return;
 const cats=[['groceries','Groceries','Food, milk and home coffee supplies'],['pleasure','Pleasure','Coffee out, eating out, dates and optional shopping'],['gas','Gas','Commute and necessary driving']];
 const groceries=[['milk','Milk','Small container; use in lattes and pasta'],['sauce','Pasta sauce','One jar, freeze extra'],['tofu','Tofu','One or two blocks as needed'],['cottage','Cottage cheese','One small tub'],['veg','Frozen vegetables','One bag'],['edamame','Frozen edamame','One bag'],['mushrooms','Mushrooms','Small package'],['broth','Broth or bouillon','One carton or pantry supply'],['tomatoes','Canned tomatoes','One can'],['beans','White beans','One can'],['fruit','Fruit','A few pieces or a frozen bag']];
 const pantry=[['yogurt','Protein yogurt'],['pasta','Protein pasta'],['mac','Protein mac and cheese'],['coffee','Coffee beans / grounds and caramel syrup'],['seasoning','Seasonings, curry paste and oil']];
 const rules=[['coffee','Make coffee at home most days'],['delivery','Skip delivery fees; pick up or cook'],['retail','Pause nonessential clothes, tech, hobby and home purchases'],['credit','No new buy-now-pay-later plans'],['travel','Avoid optional trips'],['studio','Use existing software and supplies first']];
 const audit=[['audio','Music / audiobook subscriptions'],['video','Streaming / video subscriptions'],['storage','Cloud storage and possible duplicate plans'],['hosting','Unused hosting and servers'],['tools','Automation and other software'],['business','Keep essential business tools, backups and active sites']];
 const habits=[['walk','Try a few easy 10–15 minute walks'],['climb','Try one easy climbing session if ready'],['gym','Optional gym or gentle run; rest is okay'],['prep','Make one small soup batch and freeze extras'],['check','Review the week and move affordable funds to savings']];
 const soups=[
  ['Creamy mushroom & tofu','Sauté mushrooms and garlic in a little oil. Add broth and tofu, simmer, then blend part with milk. Season to taste.'],
  ['Thai-style curry soup','Warm curry paste with broth and a little coconut milk; add tofu and bok choy or frozen greens. Simmer until vegetables are tender.'],
  ['Creamy tomato & white bean','Simmer canned tomatoes, rinsed beans, garlic and broth. Blend part with cottage cheese off the heat for a creamy texture.'],
  ['Miso & edamame','Simmer mushrooms, tofu and frozen edamame in broth. Add greens and stir in miso off the heat. Serve with rice or noodles if desired.']
 ];
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
 const usd=cents=>money.format(cents/100);
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const monthValid=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
 const validCents=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
 const getCents=v=>validCents(v)?v:null;
 function state(){
  if(!obj(storage.resetPlanner))storage.resetPlanner={};
  const s=storage.resetPlanner;
  if(!obj(s.months))s.months={};
  if(!monthValid(s.selectedMonth)){
   const d=new Date();if(d.getDate()>=22){d.setDate(1);d.setMonth(d.getMonth()+1)}
   s.selectedMonth=iso(d).slice(0,7);
  }
  return s;
 }
 function month(){
  const s=state(),key=s.selectedMonth;
  if(!obj(s.months[key]))s.months[key]={};
  const m=s.months[key];
  for(const k of ['limits','weeks','rules','audit'])if(!obj(m[k]))m[k]={};
  return m;
 }
 function weeksFor(key){
  const [y,m]=key.split('-').map(Number);
  const days=new Date(y,m,0).getDate();
  return Array.from({length:Math.ceil(days/7)},(_,i)=>({start:i*7+1,end:Math.min(i*7+7,days)}));
 }
 let shownWeek=null,shownMonth=null;
 function weekRecord(m,i){
  if(!obj(m.weeks[i]))m.weeks[i]={};
  const w=m.weeks[i];for(const k of ['spent','groceries','pantry','habits'])if(!obj(w[k]))w[k]={};
  return w;
 }
 function heading(parent,name){make('h3',{text:name},parent)}
 function paragraph(parent,text,cls='fine'){make('p',{class:cls,text},parent)}
 function panel(title){const p=make('section',{class:'panel resetPanel'},root);heading(p,title);return p}
 function checklist(parent,items,record){
  for(const [id,label,desc] of items){
   const row=make('label',{class:'resetCheck'},parent);
   const c=make('input',{type:'checkbox'},row);c.checked=record[id]===true;
   const copy=make('span',{},row);make('span',{text:label},copy);
   if(desc)make('small',{text:desc},copy);
   c.onchange=()=>{record[id]=c.checked;save()};
  }
 }
 function dollarField(parent,label,value,update){
  const field=make('label',{class:'resetField'},parent);make('span',{text:label},field);
  const input=make('input',{type:'number',min:'0',max:'1000000',step:'0.01',inputmode:'decimal',placeholder:'Not set'},field);
  let accepted=getCents(value);input.value=accepted==null?'':(accepted/100).toFixed(2);
  input.addEventListener('input',()=>{
   const raw=input.value.trim(),n=Number(raw);
   if(input.validity.badInput||raw&&(!input.validity.valid||!Number.isFinite(n)||n<0||n>1000000||!/^\d*(\.\d{0,2})?$/.test(raw)))return;
   accepted=raw===''?null:Math.round(n*100);update(accepted);
   save();
  });
  input.addEventListener('change',()=>{input.value=accepted==null?'':(accepted/100).toFixed(2)});
  return input;
 }
 function details(parent,title,open=false){const d=make('details',{class:'resetDetails'},parent);d.open=open;make('summary',{text:title},d);return d}
 function render(){
  const s=state(),m=month(),key=s.selectedMonth,weeks=weeksFor(key),now=new Date(),currentKey=iso(now).slice(0,7);
  if(shownMonth!==key||shownWeek===null||shownWeek>=weeks.length){
   shownMonth=key;shownWeek=key===currentKey?Math.floor((now.getDate()-1)/7):0;
  }
  const w=weekRecord(m,shownWeek),range=weeks[shownWeek],days=range.end-range.start+1;
  root.replaceChildren();
  const intro=make('section',{class:'panel resetIntro'},root);
  make('h2',{text:'Monthly reset'},intro);
  paragraph(intro,'Save more, waste less and rebuild routines without punishment.','sub');
  const monthField=make('label',{class:'resetField'},intro);make('span',{text:'Planning month'},monthField);
  const monthInput=make('input',{type:'month'},monthField);monthInput.value=key;
  monthInput.onchange=()=>{if(!monthValid(monthInput.value)){monthInput.value=key;return}s.selectedMonth=monthInput.value;save();render()};
  const weekNav=make('div',{class:'resetWeekNav'},intro);
  const prev=make('button',{class:'btn small',type:'button','aria-label':'Previous reset week',text:'‹'},weekNav);prev.disabled=shownWeek===0;prev.onclick=()=>{if(shownWeek>0){shownWeek--;render()}};
  const label=new Date(key+'-01T12:00:00').toLocaleDateString(undefined,{month:'short'});
  make('strong',{text:label+' '+range.start+'–'+range.end+' · Week '+(shownWeek+1)},weekNav);
  const next=make('button',{class:'btn small',type:'button','aria-label':'Next reset week',text:'›'},weekNav);next.disabled=shownWeek===weeks.length-1;next.onclick=()=>{if(shownWeek<weeks.length-1){shownWeek++;render()}};

  const budget=panel('Weekly spending');
  paragraph(budget,'Set limits after essential bills and income are confirmed. Track only this week’s totals; leave unknown amounts blank. All entries stay on this device.');
  if(days<7)paragraph(budget,'This '+days+'-day final week uses '+days+'/7 of your normal weekly limits.');
  for(const [id,name,desc] of cats){
   const item=make('div',{class:'resetBudgetRow'},budget);make('strong',{text:name},item);paragraph(item,desc);
   const fields=make('div',{class:'resetGrid'},item);
   let status,bar,fill;
   function refresh(){
    if(!status)return;
    const base=getCents(m.limits[id]),actual=getCents(w.spent[id]),limit=base==null?null:Math.round(base*days/7);
    status.textContent=limit==null?'Set a weekly limit when ready.':actual==null?'This week’s limit: '+usd(limit)+' · enter spent to compare.':actual<=limit?usd(limit-actual)+' remaining of '+usd(limit):usd(actual-limit)+' above '+usd(limit)+' — adjust gently.';
    bar.hidden=limit==null||actual==null;
    fill.style.width=limit==null||actual==null?'0%':(limit===0?(actual>0?100:0):Math.min(100,actual/limit*100))+'%';
    fill.style.background=limit!=null&&actual!=null&&actual>limit?'var(--orange)':'var(--green)';
   }
   dollarField(fields,'7-day limit ($)',m.limits[id],n=>{m.limits[id]=n;refresh()});
   dollarField(fields,'Spent this week ($)',w.spent[id],n=>{w.spent[id]=n;refresh()});
   bar=make('div',{class:'bar','aria-hidden':'true'},item);fill=make('div',{},bar);
   status=make('p',{class:'resetStatus','aria-live':'polite'},item);refresh();
  }
  const sag=panel('Savings this month');
  paragraph(sag,'Protect rent, bills, debt payments, food, gas, pet care and medical needs before transferring money.');
  const sf=make('div',{class:'resetGrid'},sag);let ss;
  const showSavings=()=>{if(!ss)return;const goal=getCents(m.savingsGoal),actual=getCents(m.saved);ss.textContent=goal==null?'Choose a savings goal when your cash and obligations are confirmed.':actual==null?'Goal: '+usd(goal)+' · enter actual transfers.':actual>=goal?'Goal reached: '+usd(actual)+' saved.':usd(goal-actual)+' to your goal; keep essentials covered.'};
  dollarField(sf,'Monthly savings goal ($)',m.savingsGoal,v=>{m.savingsGoal=v;showSavings()});dollarField(sf,'Actually saved ($)',m.saved,v=>{m.saved=v;showSavings()});
  ss=make('p',{class:'resetStatus','aria-live':'polite'},sag);showSavings();
  const spend=panel('Low-spend rules');checklist(spend,rules,m.rules);
  const reviews=details(spend,'Subscription review');paragraph(reviews,'Review charges before pausing anything. Do not cancel a service needed for work, file backups or current business operations.');
  checklist(reviews,audit,m.audit);

  const foods=panel('Simple food plan');
  const simple=storage.nutritionPlan?.mode==='simple';
  const mode=make('button',{class:'btn '+(simple?'':'main'),type:'button',text:simple?'Simple nutrition plan is active':'Use simple nutrition plan'},foods);
  mode.onclick=()=>{if(!simple){storage.nutritionPlan=storage.nutritionPlan||{};storage.nutritionPlan.mode='simple';save();window.eraRenderPlan?.();renderNutrition();render()}};
  mode.disabled=simple;
  paragraph(foods,'Plan meals for everyday life, not workouts you might or might not do. Eat regularly, include protein, carbs, fats and produce, and drink water. Use portions that feel comfortable; add food if you need it.');
  for(const [title,desc] of [
   ['Morning','Homemade caramel latte with milk, protein yogurt and fruit.'],
   ['Lunch','A bowl of protein-rich soup; bread, rice or another side if hungry.'],
   ['Dinner','Protein pasta with sauce and tofu or beans, or protein mac and cheese with vegetables.'],
   ['Snack / extra','Cottage cheese and fruit, yogurt or edamame when you need more.']
  ]){const row=make('div',{class:'nutrition-meal'},foods);make('b',{text:title},row);paragraph(row,desc,'sub')}
  const recipe=details(foods,'Soup rotation · small batches',true);
  paragraph(recipe,'Choose one or two soups each week. Make two or three servings. Refrigerate promptly, use within 3–4 days or freeze portions early.');
  for(const [title,desc] of soups){const d=details(recipe,title);paragraph(d,desc,'sub')}
  paragraph(foods,'Protein amounts vary by product; use your label and the existing nutrition logger. No fixed calorie ceiling or exercise-based food adjustment is applied by this plan.');

  const shopping=panel('Weekly grocery checklist');
  paragraph(shopping,'Check what you already own first. Buy only what is needed for the selected meals; checked items mean on hand or purchased.');
  const onHand=details(shopping,'Check pantry and fridge',true);checklist(onHand,pantry,w.pantry);
  const topup=details(shopping,'Optional top-up items',true);checklist(topup,groceries,w.groceries);
  paragraph(shopping,'Choose a few fresh items, rely on freezer and pantry food, and only replace staples as you run low.');

  const routine=panel('Weekly check-in');
  paragraph(routine,'These are optional steps, not a pass/fail score. Food and rest are important even on a no-exercise day.');
  checklist(routine,habits,w.habits);
  const link=make('button',{class:'btn small',type:'button',text:'Open nutrition log'},routine);link.onclick=()=>{toggleDrawer(false);$('nutritionTab').click()};
 }
 window.eraRenderReset=render;
 window.eraOpenReset=()=>{toggleDrawer(true);switchDrawerPage('reset')};
 const shortcut=make('button',{class:'btn main',type:'button',text:'Monthly reset'},null);
 shortcut.id='resetShortcut';shortcut.onclick=window.eraOpenReset;
 $('nutritionView').querySelector('.nutritionhero').append(shortcut);
})();
