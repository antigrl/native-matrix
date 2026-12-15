import { plantableArea, excludedArea, type Obstacle } from './obstacles.ts';
import { bedArea, polygonBounds, shapeLabel, type BedShape } from './bedGeometry.ts';
export type Light = 's' | 'p' | 'h';
export type Soil = 'd' | 'm' | 'w';
export type Group = 'Matrix' | 'Structure' | 'Seasonal';
export const woodyGroups = ['Tree','Shrub','Vine'] as const;
export type PlantGroup = Group | typeof woodyGroups[number];
export function isHerbaceousGroup(group:PlantGroup|undefined):group is Group {return group==='Matrix'||group==='Structure'||group==='Seasonal'}
export type SoilTexture = 'Clay' | 'Loam / silt' | 'Sand' | 'Rocky / gravelly' | 'Organic-rich';
export const soilTextures: SoilTexture[] = ['Clay','Loam / silt','Sand','Rocky / gravelly','Organic-rich'];
export interface SoilProfile {texture: SoilTexture[]; preferred: SoilTexture[]; drainage: string[]; ph: string[]; fertility: string; notes: string; sources: string[]}
export const ecoregion = {id:'epa-72', name:'Interior River Valleys and Hills', level:3, source:'https://www.epa.gov/eco-research/level-iii-and-iv-ecoregions-continental-united-states', plantList:'https://bplant.org/search.php?region_id=131&status_type_id=1'} as const;
export type RegionStatus = 'listed-native'|'not-in-list'|'species-level-only'|'unverified';
export interface RegionEvidence {regionId: string; status: RegionStatus; source: string; checked: string; note?:string; supplementalSources?:string[]}
export const regionLabels:Record<RegionStatus,string>={'listed-native':'Listed native in EPA 72','not-in-list':'Not found in EPA 72 list','species-level-only':'Species listed; variety unverified','unverified':'Regional review pending'};
export function regionStatus(p:Plant):RegionStatus{return p.research.regions.find(r=>r.regionId===ecoregion.id)?.status??'unverified'}
export const rootTypes=['Fibrous','Taproot','Rhizomatous','Stoloniferous','Rootstock / storage','Root suckering','Woody branching roots','Surface / shallow roots','Stem rooting'] as const;
export interface RootProfile {types:(typeof rootTypes[number])[]; description:string; designNote:string; sources:string[]}
export function matchesRoot(p:Plant,filter:string):boolean{return filter==='all'||(filter==='unknown'?!p.research.rootProfile:p.research.rootProfile?.types.some(t=>t===filter)===true)}
export interface PlantPhoto {url:string; source:string; author:string; license:string; licenseUrl:string; alt:string}
export const localOccurrenceLabels={'st-louis':'St. Louis County evidence','nearby':'Nearby Missouri county evidence','state-only':'Missouri evidence; local not confirmed','origin-uncertain':'Occurrence origin uncertain','unreviewed':'Local review pending'} as const;
export type LocalOccurrenceStatus=keyof typeof localOccurrenceLabels;
export interface LocalOccurrence {status:Exclude<LocalOccurrenceStatus,'unreviewed'>;location:string;note:string;sources:string[];checked:string}
export function localOccurrenceStatus(p:Plant):LocalOccurrenceStatus{return p.research.localOccurrence?.status??'unreviewed'}
export function matchesLocalOccurrence(p:Plant,filter:string):boolean{return filter==='all'||localOccurrenceStatus(p)===filter}
export interface PlantResearch { localOccurrence?:LocalOccurrence; growingResources?:string[]; seasonalProfile?:{growthSeason?:string;fallColor?:string;foliage:string|null;dormancy:string|null;winter:string|null;sources:string[]}; wildlifeProfile?:{hosts:string[];benefits:string[];sources:string[]};rootProfile?:RootProfile; regions:RegionEvidence[]; reviewStatus:'legacy'|'profile-sourced'; functionalRoles:string[]; dimensionsFt:{height:number[];spread:number[];source:string}|null; spacingFt:number[]|null; spacingBasis:string|null; photos:PlantPhoto[]; notes:string[]}
export function regionListed(p:Plant):boolean {return p.research.regions.some(r=>r.regionId===ecoregion.id&&r.status==='listed-native')}
export interface TraitEstimate {rank: number | null; basis:string; sources:string[]}
export const groupingNames: Record<number,string> = {1:"Individual accents",2:"Small groups",3:"Repeated patches",4:"Broad colonies"};
export const spreadingNames: Record<number,string> = {1:"Limited",2:"Gradual",3:"Active",4:"Vigorous"};
export interface Plant { grouping: TraitEstimate; spreading: TraitEstimate; research: PlantResearch; id: string; name: string; scientific: string; group: PlantGroup; role: string; bloom: string; months: number[]; rank: number | null; published: string | null; evidence: string; habit: string; layer: string; light: Light[]; soil: Soil[]; soilProfile: SoilProfile; sources: string[] }
export const drainageOptions = ['Good Drainage','Moist','Occasionally Dry','Occasionally Wet','Occasional Flooding','Frequent Standing Water','Very Dry'] as const;
export type Drainage = typeof drainageOptions[number] | 'any';
export interface Settings { bedShape?:BedShape; obstacles?:Obstacle[]; includeUnverifiedRegion:boolean; drainage: Drainage; name: string; width: number; length: number; spacing: number; light: Light; soil: Soil; texture: SoilTexture | 'any'; maxSpread: number; grouping: number; allowUnknownSpread: boolean; matrixRatio: number; structureRatio: number }
export interface MixItem { id: string; qty: number }
export const groups: Group[] = ['Matrix','Structure','Seasonal'];
export function isFern(p:Plant):boolean {return p.research.functionalRoles.includes('Fern')}
export function foliageHabit(p:Plant):string|null {return p.research.functionalRoles.includes('Evergreen foliage')?'Evergreen':p.research.functionalRoles.includes('Deciduous foliage')?'Deciduous':null}
export function matchesBloom(p:Plant,filter:string):boolean {
 if(filter==='all')return true;
 if(filter==='nonflowering')return isFern(p);
 if(filter==='unknown')return !isFern(p)&&p.months.length===0;
 return !isFern(p)&&p.months.includes(Number(filter));
}
export const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const lightNames = {s:'Full sun',p:'Partial shade',h:'Shade'};
export const soilNames = {d:'Dry',m:'Average',w:'Moist / wet'};
export const defaults: Settings = {includeUnverifiedRegion:false,name:'My native garden',width:12,length:8,spacing:12,light:'s',soil:'m',texture:'any',drainage:'any',maxSpread:2,grouping:0,allowUnknownSpread:true,matrixRatio:60,structureRatio:15};
export const clamp = (x:number,min:number,max:number) => Math.max(min,Math.min(max,x));
export function normalize(s:Settings): Settings { const m=clamp(s.matrixRatio,20,90);const bounds=s.bedShape?.kind==='polygon'?polygonBounds(s.bedShape.points):null;return {...s,includeUnverifiedRegion:s.includeUnverifiedRegion===true,drainage:drainageOptions.some(d=>d===s.drainage)?s.drainage:'any',name:s.name.trim()||defaults.name,width:bounds?.width??clamp(Number(s.width)||1,1,500),length:bounds?.length??clamp(Number(s.length)||1,1,500),spacing:[9,12,15,18,24].includes(s.spacing)?s.spacing:12,matrixRatio:m,structureRatio:clamp(s.structureRatio,0,Math.min(50,100-m))} }
// Site examples are starting conditions, not pre-approved plant recipes.
export const gardenExamples = [
  {id:'sunny-border',label:'Sunny border · 12 × 8 ft',site:{width:12,length:8,spacing:12,light:'s',soil:'m',texture:'any',drainage:'any'}},
  {id:'woodland-edge',label:'Woodland edge · 12 × 6 ft',site:{width:12,length:6,spacing:15,light:'p',soil:'m',texture:'any',drainage:'any'}},
  {id:'rain-garden',label:'Moist sunny bed · 8 × 6 ft',site:{width:8,length:6,spacing:12,light:'s',soil:'w',texture:'any',drainage:'Moist'}},
  {id:'narrow-border',label:'Narrow sunny border · 3 × 20 ft',site:{width:3,length:20,spacing:15,light:'s',soil:'m',texture:'any',drainage:'any'}},
  {id:'small-shade',label:'Small shaded bed · 4 × 4 ft',site:{width:4,length:4,spacing:12,light:'h',soil:'m',texture:'any',drainage:'any'}},
] as const;
export function applyGardenExample(settings:Settings,id:string):Settings {
  const example=gardenExamples.find(e=>e.id===id);
  if(!example)return settings;const {bedShape:_,...rectangle}=settings;return {...rectangle,...example.site};
}
export function gardenArea(s:Settings):number {const c=normalize(s);return bedArea(c.width,c.length,c.bedShape)}
export function plantableGardenArea(s:Settings):number {const c=normalize(s);return plantableArea(c.width,c.length,c.bedShape,c.obstacles)}
export function capacity(s:Settings):number {const c=normalize(s),measured=!!(c.bedShape||c.obstacles?.length);return Math.max(measured?0:1,Math.floor(plantableGardenArea(c)/(c.spacing/12)**2+(measured?1e-9:0)))}
/** Exact quantity edits without fractional, negative or overflowing counts. */
export function normalizeQuantity(value:unknown):number {
  const n=Number(value);
  return Number.isFinite(n)?clamp(Math.round(n),0,1000000):0;
}
/** Average-spacing occupancy is a count reference, not a measured layout or packing result. */
export function plantingSpotStatus(spots:number,total:number) {
  return {available:Math.max(0,spots-total),excess:Math.max(0,total-spots)};
}
/** Keep screen tiles readable without stretching narrow beds to the full container.
 * This only sizes the illustrative grid; its order, quantities and saved basis are unchanged. */
export function previewGeometry(tileCount:number,width:number,length:number) {
 const count=Math.max(0,Math.floor(tileCount));
 const cols=clamp(Math.round(Math.sqrt(count*width/length)),1,Math.min(24,Math.max(1,count)));
 const rows=Math.ceil(count/cols);
 const size=(tile:number)=>cols*tile+Math.max(0,cols-1)*4+24;
 return {cols,rows,previewMin:size(20),previewMax:size(48),editMin:size(44),editMax:size(54),expandedMin:size(35),expandedMax:size(52)};
}
/** Actual quantities, independent of the user's desired mix proportions. */
export function actualRoleMix(plants:Plant[],mix:MixItem[]) {
 const roles=new Map(plants.map(p=>[p.id,p.group]));
 const counts:Record<Group,number>={Matrix:0,Structure:0,Seasonal:0};
 for(const x of mix){const role=roles.get(x.id);if(isHerbaceousGroup(role))counts[role]+=normalizeQuantity(x.qty)}
 const total=groups.reduce((sum,group)=>sum+counts[group],0);
 return {total,counts,percentages:groups.map(group=>({group,count:counts[group],percent:total?counts[group]/total*100:0}))};
}
export function ratios(s:Settings):Record<Group,number> {const c=normalize(s);return {Matrix:c.matrixRatio,Structure:c.structureRatio,Seasonal:100-c.matrixRatio-c.structureRatio}}
export function soilMatches(p:Plant,texture:Settings['texture']):boolean {return texture==='any'||p.soilProfile.texture.includes(texture)}
export function drainageMatches(p:Plant,drainage:Drainage):boolean {return drainage==='any'||p.soilProfile.drainage.includes(drainage)||(drainage==='Occasionally Dry'&&p.soilProfile.drainage.includes('Occasional Dry'))}
export function matchesSite(p:Plant,s:Settings):boolean {return p.light.includes(s.light)&&p.soil.includes(s.soil)&&soilMatches(p,s.texture)&&drainageMatches(p,normalize(s).drainage)}
export function matchesGrouping(p:Plant,s:Settings):boolean {return s.grouping===0||(s.grouping===-1?p.grouping.rank===null:p.grouping.rank===s.grouping)}
export function matchesSpread(p:Plant,s:Settings):boolean {return s.maxSpread===0||(p.spreading.rank===null?s.allowUnknownSpread:p.spreading.rank<=s.maxSpread)}
export function suitable(p:Plant,s:Settings):boolean {return matchesSite(p,s)&&matchesGrouping(p,s)&&matchesSpread(p,s)}
/** Hamilton apportionment preserves the exact requested integer total. */
export function allocate(total:number,weights:number[]):number[] {if(!weights.length)return [];total=Math.max(0,Math.floor(total));const w=weights.map(x=>Math.max(0,x));const sum=w.reduce((a,b)=>a+b,0);if(!sum)return w.map(()=>0);const raw=w.map(x=>total*x/sum),out=raw.map(Math.floor);const remainder=total-out.reduce((a,b)=>a+b,0);const order=raw.map((x,i)=>({i,fraction:x-out[i]})).sort((a,b)=>b.fraction-a.fraction||a.i-b.i);for(let k=0;k<remainder;k++)out[order[k].i]++;return out}
export function selectPlants(plants:Plant[],s:Settings,mode:'research'|'mvp'='research'):string[] {const result:string[]=[];const r=ratios(s);for(const group of groups){if(!r[group])continue;const pool=plants.filter(p=>p.group===group&&(s.includeUnverifiedRegion||regionListed(p))&&(mode==='mvp'?matchesSite(p,s)&&matchesGrouping(p,s):suitable(p,s))&&p.scientific!=='Pedicularis canadensis'&&!p.research.functionalRoles.includes('Spring ephemeral')&&(!p.research.functionalRoles.includes('Persistent moisture specialist')||['Moist','Frequent Standing Water'].includes(normalize(s).drainage))).sort((a,b)=>(mode==='mvp'?0:(a.spreading.rank??2.5)-(b.spreading.rank??2.5))||a.name.localeCompare(b.name));const n=group==='Seasonal'?4:2;const chosen:Plant[]=[];if(group==='Seasonal')for(const window of [[3,4,5],[6,7],[8,9,10,11]]){const p=pool.find(p=>!chosen.includes(p)&&p.months.some(m=>window.includes(m)));if(p)chosen.push(p)}for(const p of pool)if(chosen.length<n&&!chosen.includes(p))chosen.push(p);result.push(...chosen.slice(0,n).map(p=>p.id))}return result}
export function distribute(plants:Plant[],ids:string[],s:Settings):MixItem[] {const idSet=new Set(ids);const eligible=plants.filter(p=>idSet.has(p.id)&&isHerbaceousGroup(p.group));const active=groups.filter(g=>eligible.some(p=>p.group===g));const r=ratios(s);const counts=allocate(capacity(s),active.map(g=>r[g]||1));return active.flatMap((g,i)=>{const items=eligible.filter(p=>p.group===g),amounts=allocate(counts[i],items.map(()=>1));return items.map((p,j)=>({id:p.id,qty:amounts[j]}))})}
export function generate(plants:Plant[],s:Settings):MixItem[] {return distribute(plants,selectPlants(plants,s),s)}
/** Primary MVP selection deliberately ignores deferred research ratings. */
export function generateMvp(plants:Plant[],s:Settings):MixItem[] {return distribute(plants,selectPlants(plants,s,'mvp'),s)}
export function formatFeet(range:number[]|undefined):string {return range?.length===2?`${range[0]===range[1]?range[0]:range.join('–')} ft`:'Not documented'}
/** Indicative square-grid footprint of documented center-to-center spacing.
 * Unknown spacing is excluded rather than guessed; mixed planting is not a packing simulation. */
export function spacingEstimate(plants:Plant[],mix:MixItem[]) {
 const map=new Map(plants.map(p=>[p.id,p]));let minSqFt=0,maxSqFt=0,knownCount=0,unknownCount=0;
 for(const x of mix){
  const p=map.get(x.id);if((p&&!isHerbaceousGroup(p.group))||!Number.isFinite(x.qty)||x.qty<=0)continue;
  const d=p?.research.spacingFt;
  if(!d||d.length!==2||!d.every(n=>Number.isFinite(n)&&n>0)||d[0]>d[1]){unknownCount+=x.qty;continue}
  knownCount+=x.qty;minSqFt+=x.qty*d[0]**2;maxSqFt+=x.qty*d[1]**2;
 }
 return {minSqFt,maxSqFt,knownCount,unknownCount};
}
/** Fit the current proportions to a square-grid area budget using a chosen point within documented spacing ranges.
 * Reduces quantities only; floors proportional counts, then restores at most one per species
 * in descending fractional order when the remaining area permits. Unknown spacing blocks the suggestion.
 * This is not physical packing and can leave a small bed without a selected species. */
export type SpacingChoice = 'close'|'midpoint'|'wide';
export const spacingChoices:Record<SpacingChoice,string>={close:'closer spacing (lower range)',midpoint:'midpoint spacing',wide:'wider spacing (upper range)'};
export function suggestFit(plants:Plant[],mix:MixItem[],s:Settings,choice:SpacingChoice='midpoint') {
 const map=new Map(plants.map(p=>[p.id,p])),c=normalize(s),budget=plantableGardenArea(c);
 const rows=mix.map(x=>{const p=map.get(x.id),d=p?.research.spacingFt;
  const valid=!!p&&isHerbaceousGroup(p.group)&&!!d&&d.length===2&&d.every(n=>Number.isFinite(n)&&n>0)&&d[0]<=d[1];
  return {...x,cost:valid?(choice==='close'?d![0]:choice==='wide'?d![1]:(d![0]+d![1])/2)**2:0};
 });
 if(rows.some(x=>x.qty>0&&(!x.cost||!Number.isInteger(x.qty))))return null;
 const originalArea=rows.reduce((sum,x)=>sum+x.qty*x.cost,0);
 if(!originalArea)return null;
 const scale=Math.min(1,budget/originalArea);
 const next=rows.map(x=>({id:x.id,qty:Math.floor(x.qty*scale)}));
 let used=next.reduce((sum,x,i)=>sum+x.qty*rows[i].cost,0);
 const order=rows.map((x,i)=>({i,fraction:x.qty*scale-next[i].qty})).filter(x=>x.fraction>0).sort((a,b)=>b.fraction-a.fraction||a.i-b.i);
 for(const {i} of order){if(next[i].qty<rows[i].qty&&used+rows[i].cost<=budget+1e-8){next[i].qty++;used+=rows[i].cost}}
 return {mix:next,area:used,originalArea,budget,total:next.reduce((sum,x)=>sum+x.qty,0),omitted:next.filter((x,i)=>x.qty===0&&rows[i].qty>0).map(x=>x.id)};
}
export function exportMvpPlan(plants:Plant[],mix:MixItem[],s:Settings,quantityMode:'average'|'species'='average',choice:SpacingChoice='midpoint'):string {
 const c=normalize(s),map=new Map(plants.map(p=>[p.id,p])),estimate=spacingEstimate(plants,mix);
 const rows:unknown[][]=[['Garden',c.name],['Width (ft)',c.width],['Length (ft)',c.length],...(c.bedShape?[['Bed shape',shapeLabel(c.bedShape)],['Bed area (sq ft)',gardenArea(c)],['Boundary coordinates (ft)',c.bedShape.kind==='polygon'?JSON.stringify(c.bedShape.points):'Ellipse based on width and length']]:[]),...(c.obstacles?.length?[['Gross area (sq ft)',gardenArea(c)],['Excluded area (sq ft)',excludedArea(c.obstacles)],['Plantable area (sq ft)',plantableGardenArea(c)],['Obstacles (ft)',JSON.stringify(c.obstacles)]]:[]),['Average spacing (in)',c.spacing],['Sun',lightNames[c.light]],['Moisture',soilNames[c.soil]],['Soil texture',c.texture],['Drainage / water',c.drainage],['Estimated planting spots',capacity(c)],['Quantity basis',quantityMode==='species'?'Species spacing suggestion applied; quantities may be edited ('+spacingChoices[choice]+')':'Average spacing reference; quantities may be edited'],['Known spacing quantity',estimate.knownCount],['Unknown spacing quantity',estimate.unknownCount],['Indicative square-grid area (sq ft, known plants only)',estimate.knownCount?estimate.minSqFt+'–'+estimate.maxSqFt:'Not documented'],['Spacing area basis','Square-grid estimate using indicative spacing; not a measured mixed planting layout'],[],['Common name','Scientific name','Role','Quantity','Bloom','Sun','Moisture','Height','Mature width','Indicative spacing','Grouping estimate','Regional evidence','Regional source','Dimensions source','Plant references'],...mix.flatMap(x=>{const p=map.get(x.id);return p?[[p.name,p.scientific,p.group,x.qty,p.bloom,p.light.map(l=>lightNames[l]).join(' / '),p.soil.map(m=>soilNames[m]).join(' / '),formatFeet(p.research.dimensionsFt?.height),formatFeet(p.research.dimensionsFt?.spread),formatFeet(p.research.spacingFt??undefined),p.grouping.rank===null?'Unknown':groupingNames[p.grouping.rank],regionLabels[regionStatus(p)],p.research.regions.find(r=>r.regionId===ecoregion.id)?.source??'',p.research.dimensionsFt?.source??'',p.sources.join(' ; ')]]:[]})];return rows.map(r=>r.map(csvCell).join(',')).join('\r\n')
}
/** Retain the exact legacy rectangle basis; geometry changes invalidate custom placement. */
export function layoutBasis(s:Settings,spots:number,mix:MixItem[],seed:number,grouped:boolean,heightBands:boolean,tiles:(string|null)[]):string {
 const c=normalize(s);
 return JSON.stringify([c.width,c.length,spots,mix,seed,grouped,heightBands,tiles,...(c.bedShape?[c.bedShape]:[]),...(c.obstacles?.length?[c.obstacles]:[])]);
}
export function makeGrid(mix:MixItem[],spots:number,seed:number,max=192):(string|null)[] {const total=mix.reduce((a,x)=>a+x.qty,0);const size=Math.min(Math.max(spots,total),max);const counts=allocate(size,[...mix.map(x=>x.qty),Math.max(0,spots-total)]);const out:(string|null)[]=mix.flatMap((x,i)=>Array<string>(counts[i]).fill(x.id));out.push(...Array<null>(counts[mix.length]||0).fill(null));for(let i=out.length-1;i>0;i--){seed=(seed*1664525+1013904223)>>>0;const j=Math.floor(seed/4294967296*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
// Illustrative grouping, not a measured plant spacing or competition simulation.
export function groupedGrid(grid:(string|null)[],cols:number,plants:Plant[],seed:number):(string|null)[] {
 const size=grid.length;if(!size)return [];cols=Math.max(1,Math.floor(cols));
 const ranks=new Map(plants.map(p=>[p.id,p.grouping.rank]));
 const counts=new Map<string,number>();for(const id of grid)if(id!==null)counts.set(id,(counts.get(id)??0)+1);
 const out=Array<string|null>(size).fill(null),free=new Set(Array.from({length:size},(_,i)=>i));
 const rand=(n:number)=>{seed=(seed*1664525+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
 const neighbors=(i:number)=>[i%cols>0?i-1:-1,i%cols<cols-1?i+1:-1,i-cols,i+cols].filter(j=>j>=0&&j<size);
 const chunks: {id:string; n:number}[]=[];
 for(const [id,count] of counts){const target=[1,1,3,6,12][ranks.get(id)??0];for(let left=count;left>0;left-=target)chunks.push({id,n:Math.min(left,target)})}
 // Larger patches first, randomize equal sizes with seeded order.
 for(let i=chunks.length-1;i>0;i--){const j=rand(i+1);[chunks[i],chunks[j]]=[chunks[j],chunks[i]]}
 chunks.sort((a,b)=>b.n-a.n);
 for(const {id,n} of chunks){const patch:number[]=[];for(let j=0;j<n;j++){
  const edge=[...new Set(patch.flatMap(neighbors))].filter(k=>free.has(k));
  const candidates=edge.length?edge:[...free];if(!candidates.length)break;
  const separated=patch.length?[]:candidates.filter(k=>neighbors(k).every(t=>out[t]!==id));
  const pool=separated.length?separated:candidates;const k=pool[rand(pool.length)];free.delete(k);out[k]=id;patch.push(k)
 }}
 return out
}
export function csvCell(v:unknown):string {let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
export function exportPlan(plants:Plant[],mix:MixItem[],s:Settings):string {const total=mix.reduce((a,x)=>a+x.qty,0),c=normalize(s),map=new Map(plants.map(p=>[p.id,p]));const rows:unknown[][]=[['Garden',c.name],['Width (ft)',c.width],['Length (ft)',c.length],['Spacing (in)',c.spacing],['Sun',lightNames[c.light]],['Moisture',soilNames[c.soil]],['Soil texture',c.texture],['Drainage / water',c.drainage],['Auto-select unverified region',c.includeUnverifiedRegion?'Yes':'No'],['Estimated planting spots',capacity(s)],[],['Common name','Scientific name','Role','Quantity','Share %','Grouping estimate','Grouping basis','Grouping sources','Spreading estimate','Spreading basis','Spreading sources','Legacy rating','Published rating','Legacy evidence','Bloom','Foliage habit','Functional roles','Regional evidence','Regional source','Regional review note','Regional supplemental sources','St. Louis area occurrence evidence','Occurrence location','Occurrence note','Occurrence review date','Occurrence sources','Root / underground structure','Root description','Placement note','Root sources','Wildlife hosts','Wildlife benefits','Wildlife sources','Seasonal foliage','Dormancy','Winter interest','Growth season','Fall color','Seasonal sources','Growth habit','Documented soil types','Preferred soil types','Soil drainage','Soil pH','Soil fertility','Soil notes','Soil sources','Source links'],...mix.flatMap(x=>{const p=map.get(x.id);return p?[[p.name,p.scientific,p.group,x.qty,total?(100*x.qty/total).toFixed(1):'0',p.grouping.rank??'',p.grouping.basis,p.grouping.sources.join(' ; '),p.spreading.rank??'',p.spreading.basis,p.spreading.sources.join(' ; '),p.rank??'',p.published??'',p.evidence,p.bloom,foliageHabit(p)??'',p.research.functionalRoles.join('; '),regionLabels[regionStatus(p)],p.research.regions.find(r=>r.regionId===ecoregion.id)?.source??'',p.research.regions.find(r=>r.regionId===ecoregion.id)?.note??'',p.research.regions.find(r=>r.regionId===ecoregion.id)?.supplementalSources?.join(' ; ')??'',localOccurrenceLabels[localOccurrenceStatus(p)],p.research.localOccurrence?.location??'',p.research.localOccurrence?.note??'',p.research.localOccurrence?.checked??'',p.research.localOccurrence?.sources.join(' ; ')??'',p.research.rootProfile?.types.join('; ')??'',p.research.rootProfile?.description??'',p.research.rootProfile?.designNote??'',p.research.rootProfile?.sources.join(' ; ')??'',p.research.wildlifeProfile?.hosts.join(' ; ')??'',p.research.wildlifeProfile?.benefits.join(' ; ')??'',p.research.wildlifeProfile?.sources.join(' ; ')??'',p.research.seasonalProfile?.foliage??'',p.research.seasonalProfile?.dormancy??'',p.research.seasonalProfile?.winter??'',p.research.seasonalProfile?.growthSeason??'',p.research.seasonalProfile?.fallColor??'',p.research.seasonalProfile?.sources.join(' ; ')??'',p.habit,p.soilProfile.texture.join('; '),p.soilProfile.preferred.join('; '),p.soilProfile.drainage.join('; '),p.soilProfile.ph.join('; '),p.soilProfile.fertility,p.soilProfile.notes,p.soilProfile.sources.join(' ; '),p.sources.join(' ; ')]]:[]})];return rows.map(r=>r.map(csvCell).join(',')).join('\r\n')}

/** Screening only: shared site tolerance and spread contrast are not proven compatibility. */
export function neighborScreen(a:Plant,b:Plant):string[] {
 const notes:string[]=[];
 if(!a.light.some(v=>b.light.includes(v))||!a.soil.some(v=>b.soil.includes(v)))notes.push('No shared documented light or moisture category.');
 if(a.spreading.rank===null||b.spreading.rank===null)notes.push('Spreading behavior unknown for at least one plant.');
 else if(Math.abs(a.spreading.rank-b.spreading.rank)>=2)notes.push('Contrasting spread estimates: monitor displacement and allow space.');
 // Size contrast flags placement, not a predicted shade or competition outcome.
 const tall=[a,b].find(p=>{const other=p===a?b:a;const h=p.research.dimensionsFt?.height,short=other.research.dimensionsFt?.height;return h&&short&&h[0]>short[1]+2&&h[0]>=2*short[1]&&other.light.length===1&&other.light.includes('s')});
 if(tall)notes.push('Height contrast: place the taller plant so it does not shade the full-sun-only neighbor; verify mature dimensions and orientation.');
 if([a,b].some(p=>p.scientific==='Pedicularis canadensis'))notes.push('Wood betony requires a suitable host; this screen does not verify hosts.');
 return notes;
}

export const wildlifeFilters={all:'All wildlife records',host:'Recorded host relationship',benefit:'Other wildlife benefit or context',unknown:'No wildlife record'} as const;
export const seasonalFilters={all:'All seasonal records',evergreen:'Evergreen / semi-evergreen foliage',deciduous:'Deciduous foliage',warm:'Warm-season growth',cool:'Cool-season growth',dormancy:'Dormancy described',winter:'Winter characteristics documented',fall:'Fall color documented',unknown:'No seasonal traits recorded'} as const;
export function matchesWildlife(p:Plant,filter:string):boolean {
 const w=p.research.wildlifeProfile;
 switch(filter){case 'all':return true;case 'host':return Boolean(w?.hosts.length);case 'benefit':return Boolean(w?.benefits.length);case 'unknown':return !w||!(w.hosts.length||w.benefits.length);default:return false}
}
export function matchesSeasonal(p:Plant,filter:string):boolean {
 const s=p.research.seasonalProfile;
 switch(filter){case 'all':return true;case 'evergreen':return Boolean(s?.foliage&&!/not evergreen/i.test(s.foliage)&&/evergreen|remains green/i.test(s.foliage));case 'deciduous':return Boolean(s?.foliage?.startsWith('Deciduous'));case 'warm':return s?.growthSeason==='Warm-season';case 'cool':return s?.growthSeason==='Cool-season';case 'dormancy':return Boolean(s?.dormancy);case 'winter':return Boolean(s?.winter);case 'fall':return Boolean(s?.fallColor);case 'unknown':return !s||![s.foliage,s.dormancy,s.winter,s.growthSeason,s.fallColor].some(Boolean);default:return false}
}
export function matchesPlantSearch(p:Plant,query:string):boolean {
 const w=p.research.wildlifeProfile;
 return [p.name,p.scientific,...(w?.hosts||[]),...(w?.benefits||[])].join(' ').toLowerCase().includes(query.toLowerCase().trim());
}

// Illustrative front-to-back bands: order occupied tiles by upper mature height.
// Unallocated cells remain in place; quantities and the input grid are unchanged.
export function heightGrid(grid:(string|null)[],plants:Plant[]):(string|null)[] {
 const heights=new Map(plants.map(p=>[p.id,Math.max(0,...(p.research.dimensionsFt?.height??[]))]));
 const occupied=grid.filter((id):id is string=>id!==null).sort((a,b)=>(heights.get(b)??0)-(heights.get(a)??0)||a.localeCompare(b));
 let i=0;return grid.map(id=>id===null?null:occupied[i++]);
}

// A manual swap only permutes the preview; it cannot alter the plant mix.
export function swapGridTiles(grid:(string|null)[],from:number,to:number):(string|null)[] {
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=grid.length||to>=grid.length)return grid.slice();
 const result=grid.slice();[result[from],result[to]]=[result[to],result[from]];return result;
}
export function isGridPermutation(base:(string|null)[],candidate:unknown):candidate is (string|null)[] {
 if(!Array.isArray(candidate)||candidate.length!==base.length)return false;
 const counts=new Map<string|null,number>();for(const id of base)counts.set(id,(counts.get(id)??0)+1);
 for(const id of candidate){if(id!==null&&typeof id!=='string')return false;const n=counts.get(id)??0;if(!n)return false;counts.set(id,n-1)}
 return true;
}
export function matchesMatureHeight(p:Plant,maxFt:number):boolean {
 if(!maxFt)return true;
 const heights=p.research.dimensionsFt?.height;
 return !!heights?.length&&heights.every(n=>Number.isFinite(n)&&n>=0)&&Math.max(...heights)<=maxFt;
}
