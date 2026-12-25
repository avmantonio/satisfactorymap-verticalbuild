// Source: verticalbuild-visor-3d-v27/dist/ramp-forms.js (buildRamp/buildStair).
// Authored studies, not extracted game meshes. Registered in registry.js.
// The 8x8 footprint is shared by the foundation families. Heights are
// actor-local metres from buildings.json display/clearance. Surface identity
// reuses the procedural foundation CanvasTextures (top/bottom + sides) via UVs.
import * as T from '../vendor/three.module.min.js';

const W = 8;

const RAMP_FINISH = Object.freeze({
  ficsit:    { finish: 'ficsit',   topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  metal:     { finish: 'metal',    topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  gripmetal: { finish: 'metal',    topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  concrete:  { finish: 'concrete', topKey: 'concrete', sideKey: 'edge',     sizedSide: false },
  polished:  { finish: 'polished', topKey: 'silver',   sideKey: 'edge',     sizedSide: false },
  asphalt:   { finish: 'asphalt',  topKey: 'dark',     sideKey: 'concrete', sizedSide: false },
});

function resolveFinish(key, finishName) {
  if (finishName && RAMP_FINISH[finishName]) return RAMP_FINISH[finishName];
  if (key === 'dark') return RAMP_FINISH.asphalt;
  if (key === 'concrete') return RAMP_FINISH.concrete;
  if (key === 'silver') return RAMP_FINISH.polished;
  if (key === 'rib') return RAMP_FINISH.metal;
  return RAMP_FINISH.ficsit;
}

function sideTextureFor(cfg, height) {
  const sideFinish = cfg.finish === 'asphalt' ? 'concrete' : cfg.finish;
  if (!cfg.sizedSide) return 'foundation-' + sideFinish + '-side';
  const hBucket = height <= 1 ? 1 : height <= 2 ? 2 : 4;
  return 'foundation-' + sideFinish + '-side-' + hBucket + 'm';
}

function makeGeom(positions, uv) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function buildRamp(parts, type, height, key, finishName) {
  if (type === 'invertedCornerUp') return buildUpCorner(parts, height, true, key, finishName);
  if (type === 'cornerUp') return buildUpCorner(parts, height, false, key, finishName);
  const cfg = resolveFinish(key, finishName);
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
      const stem = height / 2;
      const y = stem * v;
      return { bottom: y, top: y + stem };
    }
    const slope = top(u, v);
    return type.startsWith('inverted') ? { bottom: slope, top: height } : { bottom: 0, top: slope };
  };

  const tbPos = [], tbUv = [];
  const sdPos = [], sdUv = [];
  const pushQuad = (pos, uv, a, b, c, d, ua, ub, uc, ud) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  };
  const coord = (i, j, part) => {
    const u = i / numX, v = j / numZ;
    return [-W / 2 + W * u, elevation(u, v)[part], -W / 2 + W * v];
  };
  const vY = (p) => Math.max(0, Math.min(1, p[1] / height));

  for (let i = 0; i < numX; i++) for (let j = 0; j < numZ; j++) {
    const u0 = i / numX, u1 = (i + 1) / numX, v0 = j / numZ, v1 = (j + 1) / numZ;
    pushQuad(tbPos, tbUv,
      coord(i, j, 'top'), coord(i, j + 1, 'top'), coord(i + 1, j + 1, 'top'), coord(i + 1, j, 'top'),
      [u0, v0], [u0, v1], [u1, v1], [u1, v0]);
    pushQuad(tbPos, tbUv,
      coord(i, j, 'bottom'), coord(i + 1, j, 'bottom'), coord(i + 1, j + 1, 'bottom'), coord(i, j + 1, 'bottom'),
      [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  }
  for (let i = 0; i < numX; i++) {
    const u0 = i / numX, u1 = (i + 1) / numX;
    const b0 = coord(i, 0, 'bottom'), t0 = coord(i, 0, 'top'), t1 = coord(i + 1, 0, 'top'), b1 = coord(i + 1, 0, 'bottom');
    pushQuad(sdPos, sdUv, b0, t0, t1, b1, [u0, vY(b0)], [u0, vY(t0)], [u1, vY(t1)], [u1, vY(b1)]);
    const nb0 = coord(i + 1, numZ, 'bottom'), nt0 = coord(i + 1, numZ, 'top'), nt1 = coord(i, numZ, 'top'), nb1 = coord(i, numZ, 'bottom');
    pushQuad(sdPos, sdUv, nb0, nt0, nt1, nb1, [1 - u1, vY(nb0)], [1 - u1, vY(nt0)], [1 - u0, vY(nt1)], [1 - u0, vY(nb1)]);
  }
  for (let j = 0; j < numZ; j++) {
    const v0 = j / numZ, v1 = (j + 1) / numZ;
    const lb0 = coord(0, j + 1, 'bottom'), lt0 = coord(0, j + 1, 'top'), lt1 = coord(0, j, 'top'), lb1 = coord(0, j, 'bottom');
    pushQuad(sdPos, sdUv, lb0, lt0, lt1, lb1, [1 - v1, vY(lb0)], [1 - v1, vY(lt0)], [1 - v0, vY(lt1)], [1 - v0, vY(lb1)]);
    const rb0 = coord(numX, j, 'bottom'), rt0 = coord(numX, j, 'top'), rt1 = coord(numX, j + 1, 'top'), rb1 = coord(numX, j + 1, 'bottom');
    pushQuad(sdPos, sdUv, rb0, rt0, rt1, rb1, [v0, vY(rb0)], [v0, vY(rt0)], [v1, vY(rt1)], [v1, vY(rb1)]);
  }

  // Save-verified actor frames: straight/double/inverted slopes ascend
  // toward actor -X (authored -X after this turn); cornerDown and its
  // inverted pair keep the authored frame (high/thin corner actor SE).
  const gTb = makeGeom(tbPos, tbUv);
  const gSd = makeGeom(sdPos, sdUv);
  if (type === 'slope' || type === 'double' || type === 'inverted') {
    gTb.rotateY(-Math.PI / 2);
    gSd.rotateY(-Math.PI / 2);
  }
  parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry: gTb });
  parts.push({ key: cfg.sideKey, texture: sideTextureFor(cfg, height), geometry: gSd });
}

function buildUpCorner(parts, height, inverted, key, finishName) {
  const cfg = resolveFinish(key, finishName);
  const contour = [[-4, 4], [4, -4], [4, 4]];
  const lip = Math.min(.12, height * .12);
  const normalTop = ([x, z]) => lip + (height - lip) * (x + z) / 8;
  const upper = p => [p[0], inverted ? height : normalTop(p), p[1]];
  const lower = p => [p[0], inverted ? height - normalTop(p) : 0, p[1]];
  const tbPos = [], tbUv = [];
  const sdPos = [], sdUv = [];

  const pushTri = (pos, uv, a, b, c, ua, ub, uc, direction) => {
    const n = new T.Vector3(...b).sub(new T.Vector3(...a))
      .cross(new T.Vector3(...c).sub(new T.Vector3(...a)));
    if (n.lengthSq() < 1e-15) return;
    if (n.dot(new T.Vector3(...direction)) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    pos.push(...a, ...b, ...c);
    uv.push(...ua, ...ub, ...uc);
  };
  const planUv = (p) => [(p[0] + 4) / 8, (p[2] + 4) / 8];
  const uPts = contour.map(upper), lPts = contour.map(lower);
  pushTri(tbPos, tbUv, uPts[0], uPts[1], uPts[2], planUv(uPts[0]), planUv(uPts[1]), planUv(uPts[2]), [0, 1, 0]);
  pushTri(tbPos, tbUv, lPts[0], lPts[1], lPts[2], planUv(lPts[0]), planUv(lPts[1]), planUv(lPts[2]), [0, -1, 0]);

  for (let i = 0; i < 3; i++) {
    const a = contour[i], b = contour[(i + 1) % 3], out = [b[1] - a[1], 0, a[0] - b[0]];
    const la = lower(a), lb = lower(b), ub = upper(b), ua = upper(a);
    pushTri(sdPos, sdUv, la, lb, ub, [0, la[1] / height], [1, lb[1] / height], [1, ub[1] / height], out);
    pushTri(sdPos, sdUv, la, ub, ua, [0, la[1] / height], [1, ub[1] / height], [0, ua[1] / height], out);
  }

  // The two up corners have different actor frames in saves: the normal
  // one's high corner is actor NW; the inverted one's right-angle (thin)
  // corner is actor SW (legs along actor W and S edges).
  const gTb = makeGeom(tbPos, tbUv);
  const gSd = makeGeom(sdPos, sdUv);
  const rotY = inverted ? -Math.PI / 2 : Math.PI;
  gTb.rotateY(rotY);
  gSd.rotateY(rotY);
  parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry: gTb });
  parts.push({ key: cfg.sideKey, texture: sideTextureFor(cfg, height), geometry: gSd });
}

function buildStair(parts, height, key, finishName) {
  const cfg = resolveFinish(key, finishName);
  const steps = height * 2;
  const run = W / steps;
  for (let i = 0; i < steps; i++) {
    const rise = height * (i + 1) / steps;
    // Steps ascend toward actor -X, like the straight ramp (rotateY(-90)
    // turns the authored +Z rise onto authored -X).
    const geometry = new T.BoxGeometry(W, rise, run)
      .translate(0, rise / 2, -W / 2 + (i + .5) * run).rotateY(-Math.PI / 2);
    parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry });
  }
}

export function makeRamp(parts, heightM, key, finish) { buildRamp(parts, 'slope', heightM, key, finish); }
export function makeRampDouble(parts, heightM, key, finish) { buildRamp(parts, 'double', heightM, key, finish); }
export function makeRampCornerDown(parts, heightM, key, finish) { buildRamp(parts, 'cornerDown', heightM, key, finish); }
export function makeRampCornerUp(parts, heightM, key, finish) { buildRamp(parts, 'cornerUp', heightM, key, finish); }
export function makeRampInverted(parts, heightM, key, finish) { buildRamp(parts, 'inverted', heightM, key, finish); }
export function makeRampInvertedCornerDown(parts, heightM, key, finish) { buildRamp(parts, 'invertedCornerDown', heightM, key, finish); }
export function makeRampInvertedCornerUp(parts, heightM, key, finish) { buildRamp(parts, 'invertedCornerUp', heightM, key, finish); }
export function makeRampStair(parts, heightM, key, finish) { buildStair(parts, heightM, key, finish); }
