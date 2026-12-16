import type {Plant} from './planner.ts';
import {isHerbaceousGroup} from './planner.ts';
export const IMPORTED_PLAN_KEY='native-matrix-measured-import-v1';
export type PlannedPoint={id:string;code:string;plantId:string;x:number;y:number;status:'new'|'deferred'|'existing'};
export type PlanFeature={id:string;code:string;label:string;x:number;y:number;radius:number;status:'existing'|'proposed'};
export type PlanArea={id:string;label:string;kind:'path'|'obstacle'|'caution';polygon:[number,number][]};
export type ImportedPlan={version:1;name:string;width:number;length:number;netArea?:number;points:PlannedPoint[];features:PlanFeature[];areas:PlanArea[];notes:string[]};
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const str=(v:unknown,max=120):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=max;
export function readImportedPlan(raw:string,plants:Plant[]):ImportedPlan|null{
 try{
  if(raw.length>2_000_000)return null;
  const p=JSON.parse(raw);
  if(!p||p.version!==1||!str(p.name)||!finite(p.width)||!finite(p.length)||p.width<=0||p.width>500||p.length<=0||p.length>500||!Array.isArray(p.points)||p.points.length>10000||!Array.isArray(p.features)||p.features.length>500||!Array.isArray(p.areas)||p.areas.length>100||!Array.isArray(p.notes)||p.notes.length>30||!p.notes.every((s:unknown)=>str(s,800)))return null;
  if(p.netArea!==undefined&&(!finite(p.netArea)||p.netArea<0||p.netArea>p.width*p.length))return null;
  const known=new Set(plants.filter(v=>isHerbaceousGroup(v.group)).map(v=>v.id)),ids=new Set<string>();
  const id=(v:unknown)=>{if(!str(v,80)||ids.has(v))return false;ids.add(v);return true;};
  const point=(x:unknown,y:unknown)=>finite(x)&&finite(y)&&x>=0&&x<=p.width&&y>=0&&y<=p.length;
  if(!p.points.every((v:PlannedPoint)=>v&&id(v.id)&&str(v.code,12)&&known.has(v.plantId)&&point(v.x,v.y)&&['new','deferred','existing'].includes(v.status)))return null;
  if(!p.features.every((v:PlanFeature)=>v&&id(v.id)&&str(v.code,12)&&str(v.label)&&point(v.x,v.y)&&finite(v.radius)&&v.radius>=0&&v.radius<=50&&['existing','proposed'].includes(v.status)))return null;
  if(!p.areas.every((v:PlanArea)=>v&&id(v.id)&&str(v.label)&&['path','obstacle','caution'].includes(v.kind)&&Array.isArray(v.polygon)&&v.polygon.length>=3&&v.polygon.length<=200&&v.polygon.every(c=>Array.isArray(c)&&c.length===2&&point(c[0],c[1]))))return null;
  return p as ImportedPlan;
 }catch{return null}
}
export function importedCounts(plan:ImportedPlan){
 const total=new Map<string,{plantId:string;code:string;newCount:number;existing:number;deferred:number;total:number}>();
 for(const p of plan.points){const v=total.get(p.plantId)??{plantId:p.plantId,code:p.code,newCount:0,existing:0,deferred:0,total:0};v.total++;if(p.status==='new')v.newCount++;else if(p.status==='existing')v.existing++;else v.deferred++;total.set(p.plantId,v);}
 return [...total.values()].sort((a,b)=>b.total-a.total);
}
