// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { cylinder, slab, port, strut, pipe, lathe, flange } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,17.7,15.65);
  slab(p,'steel',0,2.05,0,16.7,3.12,13.9,.68);
  slab(p,'orange',0,1.66,6.24,16.8,2.25,2.35,.40);
  for (const x of [-5.71,-1.94]) port(p,x,1.45,7.53,2.7,1.89,1);
  for (const x of [2.35,5.85]) flange(p,x,1.58,7.57,1.24,1);
  port(p,-3.05,1.49,-7.17,2.5,1.90,-1);
  flange(p,2.75,1.5,-7.28,1.13,-1);
  lathe(p,'steel',0,5.0,-1.39,[[0,0],[2.4,0],[5.1,3.64],[5.71,5.55],[5.71,7.20],[0,7.20]]);
  cylinder(p,'orange',0,11.83,-1.39,5.62,2.1);
  cylinder(p,'silver',0,13.09,-1.39,5.91,.66);
  cylinder(p,'edge',0,13.55,-1.39,5.54,.37);
  cylinder(p,'black',0,13.78,-1.39,4.77,.12);
  for (const s of [-1,1]) {
    strut(p,'silver',[s*6.65,3.03,4.3],[s*5.62,8.42,-.2],.40,.63);
    strut(p,'edge',[s*4.82,5.2,-.60],[s*8.32,10.76,-6.1],1.13,.64);
  }
  pipe(p,'rib',[-4.3,5.8,2.84],[-7.3,10.02,3.43],1.28);
  pipe(p,'silver',[-7.1,9.72,3.39],[-7.62,10.56,3.53],1.42);
  pipe(p,'black',[-7.62,10.56,3.53],[-7.7,10.65,3.57],1.08);
}
