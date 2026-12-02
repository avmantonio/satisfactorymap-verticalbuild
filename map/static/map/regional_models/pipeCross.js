// Source: verticalbuild-visor-3d-v27/dist/additional-forms.js (pipeCross).
// Renovado 2026-12-02 al catálogo v27 aprobado: cuerpo con cabezales
// pipelineHead en los 4 brazos (antes tubos simples con anillos).
// Authored study, not an extracted game mesh.
import { pipe, orb, rotated } from './primitives.js';
import { pipelineHead } from './pipelineHead.js';

export function make(p) {
  orb(p, 'orange', 0, 1.14, 0, 1.08, .99, 1.08);
  for (let side = 0; side < 4; side++) rotated(p, side * Math.PI / 2, arm => {
    pipe(arm, 'orange', [0, 1.14, .54], [0, 1.14, 1.70], .74, 20);
    pipelineHead(arm, { center: [0, 1.14, 1.925], diameter: 1.84, depth: .34 });
  });
}
