// Source: verticalbuild-visor-3d-v27/dist/architecture-forms.js (ladder).
// Renovado 2026-12-02 a v27 sin tope superior: sin asideros del catálogo
// (struts en total-0.90..total-0.12); rieles a altura completa + peldaños
// uniformes como forma repetible por segmentos de 2 m.
// Authored study, not an extracted game mesh.
// Live scenes drive height from occupant.heightM = mNumSegments × MeshHeight
// (2 m per segment). Occupancy stays origin-only: Width 80 cm and class
// MeshHeight are not a complete volume. The 7 m catalogue default is for
// studio/preview only; recipePartsForPose never calls make() without a
// validated saved height.
import { block } from './primitives.js';

/** Per-object primitive cap for repeating adaptive forms (rungs + 2 rails). */
export const MAX_PROCEDURAL_PRIMITIVES = 512;

export function rungCount(heightM) {
  const total = Number.isFinite(heightM) && heightM > 0 ? heightM : 7;
  return Math.max(1, Math.floor((total - .64) / .47) + 1);
}

export function primitiveCount(heightM) {
  return 2 + rungCount(heightM);
}

export function make(parts, heightM = 7) {
  const total = Number.isFinite(heightM) && heightM > 0 ? heightM : 7;
  for (const x of [-.43, .43]) {
    block(parts, 'rib', x, total / 2, 0, .10, total, .30);
  }
  const rungs = rungCount(total);
  for (let i = 0; i < rungs; i++) {
    block(parts, 'silver', 0, .32 + i * .47, 0, .86, .075, .14);
  }
}
