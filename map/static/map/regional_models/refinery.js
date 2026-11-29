// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, slab, port, strut, pipe, flange } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,9.6,21.5);
  slab(p,'steel',0,3.0,.1,8.25,5.1,16.6,.68);
  slab(p,'edge',.35,8.7,-1.45,7.2,9.2,11.4,.58);
  slab(p,'orange',-.35,13.2,-1.8,6.6,2.0,9.8,.46);
  block(p,'steel',-.4,14.23,-1.85,6.15,.38,9.3);
  slab(p,'steel',.45,10.6,-5.4,4,8.9,4,.36);
  cylinder(p,'orange',.63,15.25,-5.05,1.62,1.16,1.78);
  const x=-2.15,z=-3.25;
  cylinder(p,'rib',x,17.3,z,.8,6.6,.96);
  cylinder(p,'silver',x,24.75,z,.65,9.9,.68);
  for (const y of [18.4,21.8,25.9,29.65]) cylinder(p,'edge',x,y,z,.79,.36);
  cylinder(p,'black',x,29.92,z,.55,.09);
  for (const y of [4.7,9,12.7]) block(p,'rib',0,y,3.97,8.18,.24,1.95);
  for (const side of [-1,1]) {
    const sx=side*3.84;
    strut(p,'silver',[sx,2.4,5.8],[sx,12.9,5.8],.28);
    strut(p,'rib',[sx,2.15,7.6],[sx,11.5,4.12],.38);
    pipe(p,'silver',[sx,3.3,-6.9],[sx,9.7,-6.9],.42);
  }
  pipe(p,'orange',[3.9,3,.2],[3.9,8,-3.3],1.0);
  for (const dir of [-1,1]) {
    slab(p,'steel',0,1.62,dir*9.03,7.3,2.48,2.78,.29);
    flange(p,-2.18,1.55,dir*10.55,.91,dir);
    port(p,1.42,1.52,dir*10.46,1.9,1.67,dir);
  }
}
