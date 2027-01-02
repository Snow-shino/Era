/* Era v1.27 — coach rules: reads the logs twice a week and picks at most two small changes, each with a reason.
   No screen code here, so it can be tested. Nothing leaves the device; the check-in text is only built when asked for. */
const EraCoach=(()=>{
 const E=typeof EraAthlete!=='undefined'?EraAthlete:require('./athlete-core.js');
 const {addDays,mondayOf,code,isDate}=E;
 // Keep the backup format (hours) but parse and display whole minutes.
 function sleepHours(hours,minutes){
  const h=String(hours).trim(),m=String(minutes).trim();
  if(!h&&!m)return null;
  if(!/^\d{0,2}$/.test(h)||!/^\d{0,2}$/.test(m)||+m>59)return NaN;
  const total=Number(h)*60+Number(m);
  return total>0&&total<=960?total/60:NaN;
 }
 function sleepParts(hours){
  const n=Math.round(Number(hours)*60);
  return n>0&&Number.isFinite(n)?[String(Math.floor(n/60)),String(n%60).padStart(2,'0')]:['',''];
 }
 const sleepText=h=>{const [hours,mins]=sleepParts(h);return hours?hours+'h '+mins+'m':'—'};
 const HOUR=18,SLOTS=['Wed','Sun'],MAX=2;
 const mean=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:null;
 const span=(end,n)=>Array.from({length:n},(_,i)=>addDays(end,i-n+1)); // n days, last one is end
 const gap=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
 const lb=n=>Number(n.toFixed(1))+' lb';

 /* ---------- when ---------- the latest Wednesday or Sunday evening that has already come. */
 function slot(now){
  let d=E.iso(now);if(!(SLOTS.includes(code(d))&&now.getHours()>=HOUR))d=addDays(d,-1);
  while(!SLOTS.includes(code(d)))d=addDays(d,-1);
  return d;
 }
 function nextSlot(now){let d=E.iso(now);if(SLOTS.includes(code(d))&&now.getHours()>=HOUR)d=addDays(d,1);while(!SLOTS.includes(code(d)))d=addDays(d,1);return d}

 function normalize(c){
  const o=x=>x&&typeof x==='object'&&!Array.isArray(x);const r=o(c)?c:{};
  r.reviews=(Array.isArray(r.reviews)?r.reviews:[]).filter(x=>o(x)&&isDate(x.d)).map(x=>{for(const k of ['good','notes','changes'])if(!Array.isArray(x[k]))x[k]=[];return x});
  if(!o(r.focus)||!isDate(r.focus.from))r.focus=null;
  return r;
 }
 const due=(c,now)=>{c=normalize(c);const s=slot(now);return !c.off&&isDate(c.since)&&s>c.since&&!c.reviews.some(r=>r.d>=s)?s:null};

 /* ---------- reading the logs ---------- x is a snapshot, see snapshot() in coach.js. */
 const sum=(x,d,k)=>(x.nutrition?.[d]?.entries||[]).reduce((n,e)=>n+(Number(e?.[k])||0),0);
 const waterOn=(x,d)=>sum(x,d,'water')/29.5735295625,proteinOn=(x,d)=>sum(x,d,'protein'),kcalOn=(x,d)=>sum(x,d,'kcal');
 const val=(o,d)=>{const n=Number(o?.[d]);return n>0?n:null};
 const logged=(days,fn)=>days.map(fn).filter(n=>n!=null&&n>0);
 const trained=(x,d)=>{if(E.road.trained(x.athlete.road?.log?.[d]))return true;const r=x.athlete.log?.[d];return !!r&&(r.done===true||Object.values(r.ex||{}).some(e=>e&&(e.on===true||(e.sets||[]).some(Boolean))))};
 const COUNT={
  water:{name:'Water',on:(x,d)=>waterOn(x,d)>0},protein:{name:'Protein',on:(x,d)=>proteinOn(x,d)>0},food:{name:'Calories',on:(x,d)=>kcalOn(x,d)>0},
  steps:{name:'Steps',on:(x,d)=>val(x.steps,d)!=null},weight:{name:'Weight',on:(x,d)=>val(x.weights,d)!=null},training:{name:'Your sets',on:trained},
  creatine:{name:'Creatine',on:(x,d)=>!!x.creatine?.[d]},
  proteinHit:{name:'Protein goal',on:(x,d)=>proteinOn(x,d)>=x.goals.protein}
 };
 function focusState(x,f,today){
  if(!f||!COUNT[f.key])return null;
  const n=Math.max(0,gap(f.from,f.until)+1),days=Array.from({length:n},(_,i)=>addDays(f.from,i)).filter(d=>d<=today);
  const have=days.filter(d=>COUNT[f.key].on(x,d)).length;
  return {have,need:f.need,hit:have>=f.need,over:today>f.until};
 }
 const pains=(x,end,ids,n=14)=>span(end,n).filter(d=>Object.entries(x.athlete.log?.[d]?.ex||{}).some(([id,e])=>e?.feel==='pain'&&(!ids||ids.includes(id)))).length;

 /* Weight trend: a 7-day average against the 7 days two weeks earlier, three weigh-ins or more in each. */
 function trend(x,end){
  const a=logged(span(end,7),d=>val(x.weights,d)),b=logged(span(addDays(end,-14),7),d=>val(x.weights,d));
  if(a.length<3||b.length<3)return {now:mean(a),n:a.length,pct:null};
  const now=mean(a),then=mean(b);return {now,then,n:a.length,perWeek:(now-then)/2,pct:(now-then)/2/then*100};
 }
 /* Is recovery slipping? Needs two signs out of: short sleep, low energy, many tough or painful sets. */
 function drained(x,end){
  const s=logged(span(end,7),d=>val(x.sleep,d)),en=logged(span(end,7),d=>val(x.energy,d));
  const feel=span(end,10).flatMap(d=>Object.values(x.athlete.log?.[d]?.ex||{})).filter(e=>e?.sets?.some(Boolean)),bad=feel.filter(e=>['tough','pain'].includes(e.feel)).length;
  const signs=[];
  if(s.length>=3&&mean(s)<6.5)signs.push('sleep averaged '+sleepText(mean(s)));
  if(en.filter(n=>n===1).length>=3)signs.push('energy was low on '+en.filter(n=>n===1).length+' days');
  if(feel.length>=6&&bad/feel.length>=.4)signs.push('a lot of sets felt tough');
  return signs;
 }

 /* ---------- a lift that has stopped moving ---------- */
 const ARMS=Object.keys(E.EX).filter(k=>['arms','fingers'].includes(E.EX[k].cls));
 function stall(x,id,end,from){
  const a=x.athlete,ex=E.EX[id];if(ex?.kind!=='load')return null;
  const tunes=(a.tune||[]).filter(t=>t.ex===id&&t.kind!=='rest').sort((p,q)=>p.d<q.d?-1:1),last=tunes[tunes.length-1];
  if(ex.cls!=='big'&&pains(x,end,ARMS))return null;
  if(pains(x,end,[id]))return null;
  const onAlt=last?.kind==='alt';
  if(onAlt&&gap(last.d,from)>=28)return {type:'main',alt:last.alt};
  const s=Object.entries(a.log||{}).filter(([d,r])=>isDate(d)&&d<=end&&d>=addDays(end,-55)&&(!last||d>=last.d)&&r?.ex?.[id]&&!r.ex[id].light).sort((p,q)=>p[0]<q[0]?-1:1).map(([d,r])=>{
   const e=r.ex[id],done=(e.sets||[]).filter(t=>t&&Number(t.r)>0);if(!done.length)return null;
   const w=Math.min(...done.map(t=>Number(t.w)||0)),got=Math.min(...done.map(t=>Number(t.r)));
   return {d,w,got,score:w>0?w*(1+got/30):got,clean:done.length>=(e.n||1)&&got>=(e.t||0)&&(e.feel||'clean')==='clean'};
  }).filter(Boolean);
  if(s.length<4||gap(s[s.length-1].d,end)>13)return null;
  const l=s.slice(-4),same=n=>s.length>=n&&s.slice(-n).every(t=>t.w===l[3].w),clean3=l.slice(1).every(t=>t.clean);
  if(clean3&&l[3].w>0&&same(ex.cls==='big'?6:4))return {type:'add',w:l[3].w,add:ex.wstep,n:s.filter(t=>t.w===l[3].w).length};
  if(Math.max(l[2].score,l[3].score)>Math.max(l[0].score,l[1].score))return null;
  const used=tunes.filter(t=>t.kind==='alt'&&gap(t.d,end)<=84).map(t=>t.alt),alt=(ex.alts||[]).findIndex((_,i)=>!used.includes(i));
  if(l.filter(t=>!t.clean).length>=2)return alt>=0&&!onAlt?{type:'alt',alt,w:l[3].w}:null;
  return {type:'reps',reps:2,w:l[3].w};
 }

 /* ---------- climbing mix ---------- the highest grade that goes most of the time, then a little of the next two. */
 function climbMix(x,end){
  const a=x.athlete,G=E.grades(a),l=(a.climbs||[]).filter(c=>c&&G.includes(c.g)&&c.d<=end&&c.d>addDays(end,-28));
  if(l.length<8||new Set(l.map(c=>c.d)).size<2)return null;
  let best=null;
  for(const g of G){const t=l.filter(c=>c.g===g),s=t.filter(c=>c.s).length;if(s>=3&&s/t.length>=.6)best={g,sent:s,tried:t.length}}
  if(!best)return null;
  const i=G.indexOf(best.g),sore=pains(x,end,['edge','boulder','technique','mileage'])>0;
  if(!G[i+1])return null;
  return Object.assign(best,{mix:{main:best.g,push:G[i+1],reach:sore?null:G[i+2]||null}});
 }

 /* ---------- the review ---------- end: the review's date. from: the first day a change applies. */
 function review(x,c,end,from){
  c=normalize(c);x.athlete=E.normalize(x.athlete);
  const a=x.athlete,flight=E.road.active(a,end),on=E.active(a,end)&&!flight,week=span(end,7),full=span(addDays(end,-1),7),good=[],notes=[],pick=[];
  const past=c.reviews.flatMap(r=>r.changes.map(h=>Object.assign({at:r.d},h)));
  // A change that was undone is left alone for twice as long.
  const free=(kind,key,days)=>!past.some(h=>h.kind===kind&&(key==null||h.key===key)&&gap(h.at,end)<(h.undone?days*2:days));
  const add=(p,ch)=>pick.push(Object.assign({p,from},ch));

  /* what went well */
  const f=focusState(x,c.focus,end);
  if(f?.hit)good.push(COUNT[c.focus.key].name+': '+f.have+' days, and '+f.need+' was the goal.');
  if(on){
   const ds=week.filter(d=>E.active(a,d)).map(d=>E.day(a,d,x.tests)).filter(Boolean),t=ds.filter(d=>!d.rest),n=t.filter(d=>d.done||trained(x,d.date)).length;
   if(n)good.push(n+' of '+t.length+' training days logged'+(ds.some(d=>d.rest&&d.done)?', and you took your rest day':'')+'.');
   for(const id of Object.keys(E.EX)){
    if(E.EX[id].kind!=='load'||good.length>4)continue;
    const l=Object.entries(a.log).filter(([d,r])=>isDate(d)&&d<=end&&(r?.ex?.[id]?.sets||[]).some(s=>s&&Number(s.w)>0)).sort((p,q)=>p[0]<q[0]?-1:1);
    if(l.length<2||l[l.length-1][0]<week[0])continue;
    const w=([,r])=>Math.max(...r.ex[id].sets.filter(Boolean).map(s=>Number(s.w)||0)),e=l[l.length-1],now=w(e),was=Math.max(...l.slice(0,-1).map(w));
    if(now>was&&(e[1].ex[id].alt??-1)===(l[l.length-2][1].ex[id].alt??-1))good.push(E.nameOf(id,e[1].ex[id])+' went up to '+lb(now)+'.');
   }
   for(const [k,t] of [['back','Pull-ups'],['grip','Edge hang'],['engine','Mile']]){
    const rs=E.results(a,k,x.tests),B=E.AREA[k],best=l=>l.length?(B.down?Math.min:Math.max)(...l.map(r=>r.v)):null,now=best(rs.filter(r=>r.d>=week[0]&&r.d<=end)),was=best(rs.filter(r=>r.d<week[0]));
    if(now!=null&&was!=null&&(B.down?now<was:now>was))good.push('New best '+t.toLowerCase()+': '+E.show(k,now)+'.');
   }
  }
  const cs=E.climbStats(a,end),older=E.climbStats(Object.assign({},a,{climbs:a.climbs.filter(k=>k?.d<week[0])}),end),G=E.grades(a);
  if(cs.best&&(older.best==null||G.indexOf(cs.best)>G.indexOf(older.best)))good.push('Hardest send so far: '+cs.best+'.');
  const water=logged(full,d=>waterOn(x,d)),protein=logged(full,d=>proteinOn(x,d)),steps=logged(full,d=>val(x.steps,d)),avgW=mean(water),avgP=mean(protein),avgS=mean(steps);
  if(water.length>=3&&avgW>=x.goals.water*.95)good.push('Water averaged '+Math.round(avgW)+' oz a day.');
  if(protein.length>=3&&avgP>=x.goals.protein*.95)good.push('Protein averaged '+Math.round(avgP)+' g a day.');
  if(steps.length>=3&&avgS>=x.goals.steps)good.push('Steps averaged '+Math.round(avgS).toLocaleString('en-US')+' a day.');

  const signs=drained(x,end),light=on&&E.isLight(E.weekNo(a,from));
  if(signs.length>=2)notes.push('Recovery looks short: '+signs.join(', ')+'. Nothing gets harder this time. Sleep and food first.');
  if(flight){
   const sessions=week.filter(d=>E.road.active(a,d)&&trained(x,d)).length;
   notes.push('Road to 5: '+sessions+' training days logged this week. Smooth sets drive your next step. Rest if sore.');
  }else if(!on)notes.push('Your plan has not started yet. Tap Start in Physical and the training part of this review wakes up.');

  /* pain on the same exercise twice in two weeks: give it a week off */
  if(on)for(const id of Object.keys(E.EX))if(pains(x,end,[id])>=2&&free('rest',id,14))add(0,{kind:'rest',key:id,title:E.nameOf(id,a)+' takes a week off',why:'It hurt twice in two weeks. If it still hurts after the break, get it looked at.',apply:{until:addDays(from,6)}});

  /* food: only on a two-week trend, only by 100, never below the floor */
  const F=x.food,tr=trend(x,end);
  if(F&&!F.simple&&F.kcal&&tr.pct!=null){
   const ks=span(addDays(end,-1),14).map(d=>kcalOn(x,d)),enough=ks.filter(k=>k>=F.kcal*.7),avg=mean(enough),lo=ks.filter(k=>k>0&&k<F.floor).length;
   const rate=(tr.perWeek>0?'+':'')+tr.perWeek.toFixed(1)+' lb a week over two weeks',ok=free('kcal',null,14);
   const lose=F.goal==='lose',build=F.goal==='build';
   const fast=lose&&tr.pct<-1||F.goal==='maintain'&&tr.pct<-.3||build&&tr.pct<.1,slow=lose&&tr.pct>-.25||F.goal==='maintain'&&tr.pct>.3||build&&tr.pct>.6;
   if(ok&&(fast||signs.length>=2&&tr.pct<-.25))add(1,{kind:'kcal',key:'kcal',title:'Eat about 100 calories more a day',why:'Your weight moved '+rate+(fast?(build?', and building needs a little more.':', faster than the plan.'):', and recovery is slipping.')+' More carbs around training help most.',apply:{add:100}});
   else if(slow){
    if(signs.length>=2)notes.push('Weight is flat ('+rate+'), and food stays the same until recovery is better.');
    else if(F.noCut)notes.push(F.noCut);
    else if(x.creatineSince&&gap(x.creatineSince,end)<28)notes.push('Weight is flat ('+rate+'). Creatine can add some water weight in the first weeks, so food stays the same for now.');
    else if(enough.length>=8&&avg>F.kcal+100)notes.push('Weight is flat ('+rate+'). Your logged days average about '+Math.round(avg/50)*50+' calories, above your '+F.kcal.toLocaleString('en-US')+' target, so the target stays. Getting closer to it comes first.');
    else if(enough.length>=8&&F.kcal-100<F.low)notes.push('Weight is flat ('+rate+'), and your calories are already as low as Era goes. More walking and patience from here, or ask a dietitian.');
    else if(enough.length>=8&&ok)add(1,{kind:'kcal',key:'kcal',title:'Eat about 100 calories less a day',why:'Your weight moved '+rate+' on '+enough.length+' logged days near your target. One small step, then two weeks to see.',apply:{add:-100}});
    else if(enough.length<8&&lose&&free('focus','food',6))add(5,{kind:'focus',key:'food',title:'Log your calories on 5 of the next 7 days',why:'Your weight is flat, and with '+enough.length+' of 14 days logged I can’t tell why. No food change until the log is fuller.',apply:{key:'food',need:5}});
   }
   if(lo>=4)notes.push('Several days show less than '+F.floor.toLocaleString('en-US')+' calories. If that was all you ate, eat more on those days. Too little food costs you strength.');
  }

  /* strength */
  if(on&&!light&&signs.length<2&&E.weekNo(a,from)>1){
   for(const id of ['curl','row','hammer','tricep','squat','hinge','split','crunch','facepull']){
    if(!free('lift',id,10))continue;
    const s=stall(x,id,end,from);if(!s)continue;
    const ex=E.EX[id],t=E.target(a,id,from,x.tests),n=t.name;
    if(s.type==='add')add(2,{kind:'lift',key:id,title:n+': try '+lb(s.w+s.add),why:'You had '+s.n+' clean sessions at '+lb(s.w)+'. If that jump isn’t on the rack, stay at '+lb(s.w)+' and add 2 reps.',apply:{kind:'add',add:s.add}});
    else if(s.type==='reps')add(2,{kind:'lift',key:id,title:n+': aim for 2 more reps a set',why:'The weight hasn’t moved in four sessions. A few more reps come first, then the weight.',apply:{kind:'reps',reps:s.reps}});
    else if(s.type==='alt')add(2,{kind:'lift',key:id,title:'Swap '+n.toLowerCase()+' for '+ex.alts[s.alt].name.toLowerCase(),why:'Four sessions with no step up. A new angle for four weeks, then back to '+n.toLowerCase()+'. Start light.',apply:{kind:'alt',alt:s.alt}});
    else add(4,{kind:'lift',key:id,title:'Back to '+ex.v[t.k].name.toLowerCase(),why:'Four weeks of '+ex.alts[s.alt].name.toLowerCase()+' are done. See what they did.',apply:{kind:'main'}});
    break; // one lift at a time, so elbows only take one change
   }
  }

  /* water: up by 10 oz once the goal is met, or down to a step that can be met */
  if(water.length>=3&&free('water',null,6)){
   const g=x.goals.water,top=Math.max(g,x.goals.waterTop||g);
   if(avgW>=g*.95&&g<top){const to=top-g<=14?top:g+10;add(3,{kind:'water',key:'water',title:'Water goal up to '+to+' oz',why:'You averaged '+Math.round(avgW)+' oz, so '+g+' is handled.'+(to<top?' Next steps lead to '+top+'.':' That is your full goal.'),apply:{to,was:g}})}
   else if(avgW<g*.85){const to=Math.max(40,Math.round(avgW/5)*5+10);if(to<g)add(3,{kind:'water',key:'water',title:'Water goal: '+to+' oz for now',why:'You average '+Math.round(avgW)+' oz. '+to+' is a step you can hit this week, on the way to '+top+'.',apply:{to,was:g}})}
  }

  /* climbing */
  const cm=climbMix(x,end);
  if(cm&&signs.length<2&&!light&&(a.mix?.main!==cm.mix.main||a.mix?.push!==cm.mix.push)&&free('climb',null,6))add(2.5,{kind:'climb',key:'climb',title:'Climb mostly '+cm.mix.main+', with 3 or 4 tries on '+cm.mix.push,why:'You sent '+cm.sent+' of '+cm.tried+' on '+cm.g+' in four weeks.'+(cm.mix.reach?' One or two tries on '+cm.mix.reach+' on a day your fingers feel fresh.':''),apply:{mix:cm.mix,was:a.mix||null}});

  /* protein and steps */
  const busy=c.focus&&f&&!f.hit&&!f.over;
  if(!busy&&protein.length>=4&&avgP<x.goals.protein*.85&&free('focus','proteinHit',6)){const short=Math.round((x.goals.protein-avgP)/5)*5;add(4,{kind:'focus',key:'proteinHit',title:'Hit '+x.goals.protein+' g of protein on 4 of the next 7 days',why:'You average '+Math.round(avgP)+' g, about '+short+' g short. '+(short<=35?'One shake or a big yogurt closes that.':'A shake plus one bigger protein meal closes that.'),apply:{key:'proteinHit',need:4}})}
  const took=full.filter(d=>x.creatine?.[d]).length;
  if(!busy&&x.creatineSince&&gap(x.creatineSince,end)>=7&&took<5&&free('focus','creatine',10))add(4.5,{kind:'focus',key:'creatine',title:'Creatine on 6 of the next 7 days',why:'You took it on '+took+' of the last 7. Keep it next to something you already do every morning.',apply:{key:'creatine',need:6}});
  if(x.creatineSince&&took>=6)good.push('Creatine on '+took+' of 7 days.');
  if(steps.length>=4&&free('steps',null,13)){
   const g=x.goals.steps;
   if(steps.filter(n=>n>=g).length>=4&&g<10000&&signs.length<2)add(6,{kind:'steps',key:'steps',title:'Step goal up to '+(g+500).toLocaleString('en-US'),why:'You hit '+g.toLocaleString('en-US')+' on '+steps.filter(n=>n>=g).length+' days.',apply:{to:g+500,was:g}});
   else if(avgS<g*.7){const to=Math.max(3000,Math.round((avgS+1000)/500)*500);if(to<g)add(6,{kind:'steps',key:'steps',title:'Step goal: '+to.toLocaleString('en-US')+' for now',why:'You average '+Math.round(avgS).toLocaleString('en-US')+'. This is the next step up from there.',apply:{to,was:g}})}
  }

  /* too little logged: one small logging goal instead of a guess */
  const gaps=[];
  if(on&&week.filter(d=>trained(x,d)).length<2&&week.filter(d=>E.active(a,d)&&code(d)!=='Sun').length>=3)gaps.push(['training',3,'Tap your sets as you go. That is what moves your weights up.']);
  if(water.length<3)gaps.push(['water',4,'One tap a glass on the Today card.']);
  if(protein.length<3)gaps.push(['protein',4,'Rough numbers are fine.']);
  if(steps.length<3)gaps.push(['steps',4,'Copy the number at bedtime.']);
  if(F&&!F.simple&&week.filter(d=>val(x.weights,d)).length<2)gaps.push(['weight',3,'First thing in the morning. The average is what counts, not one day.']);
  const thin=gaps.length>=3;
  if(gaps.length&&!busy){const g=gaps.find(z=>free('focus',z[0],3))||gaps[0];add(thin?.5:7,{kind:'focus',key:g[0],title:'Log '+COUNT[g[0]].name.toLowerCase()+' on '+g[1]+' of the next 7 days',why:(thin?'There isn’t enough logged yet to change anything fairly. ':'')+g[2],apply:{key:g[0],need:g[1]}})}

  pick.sort((p,q)=>p.p-q.p);
  const changes=[],area=h=>h.kind==='focus'?'focus':h.kind==='rest'?'lift':h.kind;
  for(const h of pick){
   if(changes.length>=(thin&&!changes.some(z=>z.kind==='rest')?1:MAX))break;
   if(changes.some(z=>area(z)===area(h)))continue;
   if(h.kind==='focus'&&busy)continue;
   delete h.p;h.id=end+'-'+h.kind+'-'+h.key;changes.push(h);
  }
  if(!good.length)good.push('You opened Era and looked. That is how every good week starts.');
  if(!changes.length)notes.push('Nothing needs changing. Keep going as you are.');
  return {d:end,good:good.slice(0,5),notes,changes};
 }

 /* ---------- check-in text ---------- built on the device, copied only on a tap. */
 function checkin(x,c,today){
  c=normalize(c);const a=x.athlete=E.normalize(x.athlete),week=span(today,7),out=[],sec=(k,name,on,lines)=>{lines=lines.filter(Boolean);if(lines.length)out.push({k,name,on,lines})};
  const avg=(l,n=0)=>l.length?mean(l).toFixed(n):null,num=n=>Number(n).toLocaleString('en-US'),on=E.active(a,today)||E.road.active(a,today);
  const tr=[];
  if(on){
   if(E.road.active(a,today))tr.push('Road to 5 · week '+E.day(a,today,x.tests).week);else tr.push('Plan week '+E.weekNo(a,today)+(E.isLight(E.weekNo(a,today))?' (light)':''));
   for(const d of week){
    const p=E.day(a,d,x.tests);if(!p)continue;if(p.rest){if(p.done)tr.push(p.code+': rested');continue}
    if(!trained(x,d))continue;
    if(p.road){tr.push(p.code+' '+d.slice(5)+': '+p.items.filter(i=>i.entry?.count).map(i=>i.name+' '+i.entry.count+'/'+i.n+(i.entry.feel?' '+i.entry.feel:'')).join('; '));continue}
    const ex=p.items.filter(i=>i.entry&&i.kind!=='task'&&(i.entry.on||(i.entry.sets||[]).some(Boolean))).map(i=>{
     const e=i.entry,s=(e.sets||[]).filter(Boolean),feel=e.feel==='pain'?' (hurt)':e.feel==='tough'?' (tough)':'';
     if(i.kind==='test')return i.name+' '+E.showBoss(E.BOSS[i.bossKey],e.v);
     if(i.kind==='mins')return i.name+' '+s[0]?.r+' min'+feel;if(i.kind==='stage')return 'Run + walk'+feel;
     const w=s.map(t=>Number(t.w)).filter(n=>n>0);return E.nameOf(i.id,e)+' '+s.map(t=>t.r).join('/')+(i.kind==='secs'?' sec':'')+(w.length?' at '+Math.max(...w)+' lb':'')+feel});
    tr.push(p.code+' '+d.slice(5)+', '+p.title+(p.short?' (short)':'')+': '+(ex.join('; ')||'done'));
   }
  }
  const lv=E.levels(a,x.tests);tr.push('Bests: '+['back','grip','engine'].map(k=>E.AREA[k].name.toLowerCase()+' '+E.show(k,lv[k].best)+' (level '+lv[k].level+')').join(', '));
  const gr=week.filter(d=>x.grindFull?.(d)).length;if(!E.road.active(a,today))tr.push('Daily Grind finished on '+gr+' of '+week.filter(d=>code(d)!=='Sun').length+' mornings');
  sec('training','Training',true,tr);
  const G=E.grades(a),cl=(a.climbs||[]).filter(k=>k?.d>=week[0]&&k.d<=today),r=E.round(a);
  sec('climbing','Climbing',true,[G.filter(g=>cl.some(k=>k.g===g)).map(g=>g+' '+cl.filter(k=>k.g===g&&k.s).length+' of '+cl.filter(k=>k.g===g).length+' sent').join(', '),r&&'Clearing '+r.g+': '+r.done+' of '+r.up]);
  const w=logged(week,d=>waterOn(x,d)),p=logged(week,d=>proteinOn(x,d)),k=logged(week,d=>kcalOn(x,d)),days=n=>' on '+n+' logged day'+(n===1?'':'s');
  sec('food','Food and water',true,[w.length&&'Water '+avg(w)+' oz a day, goal '+x.goals.water+days(w.length),p.length&&'Protein '+avg(p)+' g a day, goal '+x.goals.protein+days(p.length),k.length&&'Calories '+num(Math.round(mean(k)))+' a day'+(x.food?.kcal?', target '+num(x.food.kcal):'')+days(k.length)]);
  const st=logged(week,d=>val(x.steps,d)),sl=logged(week,d=>val(x.sleep,d)),en=logged(week,d=>val(x.energy,d));
  sec('recovery','Steps, sleep and energy',true,[st.length&&'Steps '+num(Math.round(mean(st)))+' a day'+days(st.length),sl.length&&'Sleep '+sleepText(mean(sl))+' a night'+days(sl.length),en.length&&'Energy low '+en.filter(n=>n===1).length+', ok '+en.filter(n=>n===2).length+', good '+en.filter(n=>n===3).length]);
  const t=trend(x,today);sec('weight','Weight',true,[t.now&&'7-day average '+t.now.toFixed(1)+' lb'+(t.pct!=null?', '+(t.perWeek>0?'+':'')+t.perWeek.toFixed(1)+' lb a week over two weeks':'')]);
  const last=c.reviews[c.reviews.length-1],fs=focusState(x,c.focus,today);
  sec('review','Last review',true,[last&&last.changes.map(h=>h.title+(h.undone?' (undone)':'')).join('; '),fs&&COUNT[c.focus.key].name+' goal: '+fs.have+' of '+fs.need+' days']);
  const nt=(x.custom||[]).filter(z=>z?.notes&&z.date>=week[0]&&z.date<=today).map(z=>z.date.slice(5)+': '+String(z.notes).replace(/\s+/g,' ').slice(0,200));
  sec('notes','My workout notes',false,nt);
  for(const e of x.extra||[])sec(e.k,e.name,e.on===true,e.lines);
  return out;
 }
 const checkinText=(parts,today)=>['Era check-in, last 7 days to '+today].concat(parts.filter(p=>p.on).flatMap(p=>['',p.name.toUpperCase(),...p.lines.map(l=>'- '+l)])).join('\n');
 return {sleepHours,sleepParts,sleepText,HOUR,SLOTS,MAX,slot,nextSlot,normalize,due,COUNT,focusState,trend,drained,stall,climbMix,review,checkin,checkinText,span,waterOn,proteinOn,kcalOn};
})();
if(typeof module!=='undefined')module.exports=EraCoach;
