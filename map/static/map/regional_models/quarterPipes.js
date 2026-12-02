// Source: verticalbuild-visor-3d-v27/dist/quarter-pipe-forms.js
// (quarterPipe + halfFoundationForms). Renovado 2026-12-02 al catálogo
// v27 aprobado: volumen cerrado con tapas y contorno explícitos (el
// estudio anterior 2026-11-30 quedaba hueco en las aristas pinchadas
// y curvaba las extensiones, que son planas). Se conservan las
// huellas del registro (ext. interior 8, exterior 4) y la clave key.
// Authored studies, not extracted game meshes. Registered in registry.js.
// Curved families occupy 8x8x4 m. Material skins never create a second
// geometry. The real class stems are:
//   QuarterPipe (straight), DownQuarterPipe (inverted straight),
//   QuarterPipeIn/OutCorner, DownQuarterPipeIn/OutCorner (inverted
//   corners), QuarterPipeMiddleIn/OutCorner (corner extensions) and
//   QuarterPipeMiddle (Half Foundation by displayName). The pack's
//   "*_Inverted" stems do not exist as classes. Grip 8x1/8x2 InCorner
//   Heights/clearance say 4 m in Docs.json while display/token and the
//   other finishes say 1/2 m: the 1/2 m token heights are used.
import * as T from '../vendor/three.module.min.js';
import { block } from './primitives.js';

function quarterPipe(parts, type, height, key, footprint) {
  if (type.endsWith('Extension')) return extension(parts, type, height, key, footprint);
  const inverted = type.startsWith('inverted');
  const corner = type.toLowerCase().includes('inner') ? 'inner' :
    type.toLowerCase().includes('outer') ? 'outer' : 'straight';
  buildQuarterPipe(parts, corner, inverted, height, key);
}

export function makeQuarterStraight(parts, key) { quarterPipe(parts, 'straight', 4, key, 8); }
export function makeQuarterInvertedStraight(parts, key) { quarterPipe(parts, 'invertedStraight', 4, key, 8); }
export function makeQuarterInner(parts, key) { quarterPipe(parts, 'inner', 4, key, 8); }
export function makeQuarterOuter(parts, key) { quarterPipe(parts, 'outer', 4, key, 8); }
export function makeQuarterInnerInverted(parts, key) { quarterPipe(parts, 'invertedInner', 4, key, 8); }
export function makeQuarterOuterInverted(parts, key) { quarterPipe(parts, 'invertedOuter', 4, key, 8); }
export function makeQuarterExtensionInner(parts, heightM, key) { quarterPipe(parts, 'innerExtension', heightM, key, 8); }
export function makeQuarterExtensionOuter(parts, heightM, key) { quarterPipe(parts, 'outerExtension', heightM, key, 4); }
export function makeHalfFoundation(parts, heightM, key) { block(parts, key, 0, heightM / 2, 0, 8, heightM, 4); }

// Empirical shape study: current 1.2.5 build-menu renders show a flat rear
// landing on the straight quarter pipe, a circular corner bowl on the inner
// piece and a quarter-disc footprint on the outer one. Extensions are flat
// extrusions of those plan contours, not scaled versions of the vertical curve.
// The 8 m footprint/4 m height are documented; the 4 m landing/curve split and
// small 0.12 m lip are visual approximations, kept identical for every finish.
const CURVE_STEPS = 24;
const LIP = .12;

function buildQuarterPipe(parts, kind = 'straight', inverted = false, height = 4, key = 'steel') {
  const mesh = surfaceMesh();
  const top = (p) => [p[0], inverted ? height : normalHeight(p[0], p[1], kind, height), p[1]];
  const bottom = (p) => [p[0], inverted ? height - normalHeight(p[0], p[1], kind, height) : 0, p[1]];
  const addCell = (a, b, c, d) => {
    mesh.quad(top(a), top(b), top(c), top(d), [0, 1, 0]);
    mesh.quad(bottom(a), bottom(d), bottom(c), bottom(b), [0, -1, 0]);
  };
  if (kind === 'outer') {
    // Radial strips have a real circular outside contour. Radius 0..4 is the
    // upper landing; radius 4..8 is the curved descent to the front lip.
    const radial = [0, 4];
    for (let i = 1; i <= CURVE_STEPS; i++) radial.push(8 - 4 * Math.cos(i * Math.PI / (2 * CURVE_STEPS)));
    const point = (r, t) => [-4 + r * Math.cos(t), -4 + r * Math.sin(t)];
    for (let i = 0; i < radial.length - 1; i++) for (let j = 0; j < CURVE_STEPS; j++) {
      const a = j * Math.PI / (2 * CURVE_STEPS), b = (j + 1) * Math.PI / (2 * CURVE_STEPS);
      const cell = [point(radial[i], a), point(radial[i + 1], a), point(radial[i + 1], b), point(radial[i], b)];
      if (inverted) mesh.quad(...cell.map(bottom), [0, -1, 0]);
      else mesh.quad(...cell.map(top), [0, 1, 0]);
    }
    if (inverted) mesh.cap(outerOutline(), top, [0, 1, 0]);
    else mesh.cap(outerOutline(), bottom, [0, -1, 0]);
    const outline = radial.map(r => point(r, 0));
    for (let j = 1; j <= CURVE_STEPS; j++) outline.push(point(8, j * Math.PI / (2 * CURVE_STEPS)));
    for (let i = radial.length - 2; i > 0; i--) outline.push(point(radial[i], Math.PI / 2));
    closeBoundary(mesh, outline, top, bottom);
  } else if (kind === 'inner') {
    // Flat rear landing and concave corner bowl share the same sampled arc.
    const landing = innerOutline();
    mesh.cap(inverted ? square() : landing, top, [0, 1, 0]);
    if (!inverted) mesh.cap(square(), bottom, [0, -1, 0]);
    else mesh.cap(landing, bottom, [0, -1, 0]);
    const radial = [];
    for (let i = 0; i <= CURVE_STEPS; i++) radial.push(4 * Math.sin(i * Math.PI / (2 * CURVE_STEPS)));
    const point = (r, t) => [4 - r * Math.cos(t), 4 - r * Math.sin(t)];
    for (let i = 0; i < radial.length - 1; i++) for (let j = 0; j < CURVE_STEPS; j++) {
      const a = j * Math.PI / (2 * CURVE_STEPS), b = (j + 1) * Math.PI / (2 * CURVE_STEPS);
      const q = [point(radial[i], a), point(radial[i + 1], a), point(radial[i + 1], b), point(radial[i], b)];
      if (!inverted) mesh.quad(...q.map(top), [0, 1, 0]);
      if (inverted) mesh.quad(...q.map(bottom), [0, -1, 0]);
    }
    const outline = [];
    // Include the bowl's radial samples on the two external square edges so
    // the side faces meet the curved surface without long chord shortcuts.
    outline.push([-4, -4], [4, -4]);
    for (let i = 0; i <= CURVE_STEPS; i++) outline.push([4, 4 - radial[CURVE_STEPS - i]]);
    for (let i = 1; i <= CURVE_STEPS; i++) outline.push([4 - radial[i], 4]);
    outline.push([-4, 4]);
    closeBoundary(mesh, outline, top, bottom);
  } else {
    const z = [];
    z.push(-4, 0);
    // Quarter-circle parameterisation resolves the steep upper tangent.
    for (let i = 1; i <= CURVE_STEPS; i++) z.push(4 - 4 * Math.cos(i * Math.PI / (2 * CURVE_STEPS)));
    for (let j = 0; j < z.length - 1; j++) addCell([-4, z[j]], [4, z[j]], [4, z[j + 1]], [-4, z[j + 1]]);
    const outline = [[-4, -4], [4, -4], ...z.slice(1).map(v => [4, v]), [-4, 4], ...z.slice(1, -1).reverse().map(v => [-4, v])];
    closeBoundary(mesh, outline, top, bottom);
  }
  parts.push({ key, geometry: mesh.geometry() });
}

function normalHeight(x, z, kind, height) {
  const lip = Math.min(LIP, height * .12), rise = height - lip;
  if (kind === 'inner') {
    const radius = Math.hypot(4 - x, 4 - z);
    return radius >= 4 ? height : lip + rise * (1 - Math.sqrt(Math.max(0, 1 - (radius / 4) ** 2)));
  }
  const run = kind === 'outer' ? Math.hypot(x + 4, z + 4) - 4 : z;
  if (run <= 0) return height;
  const t = Math.max(0, Math.min(1, run / 4));
  return lip + rise * (1 - Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)));
}

function square() { return [[-4, -4], [4, -4], [4, 4], [-4, 4]]; }
function innerOutline() {
  const p = [[-4, -4], [4, -4], [4, 0]];
  for (let i = 1; i <= CURVE_STEPS; i++) {
    const a = -Math.PI / 2 - i * Math.PI / (2 * CURVE_STEPS);
    p.push([4 + 4 * Math.cos(a), 4 + 4 * Math.sin(a)]);
  }
  p.push([-4, 4]);
  return p;
}
function outerOutline() {
  const p = [[-4, -4], [4, -4]];
  for (let i = 1; i <= CURVE_STEPS; i++) {
    const a = i * Math.PI / (2 * CURVE_STEPS);
    p.push([-4 + 8 * Math.cos(a), -4 + 8 * Math.sin(a)]);
  }
  return p;
}
function extension(parts, type, height, key, footprint) {
  const base = type === 'innerExtension' ? innerOutline() : outerOutline();
  // Las clases reales distinguen la huella: interior 8x8, exterior 4x4
  // (Build_..._8xH_C frente a _4xH_C, verificadas en buildings.json).
  // El catálogo v27 dibuja ambos contornos en 8x8; la exterior se
  // escala a 4x4 sin cambiar su forma cerrada.
  const shrink = footprint === 4 ? .5 : 1;
  const outline = base.map(([x, z]) => [x * shrink, z * shrink]);
  const mesh = surfaceMesh(), top = p => [p[0], height, p[1]], bottom = p => [p[0], 0, p[1]];
  mesh.cap(outline, top, [0, 1, 0]);
  mesh.cap(outline, bottom, [0, -1, 0]);
  closeBoundary(mesh, outline, top, bottom);
  parts.push({ key, geometry: mesh.geometry() });
}
function closeBoundary(mesh, outline, top, bottom) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    // The outlines are counter-clockwise in the X/Z plane: this is their
    // exterior normal. Winding is corrected per face, including curved edges.
    const outward = [b[1] - a[1], 0, a[0] - b[0]];
    mesh.quad(bottom(a), bottom(b), top(b), top(a), outward);
  }
}
function surfaceMesh() {
  const positions = [];
  const triangle = (a, b, c, outward) => {
    const ab = new T.Vector3(...b).sub(new T.Vector3(...a));
    const ac = new T.Vector3(...c).sub(new T.Vector3(...a));
    const normal = ab.cross(ac);
    if (normal.lengthSq() < 1e-15) return;
    if (normal.dot(new T.Vector3(...outward)) < 0) [b, c] = [c, b];
    positions.push(...a, ...b, ...c);
  };
  return {
    quad(a, b, c, d, outward) { triangle(a, b, c, outward); triangle(a, c, d, outward); },
    cap(outline, point, outward) {
      const polygon = outline.map(p => new T.Vector2(...p));
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(polygon, [])) triangle(point(outline[a]), point(outline[b]), point(outline[c]), outward);
    },
    geometry() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); g.computeVertexNormals(); return g; },
  };
}
