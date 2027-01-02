// Optional presentation for Road to 5. No plan writes, XP or independent completion log.
const EraGhostStep=(()=>{
 const arcs=[
  ['Hunter Exam','Pace','ff8746','753337'],
  ['Testing Gate','Strength','c4a4ff','443475'],
  ['Heavens Arena','Control','ffcb67','955635'],
  ['Yorknew City','Stealth','ff809d','683455'],
  ['Greed Island','Precision','77ecd3','16697a'],
  ['Chimera Ant','Reaction','a4b7ff','3e47a0'],
  ['Chairman Election','Flow','d5f27b','496942']
 ];
 // Each day has one coaching lens, not a second workout. Never prescribe a
 // movement just because the calendar changed: use only today's actual steps.
 const drills=[
  // Run, power, wall, strength
  ['Keep enough breath for a full sentence.','Freeze for 2 seconds after each squat.','Look at your toe until it lands.','Use your legs to keep pulls smooth.'],
  ['Keep your last jog as easy as your first.','Quiet feet. Stop without wobbling.','Pick 3 footholds. Touch each once.','Same pull setup. Compare the support.'],
  ['Short, quiet strides. Keep hands relaxed.','Stand tall. Let your feet take the load.','Stand on the foothold before reaching.','Keep curls slow on the way down.'],
  ['Easy pace. Give your legs a break.','Move slowly. No extra weight.','Pick the way down before climbing.','Leave a few clean reps in the tank.'],
  ['Relax your shoulders every time you turn.','Breathe out as you press. Ribs down.','Shift your hips over your foot.','Lower under control. No swinging.'],
  ['Check your breath halfway through.','Steady hips on both sides.','Push through the toes. Relax your grip.','Pull without kicking. Stop before strain.'],
  ['Listen for even, quiet footsteps.','Hold the finish. No second step.','Memorize 3 moves. Match them silently.','Stay still as you lower each rep.'],
  ['Let your feet sound softer, not faster.','Balance first. Keep both feet low.','Plan your exit. Downclimb silently.','Easy reps only. No grinding.'],
  ['Find a rhythm you could keep chatting in.','Keep your eyes on a single target.','Pick the landing spot before you move.','Match your first and last reps.'],
  ['Loosen your hands and keep a steady pace.','Aim first. Freeze on the finish.','Quiet toe. Smooth reach. Downclimb.','Control the last inch of each rep.'],
  ['Keep your speed steady on flat ground.','Quick decision. Quiet stop.','Spot the next hold before moving.','Move smoothly without rushing.'],
  ['Walk whenever you want. No pace test.','Go slow. Feet stay grounded.','Use easy holds. Finish fresh.','Keep plenty in reserve.'],
  ['Repeat your first route. Compare effort.','Six steady stops beat six fast ones.','Choose 3 footholds. Pause 2s on each.','Compare with week 1. Never force a rep.']
 ];
 const secondRun=[
  'Can you talk as easily at the end?', 'Match Saturday’s effort, not its speed.',
  'Keep shoulders level as your arms swing.', 'Stay light. Don’t chase a faster pace.',
  'Unclench your hands on each turn.', 'Keep your torso tall and breathe easily.',
  'Light steps, even rhythm.', 'Let this be your easiest loop.',
  'Keep your eyes ahead, not on the clock.', 'Finish with energy left.',
  'Easy pace. Stay relaxed around turns.', 'No sprints. Walk whenever needed.',
  'Log easy running minutes, not top speed.'
 ];
 const tags=['The tunnel','Badge hunt','Gate keeper','Light week','Ten','Tension','Shadow trail','Quiet exit','Razor','Three cards','Godspeed','Reset','Ghost Step'];
 function mission(p){
  if(!p?.road||p.outside||!Number.isInteger(p.week)||p.week<1||p.week>13)return null;
  const arc=Math.floor((p.week-1)/2),[name,skill,tint,sky]=arcs[arc];
  const result={arc,name,skill,color:'#'+tint,sky:'#'+sky,tag:tags[p.week-1]};
  if(p.rest){
   const hold=p.paused||p.title==='Recovery day';
   return {...result,hold,tag:hold?'Recovery':'Rest day',hint:hold?'Rest now. Follow the recovery steps below.':p.done?'Recovery logged.':p.day===9?'Sports class? Make it your only activity.':p.day%7===6?'Optional gentle mobility.':'No workout today.'};
  }
  const next=p.done?null:p.items.find(x=>!x.done);
  const col=['run','power','wall','strength'].indexOf(p.kind);
  const hint=p.done?'Session logged. Time to recover.':
   p.check&&!p.eligible?'Compare assistance. No max test.':
   p.kind==='run'&&p.day%7===4?secondRun[p.week-1]:drills[p.week-1][col];
  // The existing engine clamps grip to level zero on a cautious return.
  const canCue=!p.done&&!p.light&&p.kind==='power'&&p.items.some(x=>x.id==='grip'&&x.cap>0);
  let option;
  if(canCue&&p.week===3&&p.items.some(x=>x.id==='grip'&&!x.entry?.count))
   option='Only if fresh: swap grip work for a walk with two light bottles. 2 × 15 sec, 90 sec rest. Leave the grip sets unchecked.';
  if(canCue&&p.week===9&&!p.items[0].done)
   option='During 2 minutes of warm-up, march and toss a rolled sock hand to hand. Aim for 10 catches.';
  if(canCue&&[11,13].includes(p.week)&&p.items.some(x=>x.id==='spring'&&!x.entry?.count))
   option='Instead of spring work: pick left or right, step and freeze for 2 sec. 2 × 3, rest 90 sec. No jumping. Leave the spring sets unchecked.';
  return {...result,hint,option,next};
 }
 // A short, optional, untimed visual memory drill, different each program day.
 function pattern(day){
  const size=3+Math.floor((day-1)/35);
  // Odd stride walks the entire power-of-four space without repeating.
  let seed=(((day-1)%35)*29+11)%(4**size);
  return Array.from({length:size},()=>{const symbol=seed%4;seed>>=2;return symbol});
 }
 return {arcs,mission,pattern};
})();
if(typeof module!=='undefined')module.exports=EraGhostStep;
if(typeof window!=='undefined')(function(){
 const {arcs,mission,pattern}=EraGhostStep;
 const KEY='era.ghost-step.visual.v1';
 let on=true,mapOpen=false,baseOpen=false;
 try{on=localStorage.getItem(KEY)!=='off'}catch{}
 const el=(p,cls,text,tag='div')=>make(tag,{class:cls,...(text==null?{}:{text})},p);
 const btn=(p,cls,text,fn,aria)=>{
  const b=make('button',{type:'button',class:cls,text,...(aria?{'aria-label':aria}:{})},p);
  b.onclick=fn;return b;
 };
 const ico=(p,html)=>{const g=make('span',{class:'gsIcon','aria-hidden':'true'},p);g.innerHTML=html;return g};
 const pad=n=>String(n).padStart(2,'0');
 const drawn={};
 // Ink landscape plates. Only numeric drawing coordinates and static palette
 // constants go into the SVGs; labels and saved log values always use textContent.
 function panorama(n){
  if(drawn[n])return drawn[n];
  const tint='#'+arcs[n][2],sky='#'+arcs[n][3],ink='#0a1520';
  const hill=(d,fill)=>'<path fill="'+fill+'" d="'+d+'V120H0Z"/>';
  const tower=(x,y,h,w)=>'<path d="M'+x+' '+y+'v-'+h+'h'+w+'v'+h+'z"/>';
  const fir=(x,y,k)=>'<path transform="translate('+x+' '+y+') scale('+k+')" d="M0 0l-6 13h3l-6 10h5l-8 13H12L4 23h5L3 13h3Z"/>';
  const times=(num,fn)=>Array.from({length:num},(_,i)=>fn(i)).join('');
  let art='';
  switch(n){
   case 0: // A stair trail through the cedars.
    art=hill('M0 95L82 63 121 81 200 50 246 83 289 60 306 72 331 50 370 92 420 69','#293342')+
     '<path fill="'+tint+'" d="M155 68L200 50 222 66 201 58 190 66 193 57Z"/>'+
     hill('M0 56L74 78 120 62 210 98 270 107 324 85 375 57 420 45',ink)+
     '<path fill="'+tint+'" d="M204 120L325 84 341 84 267 120Z"/>'+
     times(9,i=>'<path d="M218 '+(88+3*i+i*i/8)+'h126" stroke="'+ink+'" stroke-width="'+(1+i*.17)+'"/>')+
     times(18,i=>fir(345+i*5,67-i*2-(i*11%15),.62+(i%5)*.13))+
     times(9,i=>fir(185+10*i,68+i*3-(i*5%12),.96-i*.05));
    break;
   case 1:
    art='<path d="M165 116V77L252 56V32L312 14 372 32V56L420 67V120H165Z"/><path d="M265 112V45L312 30 359 45V112M312 30V113M252 57L372 57M275 98L305 68M319 68L350 98" stroke="'+tint+'" stroke-width="2" fill="none"/><path d="M303 60L312 50 321 60 312 70Z" fill="'+tint+'"/>';
    break;
   case 2:
    art=tower(306,100,84,6)+times(6,i=>'<path d="M'+(296-6*i)+' '+(26+i*13)+'h'+(26+12*i)+'l-5 9h-'+(16+12*i)+'Z"/>')+times(5,i=>tower(218+39*i,116,18+(i*23)%46,19));
    break;
   case 3:
    art=times(14,i=>tower(182+i*18,112,22+(i*31)%64,17))+tower(310,85,70,4)+times(30,i=>'<rect fill="'+tint+'" x="'+(223+(i*37)%190)+'" y="'+(81+(i*17)%24)+'" width="3" height="2"/>');
    break;
   case 4:
    art='<path d="M170 110Q226 99 268 80L290 61 302 69 332 43 361 78 393 88 420 95V120H170Z"/>'+times(13,i=>fir(270+8*i,57+Math.abs(7-i)*3,.55+i%3*.2))+
     times(7,i=>'<path stroke="'+tint+'" opacity=".6" d="M'+(244+i*57%95)+' '+(93+3*i)+'h'+(60-i*6)+'"/>');
    break;
   case 5:
    art='<path d="M322 0L260 57 298 50 262 108 346 35 310 39 350 0Z" fill="#f2fcff"/>'+hill('M0 75L122 79 185 65 210 80 251 77 284 91 343 76 360 81 405 47 420 38',ink);
    break;
   case 6:
    art='<path d="M282 104Q314 86 304 62L281 52 309 56 319 26 320 56 348 43 323 67Q319 97 340 111Z"/>'+
     times(14,i=>'<circle cx="'+(312+41*Math.sin(i*2.1))+'" cy="'+(44+14*Math.cos(i*1.4))+'" r="'+(12+i%6)+'"/>');
  }
  return (drawn[n]='<svg width="420" height="120" viewBox="0 0 420 120" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><rect width="420" height="120" fill="'+sky+'"/>'+
   times(38,i=>'<circle fill="#fff" opacity=".55" cx="'+(i*137%420)+'" cy="'+(i*49%74)+'" r="'+(.46+i%3*.31)+'"/>')+
   (n===5?'':'<circle cx="308" cy="59" r="39" fill="'+tint+'"/>')+
   '<g fill="'+ink+'">'+art+'</g></svg>');
 }
 const icons=['<path d="M12 3l10 18H2Z"/>','<circle cx="12" cy="12" r="9"/>','<path d="M12 1l10 11-10 11L2 12Z"/>','<path d="M3 12h18M12 3v18"/>']
  .map(h=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none">'+h+'</svg>');
 const names=['Triangle','Circle','Diamond','Plus'];
 function memory(parent,day){
  const fold=el(parent,'gsMemory',null,'details');
  const label=el(fold,'gsLink','Focus drill','summary');
  const token=el(label,'gsToken',null,'span');
  icons.slice(0,3).forEach(shape=>ico(token,shape));
  const box=el(fold,'gsMini'),prompt=el(box,'gsHint');
  const steps=pattern(day);let next=0;
  prompt.setAttribute('aria-live','polite');
  const symbols=el(box,'gsShapes'),keys=el(box,'gsKeys');
  function deal(){
   next=0;symbols.replaceChildren();keys.replaceChildren();
   prompt.textContent='Remember the order, left to right.';
   for(const n of steps){
    const s=el(symbols,'gsFace');ico(s,icons[n]);s.setAttribute('role','img');s.setAttribute('aria-label',names[n]);
   }
   btn(keys,'gsPlay','Hide & try',()=>{
    keys.replaceChildren();symbols.replaceChildren();prompt.textContent='Tap the shapes in order.';
    for(const _ of steps)el(symbols,'gsFace','·');
    icons.forEach((icon,i)=>{
     const b=btn(keys,'gsKey','',()=>{
      if(i!==steps[next]){
       prompt.textContent='Try that pattern again.';keys.replaceChildren();btn(keys,'gsPlay','Reveal',deal);return;
      }
      const cell=symbols.children[next++];cell.textContent='';ico(cell,icon);
      if(next===steps.length){
       prompt.textContent='Pattern clear ✓';keys.replaceChildren();btn(keys,'gsPlay','Replay',deal);
      }else prompt.textContent=next+' / '+steps.length+' correct';
     },names[i]);ico(b,icon)
    });
   });
  }
  deal();
 }
 function toggle(root,redraw){
  const b=btn(root,'gsSwitch','Ghost Step',()=>{
   const date=document.querySelector('#road5 .rfStart input')?.value;
   on=!on;mapOpen=baseOpen=false;
   try{localStorage.setItem(KEY,on?'on':'off')}catch{}
   redraw();
   const input=document.querySelector('#road5 .rfStart input');
   if(input&&date)input.value=date;
   const current=document.querySelector('#road5 .gsSwitch');
   current?.focus({preventScroll:true});current?.scrollIntoView({block:'nearest'});
  },'Ghost Step');
  b.setAttribute('role','switch');b.setAttribute('aria-checked',String(on));el(b,'gsTrack');
 }
 function cue(root,m){
  const row=el(root,'gsCue');el(row,'gsTag',m.tag);el(row,'gsHint',m.hint);
  if(m.option){
   const alt=el(root,'gsAlt',null,'details');
   el(alt,'gsLink','Optional skill swap','summary');el(alt,'gsHint',m.option);
  }
 }
 function decorate(banner,p,{show,today,label,refresh,art,start}){
  const m=mission(p);
  if(!m||p.date<today)return;
  if(!on){const slot=el(banner,'gsDisabled');banner.prepend(slot);toggle(slot,refresh);return}
  const original=Array.from(banner.children),strip=banner.querySelector('.rfStrip');
  const box=el(banner,'gsCard');box.style.setProperty('--gs',m.color);
  const hero=el(box,'gsHero');hero.innerHTML=panorama(m.arc);
  const nav=el(hero,'gsTop');toggle(nav,refresh);
  const mapBtn=btn(nav,'gsMapBtn','Arc '+(m.arc+1)+' / 7  ⌄',()=>{mapOpen=!mapOpen;map.hidden=!mapOpen;mapBtn.setAttribute('aria-expanded',String(mapOpen))},'Show all seven arcs');
  mapBtn.setAttribute('aria-expanded',String(mapOpen));
  el(hero,'gsArc',m.name);el(hero,'gsMeta',(p.date>today?'STARTS '+label(p.date).toUpperCase():'WEEK '+pad(p.week))+'  /  DAY '+pad(p.day)+(p.light?'  /  LIGHT':''));
  const marks=el(hero,'gsRoute');arcs.forEach((a,i)=>el(marks,i===m.arc?'here':i<m.arc?'before':'',null,'i'));
  const map=el(box,'gsMap');map.hidden=!mapOpen;
  arcs.forEach(([name,skill,tint],i)=>{
   const d=EraAthlete.addDays(start,14*i);
   const b=btn(map,'gsMapItem','',()=>{mapOpen=false;show(d)},'Open '+name+' · '+label(d));
   el(b,'gsThumb').innerHTML=panorama(i);
   const copy=el(b,'');el(copy,'gsTag',name);el(copy,'gsMiniText',skill+' · '+label(d));
   el(b,'gsMeta',i===6?'W13':'W'+(i*2+1)+'–'+(i*2+2));
   if(i===m.arc)b.setAttribute('aria-current','step');
  });
  const future=p.date>today,task=el(box,'gsTask');
  const head=el(task,'gsTitleRow');
  el(head,'gsTitle',p.title,'h2');
  if(p.done||!p.rest)el(head,'gsTime',p.done?'Done ✓':p.minutes+' min');
  if(p.rest&&!m.hold&&!p.done){
   const rest=el(task,'gsRest');
   ico(rest,'<svg viewBox="0 0 64 64" fill="currentColor"><path d="M41 5A26 26 0 1 0 59 42 25 25 0 0 1 41 5"/><path d="M48 8l2 7 7 2-7 2-2 7-2-7-7-2 7-2M30 30l2 4 4 2-4 1-2 5-1-5-5-1 5-2"/></svg>');
   el(rest,'gsDose',m.hint);
  }
  if(!p.rest&&!p.done){
   const path=el(task,'gsPath'),idx=p.items.indexOf(m.next);
   const startAt=Math.max(0,Math.min(p.items.length-3,idx));
   for(const it of p.items.slice(startAt,startAt+3)){
    const b=btn(path,'gsTile'+(it===m.next?' gsNow':''),'',()=>open(it),it.name+' · '+it.dose+(it.done?' · Complete':''));
    art(b,it);
    el(b,'gsTiny',it.done?'✓ Done':({warm:'Warm-up',walk:'Walk',cool:'Cool down',run:EraRoad.runSeconds[it.level]?.[1]?'Jog / walk':'Easy jog',prep:'Prep',slab:'Quiet feet',steep:'Tension',mobility:'Mobility',calf:'Calves'}[it.id]||it.name));
    el(b,'gsDose',it.id==='warm'?it.dose.split(' · ')[0]:it.dose);
   }
  }
  if(p.target&&!future){
   const t=p.target;
   const score=el(task,'gsChallenge',null,'details');
   const summary=el(score,'gsChallengeLine',null,'summary');
   el(summary,'gsAim','TARGET','span');
   el(summary,'gsGoalName',t.name,'span');
   el(summary,'gsGoalValue',t.goal+'  ⌄','span');
   el(score,'gsHint',t.tip);
   if(m.option)el(score,'gsHint',m.option);
  }else if(!p.rest||m.hold||p.done)cue(task,m);
  function open(item){
   show(p.date);
   if(!item)return;
   const block=document.querySelector('.rfSession [data-move="'+item.id+'"]');
   block?.scrollIntoView({block:'start'});
  }
  const action=future?'Preview':p.done?'Review':p.rest?'Open recovery':p.count?'Continue':'Start';
  const main=btn(task,'gsOpen',action+(m.next&&!future?' · '+(m.next.id==='warm'?'Warm-up':m.next.name):'')+'   →',()=>open(!future&&p.count?m.next:null));
  if(!p.rest)el(main,'gsCount',p.count+'/'+p.total,'span');
  if(strip)box.append(strip);
  const foot=el(box,'gsFoot');
  if(!m.hold)memory(foot,p.day);
  const add=banner.querySelector('.rfExtra');
  if(add)foot.append(add);
  const base=el(box,'gsOriginal',null,'details');
  base.open=baseOpen;base.ontoggle=()=>{if(base.isConnected)baseOpen=base.open};
  el(base,'gsLink','Road to 5  ·  Progress & settings','summary');
  for(const x of original)if(x!==strip&&x!==add)base.append(x);
 }
 function ribbon(place,p,art){
  const m=mission(p);if(!on||!m)return;
  const banner=el(place,'gsRibbon');banner.style.setProperty('--gs',m.color);
  el(banner,'gsScene').innerHTML=panorama(m.arc);
  const overlay=el(banner,'gsMiniTitle');el(overlay,'gsMeta','GHOST STEP   /   '+pad(m.arc+1));el(overlay,'gsHeading',m.name);
  if(!p.rest)cue(place,m);
  if(p.rest)return;
  const group=el(place,'gsJump');group.style.setProperty('--gs',m.color);group.setAttribute('role','group');group.setAttribute('aria-label','Jump to a movement');
  for(const item of p.items){
   const b=btn(group,'gsMove'+(item===m.next?' gsNow':''),'',()=>{
    place.querySelector('[data-move="'+item.id+'"]')?.scrollIntoView({block:'start'});
   },item.name+' · '+item.dose+(item.done?' · Complete':''));
   b.title=item.name;art(b,item);if(item.done)el(b,'gsTick','✓');
  }
 }
 function teaser(banner,refresh){
  const teaser=el(banner,on?'gsTease':'gsDisabled');banner.prepend(teaser);
  if(on){
   teaser.style.setProperty('--gs','#ff8746');
   teaser.innerHTML=panorama(0);
  }
  toggle(teaser,refresh);
  if(on)el(teaser,'gsHeading','7 arcs · 91 days');
 }
 window.EraGhostView={decorate,ribbon,teaser,enabled:()=>on};
})();
