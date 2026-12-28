const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('hobbies.html');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const model=vm.runInNewContext(script.split('let state;')[0]+';({groups,links,videos,milestones,taskKeys,clean})');
test('workshop script parses and provides unique durable task ids',()=>{
  assert.doesNotThrow(()=>new vm.Script(script));
  assert.equal(model.taskKeys.size,model.groups.reduce((n,g)=>n+g.items.length,0));
  assert.equal(model.groups.length,6);
  assert.equal(model.groups[0].items.length,17);
  assert.equal(model.groups[0].items[10],'Gloss clay varnish');
  assert.equal(model.groups[4].items[4],'Make interchangeable eyelid pairs');
  assert.ok(model.taskKeys.has('wizard-12'));
});
test('workshop backup validation preserves known data only',()=>{
  const raw={version:1,checks:{'michaels-0':true,'amazon-0':false,'bogus-1':true,'moth-1':'yes'},approvals:{0:'Approved',1:'Bogus'},notes:'test'};
  const clean=model.clean(raw);
  assert.equal(clean.checks['michaels-0'],true);
  assert.equal(clean.checks['moth-1'],undefined);
  assert.equal(clean.checks['bogus-1'],undefined);
  assert.equal(clean.approvals[0],'Approved');
  assert.equal(clean.approvals[1],undefined);
  assert.equal(clean.notes,'test');
  assert.equal(model.clean(null).notes,'');
});
test('tutorial and shopping links use HTTPS; four vetted videos',()=>{
  assert.equal(model.videos.length,4);
  for(const item of [...model.links,...model.videos])assert.match(item[1],/^https:\/\//);
  assert.match(html,/era\.hobbyworkshop\.v1/);
});
test('workshop accessible in native tab and web menu, bundled for offline use',()=>{
  assert.match(read('index.html'),/id="hobbiesNav"/);
  assert.match(read('sw.js'),/'\.\/hobbies\.html'/);
  const java=read('android/app/src/main/java/com/era/today/MainActivity.java');
  assert.match(java,/"Today","Routines","Inbox","Era","Hobbies"/);
  assert.match(java,/hobbies\.html\?native=1/);
  assert.match(read('android/app/build.gradle'),/include '\*\.html'/);
});

test('wizard-first tutorial tracks hybrid materials and preserves previous checkbox keys',()=>{
  assert.match(html,/Start here: the Wizard/);
  assert.match(html,/id="wizardTutorial"/);
  assert.ok(html.indexOf('id="wizardTutorial"')<html.indexOf('Needle felting: zero to Fluffernoot'));
  assert.match(html,/2 mm \(12-gauge\)/);
  assert.match(html,/thin, soft dusty-purple wool-blend felt/);
  assert.match(html,/concave inside/);
  assert.ok(model.links.some(item=>item[0]==='Thin dusty-purple felt'));
  const restored=model.clean({version:1,checks:{'wizard-4':true,'michaels-10':true,'moth-9':true},notes:'saved'});
  assert.equal(restored.checks['wizard-4'],true);
  assert.equal(restored.checks['michaels-10'],true);
  assert.equal(restored.checks['moth-9'],true);
});
