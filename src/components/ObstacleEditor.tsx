import {useState, useRef} from 'preact/hooks';
import {BedOutline} from './BedGeometry';
import {obstacleKinds, obstacleArea, validateObstacles, MAX_OBSTACLES, type Obstacle} from '../lib/obstacles';
import type {Settings} from '../lib/planner';

type Draft={kind:Obstacle['kind'];shape:Obstacle['shape'];label:string;x:string;y:string;width:string;length:string;radius:string};
const initial=():Draft=>({kind:'Tree',shape:'circle',label:'',x:'',y:'',width:'',length:'',radius:''});
const fmt=(n:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
export default function ObstacleEditor({settings,onApply}:{settings:Settings;onApply:(obstacles:Obstacle[])=>boolean}){
 const obstacles=settings.obstacles??[];
 const [draft,setDraft]=useState<Draft>(initial);
 const [editing,setEditing]=useState<string|null>(null);
 const [message,setMessage]=useState('');
 const [error,setError]=useState(false);
 const first=useRef<HTMLSelectElement>(null);
 const change=<K extends keyof Draft>(k:K,v:Draft[K])=>{setDraft(d=>({...d,[k]:v}));setMessage('');setError(false)};
 const reset=()=>{setDraft(initial());setEditing(null);setMessage('');setError(false)};
 const edit=(o:Obstacle)=>{setEditing(o.id);setDraft({...initial(),kind:o.kind,shape:o.shape,label:o.label,x:String(o.x),y:String(o.y),...(o.shape==='circle'?{radius:String(o.radius)}:{width:String(o.width),length:String(o.length)})});setMessage('');setError(false);first.current?.focus()};
 const save=()=>{
  const number=(v:string)=>v.trim()?Number(v):NaN;
  let seq=1;while(obstacles.some(o=>o.id==='obstacle-'+seq))seq++;
  const base={id:editing??'obstacle-'+seq,kind:draft.kind,label:draft.label.trim(),x:number(draft.x),y:number(draft.y)};
  const candidate:Obstacle=draft.shape==='circle'?{...base,shape:'circle',radius:number(draft.radius)}:{...base,shape:'rectangle',width:number(draft.width),length:number(draft.length)};
  const result=validateObstacles(editing?obstacles.map(o=>o.id===editing?candidate:o):[...obstacles,candidate],settings.width,settings.length,settings.bedShape);
  if(!result.ok){setMessage(result.error);setError(true);return;}
  if(!onApply(result.obstacles)){setMessage("Move or remove measured plants before placing this obstacle.");setError(true);return;}reset();setMessage(editing?'Obstacle updated.':'Obstacle added.');first.current?.focus();
 };
 const field=(key:'x'|'y'|'radius'|'width'|'length',label:string)=><div><label for={'obstacle-'+key}>{label}</label><input id={'obstacle-'+key} type="text" inputMode="decimal" value={draft[key]} onInput={e=>change(key,e.currentTarget.value)}/></div>;
 return <fieldset class="bed-editor obstacle-editor" onKeyDown={e=>{if(e.key==='Enter'&&(e.target as HTMLElement).tagName==='INPUT')e.preventDefault()}}>
 <legend>Existing features &amp; obstacles</legend>
 <p class="helper">Mark ground that cannot be planted, such as trunks, existing shrubs, paths or rocks. Measure the exclusion footprint, not necessarily the full canopy. Features must fit inside the bed and cannot overlap; touching edges are allowed.</p>
 <BedOutline width={settings.width} length={settings.length} shape={settings.bedShape} obstacles={obstacles}/>
 {obstacles.length>0&&<ul class="obstacle-list">{obstacles.map((o,i)=><li key={o.id}><div><strong>{i+1}. {o.label||o.kind}</strong><span>{o.kind} · {o.shape==='circle'?fmt(o.radius*2)+' ft diameter':fmt(o.width)+' × '+fmt(o.length)+' ft'} · {fmt(obstacleArea(o))} sq ft</span><span>{o.shape==='circle'?'Center':'Top-left'}: {fmt(o.x)}, {fmt(o.y)} ft</span></div><div class="obstacle-actions"><button type="button" class="outline" aria-label={'Edit '+(o.label||o.kind)+' '+(i+1)} onClick={()=>edit(o)}>Edit</button><button type="button" class="outline" aria-label={'Remove '+(o.label||o.kind)+' '+(i+1)} onClick={()=>{onApply(obstacles.filter(p=>p.id!==o.id));if(editing===o.id)reset();setMessage('Obstacle removed.');setError(false);first.current?.focus()}}>Remove</button></div></li>)}</ul>}
 <h3>{editing?'Edit obstacle':'Add obstacle'}</h3>
 <div class="field-pair"><div><label for="obstacle-kind">Feature</label><select ref={first} id="obstacle-kind" value={draft.kind} onChange={e=>{const kind=e.currentTarget.value as Draft['kind'];setDraft(d=>({...d,kind,shape:kind==='Path'?'rectangle':d.shape}));setMessage('');setError(false)}}>{obstacleKinds.map(k=><option key={k}>{k}</option>)}</select></div><div><label for="obstacle-shape">Footprint</label><select id="obstacle-shape" value={draft.shape} onChange={e=>change('shape',e.currentTarget.value as Draft['shape'])}><option value="circle">Circle</option><option value="rectangle">Rectangle</option></select></div></div>
 <label for="obstacle-label">Name (optional)</label><input id="obstacle-label" value={draft.label} maxLength={60} onInput={e=>change('label',e.currentTarget.value)}/>
 <p class="helper">X and Y are feet from the upper-left of the bed's bounding box to the {draft.shape==='circle'?'center':'top-left corner'} of the feature.</p>
 <div class="field-pair">{field('x','X (ft)')}{field('y','Y (ft)')}</div>
 {draft.shape==='circle'?field('radius','Radius (ft)'):<div class="field-pair">{field('width','Width (ft)')}{field('length','Length (ft)')}</div>}
 <div class="obstacle-actions"><button class="primary wide" type="button" onClick={save} disabled={!editing&&obstacles.length>=MAX_OBSTACLES}>{editing?'Save obstacle changes':'Add obstacle'}</button>{editing&&<button type="button" class="outline" onClick={()=>{reset();first.current?.focus()}}>Cancel</button>}</div>
 <p role="status" class={error?'shape-error':'helper'}>{message}</p>
 </fieldset>;
}
