// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { cylinder, slab, strut, pipe, orb, flange } from './primitives.js';

export function make(p) {
  for (const x of [-6.26,6.26]) {
    orb(p,'steel',x,10.25,.03,3.62,3.30,7.95);
    for (const z of [-3.3,3.3]) pipe(p,'rib',[x,10.25,z-.42],[x,10.25,z+.42],3.55);
    strut(p,'orange',[x,12.7,-5.72],[x,12.7,5.82],.40,.45);
  }
  slab(p,'edge',0,10.60,0,14.70,1.39,14.0,.75);
  pipe(p,'rib',[0,.16,2.07],[0,9.91,2.07],1.96);
  cylinder(p,'orange',0,8.40,2.07,2.08,1.37);
  for (const y of [.34,1.79,3.15,4.16]) cylinder(p,'edge',0,y,2.07,2.02,.23);
  pipe(p,'orange',[-2.85,18.06,-2.56],[2.85,18.06,-2.56],5.14,14);
  pipe(p,'rib',[-2.99,18.06,-2.56],[2.99,18.06,-2.56],4.84,14);
  for (const x of [-3.07,3.07]) {
    pipe(p,'edge',[x*.93,18.06,-2.56],[x,18.06,-2.56],3.93,14);
    pipe(p,'silver',[x,18.06,-2.56],[x*1.12,18.06,-2.56],1.37);
    for (let i=0;i<6;i++) {
      const angle=i*Math.PI/3;
      strut(p,'rib',[x,18.06+Math.cos(angle)*1.1,-2.56+Math.sin(angle)*1.1],
        [x,18.06+Math.cos(angle)*4.3,-2.56+Math.sin(angle)*4.3],.40);
    }
  }
  pipe(p,'rib',[3.91,13.1,-4.34],[3.91,23.93,-4.34],.84);
  cylinder(p,'silver',3.91,24.43,-4.34,1.06,2.53);
  flange(p,0,13.65,7.21,1.27,1);
}
