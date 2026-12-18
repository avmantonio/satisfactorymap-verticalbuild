import {pipe} from './primitives.js';

// One local Z-axis assembly; both end faces use the same construction.
// Thickness includes the bolt heads. 'valve' uses a dark metal blind plate.
export function pipelineHead(parts,{center=[0,0,0],axis='z',diameter=2,depth=.94,
  termination='orange',bolts=6}={}) {
  const out=[],r=diameter/2,h=depth/2;
  const cyl=(key,a,b,radius,sides=12)=>pipe(out,key,[0,0,a],[0,0,b],radius,sides);
  cyl('steel',-h+.10,h-.10,r*.81);
  for(const sign of [-1,1]){
    const span=(key,a,b,rad)=>cyl(key,sign*a,sign*b,rad);
    span(termination==='valve'?'steel':'orange',h-.19,h-.05,r);
    // Dark retaining ring surrounds the recessed orange cover on each face.
    span('black',h-.05,h-.015,r*.82);
    span(termination==='valve'?'rib':'orange',h-.015,h,r*.70);
  }
  // Exposed tie rods connect the two outer flanges.
  const rodCount=Math.min(bolts,6);
  for(let i=0;i<rodCount;i++){
    const a=(i+.5)*2*Math.PI/rodCount,x=Math.cos(a)*r*.905,y=Math.sin(a)*r*.905;
    pipe(out,'silver',[x,y,-h+.11],[x,y,h-.11],r*.032,6);
  }
  for(const part of out){
    if(axis==='x')part.geometry.rotateY(Math.PI/2);
    if(axis==='y')part.geometry.rotateX(-Math.PI/2);
    part.geometry.translate(...center);parts.push(part);
  }
}
