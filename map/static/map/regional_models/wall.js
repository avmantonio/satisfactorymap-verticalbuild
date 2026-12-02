// Source: verticalbuild-visor-3d-v27/dist/forms.js + wall-forms.js
// (straightWall, wall 4 m). Renovado 2026-12-02 al catálogo v27 aprobado:
// panel macizo 8x0,5x4 m (antes bastidor con marco). Authored study,
// not an extracted game mesh.
import { block } from './primitives.js';

export function make(parts) {
  block(parts, 'orange', 0, 2, 0, 8, 4, .5);
}
