import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateObstacles,obstacleInside,obstaclesOverlap,plantableArea,excludedArea,type Obstacle} from '../src/lib/obstacles.ts';
import {defaults,capacity,gardenArea,plantableGardenArea,generateMvp,suggestFit,layoutBasis,makeGrid,exportMvpPlan,type Plant,type Settings} from '../src/lib/planner.ts';
import {type BedShape} from '../src/lib/bedGeometry.ts';
import {decodeSavedPlan,type SavedPlan} from '../src/lib/savedPlan.ts';
import {singleGarden,duplicateGarden,activeGarden,decodeProjects} from '../src/lib/gardenProjects.ts';
const plants=JSON.parse(fs.readFileSync(new URL('../src/data/plants.json',import.meta.url),'utf8')) as Plant[];
const circle=(id:string,x:number,y:number,radius:number):Obstacle=>({id,kind:'Tree',label:id,x,y,radius,shape:'circle'});
const rect=(id:string,x:number,y:number,width:number,length:number):Obstacle=>({id,kind:'Path',label:id,x,y,width,length,shape:'rectangle'});
const oval:BedShape={kind:'ellipse'};
const notch:BedShape={kind:'polygon',points:[{x:10,y:10},{x:22,y:10},{x:22,y:18},{x:18,y:18},{x:18,y:13},{x:14,y:13},{x:14,y:18},{x:10,y:18}]};
test('Rectangle with a tree and full-width path: exact excluded area, capacity and spacing',()=>{
 const obstacles=[circle('oak',3,3,2),rect('path',0,6,12,2)];
 const s={...defaults,obstacles};
 assert.equal(validateObstacles(obstacles,12,8).ok,true);
 assert.equal(gardenArea(s),96);assert.equal(excludedArea(obstacles),24+4*Math.PI);
 assert.equal(plantableGardenArea(s),96-24-4*Math.PI);
 assert.equal(capacity(s),59);
 const mix=generateMvp(plants,s);assert.equal(mix.reduce((n,p)=>n+p.qty,0),59);
 for(const choice of ['close','midpoint','wide'] as const){const fit=suggestFit(plants,mix,s,choice)!;assert.equal(fit.budget,plantableGardenArea(s));assert.ok(fit.area<=fit.budget+1e-8)}
 assert.match(exportMvpPlan(plants,mix,s),/Plantable area \(sq ft\)/);
});
test('Ellipse circles fit by curved boundary, including concentric, tangential and offset cases',()=>{
 assert.ok(obstacleInside(circle('center',6,4,4),12,8,oval));
 assert.equal(obstacleInside(circle('large',6,4,4.1),12,8,oval),false);
 assert.ok(obstacleInside(circle('offset',7,4,2),12,8,oval));
 assert.equal(obstacleInside(circle('offset',9,2,2),12,8,oval),false);
 assert.ok(obstacleInside(circle('round',4,4,4),8,8,oval));
 assert.ok(obstacleInside(rect('path',4,3,4,2),12,8,oval));
 assert.equal(obstacleInside(rect('edge',0,0,2,2),12,8,oval),false);
 const list=[circle('shrub',4,4,1),rect('rock',7,3,2,2)];
 assert.equal(validateObstacles(list,12,8,oval).ok,true);
 assert.equal(plantableArea(12,8,oval,list),24*Math.PI-Math.PI-4);
});
test('Translated concave boundary: notch crossings rejected even when all rectangle corners are inside',()=>{
 assert.equal(obstacleInside(rect('cross',1,2,10,4),12,8,notch),false);
 assert.equal(obstacleInside(circle('notch',3.5,4,1),12,8,notch),false);
 const list=[rect('path',0,0,12,2),circle('tree',2,5,1.5),rect('rock',9,4,2,2)];
 assert.equal(validateObstacles(list,12,8,notch).ok,true);
 const s:Settings={...defaults,bedShape:notch,obstacles:list};
 assert.ok(Math.abs(plantableGardenArea(s)-(76-24-2.25*Math.PI-4))<1e-8);
});
test('Overlap combinations and boundary contact: tangent allowed, penetration rejected',()=>{
 assert.equal(obstaclesOverlap(circle('a',2,2,1),circle('b',4,2,1)),false);
 assert.equal(obstaclesOverlap(circle('a',2,2,1),circle('b',3.9,2,1)),true);
 assert.equal(obstaclesOverlap(rect('a',0,0,2,2),rect('b',2,0,2,2)),false);
 assert.equal(obstaclesOverlap(rect('a',0,0,2,2),rect('b',1,1,2,2)),true);
 assert.equal(obstaclesOverlap(circle('a',3,1,1),rect('b',0,0,2,2)),false);
 assert.equal(obstaclesOverlap(rect('b',0,0,2,2),circle('a',2.9,1,1)),true);
 assert.equal(validateObstacles([circle('a',2,2,1),circle('b',3,2,1)],12,8).ok,false);
});
test('Fully excluded bed permits zero plants and invalid obstacle data cannot load',()=>{
 const obstacles=[rect('paving',0,0,12,8)];const s={...defaults,obstacles};
 assert.equal(plantableGardenArea(s),0);assert.equal(capacity(s),0);
 assert.equal(generateMvp(plants,s).reduce((n,p)=>n+p.qty,0),0);
 const mix=generateMvp(plants,defaults);assert.equal(suggestFit(plants,mix,s)?.total,0);
 for(const invalid of [null,[circle('a',2,2,0)],[circle('a',NaN,2,1)],[rect('a',10,7,4,4)],[circle('a',2,2,1),circle('a',5,5,1)],[{...circle('a',2,2,1),kind:'unknown'}]])assert.equal(validateObstacles(invalid,12,8).ok,false);
});
test('Obstacle geometry changes layout basis even at same area; v2 storage and duplication preserve independent obstacles',()=>{
 const settings={...defaults,obstacles:[circle('oak',3,3,1)]};
 const mix=generateMvp(plants,settings),spots=capacity(settings),tiles=makeGrid(mix,spots,17);
 const basis=layoutBasis(settings,spots,mix,17,false,false,tiles);
 assert.notEqual(basis,layoutBasis({...settings,obstacles:[circle('oak',4,3,1)]},spots,mix,17,false,false,tiles));
 const plan:SavedPlan={settings,mix,seed:17,accessible:false,grouped:false,heightBands:false,quantityMode:'average',appliedChoice:'midpoint',manualLayout:null};
 const original=singleGarden(plan),copy=duplicateGarden(original,plan);
 assert.deepEqual(decodeProjects(JSON.stringify(copy),plants),copy);
 assert.notEqual(activeGarden(copy).plan.settings.obstacles?.[0],settings.obstacles[0]);
 assert.equal(decodeSavedPlan(JSON.stringify({...plan,settings:{...settings,obstacles:[circle('invalid',0,0,2)]}}),plants),null);
 const old={...plan,settings:defaults};assert.deepEqual(decodeSavedPlan(JSON.stringify(old),plants),old);
});
test('Ellipse circle containment agrees with dense perimeter reference away from floating-point tangencies',()=>{
 let seed=12345;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32};
 for(let i=0;i<300;i++){
  const w=4+rand()*20,h=4+rand()*20,x=rand()*w,y=rand()*h,r=.1+rand()*Math.min(w,h)/2;
  const max=Math.max(...Array.from({length:1000},(_,j)=>{const t=j*2*Math.PI/1000;return ((x+r*Math.cos(t)-w/2)/(w/2))**2+((y+r*Math.sin(t)-h/2)/(h/2))**2}));
  if(Math.abs(max-1)>1e-4)assert.equal(obstacleInside(circle('test',x,y,r),w,h,oval),max<1);
 }
});
