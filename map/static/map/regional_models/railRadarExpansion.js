// Source: verticalbuild-visor-3d-v36/dist/rail-radar-expansion-forms.js
// (empty train platforms, radar tower). Migrated 2026-12-15 from the v36
// catalogue ("r35" delivery). Authored study, not an extracted game mesh.
// The catwalk platform's 1 m base does not include the raised walkways;
// their elevation follows the catalogue icon. The radar tower envelope is
// nominal (10 x 10 x 118 m). Platforms are registered with
// axes:'depth-width-height' (16 m along actor X, 34 m across actor Y,
// per class clearance); the radar pivot still needs visual review.
import * as T from '../vendor/three.module.min.js';
import { block, cylinder, pipe, profile, slab, strut } from './primitives.js';

function platform(p, catwalk) {
  for (const s of [-1, 1]) {
    // Each bed consists of three chamfered longitudinal beams; no monolithic floor across the track.
    for (let i = 0; i < 3; i++) {
      const x = s * (5.25 + i * 4.7);
      profile(p, 'steel', [[-2.35, .06], [-2, .92], [2, .92], [2.35, .06]].map(([a, b]) => [x + a, b]), 8, -8);
      block(p, 'portalDark', x, .06, 0, 3.7, .12, 16);
      block(p, 'frameDark', x, .94, 0, 3.97, .04, 15.96);
      for (const z of [-7.93, 7.93]) block(p, 'rib', x, .4, z, 2.5, .32, .14);
    }
    for (const x of [6.2, 12.9]) block(p, 'pale', x * s, .98, 0, .68, .04, 16);
    block(p, 'pale', 9.55 * s, .98, 0, 6.03, .04, .46);
    block(p, 'black', 3.49 * s, .78, 0, .5, .24, 16);
    for (let i = 0; i < 24; i++) block(p, 'hazardYellow', 3.24 * s, .805, i * 2 / 3 - 7.68, .08, .18, .32);
    if (!catwalk) continue;
    const x = s * 10.8, y = 9.1;
    block(p, 'steel', x, y, 0, 3.2, .38, 16);
    block(p, 'catwalkGrid', x, y + .205, 0, 3.02, .05, 16);
    for (const a of [-1, 1]) {
      const edge = x + a * 1.51;
      block(p, 'rib', edge, y - .12, 0, .22, .4, 16);
      block(p, 'amber', edge, y + 1.33, 0, .1, .10, 16);
      block(p, 'steel', edge, y + .78, 0, .075, .075, 16);
      for (let j = -7.9; j <= 7.91; j += 1.58) block(p, 'steel', edge, y + .76, j, .1, 1.12, .1);
    }
    const outer = x + s * 2.43;
    block(p, 'rib', outer, y - 1.78, 0, .22, .22, 16);
    for (let j = -7.8; j <= 7.81; j += 2.6)
      strut(p, 'rib', [outer, y - 1.78, j], [x + s * 1.48, y - .12, j], .21);
  }
}

export function makeEmptyPlatform(p) { platform(p, false); }
export function makeEmptyPlatformCatwalk(p) { platform(p, true); }

// Cut each icosahedron edge into thirds. Six points from each original triangle
// make a hexagon; the five neighbours of each old vertex make a pentagon.
function radome(p, y, r) {
  const raw = new T.IcosahedronGeometry(1, 0), pos = raw.attributes.position;
  const stars = new Map(), faces = { silver: [], barrierWhite: [], steel: [] };
  function panel(v, key) {
    const c = v.reduce((a, b) => a.add(b), new T.Vector3()).divideScalar(v.length);
    const normal = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    if (normal.dot(c) < 0) v.reverse();
    for (let j = 1; j < v.length - 1; j++) for (const a of [v[0], v[j], v[j + 1]]) faces[key].push(...a.toArray());
  }
  for (let i = 0; i < pos.count; i += 3) {
    const v = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(pos, i + k)), hex = [];
    for (let j = 0; j < 3; j++) {
      const a = v[j], b = v[(j + 1) % 3], key = a.toArray().join(',');
      if (!stars.has(key)) stars.set(key, []);
      const point = a.clone().lerp(b, 1 / 3).setLength(r);
      stars.get(key).push(point);
      hex.push(point, b.clone().lerp(a, 1 / 3).setLength(r));
    }
    panel(hex, i % 2 ? 'silver' : 'barrierWhite');
  }
  for (const v of stars.values()) {
    const n = v.reduce((a, b) => a.add(b), new T.Vector3()).normalize();
    const u = v[0].clone().cross(n).normalize(), w = n.clone().cross(u);
    const angle = a => Math.atan2(a.dot(w), a.dot(u));
    panel(v.sort((a, b) => angle(a) - angle(b)), 'steel');
  }
  for (const [key, points] of Object.entries(faces)) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    geometry.translate(0, y, 0);
    p.push({ key, geometry });
  }
  raw.dispose();
}

function radar(p) {
  const sides = [-1, 1];
  slab(p, 'steel', 0, .44, 0, 10, .88, 10, 1.55);
  slab(p, 'rib', 0, .99, 0, 8.6, .34, 8.6, 1.3);
  for (const x of sides) for (const z of sides) {
    slab(p, 'amber', x * 3.25, 1.38, z * 3.25, 1.65, .65, 1.65, .27);
    strut(p, 'steel', [x * 3.25, 1.6, z * 3.25], [x * 1.5, 9, z * 1.5], .6);
    block(p, 'portalDark', x * 1.5, 46, z * 1.5, .39, 74, .39);
  }
  cylinder(p, 'rib', 0, 42, 0, .56, 82);
  for (let i = 0; i < 16; i++) {
    const y = 9 + i * 4.5, a = i % 2 ? 1.5 : -1.5;
    for (const s of sides) {
      block(p, 'steel', 0, y, s * 1.5, 3.16, .23, .22);
      block(p, 'steel', s * 1.5, y, 0, .22, .23, 3.16);
      strut(p, 'rib', [-a, y, s * 1.5], [a, y + 4.5, s * 1.5], .21);
      strut(p, 'rib', [s * 1.5, y, a], [s * 1.5, y + 4.5, -a], .21);
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = i % 2 ? -.84 : .84, b = 1 + i * 15;
    for (const s of sides) block(p, 'silver', x + s * .51, b + 7.9, 2.29, .12, 15.8, .12);
    for (let j = 1; j < 38; j++) block(p, 'rib', x, b + j * .395, 2.29, 1.02, .094, .12);
    block(p, 'steel', 0, b + 14.87, 3.43, 4.7, .26, 1.81);
    for (const s of sides) {
      strut(p, 'rib', [s * 1.5, b + 13.5, 1.5], [s * 1.5, b + 14.8, 3.91], .19);
      block(p, 'amber', s * 2.24, b + 15.55, 4.23, .13, 1.13, .13);
    }
    block(p, 'amber', 0, b + 16.07, 4.23, 4.63, .12, .13);
  }
  for (const s of sides) {
    block(p, 'ficsitOrange', 1.76 * s, 69, 0, .3, 6.4, 3.03);
    block(p, 'amber', 0, 69, 1.76 * s, 3.02, 6.4, .28);
    const y = 73 + 5 * s;
    block(p, 'steel', s * 2.45, y, 0, 4.36, .34, .37);
    for (const z of sides) {
      block(p, 'rib', s * 4.47, y, z * 1.26, .62, 5.34, .54);
      block(p, 'steel', s * 4.14, y, z * .69, .25, .22, 1.44);
    }
  }
  cylinder(p, 'steel', 0, 90.6, 0, 1.62, 2.44);
  for (const [y, r] of [[86, 4.42], [95.7, 4.82]]) {
    cylinder(p, 'steel', 0, y - r, 0, 2.58, 1.11);
    radome(p, y, r);
  }
  cylinder(p, 'portalDark', 0, 100.31, 0, 2.22, 1.04);
  block(p, 'steel', 0, 100.71, 0, 9.5, .42, 1.22);
  for (const x of [-4.35, 4.35]) {
    cylinder(p, 'rib', x, 101.32, 0, .43, .89);
    cylinder(p, 'signalGreen', x, 101.99, 0, .32, .56);
  }
  block(p, 'rib', 0, 105.31, 0, 2.13, 9.2, 1.74);
  for (const z of sides) {
    block(p, 'portalDark', 1.72, 107.35, z * 1.22, 3.44, .42, .44);
    block(p, 'silver', 3.55, 107.35, z * 1.22, .87, 8.18, 1.03);
  }
  pipe(p, 'portalDark', [0, 104.68, 0], [-2.78, 104.68, 0], .87, 16, 2.94);
  pipe(p, 'silver', [-2.78, 104.68, 0], [-3.21, 104.68, 0], 2.94, 20);
  pipe(p, 'barrierWhite', [-3.21, 104.68, 0], [-3.52, 104.68, 0], 2.74, 20, 2.32);
  cylinder(p, 'steel', 0, 113.52, 0, .15, 8.1, .34);
  cylinder(p, 'signalGreen', 0, 117.72, 0, .24, .56);
}

export function makeRadarTower(p) { radar(p); }
