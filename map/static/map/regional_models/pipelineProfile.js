// Profiles from VerticalBuild v36 pipe-support-forms.js. Metres, Y-up.
import * as T from '../vendor/three.module.min.js';

export const PIPE_LAYOUT=Object.freeze({minimumLength:4,spacing:8,endClearance:2});
// SM_Pipe_Static LOD0: transverse bounds ±0.749999821 m. Mk2 reuses
// the Pipeline mesh family (its inventory contains no separate pipe mesh).
export const PIPE_BODY_RADIUS=.75;
export const PIPE_MAX_RADIUS=.86;
export function pipeRadiusForClass(){return PIPE_BODY_RADIUS;}
function studyRadius(name){
  return /MK2/i.test(name??'')?.94:/NoIndicator/.test(name??'')?.995:.88;
}
// Viewer policy; spacing follows arc length, with equal margins at both ends.
export function pipeIndicatorCenters(length,clean=false){
  if(clean||!Number.isFinite(length)||length<PIPE_LAYOUT.minimumLength)return [];
  const count=1+Math.floor((length-2*PIPE_LAYOUT.endClearance)/PIPE_LAYOUT.spacing);
  const first=(length-(count-1)*PIPE_LAYOUT.spacing)/2;
  return Array.from({length:count},(_,i)=>first+i*PIPE_LAYOUT.spacing);
}
export function pipeParts(input,variant='Build_Pipeline_C',{indicators=true}={}){
  const points=[];
  for(const p of input){
    if(![p.x,p.y,p.z].every(Number.isFinite))return [];
    if(!points.length||p.distanceToSquared(points.at(-1))>1e-12)points.push(p.clone());
  }
  if(points.length<2)return [];
  const distances=[0];
  for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+points[i].distanceTo(points[i-1]));
  const length=distances.at(-1),numeric=typeof variant==='number';
  const mk2=!numeric&&/MK2/i.test(variant),clean=!numeric&&/NoIndicator/.test(variant);
  const radius=numeric?variant:studyRadius(variant);
  const radialScale=numeric?1:PIPE_BODY_RADIUS/radius;
  if(!(radius>0)||!Number.isFinite(radius))return [];
  const centers=numeric||!indicators?[]:pipeIndicatorCenters(length,clean),half=mk2?1.10:.88;
  const tangents=points.map((p,i)=>{
    const back=p.clone().sub(points[Math.max(0,i-1)]);
    const t=points[Math.min(i+1,points.length-1)].clone().sub(p).add(back);
    return (t.lengthSq()<1e-12?back:t).normalize();
  });
  let normal=new T.Vector3(0,1,0);
  if(Math.abs(normal.dot(tangents[0]))>.9)normal.set(1,0,0);
  normal.crossVectors(tangents[0],normal).normalize();
  const normals=[];
  for(let i=0;i<points.length;i++){
    if(i)normal.applyQuaternion(new T.Quaternion().setFromUnitVectors(tangents[i-1],tangents[i]));
    normal.addScaledVector(tangents[i],-normal.dot(tangents[i])).normalize();
    normals.push(normal.clone());
  }
  function frame(s){
    s=Math.max(0,Math.min(length,s));
    let lo=0,hi=distances.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(distances[mid]<=s)lo=mid;else hi=mid;}
    const u=(s-distances[lo])/(distances[hi]-distances[lo]);
    const t=tangents[lo].clone().lerp(tangents[hi],u);
    if(t.lengthSq()<1e-12)t.copy(tangents[lo]);
    t.normalize();
    const n=normals[lo].clone().lerp(normals[hi],u);
    n.addScaledVector(t,-n.dot(t));
    if(n.lengthSq()<1e-12)n.copy(normals[lo]);
    n.normalize();
    return {p:points[lo].clone().lerp(points[hi],u),n,b:new T.Vector3().crossVectors(t,n),t};
  }
  const batches=new Map();
  function triangle(key,a,b,c){
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(...a.toArray(),...b.toArray(),...c.toArray());
  }
  function ring(s,r){const f=frame(s);return Array.from({length:32},(_,i)=>{
    const a=i*Math.PI/16;
    return f.p.clone().addScaledVector(f.n,r*radialScale*Math.cos(a)).addScaledVector(f.b,r*radialScale*Math.sin(a));
  });}
  function sweep(key,a,b,r){
    if(b-a<1e-8)return;
    const knots=[a,...distances.filter(s=>s>a+1e-8&&s<b-1e-8),b];
    let previous=ring(a,r);
    for(const s of knots.slice(1)){
      const next=ring(s,r);
      for(let i=0;i<32;i++){
        const j=(i+1)%32;
        triangle(key,previous[i],previous[j],next[j]);
        triangle(key,previous[i],next[j],next[i]);
      }
      previous=next;
    }
  }
  // Leave actual gaps in the orange shell for the embedded flow assembly.
  const bodyKey=numeric?'steel':clean&&!mk2?'ficsitOrange':'orange';
  let start=0;
  for(const c of centers){sweep(bodyKey,start,c-half,radius);start=c+half;}
  sweep(bodyKey,start,length,radius);
  function mapped(key,geometry,s){
    const f=frame(s),g=geometry.index?geometry.toNonIndexed():geometry,p=g.attributes.position;
    const vertices=[];
    for(let i=0;i<p.count;i++)vertices.push(f.p.clone().addScaledVector(f.n,p.getX(i)*radialScale).addScaledVector(f.b,p.getY(i)*radialScale).addScaledVector(f.t,p.getZ(i)));
    for(let i=0;i<vertices.length;i+=3)triangle(key,...vertices.slice(i,i+3));
    if(g!==geometry)g.dispose();geometry.dispose();
  }
  function torus(key,s,r,t){mapped(key,new T.TorusGeometry(r,t,8,32),s);}
  for(const c of centers){
    sweep('black',c-half,c+half,mk2?.955:.91);
    const spread=mk2?.68:.44,d=mk2?.16:.22;
    for(const offset of [-spread,0,spread]){
      sweep('orange',c+offset-d/2,c+offset+d/2,.965);
      for(const side of [-1,1])torus('rib',c+offset+side*d/2,.947,.053);
    }
    for(const sign of [-1,1])sweep('steel',c+sign*half-.05,c+sign*half+.05,.98);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4;
      mapped('silver',new T.CylinderGeometry(.025,.025,half*2+.08,8).rotateX(Math.PI/2).translate(Math.cos(a)*.94,Math.sin(a)*.94,0),c);
    }
  }
  if(mk2){
    const count=Math.floor(length/1.6),margin=(length-count*1.6)/2;
    for(let i=0;i<count;i++){
      const s=margin+(i+.5)*1.6;
      if(centers.some(c=>Math.abs(s-c)<half+.2))continue;
      torus('steel',s,.942,.018);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        mapped('silver',new T.BoxGeometry(.065,.15,.20).rotateZ(a).translate(Math.cos(a)*.965,Math.sin(a)*.965,0),s);
      }
    }
  }
  return Array.from(batches,([key,vertices])=>{
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();return {key,geometry};
  });
}
export function regionalPipeParts(points,variant='Build_Pipeline_C',options){
  const parts=pipeParts(points.map(([x,y,z])=>new T.Vector3(x,z,-y)),variant,options);
  try{return parts.map(({key,geometry})=>{
    geometry.rotateX(Math.PI/2);
    return {key,positions:new Float32Array(geometry.attributes.position.array)};
  });}finally{parts.forEach(({geometry})=>geometry.dispose());}
}
