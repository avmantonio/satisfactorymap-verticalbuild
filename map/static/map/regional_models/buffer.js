// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, cylinder, strut, lathe, flange } from './primitives.js';

export function make(p) {
  lathe(p,'steel',0,0,0,[[0,1.31],[1.5,1.31],[2.21,1.92],[2.40,2.78],[2.40,6.05],
    [2.25,6.68],[1.43,7.27],[0,7.27]]);
  cylinder(p,'rib',0,6.24,0,2.42,.31);
  cylinder(p,'teal',0,2.66,0,2.43,.24);
  cylinder(p,'orange',0,.67,0,2.03,.55);
  cylinder(p,'orange',0,7.35,0,2.04,.47);
  for (const s of [-1,1]) {
    flange(p,0,1.59,s*2.69,1.11,s);
    for (const x of [-1.74,1.74]) {
      strut(p,'rib',[x,1.14,s*1.55],[x,7.6,s*1.55],.24,.36);
      block(p,'orange',x,2.19,s*1.52,.45,.75,.48);
      strut(p,'steel',[x,.03,s*.9],[x,1.72,s*1.64],.29);
    }
  }
}
