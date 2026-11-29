// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, slab, strut, pipe, flange } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,7.85,13.7);
  slab(p,'edge',0,1.32,.6,7.56,1.64,11.85,.64);
  slab(p,'orange',0,4.34,3.38,6.55,4.30,4.39,.58);
  slab(p,'steel',0,2.65,4.46,6.92,2.13,4.60,.37);
  flange(p,0,1.42,6.71,1,1);
  for (const x of [-2,2]) {
    const z=x<0?-2.70:-4.28;
    cylinder(p,'steel',x,10.97,z,1.72,11.65);
    cylinder(p,'teal',x,12.48,z,1.81,1.12);
    cylinder(p,'rib',x,16.88,z,1.84,.49);
    cylinder(p,'orange',x,17.48,z,1.53,.75,1.82);
    pipe(p,'silver',[x,6.1,z],[x,3.11,4.36],.47);
  }
  for (const x of [-3.57,3.57]) {
    for (const z of [-5.86,1.5]) strut(p,'rib',[x,1.64,z],[x,16.7,z],.32);
    strut(p,'edge',[x,3.04,1.5],[x,15.1,-5.86],.40,.32);
  }
  for (const y of [7.8,16.2]) block(p,'steel',0,y,-2.05,7.32,.29,8.35);
  cylinder(p,'rib',-2,18.67,-2.70,.52,2.43);
}
