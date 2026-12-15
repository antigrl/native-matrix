import { excludedArea, type Obstacle } from '../lib/obstacles';
import { useEffect, useRef, useState } from 'preact/hooks';
import { bedArea, lShapePoints, rectanglePoints, polygonBounds, validatePolygon, shapeLabel, MAX_VERTICES, type BedShape } from '../lib/bedGeometry';
import type { Settings } from '../lib/planner';

const fmt=(n:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
export function BedOutline({width,length,shape,obstacles=[]}:{width:number;length:number;shape?:BedShape;obstacles?:Obstacle[]}){
 const scale=Math.min(216/width,116/length);
 const w=width*scale,h=length*scale,x=(240-w)/2,y=(140-h)/2;
 const points=shape?.kind==='polygon'?shape.points:null;
 const bounds=points?polygonBounds(points):null;
 return <figure class="bed-outline"><svg viewBox="0 0 240 140" role="img" aria-label={shapeLabel(shape)+' boundary, '+fmt(width)+' feet wide, '+fmt(length)+' feet long, '+fmt(bedArea(width,length,shape))+' square feet gross, '+fmt(bedArea(width,length,shape)-excludedArea(obstacles))+' square feet plantable, '+obstacles.length+' obstacles'}>
   <rect x={x} y={y} width={w} height={h} class="bed-outline-bounds"/>
   {shape?.kind==='ellipse'?<ellipse cx={120} cy={70} rx={w/2} ry={h/2} class="bed-outline-fill"/>:points&&bounds?<polygon class="bed-outline-fill" points={points.map(p=>`${x+(p.x-bounds.minX)*scale},${y+(p.y-bounds.minY)*scale}`).join(' ')}/>:<rect x={x} y={y} width={w} height={h} class="bed-outline-fill"/>}
   {obstacles.map((o,i)=><g key={o.id}><title>{i+1}. {o.label||o.kind}</title>{o.shape==='circle'?<circle class="bed-obstacle" cx={x+o.x*scale} cy={y+o.y*scale} r={o.radius*scale}/>:<rect class="bed-obstacle" x={x+o.x*scale} y={y+o.y*scale} width={o.width*scale} height={o.length*scale}/>}<text class="bed-obstacle-number" x={x+(o.x+(o.shape==='rectangle'?o.width/2:0))*scale} y={y+(o.y+(o.shape==='rectangle'?o.length/2:0))*scale}>{i+1}</text></g>)}
 </svg><figcaption>{shapeLabel(shape)} · {fmt(width)} × {fmt(length)} ft bounds · <strong>{fmt(bedArea(width,length,shape))} sq ft gross</strong>{obstacles.length>0&&<> · {fmt(excludedArea(obstacles))} excluded · <strong>{fmt(Math.max(0,bedArea(width,length,shape)-excludedArea(obstacles)))} sq ft plantable</strong></>}</figcaption></figure>
}
type DraftPoint={x:string;y:string};
const draft=(points:{x:number;y:number}[]):DraftPoint[]=>points.map(p=>({x:String(p.x),y:String(p.y)}));
export default function BedGeometry({settings,onApply}:{settings:Settings;onApply:(shape?:BedShape)=>boolean}){
 const [mode,setMode]=useState<'rectangle'|'ellipse'|'polygon'>(settings.bedShape?.kind??'rectangle');
 const [points,setPoints]=useState<DraftPoint[]>(()=>draft(settings.bedShape?.kind==='polygon'?settings.bedShape.points:rectanglePoints(settings.width,settings.length)));
 const [message,setMessage]=useState('');
 const focusCorner=useRef<number|null>(null);
 useEffect(()=>{if(focusCorner.current!==null){document.getElementById('bed-x-'+focusCorner.current)?.focus();focusCorner.current=null}},[points.length]);
 const signature=JSON.stringify(settings.bedShape??null);
 useEffect(()=>{setMode(settings.bedShape?.kind??'rectangle');setPoints(draft(settings.bedShape?.kind==='polygon'?settings.bedShape.points:rectanglePoints(settings.width,settings.length)));setMessage('')},[signature,settings.width,settings.length]);
 const validation=mode==='polygon'?validatePolygon(points.map(p=>({x:p.x.trim()?Number(p.x):NaN,y:p.y.trim()?Number(p.y):NaN}))):null;
 const proposed=mode==='ellipse'?{kind:'ellipse'} as const:mode==='polygon'&&validation?.ok?{kind:'polygon',points:validation.points} as const:undefined;
 const changeMode=(next:'rectangle'|'ellipse'|'polygon')=>{setMode(next);setMessage('');if(next==='polygon'&&settings.bedShape?.kind!=='polygon')setPoints(draft(rectanglePoints(settings.width,settings.length)))};
 const updatePoint=(i:number,axis:'x'|'y',value:string)=>{setPoints(prev=>prev.map((p,j)=>i===j?{...p,[axis]:value}:p));setMessage('')};
 const apply=()=>{if(mode==='polygon'&&!validation?.ok){setMessage(validation&&!validation.ok?validation.error:'Check the boundary.');return}setMessage(onApply(proposed)?'Bed shape applied. Plant quantities remain unchanged until you adjust or regenerate them.':'Existing obstacles do not fit the new boundary. Move or remove them first.')};
 return <fieldset class="bed-editor" onKeyDown={e=>{if(e.key==='Enter'&&(e.target as HTMLElement).tagName==='INPUT')e.preventDefault()}}><legend>Bed shape</legend>
   <p class="helper">Current: {shapeLabel(settings.bedShape)}. Coordinates and dimensions are in feet. Apply to save changes; the selected mix is not replaced.</p>
   <label for="bed-shape">Shape to edit</label><select id="bed-shape" value={mode} onChange={e=>changeMode(e.currentTarget.value as typeof mode)}><option value="rectangle">Rectangle</option><option value="ellipse">Ellipse / oval</option><option value="polygon">Custom boundary</option></select>
   {mode==='polygon'&&<><p class="helper">Enter corners in order around the perimeter. X is horizontal, Y is vertical. The last corner connects to the first; no holes or intersecting edges.</p><button type="button" class="outline" onClick={()=>{setPoints(draft(lShapePoints(settings.width,settings.length)));setMessage('L-shaped example loaded. Adjust the corners, then apply.')}}>Use L-shaped example</button>
   <div class="bed-points" role="group" aria-label="Boundary corners" aria-describedby={validation&&!validation.ok?'shape-validation':undefined}>{points.map((p,i)=><div class="bed-point-row" key={i}><span class="bed-point-number">Corner {i+1}</span><div><label for={'bed-x-'+i}>X (ft)</label><input id={'bed-x-'+i} aria-label={'Corner '+(i+1)+' X (ft)'} type="text" inputMode="decimal" value={p.x} onInput={e=>updatePoint(i,'x',e.currentTarget.value)}/></div><div><label for={'bed-y-'+i}>Y (ft)</label><input id={'bed-y-'+i} aria-label={'Corner '+(i+1)+' Y (ft)'} type="text" inputMode="decimal" value={p.y} onInput={e=>updatePoint(i,'y',e.currentTarget.value)}/></div><button class="outline bed-remove-point" type="button" aria-label={'Remove corner '+(i+1)} disabled={points.length<=3} onClick={()=>{focusCorner.current=Math.min(i,points.length-2);setPoints(prev=>prev.filter((_,j)=>i!==j))}}>Remove</button></div>)}</div>
   <button type="button" class="outline" disabled={points.length>=MAX_VERTICES} onClick={()=>{focusCorner.current=points.length;setPoints(prev=>[...prev,{x:'',y:''}])}}>Add corner</button></>}
   {validation&&!validation.ok?<p class="shape-error" id="shape-validation" role="status">{validation.error}</p>:<BedOutline width={validation?.ok?validation.width:settings.width} length={validation?.ok?validation.length:settings.length} shape={proposed}/>}
   <button type="button" class="primary wide" disabled={mode==='polygon'&&!validation?.ok} onClick={apply}>Apply bed shape</button>
   {message&&<p class="helper" role="status">{message}</p>}
 </fieldset>
}
