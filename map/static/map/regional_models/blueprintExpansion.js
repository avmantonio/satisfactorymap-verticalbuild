// Source: verticalbuild-visor-3d-v36/dist/blueprint-expansion-forms.js
// (blueprint designers Mk.1-Mk.3). Migrated 2026-12-15 from the v36
// catalogue ("r35" delivery). Authored study, not an extracted game mesh.
// Exterior sizes are the wiki values (span + 8 m plan, span + 2 m high);
// console profiles are approximate. Registered in registry.js; actor-local
// pivot/orientation still needs visual review against a representative
// save (see README.md).
import * as T from '../vendor/three.module.min.js';
import { block, slab, strut } from './primitives.js';

// Flat paint rather than hundreds of separate raised bars.
function marks(p, r) {
  const points = [];
  function strip(x, z, w, d) {
    const a = [x - w, 1.525, z - d], b = [x - w, 1.525, z + d], c = [x + w, 1.525, z + d], e = [x + w, 1.525, z - d];
    points.push(...a, ...b, ...c, ...a, ...c, ...e);
  }
  for (let x = -r + 2; x < r; x += 2) for (let z = -r + 2; z < r; z += 2) {
    if ((x + r) % 8 === 0 || (z + r) % 8 === 0) continue;
    strip(x, z, .29, .038);
    strip(x, z - .164, .038, .126);
    strip(x, z + .164, .038, .126);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  p.push({ key: 'steel', geometry });
}

function designer(p, span) {
  const r = span / 2, outer = span + 8, top = span + 2;
  slab(p, 'steel', 0, .49, 0, outer, .98, outer, .92);
  slab(p, 'rib', 0, 1.02, 0, outer - .55, .14, outer - .55, .76);
  slab(p, 'black', 0, 1.135, 0, outer - .94, .13, outer - .94, .62);
  slab(p, 'towerDeck', 0, 1.23, 0, span + 5.1, .1, span + 5.1, .32);
  block(p, 'steel', 0, 1.34, 0, span + 1.4, .16, span + 1.4);
  block(p, 'black', 0, 1.46, 0, span + .4, .08, span + .4);
  marks(p, r);
  for (let i = -r + 8; i < r; i += 8) {
    block(p, 'steel', i, 1.512, 0, .084, .024, span);
    block(p, 'steel', 0, 1.515, i, span, .03, .084);
  }
  for (const s of [-1, 1]) {
    const post = s * (r + .23);
    block(p, 'amber', s * r, 1.52, 0, .095, .04, span);
    block(p, 'amber', 0, 1.52, s * r, span, .04, .095);
    block(p, 'steel', post, top - .25, 0, .44, .5, span + .46);
    block(p, 'steel', 0, top - .25, post, span + .9, .5, .44);
    for (let i = -r + 4; i < r; i += 8) {
      block(p, 'rib', i, 1.21, s * (r + 3.04), 2.1, .035, .19);
      block(p, 'rib', s * (r + 3.04), 1.21, i, .19, .035, 2.1);
    }
    for (const t of [-1, 1]) {
      const x = post, z = t * (r + .23);
      block(p, 'steel', x, 1.5 + span / 2, z, .45, span, .45);
      block(p, 'rib', x + s * .225, 1.5 + span / 2, z, .06, span, .16);
      block(p, 'rib', x, 1.5 + span / 2, z + t * .225, .16, span, .06);
      slab(p, 'amber', x, 1.57, z, .98, .32, .98, .11);
      block(p, 'amber', x, 2.65, z, .62, 2, .62);
      block(p, 'black', x, 2.93, z, .64, .76, .64);
      block(p, 'amber', x - s * .84, 1.56, z, 1.6, .17, .33);
      block(p, 'amber', x, 1.56, z - t * .84, .33, .17, 1.6);
      block(p, 'black', x, top - .66, z, .58, 1.2, .58);
      strut(p, 'steel', [x, top - 2.08, z], [x - s * 1.92, top - .32, z], .24);
      strut(p, 'steel', [x, top - 2.08, z], [x, top - .32, z - t * 1.92], .24);
    }
  }
  bench(p, r + 2.8);
}

function bench(p, z) {
  block(p, 'black', 0, 1.69, z, 4.45, .98, 1.25);
  block(p, 'rib', 0, 2.18, z, 4.5, .1, 1.34);
  for (const s of [-1, 1]) {
    strut(p, 'steel', [s * 2.16, 2.13, z - .57], [s * 2.16, 3.79, z - .28], .13);
    block(p, 'black', s * 1.29, 3.23, z - .16, .99, .63, .14);
    block(p, 'signScreen', s * 1.29, 3.23, z - .08, .89, .52, .04);
    block(p, 'rib', s * 1.29, 3.63, z - .22, .1, .26, .1);
    block(p, 'silver', s * 2.24, 1.75, z, .17, 1.05, 1.3);
  }
  block(p, 'black', 0, 3.8, z - .28, 4.47, .15, .26);
  block(p, 'silver', 0, 3.78, z - .1, .56, .25, .19);
  block(p, 'black', -1.27, 2.49, z, .91, .59, .23);
  block(p, 'glass', -1.27, 2.49, z + .13, .82, .46, .05);
  block(p, 'silver', -1.27, 2.25, z + .4, 1, .095, .51);
  block(p, 'silver', 1.29, 2.43, z, 1.38, .45, .94);
  block(p, 'black', 1.29, 2.43, z + .48, 1.17, .25, .04);
  block(p, 'hazardYellow', 1.29, 2.54, z + .51, .91, .067, .04);
  for (let j = 0; j < 5; j++) block(p, 'steel', .68 + j * .27, 1.73, z + .63, .16, .5, .06);
}

// Wiki spans: Mk.1 4x4 foundations (32 m cube), Mk.2 5x5 (40 m),
// Mk.3 6x6 (48 m); exterior adds 8 m of plan and 2 m of height.
export function makeBlueprintDesignerMk1(p) { designer(p, 32); }
export function makeBlueprintDesignerMk2(p) { designer(p, 40); }
export function makeBlueprintDesignerMk3(p) { designer(p, 48); }
