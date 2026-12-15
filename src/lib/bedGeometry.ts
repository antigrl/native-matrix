/** Feet, in a local top-down coordinate system. A polygon is a single simple boundary. */
export interface BedPoint {x:number;y:number}
export type BedShape={kind:'ellipse'}|{kind:'polygon';points:BedPoint[]};
export const MAX_VERTICES=24;
const EPS=1e-8;
const cross=(a:BedPoint,b:BedPoint,c:BedPoint)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const onSegment=(a:BedPoint,b:BedPoint,p:BedPoint)=>Math.abs(cross(a,b,p))<=EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS;
const intersection=(a:BedPoint,b:BedPoint,c:BedPoint,d:BedPoint)=>{
 const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);
 return ((u>EPS&&v< -EPS||u< -EPS&&v>EPS)&&(w>EPS&&z< -EPS||w< -EPS&&z>EPS))||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
};
export function polygonBounds(points:BedPoint[]){
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const minX=Math.min(...xs),minY=Math.min(...ys);
 return {minX,minY,width:Math.max(...xs)-minX,length:Math.max(...ys)-minY};
}
export function polygonArea(points:BedPoint[]):number {
 return Math.abs(points.reduce((sum,p,i)=>{const next=points[(i+1)%points.length];return sum+p.x*next.y-next.x*p.y},0))/2;
}
export type PolygonValidation={ok:true;points:BedPoint[];area:number;width:number;length:number}|{ok:false;error:string};
export function validatePolygon(raw:unknown):PolygonValidation {
 if(!Array.isArray(raw)||raw.length<3||raw.length>MAX_VERTICES)return {ok:false,error:'Enter 3 to 24 boundary corners.'};
 const points:BedPoint[]=[];
 for(const p of raw){
  if(!p||typeof p.x!=='number'||typeof p.y!=='number'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>500||p.y>500)return {ok:false,error:'Every corner needs an X and Y measurement from 0 to 500 feet.'};
  points.push({x:p.x,y:p.y});
 }
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)if(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)<=EPS)return {ok:false,error:'Each corner must be different. The boundary closes automatically.'};
 const n=points.length;
 // Backtracking adjacent edges overlap even though they share a corner.
 for(let i=0;i<n;i++){
  const a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n];
  if(Math.abs(cross(a,b,c))<=EPS&&(a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y)>EPS)return {ok:false,error:'Boundary edges cannot overlap or double back.'};
 }
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  if(j===i+1||i===0&&j===n-1)continue;
  if(intersection(points[i],points[(i+1)%n],points[j],points[(j+1)%n]))return {ok:false,error:'Boundary edges cross or touch. List corners in order around the outside.'};
 }
 const bounds=polygonBounds(points),area=polygonArea(points);
 if(bounds.width<1||bounds.length<1||area<=EPS)return {ok:false,error:'The bed needs a positive area and bounds at least 1 foot wide and long.'};
 return {ok:true,points,area,width:bounds.width,length:bounds.length};
}
export function decodeBedShape(raw:unknown):BedShape|null {
 if(!raw||typeof raw!=='object')return null;
 const value=raw as {kind?:unknown;points?:unknown};
 if(value.kind==='ellipse')return {kind:'ellipse'};
 if(value.kind==='polygon'){const result=validatePolygon(value.points);if(result.ok)return {kind:'polygon',points:result.points}}
 return null;
}
export function cloneBedShape(shape:BedShape):BedShape {return shape.kind==='ellipse'?{kind:'ellipse'}:{kind:'polygon',points:shape.points.map(p=>({...p}))}}
export function bedArea(width:number,length:number,shape?:BedShape):number {
 if(shape?.kind==='ellipse')return Math.PI*width*length/4;
 if(shape?.kind==='polygon')return polygonArea(shape.points);
 return width*length;
}
export function shapeLabel(shape?:BedShape):string {return shape?.kind==='ellipse'?'Ellipse':shape?.kind==='polygon'?'Custom boundary':'Rectangle'}
export function rectanglePoints(width:number,length:number):BedPoint[]{return [{x:0,y:0},{x:width,y:0},{x:width,y:length},{x:0,y:length}]}
export function lShapePoints(width:number,length:number):BedPoint[]{
 return [{x:0,y:0},{x:width,y:0},{x:width,y:length/2},{x:width/2,y:length/2},{x:width/2,y:length},{x:0,y:length}];
}
