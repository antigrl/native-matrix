import { cloneBedShape } from './bedGeometry.ts';
import { defaults, normalize, type Plant } from './planner.ts';
import { decodeSavedPlan, type SavedPlan } from './savedPlan.ts';

export const PROJECTS_KEY='native-matrix-gardens-v2';
export const LEGACY_KEY='native-matrix-astro-v1';
export interface GardenProject { id:string; plan:SavedPlan }
export interface GardenProjects { version:2; activeId:string; gardens:GardenProject[] }
export type WorkspaceLoad={workspace:GardenProjects;status:'fresh'|'loaded'|'migrated'|'unreadable'};

export function clonePlan(plan:SavedPlan):SavedPlan {
  return {...plan,...(plan.measuredLayout?{measuredLayout:plan.measuredLayout.map(p=>({...p}))}:{}),settings:{...plan.settings,...(plan.settings.obstacles?{obstacles:plan.settings.obstacles.map(o=>({...o}))}:{}),...(plan.settings.bedShape?{bedShape:cloneBedShape(plan.settings.bedShape)}:{})},mix:plan.mix.map(x=>({...x})),manualLayout:plan.manualLayout?{basis:plan.manualLayout.basis,tiles:[...plan.manualLayout.tiles]}:null};
}
export function singleGarden(plan:SavedPlan):GardenProjects {
  return {version:2,activeId:'garden-1',gardens:[{id:'garden-1',plan:clonePlan(plan)}]};
}
export function activeGarden(workspace:GardenProjects):GardenProject {
  return workspace.gardens.find(g=>g.id===workspace.activeId)!;
}
export function decodeProjects(raw:string,plants:Plant[]):GardenProjects|null {
  try{
    const stored=JSON.parse(raw);
    if(!stored||stored.version!==2||typeof stored.activeId!=='string'||!Array.isArray(stored.gardens)||!stored.gardens.length)return null;
    const gardens:GardenProject[]=[],seen=new Set<string>();
    for(const entry of stored.gardens){
      if(!entry||typeof entry.id!=='string'||!entry.id||seen.has(entry.id)||!entry.plan)return null;
      const plan=decodeSavedPlan(JSON.stringify(entry.plan),plants);
      if(!plan)return null;
      gardens.push({id:entry.id,plan});seen.add(entry.id);
    }
    if(!seen.has(stored.activeId))return null;
    return {version:2,activeId:stored.activeId,gardens};
  }catch{return null}
}
/** Prefer v2; never overwrite an unreadable newer record or discard a legacy plan. */
export function loadProjects(newRaw:string|null,legacyRaw:string|null,starter:SavedPlan,plants:Plant[]):WorkspaceLoad {
  if(newRaw!==null){
    const workspace=decodeProjects(newRaw,plants);
    return workspace?{workspace,status:'loaded'}:{workspace:singleGarden(starter),status:'unreadable'};
  }
  if(legacyRaw!==null){
    const plan=decodeSavedPlan(legacyRaw,plants);
    return plan?{workspace:singleGarden(plan),status:'migrated'}:{workspace:singleGarden(starter),status:'unreadable'};
  }
  return {workspace:singleGarden(starter),status:'fresh'};
}
export function saveActiveGarden(workspace:GardenProjects,plan:SavedPlan):GardenProjects {
  return {...workspace,gardens:workspace.gardens.map(g=>g.id===workspace.activeId?{...g,plan:clonePlan(plan)}:g)};
}
export function openGarden(workspace:GardenProjects,id:string,plan:SavedPlan):GardenProjects {
  if(!workspace.gardens.some(g=>g.id===id)||id===workspace.activeId)return workspace;
  return {...saveActiveGarden(workspace,plan),activeId:id};
}
function nextId(workspace:GardenProjects):string {
  const ids=new Set(workspace.gardens.map(g=>g.id));
  let n=1;while(ids.has('garden-'+n))n++;return 'garden-'+n;
}
function uniqueName(workspace:GardenProjects,base:string):string {
  const names=new Set(workspace.gardens.map(g=>g.plan.settings.name.toLowerCase()));
  let n=1,name=base.slice(0,60);
  while(names.has(name.toLowerCase())){n++;const suffix=' '+n;name=base.slice(0,60-suffix.length)+suffix}
  return name;
}
export function newGarden(workspace:GardenProjects,current:SavedPlan):GardenProjects {
  const saved=saveActiveGarden(workspace,current),id=nextId(saved);
  const plan:SavedPlan={settings:{...defaults,name:uniqueName(saved,'New garden')},mix:[],seed:17,accessible:current.accessible,grouped:false,heightBands:false,quantityMode:'average',appliedChoice:'midpoint',manualLayout:null};
  return {...saved,activeId:id,gardens:[...saved.gardens,{id,plan}]};
}
export function duplicateGarden(workspace:GardenProjects,current:SavedPlan):GardenProjects {
  const saved=saveActiveGarden(workspace,current),id=nextId(saved),plan=clonePlan(current);
  plan.settings={...plan.settings,name:uniqueName(saved,normalize(current.settings).name.slice(0,53)+' (copy)')};
  return {...saved,activeId:id,gardens:[...saved.gardens,{id,plan}]};
}
export function deleteActiveGarden(workspace:GardenProjects):GardenProjects {
  if(workspace.gardens.length<=1)return workspace;
  const index=workspace.gardens.findIndex(g=>g.id===workspace.activeId);
  const gardens=workspace.gardens.filter(g=>g.id!==workspace.activeId);
  return {...workspace,gardens,activeId:gardens[Math.min(index,gardens.length-1)].id};
}
export function decodeGardenBackup(raw:string,plants:Plant[]):GardenProjects|null {
 const workspace=decodeProjects(raw,plants);if(workspace)return workspace;
 try{const x=JSON.parse(raw);if(x.version!==undefined||!x.settings||!Array.isArray(x.mix))return null;const p=decodeSavedPlan(raw,plants);return p?singleGarden(p):null}catch{return null}
}
export function mergeGardenBackup(workspace:GardenProjects,current:SavedPlan,backup:GardenProjects){
 let next=saveActiveGarden(workspace,current);
 for(const g of backup.gardens){const id=nextId(next),plan=clonePlan(g.plan);plan.settings.name=uniqueName(next,plan.settings.name+' (imported)');next={...next,activeId:g.id===backup.activeId?id:next.activeId,gardens:[...next.gardens,{id,plan}]}}
 return next;
}
export const RECOVERY_PREFIX='native-matrix-recovery-v2-';
export function recoverUnreadableWorkspace(storage:Pick<Storage,'getItem'|'setItem'>,expectedRaw:string|null,expectedLegacy:string|null,session:GardenProjects,plants:Plant[],stamp:string){
 try{
 const raw=storage.getItem(PROJECTS_KEY),legacy=raw===null?storage.getItem(LEGACY_KEY):null;
 if(raw!==expectedRaw||legacy!==expectedLegacy)return {ok:false as const,error:'Storage changed. Reopen before recovering.'};
 const original=raw??legacy;if(original===null||(raw!==null?decodeProjects(raw,plants):decodeSavedPlan(original,plants)))return {ok:false as const,error:'No unreadable save to recover.'};
 const serialized=JSON.stringify(session);if(!decodeProjects(serialized,plants))return {ok:false as const,error:'Current session is invalid.'};
 let key=RECOVERY_PREFIX+stamp,n=1;while(storage.getItem(key)!==null&&n<=1000)key=RECOVERY_PREFIX+stamp+'-'+n++;
 if(storage.getItem(key)!==null)return {ok:false as const,error:'No available recovery archive key. Download the original before retrying.'};
 storage.setItem(key,original);if(storage.getItem(key)!==original)throw Error('Archive verification failed');
 if(storage.getItem(PROJECTS_KEY)!==raw||(raw===null&&storage.getItem(LEGACY_KEY)!==legacy))return {ok:false as const,error:'Storage changed during recovery.'};
 storage.setItem(PROJECTS_KEY,serialized);if(storage.getItem(PROJECTS_KEY)!==serialized)throw Error('Save verification failed');
 return {ok:true as const,key,serialized};
 }catch{return {ok:false as const,error:'Recovery could not be saved. Download the original before retrying.'}}
}
