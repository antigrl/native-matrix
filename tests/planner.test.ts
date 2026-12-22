import {isHerbaceousGroup} from '../src/lib/planner.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateMvp, exportMvpPlan, formatFeet, spacingEstimate, suggestFit, allocate, capacity, defaults, generate, makeGrid, ratios, suitable, matchesGrouping, matchesSpread, matchesSite, soilMatches, soilTextures, drainageMatches, normalize, selectPlants, isFern, matchesBloom, foliageHabit, regionStatus, regionListed, localOccurrenceStatus, matchesLocalOccurrence, matchesRoot, matchesWildlife, matchesSeasonal, matchesPlantSearch, rootTypes, groupedGrid, neighborScreen, exportPlan, type Plant } from '../src/lib/planner.ts';
const plants=JSON.parse(fs.readFileSync(new URL('../src/data/plants.json',import.meta.url),'utf8')) as Plant[];
test('Unique plants, valid sources and ratings',()=>{assert.ok(plants.length>=54);assert.equal(new Set(plants.map(p=>p.id)).size,plants.length);assert.ok(plants.every(p=>p.rank===null||[1,2,3,4].includes(p.rank)));assert.ok(plants.every(p=>p.sources.every(s=>s.startsWith('https://'))))});
test('capacity, ratios and exact allocation',()=>{assert.equal(capacity(defaults),96);assert.equal(capacity({...defaults,spacing:24}),24);assert.deepEqual(allocate(96,[60,15,25]),[58,14,24]);assert.deepEqual(ratios({...defaults,matrixRatio:90,structureRatio:30}),{Matrix:90,Structure:10,Seasonal:0})});
test('sun and shade mixes match conditions, allocation and spread',()=>{for(const light of ['s','p','h'] as const){const s={...defaults,light};const mix=generate(plants,s);assert.equal(mix.reduce((a,b)=>a+b.qty,0),capacity(s));assert.ok(mix.every(x=>suitable(plants.find(p=>p.id===x.id)!,s)));assert.ok(mix.every(x=>isHerbaceousGroup(plants.find(p=>p.id===x.id)?.group)))}});
test('grid counts preserve small exact allocation; scale and blank spots',()=>{const mix=[{id:'a',qty:3},{id:'b',qty:2}];const grid=makeGrid(mix,7,17);assert.equal(grid.length,7);assert.equal(grid.filter(x=>x==='a').length,3);assert.equal(grid.filter(x=>x===null).length,2);assert.equal(makeGrid(mix,1000,17).length,192);assert.deepEqual(makeGrid(mix,7,17),grid)});
test('CSV includes source data and safely quotes formula-like names',()=>{const mix=generate(plants,defaults);const csv=exportPlan(plants,mix,{...defaults,name:'=1+1'});assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes('Published rating'));assert.ok(csv.includes('https://'))});

test('Independent grouping and spread filters include unknowns only as configured',()=>{
 assert.ok(plants.every(p=>matchesGrouping(p,{...defaults,grouping:0})&&matchesSpread(p,{...defaults,maxSpread:0,allowUnknownSpread:false})));
 assert.ok(plants.filter(p=>p.spreading.rank===null).every(p=>!matchesSpread(p,{...defaults,allowUnknownSpread:false})));
 const differing=plants.find(p=>p.grouping.rank===3&&p.spreading.rank===2)!;
 assert.ok(differing);assert.ok(matchesGrouping(differing,{...defaults,grouping:3}));assert.ok(matchesSpread(differing,{...defaults,maxSpread:2}));assert.ok(!matchesSpread(differing,{...defaults,maxSpread:1}));
 for(const p of plants)for(const t of [p.grouping,p.spreading]){assert.ok(t.rank===null||[1,2,3,4].includes(t.rank));assert.ok(t.basis);if(t.rank!==null)assert.ok(t.sources.length&&t.sources.every(s=>s.startsWith('https://')))}
});
test('All soil profiles have a documented type and source',()=>{for(const p of plants){assert.ok(p.soilProfile.texture.length,p.name);assert.ok(p.soilProfile.texture.every(t=>soilTextures.includes(t)));assert.ok(p.soilProfile.preferred.every(t=>p.soilProfile.texture.includes(t)));assert.ok(p.soilProfile.sources.length);assert.ok(p.soilProfile.sources.every(s=>s.startsWith('https://')));assert.ok(soilMatches(p,'any'));assert.equal(soilMatches(p,'Clay'),p.soilProfile.texture.includes('Clay'))}const settings={...defaults,texture:'Clay' as const,maxSpread:0};assert.ok(generate(plants,settings).every(x=>matchesSite(plants.find(p=>p.id===x.id)!,settings))) });

test('regional research is explicit and new dimensions and photos have references',()=>{
 for(const p of plants){
  assert.ok(p.research.regions.length);
  assert.ok(p.research.regions.every(r=>['listed-native','unverified','not-in-list','species-level-only'].includes(r.status)&&r.source.startsWith('https://')));
  const d=p.research.dimensionsFt;
  if(d){for(const range of [d.height,d.spread])assert.ok(range.length===2&&range[0]>0&&range[0]<=range[1]);assert.ok(d.source.startsWith('https://'))}
  if(p.research.spacingFt)assert.ok(p.research.spacingBasis);
  for(const photo of p.research.photos){assert.ok(photo.alt&&photo.author&&photo.license);assert.ok([photo.source,photo.url,photo.licenseUrl].every(u=>u.startsWith('https://')))}
 }
});

test('spring ephemerals are supplementary and not automatically allocated as permanent cover',()=>{
 const ephemeral=plants.filter(p=>p.research.functionalRoles.includes('Spring ephemeral'));
 assert.ok(ephemeral.length>=5);assert.ok(ephemeral.every(p=>p.group==='Seasonal'&&p.rank===null));
 for(const light of ['s','p','h'] as const)assert.ok(generate(plants,{...defaults,light,maxSpread:0}).every(x=>!ephemeral.some(p=>p.id===x.id)));
});

test('Prairie batch has nine distinct regionally listed profiles and legacy ratings are not substituted for grouping',()=>{
 const names=['Coreopsis palmata','Eryngium yuccifolium','Echinacea purpurea','Liatris pycnostachya','Monarda fistulosa','Silphium laciniatum','Silphium terebinthinaceum','Penstemon digitalis','Heliopsis helianthoides'];
 for(const name of names){const p=plants.find(p=>p.scientific===name)!;assert.ok(p,name);assert.ok(p.research.regions.some(r=>r.status==='listed-native'));assert.equal(p.published,null);assert.ok(p.research.dimensionsFt);assert.ok(p.grouping.rank!==null);}
 const csv=exportPlan(plants,generate(plants,defaults),defaults);
 assert.ok(csv.includes('Grouping estimate')&&csv.includes('Spreading estimate')&&csv.includes('Legacy rating'));
});

test('Wetland batch adds twelve regionally listed, researched species with explicit drainage',()=>{
 const names=['Caltha palustris','Eupatorium perfoliatum','Eutrochium fistulosum','Helenium autumnale','Hibiscus moscheutos','Iris virginica','Physostegia virginiana','Saururus cernuus','Verbena hastata','Veronicastrum virginicum','Symphyotrichum novae-angliae','Silphium perfoliatum'];
 for(const name of names){const p=plants.find(p=>p.scientific===name)!;assert.ok(p,name);assert.ok(p.research.regions.some(r=>r.status==='listed-native'));assert.ok(p.soilProfile.drainage.length&&p.research.dimensionsFt&&p.grouping.rank!==null);assert.equal(p.published,null)}
});
test('Drainage filter distinguishes moist soil from standing water, preserves legacy defaults and controls generation',()=>{
 const get=(name:string)=>plants.find(p=>p.scientific===name)!;
 const aster=get('Symphyotrichum novae-angliae'),iris=get('Iris virginica'),lizard=get('Saururus cernuus');
 assert.ok(drainageMatches(aster,'Moist'));assert.ok(!drainageMatches(aster,'Frequent Standing Water'));
 assert.ok(drainageMatches(iris,'Frequent Standing Water'));assert.ok(drainageMatches(lizard,'Frequent Standing Water'));
 assert.equal(normalize({...defaults,drainage:undefined!}).drainage,'any');
 const wet={...defaults,soil:'w' as const,maxSpread:0,drainage:'Frequent Standing Water' as const};
 const mix=generate(plants,wet);assert.ok(mix.length>0);assert.ok(mix.every(x=>matchesSite(plants.find(p=>p.id===x.id)!,wet)));
 assert.ok(selectPlants([iris,lizard],{...wet,drainage:'any'}).length===0);
 assert.ok(selectPlants([iris,lizard],wet).length>0);
 assert.equal(selectPlants([iris,lizard],{...wet,drainage:'Occasionally Wet'}).length,0);
 assert.ok(exportPlan(plants,mix,wet).includes('"Drainage / water","Frequent Standing Water"'));
});

test('Woodland batch adds sixteen regionally listed plants with sourced dimensions',()=>{
 const names=['Adiantum pedatum','Dryopteris marginalis','Dryopteris goldieana','Matteuccia struthiopteris','Onoclea sensibilis','Osmundastrum cinnamomeum','Osmunda spectabilis','Phegopteris hexagonoptera','Cystopteris protrusa','Asarum canadense','Actaea racemosa','Sedum ternatum','Stylophorum diphyllum','Maianthemum racemosum','Polygonatum biflorum','Hydrophyllum virginianum'];
 for(const name of names){const p=plants.find(p=>p.scientific===name)!;assert.ok(p,name);assert.ok(p.research.regions.some(r=>r.status==='listed-native'));assert.ok(p.research.dimensionsFt&&p.soilProfile.drainage.length&&p.grouping.rank!==null);assert.equal(p.published,null);}
});
test('Ferns are selectable foliage plants and never mistaken for missing bloom data',()=>{
 const ferns=plants.filter(isFern);assert.equal(ferns.length,10);
 assert.equal(ferns.filter(p=>foliageHabit(p)==='Evergreen').length,2);
 for(const p of ferns){assert.ok(p.months.length===0);assert.ok(matchesBloom(p,'all'));assert.ok(matchesBloom(p,'nonflowering'));assert.ok(!matchesBloom(p,'unknown'));for(let m=1;m<=12;m++)assert.ok(!matchesBloom(p,String(m)));}
 const unknown=plants.find(p=>!isFern(p)&&p.months.length===0)!;assert.ok(unknown);assert.ok(matchesBloom(unknown,'unknown'));assert.ok(!matchesBloom(unknown,'nonflowering'));
 const fern=ferns.find(p=>p.scientific==='Dryopteris marginalis')!;
 const settings={...defaults,light:'h' as const,soil:'m' as const};assert.ok(selectPlants([fern],settings).includes(fern.id));
 const csv=exportPlan(plants,[{id:fern.id,qty:1}],settings);assert.ok(csv.includes('Non-flowering (spores)')&&csv.includes('Evergreen')&&csv.includes('Foliage habit'));
});

test('Reviewed regional evidence does not overstate exact listing; auto-selection is opt-in',()=>{
 const reviewed=plants.filter(p=>!regionListed(p));assert.equal(reviewed.length,19);
 assert.equal(reviewed.filter(p=>regionStatus(p)==='not-in-list').length,11);assert.equal(reviewed.filter(p=>regionStatus(p)==='species-level-only').length,1);assert.equal(reviewed.filter(p=>regionStatus(p)==='unverified').length,7);
 for(const p of reviewed){const r=p.research.regions[0];assert.ok(r.note&&r.supplementalSources?.length);assert.ok(r.supplementalSources.every(u=>u.startsWith('https://')))}
 const candidate=reviewed.find(p=>p.scientific==='Conoclinium coelestinum')!;
 const s={...defaults,light:candidate.light[0],soil:candidate.soil[0],maxSpread:0};
 assert.equal(selectPlants([candidate],s).length,0);
 assert.ok(selectPlants([candidate],{...s,includeUnverifiedRegion:true}).includes(candidate.id));
 assert.equal(normalize({...defaults,includeUnverifiedRegion:undefined as unknown as boolean}).includeUnverifiedRegion,false)
});
test('Root profiles are documented, filterable, and separate from grouping and spreading',()=>{
 const profiles=plants.filter(p=>p.research.rootProfile);assert.equal(profiles.length,239);
 for(const p of profiles){const root=p.research.rootProfile!;assert.ok(root.types.length&&root.types.every(t=>rootTypes.includes(t)));assert.ok(root.description&&root.designNote&&root.sources.length&&root.sources.every(u=>u.startsWith('https://')));assert.ok(matchesRoot(p,root.types[0]));assert.ok(!matchesRoot(p,'unknown'))}
 const unknown={...plants[0],research:{...plants[0].research,rootProfile:undefined}};assert.ok(matchesRoot(unknown,'unknown'));assert.ok(!matchesRoot(unknown,'Taproot'));
 const csv=exportPlan(plants,[{id:profiles[0].id,qty:1}],defaults);assert.ok(csv.includes('Root sources')&&csv.includes('Regional evidence')&&csv.includes(profiles[0].research.rootProfile!.description));
});
test('Grouping preview preserves scaled counts, blank spots and deterministic seeds',()=>{
 const mix=[{id:plants[0].id,qty:10},{id:plants[1].id,qty:6},{id:plants[2].id,qty:3}];const grid=makeGrid(mix,24,81);const g=groupedGrid(grid,5,plants,81);
 assert.deepEqual(g.slice().sort(),grid.slice().sort());assert.deepEqual(groupedGrid(grid,5,plants,81),g);
 assert.deepEqual(groupedGrid([],5,plants,81),[]);
 const p={...plants[0],grouping:{...plants[0].grouping,rank:4}};
 const patch=groupedGrid(makeGrid([{id:p.id,qty:4}],16,17),4,[p],17);
 const indices=patch.flatMap((id,i)=>id?[i]:[]);assert.equal(indices.length,4);
 assert.ok(indices.every(i=>indices.some(j=>i!==j&&(Math.abs(i-j)===4||Math.floor(i/4)===Math.floor(j/4)&&Math.abs(i-j)===1))));
});

test('Ecological profile backfill and neighbor screening',()=>{const profiles=plants.filter(p=>p.research.wildlifeProfile);assert.equal(profiles.length,238);assert.equal(plants.filter(p=>p.research.seasonalProfile?.foliage||p.research.seasonalProfile?.dormancy||p.research.seasonalProfile?.winter||p.research.seasonalProfile?.growthSeason||p.research.seasonalProfile?.fallColor).length,282);const a={...plants[0],spreading:{...plants[0].spreading,rank:1}},b={...plants[1],spreading:{...plants[1].spreading,rank:4}};assert.ok(neighborScreen(a,b).some(n=>n.startsWith('Contrasting')));for(const p of plants)assert.ok(p.research.growingResources?.every(u=>u.startsWith('https://')));});

 test('Wildlife profiles distinguish documented benefits from named host records',()=>{
 for(const p of plants){const w=p.research.wildlifeProfile;if(!w)continue;assert.ok(w.hosts.length||w.benefits.length);assert.ok(w.sources.length&&w.sources.every(u=>u.startsWith('https://')));}
 const betony=plants.find(p=>p.id==='pedicularis-canadensis')!;assert.ok(betony.research.rootProfile?.description.includes('parasitize'));
 const cup=plants.find(p=>p.id==='silphium-perfoliatum')!;assert.deepEqual(cup.research.rootProfile?.types,['Taproot','Rhizomatous']);
 });

test('Extended root filters and ecological CSV include sourced, separately labelled traits',()=>{
 const stone=plants.find(p=>p.id==='sedum-ternatum')!;
 assert.ok(matchesRoot(stone,'Stem rooting'));
 assert.ok(matchesRoot(stone,'Surface / shallow roots'));
 assert.ok(!matchesRoot(stone,'Stoloniferous'));
 const csv=exportPlan(plants,[{id:stone.id,qty:1}],defaults);
 for(const v of ['Wildlife hosts','Wildlife benefits','Wildlife sources','Seasonal foliage','Dormancy','Winter interest','Growth season','Fall color','Seasonal sources',stone.research.wildlifeProfile!.benefits[0],stone.research.seasonalProfile!.winter!])assert.ok(csv.includes(v),v);
 for(const plant of plants){const s=plant.research.seasonalProfile;if(s&&(s.foliage||s.dormancy||s.winter||s.growthSeason||s.fallColor))assert.ok(s.sources.length&&s.sources.every(u=>u.startsWith('https://')),plant.id);}
});

test('Ecological filters preserve unknowns and distinguish host evidence from other benefits',()=>{
 const get=(s:string)=>plants.find(p=>p.scientific===s)!;
 const violet=get('Viola sororia'),mint=get('Blephilia hirsuta'),grass=get('Andropogon gerardii'),aster=get('Symphyotrichum oblongifolium');
 assert.ok(matchesSeasonal(violet,'deciduous'));assert.ok(matchesSeasonal(mint,'evergreen'));
 assert.ok(matchesSeasonal(grass,'warm'));assert.ok(matchesSeasonal(aster,'winter'));assert.ok(!matchesSeasonal(aster,'evergreen'));
 assert.equal(plants.filter(p=>matchesSeasonal(p,'unknown')).length,20);
 const host=plants.find(p=>p.research.wildlifeProfile!.hosts.length)!;
 const context=plants.find(p=>!p.research.wildlifeProfile!.hosts.length)!;
 assert.ok(matchesWildlife(host,'host'));assert.ok(!matchesWildlife(context,'host'));assert.ok(matchesWildlife(context,'benefit'));
 assert.ok(matchesPlantSearch(host,host.research.wildlifeProfile!.hosts[0]));
 const missing={...host,research:{...host.research,wildlifeProfile:undefined,seasonalProfile:undefined}};
 assert.ok(matchesWildlife(missing,'unknown'));assert.ok(matchesSeasonal(missing,'unknown'));assert.ok(!matchesWildlife(missing,'host'));
});

test('Research-backed garden grouping is complete; spreading unknowns stay explicit',()=>{
 assert.equal(plants.filter(p=>p.grouping.rank!==null).length,253);
 assert.equal(plants.filter(p=>p.spreading.rank!==null).length,239);
 for(const p of plants){assert.ok(p.grouping.basis&&p.grouping.sources.length);if(p.spreading.rank!==null)assert.ok(p.spreading.basis&&p.spreading.sources.length);}
 const tree=plants.find(p=>p.scientific==='Platanus occidentalis')!;
 assert.equal(tree.grouping.rank,1);assert.equal(tree.spreading.rank,3);
 const sedge=plants.find(p=>p.scientific==='Carex brevior')!;
 assert.equal(sedge.grouping.rank,2);assert.equal(sedge.spreading.rank,1);
 const conflict=plants.find(p=>p.scientific==='Thalictrum dioicum')!;
 assert.equal(conflict.spreading.rank,null);assert.ok(conflict.spreading.basis.includes('Conflicting evidence'));
 const yellow=plants.find(p=>p.scientific==='Taenidia integerrima')!;
 assert.ok(matchesSeasonal(yellow,'deciduous'));
});
test('Neighbor height screen uses documented size ranges and full-sun-only evidence',()=>{
 const a={...plants[0],research:{...plants[0].research,dimensionsFt:{height:[12,20],spread:[6,8],source:'https://example.org'}}};
 const b:Plant={...plants[1],light:['s'],research:{...plants[1].research,dimensionsFt:{height:[1,3],spread:[1,2],source:'https://example.org'}}};
 assert.ok(neighborScreen(a,b).some(n=>n.startsWith('Height contrast')));
 assert.ok(neighborScreen(b,a).some(n=>n.startsWith('Height contrast')));
 assert.ok(!neighborScreen(a,{...b,light:['s','p']}).some(n=>n.startsWith('Height contrast')));
 assert.ok(!neighborScreen(a,{...b,research:{...b.research,dimensionsFt:null}}).some(n=>n.startsWith('Height contrast')));
});

test('County evidence has explicit scope and does not promote unmatched regional records',()=>{
 const get=(n:string)=>plants.find(p=>p.scientific===n)!;
 const blue=get('Amsonia illustris'),coneflower=get('Echinacea simulata'),smoke=get('Geum triflorum');
 assert.equal(plants.filter(p=>p.research.localOccurrence).length,285);
 assert.equal(plants.filter(p=>matchesLocalOccurrence(p,'st-louis')).length,184);
 assert.equal(plants.filter(p=>matchesLocalOccurrence(p,'nearby')).length,88);
 assert.equal(localOccurrenceStatus(blue),'st-louis');assert.equal(regionStatus(blue),'not-in-list');
 assert.equal(localOccurrenceStatus(coneflower),'nearby');assert.equal(localOccurrenceStatus(smoke),'origin-uncertain');
 assert.ok(!regionListed(coneflower));assert.ok(matchesLocalOccurrence(blue,'all'));
 assert.ok(blue.research.localOccurrence!.note.includes('297129'));
 for(const p of plants.filter(p=>p.research.localOccurrence)){const l=p.research.localOccurrence!;assert.ok(l.location&&l.note&&l.checked&&l.sources.length&&l.sources.every(u=>u.startsWith('https://')))}
 const csv=exportPlan(plants,[{id:blue.id,qty:1}],defaults);assert.ok(csv.includes('Occurrence sources')&&csv.includes('297129')&&csv.includes('St. Louis County evidence'));
 assert.equal(plants.filter(p=>p.research.photos.length).length,257);
 assert.equal(plants.reduce((n,p)=>n+p.research.photos.length,0),258);
});

test('Historical field-checklist evidence is distinguishable from voucher evidence',()=>{
 const get=(name:string)=>plants.find(p=>p.scientific===name)!;
 const checklist=plants.filter(p=>p.research.localOccurrence?.note.startsWith('Missouri Native Plant Society'));
 assert.equal(checklist.length,192);
 for(const plant of checklist){
  assert.ok(plant.research.localOccurrence!.note.includes('not an individually verified voucher'));
  assert.ok(plant.research.localOccurrence!.sources.some(u=>u.includes('Plant-List-Sources-1.pdf')));
  assert.ok(plant.research.localOccurrence!.sources.some(u=>/#page=\d+$/.test(u)));
 }
 const joe=get('Eutrochium fistulosum');
 assert.equal(localOccurrenceStatus(joe),'nearby');
 assert.ok(joe.research.localOccurrence!.note.includes('non-wild origin'));
 assert.equal(localOccurrenceStatus(get('Callirhoe involucrata')),'origin-uncertain');
 assert.equal(plants.filter(p=>regionListed(p)).length,283);
});

test('MVP generation does not depend on hidden spreading or wildlife research',()=>{
 const settings={...defaults,maxSpread:1,allowUnknownSpread:false};
 const original=generateMvp(plants,settings);
 const changed=plants.map(p=>({...p,spreading:{...p.spreading,rank:4},research:{...p.research,wildlifeProfile:undefined}}));
 assert.deepEqual(generateMvp(changed,settings),original);
 assert.deepEqual(generateMvp(plants,{...settings,maxSpread:0,allowUnknownSpread:true}),original);
 const csv=exportMvpPlan(plants,original,settings);
 assert.ok(csv.includes('Mature width')&&csv.includes('Grouping estimate')&&csv.includes('Plant references'));
 assert.ok(!csv.includes('Spreading estimate')&&!csv.includes('Wildlife hosts')&&!csv.includes('Occurrence sources'));
 assert.equal(formatFeet(undefined),'Not documented');
 assert.equal(formatFeet([1,2]),'1–2 ft');
});

test('Spacing estimates aggregate documented square-grid footprints, exclude unknown and woody plants',()=>{
 const cardinal=plants.find(p=>p.id==='lobelia-cardinalis')!;
 const woody=plants.find(p=>p.id==='cephalanthus-occidentalis')!;
 const unknown=plants.find(p=>p.id==='carex-blanda')!;
 const missing=plants.map(p=>p.id===unknown.id?{...p,research:{...p.research,spacingFt:null}}:p);
 assert.deepEqual(spacingEstimate(missing,[{id:cardinal.id,qty:4},{id:woody.id,qty:10},{id:unknown.id,qty:2}]),{minSqFt:4,maxSqFt:16,knownCount:4,unknownCount:2});
 assert.deepEqual(spacingEstimate(plants,[]),{minSqFt:0,maxSqFt:0,knownCount:0,unknownCount:0});
 assert.ok(exportMvpPlan(plants,[{id:cardinal.id,qty:4}],defaults).includes('4–16'));
});
test('Practical dimension coverage has source-linked ranges and maintains missing values',()=>{
 assert.equal(plants.filter(p=>p.research.dimensionsFt).length,274);
 assert.equal(plants.filter(p=>p.research.spacingFt).length,246);
 for(const p of plants){const d=p.research.dimensionsFt;if(d){for(const range of [d.height,d.spread]){assert.equal(range.length,2);assert.ok(range[0]>0&&range[1]>=range[0]);}assert.ok(d.source.startsWith('https://'));}}
});

test('Species fit preserves proportions approximately and never adds or silently changes quantities',()=>{
 const a=plants.find(p=>p.id==='lobelia-cardinalis')!,b=plants.find(p=>p.id==='sporobolus-heterolepis')!;
 const mix=[{id:a.id,qty:8},{id:b.id,qty:8}];
 const fit=suggestFit(plants,mix,{...defaults,width:4,length:4})!;
 assert.ok(fit.area<=16+1e-8);assert.ok(fit.total<16);assert.ok(fit.mix.every((x,i)=>x.qty<=mix[i].qty));assert.deepEqual(mix,[{id:a.id,qty:8},{id:b.id,qty:8}]);
 const fills=suggestFit(plants,mix,{...defaults,width:100,length:100})!;
 assert.deepEqual(fills.mix,mix);
 assert.equal(suggestFit(plants,[],defaults),null);
 assert.equal(suggestFit(plants.map(p=>p.id===a.id?{...p,research:{...p.research,spacingFt:null}}:p),mix,defaults),null);
 const none=suggestFit(plants,[{id:b.id,qty:1}],{...defaults,width:1,length:1})!;
 assert.equal(none.total,0);assert.deepEqual(none.omitted,[b.id]);
});

test('Spacing assumptions use range endpoints and midpoint; exported basis records applied choice',()=>{
 const p=plants.find(p=>p.id==='lobelia-cardinalis')!;
 const mix=[{id:p.id,qty:16}],s={...defaults,width:4,length:4};
 const close=suggestFit(plants,mix,s,'close')!,mid=suggestFit(plants,mix,s)!,wide=suggestFit(plants,mix,s,'wide')!;
 assert.equal(close.total,16);
 assert.equal(mid.total,7);
 assert.equal(wide.total,4);
 assert.ok([close,mid,wide].every(r=>r.area<=16));
 assert.deepEqual(mix,[{id:p.id,qty:16}]);
 assert.ok(exportMvpPlan(plants,wide.mix,s,'species','wide').includes('wider spacing (upper range)'));
});

test('Height bands preserve grid counts and blank positions without changing the input', async()=>{
 const {heightGrid}=await import('../src/lib/planner.ts');
 const low=plants.find(p=>p.id==='lobelia-cardinalis')!,high=plants.find(p=>p.id==='silphium-laciniatum')!;
 const grid=[low.id,null,high.id,low.id,high.id];
 assert.deepEqual(heightGrid(grid,plants),[high.id,null,high.id,low.id,low.id]);
 assert.deepEqual(grid,[low.id,null,high.id,low.id,high.id]);
 assert.deepEqual(heightGrid([],plants),[]);
});

test('MVP data projection preserves source data, plan generation, and export without deferred profiles',async()=>{
 const {projectMvpData}=await import('../src/lib/mvpData.mjs');
 const before=JSON.stringify(plants),projected=projectMvpData(plants) as Plant[];
 for(const [i,p] of projected.entries()){
   assert.equal(p.id,plants[i].id);
   assert.ok(!p.research.localOccurrence&&!p.research.rootProfile&&!p.research.wildlifeProfile&&!p.research.seasonalProfile);
   assert.deepEqual(p.research.photos,plants[i].research.photos);
   assert.deepEqual(p.research.dimensionsFt,plants[i].research.dimensionsFt);
 }
 for(const light of ['s','p','h'] as const){
   const s={...defaults,light};const mix=generateMvp(plants,s);
   assert.deepEqual(generateMvp(projected,s),mix);
   assert.equal(exportMvpPlan(projected,mix,s),exportMvpPlan(plants,mix,s));
 }
 assert.equal(JSON.stringify(plants),before);
 assert.ok(JSON.stringify(projected).length<before.length*0.8);
});

test('Manual placement swaps preserve all quantities and blanks; invalid saved layouts are rejected',async()=>{
 const {swapGridTiles,isGridPermutation}=await import('../src/lib/planner.ts');
 const base=['a','a',null,'b'];
 const changed=swapGridTiles(base,0,2);
 assert.deepEqual(changed,[null,'a','a','b']);
 assert.deepEqual(base,['a','a',null,'b']);
 assert.ok(isGridPermutation(base,changed));
 assert.ok(isGridPermutation(base,swapGridTiles(base,0,3)));
 for(const invalid of [['a','a','a','b'],['a','a',null,'c'],['a',null,'b'],['a','a',{},'b'],null])assert.equal(isGridPermutation(base,invalid),false);
 assert.deepEqual(swapGridTiles(base,-1,2),base);
 assert.deepEqual(swapGridTiles(base,0,4),base);
});
test('Mature height filter uses documented maximum and excludes incomplete dimensions',async()=>{
 const {matchesMatureHeight}=await import('../src/lib/planner.ts');
 const grass=plants.find(p=>p.scientific==='Andropogon gerardii')!;
 assert.equal(matchesMatureHeight(grass,6),false);
 assert.equal(matchesMatureHeight(grass,8),true);
 assert.equal(matchesMatureHeight(grass,0),true);
 assert.equal(matchesMatureHeight({...grass,research:{...grass.research,dimensionsFt:null}},8),false);
});

import { gardenExamples, applyGardenExample } from '../src/lib/planner.ts';
test('Round 3 example sites preserve name and role preferences; unknown example is a no-op',()=>{
 const current={...defaults,name:'My creek border',matrixRatio:75,structureRatio:10,grouping:2,includeUnverifiedRegion:true};
 for(const example of gardenExamples){
  const next=applyGardenExample(current,example.id);
  assert.equal(next.name,current.name);
  assert.equal(next.matrixRatio,75);assert.equal(next.structureRatio,10);
  assert.equal(next.grouping,2);assert.equal(next.includeUnverifiedRegion,true);
  assert.deepEqual(normalize(next),next);
 }
 assert.equal(applyGardenExample(current,'unknown'),current);
});
for(const example of gardenExamples){
 test('Round 3 garden scenario: '+example.label,()=>{
  const settings=applyGardenExample(defaults,example.id);
  const mix=generateMvp(plants,settings);
  assert.ok(mix.length>1);
  assert.equal(mix.reduce((n,x)=>n+x.qty,0),capacity(settings));
  assert.ok(mix.every(x=>{const p=plants.find(p=>p.id===x.id)!;return matchesSite(p,settings)&&regionListed(p)&&isHerbaceousGroup(p.group)}));
  for(const choice of ['close','midpoint','wide'] as const){
   const fit=suggestFit(plants,mix,settings,choice);
   assert.ok(fit&&fit.total>0,example.id+' '+choice);
   assert.ok(fit.area<=settings.width*settings.length+1e-8);
   assert.ok(fit.mix.every((x,i)=>x.qty>=0&&x.qty<=mix[i].qty));
   const grid=makeGrid(fit.mix,fit.total,17);
   assert.equal(grid.length,fit.total);
   for(const x of fit.mix) assert.equal(grid.filter(id=>id===x.id).length,x.qty);
  }
 });
}

import { normalizeQuantity, plantingSpotStatus } from '../src/lib/planner.ts';
test('Touch and typed quantity edits use integer bounds and reject invalid numbers',()=>{
 for(const [input,expected] of [[-1,0],[0,0],[1.4,1],[1.6,2],['3',3],['',0],['bad',0],[Infinity,0],[1000001,1000000]] as const) assert.equal(normalizeQuantity(input),expected);
});
test('Average-spacing count reference distinguishes free spots from overflow',()=>{
 assert.deepEqual(plantingSpotStatus(16,12),{available:4,excess:0});
 assert.deepEqual(plantingSpotStatus(16,16),{available:0,excess:0});
 assert.deepEqual(plantingSpotStatus(16,19),{available:0,excess:3});
});

import { previewGeometry, actualRoleMix } from '../src/lib/planner.ts';
import { decodeSavedPlan } from '../src/lib/savedPlan.ts';
test('Bounded preview grid keeps the prior column order and accessible minimum editor size',()=>{
 for(const [count,width,length] of [[0,4,4],[1,1,20],[16,4,4],[38,3,20],[96,12,8],[192,500,1],[192,1,500]]){
  const g=previewGeometry(count,width,length);
  assert.equal(g.cols,Math.max(1,Math.min(24,Math.max(1,count),Math.round(Math.sqrt(count*width/length)))));
  assert.equal(g.rows,Math.ceil(count/g.cols));
  assert.ok(g.editMin>=g.cols*44+(g.cols-1)*4+24);
  assert.ok(g.previewMax>g.previewMin&&g.editMax>=g.editMin);
  assert.ok(g.previewMax<=g.cols*52+24);
 }
 assert.equal(previewGeometry(38,3,20).cols,2);
 assert.ok(previewGeometry(38,3,20).previewMax<140);
});
test('Actual role summary counts selected herbaceous plants independently of target ratios',()=>{
 const matrix=plants.find(p=>p.group==='Matrix')!,structure=plants.find(p=>p.group==='Structure')!,seasonal=plants.find(p=>p.group==='Seasonal')!,woody=plants.find(p=>!isHerbaceousGroup(p.group))!;
 const s=actualRoleMix(plants,[{id:matrix.id,qty:7},{id:structure.id,qty:2},{id:seasonal.id,qty:1},{id:woody.id,qty:99},{id:'unknown',qty:10}]);
 assert.equal(s.total,10);assert.deepEqual(s.counts,{Matrix:7,Structure:2,Seasonal:1});
 assert.deepEqual(s.percentages.map(x=>x.percent),[70,20,10]);
 assert.ok(actualRoleMix(plants,[]).percentages.every(x=>x.percent===0));
});
test('Saved v1 garden round-trips quantities, placement data, and spacing choice',()=>{
 const settings=applyGardenExample(defaults,'narrow-border'),mix=generateMvp(plants,settings),tiles=makeGrid(mix,capacity(settings),19);
 const record={settings,mix,seed:19,accessible:true,grouped:true,heightBands:false,quantityMode:'species',appliedChoice:'wide',manualLayout:{basis:'original-basis',tiles}};
 assert.deepEqual(decodeSavedPlan(JSON.stringify(record),plants),record);
 assert.deepEqual(decodeSavedPlan(JSON.stringify({...record,mix:[]}),plants)?.mix,[]);
});
test('Invalid saved plan is recognized without accepting corrupted JSON as a new garden',()=>{
 for(const input of ['','no json','null','[]','{}','{"seed":3}','{"settings":null,"mix":null}', '{"mix":[null,{"id":"unknown","qty":3}]}'])assert.equal(decodeSavedPlan(input,plants),null);
});
test('Saved garden repair retains valid plants and legacy settings; rejects malformed fields and woody grid items',()=>{
 const a=plants.find(p=>p.group==='Matrix')!,b=plants.find(p=>p.group==='Seasonal')!,woody=plants.find(p=>!isHerbaceousGroup(p.group))!;
 const saved=decodeSavedPlan(JSON.stringify({settings:{name:42,width:'3',length:-3,light:'bad',soil:'bad',texture:'bad',matrixRatio:'not-a-number',maxRank:3,allowUnknown:false},mix:[null,{}, {id:a.id,qty:'2'}, {id:a.id,qty:4}, {id:b.id,qty:-5}, {id:woody.id,qty:40},{id:'unknown',qty:4}],heightBands:true,grouped:true,manualLayout:{basis:'a',tiles:[{}]}}),plants)!;
 assert.equal(saved.settings.name,defaults.name);assert.equal(saved.settings.width,3);assert.equal(saved.settings.length,1);
 assert.equal(saved.settings.light,defaults.light);assert.equal(saved.settings.soil,defaults.soil);assert.equal(saved.settings.texture,'any');
 assert.equal(saved.settings.maxSpread,3);assert.equal(saved.settings.allowUnknownSpread,false);
 assert.deepEqual(saved.mix,[{id:a.id,qty:6},{id:b.id,qty:0}]);
 assert.equal(saved.heightBands,true);assert.equal(saved.grouped,false);assert.equal(saved.manualLayout,null);
});


test('St. Louis expansion preserves all 38 distinct locally documented candidates',()=>{
 const names=["Packera obovata","Podophyllum peltatum","Thalictrum thalictroides","Erigeron pulchellus","Oxalis violacea","Asclepias quadrifolia","Campanula americana","Hydrophyllum canadense","Carex jamesii","Carex frankii","Carex shortiana","Carex davisii","Carex hirsutella","Muhlenbergia sobolifera","Tridens flavus","Bromus pubescens","Allium stellatum","Glandularia canadensis","Solidago missouriensis","Solidago juncea","Tephrosia virginiana","Lithospermum canescens","Mimulus ringens","Mimulus alatus","Ludwigia alternifolia","Boehmeria cylindrica","Ruellia strepens","Penthorum sedoides","Hydrangea arborescens","Symphoricarpos orbiculatus","Cornus obliqua","Rosa carolina","Diospyros virginiana","Ostrya virginiana","Gymnocladus dioicus","Salix nigra","Apios americana","Amphicarpaea bracteata"];
 const batch=names.map(name=>plants.find(p=>p.scientific===name)!);
 assert.equal(plants.length,302);assert.equal(new Set(plants.map(p=>p.scientific.toLowerCase())).size,plants.length);
 assert.ok(batch.every(p=>p&&localOccurrenceStatus(p)==='st-louis'&&p.rank===null&&p.published===null&&p.sources.length&&p.soilProfile.notes));
 assert.equal(batch.filter(regionListed).length,38);
 assert.equal(regionStatus(batch.find(p=>p.scientific==='Glandularia canadensis')!),'listed-native');
 assert.equal(batch.filter(p=>p.group==='Tree').length,4);assert.equal(batch.filter(p=>p.group==='Shrub').length,4);assert.equal(batch.filter(p=>p.group==='Vine').length,2);
 assert.equal(batch.filter(p=>p.research.photos.length).length,27);
 assert.ok(batch.filter(p=>!p.research.dimensionsFt).every(p=>p.research.spacingFt===null));
});
