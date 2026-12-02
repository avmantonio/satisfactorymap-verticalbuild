// Source: verticalbuild-visor-3d-v27/dist/architecture-forms.js (roof).
// Renovado 2026-12-02 al catálogo v27 aprobado: bastidor de acero +
// paneles con costura diagonal en esquinas (no malla enrejillada).
// Los techos de vidrio (roofWindow) no están en la lista v27 aprobada y
// se mantienen. Authored studies, not extracted game meshes.
// The actor-local slope axis/pivot still needs visual review against a
// representative save.
import * as T from '../vendor/three.module.min.js';
import { block, slab, strut } from './primitives.js';

// All finishes use this identical construction. Only the infill recolours
// (key = finish); the steel frame is fixed. No material creates another mesh family.
function roof(p, height, kind = 'straight', key = 'orange') {
  const y = (x, z) => height === .51 ? .51 :
    .24 + (height - .24) * (kind === 'inner' ? Math.min((x + 4) / 8, (z + 4) / 8) :
      kind === 'outer' ? Math.max((x + 4) / 8, (z + 4) / 8) : (x + 4) / 8);
  const point = (x, z, drop = 0) => [x, y(x, z) - drop, z];
  const outer = [[-4, -4], [4, -4], [4, 4], [-4, 4]];
  const inner = [[-3.72, -3.72], [3.72, -3.72], [3.72, 3.72], [-3.72, 3.72]];
  const depth = height === .51 ? .51 : .24;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const plan = [outer[i], outer[j], inner[j], inner[i]];
    solidPanel(p, 'steel', plan.map(v => point(...v)), plan.map(v => point(...v, depth)));
  }
  // A corner has one diagonal seam, not a grid of sixteen invented panes.
  // Split at the fold so neither the frame nor the pane bridges across it.
  const plans = [[[-3.78, -3.78], [3.78, -3.78], [3.78, 3.78]],
    [[-3.78, -3.78], [3.78, 3.78], [-3.78, 3.78]]];
  for (const plan of plans)
    solidPanel(p, key, plan.map(v => point(...v, .065)), plan.map(v => point(...v, .115)));
  if (kind !== 'straight')
    strut(p, 'steel', point(-3.72, -3.72, .07), point(3.72, 3.72, .07), .20, .20);
}

function solidPanel(parts, key, top, bottom) {
  const points = [...top, ...bottom].map(v => new T.Vector3(...v));
  const center = points.reduce((v, p) => v.add(p), new T.Vector3()).multiplyScalar(1 / points.length);
  const positions = [], n = top.length;
  const triangle = (ia, ib, ic) => {
    const a = points[ia], b = points[ib], c = points[ic];
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    if (normal.lengthSq() < 1e-16) return;
    const toward = a.clone().add(b).add(c).multiplyScalar(1 / 3).sub(center);
    if (normal.dot(toward) < 0) [ib, ic] = [ic, ib];
    positions.push(...points[ia].toArray(), ...points[ib].toArray(), ...points[ic].toArray());
  };
  for (let i = 1; i < n - 1; i++) { triangle(0, i, i + 1); triangle(n, n + i + 1, n + i); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; triangle(i, j, n + j); triangle(i, n + j, n + i); }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  parts.push({ key, geometry });
}

export function makeRoofFlat(parts) { roof(parts, .51); }
export function makeRoof1(parts) { roof(parts, 1); }
export function makeRoof2(parts) { roof(parts, 2); }
export function makeRoof4(parts) { roof(parts, 4); }

// Same construction; finish recolours the infill (orange/steel/black).
function roofFinish(p, height, key) {
  roof(p, height, 'straight', key);
}

function roofElevation(u, v, height, kind) {
  const t = kind === 'inner' ? Math.min(u, v) : kind === 'outer' ? Math.max(u, v) : u;
  return height === .51 ? .255 : .12 + (height - .24) * t;
}

function roofCorner(p, height, kind, key) {
  roof(p, height, kind, key || 'orange');
}

function roofWindow(p, height, kind) {
  const y = (x, z) => roofElevation((x + 4) / 8, (z + 4) / 8, height, kind);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x0 = -3.83 + i * 1.915, x1 = x0 + 1.915;
    const z0 = -3.83 + j * 1.915, z1 = z0 + 1.915;
    const vertices = [x0, y(x0, z0), z0, x0, y(x0, z1), z1, x1, y(x1, z1), z1,
      x0, y(x0, z0), z0, x1, y(x1, z1), z1, x1, y(x1, z0), z0];
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    p.push({ key: 'glass', geometry });
  }
  const rail = (a, b, w = .12) => strut(p, 'steel', a, b, w);
  for (const x of [-3.88, 3.88]) for (let j = 0; j < 4; j++) {
    const z0 = -3.88 + j * 1.94, z1 = z0 + 1.94;
    rail([x, y(x, z0), z0], [x, y(x, z1), z1]);
  }
  for (const z of [-3.88, 3.88]) for (let i = 0; i < 4; i++) {
    const x0 = -3.88 + i * 1.94, x1 = x0 + 1.94;
    rail([x0, y(x0, z), z], [x1, y(x1, z), z]);
  }
  for (const x of [-1.94, 0, 1.94]) rail([x, y(x, -3.86), -3.86], [x, y(x, 3.86), 3.86], .085);
  for (const z of [-1.94, 0, 1.94]) rail([-3.86, y(-3.86, z), z], [3.86, y(3.86, z), z], .085);
  if (height !== .51) for (const x of [-3.9, 3.9]) for (const z of [-3.9, 3.9]) {
    const top = kind === 'straight' ? (x > 0 ? height : 0)
      : (kind === 'inner' ? (x > 0 && z > 0 ? height : 0) : (x > 0 || z > 0 ? height : 0));
    block(p, 'steel', x, top === height ? height - .10 : .10, z, .2, .2, .2);
  }
  if (height === .51) for (const x of [-3.9, 3.9]) for (const z of [-3.9, 3.9])
    block(p, 'steel', x, .255, z, .2, .51, .2);
}

export function makeRoofFlatMetal(parts) { roofFinish(parts, .51, 'steel'); }
export function makeRoofMetal1(parts) { roofFinish(parts, 1, 'steel'); }
export function makeRoofMetal2(parts) { roofFinish(parts, 2, 'steel'); }
export function makeRoofMetal4(parts) { roofFinish(parts, 4, 'steel'); }
export function makeRoofFlatTar(parts) { roofFinish(parts, .51, 'black'); }
export function makeRoofTar1(parts) { roofFinish(parts, 1, 'black'); }
export function makeRoofTar2(parts) { roofFinish(parts, 2, 'black'); }
export function makeRoofTar4(parts) { roofFinish(parts, 4, 'black'); }
export function makeRoofFlatWindow(parts) { roofWindow(parts, .51, 'straight'); }
export function makeRoofWindow1(parts) { roofWindow(parts, 1, 'straight'); }
export function makeRoofWindow2(parts) { roofWindow(parts, 2, 'straight'); }
export function makeRoofWindow4(parts) { roofWindow(parts, 4, 'straight'); }
export function makeRoofInner1(parts, key) { roofCorner(parts, 1, 'inner', key || 'orange'); }
export function makeRoofInner2(parts, key) { roofCorner(parts, 2, 'inner', key || 'orange'); }
export function makeRoofInner4(parts, key) { roofCorner(parts, 4, 'inner', key || 'orange'); }
export function makeRoofOuter1(parts, key) { roofCorner(parts, 1, 'outer', key || 'orange'); }
export function makeRoofOuter2(parts, key) { roofCorner(parts, 2, 'outer', key || 'orange'); }
export function makeRoofOuter4(parts, key) { roofCorner(parts, 4, 'outer', key || 'orange'); }
export function makeRoofWindowInner1(parts) { roofWindow(parts, 1, 'inner'); }
export function makeRoofWindowInner2(parts) { roofWindow(parts, 2, 'inner'); }
export function makeRoofWindowInner4(parts) { roofWindow(parts, 4, 'inner'); }
export function makeRoofWindowOuter1(parts) { roofWindow(parts, 1, 'outer'); }
export function makeRoofWindowOuter2(parts) { roofWindow(parts, 2, 'outer'); }
export function makeRoofWindowOuter4(parts) { roofWindow(parts, 4, 'outer'); }
