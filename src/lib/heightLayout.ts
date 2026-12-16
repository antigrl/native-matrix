import type {Plant} from './planner.ts';

export const heightArrangements = [
  {id:'random', label:'Random', description:'Mix all planting heights freely.'},
  {id:'graduated', label:'Graduated', description:'Lower plants toward the front, taller plants toward the back.'},
  {id:'island', label:'Island', description:'Taller plants toward the center, lower plants near the edges.'},
  {id:'waves', label:'Rolling waves', description:'Repeated height peaks and valleys across the bed.'},
  {id:'emergent', label:'Emergent', description:'Scatter taller plants as accents among the lower planting.'},
] as const;
export type HeightArrangement = typeof heightArrangements[number]['id'];
export function readHeightArrangement(value:unknown):HeightArrangement {
  return heightArrangements.some(a=>a.id===value)?value as HeightArrangement:'random';
}

/** Upper end of a documented mature height range; no guess for missing data. */
export function matureHeight(plant:Plant|undefined):number|null {
  const height=plant?.research.dimensionsFt?.height;
  return height&&height.length===2&&height.every(n=>Number.isFinite(n)&&n>0)&&height[1]>=height[0]?height[1]:null;
}

function randomSource(seed:number) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}

/** Reorder only the known-height tiles. Empty and undocumented spots stay where
 * the original seeded shuffle placed them; counts and scaled-preview size never change. */
export function arrangeByHeight(grid:readonly (string|null)[],cols:number,plants:ReadonlyMap<string,Plant>,mode:HeightArrangement,seed:number):(string|null)[] {
  const out=[...grid];
  if(mode==='random'||!grid.length)return out;
  const width=Math.max(1,Math.min(grid.length,Math.floor(cols)||1));
  const rows=Math.ceil(grid.length/width);
  const random=randomSource(seed);
  const points=grid.flatMap((id,i)=>{
    if(!id)return [];
    const height=matureHeight(plants.get(id));
    return height===null?[]:[{id,i,height,x:i%width,y:Math.floor(i/width),jitter:random()}];
  });
  if(points.length<2)return out;
  const sorted=[...points].sort((a,b)=>a.height-b.height||a.jitter-b.jitter);
  const phase=random()*2*Math.PI;
  // Tall accents are deliberately separated before assigning lower tiers.
  const peaks=new Set<number>();
  if(mode==='emergent'){
    const n=Math.max(1,Math.round(points.length*.18));
    const candidates=[...points];
    const first=candidates.splice(Math.floor(random()*candidates.length),1)[0];
    const anchors=[first];peaks.add(first.i);
    while(anchors.length<n&&candidates.length){
      const distance=(p:typeof first)=>Math.min(...anchors.map(a=>(p.x-a.x)**2+(p.y-a.y)**2))+.2*p.jitter;
      let best=0,bestDistance=-1;
      candidates.forEach((p,i)=>{const d=distance(p);if(d>bestDistance){best=i;bestDistance=d;}});
      const p=candidates.splice(best,1)[0];anchors.push(p);peaks.add(p.i);
    }
  }
  const score=(p:typeof points[number])=>{
    const x=width>1?p.x/(width-1):.5,y=rows>1?p.y/(rows-1):.5;
    if(mode==='graduated')return 1-y+.12*p.jitter;
    if(mode==='island')return 1-Math.max(Math.abs(2*x-1),Math.abs(2*y-1))+.12*p.jitter;
    if(mode==='waves')return Math.sin(x*Math.PI*4+y*Math.PI*1.4+phase)+.25*p.jitter;
    return peaks.has(p.i)?2+p.jitter:p.jitter;
  };
  const positions=[...points].sort((a,b)=>score(a)-score(b)||a.i-b.i);
  positions.forEach((p,i)=>{out[p.i]=sorted[i].id;});
  return out;
}

/** Fixed height bands keep colors comparable across gardens and shuffles. */
export const heightBands = [
  {id:'ground',label:'Up to 1 ft',max:1,color:'#e4edb5',accessible:'#e5edfa'},
  {id:'low',label:'Over 1–2 ft',max:2,color:'#a9d4ae',accessible:'#abd4f0'},
  {id:'medium',label:'Over 2–3 ft',max:3,color:'#8bc9cf',accessible:'#83b6e0'},
  {id:'tall',label:'Over 3–5 ft',max:5,color:'#edba82',accessible:'#ffd08a'},
  {id:'very-tall',label:'Over 5 ft',max:Infinity,color:'#d4a6c6',accessible:'#e5b1ed'},
] as const;
export const unknownHeightBand={id:'unknown',label:'Unknown height',color:'#d8d9d5',accessible:'#d8d9d5'} as const;
export function heightBand(plant:Plant|undefined) {
  const height=matureHeight(plant);
  return height===null?unknownHeightBand:heightBands.find(b=>height<=b.max)!;
}
export function heightDescription(plant:Plant|undefined):string {
  if(matureHeight(plant)===null)return 'Height not documented';
  const [min,max]=plant!.research.dimensionsFt!.height;
  const format=(n:number)=>Number(n.toFixed(2)).toString();
  return min===max?format(min)+' ft':format(min)+'–'+format(max)+' ft';
}
