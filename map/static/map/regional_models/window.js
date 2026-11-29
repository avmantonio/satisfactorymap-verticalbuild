// Source: verticalbuild-catalogo-3d/forms.js.
import { block } from './primitives.js';

function frame(parts) {
  for (const x of [-3.92,3.92]) block(parts,'edge',x,2,0,.16,4,.38);
  for (const y of [.1,3.9]) block(parts,'edge',0,y,0,8,.2,.38);
}

export function make(parts) {
  frame(parts);
  block(parts,'rib',0,2,0,.14,3.6,.32);
  for (const x of [-2.0,2.0]) block(parts,'glass',x,2,0,3.7,3.59,.06);
}

