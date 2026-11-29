// Source: verticalbuild-catalogo-3d/additional-forms.js, junctionBelt.
import { block, slab, strut, rotated } from './primitives.js';

export function make(p) {
  const merge = false;
  slab(p,'edge',0,.33,0,3.92,.62,3.92,.38);
  slab(p,'black',0,1.32,0,2.42,2.15,2.42,.34);
  for (const x of [-1.45,1.45]) for (const z of [-1.45,1.45]) {
    slab(p,'steel',x,1.38,z,.79,2.32,.79,.16);
  }
  slab(p,'orange',0,2.50,0,3.51,.39,3.51,.50);
  slab(p,'edge',0,2.76,0,2.6,.15,2.6,.24);
  block(p,'black',0,2.85,0,.85,.06,.92);
  for (let side=0;side<4;side++) {
    const output=merge ? side===0 : side!==0;
    rotated(p,side*Math.PI/2,arm=>{
      for (const x of [-1.04,1.04]) block(arm,'rib',x,1.31,1.54,.24,1.57,.80);
      block(arm,'steel',0,.45,1.52,1.98,.17,.83);
      block(arm,'silver',0,.56,1.68,1.46,.05,.35);
      block(arm,'black',0,1.39,1.28,1.74,1.58,.12);
      slab(arm,output?'silver':'orange',0,2.61,1.57,2.31,.24,.74,.10);
      if (output) {
        for (const x of [-1,1]) strut(arm,'black',[x*.23,2.745,1.45],[0,2.745,1.76],.078);
      } else {
        for (const x of [-.30,0,.30]) block(arm,'black',x,2.748,1.64,.075,.04,.32);
      }
    });
  }
}
