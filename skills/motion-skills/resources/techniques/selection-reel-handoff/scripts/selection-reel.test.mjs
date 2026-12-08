import test from 'node:test';
import assert from 'node:assert/strict';
import {createSelectionReel} from './selection-reel.mjs';
const config={items:[{id:'a',label:'Alpha'},{id:'b',label:'Beta'},{id:'c',label:'Gamma'}],selectedId:'c',fromIndex:0,axis:'y',origin:[240,320],destination:[720,270],pitch:100,targetScale:2,timing:{start:1,settle:3,transfer:4,end:5}};
test('commitment and preview labels stay tied to stable candidate IDs',()=>{
  const sample=createSelectionReel(config),labels=new Map(config.items.map(i=>[i.id,i.label]));
  for(let k=0;k<=600;k++){const t=k/100,s=sample(t);assert.equal(s.preview.label,labels.get(s.preview.id));assert.equal(s.selectedId,t<3?null:'c');if(s.hero)assert.equal(s.hero.id,s.selectedId);}
});
test('the selected token has one owner and no jump at transfer boundaries',()=>{
  const sample=createSelectionReel(config),before=sample(4-1e-8),at=sample(4),after=sample(5+1e-8),end=sample(5);
  const item=before.items.find(i=>i.id==='c');
  assert.equal(before.hero,null);assert.equal(at.items.find(i=>i.id==='c').visible,false);
  assert.deepEqual([at.hero.x,at.hero.y,at.hero.scale],[item.x,item.y,item.scale]);
  assert.deepEqual([end.hero.x,end.hero.y,end.hero.scale],[720,270,2]);assert.deepEqual(after.hero,end.hero);
  for(let k=0;k<=600;k++){const s=sample(k/100),owners=Number(s.items.some(i=>i.id==='c'&&i.visible))+Number(!!s.hero);assert.ok(owners<=1);if(s.selectedId)assert.equal(owners,1);}
});
test('backward sampling and caller mutations cannot change already configured identity',()=>{
  const mutable=structuredClone(config),sample=createSelectionReel(mutable),expected=sample(4.5);
  mutable.items[2].id='changed';mutable.origin[0]=999;
  sample(8);sample(-8);assert.deepEqual(sample(4.5),expected);
});
test('reverse horizontal selection and reduced motion preserve final identity',()=>{
  const sample=createSelectionReel({...config,selectedId:'a',fromIndex:2,axis:'x'});assert.equal(sample(3).position,0);assert.deepEqual([sample(4).hero.x,sample(4).hero.y],[240,320]);
  const reduced=createSelectionReel({...config,reducedMotion:true});
  for(const t of [-1,0,2,3.9]){const s=reduced(t),selected=s.items.find(i=>i.id==='c');assert.deepEqual([selected.x,selected.y,selected.scale],[240,320,1]);assert.equal(s.hero,null);}
  assert.deepEqual([reduced(4).hero.x,reduced(4).hero.y,reduced(4).hero.scale],[720,270,2]);assert.equal(reduced(4).hero.id,'c');
});
test('ambiguous identity and invalid timeline fail before drawing',()=>{
  assert.throws(()=>createSelectionReel({...config,items:[{id:'a',label:'A'},{id:'a',label:'B'}]}),/unique/);
  assert.throws(()=>createSelectionReel({...config,selectedId:'missing'}),/identify/);
  assert.throws(()=>createSelectionReel({...config,timing:{start:1,settle:3,transfer:2,end:4}}),/start/);
  assert.throws(()=>createSelectionReel({...config,pitch:0}),/positive/);
  assert.throws(()=>createSelectionReel(config)(NaN),/finite/);
});
