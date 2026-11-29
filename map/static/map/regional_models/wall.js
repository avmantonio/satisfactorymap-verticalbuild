// Source: verticalbuild-catalogo-3d/forms.js.
import { block } from './primitives.js';

function frame(parts) {
  for (const x of [-3.92,3.92]) block(parts,'amber',x,2,0,.16,4,.38);
  for (const y of [.1,3.9]) block(parts,'amber',0,y,0,8,.2,.38);
}

export function make(parts) {
  frame(parts);
  block(parts,'orange',0,2,0,7.7,3.6,.24);
  for (const z of [-.14,.14]) {
    block(parts,'amber',0,.66,z,7.66,.17,.10);
    for (const x of [-2.57,0,2.57]) block(parts,'amber',x,2.17,z,.18,3.1,.12);
  }
}
