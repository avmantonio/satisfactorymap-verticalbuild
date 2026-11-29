// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { pipe, orb, rotated } from './primitives.js';

export function make(p) {
  orb(p,'orange',0,1.14,0,1.17,1.0,1.17);
  for (let side=0;side<4;side++) rotated(p,side*Math.PI/2,arm=>{
    pipe(arm,'orange',[0,1.14,.52],[0,1.14,1.77],.78);
    pipe(arm,'amber',[0,1.14,1.68],[0,1.14,1.94],.92);
    pipe(arm,'rib',[0,1.14,1.94],[0,1.14,2.02],.83);
    pipe(arm,'black',[0,1.14,2.02],[0,1.14,2.05],.64);
  });
}
