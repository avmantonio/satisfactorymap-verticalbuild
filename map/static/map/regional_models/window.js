// Source: verticalbuild-visor-3d-v27/dist/forms.js (glazing, window).
// Renovado 2026-12-02 al catálogo v27 aprobado: Full Frame Window con
// paño de vidrio continuo y perfiles estrechos (antes montante central).
// Authored study, not an extracted game mesh.
import { block } from './primitives.js';

export function make(parts) {
  // The selected Full Frame Window has a single uninterrupted pane.
  block(parts, 'glass', 0, 2, 0, 7.80, 3.88, .06);
  for (const x of [-3.93, 3.93]) block(parts, 'rib', x, 2, 0, .14, 4, .50);
  for (const y of [.04, 3.96]) block(parts, 'steel', 0, y, 0, 7.82, .08, .50);
}
