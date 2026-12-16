import {useEffect,useRef,useState} from 'preact/hooks';
import type {Plant} from '../lib/planner';
import {heightBand,heightBands,unknownHeightBand,heightDescription} from '../lib/heightLayout';
import {IMPORTED_PLAN_KEY,importedCounts,readImportedPlan,type ImportedPlan} from '../lib/importedPlan';
const palette=['#9dbb83','#c5d53d','#e3a9c6','#84bdad','#a8c7e7','#f0c95b','#bba9dc','#dac0a2','#efa493','#d4b46e','#dfe28c','#b2d5a8','#e6a65d','#8bbbd6','#d3a6e0','#c2d4c2'];
export default function ImportedPlantingPlan({plants,accessible}:{plants:Plant[];accessible:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),file=useRef<HTMLInputElement>(null);
 const [plan,setPlan]=useState<ImportedPlan|null>(null),[height,setHeight]=useState(true),[error,setError]=useState(''),[saveMessage,setSaveMessage]=useState(''),[zoom,setZoom]=useState(1);
 useEffect(()=>{try{const raw=localStorage.getItem(IMPORTED_PLAN_KEY);if(raw){const saved=readImportedPlan(raw,plants);if(saved)setPlan(saved);else setSaveMessage('Saved measured plan could not be read. Import its original file to view it.')}}catch{}},[]);
 const open=()=>dialog.current?.showModal();
 const read=async(f:File|undefined)=>{if(!f)return;setError('');try{
  if(f.size>2_000_000)throw Error('File is too large.');
  const parsed=readImportedPlan(await f.text(),plants);
  if(!parsed)throw Error('Invalid measured plan file. Check its format, coordinates, and plant IDs.');
  setPlan(parsed);setZoom(1);try{localStorage.setItem(IMPORTED_PLAN_KEY,JSON.stringify(parsed));setSaveMessage('Saved in this browser; your regular matrix is unchanged.')}catch{setSaveMessage('Browser storage unavailable; this plan is open for this session only.')}
 }catch(e){setError(e instanceof Error?e.message:'Could not open the plan.')}finally{if(file.current)file.current.value='';}};
 const byId=new Map(plants.map(p=>[p.id,p]));
 const counts=plan?importedCounts(plan):[];
 const colors=new Map(counts.map((c,i)=>[c.plantId,palette[i%palette.length]]));
 const color=(id:string)=>height?(accessible?heightBand(byId.get(id)).accessible:heightBand(byId.get(id)).color):colors.get(id)??'#ddd';
 return <>
 <button class="outline open-measured" onClick={open}>Open measured plan</button>
 <dialog ref={dialog} class="imported-plan-dialog" aria-labelledby="imported-plan-title" onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close()}}}>
 <div class="section-heading split"><div><h2 id="imported-plan-title">{plan?.name??'Open measured planting plan'}</h2><p>{plan?'Imported positions are kept separate from the regular planting matrix.':'Open a Native Matrix measured plan JSON file from your device.'}</p></div><button class="outline" onClick={()=>dialog.current?.close()}>Close</button></div>
 <input type="file" accept=".json,application/json" ref={file} class="sr-only" tabIndex={-1} aria-label="Measured plan file" onChange={e=>void read(e.currentTarget.files?.[0])}/>
 <button class="outline" onClick={()=>file.current?.click()}>{plan?'Open another plan file':'Choose plan file'}</button>
 {error&&<p role="alert" class="notice">{error}</p>}{saveMessage&&<p class="helper" role="status">{saveMessage}</p>}
 {plan&&<>
 <div class="imported-plan-summary"><strong>{plan.points.length} planting positions · {counts.length} species</strong><span>{plan.width} × {plan.length} ft · {plan.netArea===undefined?'':plan.netArea+' sq ft plantable · '}{plan.features.length} separate site plants</span></div>
 <div class="imported-map-controls"><label class="check"><input type="checkbox" checked={height} onChange={e=>setHeight(e.currentTarget.checked)}/>Color-code measured plan by height</label><label>Map zoom <select value={zoom} onChange={e=>setZoom(Number(e.currentTarget.value))}><option value={1}>Fit / 100%</option><option value={1.5}>150%</option><option value={2}>200%</option></select></label></div>
 {height&&<div class="height-key"><h3>Mature height (upper estimate)</h3><div class="height-bands">{[...heightBands,unknownHeightBand].map(b=><span key={b.id}><i class="height-swatch" style={{backgroundColor:accessible?b.accessible:b.color}} aria-hidden="true"/>{b.label}</span>)}</div></div>}
 <div class="layout-scroll imported-map" tabIndex={0} role="region" aria-label="Measured planting map, scroll to inspect all original positions">
 <svg viewBox={`-2.5 -2.5 ${plan.width+5} ${plan.length+5}`} style={{width:'100%',minWidth:Math.min(8000,Math.max(700,plan.width*22)*zoom)+'px'}} role="img" aria-label={`${plan.name}: ${plan.points.length} mapped planting positions, north at top. The complete species quantities appear below.`}>
 <rect x={0} y={0} width={plan.width} height={plan.length} fill="#edf1db" stroke="#52604a" stroke-width={.08}/>
 {plan.areas.map(a=><g key={a.id}><polygon points={a.polygon.map(([x,y])=>`${x},${plan.length-y}`).join(' ')} fill={a.kind==='path'?'#d4c09e':a.kind==='obstacle'?'#a89a85':'#f0d998'} opacity={a.kind==='caution'?.5:.9} stroke="#807458" stroke-width={.04}><title>{a.label}</title></polygon></g>)}
 {plan.features.map(p=><g key={p.id} data-site-feature={p.id}><circle cx={p.x} cy={plan.length-p.y} r={Math.max(.35,p.radius)} fill={p.status==='proposed'?'#b7d091':'#8cab79'} fill-opacity={.5} stroke="#58764b" stroke-width={.07} stroke-dasharray={p.status==='proposed'?'.18 .12':undefined}><title>{p.code} · {p.label} · {p.status}</title></circle></g>)}
 {plan.points.map(p=><g key={p.id} data-plant-id={p.plantId} data-status={p.status}><title>{p.code} · {byId.get(p.plantId)?.name} · {heightDescription(byId.get(p.plantId))} · {p.status} · {p.x}, {p.y} ft</title><circle cx={p.x} cy={plan.length-p.y} r={.25} fill={color(p.plantId)} stroke={p.status==='existing'?'#223a2b':p.status==='deferred'?'#695140':'#f9fbef'} stroke-width={p.status==='new'?.035:.065} stroke-dasharray={p.status==='deferred'?'.08 .05':undefined}/><text x={p.x} y={plan.length-p.y+.08} text-anchor="middle" font-size={.23} font-weight="700" fill="#142719" pointer-events="none">{p.code}</text></g>)}
 {plan.features.map(p=><text key={p.id} x={p.x} y={plan.length-p.y+.12} font-size={.36} font-weight="700" text-anchor="middle" fill="#20392a" stroke="#f9fbef" stroke-width={.075} paint-order="stroke" pointer-events="none">{p.code}</text>)}
 <text x={plan.width/2} y={-1.1} font-size={.45} text-anchor="middle" fill="#253b38">NORTH ↑</text><text x={plan.width/2} y={plan.length+1.1} font-size={.45} text-anchor="middle" fill="#253b38">SOUTH · {plan.width} ft</text>
 </svg></div>
 <p class="helper">Dashed planting circles = deferred; dark outline = existing. Dashed larger circles = proposed site plants. View is based on imported coordinates, not a randomized grid.</p>
 <div class="table-scroll" tabIndex={0} role="region" aria-label="Imported planting quantities"><table><thead><tr>{['Plant','Mature height','New','Deferred','Existing','Total'].map(t=><th scope="col" key={t}>{t}</th>)}</tr></thead><tbody>{counts.map(c=><tr key={c.plantId}><td><span class="legend-key" style={{backgroundColor:color(c.plantId)}}>{c.code}</span> {byId.get(c.plantId)?.name}</td><td>{heightDescription(byId.get(c.plantId))}</td><td>{c.newCount}</td><td>{c.deferred}</td><td>{c.existing}</td><td>{c.total}</td></tr>)}</tbody></table></div>
 {plan.features.length>0&&<details><summary>Existing and proposed site plants ({plan.features.length})</summary><ul>{plan.features.map(p=><li key={p.id}>{p.code} · {p.label} · {p.status}</li>)}</ul></details>}
 {plan.notes.length>0&&<details open><summary>Site and planting notes</summary><ul>{plan.notes.map((n,i)=><li key={i}>{n}</li>)}</ul></details>}
 </>}
 </dialog>
 </>;
}
