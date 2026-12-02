// Source: verticalbuild-visor-3d-v27/dist/frame-forms.js
// (boxFrame/glassFrame/wallFrame/rampFrame/floorFrame). Renovado
// 2026-12-02 al catálogo v27 aprobado: pared con chevron ascendente
// (sin cruces), rampa con dos mejillas triangulares abiertas (no red
// tetraédrica), piso con placas de unión. Autoría v27.
// Authored studies, not extracted game meshes. Registered in registry.js
// for their exact classes. Open metal structures, no textures. The wall
// frame is 0.5 m thick like the new walls.
import { block, strut } from './primitives.js';

function perimeter(p, y) {
  for (const x of [-3.84, 3.84]) block(p, 'steel', x, y, 0, .32, .24, 8);
  for (const z of [-3.84, 3.84]) block(p, 'steel', 0, y, z, 8, .24, .32);
}
function boxFrame(p, height) {
  perimeter(p, .12); perimeter(p, height - .12);
  strut(p, 'rib', [-3.48, height - .19, -3.48], [3.48, height - .19, 3.48], .13);
  strut(p, 'rib', [-3.48, height - .19, 3.48], [3.48, height - .19, -3.48], .13);
  for (const x of [-3.84, 3.84]) for (const z of [-3.84, 3.84]) {
    block(p, 'steel', x, height / 2, z, .32, height, .32);
    strut(p, 'rib', [x * .93, .35, z], [x * .93, height - .35, -z * .93], .11);
  }
}
function glassFrame(p) {
  for (const y of [.12, .88]) perimeter(p, y);
  for (const x of [-3.84, 0, 3.84]) block(p, 'steel', x, .87, 0, .15, .14, 7.6);
  for (const z of [-3.84, 0, 3.84]) block(p, 'steel', 0, .87, z, 7.6, .14, .15);
  for (const x of [-2, 2]) for (const z of [-2, 2]) block(p, 'glass', x, .90, z, 3.8, .07, 3.8);
}
function wallFrame(p) {
  for (const x of [-3.84, 3.84]) block(p, 'steel', x, 2, 0, .32, 4, .5);
  for (const y of [.15, 3.85]) block(p, 'steel', 0, y, 0, 8, .30, .40);
  // The present icon has an upward chevron, with no crossed or diamond bars.
  for (const s of [-1, 1]) strut(p, 'steel', [s * 3.65, .31, 0], [0, 3.70, 0], .23, .32);
  block(p, 'rib', 0, 3.79, 0, .55, .38, .46);
  for (const x of [-3.8, 3.8]) for (const y of [.2, 3.8]) block(p, 'rib', x, y, 0, .4, .4, .5);
}
function rampFrame(p, inverted) {
  // Two open triangular cheeks, not a tetrahedral web. Keep the long chords
  // unbroken and one diagonal per side, as on the current 1.2.5 icon.
  const zAt = t => -3.70 + 7.40 * t;
  const upper = t => inverted ? 3.72 : .28 + 3.44 * t;
  const lower = t => inverted ? 3.72 - 3.44 * t : .28;
  for (const x of [-3.84, 3.84]) {
    block(p, 'steel', x, 2, 3.84, .32, 4, .32);
    strut(p, 'steel', [x, upper(0), zAt(0)], [x, upper(1), zAt(1)], .26);
    strut(p, 'steel', [x, lower(0), zAt(0)], [x, lower(1), zAt(1)], .26);
    strut(p, 'steel', [x, lower(.5), zAt(.5)], [x, upper(.5), zAt(.5)], .16);
    strut(p, 'steel', [x, lower(.5), zAt(.5)], [x, upper(1), zAt(1)], .14);
  }
  // The three narrow cross members close the front and tall end, while the
  // large inclined/open faces remain empty.
  block(p, 'steel', 0, inverted ? 3.84 : .16, -3.84, 8, .32, .32);
  for (const y of [.16, 3.84]) block(p, 'steel', 0, y, 3.84, 8, .32, .32);
}
function floorFrame(p) {
  for (const x of [-3.84, 3.84]) block(p, 'steel', x, .2, 0, .32, .4, 8);
  for (const z of [-3.84, 3.84]) block(p, 'steel', 0, .2, z, 8, .4, .32);
  block(p, 'steel', 0, .2, 0, .24, .4, 7.4);
  block(p, 'steel', 0, .2, 0, 7.4, .4, .24);
  // Flat connection plates sit on the same four-bay frame, not another grid.
  for (const x of [-3.8, 0, 3.8]) for (const z of [-3.8, 0, 3.8]) {
    block(p, 'rib', x, .365, z, .4, .07, .4);
  }
}

export function makeFrameFoundation(parts) { boxFrame(parts, 4); }
export function makeFrameGlassFoundation(parts) { glassFrame(parts); }
export function makeFrameWall(parts) { wallFrame(parts); }
export function makeFrameRamp(parts) { rampFrame(parts, false); }
export function makeFrameRampInverted(parts) { rampFrame(parts, true); }
export function makeFrameFloor(parts) { floorFrame(parts); }
