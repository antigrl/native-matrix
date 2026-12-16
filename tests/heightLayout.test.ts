import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Plant} from '../src/lib/planner.ts';
import {arrangeByHeight,heightColumns,heightScale,matureHeight,heightArrangements,readHeightArrangement} from '../src/lib/heightLayout.ts';
import {makeGrid,readSimpleSave,defaults} from '../src/lib/simplePlanner.ts';

const fixture=(id:string,height:number|null)=>({id,group:'Matrix',research:{dimensionsFt:height===null?null:{height:[height,height],spread:[1,1],source:'https://example.org'}}} as Plant);
const plants=[fixture('low',1),fixture('mid',3),fixture('high',7),fixture('unknown',null)];
const byId=new Map(plants.map(p=>[p.id,p]));
const mix=[{id:'low',qty:40},{id:'mid',qty:24},{id:'high',qty:16},{id:'unknown',qty:8}];
const grid=makeGrid(mix,100,17),cols=10;
const counts=(g:readonly(string|null)[])=>g.map(x=>x??'').sort();
const average=(g:(string|null)[])=>{const h=g.flatMap(id=>{const height=matureHeight(id?byId.get(id):undefined);return height===null?[]:[height]});return h.reduce((a,b)=>a+b,0)/h.length;};

test('all height arrangements preserve exact tile counts, blanks and unknowns, and are deterministic',()=>{
 for(const {id:mode} of heightArrangements){
  const g=arrangeByHeight(grid,cols,byId,mode,17);
  assert.deepEqual(counts(g),counts(grid),mode);
  assert.deepEqual(g,arrangeByHeight(grid,cols,byId,mode,17));
  grid.forEach((id,i)=>{if(id===null||id==='unknown')assert.equal(g[i],id);});
  if(mode==='random')assert.deepEqual(g,grid);
  else assert.notDeepEqual(g,grid);
 }
 const scaled=makeGrid(mix.map(p=>({...p,qty:p.qty*1000})),100000,17);
 assert.equal(scaled.length,192);
 assert.deepEqual(counts(arrangeByHeight(scaled,24,byId,'island',17)),counts(scaled));
});

test('graduated arrangement puts taller plants toward back and island toward center',()=>{
 const graduated=arrangeByHeight(grid,10,byId,'graduated',17);
 assert.ok(average(graduated.slice(0,30))>average(graduated.slice(-30)));
 const island=arrangeByHeight(grid,10,byId,'island',17);
 const edge=island.filter((_,i)=>i%10===0||i%10===9||i<10||i>=90),center=island.filter((_,i)=>i%10>=3&&i%10<=6&&i>=30&&i<70);
 assert.ok(average(center)>average(edge));
});
test('height arrangements support narrow, incomplete, empty, or undocumented layouts',()=>{
 for(const {id:mode} of heightArrangements){
  for(const g of [[],[null],['unknown','unknown'],['low','mid','high','low','unknown']]){
   for(const c of [1,2,24])assert.deepEqual(counts(arrangeByHeight(g,c,byId,mode,3)),counts(g));
  }
 }
});
test('height profile projects the tallest documented plant in each column and distinguishes unknowns',()=>{
 const p=heightColumns(['low','high','unknown','mid','low',null],3,byId);
 assert.deepEqual(p,[{id:'mid',height:3,unknownCount:0},{id:'high',height:7,unknownCount:0},{id:null,height:null,unknownCount:1}]);
 assert.equal(matureHeight(byId.get('unknown')),null);
 const axis=heightScale(p);assert.ok(axis.top>=7);assert.equal(axis.ticks[0],0);assert.equal(axis.ticks.at(-1),axis.top);
 assert.equal(heightScale([]).top,1);
});
test('height preferences survive reload and older or invalid saves default to random and off',()=>{
 const plain={settings:defaults,mix:[{id:'low',qty:1}],seed:4,accessible:false};
 const s=readSimpleSave(JSON.stringify(plain),plants)!;
 assert.equal(s.heightArrangement,'random');assert.equal(s.showHeight,false);
 const saved=readSimpleSave(JSON.stringify({...plain,heightArrangement:'waves',showHeight:true}),plants)!;
 assert.equal(saved.heightArrangement,'waves');assert.equal(saved.showHeight,true);assert.equal(saved.seed,4);
 assert.equal(readHeightArrangement('nonsense'),'random');
});
