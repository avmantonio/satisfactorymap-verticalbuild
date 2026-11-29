// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, slab, port, strut } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,8.9,15.8);
  slab(p,'steel',0,1.42,5.52,8.24,2.24,4.44,.53);
  for (const x of [-2.07,2.07]) port(p,x,1.44,7.78,2.36,1.84,1);
  slab(p,'steel',0,1.42,-5.56,6.14,2.22,4.4,.43);
  port(p,0,1.43,-7.78,2.41,1.73,-1);
  for (const z of [-4.4,1.8]) {
    for (const s of [-1,1]) {
      const x=4.14*s;
      strut(p,'steel',[x,1.00,z],[x,6.72,z],.72,1.05);
      strut(p,'rib',[x,6.72,z],[1.92*s,10.12,z],.71,1.05);
      strut(p,'orange',[x,2.3,z+.47],[x,5.9,z+.47],.27,.19);
    }
    block(p,'rib',0,10.11,z,4.08,.72,1.05);
  }
  for (const x of [-3.79,-1.88,1.88,3.79]) block(p,'edge',x,Math.abs(x)>3?6.95:10.2,-1.4,.67,.60,6.8);
  slab(p,'black',0,1.6,0,5.8,1.9,7.45,.48);
  cylinder(p,'silver',0,2.83,.53,1.56,.59);
  cylinder(p,'orange',1.75,2.97,-1.35,.68,1.65);
  strut(p,'orange',[1.75,3.57,-1.35],[.45,5.35,-.28],.71);
  strut(p,'silver',[.45,5.35,-.28],[-.47,4.42,.84],.48);
}
