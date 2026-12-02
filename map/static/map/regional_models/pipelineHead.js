import * as T from '../vendor/three.module.min.js';
import {pipe} from './primitives.js';

// One local Z-axis assembly; both end faces use the same construction.
// Thickness includes the bolt heads. 'valve' uses a dark metal blind plate.
export function pipelineHead(parts,{center=[0,0,0],axis='z',diameter=2,depth=.94,
  termination='orange',bolts=12}={}) {
  const out=[],r=diameter/2,h=depth/2;
  const cyl=(key,a,b,radius,sides=48)=>pipe(out,key,[0,0,a],[0,0,b],radius,sides);
  cyl('steel',-h+.10,h-.10,r*.81);
  for(const sign of [-1,1]){
    const span=(key,a,b,rad)=>cyl(key,sign*a,sign*b,rad);
    span(termination==='valve'?'steel':'orange',h-.19,h-.075,r);
    // Dark retaining ring surrounds the recessed orange cover on each face.
    span('black',h-.075,h-.040,r*.84);
    span(termination==='valve'?'rib':'orange',h-.039,h-.018,r*.74);
    span(termination==='valve'?'black':'orange',h-.017,h-.012,r*.57);
    const seam=new T.TorusGeometry(r*.575,r*.009,6,48);
    seam.translate(0,0,sign*(h-.011));out.push({key:'steel',geometry:seam});
    for(let i=0;i<bolts;i++){
      const angle=(i+.5)*2*Math.PI/bolts;
      for(const [rad,radius,start,end] of [[.905,.052,h-.074,h],[.66,.031,h-.017,h-.002]]){
        const x=Math.cos(angle)*r*rad,y=Math.sin(angle)*r*rad;
        pipe(out,'silver',[x,y,sign*start],[x,y,sign*end],r*radius,6);
      }
    }
  }
  // Exposed tie rods connect the two outer flanges.
  for(let i=0;i<bolts;i++){
    const a=(i+.5)*2*Math.PI/bolts,x=Math.cos(a)*r*.905,y=Math.sin(a)*r*.905;
    pipe(out,'silver',[x,y,-h+.11],[x,y,h-.11],r*.026,8);
  }
  for(const part of out){
    if(axis==='x')part.geometry.rotateY(Math.PI/2);
    if(axis==='y')part.geometry.rotateX(-Math.PI/2);
    part.geometry.translate(...center);parts.push(part);
  }
}
