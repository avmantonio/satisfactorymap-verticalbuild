// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, slab, port, strut, pipe, profile } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,17.65,19.65);
  slab(p,'steel',0,1.66,5.05,17.25,2.25,9.0,.66);
  for (const x of [-5.93,-1.98,1.98,5.93]) port(p,x,1.43,9.57,2.88,1.88,1);
  slab(p,'steel',0,1.44,-5.7,12,1.92,7.1,.62);
  port(p,0,1.44,-9.32,2.51,1.8,-1);
  slab(p,'rib',0,2.85,4.94,13.7,.26,7.32,.55);
  for (const x of [-7.6,7.6]) {
    slab(p,'orange',x,2.42,2.36,1.65,3.75,9.53,.40);
    block(p,'steel',x,2.55,5.1,1.22,1.42,6.7);
    strut(p,'edge',[x,2.2,.72],[x*.79,7.6,-.02],1.14);
    strut(p,'silver',[x,2,-7.35],[x*.76,6.7,-5.75],.58);
  }
  profile(p,'steel',[[-6.72,5.7],[6.72,5.7],[7.2,8.8],[5.95,10.42],[-5.95,10.42],[-7.2,8.8]],3.9,-7.58);
  slab(p,'rib',0,10.45,-1.79,12.0,.42,10.2,.47);
  slab(p,'black',0,10.68,-1.9,7.96,.10,5.25,.23);
  block(p,'black',0,7.64,3.94,9.3,1.75,.08);
  block(p,'orange',0,9.44,3.96,11.65,.23,.16);
  for (const x of [-7.03,7.03]) {
    block(p,'orange',x,8.49,-2.1,.60,2.25,8.16);
    pipe(p,'silver',[x,4.4,-7.08],[x,6.8,-8.16],.57);
    pipe(p,'rib',[x,6.7,-8.16],[x,11.59,-8.16],.57);
    cylinder(p,'orange',x,11.6,-8.16,.66,.65);
  }
}
