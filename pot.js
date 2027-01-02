/* Era v1.30 — missed-workout pot on screen. Rules are in pot-core.js. Off until it is set up; names and amounts stay on this device. */
(function(){
 const P=EraPot,E=EraAthlete,todayIso=()=>iso(new Date()),S=()=>{storage.athlete=E.normalize(storage.athlete);EraLife.normalize(storage);return storage.pot=P.normalize(storage.pot)};
 const usd=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:c%100?2:0});
 const nice=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}),count=k=>k+(k===1?' miss':' misses');
 const card=document.createElement('section');card.className='panel lifeCard potCard';card.id='potCard';card.setAttribute('aria-labelledby','potTitle');$('lifeCard').after(card);
 let form=false,draft=null;
 const btn=(p,text,fn,main,label)=>{const b=make('button',{class:'btn small'+(main?' main':''),type:'button',text},p);if(label)b.setAttribute('aria-label',label);b.onclick=fn;return b};
 const done=()=>{save();window.eraRenderLife();window.eraRenderCoach?.()}; // redrawing the promises card redraws this one too
 function render(){
  const p=S(),t=todayIso(),x=P.state(p,storage,t);card.replaceChildren();
  const h=make('div',{class:'heading'},card);make('h2',{id:'potTitle',text:'Missed-workout pot'},h);
  if(p.on)make('span',{class:'pill',text:x.over?'Finished':x.before?'Starts '+nice(p.start):'Until '+nice(p.end)},h);
  if(form){setup(p,t);return}
  if(!p.on){
   make('p',{class:'fine',text:'Every planned workout you miss adds pretend money to a bar toward your savings goal.'},card);
   btn(make('div',{class:'actions'},card),'Set it up',()=>{form=true;draft=null;render()},true);past(p);return;
  }
  const big=make('div',{class:'potBig'},card);make('strong',{text:usd(x.pot)},big);make('span',{text:'pretend, '+usd(p.cents)+' a miss'},big);
  if(x.target){
   const b=make('div',{class:'potBar',role:'img','aria-label':usd(x.pot)+' pretend and '+usd(x.real)+' really saved, of '+usd(x.target)},card);make('i',{class:'real'},b).style.width=x.bar.real+'%';make('i',{class:'pretend'},b).style.width=x.bar.pretend+'%';
   const k=make('div',{class:'potKey'},card);make('span',{class:'pretend',text:'Pretend '+usd(x.pot)},k);if(x.real)make('span',{class:'real',text:'Really saved '+usd(x.real)},k);make('span',{text:'Goal '+usd(x.target)+(x.name?', '+x.name:'')},k);
  }else make('p',{class:'athNote',text:'Its savings goal is gone. Tap Change to pick another.'},card);
  make('p',{class:'potLead',text:x.days.length?count(x.days.length)+(x.over?'.':' so far.'):x.before?'Nothing counts before '+nice(p.start)+'.':x.over?'No misses at all.':'No misses so far.'},card);
  if(!x.over&&!x.before&&!E.road.active(storage.athlete,t)&&!E.active(storage.athlete,t))make('p',{class:'athNote',text:'Your training plan isn’t running, so nothing counts right now.'},card);
  if(x.today){
   const r=make('div',{class:'dayRow'},card);make('span',{text:x.today==='done'?'Today’s workout is logged ✓':x.today==='off'?'Today doesn’t count. Rest up.':'Today isn’t logged yet. The 25-minute version counts.'},r);
   if(x.today==='open')btn(r,'I’m hurt or sick',()=>{p.off[t]='hurt';done()});if(x.today==='off')btn(r,'Undo',()=>{delete p.off[t];done()});
  }
  if(x.days.length){const d=make('details',{},card);make('summary',{text:'Your misses'},d);
   for(const k of x.days.slice().reverse()){const r=make('div',{class:'dayRow'},d);make('span',{text:nice(k)},r);const a=make('div',{class:'athLog'},r);btn(a,'Hurt or sick',()=>{p.off[k]='hurt';done()},false,'Hurt or sick on '+nice(k));btn(a,'Not a miss',()=>{p.off[k]='fix';done()},false,'Not a miss on '+nice(k))}}
  const off=Object.keys(p.off).filter(k=>k>=p.start&&k<=p.end&&k<t&&P.planned(storage,k)&&!P.trained(storage,k)).sort().reverse();
  if(off.length){const d=make('details',{},card);make('summary',{text:'Days that don’t count ('+off.length+')'},d);for(const k of off){const r=make('div',{class:'dayRow'},d);make('span',{text:nice(k)+(p.off[k]==='hurt'?', hurt or sick':'')},r);btn(r,'Count it',()=>{delete p.off[k];done()},false,'Count '+nice(k))}}
  const a=make('div',{class:'actions'},card);
  if(x.over)btn(a,'Start a new one',()=>{finish(p,x);form=true;draft=null;done()},true);
  else btn(a,'Change',()=>{form=true;draft=null;render()});
  btn(a,x.over?'Put it away':'Stop the pot',()=>{if(!x.over&&!confirm('Stop the pot? It stays listed below with its total.'))return;finish(p,x);done()});
  past(p);
 }
 const finish=(p,x)=>{if(!x.before)p.past.unshift({start:p.start,end:p.end<todayIso()?p.end:todayIso(),misses:x.days.length,pot:x.pot});p.past=p.past.slice(0,12);p.on=false;p.off={}};
 function past(p){if(p.past.length)make('p',{class:'fine',text:'Before: '+p.past.slice(0,3).map(z=>nice(z.start)+' to '+nice(z.end)+', '+count(z.misses)+', '+usd(z.pot)+' pretend').join('; ')+'.'},card)}
 function setup(p,t){
  const on=p.on,live=storage.funds.filter(f=>!f.end),cur=P.goalOf(p,storage);
  const v=draft||(draft=Object.assign({amount:String(p.cents/100),pick:cur&&live.includes(cur)?live.indexOf(cur):live.length?0:'new',name:'',target:''},on?{start:p.start,end:p.end}:P.suggest(t)));
  const wrap=label=>{const l=make('label',{class:'potField'},card);make('span',{text:label},l);return l},field=(label,attrs,k)=>{const i=make('input',attrs,wrap(label));i.value=v[k];i.oninput=()=>{v[k]=i.value;hint()};return i};
  field('Pretend money per miss ($)',{type:'text',inputmode:'decimal'},'amount');
  if(live.length){const s=make('select',{},wrap('Goes toward'));live.forEach((f,i)=>make('option',{value:String(i),text:f.name+', '+usd(f.target)},s));make('option',{value:'new',text:'A new goal'},s);s.value=String(v.pick);s.onchange=()=>{v.pick=s.value==='new'?'new':Number(s.value);render()}}
  if(v.pick==='new'){field('What it’s for',{type:'text',maxlength:'60',placeholder:'optional'},'name');field('Goal ($)',{type:'text',inputmode:'decimal',placeholder:'the full amount'},'target')}
  const st=field('First day',{type:'date'},'start');st.disabled=on&&p.start<=t;field('Last day',{type:'date'},'end');
  const cents=q=>{const c=Number(String(q).replace(/[$,\s]/g,''));return String(q).trim()&&Number.isFinite(c)?Math.round(c*100):0};
  const note=make('p',{class:'fine'},card),hint=()=>{note.textContent='A miss is a planned workout with nothing logged by the end of the day. Rest days never count, and neither do days you mark hurt or sick. The money is pretend, and it stays apart from what you really save.'};hint();
  const a=make('div',{class:'actions'},card);
  btn(a,on?'Save':'Start the pot',()=>{
   const c=cents(v.amount),g=cents(v.target);if(c<1||c>100000){alert('Enter an amount from $0.01 to $1,000.');return}
   if(v.pick==='new'&&!(g>0&&g<=1000000000)){alert('Enter the full amount of your goal.');return}
   if(!E.isDate(v.start)||!E.isDate(v.end)||v.end<v.start){alert('The last day has to be after the first day.');return}
   if((!on||p.start>t)&&v.start<t){alert('Start today or later, so old days don’t count.');return}
   if(v.end>E.addDays(v.start,366)){alert('Keep it to a year or less.');return}
   let f=live[v.pick];if(v.pick==='new'){f={name:v.name.trim()||'Savings goal',target:g,log:[]};storage.funds.push(f)}
   if(!f.id)f.id='f'+Date.now();if(!on)p.off={};
   Object.assign(p,{on:true,cents:c,start:v.start,end:v.end,fund:f.id});form=false;draft=null;done();
  },true);
  btn(a,'Cancel',()=>{form=false;draft=null;render()});
 }
 const base=window.render;window.render=function(){base.apply(this,arguments);if(!card.contains(document.activeElement)||document.activeElement.tagName==='BUTTON')render()};
 const extra=window.eraCheckinExtra;window.eraCheckinExtra=()=>{const p=S(),x=P.state(p,storage,todayIso());return extra().concat({k:'pot',name:'Missed-workout pot',on:false,lines:p.on&&!x.before?[count(x.days.length)+', '+usd(x.pot)+' pretend']:[]})};
 const calm=()=>{if(!card.contains(document.activeElement)||document.activeElement.tagName==='BUTTON')render()};window.eraRenderPot=calm;render();window.eraPlaceCards?.();
})();
