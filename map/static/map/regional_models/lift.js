// Source: verticalbuild-catalogo-3d/forms.js.
import { block, slab, port } from './primitives.js';

export function make(parts) {
  block(parts,'steel',0,4.75,0,1.25,7.5,.78);
  for (const x of [-.62,.62]) block(parts,'silver',x,4.75,.09,.22,7.45,.29);
  for (const [height,angle] of [[1,0],[8.5,Math.PI/2]]) {
    const head = [];
    slab(head,'teal',0,0,0,1.89,1.82,1.89,.24);
    block(head,'steel',0,0,1.03,1.51,1.28,.47);
    port(head,0,0,1.30,1.20,1.03,1);
    for (const part of head) {
      part.geometry.rotateY(angle).translate(0,height,0);
      parts.push(part);
    }
  }
}
