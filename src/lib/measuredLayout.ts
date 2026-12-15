import {isHerbaceousGroup} from './planner.ts';
import {pointInBed,pointInObstacle} from './obstacles.ts';
import type {Plant,Settings,MixItem} from './planner.ts';
export interface MeasuredPlant {id:string;plantId:string;x:number;y:number}
export const MAX_MEASURED_PLANTS=300;
type Result={ok:true;placements:MeasuredPlant[]}|{ok:false;error:string};
const fail=(error:string):Result=>({ok:false,error});
type Point={x:number;y:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function problem(p:Point,s:Settings,others:Point[]):string|null {
 if(!pointInBed(p,s.width,s.length,s.bedShape))return 'Outside the garden boundary.';
 if(s.obstacles?.some(o=>pointInObstacle(p,o)))return 'Inside an existing obstacle.';
 if(others.some(q=>distance(p,q)<1e-6))return 'A plant already occupies this point.';
 return null;
}
export function validateMeasuredLayout(raw:unknown,s:Settings,plants:Plant[]):Result {
 if(!Array.isArray(raw)||raw.length>MAX_MEASURED_PLANTS)return fail('Use at most 300 measured plants.');
 const known=new Set(plants.filter(p=>isHerbaceousGroup(p.group)).map(p=>p.id)),ids=new Set<string>(),out:MeasuredPlant[]=[];
 for(const p of raw){
  if(!p||typeof p.id!=='string'||!p.id||p.id.length>80||ids.has(p.id)||!known.has(p.plantId)||typeof p.x!=='number'||typeof p.y!=='number')return fail('Invalid measured plant.');
  const error=problem(p,s,out);if(error)return fail(error);
  out.push({id:p.id,plantId:p.plantId,x:p.x,y:p.y});ids.add(p.id);
 }
 return {ok:true,placements:out};
}
export function placementCounts(positions:MeasuredPlant[],mix:MixItem[]){
 const counts=new Map<string,{planned:number;placed:number;remaining:number;excess:number}>();
 for(const p of mix)counts.set(p.id,{planned:p.qty,placed:0,remaining:p.qty,excess:0});
 for(const p of positions){const n=counts.get(p.plantId)??{planned:0,placed:0,remaining:0,excess:0};n.placed++;n.remaining=Math.max(0,n.planned-n.placed);n.excess=Math.max(0,n.placed-n.planned);counts.set(p.plantId,n)}
 return counts;
}
export function spacingRange(p?:Plant){const r=p?.research.spacingFt;return r?.length===2&&r.every(v=>Number.isFinite(v)&&v>0)&&r[0]<=r[1]?r:null}
export function spacingBetween(a?:Plant,b?:Plant){const x=spacingRange(a),y=spacingRange(b);return x&&y?(x[0]+y[0])/2:null}
export function measuredSpacingSummary(positions:MeasuredPlant[],plants:Plant[]){
 const byId=new Map(plants.map(p=>[p.id,p]));let close=0,unknown=0;
 for(let i=0;i<positions.length;i++)for(let j=0;j<i;j++){const a=positions[i],b=positions[j],min=spacingBetween(byId.get(a.plantId),byId.get(b.plantId));if(min===null)unknown++;else if(distance(a,b)<min-1e-6)close++}
 return {close,unknown};
}
const round=(n:number)=>Math.round(n*1e6)/1e6;
export const snapCoordinate=(n:number,step:number)=>Number.isFinite(step)&&step>0?round(Math.round(n/step)*step):n;
export const MAP_WIDTH=360,MAP_HEIGHT=230;
export const defaultViewport={zoom:1,x:0,y:0};
export type Viewport=typeof defaultViewport;
export function clampViewport(v:Viewport):Viewport{const zoom=Math.min(8,Math.max(1,v.zoom));return {zoom,x:Math.min(MAP_WIDTH-MAP_WIDTH/zoom,Math.max(0,v.x)),y:Math.min(MAP_HEIGHT-MAP_HEIGHT/zoom,Math.max(0,v.y))}}
export function zoomViewport(v:Viewport,zoom:number){zoom=Math.min(8,Math.max(1,zoom));return clampViewport({zoom,x:v.x+MAP_WIDTH/(2*v.zoom)-MAP_WIDTH/(2*zoom),y:v.y+MAP_HEIGHT/(2*v.zoom)-MAP_HEIGHT/(2*zoom)})}
export function visibleGridLines(min:number,max:number,step:number,limit=80){if(!Number.isFinite(step)||step<=0||max<min)return [];const first=Math.ceil(min/step),last=Math.floor(max/step),stride=Math.max(1,Math.ceil((last-first+1)/limit));const out:number[]=[];for(let i=first;i<=last&&out.length<limit;i+=stride)out.push(round(i*step));return out}
export interface BatchSpec {plantId:string;x:number;y:number;rows:number;columns:number;spacing:number}
export function batchPoints(b:BatchSpec):Point[]{if(!Number.isInteger(b.rows)||!Number.isInteger(b.columns)||b.rows<1||b.columns<1||b.rows*b.columns>300||!Number.isFinite(b.spacing)||b.spacing<=0||b.spacing>500||!Number.isFinite(b.x)||!Number.isFinite(b.y))return [];return Array.from({length:b.rows*b.columns},(_,i)=>({x:round(b.x+i%b.columns*b.spacing),y:round(b.y+Math.floor(i/b.columns)*b.spacing)}))}
export function nextPlantId(p:MeasuredPlant[]){const ids=new Set(p.map(x=>x.id));let n=1;while(ids.has('plant-'+n))n++;return 'plant-'+n}
export function placeBatch(b:BatchSpec,positions:MeasuredPlant[],mix:MixItem[],s:Settings,plants:Plant[]):Result {
 const points=batchPoints(b);if(!points.length)return fail('Enter valid batch dimensions and spacing.');
 if(points.length>(placementCounts(positions,mix).get(b.plantId)?.remaining??0))return fail('Batch exceeds remaining planned quantity.');
 if(points.length+positions.length>300)return fail('The measured layout supports up to 300 plants.');
 const out=[...positions];for(const p of points)out.push({...p,plantId:b.plantId,id:nextPlantId(out)});
 return validateMeasuredLayout(out,s,plants);
}
export const removeSpeciesPositions=(p:MeasuredPlant[],id:string)=>p.filter(x=>x.plantId!==id);
export interface PlacementHistory {past:MeasuredPlant[][];future:MeasuredPlant[][]}
export const emptyHistory=():PlacementHistory=>({past:[],future:[]});
const copy=(p:MeasuredPlant[])=>p.map(x=>({...x}));
export function recordPlacement(h:PlacementHistory,current:MeasuredPlant[],next:MeasuredPlant[]):PlacementHistory{return JSON.stringify(current)===JSON.stringify(next)?h:{past:[...h.past,copy(current)].slice(-25),future:[]}}
export function stepPlacementHistory(h:PlacementHistory,current:MeasuredPlant[],direction:'undo'|'redo',s:Settings,plants:Plant[]){
 const source=direction==='undo'?h.past:h.future,target=source.at(-1);if(!target)return {ok:false as const,error:'No edit to '+direction+'.'};
 const result=validateMeasuredLayout(target,s,plants);if(!result.ok)return result;
 return {...result,history:direction==='undo'?{past:h.past.slice(0,-1),future:[...h.future,copy(current)]}:{past:[...h.past,copy(current)],future:h.future.slice(0,-1)}};
}
export function previewBatchPoints(b:BatchSpec,positions:MeasuredPlant[],s:Settings,plants:Plant[]){
 const points=batchPoints(b),byId=new Map(plants.map(p=>[p.id,p])),plant=byId.get(b.plantId);
 return points.map((p,i)=>{let close=false,unknown=false;const others=[...positions,...points.filter((_,j)=>i!==j).map(q=>({...q,plantId:b.plantId}))];
 for(const q of others){const min=spacingBetween(plant,byId.get(q.plantId));if(min===null)unknown=true;else if(distance(p,q)<min-1e-6)close=true}
 return {...p,problem:problem(p,s,others),close,unknown};});
}
