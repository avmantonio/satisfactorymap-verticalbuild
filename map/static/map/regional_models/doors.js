// Source: verticalbuild-visor-3d-v27/dist/door-forms.js
// (buildDoor/doorRollup/center/side/hole/automated). Renovado 2026-12-02:
// geometría ya coincidía con v27; se conserva el parámetro key (acabado).
// Authored studies, not extracted game meshes. Registered in registry.js.
// The real class
// stems use the _Steel suffix (Build_Wall_Door_8x4_01_Steel_C), not
// the pack's Build_Wall_Steel_Door_* pattern which does not exist in
// buildings.json. Physical thickness 0.5 m; none animated.
import { block } from './primitives.js';

function buildDoor(p, style, key) {
  if (style === 'rollup') {
    for (const x of [-7.65, 7.65]) block(p, key, x, 4, 0, .7, 8, .5);
    block(p, key, 0, 7.7, 0, 16, .6, .5);
    block(p, 'steel', 0, 4, .02, 14.6, 6.8, .28);
    block(p, 'black', 0, 7.05, .20, 14.55, .20, .05);
    for (let y = .7; y <= 6.7; y += .68) block(p, 'rib', 0, y, .19, 14.5, .055, .06);
    return;
  }
  if (style === 'hole') {
    for (const x of [-3.58, 3.58]) block(p, key, x, 2, 0, .84, 4, .5);
    block(p, key, 0, 3.65, 0, 8, .70, .5);
    block(p, 'steel', 0, 3.24, .02, 6.2, .14, .3);
    return;
  }
  if (style === 'automated') {
    for (const x of [-3.72, 3.72]) block(p, key, x, 2, 0, .56, 4, .5);
    block(p, key, 0, 3.72, 0, 8, .56, .5);
    for (const x of [-1.7, 1.7]) {
      block(p, 'steel', x, 1.8, 0, 3.33, 3.20, .20);
      block(p, 'rib', x, 1.8, .12, .06, 3.20, .06);
    }
    block(p, 'black', 0, 2, .16, .09, 3.2, .08);
    return;
  }
  const opening = style === 'center' ? 0 : 2.25;
  const width = 1.8, top = 3.23;
  const leftEnd = opening - width / 2, rightStart = opening + width / 2;
  block(p, key, (-4 + leftEnd) / 2, 2, 0, leftEnd + 4, 4, .5);
  block(p, key, (4 + rightStart) / 2, 2, 0, 4 - rightStart, 4, .5);
  block(p, key, opening, (4 + top) / 2, 0, width, 4 - top, .5);
  block(p, 'black', opening, top / 2, 0, width - .16, top - .05, .14);
  block(p, 'steel', opening + .10, top / 2, .1, width - .36, top - .24, .08);
  block(p, 'silver', opening + width * .25, 1.5, .19, .13, .13, .06);
  for (const x of [leftEnd, rightStart]) block(p, 'rib', x, top / 2, .06, .12, top, .24);
}

export function makeRollup(parts, key) { buildDoor(parts, 'rollup', key); }
export function makeCenterDoor(parts, key) { buildDoor(parts, 'center', key); }
export function makeSideDoor(parts, key) { buildDoor(parts, 'side', key); }
export function makeGateHole(parts, key) { buildDoor(parts, 'hole', key); }
export function makeAutomatedGate(parts, key) { buildDoor(parts, 'automated', key); }
