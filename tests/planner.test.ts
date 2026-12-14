import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { allocate, capacity, defaults, generate, makeGrid, ratios, suitable, matchesRank, matchesSite, soilMatches, soilTextures, exportPlan, type Plant } from '../src/lib/planner.ts';
const plants=JSON.parse(fs.readFileSync(new URL('../src/data/plants.json',import.meta.url),'utf8')) as Plant[];
test('Unique plants, valid sources and ratings',()=>{assert.ok(plants.length>=54);assert.equal(new Set(plants.map(p=>p.id)).size,plants.length);assert.ok(plants.every(p=>p.rank===null||[1,2,3,4].includes(p.rank)));assert.ok(plants.every(p=>p.sources.every(s=>s.startsWith('https://'))))});
test('capacity, ratios and exact allocation',()=>{assert.equal(capacity(defaults),96);assert.equal(capacity({...defaults,spacing:24}),24);assert.deepEqual(allocate(96,[60,15,25]),[58,14,24]);assert.deepEqual(ratios({...defaults,matrixRatio:90,structureRatio:30}),{Matrix:90,Structure:10,Seasonal:0})});
test('sun and shade mixes match conditions, allocation and rank',()=>{for(const light of ['s','p','h'] as const){const s={...defaults,light};const mix=generate(plants,s);assert.equal(mix.reduce((a,b)=>a+b.qty,0),capacity(s));assert.ok(mix.every(x=>suitable(plants.find(p=>p.id===x.id)!,s)));assert.ok(mix.every(x=>plants.find(p=>p.id===x.id)?.group!=='Woody / vine'))}});
test('grid counts preserve small exact allocation; scale and blank spots',()=>{const mix=[{id:'a',qty:3},{id:'b',qty:2}];const grid=makeGrid(mix,7,17);assert.equal(grid.length,7);assert.equal(grid.filter(x=>x==='a').length,3);assert.equal(grid.filter(x=>x===null).length,2);assert.equal(makeGrid(mix,1000,17).length,192);assert.deepEqual(makeGrid(mix,7,17),grid)});
test('CSV includes source data and safely quotes formula-like names',()=>{const mix=generate(plants,defaults);const csv=exportPlan(plants,mix,{...defaults,name:'=1+1'});assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes('Published rating'));assert.ok(csv.includes('https://'))});

test('Any sociability includes every rank including unknown',()=>{assert.ok(plants.every(p=>matchesRank(p,{...defaults,maxRank:0,allowUnknown:false})));assert.ok(plants.filter(p=>p.rank===null).every(p=>!matchesRank(p,{...defaults,allowUnknown:false}))) });
test('All soil profiles have a documented type and source',()=>{for(const p of plants){assert.ok(p.soilProfile.texture.length,p.name);assert.ok(p.soilProfile.texture.every(t=>soilTextures.includes(t)));assert.ok(p.soilProfile.preferred.every(t=>p.soilProfile.texture.includes(t)));assert.ok(p.soilProfile.sources.length);assert.ok(p.soilProfile.sources.every(s=>s.startsWith('https://')));assert.ok(soilMatches(p,'any'));assert.equal(soilMatches(p,'Clay'),p.soilProfile.texture.includes('Clay'))}const settings={...defaults,texture:'Clay' as const,maxRank:0};assert.ok(generate(plants,settings).every(x=>matchesSite(plants.find(p=>p.id===x.id)!,settings))) });

test('regional research is explicit and new dimensions and photos have references',()=>{
 for(const p of plants){
  assert.ok(p.research.regions.length);
  assert.ok(p.research.regions.every(r=>['listed-native','unverified'].includes(r.status)&&r.source.startsWith('https://')));
  const d=p.research.dimensionsFt;
  if(d){for(const range of [d.height,d.spread])assert.ok(range.length===2&&range[0]>0&&range[0]<=range[1]);assert.ok(d.source.startsWith('https://'))}
  if(p.research.spacingFt)assert.ok(p.research.spacingBasis);
  for(const photo of p.research.photos){assert.ok(photo.alt&&photo.author&&photo.license);assert.ok([photo.source,photo.url,photo.licenseUrl].every(u=>u.startsWith('https://')))}
 }
});

test('spring ephemerals are supplementary and not automatically allocated as permanent cover',()=>{
 const ephemeral=plants.filter(p=>p.research.functionalRoles.includes('Spring ephemeral'));
 assert.ok(ephemeral.length>=5);assert.ok(ephemeral.every(p=>p.group==='Seasonal'&&p.rank===null));
 for(const light of ['s','p','h'] as const)assert.ok(generate(plants,{...defaults,light,maxRank:0}).every(x=>!ephemeral.some(p=>p.id===x.id)));
});
