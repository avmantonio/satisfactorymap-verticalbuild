// Source: verticalbuild-visor-3d-v27/dist/architecture-forms.js
// (modernRailing). Renovado 2026-12-02: geometría ya coincidía con v27.
// Authored study, not an extracted game mesh.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save.
import { block, slab } from './primitives.js';

export function make(parts) {
  for (const x of [-1.85, -.62, .62, 1.85]) {
    block(parts, 'rib', x, .49, 0, .12, .96, .17);
    slab(parts, 'steel', x, .075, 0, .24, .15, .50, .05);
  }
  block(parts, 'silver', 0, .93, 0, 3.98, .12, .14);
  block(parts, 'rib', 0, .49, 0, 3.95, .075, .11);
}
