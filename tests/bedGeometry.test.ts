import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {bedArea,polygonArea,polygonBounds,validatePolygon,rectanglePoints,lShapePoints,decodeBedShape,type BedShape,type BedPoint} from '../src/lib/bedGeometry.ts';
import {defaults,normalize,gardenArea,capacity,generateMvp,suggestFit,makeGrid,layoutBasis,swapGridTiles,applyGardenExample,exportMvpPlan,type Plant,type Settings} from '../src/lib/planner.ts';
import {decodeSavedPlan,type SavedPlan} from '../src/lib/savedPlan.ts';
import {singleGarden,duplicateGarden,activeGarden,decodeProjects,openGarden,saveActiveGarden} from '../src/lib/gardenProjects.ts';
const plants=JSON.parse(fs.readFileSync(new URL('../src/data/plants.json',import.meta.url),'utf8')) as Plant[];
const polygon=(points:BedPoint[]):BedShape=>({kind:'polygon',points});
const oval:BedShape={kind:'ellipse'};
test('Rectangle and ellipse use full width and length, not radius',()=>{
 assert.equal(bedArea(12,8),96);
 assert.equal(bedArea(12,8,oval),24*Math.PI);
 assert.equal(capacity(defaults),96);
 assert.equal(capacity({...defaults,bedShape:oval}),75);
 assert.ok(Math.abs(gardenArea({...defaults,bedShape:oval})-75.39822368615503)<1e-8);
});
test('L-shaped and diagonal triangle boundaries use accurate concave/diagonal area',()=>{
 const l=lShapePoints(12,8),tri=[{x:1,y:2},{x:13,y:2},{x:1,y:10}];
 assert.equal(polygonArea(l),72);assert.equal(polygonArea(tri),48);
 assert.equal(polygonArea([...l].reverse()),72);
 assert.deepEqual(polygonBounds(tri),{minX:1,minY:2,width:12,length:8});
 assert.equal(validatePolygon(l).ok,true);assert.equal(validatePolygon(tri).ok,true);
 assert.equal(gardenArea({...defaults,width:99,length:99,bedShape:polygon(l)}),72);
 assert.equal(normalize({...defaults,width:99,length:99,bedShape:polygon(l)}).width,12);
});
test('Reject crossing, touching nonadjacent sides, duplicate and overlapping corners, out-of-range or incomplete points',()=>{
 const invalid=[[],[{x:0,y:0},{x:1,y:1}], [{x:0,y:0},{x:8,y:8},{x:0,y:8},{x:8,y:0}],
 [{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:4,y:0},{x:0,y:8}], 
 [{x:0,y:0},{x:8,y:0},{x:0,y:0},{x:0,y:8}],
 [{x:0,y:0},{x:8,y:0},{x:4,y:0},{x:4,y:8},{x:0,y:8}],
 [{x:0,y:0},{x:8,y:0},{x:4,y:0}],
 [{x:0,y:0},{x:501,y:0},{x:0,y:8}],
 [{x:0,y:0},{x:8,y:0},{x:0,y:NaN}],
 [{x:0,y:0},{x:8,y:0},{x:0,y:0.5}]];
 for(const points of invalid){assert.equal(validatePolygon(points).ok,false,JSON.stringify(points));assert.equal(decodeBedShape({kind:'polygon',points}),null)}
 assert.equal(validatePolygon(Array.from({length:25},(_,i)=>({x:i,y:i}))).ok,false);
 assert.equal(decodeBedShape({kind:'unknown'}),null);
});
test('Three realistic bed shapes drive exact generated quantities and individual spacing area budget',()=>{
 const scenarios:Settings[]=[
 {...applyGardenExample(defaults,'rain-garden'),width:12,length:8,bedShape:oval},
 {...applyGardenExample(defaults,'woodland-edge'),bedShape:polygon(lShapePoints(12,8))},
 {...applyGardenExample(defaults,'sunny-border'),bedShape:polygon([{x:0,y:0},{x:12,y:0},{x:10,y:6},{x:2,y:8}])}
 ];
 for(const s of scenarios){
  const budget=gardenArea(s),mix=generateMvp(plants,s);
  assert.ok(budget<normalize(s).width*normalize(s).length);
  assert.equal(mix.reduce((n,x)=>n+x.qty,0),capacity(s));
  for(const choice of ['close','midpoint','wide'] as const){const fit=suggestFit(plants,mix,s,choice)!;assert.ok(fit&&fit.budget===budget&&fit.area<=budget+1e-8&&fit.total>0)}
  assert.ok(exportMvpPlan(plants,mix,s).includes('Bed area (sq ft)'));
 }
 assert.equal(capacity({...defaults,width:1,length:1,spacing:24,bedShape:oval}),0);
});
test('Rectangular layout basis is byte-compatible; same-area different boundaries invalidate custom arrangement',()=>{
 const s={...defaults},mix=generateMvp(plants,s),spots=capacity(s),tiles=makeGrid(mix,spots,17);
 assert.equal(layoutBasis(s,spots,mix,17,false,false,tiles),JSON.stringify([s.width,s.length,spots,mix,17,false,false,tiles]));
 const a={...s,bedShape:polygon(lShapePoints(12,8))};
 const b={...s,bedShape:polygon(lShapePoints(12,8).map(p=>({x:12-p.x,y:p.y})))};
 assert.equal(gardenArea(a),gardenArea(b));
 assert.notEqual(layoutBasis(a,spots,mix,17,false,false,tiles),layoutBasis(b,spots,mix,17,false,false,tiles));
 assert.equal(applyGardenExample(a,'sunny-border').bedShape,undefined);
});
test('Custom geometry round-trips in same v2 collection and duplicate is independent; malformed geometry is protected',()=>{
 const settings=normalize({...defaults,bedShape:polygon(lShapePoints(12,8))});
 const mix=generateMvp(plants,settings),spots=capacity(settings),tiles=makeGrid(mix,spots,17);
 const plan:SavedPlan={settings,mix,seed:17,accessible:false,grouped:false,heightBands:false,quantityMode:'average',appliedChoice:'midpoint',manualLayout:{basis:layoutBasis(settings,spots,mix,17,false,false,tiles),tiles:swapGridTiles(tiles,0,1)}};
 const original=singleGarden(plan),copied=duplicateGarden(original,plan),copy=activeGarden(copied).plan;
 assert.deepEqual(copy.settings.bedShape,plan.settings.bedShape);
 if(copy.settings.bedShape?.kind==='polygon'&&plan.settings.bedShape?.kind==='polygon'){
  assert.notStrictEqual(copy.settings.bedShape.points,plan.settings.bedShape.points);
  assert.notStrictEqual(copy.settings.bedShape.points[0],plan.settings.bedShape.points[0]);
 }
 assert.deepEqual(decodeProjects(JSON.stringify(copied),plants),copied);
 const reopened=openGarden(copied,original.activeId,copy);
 assert.deepEqual(activeGarden(reopened).plan,plan);
 const broken={...plan,settings:{...settings,bedShape:{kind:'polygon',points:rectanglePoints(0,0)}}};
 assert.equal(decodeSavedPlan(JSON.stringify(broken),plants),null);
 const bad=saveActiveGarden(original,broken as SavedPlan);
 assert.equal(decodeProjects(JSON.stringify(bad),plants),null);
});
