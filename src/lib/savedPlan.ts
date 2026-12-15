import {isHerbaceousGroup} from './planner.ts';
import {validateMeasuredLayout,type MeasuredPlant} from './measuredLayout.ts';
import { validateObstacles } from './obstacles.ts';
import { decodeBedShape } from './bedGeometry.ts';
import { defaults, normalize, normalizeQuantity, generateMvp, soilTextures, drainageOptions, type MixItem, type Plant, type Settings, type SpacingChoice } from './planner.ts';

export interface ManualLayout { basis:string; tiles:(string|null)[] }
export interface SavedPlan {
  settings:Settings;
  mix:MixItem[];
  seed:number;
  accessible:boolean;
  grouped:boolean;
  heightBands:boolean;
  quantityMode:'average'|'species';
  appliedChoice:SpacingChoice;
  manualLayout:ManualLayout|null;
  measuredLayout?:MeasuredPlant[];
}
const object=(value:unknown):Record<string,unknown>|null=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const finite=(value:unknown,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?value:typeof value==='string'&&value.trim()&&Number.isFinite(Number(value))?Number(value):fallback;
const oneOf=<T extends string|number>(value:unknown,choices:readonly T[],fallback:T):T=>choices.includes(value as T)?value as T:fallback;
const boolean=(value:unknown,fallback:boolean)=>typeof value==='boolean'?value:fallback;

/** Read the existing v1 record. An unreadable record is never silently replaced. */
export function decodeSavedPlan(raw:string,plants:Plant[]):SavedPlan|null {
  let stored:Record<string,unknown>|null;
  try{stored=object(JSON.parse(raw))}catch{return null}
  if(!stored||(!object(stored.settings)&&!Array.isArray(stored.mix)))return null;
  const s=object(stored.settings)??{};
  const shape=s.bedShape===undefined?undefined:decodeBedShape(s.bedShape);
  if(shape===null)return null; // Protect a malformed custom boundary instead of silently using a rectangle.
  const settings=normalize({
    ...defaults,
    ...(shape?{bedShape:shape}:{}),
    name:typeof s.name==='string'?s.name.slice(0,60):defaults.name,
    width:finite(s.width,defaults.width),length:finite(s.length,defaults.length),
    spacing:finite(s.spacing,defaults.spacing),
    light:oneOf(s.light,['s','p','h'] as const,defaults.light),
    soil:oneOf(s.soil,['d','m','w'] as const,defaults.soil),
    texture:oneOf(s.texture,['any',...soilTextures],defaults.texture),
    drainage:oneOf(s.drainage,['any',...drainageOptions],defaults.drainage),
    maxSpread:oneOf(finite(s.maxSpread??s.maxRank,defaults.maxSpread),[0,1,2,3,4] as const,2),
    grouping:oneOf(finite(s.grouping,defaults.grouping),[-1,0,1,2,3,4] as const,0),
    allowUnknownSpread:boolean(s.allowUnknownSpread??s.allowUnknown,defaults.allowUnknownSpread),
    includeUnverifiedRegion:boolean(s.includeUnverifiedRegion,false),
    matrixRatio:finite(s.matrixRatio,defaults.matrixRatio),
    structureRatio:finite(s.structureRatio,defaults.structureRatio),
  });
  if(s.obstacles!==undefined){const result=validateObstacles(s.obstacles,settings.width,settings.length,settings.bedShape);if(!result.ok)return null;settings.obstacles=result.obstacles;}
  const known=new Set(plants.filter(p=>isHerbaceousGroup(p.group)).map(p=>p.id));
  const mix:MixItem[]=Array.isArray(stored.mix)?[]:generateMvp(plants,settings);
  if(Array.isArray(stored.mix)){
    const quantities=new Map<string,number>();
    for(const row of stored.mix){
      const item=object(row);
      if(!item||typeof item.id!=='string'||!known.has(item.id))continue;
      const qty=normalizeQuantity(finite(item.qty,0));
      quantities.set(item.id,normalizeQuantity((quantities.get(item.id)??0)+qty));
    }
    // A non-empty record with no recoverable species should not overwrite the original.
    if(stored.mix.length>0&&quantities.size===0)return null;
    for(const [id,qty] of quantities)mix.push({id,qty});
  }
  const candidate=object(stored.manualLayout);
  const manualLayout=candidate&&typeof candidate.basis==='string'&&candidate.basis.length<=100000&&Array.isArray(candidate.tiles)&&candidate.tiles.length<=192&&candidate.tiles.every(id=>id===null||(typeof id==='string'&&known.has(id)))?{basis:candidate.basis,tiles:candidate.tiles as (string|null)[]}:null;
  const heightBands=stored.heightBands===true;
  const measured=stored.measuredLayout===undefined?null:validateMeasuredLayout(stored.measuredLayout,settings,plants);if(measured&&!measured.ok)return null;
  return {...(measured?.ok?{measuredLayout:measured.placements}:{}),settings,mix,seed:typeof stored.seed==='number'&&Number.isSafeInteger(stored.seed)?stored.seed:17,accessible:stored.accessible===true,grouped:!heightBands&&stored.grouped===true,heightBands,quantityMode:stored.quantityMode==='species'?'species':'average',appliedChoice:oneOf(stored.appliedChoice,['close','midpoint','wide'] as const,'midpoint'),manualLayout};
}
