import {bedArea, polygonBounds, type BedPoint, type BedShape} from './bedGeometry.ts';

export const obstacleKinds=['Tree','Shrub','Path','Rock','Other'] as const;
export const MAX_OBSTACLES=32;
type Base={id:string;kind:typeof obstacleKinds[number];label:string;x:number;y:number};
export type Obstacle=Base & ({shape:'circle';radius:number}|{shape:'rectangle';width:number;length:number});
const EPS=1e-8;
export const obstacleArea=(o:Obstacle)=>o.shape==='circle'?Math.PI*o.radius**2:o.width*o.length;
export const excludedArea=(obstacles:Obstacle[]=[]):number=>obstacles.reduce((sum,o)=>sum+obstacleArea(o),0);
export const plantableArea=(width:number,length:number,shape?:BedShape,obstacles:Obstacle[]=[])=>Math.max(0,bedArea(width,length,shape)-excludedArea(obstacles));
const bounds=(o:Obstacle)=>o.shape==='circle'?{left:o.x-o.radius,right:o.x+o.radius,top:o.y-o.radius,bottom:o.y+o.radius}:{left:o.x,right:o.x+o.width,top:o.y,bottom:o.y+o.length};
function distance2(p:BedPoint,a:BedPoint,b:BedPoint){
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
 return (p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2;
}
function insidePolygon(p:BedPoint,points:BedPoint[]){
 let inside=false;
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if(distance2(p,a,b)<=EPS**2)return true;
 if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}
 return inside;
}
// Polygon edges must not enter the open rectangle (including concave notches).
function crossesInterior(a:BedPoint,b:BedPoint,r:ReturnType<typeof bounds>){
 let lo=0,hi=1;
 for(const [p,d,min,max] of [[a.x,b.x-a.x,r.left+EPS,r.right-EPS],[a.y,b.y-a.y,r.top+EPS,r.bottom-EPS]]){
  if(min>max)return false;
  if(d===0){if(p<min||p>max)return false;continue;}
  const s=(min-p)/d,t=(max-p)/d;lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));if(lo>hi)return false;
 }
 return true;
}
// Maximize the ellipse's implicit quadratic over a circle by solving the
// two-dimensional trust-region multiplier equation (including the hard case).
function circleInEllipse(o:Extract<Obstacle,{shape:'circle'}>,width:number,length:number){
 const a=width/2,b=length/2,u=Math.abs(o.x-a),v=Math.abs(o.y-b),r=o.radius;
 const A=1/a**2,B=1/b**2,M=Math.max(A,B),g=A*u,h=B*v;
 if(A===B)return Math.hypot(u,v)+r<=a+EPS;
 let px=0,py=0;
 if(A>B&&g===0&&h/(A-B)<=r){py=h/(A-B);px=Math.sqrt(Math.max(0,r*r-py*py));}
 else if(B>A&&h===0&&g/(B-A)<=r){px=g/(B-A);py=Math.sqrt(Math.max(0,r*r-px*px));}
 else {
  let lo=M,hi=M+Math.hypot(g,h)/r;
  for(let i=0;i<80;i++){const mid=lo+(hi-lo)/2;if(mid===lo||mid===hi)break;const norm=Math.hypot(g/(mid-A),h/(mid-B));if(norm>r)lo=mid;else hi=mid;}
  px=g/(hi-A);py=h/(hi-B);
 }
 return A*(u+px)**2+B*(v+py)**2<=1+EPS;
}
export function obstacleInside(o:Obstacle,width:number,length:number,shape?:BedShape){
 const r=bounds(o);
 if(r.left<-EPS||r.top<-EPS||r.right>width+EPS||r.bottom>length+EPS)return false;
 const corners=[{x:r.left,y:r.top},{x:r.right,y:r.top},{x:r.right,y:r.bottom},{x:r.left,y:r.bottom}];
 if(!shape)return true;
 if(shape.kind==='ellipse')return o.shape==='circle'?circleInEllipse(o,width,length):corners.every(p=>((p.x-width/2)/(width/2))**2+((p.y-length/2)/(length/2))**2<=1+EPS);
 const b=polygonBounds(shape.points),points=shape.points.map(p=>({x:p.x-b.minX,y:p.y-b.minY}));
 if(o.shape==='circle')return insidePolygon(o,points)&&points.every((p,i)=>distance2(o,p,points[(i+1)%points.length])>=Math.max(0,o.radius-EPS)**2);
 return corners.every(p=>insidePolygon(p,points))&&!points.some((p,i)=>crossesInterior(p,points[(i+1)%points.length],r));
}
export function obstaclesOverlap(a:Obstacle,b:Obstacle):boolean{
 if(a.shape==='circle'&&b.shape==='circle')return Math.hypot(a.x-b.x,a.y-b.y)<a.radius+b.radius-EPS;
 if(a.shape==='rectangle'&&b.shape==='rectangle'){const x=bounds(a),y=bounds(b);return Math.min(x.right,y.right)-Math.max(x.left,y.left)>EPS&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>EPS;}
 const c=a.shape==='circle'?a:b as Extract<Obstacle,{shape:'circle'}>,r=bounds(a.shape==='rectangle'?a:b);
 return Math.hypot(c.x-Math.max(r.left,Math.min(r.right,c.x)),c.y-Math.max(r.top,Math.min(r.bottom,c.y)))<c.radius-EPS;
}
export function validateObstacles(raw:unknown,width:number,length:number,shape?:BedShape):{ok:true;obstacles:Obstacle[]}|{ok:false;error:string}{
 const fail=(error:string)=>({ok:false,error} as const);
 if(!Array.isArray(raw)||raw.length>MAX_OBSTACLES)return fail('Use at most '+MAX_OBSTACLES+' obstacles.');
 const list:Obstacle[]=[];
 const numeric=(n:unknown,min:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=500;
 for(const value of raw){
  if(!value||typeof value!=='object'||typeof value.id!=='string'||!value.id||value.id.length>80||list.some(o=>o.id===value.id)||!obstacleKinds.includes(value.kind)||typeof value.label!=='string'||value.label.length>60||!numeric(value.x,0)||!numeric(value.y,0))return fail('Enter valid obstacle details and coordinates.');
  const base:Base={id:value.id,kind:value.kind,label:value.label,x:value.x,y:value.y};
  let o:Obstacle;
  if(value.shape==='circle'&&numeric(value.radius,0.01))o={...base,shape:'circle',radius:value.radius};
  else if(value.shape==='rectangle'&&numeric(value.width,0.01)&&numeric(value.length,0.01))o={...base,shape:'rectangle',width:value.width,length:value.length};
  else return fail('Enter positive obstacle dimensions (at least 0.01 ft).');
  const name=o.label||o.kind;
  if(!obstacleInside(o,width,length,shape))return fail(name+' must fit entirely inside the bed boundary.');
  const conflict=list.find(p=>obstaclesOverlap(p,o));if(conflict)return fail(name+' overlaps '+(conflict.label||conflict.kind)+'. Move or resize an obstacle.');
  list.push(o);
 }
 return {ok:true,obstacles:list};
}
export function pointInBed(p:BedPoint,width:number,length:number,shape?:BedShape):boolean {
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>width||p.y>length)return false;
 if(shape?.kind==='ellipse')return ((p.x-width/2)/(width/2))**2+((p.y-length/2)/(length/2))**2<=1+EPS;
 if(shape?.kind==='polygon'){const b=polygonBounds(shape.points);return insidePolygon(p,shape.points.map(v=>({x:v.x-b.minX,y:v.y-b.minY})))}
 return true;
}
export function pointInObstacle(p:BedPoint,o:Obstacle):boolean {
 if(o.shape==='circle')return Math.hypot(p.x-o.x,p.y-o.y)<=o.radius+EPS;
 return p.x>=o.x-EPS&&p.x<=o.x+o.width+EPS&&p.y>=o.y-EPS&&p.y<=o.y+o.length+EPS;
}
