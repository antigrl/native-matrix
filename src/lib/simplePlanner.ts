import {readHeightArrangement,type HeightArrangement} from './heightLayout.ts';
export type Light = 's' | 'p' | 'h';
export type Soil = 'd' | 'm' | 'w';
export type Group = 'Matrix' | 'Structure' | 'Seasonal';
import {isHerbaceousGroup,woodyGroups} from './planner.ts';
export {isHerbaceousGroup,woodyGroups};
export type PlantGroup = import('./planner.ts').PlantGroup;
export type SoilTexture = 'Clay' | 'Loam / silt' | 'Sand' | 'Rocky / gravelly' | 'Organic-rich';
export const soilTextures: SoilTexture[] = ['Clay','Loam / silt','Sand','Rocky / gravelly','Organic-rich'];
export interface SoilProfile {texture: SoilTexture[]; preferred: SoilTexture[]; drainage: string[]; ph: string[]; fertility: string; notes: string; sources: string[]}
export type Plant = import('./planner.ts').Plant;
export interface Settings { name: string; width: number; length: number; spacing: number; light: Light; soil: Soil; texture: SoilTexture | 'any'; maxRank: number; allowUnknown: boolean; matrixRatio: number; structureRatio: number }
export interface MixItem { id: string; qty: number }
export const groups: Group[] = ['Matrix','Structure','Seasonal'];
export const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const lightNames = {s:'Full sun',p:'Partial shade',h:'Shade'};
export const soilNames = {d:'Dry',m:'Average',w:'Moist / wet'};
export const defaults: Settings = {name:'My native garden',width:12,length:8,spacing:12,light:'s',soil:'m',texture:'any',maxRank:2,allowUnknown:true,matrixRatio:60,structureRatio:15};
export const clamp = (x:number,min:number,max:number) => Math.max(min,Math.min(max,x));
export function normalize(s:Settings): Settings { const m=clamp(s.matrixRatio,20,90);return {...s,name:s.name.trim()||defaults.name,width:clamp(Number(s.width)||1,1,500),length:clamp(Number(s.length)||1,1,500),spacing:[9,12,15,18,24].includes(s.spacing)?s.spacing:12,matrixRatio:m,structureRatio:clamp(s.structureRatio,0,Math.min(50,100-m))} }
export function capacity(s:Settings):number {const c=normalize(s);return Math.max(1,Math.floor(c.width*c.length/(c.spacing/12)**2))}
export function ratios(s:Settings):Record<Group,number> {const c=normalize(s);return {Matrix:c.matrixRatio,Structure:c.structureRatio,Seasonal:100-c.matrixRatio-c.structureRatio}}
export function soilMatches(p:Plant,texture:Settings['texture']):boolean {return texture==='any'||p.soilProfile.texture.includes(texture)}
export function matchesSite(p:Plant,s:Settings):boolean {return p.light.includes(s.light)&&p.soil.includes(s.soil)&&soilMatches(p,s.texture)}
export function matchesRank(p:Plant,s:Settings):boolean {return s.maxRank===0||(p.rank===null?s.allowUnknown:p.rank<=s.maxRank)}
export function suitable(p:Plant,s:Settings):boolean {return matchesSite(p,s)&&matchesRank(p,s)}
/** Hamilton apportionment preserves the exact requested integer total. */
export function allocate(total:number,weights:number[]):number[] {if(!weights.length)return [];total=Math.max(0,Math.floor(total));const w=weights.map(x=>Math.max(0,x));const sum=w.reduce((a,b)=>a+b,0);if(!sum)return w.map(()=>0);const raw=w.map(x=>total*x/sum),out=raw.map(Math.floor);const remainder=total-out.reduce((a,b)=>a+b,0);const order=raw.map((x,i)=>({i,fraction:x-out[i]})).sort((a,b)=>b.fraction-a.fraction||a.i-b.i);for(let k=0;k<remainder;k++)out[order[k].i]++;return out}
export function selectPlants(plants:Plant[],s:Settings):string[] {const result:string[]=[];const r=ratios(s);for(const group of groups){if(!r[group])continue;const pool=plants.filter(p=>p.group===group&&suitable(p,s)&&p.research.regions.some(r=>r.regionId==='epa-72'&&r.status==='listed-native')&&p.scientific!=='Pedicularis canadensis').sort((a,b)=>(a.rank??2.5)-(b.rank??2.5)||a.name.localeCompare(b.name));const n=group==='Seasonal'?4:2;const chosen:Plant[]=[];if(group==='Seasonal')for(const window of [[3,4,5],[6,7],[8,9,10,11]]){const p=pool.find(p=>!chosen.includes(p)&&p.months.some(m=>window.includes(m)));if(p)chosen.push(p)}for(const p of pool)if(chosen.length<n&&!chosen.includes(p))chosen.push(p);result.push(...chosen.slice(0,n).map(p=>p.id))}return result}
export function distribute(plants:Plant[],ids:string[],s:Settings):MixItem[] {const idSet=new Set(ids);const eligible=plants.filter(p=>idSet.has(p.id)&&isHerbaceousGroup(p.group));const active=groups.filter(g=>eligible.some(p=>p.group===g));const r=ratios(s);const counts=allocate(capacity(s),active.map(g=>r[g]||1));return active.flatMap((g,i)=>{const items=eligible.filter(p=>p.group===g),amounts=allocate(counts[i],items.map(()=>1));return items.map((p,j)=>({id:p.id,qty:amounts[j]}))})}
export function generate(plants:Plant[],s:Settings):MixItem[] {return distribute(plants,selectPlants(plants,s),s)}
export function makeGrid(mix:MixItem[],spots:number,seed:number,max=192):(string|null)[] {const total=mix.reduce((a,x)=>a+x.qty,0);const size=Math.min(Math.max(spots,total),max);const counts=allocate(size,[...mix.map(x=>x.qty),Math.max(0,spots-total)]);const out:(string|null)[]=mix.flatMap((x,i)=>Array<string>(counts[i]).fill(x.id));out.push(...Array<null>(counts[mix.length]||0).fill(null));for(let i=out.length-1;i>0;i--){seed=(seed*1664525+1013904223)>>>0;const j=Math.floor(seed/4294967296*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
export function csvCell(v:unknown):string {let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
export function exportPlan(plants:Plant[],mix:MixItem[],s:Settings):string {const total=mix.reduce((a,x)=>a+x.qty,0),c=normalize(s),map=new Map(plants.map(p=>[p.id,p]));const rows:unknown[][]=[['Garden',c.name],['Width (ft)',c.width],['Length (ft)',c.length],['Spacing (in)',c.spacing],['Sun',lightNames[c.light]],['Moisture',soilNames[c.soil]],['Soil texture',c.texture],['Estimated planting spots',capacity(s)],[],['Common name','Scientific name','Role','Quantity','Share %','Planning sociability','Published rating','Evidence','Bloom','Growth habit','Documented soil types','Preferred soil types','Soil drainage','Soil pH','Soil fertility','Soil notes','Soil sources','Source links'],...mix.flatMap(x=>{const p=map.get(x.id);return p?[[p.name,p.scientific,p.group,x.qty,total?(100*x.qty/total).toFixed(1):'0',p.rank??'',p.published??'',p.evidence,p.bloom,p.habit,p.soilProfile.texture.join('; '),p.soilProfile.preferred.join('; '),p.soilProfile.drainage.join('; '),p.soilProfile.ph.join('; '),p.soilProfile.fertility,p.soilProfile.notes,p.soilProfile.sources.join(' ; '),p.sources.join(' ; ')]]:[]})];return rows.map(r=>r.map(csvCell).join(',')).join('\r\n')}

export const SIMPLE_SAVE_KEY='native-matrix-simple-v1';
export interface SimpleSave {settings:Settings;mix:MixItem[];seed:number;accessible:boolean;heightArrangement:HeightArrangement;showHeight:boolean}
export function readSimpleSave(raw:string,plants:Plant[],advanced=false):SimpleSave|null {
 try{
   const parsed=JSON.parse(raw);
   const record=advanced?parsed.gardens?.find((g:{id:string})=>g.id===parsed.activeId)?.plan:parsed;
   if(!record||typeof record.settings!=='object'||!Array.isArray(record.mix))return null;
   const v=record.settings;
   const number=(x:unknown,fallback:number)=>typeof x==='number'&&Number.isFinite(x)?x:fallback;
   const settings=normalize({...defaults,name:typeof v.name==='string'?v.name.slice(0,60):defaults.name,width:number(v.width,defaults.width),length:number(v.length,defaults.length),spacing:number(v.spacing,defaults.spacing),light:['s','p','h'].includes(v.light)?v.light:defaults.light,soil:['d','m','w'].includes(v.soil)?v.soil:defaults.soil,texture:v.texture==='any'||soilTextures.includes(v.texture)?v.texture:defaults.texture,maxRank:clamp(Math.round(number(v.maxRank??v.maxSpread,2)),0,4),allowUnknown:typeof (v.allowUnknown??v.allowUnknownSpread)==='boolean'?(v.allowUnknown??v.allowUnknownSpread):true,matrixRatio:number(v.matrixRatio,60),structureRatio:number(v.structureRatio,15)});
   const known=new Set(plants.filter(p=>isHerbaceousGroup(p.group)).map(p=>p.id));const counts=new Map<string,number>();
   for(const row of record.mix)if(row&&known.has(row.id)){counts.set(row.id,clamp((counts.get(row.id)??0)+Math.round(number(row.qty,0)),0,1000000))}
   if(record.mix.length&&!counts.size)return null;
   return {settings,mix:[...counts].map(([id,qty])=>({id,qty})),seed:Number.isSafeInteger(record.seed)?record.seed:17,accessible:record.accessible===true,heightArrangement:readHeightArrangement(record.heightArrangement),showHeight:record.showHeight===true};
 }catch{return null}
}
