// Source: verticalbuild-visor-3d-v27/dist/architecture-forms.js (roadBarrier).
// Renovado 2026-12-02 al catálogo v27 aprobado: bandas de señalización
// como geometría elevada en ambos hombros + coronación amarilla (antes
// bloques alternos). Authored study, not an extracted game mesh.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save.
import * as T from '../vendor/three.module.min.js';
import { block } from './primitives.js';

export function make(parts) {
  // Tapered road-safety barrier: its cross-section is a narrow top over a
  // wide foot. Local section (x,y) is rotated so extrusion spans world X.
  const outline = new T.Shape([
    new T.Vector2(-.50, 0), new T.Vector2(.50, 0),
    new T.Vector2(.50, .13), new T.Vector2(.39, .30),
    new T.Vector2(.25, .83), new T.Vector2(.22, 1),
    new T.Vector2(-.22, 1), new T.Vector2(-.25, .83),
    new T.Vector2(-.39, .30), new T.Vector2(-.50, .13),
  ]);
  outline.closePath();
  const geometry = new T.ExtrudeGeometry(outline, { depth: 4, bevelEnabled: false, curveSegments: 1 });
  geometry.rotateY(Math.PI / 2).translate(-2, 0, 0);
  parts.push({ key: 'barrierWhite', geometry });
  // Hazard bands follow both long sloping shoulders. The warning is raised
  // geometry, not a texture, and never expands the 4x1x1 m envelope.
  for (const side of [-1, 1]) {
    block(parts, 'black', 0, .12, side * .455, 3.94, .16, .075);
    block(parts, 'hazardYellow', 0, .88, side * .26, 3.94, .105, .055);
    for (let i = 0; i < 8; i++) {
      const stripe = new T.BoxGeometry(.235, .28, .021);
      stripe.rotateZ(-.59).rotateX(side * -.29);
      stripe.translate(-1.76 + i * .50, .746, side * .295);
      parts.push({ key: 'black', geometry: stripe });
    }
  }
  block(parts, 'hazardYellow', 0, .982, 0, 3.96, .034, .40);
}
