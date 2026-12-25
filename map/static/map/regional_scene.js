// Detached regional scene adapter. Camera, batches, lifetime.
// Integration map SceneHandle. Not product entry and not a save API.

import * as THREE from "./vendor/three.module.min.js";
import { createInspector, pickRanges } from "./regional_inspector.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { BELT_CLASSES, beltTexture, regionalBeltParts, stackableSeats } from "./regional_models/belt.js";
import { foundationTexture } from "./regional_models/foundation.js";
import { wallTexture } from "./regional_models/walls.js";
import { catwalkGridTexture } from "./regional_models/walkways.js";
import { PIPE_CLASSES, PIPE_MAX_RADIUS, regionalPipeParts } from "./regional_models/pipeline.js";
import { RAILWAY_CLASSES, regionalRailwayParts } from "./regional_models/railway.js";
import { MODEL_MATERIALS } from "./regional_models/registry.js";
import { loadDeliveries } from "./regional_models/glb.js";
import { liftAssembly, forEachSleeve, sleevePart } from "./regional_models/liftAssembly.js";
import {
  classifyOccupant,
  classifySpatialOccupant,
  recipePartsForPose,
  clearExtensibleCache,
  LEGEND_TEXT,
  visualLegendEntries,
  NEUTRAL_RESERVE_COLOR,
  UNCERTAIN_MARKER_COLOR,
  shortClassName,
  yawAboutActorZ,
} from "./regional_forms.js";

const LIVE = {
  canvases: 0,
  controls: 0,
  listeners: 0,
  observers: 0,
  raf: 0,
  geometries: 0,
  materials: 0,
  renderers: 0,
  decodedRefs: 0,
  attrAllocs: 0,
};

let injectedFailure = null;
let testGate = null;

export function setRegionalSceneTestFailure(step) {
  injectedFailure = step || null;
}

export function setRegionalSceneTestGate(fn) {
  testGate = typeof fn === "function" ? fn : null;
}

export function regionalSceneLiveResources() {
  return {
    canvases: LIVE.canvases,
    controls: LIVE.controls,
    listeners: LIVE.listeners,
    observers: LIVE.observers,
    raf: LIVE.raf,
    geometries: LIVE.geometries,
    materials: LIVE.materials,
    renderers: LIVE.renderers,
    decodedRefs: LIVE.decodedRefs,
    attrAllocs: LIVE.attrAllocs,
  };
}

function regionalError(code, message, details) {
  const error = new Error(message);
  error.name = "RegionalError";
  error.code = code;
  error.requestId = null;
  error.sessionLost = false;
  error.details = details || {};
  return error;
}

function mapBuildError(error) {
  if (error && error.name === "RegionalError" && error.code) {
    return error;
  }
  return regionalError("RENDER_FAILED", String(error && error.message || error || "Scene construction failed"));
}

function throwIfAborted(signal) {
  if (signal && signal.aborted) {
    throw regionalError("CANCELLED", "Regional scene construction was cancelled");
  }
}

function throwIfInjected(step) {
  if (injectedFailure === step) {
    injectedFailure = null;
    throw regionalError("RENDER_FAILED", "Injected " + step + " failure");
  }
}

class Ledger {
  constructor() {
    this.items = [];
    this.disposed = false;
  }

  add(kind, resource, disposeFn) {
    LIVE[kind] = (LIVE[kind] || 0) + 1;
    const item = { kind, resource, disposeFn, live: true };
    this.items.push(item);
    return resource;
  }

  _drop(item) {
    if (!item.live) {
      return;
    }
    item.live = false;
    try {
      item.disposeFn(item.resource);
    } catch (error) {
      /* disposal is best-effort and idempotent */
    }
    LIVE[item.kind] = Math.max(0, (LIVE[item.kind] || 0) - 1);
  }

  dispose() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      this._drop(this.items[i]);
    }
    this.disposed = true;
  }
}

function listen(ledger, target, type, handler, options) {
  target.addEventListener(type, handler, options);
  ledger.add("listeners", { target, type, handler, options }, (item) => {
    item.target.removeEventListener(item.type, item.handler, item.options);
  });
}

function solidGeometry(part) {
  const geom = new THREE.BufferGeometry();
  if (part.indices) {
    geom.setAttribute("position", new THREE.BufferAttribute(part.positions, 3));
    geom.setAttribute("normal", new THREE.BufferAttribute(part.normals, 3));
    if (part.colors) geom.setAttribute("color", new THREE.BufferAttribute(part.colors, 3));
    geom.setIndex(new THREE.BufferAttribute(part.indices, 1));
  } else {
    geom.setAttribute("position", new THREE.Float32BufferAttribute(part.positions, 3));
    if (part.uv) {
      geom.setAttribute("uv", new THREE.Float32BufferAttribute(part.uv, 2));
    }
    geom.computeVertexNormals();
  }
  return geom;
}

function actorPoseMatrix(pose, target) {
  const tPos = new THREE.Matrix4().makeTranslation(pose[0], pose[1], pose[2]);
  const quat = new THREE.Quaternion(pose[3], pose[4], pose[5], pose[6]);
  if (quat.lengthSq() > 0) {
    quat.normalize();
  } else {
    quat.identity();
  }
  const r = new THREE.Matrix4().makeRotationFromQuaternion(quat);
  const sS = new THREE.Matrix4().makeScale(pose[7], pose[8], pose[9]);
  return target.copy(tPos).multiply(r).multiply(sS);
}

function reserveMatrix(pose, target) {
  const tOff = new THREE.Matrix4().makeTranslation(pose[13], pose[14], pose[15]);
  const sE = new THREE.Matrix4().makeScale(pose[10], pose[11], pose[12]);
  return actorPoseMatrix(pose, target).multiply(tOff).multiply(sE);
}

function handedness(pose) {
  return pose[7] * pose[8] * pose[9] < 0 ? "mirror" : "right";
}

function regionFrame(model) {
  const target = [0, 0, 0];
  if (!model.effectiveBoundsM) {
    return {
      target,
      frameMin: [-0.5, -0.5, -0.5],
      frameMax: [0.5, 0.5, 0.5],
      rawMin: [0, 0, 0],
      rawMax: [0, 0, 0],
      empty: true,
    };
  }
  const origin = model.originM;
  const rawMin = [
    model.effectiveBoundsM.min[0] - origin[0],
    model.effectiveBoundsM.min[1] - origin[1],
    model.effectiveBoundsM.min[2] - origin[2],
  ];
  const rawMax = [
    model.effectiveBoundsM.max[0] - origin[0],
    model.effectiveBoundsM.max[1] - origin[1],
    model.effectiveBoundsM.max[2] - origin[2],
  ];
  const mid = [
    (rawMin[0] + rawMax[0]) / 2,
    (rawMin[1] + rawMax[1]) / 2,
    (rawMin[2] + rawMax[2]) / 2,
  ];
  const frameMin = rawMin.slice();
  const frameMax = rawMax.slice();
  for (let i = 0; i < 3; i++) {
    if (frameMax[i] - frameMin[i] < 1) {
      frameMin[i] = mid[i] - 0.5;
      frameMax[i] = mid[i] + 0.5;
    }
  }
  return { target: mid, frameMin, frameMax, rawMin, rawMax, empty: false };
}

// Same pad as Height View (spec 19 / story 32): occupant Z + 20%,
// clamped 4–50 m. Never the ±500 m map rail.
const Z_PAD_RATIO = 0.2;
const Z_PAD_MIN_M = 4;
const Z_PAD_MAX_M = 50;
const Z_DOMAIN_OCCUPANT_SPAN_MAX_M = 80;
const Z_DOMAIN_SLICE_M = 4;

function parseVisualZ(range) {
  if (!range || !Number.isFinite(range.min) || !Number.isFinite(range.max)) {
    return null;
  }
  return {
    min: Math.min(range.min, range.max),
    max: Math.max(range.min, range.max),
  };
}

function padAxis(min, max, mid) {
  if (max - min >= 1) {
    return [min, max];
  }
  return [mid - 0.5, mid + 0.5];
}

export function occupantPaddedZ(model) {
  if (!model || !model.occupants || !model.poses) {
    return null;
  }
  let zMin = Infinity;
  let zMax = -Infinity;
  model.occupants.forEach((occupant, index) => {
    const pose = model.poses.subarray(index * 16, index * 16 + 16);
    const spatial = classifySpatialOccupant(occupant, pose);
    if (spatial.kind === "path") {
      return;
    }
    if (spatial.kind === "origin") {
      const z = pose[2];
      if (Number.isFinite(z)) {
        zMin = Math.min(zMin, z);
        zMax = Math.max(zMax, z);
      }
      return;
    }
    const aabb = spatial.aabb;
    if (!aabb) {
      return;
    }
    let lo = aabb.min[2];
    let hi = aabb.max[2];
    if (hi - lo > Z_DOMAIN_OCCUPANT_SPAN_MAX_M) {
      const z = Number.isFinite(pose[2]) ? pose[2] : lo;
      lo = z;
      hi = z + Z_DOMAIN_SLICE_M;
    }
    if (Number.isFinite(lo) && Number.isFinite(hi)) {
      zMin = Math.min(zMin, lo);
      zMax = Math.max(zMax, hi);
    }
  });
  if (!(zMin <= zMax)) {
    return null;
  }
  const pad = Math.min(Z_PAD_MAX_M, Math.max(Z_PAD_MIN_M, (zMax - zMin) * Z_PAD_RATIO));
  return { min: zMin - pad, max: zMax + pad };
}

function visibleFrame(frame, visualZ) {
  const min = frame.rawMin.slice();
  const max = frame.rawMax.slice();
  if (visualZ) {
    min[2] = Math.max(min[2], visualZ.min);
    max[2] = Math.min(max[2], visualZ.max);
  }
  const mid = [
    (min[0] + max[0]) / 2,
    (min[1] + max[1]) / 2,
    (min[2] + max[2]) / 2,
  ];
  if (!(max[2] >= min[2])) {
    min[2] = mid[2] - 0.5;
    max[2] = mid[2] + 0.5;
  }
  const frameMin = min.slice();
  const frameMax = max.slice();
  for (let i = 0; i < 3; i++) {
    const padded = padAxis(frameMin[i], frameMax[i], mid[i]);
    frameMin[i] = padded[0];
    frameMax[i] = padded[1];
  }
  return {
    target: [
      (frameMin[0] + frameMax[0]) / 2,
      (frameMin[1] + frameMax[1]) / 2,
      (frameMin[2] + frameMax[2]) / 2,
    ],
    frameMin,
    frameMax,
    rawMin: min,
    rawMax: max,
    empty: frame.empty,
  };
}

function outlinePositions(min, max) {
  const oc = [
    [min[0], min[1], min[2]], [max[0], min[1], min[2]],
    [max[0], max[1], min[2]], [min[0], max[1], min[2]],
    [min[0], min[1], max[2]], [max[0], min[1], max[2]],
    [max[0], max[1], max[2]], [min[0], max[1], max[2]],
  ];
  const pos = [];
  [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
    .forEach(([a, b]) => {
      pos.push(oc[a][0], oc[a][1], oc[a][2], oc[b][0], oc[b][1], oc[b][2]);
    });
  return pos;
}

function frameCornerRadius(frame) {
  const target = new THREE.Vector3(frame.target[0], frame.target[1], frame.target[2]);
  let radius = 0.5;
  for (const x of [frame.frameMin[0], frame.frameMax[0]]) {
    for (const y of [frame.frameMin[1], frame.frameMax[1]]) {
      for (const z of [frame.frameMin[2], frame.frameMax[2]]) {
        radius = Math.max(radius, target.distanceTo(new THREE.Vector3(x, y, z)));
      }
    }
  }
  return radius;
}

const DETAIL_MIN_DISTANCE_M = 1.5;

function syncPerspective(camera, distance, radius) {
  const clearance = distance - radius;
  const near = clearance > 0.5
    ? Math.min(distance * 0.04, clearance * 0.5)
    : Math.min(distance * 0.04, 0.5);
  camera.near = Math.max(0.1, near);
  camera.far = Math.max(camera.near * 20, distance + radius * 3);
  camera.updateProjectionMatrix();
}

function limitOrbit(controls, dist, radius) {
  const minDistance = Math.min(DETAIL_MIN_DISTANCE_M, dist * 0.92);
  controls.minDistance = minDistance;
  controls.maxDistance = Math.max(dist * 6, radius * 2, minDistance * 2);
  return minDistance;
}

function fitCamera(camera, controls, frame, aspect) {
  const vFov = THREE.MathUtils.degToRad(45);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(aspect, 1e-6));
  const dir = new THREE.Vector3(1, -1, 1).normalize();
  const target = new THREE.Vector3(frame.target[0], frame.target[1], frame.target[2]);
  const up = new THREE.Vector3(0, 0, 1);
  const right = new THREE.Vector3().crossVectors(dir, up);
  if (right.lengthSq() < 1e-12) {
    right.set(0, 1, 0);
  }
  right.normalize();
  const camUp = new THREE.Vector3().crossVectors(right, dir).normalize();
  const corners = [];
  for (const x of [frame.frameMin[0], frame.frameMax[0]]) {
    for (const y of [frame.frameMin[1], frame.frameMax[1]]) {
      for (const z of [frame.frameMin[2], frame.frameMax[2]]) {
        corners.push(new THREE.Vector3(x, y, z));
      }
    }
  }
  let dist = 1;
  corners.forEach((corner) => {
    const v = corner.clone().sub(target);
    const depth = v.dot(dir);
    const x = v.dot(right);
    const y = v.dot(camUp);
    dist = Math.max(
      dist,
      Math.abs(x) / Math.tan(hFov / 2) + depth,
      Math.abs(y) / Math.tan(vFov / 2) + depth,
    );
  });
  dist *= 1.15;
  const position = target.clone().add(dir.clone().multiplyScalar(dist));
  camera.up.copy(up);
  camera.position.copy(position);
  camera.lookAt(target);
  camera.fov = 45;
  camera.aspect = aspect;
  const radius = frameCornerRadius(frame);
  const minDistance = limitOrbit(controls, dist, radius);
  syncPerspective(camera, dist, radius);
  controls.target.copy(target);
  controls.update();
  return { target: target.clone(), position: position.clone(), dist, radius, minDistance };
}

function aabbIntersectsZ(aabb, zRange) {
  if (!zRange) {
    return true;
  }
  return aabb.max[2] >= zRange.min && aabb.min[2] <= zRange.max;
}

function originInZ(pose, zRange) {
  if (!zRange) {
    return true;
  }
  return pose[2] >= zRange.min && pose[2] <= zRange.max;
}

// Altitude visual Z is a world-metre closed interval. Poses, AABBs and
// clipped path vertices are origin-relative. Convert once before masking.
function worldZToScene(originM, worldRange) {
  if (!worldRange) {
    return null;
  }
  const originZ = originM && Number.isFinite(originM[2]) ? originM[2] : 0;
  return { min: worldRange.min - originZ, max: worldRange.max - originZ };
}

function allocDynamicAttr(capacityFloats, itemSize) {
  const attr = new THREE.Float32BufferAttribute(
    new Float32Array(Math.max(capacityFloats, itemSize)),
    itemSize,
  );
  attr.setUsage(THREE.DynamicDrawUsage);
  LIVE.attrAllocs++;
  attr._regionalStamp = "a" + LIVE.attrAllocs;
  return attr;
}

function writeDynamicBuffers(geom, positions, colors) {
  const needPos = Math.max(positions.length, 3);
  const needCol = colors ? Math.max(colors.length, 3) : 0;
  const pos = geom.getAttribute("position");
  const col = colors ? geom.getAttribute("color") : null;
  const fits = pos && pos.array.length >= needPos && (!colors || (col && col.array.length >= needCol));
  if (!fits) {
    geom.dispose();
    geom.setAttribute("position", allocDynamicAttr(needPos, 3));
    if (colors) {
      geom.setAttribute("color", allocDynamicAttr(needCol, 3));
    }
  }
  const posAttr = geom.getAttribute("position");
  posAttr.array.set(positions);
  if (positions.length < posAttr.array.length) {
    posAttr.array.fill(0, positions.length);
  }
  posAttr.needsUpdate = true;
  if (colors) {
    const colAttr = geom.getAttribute("color");
    colAttr.array.set(colors);
    if (colors.length < colAttr.array.length) {
      colAttr.array.fill(0, colors.length);
    }
    colAttr.needsUpdate = true;
  }
  geom.setDrawRange(0, Math.floor(positions.length / 3));
  if (positions.length >= 3) {
    geom.computeBoundingSphere();
  }
}

function clipSegmentZ(a, b, zRange) {
  if (!zRange) {
    return [a, b];
  }
  const z0 = a[2];
  const z1 = b[2];
  const min = zRange.min;
  const max = zRange.max;
  const in0 = z0 >= min && z0 <= max;
  const in1 = z1 >= min && z1 <= max;
  if (in0 && in1) {
    return [a, b];
  }
  if (z0 === z1) {
    return in0 ? [a, b] : null;
  }
  const points = [];
  const tHits = [];
  const consider = (bound) => {
    const t = (bound - z0) / (z1 - z0);
    if (t >= 0 && t <= 1) {
      tHits.push(t);
    }
  };
  consider(min);
  consider(max);
  if (in0) {
    points.push({ t: 0, p: a });
  }
  tHits.sort((x, y) => x - y);
  tHits.forEach((t) => {
    const p = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
    if (p[2] >= min && p[2] <= max) {
      points.push({ t, p });
    }
  });
  if (in1) {
    points.push({ t: 1, p: b });
  }
  if (points.length < 2) {
    return null;
  }
  return [points[0].p, points[points.length - 1].p];
}

function markerTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = UNCERTAIN_MARKER_COLOR;
  ctx.fillStyle = "rgba(20, 22, 26, 0.85)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(58, 32);
  ctx.lineTo(32, 58);
  ctx.lineTo(6, 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(44, 44);
  ctx.moveTo(44, 20);
  ctx.lineTo(20, 44);
  ctx.stroke();
  ctx.fillStyle = UNCERTAIN_MARKER_COLOR;
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function statusFor(model, records, mask, zRange) {
  const admitted = model.occupants.length;
  let visible = 0;
  let reserves = 0;
  const uncertain = { size: 0, scale: 0, orientation: 0, path: 0 };
  records.forEach((record) => {
    if (record.classification.sizeKind === "clearance-reserve") {
      reserves++;
    }
    const u = record.occupant.uncertainty || [];
    if (u.indexOf("size-unknown") >= 0) uncertain.size++;
    if (u.indexOf("scale-unknown") >= 0) uncertain.scale++;
    if (u.indexOf("orientation-unknown") >= 0) uncertain.orientation++;
    if (u.indexOf("path-unavailable") >= 0) uncertain.path++;
    if (record.drawn) {
      visible++;
    }
  });
  void mask;
  void zRange;
  let status = "";
  if (admitted === 0) {
    status = "No eligible occupants intersect this region.";
    if (model.emptyReason === "DISJOINT_Z") {
      status += " The Cut band and altitude cap do not overlap.";
    }
  } else if (visible === 0) {
    status = "No loaded occupants are visible. Check categories, hidden objects or the visual Z range.";
  }
  const summary = [
    "Admitted " + admitted,
    "visible " + visible,
    "reserves " + reserves,
    "size-uncertain " + uncertain.size,
    "scale-uncertain " + uncertain.scale,
    "orientation-uncertain " + uncertain.orientation,
    "path-uncertain " + uncertain.path,
    "(uncertainty counts overlap and are not additive)",
  ].join(" · ");
  return { status, summary, admitted, visible, reserves, uncertain };
}

export async function createRegionalScene(options) {
  const opts = options || {};
  const host = opts.host;
  const model = opts.model;
  const signal = opts.signal;
  const onFailure = opts.onFailure;
  const ledger = new Ledger();
  try {
    throwIfAborted(signal);
    throwIfInjected("import");
    if (testGate) {
      await testGate("import");
      throwIfAborted(signal);
    }
    if (!model || !model.occupants || !model.poses) {
      throw regionalError("RENDER_FAILED", "Missing decoded regional model");
    }
    ledger.add("decodedRefs", model, () => {});
    const deliveries = await loadDeliveries(
      model.occupants.map(row => shortClassName(model.types[row.typeIndex]?.typePath)), signal,
    );
    throwIfAborted(signal);
    throwIfInjected("context");

    const root = document.createElement("div");
    root.className = "regionalSceneRoot";
    const canvas = document.createElement("canvas");
    canvas.className = "regionalSceneCanvas";
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Regional 3D view");
    canvas.setAttribute("role", "application");
    canvas.setAttribute(
      "aria-describedby",
      "regional-scene-legend regional-scene-help regional-scene-summary",
    );
    ledger.add("canvases", canvas, (node) => {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    });
    const hud = document.createElement("div");
    hud.className = "regionalSceneHud";
    const hudHeader = document.createElement("div");
    hudHeader.className = "regionalSceneHudHeader";
    const hudTitle = document.createElement("span");
    hudTitle.className = "regionalSceneHudTitle";
    hudTitle.textContent = "Scene guide";
    const hudActions = document.createElement("div");
    hudActions.className = "regionalSceneHudActions";
    const minimizeButton = document.createElement("button");
    minimizeButton.type = "button";
    minimizeButton.className = "btn btn-sm";
    minimizeButton.textContent = "Minimize";
    minimizeButton.setAttribute("aria-expanded", "true");
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "btn btn-sm";
    closeButton.textContent = "Hide";
    closeButton.setAttribute("aria-label", "Hide scene guide");
    const reopenButton = document.createElement("button");
    reopenButton.type = "button";
    reopenButton.className = "btn btn-sm regionalSceneReopen";
    reopenButton.textContent = "Show scene guide";
    reopenButton.hidden = true;
    const legend = document.createElement("p");
    legend.className = "kicker";
    legend.id = "regional-scene-legend";
    legend.textContent = LEGEND_TEXT;
    const visualList = document.createElement("ul");
    visualList.className = "regionalSceneLegendList";
    visualLegendEntries().forEach((entry) => {
      const item = document.createElement("li");
      item.textContent = entry.label + " — " + entry.structure;
      visualList.appendChild(item);
    });
    const summary = document.createElement("p");
    summary.className = "regionalSceneSummary";
    summary.id = "regional-scene-summary";
    const status = document.createElement("p");
    status.className = "regionalSceneStatus";
    status.setAttribute("aria-live", "polite");
    const help = document.createElement("p");
    help.className = "regionalSceneHelp";
    help.id = "regional-scene-help";
    help.textContent = "Click an object for details; double-click to focus and orbit there. Wheel zooms toward cursor. Keyboard: arrows orbit, Shift+arrows pan, +/− dolly, F focus selected, Home reset. Keys apply only while the canvas is focused.";
    const hudBody = document.createElement("div");
    hudBody.className = "regionalSceneHudBody";
    hudBody.appendChild(legend);
    hudBody.appendChild(visualList);
    hudBody.appendChild(summary);
    hudBody.appendChild(status);
    hudBody.appendChild(help);
    hudActions.appendChild(minimizeButton);
    hudActions.appendChild(closeButton);
    hudHeader.appendChild(hudTitle);
    hudHeader.appendChild(hudActions);
    hud.appendChild(hudHeader);
    hud.appendChild(hudBody);
    const clearanceControl = document.createElement("label");
    clearanceControl.className = "regionalSceneClearance";
    const clearanceToggle = document.createElement("input");
    clearanceToggle.type = "checkbox";
    clearanceToggle.checked = true;
    clearanceControl.appendChild(clearanceToggle);
    clearanceControl.appendChild(document.createTextNode("Show clearance"));
    root.appendChild(canvas);
    root.appendChild(clearanceControl);
    root.appendChild(hud);
    root.appendChild(reopenButton);

    minimizeButton.addEventListener("click", () => {
      const expanded = !hudBody.hidden;
      hudBody.hidden = expanded;
      minimizeButton.textContent = expanded ? "Expand" : "Minimize";
      minimizeButton.setAttribute("aria-expanded", String(!expanded));
    });
    closeButton.addEventListener("click", () => {
      hud.hidden = true;
      reopenButton.hidden = false;
      reopenButton.focus();
    });
    reopenButton.addEventListener("click", () => {
      hud.hidden = false;
      reopenButton.hidden = true;
      closeButton.focus();
    });

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    ledger.add("renderers", renderer, (gpu) => {
      if (typeof gpu.forceContextLoss === "function") {
        gpu.forceContextLoss();
      }
      gpu.dispose();
    });
    throwIfInjected("shader");
    if (!renderer.getContext()) {
      throw regionalError("RENDER_FAILED", "WebGL context was not created");
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x131519);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    camera.up.set(0, 0, 1);
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(1, -1, 1);
    scene.add(ambient);
    scene.add(key);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = false;
    controls.autoRotate = false;
    controls.enablePan = true;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.zoomToCursor = true;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    ledger.add("controls", controls, (item) => item.dispose());
    throwIfInjected("controls");

    const frame = regionFrame(model);
    const records = model.occupants.map((occupant, index) => {
      const pose = model.poses.subarray(index * 16, index * 16 + 16);
      const typeRow = model.types[occupant.typeIndex];
      const classification = classifyOccupant(occupant, typeRow, pose, deliveries);
      const spatial = classifySpatialOccupant(occupant, pose);
      return {
        occupant,
        label: typeRow.label,
        pose,
        classification,
        beltTier: BELT_CLASSES.indexOf(shortClassName(classification.typePath)) + 1,
        isRail: RAILWAY_CLASSES.includes(shortClassName(classification.typePath)),
        spatial,
        maskVisible: true,
        zVisible: true,
        drawn: true,
        batchKeys: [],
        matrix: new THREE.Matrix4(),
        reserveMatrix: new THREE.Matrix4(),
      };
    });
    records.forEach((record) => {
      if (record.classification.visual !== "static-path" && record.classification.visual !== "uncertain-marker") {
        actorPoseMatrix(record.pose, record.matrix);
        reserveMatrix(record.pose, record.reserveMatrix);
      }
    });

    const seatDepth = stackableSeats(model, records);
    const solidBatches = new Map();
    const lineParts = [];
    function obtainSolid(key, part, color, space) {
      if (solidBatches.has(key)) {
        return solidBatches.get(key);
      }
      const batch = { key, kind: "solid", part, color, opacity: part.opacity ?? 0.92, space, mesh: null, indices: [] };
      solidBatches.set(key, batch);
      return batch;
    }

    function addModule(key, part, index, matrix, peer = null) {
      const batch = obtainSolid(key, part, part.color, 'model');
      batch.indices.push(index);
      (batch.placements ??= []).push({ matrix, peer });
      records[index].batchKeys.push(key);
    }

    const solidTextures = new Map();
    function getSolidTexture(key) {
      if (!key) return null;
      if (solidTextures.has(key)) return solidTextures.get(key);
      const tex = key.startsWith("foundation-")
        ? foundationTexture(key, THREE)
        : key.startsWith("wall-")
          ? wallTexture(key, THREE)
          : key.startsWith("catwalk-")
            ? catwalkGridTexture(key, THREE)
            : null;
      if (tex) {
        ledger.add("materials", tex, (item) => item.dispose());
      }
      solidTextures.set(key, tex);
      return tex;
    }

    function createSolidBatch(batch) {
      const geom = solidGeometry(batch.part);
      ledger.add("geometries", geom, (item) => item.dispose());
      const map = batch.part.uv && batch.part.texture ? getSolidTexture(batch.part.texture) : null;
      const material = new THREE.MeshLambertMaterial({
        color: map ? 0xffffff : batch.color,
        map,
        vertexColors: Boolean(batch.part.colors),
        transparent: batch.opacity < 1,
        opacity: batch.opacity,
        depthWrite: batch.opacity >= 0.5,
        side: THREE.DoubleSide,
      });
      ledger.add("materials", material, (item) => item.dispose());
      const mesh = new THREE.InstancedMesh(geom, material, batch.indices.length);
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      batch.mesh = mesh;
    }

    records.forEach((record, index) => {
      const visual = record.classification.visual;
      if (visual === "static-path" || visual === "uncertain-marker") {
        return;
      }
      const hand = handedness(record.pose);
      const top = record.occupant.topTransform;
      let modules;
      if (record.classification.recipeId === 'lift' && top) {
        const name = shortClassName(record.classification.typePath);
        modules = deliveries.get('lift:' + name);
        record.lift = liftAssembly(record.matrix, top, top.rotationPresent ? yawAboutActorZ(top.rotation) : 0, modules);
        if (modules) {
          for (const [node, matrix] of Object.entries(record.lift.matrices)) {
            for (const part of modules[node]) {
              addModule([name, node, hand, part.name].join('|'), part, index, matrix);
            }
          }
          if (!record.classification.envelope) return;
        }
      }
      // Extensible models get a per-length procedural variant; the batch
      // key carries the variant so each length is instanced separately.
      const { parts, variant } = recipePartsForPose(
        record.classification.recipeId,
        record.pose,
        record.occupant,
        deliveries,
        record.classification.typePath,
        record.classification.recipeId === "conveyor-stackable-pole" ? seatDepth(record.matrix) : undefined,
      );
      record.modelKey = record.classification.recipeId + '@' + variant;
      record.modelParts = parts;
      parts.forEach((item) => {
        if (modules && item.space === 'model') return;
        const isEnvelope = item.name === "envelope" || item.kind === "wire";
        const color = isEnvelope && record.classification.envelope
          ? NEUTRAL_RESERVE_COLOR
          : item.color || record.classification.color;
        const space = item.space || "reserve";
        const key = [record.classification.recipeId, item.name, space, hand, color, item.kind, space === "model" ? variant : ""].join("|");
        record.batchKeys.push(key);
        if (item.kind === "solid") {
          obtainSolid(key, item, color, space).indices.push(index);
        } else {
          lineParts.push({ index, positions: item.positions, color, key, space, envelope: item.name === "envelope" });
        }
      });
    });

    // Join only after both owners' rendered geometry is known. Keep joints
    // separate from cached recipes: identical lifts can have different links.
    let sleeve;
    forEachSleeve(records, (owner, peer, matrix) => {
      addModule('lift-sleeve', sleeve ??= sleevePart(), owner, matrix, peer);
    });
    solidBatches.forEach(createSolidBatch);
    const formCap = Math.max(3, lineParts.reduce((n, part) => n + part.positions.length, 0));
    const markerCap = Math.max(3, records.length * 3);
    const pathCap = Math.max(3, model.counts.vertices * 6);
    const contactCap = Math.max(3, model.counts.vertices * 3);

    function bindDynamicGeometry(capacity, withColor) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", allocDynamicAttr(capacity, 3));
      if (withColor) {
        geom.setAttribute("color", allocDynamicAttr(capacity, 3));
      }
      geom.setDrawRange(0, 0);
      ledger.add("geometries", geom, (item) => item.dispose());
      return geom;
    }

    const formLineMat = new THREE.LineBasicMaterial({ vertexColors: true });
    ledger.add("materials", formLineMat, (item) => item.dispose());
    const formLineGeom = bindDynamicGeometry(formCap, true);
    const formLines = new THREE.LineSegments(formLineGeom, formLineMat);
    formLines.frustumCulled = false;
    scene.add(formLines);

    const markerTex = markerTexture();
    ledger.add("materials", markerTex, (item) => item.dispose());
    const markerMat = new THREE.PointsMaterial({
      map: markerTex,
      size: 18,
      sizeAttenuation: false,
      transparent: true,
      depthTest: false,
      color: 0xffffff,
    });
    ledger.add("materials", markerMat, (item) => item.dispose());
    const markerGeom = bindDynamicGeometry(markerCap, false);
    const markers = new THREE.Points(markerGeom, markerMat);
    markers.frustumCulled = false;
    scene.add(markers);

    const contactMat = new THREE.PointsMaterial({
      color: UNCERTAIN_MARKER_COLOR,
      size: 10,
      sizeAttenuation: false,
      depthTest: false,
    });
    ledger.add("materials", contactMat, (item) => item.dispose());
    const contactGeom = bindDynamicGeometry(contactCap, false);
    const contacts = new THREE.Points(contactGeom, contactMat);
    contacts.frustumCulled = false;
    scene.add(contacts);

    const pathMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      linewidth: 1,
    });
    ledger.add("materials", pathMat, (item) => item.dispose());
    const pathGeom = bindDynamicGeometry(pathCap, true);
    const pathLines = new THREE.LineSegments(pathGeom, pathMat);
    pathLines.frustumCulled = false;
    scene.add(pathLines);

    // Route-dependent models stay separate from unit-envelope recipes. Build
    // surfaces from saved fragments once, then reuse buffers for shared filters.
    const beltSources = new Map();
    for (let f = 0; f < model.counts.fragments; f++) {
      const [owner, first, count] = model.fragments.subarray(f * 4, f * 4 + 3);
      const record = records[owner];
      if (!record || record.classification.visual !== "static-path" || count < 2) continue;
      const tier = record.beltTier;
      if (!tier) continue;
      const points = [];
      for (let i = 0; i < count; i++) {
        const base = (first + i) * 9;
        points.push([model.vertices[base], model.vertices[base + 1], model.vertices[base + 2]]);
      }
      // Saved ports can be horizontal even when the first sample is
      // already on a ramp. Regional cuts have no saved tangent.
      const last = first + count - 1;
      const endTangents = [
        model.vertexFlags[first] & 2 ? model.vertices.subarray(first*9+6,first*9+9) : null,
        model.vertexFlags[last] & 1 ? model.vertices.subarray(last*9+3,last*9+6) : null,
      ];
      for (const part of regionalBeltParts(points, tier, endTangents)) {
        if (!beltSources.has(part.key)) beltSources.set(part.key, []);
        beltSources.get(part.key).push({owner, positions:part.positions, uv:part.uv});
      }
    }
    const beltBatches = Array.from(beltSources, ([key, sources]) => {
      const geometry = bindDynamicGeometry(sources.reduce((n, part) => n + part.positions.length, 0), false);
      const map = sources[0].uv ? beltTexture(key, THREE) : null;
      if (map) {
        ledger.add("materials", map, (item) => item.dispose());
        geometry.setAttribute("uv", allocDynamicAttr(geometry.getAttribute("position").count * 2, 2));
      }
      const options = {color:map ? 0xffffff : MODEL_MATERIALS[key], map, side:THREE.DoubleSide};
      const material = key === "belt-bed-6" ? new THREE.MeshBasicMaterial(options) : new THREE.MeshLambertMaterial(options);
      ledger.add("materials", material, (item) => item.dispose());
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return {mesh, geometry, material, sources};
    });

    // Pipes repeat the belt batch pattern: swept fixed section along
    // saved fragments, reused per filter, never a fixed-length mesh.
    const pipeSources = new Map();
    for (let f = 0; f < model.counts.fragments; f++) {
      const [owner, first, count] = model.fragments.subarray(f * 4, f * 4 + 3);
      const record = records[owner];
      if (!record || record.classification.visual !== "static-path" || count < 2) continue;
      const short = shortClassName(record.classification.typePath);
      if (!PIPE_CLASSES.includes(short)) continue;
      const points = [];
      for (let i = 0; i < count; i++) {
        const base = (first + i) * 9;
        points.push([model.vertices[base], model.vertices[base + 1], model.vertices[base + 2]]);
      }
      // Generated endpoints are clipping boundaries: the frame has no original
      // arc offset/length, so do not invent a new indicator phase at the crop.
      const clipped = (model.vertexFlags[first] & 4) || (model.vertexFlags[first + count - 1] & 4);
      for (const part of regionalPipeParts(points, short, { indicators: !clipped })) {
        if (!pipeSources.has(part.key)) pipeSources.set(part.key, []);
        pipeSources.get(part.key).push({owner, positions:part.positions});
      }
    }
    const pipeBatches = Array.from(pipeSources, ([key, sources]) => {
      const geometry = bindDynamicGeometry(sources.reduce((n, part) => n + part.positions.length, 0), false);
      const material = new THREE.MeshLambertMaterial({color:MODEL_MATERIALS[key], side:THREE.DoubleSide});
      ledger.add("materials", material, (item) => item.dispose());
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return {mesh, geometry, material, sources, clipPadding: PIPE_MAX_RADIUS};
    });

    // Railways repeat the belt batch pattern: swept SM_TrainTrack_02 section
    // along saved spline fragments, reused per filter.
    const railSources = new Map();
    for (let f = 0; f < model.counts.fragments; f++) {
      const [owner, first, count] = model.fragments.subarray(f * 4, f * 4 + 3);
      const record = records[owner];
      if (!record || record.classification.visual !== "static-path" || count < 2 || !record.isRail) continue;
      const points = [];
      for (let i = 0; i < count; i++) {
        const base = (first + i) * 9;
        points.push([model.vertices[base], model.vertices[base + 1], model.vertices[base + 2]]);
      }
      const last = first + count - 1;
      const endTangents = [
        model.vertexFlags[first] & 2 ? model.vertices.subarray(first * 9 + 6, first * 9 + 9) : null,
        model.vertexFlags[last] & 1 ? model.vertices.subarray(last * 9 + 3, last * 9 + 6) : null,
      ];
      for (const part of regionalRailwayParts(points, endTangents)) {
        if (!railSources.has(part.key)) railSources.set(part.key, []);
        railSources.get(part.key).push({ owner, positions: part.positions });
      }
    }
    const railBatches = Array.from(railSources, ([key, sources]) => {
      const geometry = bindDynamicGeometry(sources.reduce((n, part) => n + part.positions.length, 0), false);
      const material = new THREE.MeshLambertMaterial({ color: MODEL_MATERIALS[key], side: THREE.DoubleSide });
      ledger.add("materials", material, (item) => item.dispose());
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, geometry, material, sources };
    });
    renderer.localClippingEnabled = true;

    let visibilityMask = opts.visibility || {};
    let visualZ = parseVisualZ(opts.visualZ);

    function currentFrame() {
      return visibleFrame(frame, visualZ);
    }

    function writeOutline(vis) {
      const pos = outlinePositions(vis.frameMin, vis.frameMax);
      const attr = outlineGeom.getAttribute("position");
      attr.array.set(pos);
      attr.needsUpdate = true;
      outlineGeom.computeBoundingSphere();
    }

    const outlineGeom = new THREE.BufferGeometry();
    const initialOutline = currentFrame();
    outlineGeom.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(outlinePositions(initialOutline.frameMin, initialOutline.frameMax), 3),
    );
    ledger.add("geometries", outlineGeom, (item) => item.dispose());
    const outlineMat = new THREE.LineBasicMaterial({ color: 0x5ba3e0, transparent: true, opacity: 0.45 });
    ledger.add("materials", outlineMat, (item) => item.dispose());
    scene.add(new THREE.LineSegments(outlineGeom, outlineMat));
    let raf = 0;
    let attached = false;
    let observer = null;
    let home = null;
    let contextLost = false;
    const scratch = new THREE.Vector3();
    const lineColor = new THREE.Color();

    function stopRaf() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        LIVE.raf = Math.max(0, LIVE.raf - 1);
      }
    }
    ledger.add("raf", { stop: stopRaf }, (item) => item.stop());

    function invalidate() {
      if (ledger.disposed || contextLost || raf) {
        return;
      }
      LIVE.raf++;
      raf = requestAnimationFrame(() => {
        LIVE.raf = Math.max(0, LIVE.raf - 1);
        raf = 0;
        if (ledger.disposed || contextLost) {
          return;
        }
        try {
          renderer.render(scene, camera);
          inspector.updatePin();
        } catch (error) {
          contextLost = true;
          if (typeof onFailure === "function") {
            onFailure(mapBuildError(error));
          }
        }
      });
    }

    function hostSize() {
      const width = (host && host.clientWidth) || 64;
      const height = (host && host.clientHeight) || 64;
      return { width: Math.max(32, width), height: Math.max(32, height) };
    }

    function applyCameraFit(frameOverride) {
      const size = hostSize();
      const aspect = size.width / size.height;
      home = fitCamera(camera, controls, frameOverride || currentFrame(), aspect);
      renderer.setSize(size.width, size.height, false);
    }

    function applyVisibleVolume() {
      const vis = currentFrame();
      writeOutline(vis);
      const radius = frameCornerRadius(vis);
      const dist = home && home.dist ? home.dist : radius * 2;
      limitOrbit(controls, dist, radius);
      if (home) {
        home.radius = radius;
        home.minDistance = controls.minDistance;
      }
      syncPerspective(
        camera,
        camera.position.distanceTo(controls.target),
        radius,
      );
      controls.update();
    }

    function focusCameraAt(point, radiusM, keepCloser) {
      const target = new THREE.Vector3(point[0], point[1], point[2]);
      const offset = camera.position.clone().sub(controls.target);
      const currentDist = offset.length();
      const dir = currentDist > 1e-6 ? offset.divideScalar(currentDist) : new THREE.Vector3(1, -1, 1).normalize();
      const desired = THREE.MathUtils.clamp(
        Math.max(radiusM * 2.8, controls.minDistance * 2),
        controls.minDistance,
        controls.maxDistance,
      );
      const nextDist = keepCloser && currentDist < desired ? currentDist : desired;
      controls.target.copy(target);
      camera.position.copy(target).add(dir.multiplyScalar(nextDist));
      camera.lookAt(target);
      if (home) {
        syncPerspective(camera, nextDist, home.radius);
      }
      controls.update();
      invalidate();
    }

    function focusRecord(record, hitPoint, keepCloser) {
      if (!record) return;
      const aabb = record.spatial && record.spatial.aabb;
      if (aabb && aabb.min && aabb.max) {
        const center = [
          (aabb.min[0] + aabb.max[0]) / 2,
          (aabb.min[1] + aabb.max[1]) / 2,
          (aabb.min[2] + aabb.max[2]) / 2,
        ];
        const radiusM = Math.max(
          1.5,
          Math.hypot(aabb.max[0] - aabb.min[0], aabb.max[1] - aabb.min[1], aabb.max[2] - aabb.min[2]) / 2,
        );
        if (keepCloser && hitPoint) {
          focusCameraAt([hitPoint.x, hitPoint.y, hitPoint.z], Math.min(radiusM, 6), true);
        } else {
          focusCameraAt(center, radiusM, false);
        }
        return;
      }
      if (hitPoint) {
        focusCameraAt([hitPoint.x, hitPoint.y, hitPoint.z], 3, keepCloser);
      } else if (record.pose) {
        focusCameraAt([record.pose[0], record.pose[1], record.pose[2]], 3, keepCloser);
      }
    }

    const inspector = createInspector({ root, canvas, camera, scene, originZ: model.originM[2],
      listen: (target, type, handler) => listen(ledger, target, type, handler), ledger, invalidate,
      onFocus: focusRecord });
    function registerRanges(mesh) {
      const ranges = pickRanges(mesh);
      inspector.targets.set(mesh, ranges);
      return ranges;
    }
    function rebuildDrawing() {
      inspector.clear();
      inspector.targets.clear();
      const zClip = worldZToScene(model.originM, visualZ);
      records.forEach((record) => {
        const maskVisible = visibilityMask[record.occupant.id] !== false;
        let zVisible = true;
        if (record.spatial.kind === "origin") {
          zVisible = originInZ(record.pose, zClip);
        } else if (record.spatial.kind === "path") {
          zVisible = zClip == null;
        } else if (record.spatial.aabb) {
          zVisible = aabbIntersectsZ(record.spatial.aabb, zClip);
        }
        record.maskVisible = maskVisible;
        record.zVisible = zVisible;
        record.drawn = maskVisible && zVisible;
      });

      solidBatches.forEach((batch) => {
        const owners = [];
        inspector.targets.set(batch.mesh, { owners, owner: (hit) => owners[hit.instanceId] });
        let count = 0;
        batch.indices.forEach((index, slot) => {
          const record = records[index];
          const placement = batch.placements?.[slot];
          if (record.drawn && (placement?.peer == null || records[placement.peer].drawn)) {
            owners.push(record);
            batch.mesh.setMatrixAt(count, placement?.matrix ?? (batch.space === "model" ? record.matrix : record.reserveMatrix));
            count++;
          }
        });
        batch.mesh.count = count;
        batch.mesh.boundingSphere = null; // Raycasts must use the new compacted instances.
        batch.mesh.instanceMatrix.needsUpdate = true;
        batch.mesh.visible = count > 0;
      });

      const forms = registerRanges(formLines);
      const formPos = [];
      const formCol = [];
      lineParts.forEach((part) => {
        const record = records[part.index];
        if (!record.drawn || (part.envelope && !clearanceToggle.checked)) {
          return;
        }
        forms.add(formPos.length, record);
        lineColor.set(part.color);
        const pos = part.positions;
        for (let i = 0; i + 5 < pos.length; i += 6) {
          const matrix = part.space === "model" ? record.matrix : record.reserveMatrix;
          scratch.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(matrix);
          formPos.push(scratch.x, scratch.y, scratch.z);
          scratch.set(pos[i + 3], pos[i + 4], pos[i + 5]).applyMatrix4(matrix);
          formPos.push(scratch.x, scratch.y, scratch.z);
          formCol.push(
            lineColor.r, lineColor.g, lineColor.b,
            lineColor.r, lineColor.g, lineColor.b,
          );
        }
      });
      writeDynamicBuffers(formLineGeom, formPos, formCol);
      formLines.visible = formPos.length > 0;

      const points = registerRanges(markers);
      const markerPos = [];
      records.forEach((record) => {
        if (record.classification.visual === "uncertain-marker" && record.drawn) {
          points.add(markerPos.length, record);
          markerPos.push(record.pose[0], record.pose[1], record.pose[2]);
        }
      });
      writeDynamicBuffers(markerGeom, markerPos, null);
      markers.visible = markerPos.length > 0;

      const linePos = [];
      const lineCol = [];
      const contactPos = [];
      const paths = registerRanges(pathLines);
      const dots = registerRanges(contacts);
      const pathInZ = new Set();
      const color = new THREE.Color();
      for (let f = 0; f < model.counts.fragments; f++) {
        const owner = model.fragments[f * 4];
        const first = model.fragments[f * 4 + 1];
        const count = model.fragments[f * 4 + 2];
        const record = records[owner];
        if (!record || record.classification.visual !== "static-path") {
          continue;
        }
        color.set(record.classification.color);
        const verts = [];
        for (let i = 0; i < count; i++) {
          const base = (first + i) * 9;
          verts.push([model.vertices[base], model.vertices[base + 1], model.vertices[base + 2]]);
        }
        if (count === 1) {
          const p = verts[0];
          if (!zClip || (p[2] >= zClip.min && p[2] <= zClip.max)) {
            pathInZ.add(record.occupant.id);
            if (record.maskVisible) {
              dots.add(contactPos.length, record);
              contactPos.push(p[0], p[1], p[2]);
            }
          }
        } else {
          for (let i = 0; i < verts.length - 1; i++) {
            const clipped = clipSegmentZ(verts[i], verts[i + 1], zClip);
            if (!clipped) {
              continue;
            }
            pathInZ.add(record.occupant.id);
            if (!record.maskVisible || record.beltTier || record.isRail) {
              continue;
            }
            paths.add(linePos.length, record);
            linePos.push(
              clipped[0][0], clipped[0][1], clipped[0][2],
              clipped[1][0], clipped[1][1], clipped[1][2],
            );
            lineCol.push(color.r, color.g, color.b, color.r, color.g, color.b);
          }
        }
      }
      records.forEach((record) => {
        if (record.classification.visual !== "static-path") {
          return;
        }
        if (zClip) {
          record.zVisible = pathInZ.has(record.occupant.id);
        }
        record.drawn = record.maskVisible && record.zVisible;
      });
      writeDynamicBuffers(pathGeom, linePos, lineCol);
      pathLines.visible = linePos.length > 0;
      writeDynamicBuffers(contactGeom, contactPos, null);
      contacts.visible = contactPos.length > 0;

      [...beltBatches, ...pipeBatches, ...railBatches].forEach((batch) => {
        const ranges = registerRanges(batch.mesh);
        const uv = batch.geometry.getAttribute("uv");
        const positions = batch.geometry.getAttribute("position").array;
        let used = 0;
        batch.sources.forEach((part) => {
          if (records[part.owner].drawn) {
            ranges.add(used, records[part.owner]);
            if (uv) uv.array.set(part.uv, used / 3 * 2);
            positions.set(part.positions, used);
            used += part.positions.length;
          }
        });
        if (uv) uv.needsUpdate = true;
        writeDynamicBuffers(batch.geometry, positions.subarray(0, used), null);
        batch.geometry.computeVertexNormals();
        // Pipe visibility is decided by its centreline. Keep the complete
        // radial section at the height boundary instead of slicing off its top.
        const pad = batch.clipPadding || 0;
        batch.material.clippingPlanes = zClip ? [
          new THREE.Plane(new THREE.Vector3(0, 0, 1), -zClip.min + pad),
          new THREE.Plane(new THREE.Vector3(0, 0, -1), zClip.max + pad),
        ] : [];
        batch.mesh.visible = used > 0;
      });

      const readout = statusFor(model, records, visibilityMask, visualZ);
      summary.textContent = readout.summary;
      status.textContent = readout.status;
    }

    listen(ledger, clearanceToggle, "change", () => {
      rebuildDrawing();
      invalidate();
    });

    applyCameraFit();
    rebuildDrawing();

    listen(ledger, controls, "change", () => {
      if (home) {
        syncPerspective(
          camera,
          camera.position.distanceTo(controls.target),
          home.radius,
        );
      }
      invalidate();
    });
    listen(ledger, canvas, "webglcontextlost", (event) => {
      event.preventDefault();
      contextLost = true;
      stopRaf();
      if (typeof onFailure === "function") {
        onFailure(regionalError("RENDER_FAILED", "WebGL context lost"));
      }
    });
    listen(ledger, canvas, "keydown", (event) => {
      if (ledger.disposed) {
        return;
      }
      const step = 0.08;
      let handled = true;
      if (event.key === "Home") {
        handle.resetCamera();
      } else if (event.key === "f" || event.key === "F") {
        handled = inspector.focusCurrent();
      } else if (event.key === "+" || event.key === "=") {
        dollyBy(0.92);
      } else if (event.key === "-" || event.key === "_") {
        dollyBy(1.08);
      } else if (event.key === "ArrowLeft") {
        event.shiftKey ? panBy(-1, 0) : rotateBy(step, 0);
      } else if (event.key === "ArrowRight") {
        event.shiftKey ? panBy(1, 0) : rotateBy(-step, 0);
      } else if (event.key === "ArrowUp") {
        event.shiftKey ? panBy(0, 1) : rotateBy(0, step);
      } else if (event.key === "ArrowDown") {
        event.shiftKey ? panBy(0, -1) : rotateBy(0, -step);
      } else {
        handled = false;
      }
      if (handled) {
        event.preventDefault();
        invalidate();
      }
    });

    const yUp = new THREE.Vector3(0, 1, 0);
    function rotateBy(az, pol) {
      const quat = new THREE.Quaternion().setFromUnitVectors(camera.up, yUp);
      const quatInverse = quat.clone().invert();
      const offset = camera.position.clone().sub(controls.target);
      offset.applyQuaternion(quat);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta += az;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi - pol, 0.05, Math.PI - 0.05);
      spherical.makeSafe();
      offset.setFromSpherical(spherical);
      offset.applyQuaternion(quatInverse);
      camera.position.copy(controls.target).add(offset);
      camera.lookAt(controls.target);
      controls.update();
    }

    function panBy(dx, dy) {
      const distance = camera.position.distanceTo(controls.target);
      const panScale = Math.max(0.2, distance * 0.04);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      const delta = right.multiplyScalar(dx * panScale).add(up.multiplyScalar(dy * panScale));
      camera.position.add(delta);
      controls.target.add(delta);
      controls.update();
    }

    function dollyBy(factor) {
      const offset = camera.position.clone().sub(controls.target);
      const length = offset.length();
      if (length < 1e-9) {
        return;
      }
      const next = THREE.MathUtils.clamp(length * factor, controls.minDistance, controls.maxDistance);
      offset.multiplyScalar(next / length);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }

    const handle = {
      attach() {
        if (ledger.disposed) {
          return;
        }
        if (host && root.parentNode !== host) {
          host.appendChild(root);
        }
        attached = true;
        if (!observer && typeof ResizeObserver === "function" && host) {
          observer = new ResizeObserver(() => handle.resize());
          observer.observe(host);
          ledger.add("observers", observer, (item) => item.disconnect());
        }
        handle.resize();
        canvas.focus();
        invalidate();
      },
      setVisibility(mask) {
        if (ledger.disposed) {
          return;
        }
        visibilityMask = mask || {};
        rebuildDrawing();
        invalidate();
      },
      setVisualZ(range) {
        if (ledger.disposed) {
          return;
        }
        visualZ = parseVisualZ(range);
        applyVisibleVolume();
        rebuildDrawing();
        invalidate();
      },
      resetCamera() {
        if (ledger.disposed) {
          return;
        }
        applyCameraFit();
        invalidate();
      },
      frameFullRegion() {
        if (ledger.disposed) {
          return;
        }
        applyCameraFit(frame);
        invalidate();
      },
      resize() {
        if (ledger.disposed) {
          return;
        }
        const size = hostSize();
        camera.aspect = size.width / size.height;
        camera.updateProjectionMatrix();
        renderer.setSize(size.width, size.height, false);
        invalidate();
      },
      clearSelection: inspector.clear,
      dispose() {
        inspector.clear();
        stopRaf();
        if (root.parentNode) {
          root.parentNode.removeChild(root);
        }
        scene.traverse((obj) => {
          if (obj.geometry && obj.geometry.dispose && !obj.geometry._regionalDropped) {
            /* geometries tracked in the ledger */
          }
        });
        renderer.renderLists && renderer.renderLists.dispose && renderer.renderLists.dispose();
        ledger.dispose();
        clearExtensibleCache();
        attached = false;
      },
      inspect() {
        const attrId = (geom) => {
          const attr = geom && geom.getAttribute("position");
          return attr && attr._regionalStamp ? attr._regionalStamp : null;
        };
        return {
          attached,
          live: regionalSceneLiveResources(),
          legend: legend.textContent,
          summary: summary.textContent,
          status: status.textContent,
          attrAllocs: LIVE.attrAllocs,
          clearanceVisible: clearanceToggle.checked,
          formLineVertices: formLineGeom.drawRange.count,
          drawing: {
            form: attrId(formLineGeom),
            marker: attrId(markerGeom),
            path: attrId(pathGeom),
            contact: attrId(contactGeom),
          },
          camera: {
            up: [camera.up.x, camera.up.y, camera.up.z],
            position: [camera.position.x, camera.position.y, camera.position.z],
            target: [controls.target.x, controls.target.y, controls.target.z],
            near: camera.near,
            far: camera.far,
            distance: camera.position.distanceTo(controls.target),
            minDistance: controls.minDistance,
            maxDistance: controls.maxDistance,
          },
          outline: {
            min: currentFrame().frameMin.slice(),
            max: currentFrame().frameMax.slice(),
          },
          regionFrame: {
            min: frame.frameMin.slice(),
            max: frame.frameMax.slice(),
          },
          occupants: records.map((record) => ({
            id: record.occupant.id,
            visual: record.classification.visual,
            recipeId: record.classification.recipeId,
            label: record.classification.label,
            envelope: record.classification.envelope,
            cue: record.classification.cue,
            sizeKind: record.occupant.sizeKind,
            spatialKind: record.spatial.kind,
            drawn: record.drawn,
            zVisible: record.zVisible,
            matrix: Array.from(record.matrix.elements),
            reserveMatrix: Array.from(record.reserveMatrix.elements),
          })),
          batches: Array.from(solidBatches.values()).map((batch) => {
            const instance = batch.mesh.count ? new THREE.Matrix4() : null;
            if (instance) batch.mesh.getMatrixAt(0, instance);
            return {
              key: batch.key,
              kind: batch.kind,
              space: batch.space,
              count: batch.mesh.count,
              firstInstanceMatrix: instance ? Array.from(instance.elements) : null,
            };
          }),
          beltSurfaces: beltBatches.map((batch) => ({
            vertices: batch.geometry.drawRange.count,
            visible: batch.mesh.visible,
            clippingPlanes: batch.material.clippingPlanes.length,
          })),
          pipeSurfaces: pipeBatches.map((batch) => ({
            vertices: batch.geometry.drawRange.count,
            visible: batch.mesh.visible,
            clippingPlanes: batch.material.clippingPlanes.length,
          })),
          railSurfaces: railBatches.map((batch) => ({
            vertices: batch.geometry.drawRange.count,
            visible: batch.mesh.visible,
            clippingPlanes: batch.material.clippingPlanes.length,
          })),
        };
      },
    };

    throwIfAborted(signal);
    return handle;
  } catch (error) {
    ledger.dispose();
    clearExtensibleCache();
    throw mapBuildError(error);
  }
}
