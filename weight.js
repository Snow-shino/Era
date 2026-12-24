/* Era v1.18 — daily weigh-in with a chart: each day's weight plus the 7-day average.
   Weights live in storage.weights {YYYY-MM-DD: lb}. Day-to-day weight swings 1–3 lb from water and food,
   so the 7-day average is the number to watch. */
(function(){
 if(!storage.weights||typeof storage.weights!=='object'||Array.isArray(storage.weights))storage.weights={};
 const todayPanel=$('proteinSum').closest('section');
 const card=document.createElement('section');card.className='panel weightCard';card.id='weightCard';card.setAttribute('aria-labelledby','weightTitle');
 todayPanel.after(card);
 let range=30;
 const fmtD=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
 const entries=()=>Object.entries(storage.weights).map(([d,w])=>[d,Number(w)]).filter(([d,w])=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&w>0).sort((a,b)=>a[0]<b[0]?-1:1);
 const addDays=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return iso(x)};
 // trailing 7-day average for a date (entries from date-6 to date)
 function avg7(all,date){const from=addDays(date,-6);const xs=all.filter(([d])=>d>=from&&d<=date).map(x=>x[1]);return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null}
 function weekAvg(all,mondayIso){const end=addDays(mondayIso,6);const xs=all.filter(([d])=>d>=mondayIso&&d<=end).map(x=>x[1]);return xs.length?{avg:xs.reduce((a,b)=>a+b,0)/xs.length,n:xs.length}:null}
 function saveWeight(date,v){
  const n=Number(v);
  if(v===''||v==null){delete storage.weights[date]}
  else if(!Number.isFinite(n)||n<60||n>600){alert('Enter your weight in pounds (60–600).');return false}
  else storage.weights[date]=Math.round(n*10)/10;
  save();try{navigator.vibrate?.(12)}catch{}
  render();window.eraRenderPlan?.();if(typeof renderNutrition==='function')renderNutrition();
  return true;
 }
 window.eraLogWeight=()=>{const t=iso(new Date());const cur=storage.weights[t];const v=prompt('Today’s weight (lb). Weigh in the morning, after the bathroom, before food.',cur??(window.eraLatestWeight?.()||''));if(v===null)return;saveWeight(t,v.trim())};
 /* Projection: a straight-line fit of the last 21 days of weigh-ins (needs 5+ weigh-ins over 10+ days).
    Until then it uses your plan's pace from the goal weight. It's an estimate, not a promise:
    loss usually slows as you get lighter, so it is re-fitted every time you log. */
 function projection(all){
  if(storage.nutritionPlan?.mode==='simple'||!all.length)return null;
  const today=iso(new Date()),from=addDays(today,-20);
  const rec=all.filter(([d])=>d>=from);
  const t0=new Date(today+'T12:00:00');
  const dx=d=>Math.round((new Date(d+'T12:00:00')-t0)/864e5);
  let slope=null,source=null;
  if(rec.length>=5&&dx(rec[rec.length-1][0])-dx(rec[0][0])>=10){
   const xs=rec.map(([d])=>dx(d)),ys=rec.map(x=>x[1]),mx=xs.reduce((a,b)=>a+b)/xs.length,my=ys.reduce((a,b)=>a+b)/ys.length;
   let nu=0,den=0;xs.forEach((x,i)=>{nu+=(x-mx)*(ys[i]-my);den+=(x-mx)**2});
   slope=den?nu/den:0;source='trend';
  }else{const gp=window.eraGoalPace?.();if(gp)({slope,source}={slope:-gp.pace/7,source:'plan'})}
  if(slope==null)return null;
  const startW=avg7(all,today)??all[all.length-1][1];
  const goal=window.eraGoalWeight?.()||0;
  const goalDays=goal&&slope<0&&startW>goal?Math.ceil((startW-goal)/-slope):null;
  return {slope,source,startW,goal,goalDays,at:n=>startW+slope*n};
 }
 function chart(all){
  const today=iso(new Date()),start=addDays(today,-(range-1));
  const pts=all.filter(([d])=>d>=start);
  const W=340,H=170,L=34,R=8,T=10,B=22;
  const goal=window.eraGoalWeight?.()||0;
  const ahead=range===30?30:60,proj=projection(all);
  const days=[];for(let i=0;i<range+(proj?ahead:0);i++)days.push(addDays(start,i));
  const avgs=days.map(d=>[d,pts.some(([x])=>x<=d)||all.some(([x])=>x<=d&&x>=addDays(d,-6))?avg7(all,d):null]).filter(([,a])=>a!=null);
  const vals=[...pts.map(x=>x[1]),...avgs.map(x=>x[1])];if(proj){vals.push(proj.startW,proj.at(ahead))}
  if(goal&&vals.length&&goal>=Math.min(...vals)-6)vals.push(goal);
  let lo=Math.floor(Math.min(...vals)-1),hi=Math.ceil(Math.max(...vals)+1);if(hi-lo<4){lo-=2;hi+=2}
  const x=d=>L+(W-L-R)*(days.indexOf(d)/(days.length-1));
  const y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('class','weightChart');svg.setAttribute('role','img');
  const last=avgs[avgs.length-1];
  svg.setAttribute('aria-label',`Weight over the last ${range} days. ${pts.length} weigh-ins.${last?' 7-day average '+last[1].toFixed(1)+' lb.':''}`);
  const el=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;svg.append(e);return e};
  const step=Math.max(1,Math.ceil((hi-lo)/4));
  for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step){el('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),class:'grid'});el('text',{x:L-5,y:y(v)+3,class:'axis','text-anchor':'end'},String(v))}
  const lastI=days.length-1,todayI=range-1;
  for(const i of (proj?[0,todayI,lastI]:[0,Math.floor(lastI/2),lastI]))el('text',{x:x(days[i]),y:H-6,class:'axis','text-anchor':i===0?'start':i===lastI?'end':'middle'},proj&&i===todayI?'Today':fmtD(days[i]));
  if(proj){el('line',{x1:x(today),x2:x(today),y1:T,y2:H-B,class:'todayLine'});const endD=days[lastI];el('path',{d:'M'+x(today).toFixed(1)+' '+y(proj.startW).toFixed(1)+' L'+x(endD).toFixed(1)+' '+y(proj.at(ahead)).toFixed(1),class:'projLine'});el('circle',{cx:x(endD),cy:y(proj.at(ahead)),r:3.5,class:'projDot'});svg.dataset.proj='1'}
  if(goal&&goal>=lo&&goal<=hi){el('line',{x1:L,x2:W-R,y1:y(goal),y2:y(goal),class:'goalLine'});el('text',{x:W-R,y:y(goal)-4,class:'goalText','text-anchor':'end'},'Goal '+goal);svg.dataset.goal='1'}
  if(avgs.length>1)el('path',{d:avgs.map(([d,a],i)=>(i?'L':'M')+x(d).toFixed(1)+' '+y(a).toFixed(1)).join(' '),class:'avgLine'});
  for(const [d,w] of pts)el('circle',{cx:x(d),cy:y(w),r:3.2,class:'dayDot'});
  return svg;
 }
 function render(){
  const all=entries(),today=iso(new Date());
  card.replaceChildren();
  const head=make('div',{class:'heading'},card);
  make('h2',{id:'weightTitle',text:'Weight'},head);
  const toggle=make('div',{class:'logChips',role:'group','aria-label':'Chart range'},head);
  for(const n of [30,90]){const c=make('button',{class:'chip',type:'button','aria-pressed':String(range===n),text:n+' days'},toggle);c.onclick=()=>{range=n;render()}}
  // entry row
  const row=make('div',{class:'weighRow'},card);
  const dateIn=make('input',{type:'date',max:today,'aria-label':'Weigh-in date'},row);dateIn.value=today;
  const w=make('input',{type:'number',inputmode:'decimal',min:'60',max:'600',step:'0.1',placeholder:String(window.eraLatestWeight?.()||'lb'),'aria-label':'Body weight in pounds'},row);
  w.value=storage.weights[today]??'';
  dateIn.onchange=()=>{w.value=storage.weights[dateIn.value]??'';btn.textContent=storage.weights[dateIn.value]?'Update':'Save'};
  const btn=make('button',{class:'btn main small',type:'button',text:storage.weights[today]?'Update':'Save'},row);
  btn.onclick=()=>{if(w.value===''){if(storage.weights[dateIn.value]&&confirm('Remove the weigh-in for '+fmtD(dateIn.value)+'?'))saveWeight(dateIn.value,'');return}saveWeight(dateIn.value,w.value)};
  w.onkeydown=e=>{if(e.key==='Enter')btn.click()};
  if(!all.length){make('p',{class:'fine',text:'Weigh in each morning, after the bathroom and before food. Daily weight jumps around 1–3 lb from water and salt, so the 7-day average line is the one to watch.'},card);return}
  // summary numbers
  const now=avg7(all,today),prev=avg7(all,addDays(today,-7));
  const stats=make('div',{class:'stats planStats'},card);
  const stat=(label,val,sub,cls)=>{const d=make('div',{class:'stat'+(cls?' '+cls:'')},stats);make('small',{text:label},d);make('b',{text:val},d);make('small',{text:sub},d)};
  const latest=all[all.length-1];
  stat('LATEST',latest[1].toFixed(1),latest[0]===today?'today':fmtD(latest[0]));
  stat('7-DAY AVG',now!=null?now.toFixed(1):'—','lb');
  if(now!=null&&prev!=null){const ch=now-prev;stat('VS LAST WEEK',(ch>0?'+':'')+ch.toFixed(1),'lb',ch<0?'down':ch>0?'up':'')}
  else stat('VS LAST WEEK','—','needs 2 weeks');
  const svg=chart(all);card.append(svg);
  const legend=make('div',{class:'chartLegend','aria-hidden':'true'},card);
  make('span',{class:'lgDot',text:'Daily'},legend);make('span',{class:'lgLine',text:'7-day average'},legend);if(svg.dataset.proj)make('span',{class:'lgProj',text:'Estimate'},legend);if(svg.dataset.goal)make('span',{class:'lgGoal',text:'Goal'},legend);
  const pr=projection(all);
  if(pr){
   const ahead=range===30?30:60,perWk=pr.slope*7,end=pr.at(ahead);
   const box=make('div',{class:'projBox'},card);
   if(pr.slope>=-0.01){make('strong',{text:'Not trending down yet'},box);make('span',{class:'fine',text:'Your last 3 weeks are flat or up ('+(perWk>0?'+':'')+perWk.toFixed(1)+' lb/week). See Plan check in your nutrition plan.'},box)}
   else{
    make('strong',{text:'Estimate: ~'+end.toFixed(1)+' lb by '+fmtD(addDays(today,ahead))},box);
    make('span',{class:'fine',text:(pr.source==='trend'?'Losing about '+(-perWk).toFixed(1)+' lb/week based on your last 3 weeks.':'Using your plan pace ('+(-perWk).toFixed(1)+' lb/week) until you have 2 weeks of weigh-ins.')+(pr.goalDays?' At this pace you’d reach '+pr.goal+' lb around '+new Date(Date.now()+pr.goalDays*864e5).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})+'.':'')},box);
    if(-perWk>pr.startW*0.01)make('span',{class:'fine warnText',text:'That’s faster than 1% a week. Expect it to slow down, and keep protein high so you hold on to strength.'},box);
   }
  }
  // weekly averages, newest first
  const wk=make('div',{class:'weekAvgs'},card);make('div',{class:'logLabel',text:'WEEKLY AVERAGES'},wk);
  const mon=iso(monday(new Date()));let prevAvg=null;const rows=[];
  for(let i=5;i>=0;i--){const m=addDays(mon,-7*i),a=weekAvg(all,m);if(!a)continue;rows.push([m,a,prevAvg!=null?a.avg-prevAvg:null]);prevAvg=a.avg}
  for(const [m,a,ch] of rows.reverse()){
   const r=make('div',{class:'weekAvgRow'},wk);
   make('span',{text:(m===mon?'This week':'Week of '+fmtD(m))},r);
   make('strong',{text:a.avg.toFixed(1)+' lb'},r);
   make('span',{class:'fine',text:a.n+' weigh-in'+(a.n===1?'':'s')+(ch!=null?' · '+(ch>0?'+':'')+ch.toFixed(1):'')},r);
  }
 }
 // keep in sync with imports / other screens
 const baseNutrition=renderNutrition;
 renderNutrition=function(){baseNutrition.apply(this,arguments);if(!card.contains(document.activeElement))render()};
 render();
})();
