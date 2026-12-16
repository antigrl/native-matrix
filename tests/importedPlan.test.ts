import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Plant} from '../src/lib/planner.ts';
import {readImportedPlan,importedCounts} from '../src/lib/importedPlan.ts';
const plants=[{id:'a',group:'Matrix'},{id:'b',group:'Seasonal'},{id:'tree',group:'Tree'}] as Plant[];
const plan={version:1,name:'Example measured bed',width:30,length:20,netArea:500,points:Array.from({length:580},(_,i)=>({id:'p'+i,code:i%2?'A':'B',plantId:i%2?'a':'b',x:i%30+.25,y:Math.floor(i/30)+.25,status:i===0?'existing':i<42?'deferred':'new'})),features:[{id:'f',code:'T',label:'Existing tree',x:0,y:0,radius:2,status:'existing'}],areas:[{id:'area',label:'Path',kind:'path',polygon:[[0,0],[1,0],[1,20],[0,20]]}],notes:['Field check.']};
test('import preserves all measured positions, features and exact species totals',()=>{
 const parsed=readImportedPlan(JSON.stringify(plan),plants)!;assert.deepEqual(parsed,plan);assert.equal(parsed.points.length,580);
 const c=importedCounts(parsed);assert.equal(c.reduce((s,p)=>s+p.total,0),580);assert.equal(c.reduce((s,p)=>s+p.deferred,0),41);assert.equal(c.reduce((s,p)=>s+p.existing,0),1);
});
test('reject malformed, out of bounds, duplicate and unsupported species imports',()=>{
 for(const points of [[{...plan.points[0],x:-1}],[{...plan.points[0],plantId:'tree'}],[{...plan.points[0],status:'other'}],[plan.points[0],plan.points[0]]])assert.equal(readImportedPlan(JSON.stringify({...plan,points}),plants),null);
 assert.equal(readImportedPlan(JSON.stringify({...plan,netArea:1000}),plants),null);
 assert.equal(readImportedPlan('invalid',plants),null);
});
