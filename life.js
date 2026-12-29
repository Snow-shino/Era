/* Era v1.28 — creatine tick, promises to yourself and savings goals on screen. Rules are in life-core.js.
   Data: storage.habits, storage.promises, storage.funds (all in backups, all only on this device). */
(function(){
 const L=EraLife,todayIso=()=>iso(new Date()),S=()=>L.normalize(storage);
 const usd=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:c%100?2:0});
 const cents=v=>{const n=Number(String(v).replace(/[$,\s]/g,''));return String(v).trim()!==''&&Number.isFinite(n)&&Math.abs(n)<=10000000?Math.round(n*100):null};
 const card=document.createElement('section');card.className='panel lifeCard';card.id='lifeCard';card.setAttribute('aria-labelledby','lifeTitle');$('dailyGrind').after(card);
 let day=null,editing=false,fundEdit=null;

 window.eraCreatineSince=()=>L.creatine(storage,todayIso()).since;
 window.eraLogTop=(host,t)=>{
  const c=L.creatine(storage,t),r=make('div',{class:'dayRow'},host);
  make('span',{text:'Creatine'+(c.streak>1?' · '+c.streak+' days in a row':'')},r);
  const b=make('button',{class:'done'+(c.today?' yes':''),type:'button','aria-pressed':String(c.today),'aria-label':(c.today?'Undo: ':'Mark done: ')+'creatine',text:c.today?'✓':'Took it'},r);
  b.onclick=()=>{if(c.today)delete storage.habits.creatine[t];else storage.habits.creatine[t]=true;save();window.eraRenderLog()};
  if(!c.since)make('p',{class:'fine',text:'The amount is on your label. Same time every day is what makes it stick.'},host);
 };
 window.eraCheckinExtra=()=>{
  S();const t=todayIso(),c=L.creatine(storage,t),p=storage.promises,s=L.score(storage,t),kept=L.open(p).map(x=>x.name+': '+L.count(p,x.id,t)+' of 7 days').filter(x=>!/: 0 of 7/.test(x));
  return [{k:'creatine',name:'Creatine',on:true,lines:c.since?['Taken on '+c.week+' of 7 days']:[]},{k:'promises',name:'Promises to myself',on:true,lines:kept.length?kept.concat('Self-respect level '+s.level+', '+s.xp+' XP'):[]},
   {k:'funds',name:'Savings goals',on:false,lines:storage.funds.filter(f=>!f.end).map(f=>f.name+': '+usd(L.saved(f))+' of '+usd(f.target))}];
 };

 function render(){
  S();const t=todayIso(),yd=EraAthlete.addDays(t,-1),p=storage.promises,s=L.score(storage,t);if(day!==yd)day=t;card.replaceChildren();
  const h=make('div',{class:'heading'},card);make('h2',{id:'lifeTitle',text:'Promises to myself'},h);make('span',{class:'pill',text:'Self-respect level '+s.level},h);
  const bar=make('div',{class:'bar','aria-hidden':'true'},card);make('div',{},bar).style.width=s.into+'%';
  make('p',{class:'fine',text:s.xp+' XP, '+(s.per-s.into)+' to level '+(s.level+1)+'. Keeping your word earns it. A blank day costs nothing.'},card);
  const dr=make('div',{class:'logChips',role:'group','aria-label':'Day'},card);for(const [d,n] of [[t,'Today'],[yd,'Yesterday']]){make('button',{class:'chip',type:'button','aria-pressed':String(day===d),text:n},dr).onclick=()=>{day=d;render()}}
  for(const x of L.open(p)){
   const on=!!p.kept[day]?.[x.id],r=make('div',{class:'dayRow'},card),c=make('div',{},r),n=L.count(p,x.id,t);make('div',{text:x.name},c);if(n)make('div',{class:'athHint',text:'Kept on '+n+' of the last 7 days'},c);
   if(editing)make('button',{class:'btn small',type:'button',text:'Remove','aria-label':'Remove '+x.name},r).onclick=()=>{x.off=true;save();render()};
   else make('button',{class:'done'+(on?' yes':''),type:'button','aria-pressed':String(on),'aria-label':(on?'Undo: ':'Kept: ')+x.name,text:on?'✓':'Kept it'},r).onclick=()=>{L.toggle(storage,day,x.id);save();render()};
  }
  if(editing){const r=make('div',{class:'athLog'},card),i=make('input',{type:'text',maxlength:'60',placeholder:'A promise in your words','aria-label':'New promise'},r);
   make('button',{class:'btn small main',type:'button',text:'Add'},r).onclick=()=>{const v=i.value.trim();if(!v){i.focus();return}const old=p.list.find(x=>x.name.toLowerCase()===v.toLowerCase());if(old)delete old.off;else p.list.push({id:'p'+Date.now(),name:v});save();render()}}
  make('button',{class:'btn small',type:'button',text:editing?'Done':'Change my promises'},make('div',{class:'actions'},card)).onclick=()=>{editing=!editing;render()};
  if(s.weeks)make('p',{class:'fine',text:s.weeks+' week'+(s.weeks===1?'':'s')+' inside every limit you set in Monthly Reset, '+L.XP.week+' XP each.'},card);
  funds(t);window.eraRenderPot?.();
 }
 function funds(t){
  make('div',{class:'logLabel',text:'SAVINGS GOALS'},card);
  const live=storage.funds.filter(f=>!f.end);
  for(const f of live){
   const got=L.saved(f),w=make('div',{class:'athClimb'},card),h=make('div',{class:'athRow'},w);make('div',{class:'athName',text:f.name},h);make('strong',{text:usd(got)+' of '+usd(f.target)},h);
   const b=make('div',{class:'bar',role:'img','aria-label':Math.round(Math.max(0,got)/f.target*100)+' percent'},w);make('div',{},b).style.width=Math.max(0,Math.min(100,got/f.target*100))+'%';
   make('div',{class:'athHint',text:got>=f.target?'You did it. All '+usd(f.target)+' is in.':usd(f.target-got)+' to go.'},w);
   const r=make('div',{class:'athLog'},w),i=make('input',{type:'text',inputmode:'decimal',placeholder:'$ added','aria-label':'Amount added to '+f.name},r);
   make('button',{class:'btn small main',type:'button',text:'Add'},r).onclick=()=>{const c=cents(i.value);if(!c){alert('Enter an amount, like 25 or 40.50. Use a minus to take some back out.');return}f.log.push({d:t,c});save();render()};
   if(f.log.length)make('button',{class:'btn small',type:'button',text:'Undo last'},r).onclick=()=>{f.log.pop();save();render()};
   make('button',{class:'btn small',type:'button',text:fundEdit===f?'Close':'Edit'},r).onclick=()=>{fundEdit=fundEdit===f?null:f;render()};
   if(fundEdit===f)form(w,f);
  }
  if(fundEdit==='new')form(card,null);
  else make('button',{class:'btn small',type:'button',text:live.length?'Add another goal':'Add a savings goal'},make('div',{class:'actions'},card)).onclick=()=>{fundEdit='new';render()};
  const past=storage.funds.filter(f=>f.end);if(past.length)make('p',{class:'fine',text:'Put away: '+past.map(f=>f.name+' ('+usd(L.saved(f))+')').join(', ')},card);
 }
 function form(host,f){
  const r=make('div',{class:'athLog'},host),n=make('input',{type:'text',maxlength:'60',placeholder:'What it’s for','aria-label':'Goal name'},r),g=make('input',{type:'text',inputmode:'decimal',placeholder:'$ goal','aria-label':'Goal amount'},r);if(f){n.value=f.name;g.value=f.target/100}
  make('button',{class:'btn small main',type:'button',text:'Save'},r).onclick=()=>{const c=cents(g.value);if(!n.value.trim()||!(c>0)){alert('Give it a name and an amount.');return}if(f){f.name=n.value.trim();f.target=c}else storage.funds.push({name:n.value.trim(),target:c,log:[]});fundEdit=null;save();render()};
  make('button',{class:'btn small',type:'button',text:f?'Put away':'Cancel'},r).onclick=()=>{if(f){if(!confirm('Put this goal away? Its total stays listed below.'))return;f.end=todayIso()}fundEdit=null;save();render()};
 }
 window.eraRenderLife=render;
 S();
 const base=window.render;window.render=function(){base.apply(this,arguments);if(!card.contains(document.activeElement)||document.activeElement.tagName==='BUTTON')render()};
 render();window.eraPlaceCards?.();window.eraRenderLog?.();
})();
