// An ERA review link can open a second tab. Keep the last shared snapshot separate
// from this tab's live objects. UI callbacks hold references into these objects.
const EraTabStore=(()=>{
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const equal=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
 const value=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
 class Conflict extends Error{}
 function merge(base,here,disk){
  if(equal(here,base))return disk;
  if(equal(disk,base)||equal(here,disk))return here;
  // Dictionaries can contain independent edits to different dates, exercises
  // or fields. Lists have no common identity scheme: never splice by index.
  if((base===undefined||record(base))&&record(here)&&record(disk)){
   const pairs=[];
   for(const k of new Set([...Object.keys(here),...Object.keys(disk)])){
    const v=merge(value(base||{},k),value(here,k),value(disk,k));
    if(v!==undefined)pairs.push([k,v]);
   }
   return Object.fromEntries(pairs);
  }
  throw new Conflict('Both tabs edited the same value. Reload before trying again.');
 }
 function apply(target,next){
  for(const k of Object.keys(target))if(!Object.prototype.hasOwnProperty.call(next,k))delete target[k];
  for(const [k,v] of Object.entries(next)){
   const current=value(target,k);
   if(equal(current,v))continue;
   if(record(current)&&record(v))apply(current,v);
   else Object.defineProperty(target,k,{value:v,configurable:true,writable:true,enumerable:true});
  }
 }
 function create(key,read,write){
  let baseline;
  function parse(raw){
   const o=JSON.parse(raw===null?'{}':raw);
   if(!record(o))throw new Conflict('Invalid data. Check the current tab before saving.');
   return o;
  }
  function load(){const raw=read(key),data=parse(raw);baseline=raw;return data}
  function refresh(current,persist=false){
   const raw=read(key);
   if(baseline===undefined||raw===null&&baseline!==null)throw new Conflict('Storage changed or was unavailable. Reload this tab.');
   const stale=raw!==baseline;
   if(!persist&&!stale)return false;
   const local=JSON.stringify(current);
   const next=stale?merge(parse(baseline),parse(local),parse(raw)):null;
   const result=stale?JSON.stringify(next):local;
   if(persist&&result!==raw){
    if(read(key)!==raw)throw new Conflict('Another tab just saved. Reload before trying again.');
    write(key,result);
    if(read(key)!==result)throw new Conflict('Save not confirmed. Reload to check the latest log.');
   }
   if(stale)apply(current,next);
   baseline=persist?result:raw;
   return stale;
  }
  return {load,refresh,adopt:raw=>{baseline=raw},current:()=>baseline===read(key)};
 }
 return {merge,create,Conflict};
})();
if(typeof module!=='undefined')module.exports=EraTabStore;
