import {isHerbaceousGroup} from '../src/lib/planner.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { allocate, distribute, capacity, defaults, generate, makeGrid, ratios, suitable, matchesRank, matchesSite, soilMatches, soilTextures, exportPlan, readSimpleSave, type Plant } from '../src/lib/simplePlanner.ts';
const plants=JSON.parse(fs.readFileSync(new URL('../src/data/plants.json',import.meta.url),'utf8')) as Plant[];
test('302 unique plants, valid sources and ratings',()=>{assert.equal(plants.length,302);assert.equal(new Set(plants.map(p=>p.id)).size,302);assert.ok(plants.every(p=>p.rank===null||[1,2,3,4].includes(p.rank)));assert.ok(plants.every(p=>p.sources.every(s=>s.startsWith('https://'))))});
test('capacity, ratios and exact allocation',()=>{assert.equal(capacity(defaults),96);assert.equal(capacity({...defaults,spacing:24}),24);assert.deepEqual(allocate(96,[60,15,25]),[58,14,24]);assert.deepEqual(ratios({...defaults,matrixRatio:90,structureRatio:30}),{Matrix:90,Structure:10,Seasonal:0})});
test('sun and shade mixes match conditions, allocation and rank',()=>{for(const light of ['s','p','h'] as const){const s={...defaults,light};const mix=generate(plants,s);assert.equal(mix.reduce((a,b)=>a+b.qty,0),capacity(s));assert.ok(mix.every(x=>suitable(plants.find(p=>p.id===x.id)!,s)));assert.ok(mix.every(x=>isHerbaceousGroup(plants.find(p=>p.id===x.id)?.group)))}});
test('grid counts preserve small exact allocation; scale and blank spots',()=>{const mix=[{id:'a',qty:3},{id:'b',qty:2}];const grid=makeGrid(mix,7,17);assert.equal(grid.length,7);assert.equal(grid.filter(x=>x==='a').length,3);assert.equal(grid.filter(x=>x===null).length,2);assert.equal(makeGrid(mix,1000,17).length,192);assert.deepEqual(makeGrid(mix,7,17),grid)});
test('CSV includes source data and safely quotes formula-like names',()=>{const mix=generate(plants,defaults);const csv=exportPlan(plants,mix,{...defaults,name:'=1+1'});assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes('Published rating'));assert.ok(csv.includes('https://'))});

test('Any sociability includes every rank including unknown',()=>{assert.ok(plants.every(p=>matchesRank(p,{...defaults,maxRank:0,allowUnknown:false})));assert.ok(plants.filter(p=>p.rank===null).every(p=>!matchesRank(p,{...defaults,allowUnknown:false}))) });
test('All 302 soil profiles have a documented type and source',()=>{for(const p of plants){assert.ok(p.soilProfile.texture.length,p.name);assert.ok(p.soilProfile.texture.every(t=>soilTextures.includes(t)));assert.ok(p.soilProfile.preferred.every(t=>p.soilProfile.texture.includes(t)));assert.ok(p.soilProfile.sources.length);assert.ok(p.soilProfile.sources.every(s=>s.startsWith('https://')));assert.ok(soilMatches(p,'any'));assert.equal(soilMatches(p,'Clay'),p.soilProfile.texture.includes('Clay'))}const settings={...defaults,texture:'Clay' as const,maxRank:0};assert.ok(generate(plants,settings).every(x=>matchesSite(plants.find(p=>p.id===x.id)!,settings))) });

test('all 258 photo credits and sources retained',()=>{assert.equal(plants.reduce((n,p)=>n+p.research.photos.length,0),258);assert.ok(plants.flatMap(p=>p.research.photos).every(p=>p.author&&p.license&&p.alt&&p.source.startsWith('https://')))});
test('advanced garden is copied to simple bounds without modifying the original',()=>{const mix=[{id:plants.find(p=>p.group==='Matrix')!.id,qty:5}];const raw=JSON.stringify({version:2,activeId:'g',gardens:[{id:'g',plan:{settings:{...defaults,bedShape:{kind:'ellipse'},width:20,length:10},mix,seed:17,accessible:true,measuredLayout:[{}]}}]});const saved=readSimpleSave(raw,plants,true)!;assert.equal(saved.settings.width,20);assert.deepEqual(saved.mix,mix);assert.equal('bedShape' in saved.settings,false);assert.equal(saved.accessible,true);assert.ok(JSON.parse(raw).gardens[0].plan.measuredLayout.length)});
test('invalid save not treated as legitimate simple plan',()=>{assert.equal(readSimpleSave('bad',plants),null);assert.equal(readSimpleSave(JSON.stringify({settings:{},mix:[{id:'nonexistent',qty:2}]}),plants),null)});

test('December regional additions are exact listed native species with documented profiles and credited photo links',()=>{
 const names=['Solidago drummondii','Ruellia humilis','Phlox pilosa','Dalea candida','Asclepias syriaca','Vernonia missurica','Rhus glabra','Sambucus canadensis'];
 for(const name of names){
   const p=plants.find(p=>p.scientific===name)!;
   assert.ok(p,name);
   assert.ok(p.research.regions.some(r=>r.regionId==='epa-72'&&r.status==='listed-native'&&r.source.includes('region_id=131')));
   assert.equal(p.research.localOccurrence?.status,'nearby');
   assert.ok(p.research.dimensionsFt&&p.research.spacingFt&&p.research.rootProfile&&p.research.wildlifeProfile);
   assert.equal(p.rank,null);
   assert.equal(p.research.photos.length,1);
 }
 const milkweed=plants.find(p=>p.scientific==='Asclepias syriaca')!;
 assert.equal(milkweed.spreading.rank,4);
 assert.ok(milkweed.research.wildlifeProfile?.hosts.includes('Monarch butterfly'));
 for(const n of ['Rhus glabra','Sambucus canadensis'])assert.equal(plants.find(p=>p.scientific===n)?.group,'Shrub');
});

test('Woodland and creek regional batch is unique and fully credited',()=>{
 const nearby=['Chelone glabra','Claytonia virginica','Cinna arundinacea','Cardamine concatenata'];
 const state=['Betula nigra','Carex lurida','Carex squarrosa','Aruncus dioicus'];
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
 for(const name of [...nearby,...state]){
   const p=plants.find(p=>p.scientific===name)!;
   assert.ok(p,name);assert.equal(p.rank,null);
   assert.ok(p.research.regions.some(r=>r.regionId==='epa-72'&&r.status==='listed-native'));
   assert.equal(p.research.localOccurrence?.status,nearby.includes(name)?'nearby':'state-only');
   assert.equal(p.research.photos.length,1);
   assert.ok(p.research.photos.every(x=>x.url.startsWith('https://thumb.wikimedia.org/')&&x.source.startsWith('https://commons.wikimedia.org/wiki/File:')&&x.licenseUrl.startsWith('https://')));
   assert.ok(p.research.dimensionsFt&&p.research.spacingFt&&p.research.rootProfile&&p.research.wildlifeProfile&&p.research.seasonalProfile);
 }
 for(const n of ['Claytonia virginica','Cardamine concatenata']){
   const p=plants.find(p=>p.scientific===n)!; assert.equal(p.group,'Seasonal');assert.ok(p.research.functionalRoles.includes('Spring ephemeral'));assert.ok(p.research.seasonalProfile?.dormancy);
 }
 assert.equal(plants.find(p=>p.scientific==='Betula nigra')?.group,'Tree');
});

test('December woodland and pollinator additions retain verified evidence, photo credits and safety notes',()=>{
 const nearby=['Agastache nepetoides','Ageratina altissima','Allium cernuum','Anemone virginiana','Arisaema triphyllum','Asclepias verticillata'];
 const state=['Actaea pachypoda','Aesculus glabra'];
 for(const name of [...nearby,...state]){
   const p=plants.find(p=>p.scientific===name)!;
   assert.ok(p,name); assert.equal(p.rank,null);
   assert.ok(p.research.regions.some(r=>r.regionId==='epa-72'&&r.status==='listed-native'));
   assert.equal(p.research.localOccurrence?.status,nearby.includes(name)?'nearby':'state-only');
   assert.equal(p.research.photos.length,1);
   assert.ok(p.research.photos.every(x=>/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(x.url)&&x.source.startsWith('https://commons.wikimedia.org/wiki/File:')&&x.author&&x.licenseUrl.startsWith('https://')));
   assert.ok(p.research.dimensionsFt&&p.research.spacingFt&&p.research.rootProfile&&p.research.wildlifeProfile&&p.research.seasonalProfile);
 }
 const milkweed=plants.find(p=>p.scientific==='Asclepias verticillata')!;
 assert.equal(milkweed.spreading.rank,4);
 assert.ok(milkweed.research.wildlifeProfile?.hosts.includes('Monarch butterfly'));
 assert.ok(plants.find(p=>p.scientific==='Actaea pachypoda')?.soilProfile.notes.includes('poisonous'));
 assert.equal(plants.find(p=>p.scientific==='Aesculus glabra')?.group,'Tree');
});

test('Prairie and woodland additions verify species, scope, credits and seasonal traits',()=>{
 const names=['Baptisia bracteata','Baptisia alba','Blephilia ciliata','Camassia scilloides','Coreopsis tripteris','Cornus florida','Carex bicknellii','Arnoglossum atriplicifolium'];
 for(const name of names){
  const p=plants.find(p=>p.scientific===name)!;
  assert.ok(p,name);assert.equal(p.rank,null);
  assert.ok(p.research.regions.some(r=>r.regionId==='epa-72'&&r.status==='listed-native'));
  assert.equal(p.research.localOccurrence?.status,name==='Carex bicknellii'?'state-only':'nearby');
  assert.equal(p.research.photos.length,1);
  assert.ok(p.research.photos.every(x=>/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(x.url)&&x.author&&x.licenseUrl.startsWith('https://')));
  assert.ok(p.research.dimensionsFt&&p.research.spacingFt&&p.research.rootProfile&&p.research.wildlifeProfile);
 }
 const bulb=plants.find(p=>p.scientific==='Camassia scilloides')!;
 assert.ok(bulb.research.functionalRoles.includes('Spring ephemeral'));assert.ok(bulb.research.seasonalProfile?.dormancy);
 assert.equal(plants.find(p=>p.scientific==='Coreopsis tripteris')?.spreading.rank,4);
 assert.equal(plants.find(p=>p.scientific==='Cornus florida')?.group,'Tree');
});

test('Babler County batch has distinct taxa and verified licensed photos without claiming EPA 72 listing',()=>{
 const ids=['monarda-bradburiana','scrophularia-marilandica','hypericum-prolificum','geum-canadense','silene-virginica','sisyrinchium-angustifolium'];
 for(const id of ids){
  const p=plants.find(x=>x.id===id)!;
  assert.ok(p);
  assert.equal(p.research.localOccurrence?.status,'st-louis');
  assert.equal(p.research.regions[0].status,'unverified');
  assert.ok(p.research.localOccurrence?.sources[0].includes('Babler-List-1.pdf#page='));
  assert.equal(p.research.photos.length,1);
  assert.ok(p.research.photos[0].licenseUrl.startsWith('https://creativecommons.org/licenses/'));
 }
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
});

test('Native pollinator and spring woodland batch has county and EPA evidence plus licensed photos',()=>{
 const ids=['asclepias-purpurascens','asclepias-viridiflora','cirsium-discolor','arisaema-dracontium','delphinium-tricorne','chamaecrista-fasciculata'];
 for(const id of ids){
  const p=plants.find(x=>x.id===id)!;
  assert.ok(p);
  assert.equal(p.research.localOccurrence?.status,'st-louis');
  assert.equal(p.research.regions[0].status,'listed-native');
  assert.equal(p.research.photos.length,1);
  assert.ok(p.research.photos[0].licenseUrl.startsWith('https://'));
 }
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
 const pea=plants.find(x=>x.id==='chamaecrista-fasciculata')!;
 assert.ok(pea.research.functionalRoles.includes('Annual'));
});

test('Tree, shrub and vine groups are separate from the herbaceous mix',()=>{
 const types=['Tree','Shrub','Vine'] as const;
 assert.deepEqual(types.map(g=>plants.filter(p=>p.group===g).length),[35, 54, 23]);
 assert.equal(plants.filter(p=>!isHerbaceousGroup(p.group)).length,112);
 assert.equal(plants.find(p=>p.id==='quercus-bicolor')?.group,'Tree');
 assert.equal(plants.find(p=>p.id==='cephalanthus-occidentalis')?.group,'Shrub');
 assert.equal(plants.find(p=>p.id==='passiflora-lutea')?.group,'Vine');
 const excluded=plants.filter(p=>!isHerbaceousGroup(p.group));
 assert.deepEqual(distribute(plants,excluded.map(p=>p.id),defaults),[]);
 for(const p of excluded)assert.ok(p.research.functionalRoles.includes(p.group));
 const valid=plants.find(p=>isHerbaceousGroup(p.group))!;
 const saved=readSimpleSave(JSON.stringify({settings:defaults,mix:[{id:valid.id,qty:2},...excluded.map(p=>({id:p.id,qty:1}))]}),plants);
 assert.deepEqual(saved?.mix,[{id:valid.id,qty:2}]);
});

test('New woody batch has separate groups, regional evidence and licensed photographs',()=>{
 const batch=[['acer-rubrum','Tree','st-louis'],['carya-ovata','Tree','st-louis'],['cornus-drummondii','Shrub','st-louis'],['amorpha-fruticosa','Shrub','state-only'],['celastrus-scandens','Vine','st-louis'],['aristolochia-tomentosa','Vine','nearby']] as const;
 for(const [id,group,occurrence] of batch){
  const p=plants.find(p=>p.id===id)!;
  assert.ok(p);assert.equal(p.group,group);assert.equal(p.research.regions[0].status,'listed-native');assert.equal(p.research.localOccurrence?.status,occurrence);assert.equal(p.research.photos.length,1);
  assert.ok(p.research.photos[0].licenseUrl.startsWith('https://creativecommons.org/licenses/'));assert.ok(p.research.functionalRoles.includes(group));
 }
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
});

test('Second woody batch has distinct groups, local checklist evidence and reusable photographs',()=>{
 const batch=[['celtis-occidentalis','Tree'],['quercus-alba','Tree'],['viburnum-prunifolium','Shrub'],['ribes-missouriense','Shrub'],['campsis-radicans','Vine'],['vitis-riparia','Vine']] as const;
 for(const [id,group] of batch){
  const p=plants.find(p=>p.id===id)!;
  assert.ok(p);assert.equal(p.group,group);assert.equal(p.research.regions[0].status,id==='campsis-radicans'?'unverified':'listed-native');
  assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.photos.length,1);
  assert.ok(p.research.photos[0].licenseUrl.startsWith('https://'));assert.ok(p.research.functionalRoles.includes(group));
 }
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
});

test('Mixed prairie and woodland batch retains local and regional evidence, roles and credited images',()=>{
 const batch=[['rudbeckia-triloba','Seasonal'],['ratibida-pinnata','Seasonal'],['rudbeckia-laciniata','Structure'],['solidago-nemoralis','Seasonal'],['rhus-aromatica','Shrub'],['tilia-americana','Tree']] as const;
 for(const [id,group] of batch){const p=plants.find(p=>p.id===id)!;assert.ok(p);assert.equal(p.group,group);assert.equal(p.research.regions[0].status,'listed-native');assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.photos.length,1);assert.ok(p.research.photos[0].licenseUrl.startsWith('https://creativecommons.org/licenses/'));assert.ok(p.research.functionalRoles.includes(group))}
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
});

test('six new local native profiles include licensed photos and separate woody classes',()=>{
 const expected=[['eupatorium-serotinum','Seasonal'],['rudbeckia-hirta','Seasonal'],['solidago-rigida','Seasonal'],['symphyotrichum-lateriflorum','Seasonal'],['quercus-rubra','Tree'],['viburnum-rufidulum','Shrub']];
 for (const [id,group] of expected){const p=plants.find(x=>x.id===id)!;assert.equal(p.group,group);assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.regions[0].status,'listed-native');assert.ok(p.research.photos.every(photo=>photo.licenseUrl.startsWith('https://creativecommons.org/')));assert.equal(p.research.photos.length,1);}
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
});

test('new spring and wildlife batch has unique taxa, licensed photos, and discrete tree shrub vine roles',()=>{
 const expected=[['prunus-serotina','Tree'],['ilex-decidua','Shrub'],['vitis-aestivalis','Vine'],['hypoxis-hirsuta','Seasonal'],['impatiens-capensis','Seasonal']];
 for (const [id,group] of expected){const p=plants.find(x=>x.id===id)!;assert.equal(p.group,group);assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.regions[0].status,'listed-native');assert.equal(p.research.photos.length,1);assert.ok(p.research.photos.every(photo=>photo.licenseUrl.startsWith('https://creativecommons.org/')));}
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
 assert.ok(plants.find(p=>p.id==='impatiens-capensis')!.habit.startsWith('Annual'));
});

test('new glade and woodland batch has local evidence, licensed images, and distinct growth forms',()=>{
 const expected=[['prunus-americana','Shrub'],['quercus-muehlenbergii','Tree'],['vitis-vulpina','Vine'],['helianthus-divaricatus','Seasonal'],['viola-pedata','Seasonal']];
 for (const [id,group] of expected){const p=plants.find(x=>x.id===id)!;assert.equal(p.group,group);assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.regions[0].status,'listed-native');assert.equal(p.research.photos.length,1);assert.ok(p.research.photos.every(photo=>photo.licenseUrl.startsWith('https://creativecommons.org/')));}
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
 assert.equal(plants.find(p=>p.id==='vitis-vulpina')!.research.spacingFt,null);
});

test('new woodland and moist site species have regional evidence and credited photographs',()=>{
 const expected=[['quercus-palustris','Tree'],['ptelea-trifoliata','Shrub'],['hydrophyllum-appendiculatum','Seasonal'],['solidago-ulmifolia','Seasonal'],['impatiens-pallida','Seasonal']];
 for (const [id,group] of expected){const p=plants.find(x=>x.id===id)!;assert.equal(p.group,group);assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.regions[0].status,'listed-native');assert.equal(p.research.photos.length,1);assert.ok(p.research.photos.every(photo=>photo.licenseUrl.startsWith('https://creativecommons.org/')));}
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
 assert.deepEqual(plants.find(p=>p.id==='hydrophyllum-appendiculatum')!.research.spacingFt,[1,1.5]);
 assert.ok(plants.find(p=>p.id==='impatiens-pallida')!.habit.startsWith('Annual'));
});

test('Next dry woodland batch has local and regional evidence, original photo credits and separate woody types',()=>{
 const batch=[['quercus-velutina','Tree'],['euonymus-atropurpureus','Shrub'],['smilax-tamnoides','Vine'],['penstemon-pallidus','Seasonal'],['silene-stellata','Seasonal']] as const;
 for(const [id,group] of batch){
  const p=plants.find(p=>p.id===id)!;
  assert.ok(p,id);assert.equal(p.group,group);assert.equal(p.research.regions[0].status,'listed-native');
  assert.equal(p.research.localOccurrence?.status,'st-louis');assert.equal(p.research.photos.length,1);
  assert.ok(p.research.photos[0].author&&p.research.photos[0].licenseUrl.startsWith('https://'));
  assert.ok(p.research.functionalRoles.includes(group));
 }
 const greenbrier=plants.find(p=>p.id==='smilax-tamnoides')!;
 assert.ok(greenbrier.research.localOccurrence?.note.includes('Smilax hispida'));
 assert.equal(greenbrier.research.spacingFt,null);
 assert.ok(!plants.some(p=>p.scientific.toLowerCase()==='smilax hispida'));
 assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
});

test('Catalog contains no retired third-party published ratings and retains independent sources',()=>{
 assert.ok(plants.every(p=>p.published===null));
 assert.ok(plants.every(p=>p.sources.length>0));
 assert.ok(plants.every(p=>p.rank===null||p.evidence!=='Published example'));
 assert.equal(plants.length,302);
 assert.equal(plants.reduce((n,p)=>n+p.research.photos.length,0),258);
});
