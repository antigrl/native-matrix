import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaults,generateMvp,capacity,makeGrid,swapGridTiles,previewGeometry,applyGardenExample,gardenExamples,isGridPermutation,type Plant} from '../src/lib/planner.ts';
import type {SavedPlan} from '../src/lib/savedPlan.ts';
import {PROJECTS_KEY,LEGACY_KEY,loadProjects,singleGarden,activeGarden,saveActiveGarden,openGarden,newGarden,duplicateGarden,deleteActiveGarden,decodeProjects} from '../src/lib/gardenProjects.ts';
const plants=JSON.parse(fs.readFileSync(new URL('../src/data/plants.json',import.meta.url),'utf8')) as Plant[];
function example(id='sunny-border',name='Original garden'):SavedPlan {
 const settings={...applyGardenExample(defaults,id),name};
 const mix=generateMvp(plants,settings),seed=17,tiles=makeGrid(mix,capacity(settings),seed);
 const other=tiles.findIndex(x=>x!==tiles[0]);
 const basis=JSON.stringify([settings.width,settings.length,capacity(settings),mix,seed,false,false,tiles]);
 return {settings,mix,seed,accessible:true,grouped:false,heightBands:false,quantityMode:'average',appliedChoice:'midpoint',manualLayout:other>0?{basis,tiles:swapGridTiles(tiles,0,other)}:null};
}
test('Legacy single-plan migration preserves exact garden snapshot without reusing the legacy key',()=>{
 const old=example(),raw=JSON.stringify(old);
 const migrated=loadProjects(null,raw,example('small-shade'),plants);
 assert.equal(migrated.status,'migrated');
 assert.equal(migrated.workspace.gardens.length,1);
 assert.deepEqual(activeGarden(migrated.workspace).plan,old);
 assert.notEqual(PROJECTS_KEY,LEGACY_KEY);
 assert.deepEqual(decodeProjects(JSON.stringify(migrated.workspace),plants),migrated.workspace);
 assert.equal(loadProjects(JSON.stringify(migrated.workspace),raw,old,plants).status,'loaded');
});
test('Creating a blank garden protects the previous unsaved edits and restores independent settings',()=>{
 const original=example(),start=singleGarden(original);
 const edited={...original,settings:{...original.settings,name:'Deer Creek woodland'}};
 const second=newGarden(start,edited);
 assert.equal(second.gardens.length,2);
 assert.equal(activeGarden(second).plan.mix.length,0);
 assert.equal(activeGarden(second).plan.settings.name,'New garden');
 const rain=example('rain-garden','Rain garden');
 const switched=openGarden(second,start.activeId,rain);
 assert.deepEqual(activeGarden(switched).plan,edited);
 const reopened=openGarden(switched,second.activeId,edited);
 assert.deepEqual(activeGarden(reopened).plan,rain);
 assert.deepEqual(activeGarden(start).plan,original);
 assert.deepEqual(decodeProjects(JSON.stringify(reopened),plants),reopened);
});
test('Duplicating keeps exact quantities, manual placement, preferences and deep independence',()=>{
 const original=example(),start=singleGarden(original),copy=duplicateGarden(start,original),plan=activeGarden(copy).plan;
 assert.equal(plan.settings.name,'Original garden (copy)');
 assert.deepEqual({...plan,settings:{...plan.settings,name:original.settings.name}},original);
 assert.notStrictEqual(plan.mix,original.mix);assert.notStrictEqual(plan.mix[0],original.mix[0]);
 if(plan.manualLayout){assert.notStrictEqual(plan.manualLayout.tiles,original.manualLayout?.tiles);assert.ok(isGridPermutation(makeGrid(original.mix,capacity(original.settings),17),plan.manualLayout.tiles))}
 const revised={...plan,settings:{...plan.settings,name:'Alternative design'},mix:plan.mix.map((x,i)=>i===0?{...x,qty:x.qty+1}:x),manualLayout:null};
 const saved=saveActiveGarden(copy,revised);
 assert.equal(activeGarden(saved).plan.settings.name,'Alternative design');
 assert.deepEqual(saved.gardens[0].plan,original);
 assert.equal(activeGarden(duplicateGarden(openGarden(saved,start.activeId,revised),original)).plan.settings.name,'Original garden (copy)');
});
test('Automatic names remain distinguishable, including long names and duplicate copies',()=>{
 const plan=example('sunny-border','x'.repeat(60)),start=singleGarden(plan);
 const first=duplicateGarden(start,plan);
 const back=openGarden(first,start.activeId,activeGarden(first).plan);
 const second=duplicateGarden(back,plan);
 assert.equal(new Set(second.gardens.map(g=>g.plan.settings.name)).size,3);
 assert.ok(second.gardens.every(g=>g.plan.settings.name.length<=60));
 const blank1=newGarden(second,activeGarden(second).plan),blank2=newGarden(blank1,activeGarden(blank1).plan);
 assert.equal(activeGarden(blank2).plan.settings.name,'New garden 2');
});
test('Deletion retains all other gardens, selects an adjacent garden and protects the final one',()=>{
 const plan=example(),one=singleGarden(plan),two=newGarden(one,plan),three=newGarden(two,activeGarden(two).plan);
 assert.strictEqual(deleteActiveGarden(one),one);
 const deleted=deleteActiveGarden(three);
 assert.equal(deleted.gardens.length,2);assert.equal(deleted.activeId,two.activeId);
 const final=deleteActiveGarden(deleted);assert.equal(final.gardens.length,1);assert.deepEqual(activeGarden(final).plan,plan);
 assert.strictEqual(openGarden(one,'missing',plan),one);
});
test('Unreadable v2 is never replaced by a legacy copy; damaged or ambiguous collection is rejected',()=>{
 const p=example(),valid=singleGarden(p),good=JSON.stringify(valid),legacy=JSON.stringify(p);
 for(const bad of ['oops','{}','{"version":3}',JSON.stringify({...valid,activeId:'absent'}),JSON.stringify({...valid,gardens:[valid.gardens[0],valid.gardens[0]]}),JSON.stringify({...valid,gardens:[valid.gardens[0],{id:'bad',plan:{mix:[{id:'unknown',qty:1}]}}]})]){
  assert.equal(decodeProjects(bad,plants),null);
  assert.equal(loadProjects(bad,legacy,p,plants).status,'unreadable');
 }
 assert.equal(loadProjects(null,'invalid',p,plants).status,'unreadable');
 assert.equal(loadProjects(null,null,p,plants).status,'fresh');
 assert.equal(loadProjects(good,'invalid',p,plants).status,'loaded');
});
test('Five realistic designs can coexist through a saved collection round-trip',()=>{
 let workspace=singleGarden(example(gardenExamples[0].id,gardenExamples[0].label));
 for(const e of gardenExamples.slice(1)){
  workspace=newGarden(workspace,activeGarden(workspace).plan);
  workspace=saveActiveGarden(workspace,example(e.id,e.label));
 }
 const restored=decodeProjects(JSON.stringify(workspace),plants)!;
 assert.equal(restored.gardens.length,5);assert.deepEqual(restored,workspace);
 for(const g of restored.gardens){
  const c=g.plan.settings,tiles=makeGrid(g.plan.mix,capacity(c),g.plan.seed);
  assert.equal(g.plan.mix.reduce((sum,x)=>sum+x.qty,0),capacity(c));
  assert.ok(previewGeometry(tiles.length,c.width,c.length).cols>=1);
  if(g.plan.manualLayout)assert.ok(isGridPermutation(tiles,g.plan.manualLayout.tiles));
 }
});
