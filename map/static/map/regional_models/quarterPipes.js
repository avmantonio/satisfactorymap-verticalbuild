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

const QUARTER_FINISH = Object.freeze({
  ficsit:           { finish: 'ficsit',   topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  metal:            { finish: 'metal',    topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  grip:             { finish: 'metal',    topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  concrete:         { finish: 'concrete', topKey: 'concrete', sideKey: 'edge',     sizedSide: false },
  polished:         { finish: 'polished', topKey: 'silver',   sideKey: 'edge',     sizedSide: false },
  concretepolished: { finish: 'polished', topKey: 'silver',   sideKey: 'edge',     sizedSide: false },
  asphalt:          { finish: 'asphalt',  topKey: 'dark',     sideKey: 'concrete', sizedSide: false },
});

function resolveFinish(key, finishName) {
  if (finishName && QUARTER_FINISH[finishName]) return QUARTER_FINISH[finishName];
  if (key === 'dark') return QUARTER_FINISH.asphalt;
  if (key === 'concrete') return QUARTER_FINISH.concrete;
  if (key === 'silver' || key === 'teal') return QUARTER_FINISH.polished;
  if (key === 'rib') return QUARTER_FINISH.metal;
  return QUARTER_FINISH.ficsit;
}

function sideTextureFor(cfg, height) {
  const sideFinish = cfg.finish === 'asphalt' ? 'concrete' : cfg.finish;
  if (!cfg.sizedSide) return 'foundation-' + sideFinish + '-side';
  const hBucket = height <= 1 ? 1 : height <= 2 ? 2 : 4;
  return 'foundation-' + sideFinish + '-side-' + hBucket + 'm';
}

function quarterPipe(parts, type, height, key, footprint, finishName) {
  if (type.endsWith('Extension')) return extension(parts, type, height, key, footprint, finishName);
  const inverted = type.startsWith('inverted');
  const corner = type.toLowerCase().includes('inner') ? 'inner' :
    type.toLowerCase().includes('outer') ? 'outer' : 'straight';
  buildQuarterPipe(parts, corner, inverted, height, key, finishName);
}

export function makeQuarterStraight(parts, key, finishName) { quarterPipe(parts, 'straight', 4, key, 8, finishName); }
export function makeQuarterInvertedStraight(parts, key, finishName) { quarterPipe(parts, 'invertedStraight', 4, key, 8, finishName); }
export function makeQuarterInner(parts, key, finishName) { quarterPipe(parts, 'inner', 4, key, 8, finishName); }
export function makeQuarterOuter(parts, key, finishName) { quarterPipe(parts, 'outer', 4, key, 8, finishName); }
export function makeQuarterInnerInverted(parts, key, finishName) { quarterPipe(parts, 'invertedInner', 4, key, 8, finishName); }
export function makeQuarterOuterInverted(parts, key, finishName) { quarterPipe(parts, 'invertedOuter', 4, key, 8, finishName); }
export function makeQuarterExtensionInner(parts, heightM, key, finishName) { quarterPipe(parts, 'innerExtension', heightM, key, 8, finishName); }
export function makeQuarterExtensionOuter(parts, heightM, key, finishName) { quarterPipe(parts, 'outerExtension', heightM, key, 4, finishName); }

export function makeHalfFoundation(parts, heightM, key, finishName) {
  const cfg = resolveFinish(key, finishName);
  const h = heightM;
  const x0 = -4, x1 = 4, z0 = -2, z1 = 2;
  const topMesh = surfaceMesh();
  const sideMesh = surfaceMesh();
  const unitUv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  // Top (+Y) and Bottom (-Y)
  topMesh.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], unitUv);
  topMesh.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, -1, 0], unitUv);
  // 4 vertical sides
  sideMesh.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], unitUv);
  sideMesh.quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], unitUv);
  sideMesh.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], [1, 0, 0], unitUv);
  sideMesh.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], unitUv);
  const topGeom = topMesh.geometry();
  const sideGeom = sideMesh.geometry();
  // Saves place the 4 m side along actor X (origin offset 2 m from the
  // tile grid on that axis), so the 8 m length runs along actor Y.
  topGeom.rotateY(Math.PI / 2);
  sideGeom.rotateY(Math.PI / 2);
  parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry: topGeom });
  parts.push({ key: cfg.sideKey, texture: sideTextureFor(cfg, h), geometry: sideGeom });
}

// Empirical shape study: current 1.2.5 build-menu renders show a flat rear
// landing on the straight quarter pipe, a circular corner bowl on the inner
// piece and a quarter-disc footprint on the outer one. Extensions are flat
// extrusions of those plan contours, not scaled versions of the vertical curve.
// The 8 m footprint/4 m height are documented; the 4 m landing/curve split and
// small 0.12 m lip are visual approximations, kept identical for every finish.
const CURVE_STEPS = 8;
const LIP = .12;

function buildQuarterPipe(parts, kind = 'straight', inverted = false, height = 4, key = 'steel', finishName) {
  const cfg = resolveFinish(key, finishName);
  const topMesh = surfaceMesh();
  const sideMesh = surfaceMesh();
  const top = (p) => [p[0], inverted ? height : normalHeight(p[0], p[1], kind, height), p[1]];
  const bottom = (p) => [p[0], inverted ? height - normalHeight(p[0], p[1], kind, height) : 0, p[1]];
  const planUv = (p) => [(p[0] + 4) / 8, (p[1] + 4) / 8];
  const addCell = (a, b, c, d) => {
    topMesh.quad(top(a), top(b), top(c), top(d), [0, 1, 0], [planUv(a), planUv(b), planUv(c), planUv(d)]);
    topMesh.quad(bottom(a), bottom(d), bottom(c), bottom(b), [0, -1, 0], [planUv(a), planUv(d), planUv(c), planUv(b)]);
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
      const uvs = cell.map(planUv);
      if (inverted) topMesh.quad(...cell.map(bottom), [0, -1, 0], uvs);
      else topMesh.quad(...cell.map(top), [0, 1, 0], uvs);
    }
    if (inverted) topMesh.cap(outerOutline(), top, [0, 1, 0], planUv);
    else topMesh.cap(outerOutline(), bottom, [0, -1, 0], planUv);
    const outline = radial.map(r => point(r, 0));
    for (let j = 1; j <= CURVE_STEPS; j++) outline.push(point(8, j * Math.PI / (2 * CURVE_STEPS)));
    for (let i = radial.length - 2; i > 0; i--) outline.push(point(radial[i], Math.PI / 2));
    closeBoundary(sideMesh, outline, top, bottom, height);
  } else if (kind === 'inner') {
    // Flat rear landing and concave corner bowl share the same sampled arc.
    const landing = innerOutline();
    topMesh.cap(inverted ? square() : landing, top, [0, 1, 0], planUv);
    if (!inverted) topMesh.cap(square(), bottom, [0, -1, 0], planUv);
    else topMesh.cap(landing, bottom, [0, -1, 0], planUv);
    const radial = [];
    for (let i = 0; i <= CURVE_STEPS; i++) radial.push(4 * Math.sin(i * Math.PI / (2 * CURVE_STEPS)));
    const point = (r, t) => [4 - r * Math.cos(t), 4 - r * Math.sin(t)];
    for (let i = 0; i < radial.length - 1; i++) for (let j = 0; j < CURVE_STEPS; j++) {
      const a = j * Math.PI / (2 * CURVE_STEPS), b = (j + 1) * Math.PI / (2 * CURVE_STEPS);
      const q = [point(radial[i], a), point(radial[i + 1], a), point(radial[i + 1], b), point(radial[i], b)];
      const uvs = q.map(planUv);
      if (!inverted) topMesh.quad(...q.map(top), [0, 1, 0], uvs);
      if (inverted) topMesh.quad(...q.map(bottom), [0, -1, 0], uvs);
    }
    const outline = [];
    // Include the bowl's radial samples on the two external square edges so
    // the side faces meet the curved surface without long chord shortcuts.
    outline.push([-4, -4], [4, -4]);
    for (let i = 0; i <= CURVE_STEPS; i++) outline.push([4, 4 - radial[CURVE_STEPS - i]]);
    for (let i = 1; i <= CURVE_STEPS; i++) outline.push([4 - radial[i], 4]);
    outline.push([-4, 4]);
    closeBoundary(sideMesh, outline, top, bottom, height);
  } else {
    const z = [];
    z.push(-4, 0);
    // Quarter-circle parameterisation resolves the steep upper tangent.
    for (let i = 1; i <= CURVE_STEPS; i++) z.push(4 - 4 * Math.cos(i * Math.PI / (2 * CURVE_STEPS)));
    for (let j = 0; j < z.length - 1; j++) addCell([-4, z[j]], [4, z[j]], [4, z[j + 1]], [-4, z[j + 1]]);
    const outline = [[-4, -4], [4, -4], ...z.slice(1).map(v => [4, v]), [-4, 4], ...z.slice(1, -1).reverse().map(v => [-4, v])];
    closeBoundary(sideMesh, outline, top, bottom, height);
  }
  const topGeom = topMesh.geometry();
  const sideGeom = sideMesh.geometry();
  // Actor frames from save placements and game icons: the straight pair
  // and the inverted outer run along actor X / disc centre actor SW;
  // inner, outer and inverted-inner already sit in their actor frames.
  if (kind === 'straight' || (kind === 'outer' && inverted)) {
    topGeom.rotateY(Math.PI / 2);
    sideGeom.rotateY(Math.PI / 2);
  }
  parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry: topGeom });
  parts.push({ key: cfg.sideKey, texture: sideTextureFor(cfg, height), geometry: sideGeom });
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
function extension(parts, type, height, key, footprint, finishName) {
  const cfg = resolveFinish(key, finishName);
  const base = type === 'innerExtension' ? innerOutline() : outerOutline();
  // Las clases reales distinguen la huella: interior 8x8, exterior 4x4
  // (Build_..._8xH_C frente a _4xH_C, verificadas en buildings.json).
  // El catálogo v27 dibuja ambos contornos en 8x8; la exterior se
  // escala a 4x4 sin cambiar su forma cerrada.
  const shrink = footprint === 4 ? .5 : 1;
  const half = footprint / 2;
  const outline = base.map(([x, z]) => [x * shrink, z * shrink]);
  const topMesh = surfaceMesh(), sideMesh = surfaceMesh();
  const top = p => [p[0], height, p[1]], bottom = p => [p[0], 0, p[1]];
  const planUv = p => [(p[0] + half) / footprint, (p[1] + half) / footprint];
  topMesh.cap(outline, top, [0, 1, 0], planUv);
  topMesh.cap(outline, bottom, [0, -1, 0], planUv);
  closeBoundary(sideMesh, outline, top, bottom, height);
  const topGeom = topMesh.geometry();
  const sideGeom = sideMesh.geometry();
  // Inner extension's bite sits at actor NE in saves (top-level
  // foundations only along actor W/S edges). The outer extension's disc
  // centre sits at actor SW so its curved face continues the cylinder
  // formed with the inverted-outer pieces.
  if (type === 'innerExtension' || type === 'outerExtension') {
    topGeom.rotateY(Math.PI / 2);
    sideGeom.rotateY(Math.PI / 2);
  }
  parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry: topGeom });
  parts.push({ key: cfg.sideKey, texture: sideTextureFor(cfg, height), geometry: sideGeom });
}
function closeBoundary(mesh, outline, top, bottom, height) {
  const vY = (p) => Math.max(0, Math.min(1, p[1] / height));
  let s = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u0 = s / 8, u1 = (s + len) / 8;
    s += len;
    const ba = bottom(a), bb = bottom(b), tb = top(b), ta = top(a);
    // The outlines are counter-clockwise in the X/Z plane: this is their
    // exterior normal. Winding is corrected per face, including curved edges.
    const outward = [b[1] - a[1], 0, a[0] - b[0]];
    mesh.quad(ba, bb, tb, ta, outward, [[u0, vY(ba)], [u1, vY(bb)], [u1, vY(tb)], [u0, vY(ta)]]);
  }
}
function surfaceMesh() {
  const positions = [];
  const uvs = [];
  const triangle = (a, b, c, outward, ua, ub, uc) => {
    const ab = new T.Vector3(...b).sub(new T.Vector3(...a));
    const ac = new T.Vector3(...c).sub(new T.Vector3(...a));
    const normal = ab.cross(ac);
    if (normal.lengthSq() < 1e-15) return;
    if (normal.dot(new T.Vector3(...outward)) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    positions.push(...a, ...b, ...c);
    uvs.push(...ua, ...ub, ...uc);
  };
  return {
    quad(a, b, c, d, outward, [ua, ub, uc, ud]) {
      triangle(a, b, c, outward, ua, ub, uc);
      triangle(a, c, d, outward, ua, uc, ud);
    },
    cap(outline, point, outward, uvOf) {
      const polygon = outline.map(p => new T.Vector2(...p));
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(polygon, [])) {
        triangle(point(outline[a]), point(outline[b]), point(outline[c]), outward,
          uvOf(outline[a]), uvOf(outline[b]), uvOf(outline[c]));
      }
    },
    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}
