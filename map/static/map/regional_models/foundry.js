// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { block, slab, port, strut } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,9.8,9.85);
  for (const x of [-2.3,2.3]) {
    slab(p,'steel',x,2.13,.45,4.28,3.45,7.85,.34);
    slab(p,'rib',x,3.78,1.34,4.08,.85,5.6,.40);
    port(p,x,1.45,4.50,2.33,1.89,1);
    block(p,'black',x,3.13,4.41,1.99,.43,.10);
    for (const s of [-1,1]) strut(p,'silver',[x+s*1.24,3.53,4.29],[x+s*1.69,2.86,4.48],.17,.17);
  }
  slab(p,'steel',-.41,5.17,-1.82,5.31,6.69,4.36,.42);
  block(p,'orange',.06,7.06,-1.73,5.6,2.64,4.2);
  block(p,'rib',-2.44,5.81,-.9,.71,6.19,2.47);
  block(p,'black',-2.44,5.92,.34,.45,4.83,.07);
  port(p,0,1.46,-4.61,2.25,1.79,-1);
}
