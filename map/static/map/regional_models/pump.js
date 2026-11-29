// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, slab, strut, pipe, flange } from './primitives.js';

export function make(p) {
  pipe(p,'steel',[0,.92,-1.83],[0,.92,1.83],.70);
  for (const dir of [-1,1]) flange(p,0,.92,dir*1.77,.79,dir);
  slab(p,'orange',0,.95,0,1.97,1.65,1.97,.38);
  block(p,'steel',0,.76,0,1.57,1.37,2.13);
  for (const z of [-.54,.54]) {
    cylinder(p,'silver',0,1.76,z,.35,.43);
    cylinder(p,'teal',0,1.91,z,.27,.18);
  }
  for (const x of [-.999,.999]) {
    strut(p,'pale',[x,.82,-.25],[x,1.23,.38],.11,.07);
    strut(p,'pale',[x,1.23,.38],[x,1.56,-.25],.11,.07);
  }
}
