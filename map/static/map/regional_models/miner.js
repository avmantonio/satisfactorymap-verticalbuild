// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, slab, port, strut } from './primitives.js';

export function make(p) {
  slab(p,'edge',0,.44,.45,5.87,.77,11.69,.40);
  for (const x of [-2.15,2.15]) for (const z of [-4.1,-.1]) {
    strut(p,'rib',[x,.72,z],[x,16.65,z],.34,.45);
    block(p,'steel',x,.55,z,1.23,.69,1.84);
  }
  for (const y of [2.2,9.2,16.5]) {
    slab(p,'edge',0,y,-2.1,5.2,.43,5.2,.35);
    if (y===9.2) slab(p,'orange',0,y+.25,-2.1,5.7,.25,5.7,.35);
  }
  for (const x of [-2.17,2.17]) {
    for (const [low,high] of [[2.45,8.99],[9.41,16.25]]) {
      strut(p,'rib',[x,low,-3.95],[x,high,-.23],.28);
      strut(p,'rib',[x,low,-.23],[x,high,-3.95],.28);
    }
  }
  cylinder(p,'steel',0,12.47,-2.1,1.54,7.7);
  cylinder(p,'silver',0,4.83,-2.10,.58,8.3);
  cylinder(p,'orange',0,16.93,-2.1,2.28,.45);
  cylinder(p,'rib',0,17.5,-2.1,.58,.97);
  for (const x of [-.9,.9]) strut(p,'orange',[x,2.73,5.04],[x,8.6,-.24],.31,.73);
  strut(p,'steel',[0,2.73,5.04],[0,8.6,-.24],1.77,.52);
  slab(p,'orange',0,1.68,5.16,3.25,2.5,3.14,.39);
  port(p,0,1.48,6.77,1.88,1.59,1);
}
