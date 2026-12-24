// Run with: node --test tests/monthly-reset.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const app=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(app,'reset.js'),'utf8');

class Element {
 constructor(tag,attrs={}){
  this.tag=tag;this.attrs=attrs;this.children=[];this.listeners={};this.textContent=attrs.text||'';
  this.style={};this.checked=false;this.value='';this.hidden=false;this.disabled=false;
  this.validity={badInput:false,valid:true};
 }
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 addEventListener(type,fn){this.listeners[type]=fn}
 emit(type){this.listeners[type]?.();this['on'+type]?.()}
 querySelector(selector){return this.find(x=>selector==='.'+x.attrs.class)[0]}
 find(fn){return this.children.flatMap(c=>[...(fn(c)?[c]:[]),...c.find(fn)])}
}
function fixture(storage={}){
 const root=new Element('section'),nutrition=new Element('div'),hero=new Element('div',{class:'nutritionhero'});
 nutrition.append(hero);
 const all={resetPage:root,nutritionView:nutrition,nutritionTab:new Element('button')};
 all.nutritionTab.click=()=>{};
 let saves=0,opened=null,planRenders=0;
 class FixedDate extends Date{constructor(...args){super(...(args.length?args:['2026-12-23T12:00:00']))}}
 const sandbox={
  window:{eraRenderPlan:()=>planRenders++},storage,Date:FixedDate,Intl,
  $:id=>all[id],iso:d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),
  make:(tag,attrs,parent)=>{const n=new Element(tag,attrs);parent?.append(n);return n},
  save:()=>saves++,toggleDrawer:()=>{},switchDrawerPage:name=>opened=name,renderNutrition:()=>{}
 };
 vm.runInNewContext(source,sandbox);
 sandbox.window.eraRenderReset();
 const find=(cls)=>root.find(n=>n.attrs.class===cls);
 const buttons=()=>root.find(n=>n.tag==='button');
 const action=(label)=>buttons().find(x=>x.attrs.text===label||x.attrs['aria-label']===label);
 const budget=(i)=>find('resetBudgetRow')[i];
 const field=(i,j)=>budget(i).find(x=>x.tag==='input')[j];
 const status=i=>budget(i).find(n=>n.attrs.class==='resetStatus')[0].textContent;
 const labelInput=name=>root.find(n=>n.tag==='label'&&n.find(x=>x.textContent===name).length>0)[0].find(n=>n.tag==='input')[0];
 const fill=(element,value,valid=true)=>{element.value=value;element.validity.valid=valid;element.emit('input');element.emit('change')};
 return {root,storage,find,action,field,status,labelInput,fill,hero,window:sandbox.window,
  get saves(){return saves},get opened(){return opened},get planRenders(){return planRenders}};
}
test('limits start unset; cents, zero limits and invalid edits are handled',()=>{
 const a=fixture();assert.equal(a.storage.resetPlanner.selectedMonth,'2027-01');
 assert.equal(a.field(0,0).value,'');assert.match(a.status(0),/Set a weekly limit/);
 a.fill(a.field(0,0),'70');a.fill(a.field(0,1),'25.50');assert.match(a.status(0),/\$44\.50 remaining/);
 a.fill(a.field(1,0),'0');a.fill(a.field(1,1),'4');assert.match(a.status(1),/\$4\.00 above/);
 a.fill(a.field(0,0),'-5',false);assert.equal(a.field(0,0).value,'70.00');
 a.fill(a.field(0,1),'');assert.match(a.status(0),/enter spent/);assert.ok(a.saves>0);
});
test('weekly totals and shopping checks do not leak between weeks; last week prorates',()=>{
 const a=fixture();a.fill(a.field(0,0),'70');a.fill(a.field(0,1),'25.50');
 const milk=a.labelInput('Milk');milk.checked=true;milk.emit('change');
 a.action('Next reset week').onclick();assert.equal(a.field(0,0).value,'70.00');
 assert.equal(a.field(0,1).value,'');assert.equal(a.labelInput('Milk').checked,false);
 for(let i=0;i<3;i++)a.action('Next reset week').onclick();
 assert.match(a.status(0),/\$30\.00/);assert.equal(a.action('Next reset week').disabled,true);
 for(let i=0;i<4;i++)a.action('Previous reset week').onclick();
 assert.equal(a.labelInput('Milk').checked,true);assert.equal(a.field(0,1).value,'25.50');
 const b=fixture(JSON.parse(JSON.stringify(a.storage)));
 assert.equal(b.labelInput('Milk').checked,true);assert.equal(b.field(0,1).value,'25.50');
 const picker=b.root.find(n=>n.attrs.type==='month')[0];picker.value='2027-02';picker.emit('change');
 assert.equal(b.field(0,0).value,'');
 const picker2=b.root.find(n=>n.attrs.type==='month')[0];picker2.value='2027-01';picker2.emit('change');
 assert.equal(b.field(0,0).value,'70.00');assert.equal(b.labelInput('Milk').checked,true);
});
test('simple nutrition mode is opt-in and leaves existing plan settings intact',()=>{
 const a=fixture({nutritionPlan:{goal:'maintain',proteinGoal:120}});
 assert.equal(a.storage.nutritionPlan.mode,undefined);
 a.action('Use simple nutrition plan').onclick();
 assert.equal(a.storage.nutritionPlan.mode,'simple');assert.equal(a.storage.nutritionPlan.goal,'maintain');
 assert.equal(a.storage.nutritionPlan.proteinGoal,120);assert.equal(a.planRenders,1);
 assert.equal(a.action('Simple nutrition plan is active').disabled,true);
 a.hero.find(n=>n.tag==='button')[0].onclick();assert.equal(a.opened,'reset');
});
test('savings are editable and not inferred from limits',()=>{
 const a=fixture();
 a.fill(a.labelInput('Monthly savings goal ($)'),'200');
 a.fill(a.labelInput('Actually saved ($)'),'60.25');
 assert.ok(a.find('resetStatus').some(n=>n.textContent.includes('$139.75 to your goal')));
});
test('integration: navigation, versioned backups, older-backup compatibility and offline assets',()=>{
 const index=fs.readFileSync(path.join(app,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(app,'sw.js'),'utf8');
 const nutrition=fs.readFileSync(path.join(app,'nutrition.js'),'utf8');
 const weight=fs.readFileSync(path.join(app,'weight.js'),'utf8');
 assert.match(index,/id="resetNav"/);assert.match(index,/id="resetPage"/);
 assert.match(index,/if\(name==='reset'\)window\.eraRenderReset\?\.\(\)/);
 assert.match(index,/version:4,resetPlanner:storage\.resetPlanner/);
 assert.match(index,/obj\.resetPlanner:storage\.resetPlanner/);
 assert.match(index,/src="\.\/reset\.js"/);assert.match(sw,/'\.\/reset\.js','\.\/reset\.css'/);
 assert.match(nutrition,/if\(p\.mode==='simple'\|\|!lb\)return null/);
 assert.match(weight,/storage\.nutritionPlan\?\.mode==='simple'\|\|!all\.length/);
});
