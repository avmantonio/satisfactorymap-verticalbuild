// Source: verticalbuild-visor-3d-v27/dist/ramp-forms.js (buildRamp/buildStair).
// Renovado 2026-12-02 al catálogo v27 aprobado SOLO para las formas en
// la lista: esquina Up invertida (triángulo de 3 vértices, no malla 8x8)
// y escalera de cimiento (steps = height*2, girada). Las demás rampas
// (recta/doble/esquinas Down, recta invertida) ya coincidían con v27
// y se mantienen; rampDiagonal provisional excluida.
// Authored studies, not extracted game meshes. Registered in registry.js.
// The 8x8 footprint is shared by the foundation families. Heights are
// actor-local metres from buildings.json display/clearance, not the
// pack catalogue heights blindly. The finish key recolours the same wedge;
// no texture maps or decorative ribs.
import * as T from '../vendor/three.module.min.js';
import { block } from './primitives.js';

const W = 8;

function buildRamp(parts, type, height, key) {
  if (type === 'invertedCornerUp') return buildUpCorner(parts, height, true, key);
  if (type === 'cornerUp') return buildUpCorner(parts, height, false, key);
  const thickness = Math.min(.24, height * .10);
  const numX = type.toLowerCase().includes('corner') ? 8 : 1;
  const numZ = type.toLowerCase().includes('quarter') ? 24 : Math.max(2, numX);
  const top = (u, v) => {
    if (type === 'cornerUp' || type === 'invertedCornerUp') return height * Math.min(u, v);
    if (type === 'cornerDown' || type === 'invertedCornerDown') return height * Math.max(u, v);
    if (type === 'quarter' || type === 'invertedQuarter') return height * (1 - Math.cos(v * Math.PI / 2));
    return height * v;
  };
  const elevation = (u, v) => {
    if (type === 'double') {
      const y = (height - thickness) * v;
      return { bottom: y, top: y + thickness };
    }
    const slope = top(u, v);
    return type.startsWith('inverted') ? { bottom: slope, top: height } : { bottom: 0, top: slope };
  };
  const positions = [];
  const quad = (a, b, c, d) => { positions.push(...a, ...b, ...c, ...a, ...c, ...d); };
  const coord = (i, j, part) => {
    const u = i / numX, v = j / numZ;
    return [-W / 2 + W * u, elevation(u, v)[part], -W / 2 + W * v];
  };
  for (let i = 0; i < numX; i++) for (let j = 0; j < numZ; j++) {
    quad(coord(i, j, 'top'), coord(i, j + 1, 'top'), coord(i + 1, j + 1, 'top'), coord(i + 1, j, 'top'));
    quad(coord(i, j, 'bottom'), coord(i + 1, j, 'bottom'), coord(i + 1, j + 1, 'bottom'), coord(i, j + 1, 'bottom'));
  }
  for (let i = 0; i < numX; i++) {
    quad(coord(i, 0, 'bottom'), coord(i, 0, 'top'), coord(i + 1, 0, 'top'), coord(i + 1, 0, 'bottom'));
    quad(coord(i + 1, numZ, 'bottom'), coord(i + 1, numZ, 'top'), coord(i, numZ, 'top'), coord(i, numZ, 'bottom'));
  }
  for (let j = 0; j < numZ; j++) {
    quad(coord(0, j + 1, 'bottom'), coord(0, j + 1, 'top'), coord(0, j, 'top'), coord(0, j, 'bottom'));
    quad(coord(numX, j, 'bottom'), coord(numX, j, 'top'), coord(numX, j + 1, 'top'), coord(numX, j + 1, 'bottom'));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  parts.push({ key, geometry });
}

// Current Up-corner icons have three plan vertices. Keep the high corner
// at the rear (-X/-Z) so the low diagonal faces the catalogue camera, releasing
// the unused half of the 8x8 module instead of filling it with a second plane.
function buildUpCorner(parts, height, inverted, key) {
  const contour = [[-4, 4], [4, -4], [4, 4]];
  const lip = Math.min(.12, height * .12);
  const normalTop = ([x, z]) => lip + (height - lip) * (x + z) / 8;
  const upper = p => [p[0], inverted ? height : normalTop(p), p[1]];
  const lower = p => [p[0], inverted ? height - normalTop(p) : 0, p[1]];
  const vertices = [];
  const triangle = (a, b, c, direction) => {
    const n = new T.Vector3(...b).sub(new T.Vector3(...a))
      .cross(new T.Vector3(...c).sub(new T.Vector3(...a)));
    if (n.lengthSq() < 1e-15) return;
    if (n.dot(new T.Vector3(...direction)) < 0) [b, c] = [c, b];
    vertices.push(...a, ...b, ...c);
  };
  triangle(...contour.map(upper), [0, 1, 0]);
  triangle(...contour.map(lower), [0, -1, 0]);
  for (let i = 0; i < 3; i++) {
    const a = contour[i], b = contour[(i + 1) % 3], out = [b[1] - a[1], 0, a[0] - b[0]];
    triangle(lower(a), lower(b), upper(b), out);
    triangle(lower(a), upper(b), upper(a), out);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  geometry.rotateY(Math.PI);
  parts.push({ key, geometry });
}

function buildStair(parts, height, key) {
  const steps = height * 2;
  const run = W / steps;
  for (let i = 0; i < steps; i++) {
    const rise = height * (i + 1) / steps;
    // Every step is full width and rises from ground: no fake separate blocks
    // or floating treads are needed for this low-detail silhouette.
    const geometry = new T.BoxGeometry(W, rise, run)
      .translate(0, rise / 2, -W / 2 + (i + .5) * run).rotateY(Math.PI);
    parts.push({ key, geometry });
  }
}

export function makeRamp(parts, heightM, key) { buildRamp(parts, 'slope', heightM, key); }
export function makeRampDouble(parts, heightM, key) { buildRamp(parts, 'double', heightM, key); }
export function makeRampCornerDown(parts, heightM, key) { buildRamp(parts, 'cornerDown', heightM, key); }
export function makeRampCornerUp(parts, heightM, key) { buildRamp(parts, 'cornerUp', heightM, key); }
export function makeRampInverted(parts, heightM, key) { buildRamp(parts, 'inverted', heightM, key); }
export function makeRampInvertedCornerDown(parts, heightM, key) { buildRamp(parts, 'invertedCornerDown', heightM, key); }
export function makeRampInvertedCornerUp(parts, heightM, key) { buildRamp(parts, 'invertedCornerUp', heightM, key); }
export function makeRampStair(parts, heightM, key) { buildStair(parts, heightM, key); }
