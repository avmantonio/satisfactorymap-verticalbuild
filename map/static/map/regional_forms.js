// Exact-class form registry. Authored studies, never official game meshes.
import { BUILDABLE_MODELS, modelParts } from "./regional_models/registry.js";
import { BELT_CLASSES } from "./regional_models/belt.js";
import { PIPE_CLASSES } from "./regional_models/pipeline.js";
import { RAILWAY_CLASSES } from "./regional_models/railway.js";
import { MAX_PROCEDURAL_PRIMITIVES } from "./regional_models/ladder.js";

export const CATEGORY_COLORS = {
  Special: "#e84393",
  Production: "#e67e22",
  Power: "#f1c40f",
  Logistics: "#3498db",
  Organisation: "#1abc9c",
  Walls: "#95a5a6",
  Foundation: "#7a7a7a",
  Unknown: "#e74c3c",
};

export const NEUTRAL_RESERVE_COLOR = "#9aa3b2";
export const UNCERTAIN_MARKER_COLOR = "#f4d35e";

const MODEL_BY_ID = new Map(BUILDABLE_MODELS.map((model) => [model.id, model]));

export const MAX_OBJECT_PRIMITIVES = MAX_PROCEDURAL_PRIMITIVES;

const RECIPE_BY_CLASS = Object.freeze({
  Build_Ramp_8x4_01_C: "grid-ramp-reserve",
  Build_Ramp_8x4_Inverted_01_C: "grid-ramp-reserve",
  Build_PillarMiddle_C: "pillar-reserve",
  Build_StorageContainerMk2_C: "storage-cue-mk2",
  ...Object.fromEntries(BUILDABLE_MODELS.flatMap((model) => model.classes.map((cls) => [cls, model.id]))),
});

function boxTriangles(min, max) {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const p = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  const faces = [
    [0, 1, 2, 0, 2, 3],
    [4, 6, 5, 4, 7, 6],
    [0, 4, 5, 0, 5, 1],
    [3, 2, 6, 3, 6, 7],
    [0, 3, 7, 0, 7, 4],
    [1, 5, 6, 1, 6, 2],
  ];
  const out = [];
  faces.forEach((idx) => idx.forEach((i) => out.push(p[i][0], p[i][1], p[i][2])));
  return out;
}

function boxWire(min, max) {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const c = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const out = [];
  edges.forEach(([a, b]) => {
    out.push(c[a][0], c[a][1], c[a][2], c[b][0], c[b][1], c[b][2]);
  });
  return out;
}

function lineList(pairs) {
  const out = [];
  pairs.forEach((pair) => {
    pair.forEach((p) => out.push(p[0], p[1], p[2]));
  });
  return out;
}

function assertUnit(positions, recipeId) {
  for (let i = 0; i < positions.length; i++) {
    if (positions[i] < -0.5 - 1e-9 || positions[i] > 0.5 + 1e-9) {
      throw new Error("Recipe " + recipeId + " leaves the unit cube");
    }
  }
}

function assertFinitePositions(positions, recipeId) {
  if (positions.some((value) => !Number.isFinite(value))) {
    throw new Error("Recipe " + recipeId + " has a non-finite vertex");
  }
}

function part(name, kind, positions, recipeId, space = "reserve") {
  if (space === "reserve") {
    assertUnit(positions, recipeId);
  } else {
    assertFinitePositions(positions, recipeId);
  }
  return Object.freeze({ name, kind, positions: Object.freeze(positions), space });
}

function modelRecipeFlags(model) {
  const flags = {};
  if (model.needsTopTransform) flags.needsTopTransform = true;
  if (model.needsHeight) flags.needsHeight = true;
  return Object.keys(flags).length ? flags : null;
}

function recipe(id, family, representation, label, sizeKind, parts, flags) {
  parts.forEach((item) => {
    if (item.space === "reserve") {
      assertUnit(item.positions, id);
    } else if (item.space === "model") {
      assertFinitePositions(item.positions, id);
    } else {
      throw new Error("Recipe " + id + " has an unknown coordinate space");
    }
  });
  return Object.freeze({
    id,
    family,
    representation,
    label,
    expectedSizeKind: sizeKind,
    hasEnvelope: sizeKind !== "path",
    hasCue: parts.some((item) => item.name !== "envelope" && item.name !== "slab"),
    needsTopTransform: !!(flags && flags.needsTopTransform),
    needsHeight: !!(flags && flags.needsHeight),
    parts: Object.freeze(parts),
  });
}

const UNIT_MIN = [-0.5, -0.5, -0.5];
const UNIT_MAX = [0.5, 0.5, 0.5];
const RESERVE_ENVELOPE = part("envelope", "wire", boxWire(UNIT_MIN, UNIT_MAX), "reserve");

export const RECIPES = Object.freeze({
  "grid-ramp-reserve": recipe(
    "grid-ramp-reserve",
    "support",
    "named-ramp-box",
    "Approximate box, exact surface pending",
    "named-box",
    [
      part("slab", "solid", boxTriangles(UNIT_MIN, UNIT_MAX), "grid-ramp-reserve"),
      part("diagonal", "line", lineList([
        [[-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]],
        [[-0.5, 0.5, -0.5], [0.5, -0.5, 0.5]],
      ]), "grid-ramp-reserve"),
    ],
  ),
  "pillar-reserve": recipe(
    "pillar-reserve",
    "support",
    "reserve-prism",
    "Reserve + schematic cue",
    "clearance-reserve",
    [
      part("envelope", "wire", boxWire(UNIT_MIN, UNIT_MAX), "pillar-reserve"),
      part("caps", "line", lineList([
        [[-0.35, -0.35, 0.5], [0.35, -0.35, 0.5]],
        [[0.35, -0.35, 0.5], [0.35, 0.35, 0.5]],
        [[0.35, 0.35, 0.5], [-0.35, 0.35, 0.5]],
        [[-0.35, 0.35, 0.5], [-0.35, -0.35, 0.5]],
        [[-0.35, -0.35, -0.5], [0.35, -0.35, -0.5]],
        [[0.35, -0.35, -0.5], [0.35, 0.35, -0.5]],
        [[0.35, 0.35, -0.5], [-0.35, 0.35, -0.5]],
        [[-0.35, 0.35, -0.5], [-0.35, -0.35, -0.5]],
      ]), "pillar-reserve"),
    ],
  ),
  "storage-cue-mk2": recipe(
    "storage-cue-mk2",
    "logistics",
    "reserve-container",
    "Reserve + schematic cue",
    "clearance-reserve",
    [
      part("envelope", "wire", boxWire(UNIT_MIN, UNIT_MAX), "storage-cue-mk2"),
      part("body", "solid", boxTriangles([-0.4, -0.46, -0.46], [0.4, 0.46, 0.46]), "storage-cue-mk2"),
      part("ribs", "line", lineList([
        [[0.4, -0.3, -0.4], [0.4, -0.3, 0.4]],
        [[0.4, 0, -0.4], [0.4, 0, 0.4]],
        [[0.4, 0.3, -0.4], [0.4, 0.3, 0.4]],
        [[0.4, -0.46, -0.16], [0.4, 0.46, -0.16]],
        [[0.4, -0.46, 0.16], [0.4, 0.46, 0.16]],
      ]), "storage-cue-mk2"),
    ],
  ),
  ...Object.fromEntries(BUILDABLE_MODELS.map((model) => [model.id, recipe(
    model.id,
    "buildable-study",
    "authored-model",
    "Approximate authored model",
    model.sizeKind || "clearance-reserve",
    [
      // The source-space reserve stays independently drawable for every solid
      // volume, including named boxes; model dimensions never replace it.
      // Lifts wait for saved mTopTransform; ladders wait for saved height;
      // extendAxis models wait for a saved (not class-reference) extent.
      // Those static recipes are envelope only.
      part("envelope", "wire", boxWire(UNIT_MIN, UNIT_MAX), model.id),
      ...(model.needsTopTransform || model.needsHeight || Number.isInteger(model.extendAxis) ? [] : modelParts(model)),
    ],
    modelRecipeFlags(model),
  )])),
  "named-box-pending": recipe(
    "named-box-pending",
    "fallback",
    "named-box",
    "Form coverage pending",
    "named-box",
    [part("slab", "solid", boxTriangles(UNIT_MIN, UNIT_MAX), "named-box-pending")],
  ),
  "reserve-pending": recipe(
    "reserve-pending",
    "fallback",
    "reserve",
    "Form coverage pending",
    "clearance-reserve",
    [
      // Occupancy stays visible without an authored form. The wire is the
      // same optional clearance overlay used by listed classes.
      RESERVE_ENVELOPE,
      part("slab", "solid", boxTriangles(UNIT_MIN, UNIT_MAX), "reserve-pending"),
    ],
  ),
});

export const MINIMUM_CLASS_RECIPES = Object.freeze({ ...RECIPE_BY_CLASS });

export function shortClassName(typePath) {
  if (typeof typePath !== "string" || !typePath) {
    return "";
  }
  const dot = typePath.lastIndexOf(".");
  return dot >= 0 ? typePath.slice(dot + 1) : typePath;
}

export function recipeIdForClass(typePath) {
  const short = shortClassName(typePath);
  return RECIPE_BY_CLASS[short] || null;
}

function has(uncertainty, token) {
  return Array.isArray(uncertainty) && uncertainty.indexOf(token) >= 0;
}

function categoryColor(category) {
  return CATEGORY_COLORS[category] || CATEGORY_COLORS.Unknown;
}

function poseKnown(occupant) {
  const flags = occupant.poseFlags;
  const scaleUnknown = !(flags & 2) || has(occupant.uncertainty, "scale-unknown");
  const orientUnknown = !(flags & 1) || has(occupant.uncertainty, "orientation-unknown");
  return { scaleUnknown, orientUnknown, unknownTransform: scaleUnknown || orientUnknown };
}

/**
 * Override order from the coverage spec. SizeKind is never upgraded by a recipe.
 */
export function validHeightM(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function classReserveLength(occupant) {
  return has(occupant && occupant.uncertainty, "class-reserve-length");
}

export function quantizedExtendM(raw) {
  if (!Number.isFinite(raw) || !(raw > 0)) {
    return null;
  }
  const lengthM = Math.round(raw * 100) / 100;
  return lengthM > 0 ? lengthM : null;
}

export function belowMinExtend(model, lengthM) {
  return !!(model && Number.isFinite(model.minLengthM) && Number.isFinite(lengthM) && lengthM < model.minLengthM);
}

function extendArg(model, occupant) {
  if (!model || !occupant) {
    return undefined;
  }
  if (model.needsHeight) {
    return occupant.heightM;
  }
  if (model.needsTopTransform) {
    return occupant.topTransform;
  }
  return undefined;
}

export function exceedsObjectGeometryBudget(model, occupant) {
  if (!model || typeof model.estimatePrimitives !== "function") {
    return false;
  }
  const n = model.estimatePrimitives(extendArg(model, occupant));
  return Number.isFinite(n) && n > MAX_OBJECT_PRIMITIVES;
}

export function validTopTransform(value) {
  if (!value || typeof value !== "object") {
    return false;
  }
  const t = value.translationM;
  const r = value.rotation;
  if (!Array.isArray(t) || t.length !== 3 || !t.every(Number.isFinite)) {
    return false;
  }
  if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isFinite)) {
    return false;
  }
  if (typeof value.rotationPresent !== "boolean") {
    return false;
  }
  if (value.rotationPresent) {
    return Math.hypot(r[0], r[1], r[2], r[3]) > 0;
  }
  return r[0] === 0 && r[1] === 0 && r[2] === 0 && r[3] === 1;
}

export function yawAboutActorZ(q) {
  const [qx, qy, qz, qw] = q;
  return Math.atan2(2 * (qw * qz + qx * qy), 1 - 2 * (qy * qy + qz * qz));
}

export function classifyOccupant(occupant, typeRow, actorPose, deliveries) {
  const typePath = typeRow && typeRow.typePath ? typeRow.typePath : "";
  const category = typeRow && typeRow.category ? typeRow.category : "Unknown";
  const recipeId = recipeIdForClass(typePath);
  const mapped = recipeId ? RECIPES[recipeId] : null;
  const pose = poseKnown(occupant);
  const color = categoryColor(category);
  const base = {
    id: occupant.id,
    typePath,
    category,
    color,
    recipeId: null,
    envelope: false,
    cue: false,
    sizeKind: occupant.sizeKind,
  };

  if (pose.unknownTransform) {
    const why = pose.scaleUnknown && pose.orientUnknown
      ? "scale and orientation unknown"
      : pose.scaleUnknown ? "scale unknown" : "orientation unknown";
    return Object.assign(base, {
      visual: "uncertain-marker",
      label: "Location marker — " + why,
      summary: "Uncertain location. Known class dimensions are not drawn as a solid.",
    });
  }

  if (occupant.recordKind === "path" && occupant.pathState === "linear") {
    const short = shortClassName(typePath);
    const belt = BELT_CLASSES.includes(short);
    const pipe = PIPE_CLASSES.includes(short);
    const rail = RAILWAY_CLASSES.includes(short);
    return Object.assign(base, {
      visual: "static-path",
      recipeId: "static-path",
      label: belt
        ? "Conveyor belt Mk." + (BELT_CLASSES.indexOf(short) + 1)
        : pipe
          ? "Approximate pipe along saved samples"
          : rail
            ? "Railway track"
            : "Clipped linear trace",
      summary: belt
        ? "Arrows show transport direction along the saved spline. They do not indicate active production."
        : pipe
          ? "Saved centreline with fixed cross-section; not measured diameter or connection validation."
          : rail
            ? "Swept track section along saved spline; not collision or gauge validation."
            : "Straight segments between saved samples. Not a measured cross-section.",
    });
  }

  if (mapped && mapped.needsTopTransform && validTopTransform(occupant.topTransform)) {
    const hasVolume = occupant.sizeKind === "named-box" || occupant.sizeKind === "clearance-reserve";
    return Object.assign(base, {
      visual: occupant.sizeKind === "clearance-reserve" ? "reserve-cue" : "named-form",
      recipeId: mapped.id,
      envelope: hasVolume,
      cue: true,
      label: mapped.label,
      summary: "Column and heads follow saved mTopTransform. Class volume does not size the model.",
    });
  }

  if (mapped && mapped.needsHeight && validHeightM(occupant.heightM)) {
    if (exceedsObjectGeometryBudget(MODEL_BY_ID.get(mapped.id), occupant)) {
      return Object.assign(base, {
        visual: "uncertain-marker",
        label: "Location marker — procedural geometry exceeds per-object budget",
        summary: "Saved height is kept. The repeating form is not drawn and no substitute height is invented.",
      });
    }
    const hasVolume = occupant.sizeKind === "named-box" || occupant.sizeKind === "clearance-reserve";
    return Object.assign(base, {
      visual: occupant.sizeKind === "clearance-reserve" ? "reserve-cue" : "named-form",
      recipeId: mapped.id,
      envelope: hasVolume,
      cue: true,
      label: mapped.label,
      summary: "Rails and rungs follow saved mNumSegments × MeshHeight. Class volume does not size the model.",
    });
  }

  // HUB Terminal has a saved actor pose but no Docs clearance. Its GLB
  // supplies a visual only; spatial filtering still uses the actor origin.
  const className = shortClassName(typePath);
  if (deliveries?.has(className) && occupant.recordKind === "occupant" && occupant.pathState !== "unavailable") {
    const hasVolume = occupant.sizeKind !== "unknown";
    return Object.assign(base, {
      visual: occupant.sizeKind === "clearance-reserve" ? "reserve-cue" : "named-form",
      recipeId: className,
      envelope: hasVolume,
      cue: true,
      label: "Approximate authored model",
      summary: hasVolume ? "Actor-local model. The clearance overlay uses the class volume."
        : "Actor-local model without a known clearance volume. Filters use the actor origin.",
    });
  }

  if (occupant.sizeKind === "unknown" || occupant.pathState === "unavailable") {
    const why = occupant.pathState === "unavailable" ? "path unavailable" : "size unknown";
    return Object.assign(base, {
      visual: "uncertain-marker",
      label: "Location marker — " + why,
      summary: "No complete volume. A known plan axis is not extruded into a solid.",
    });
  }

  const mappedUsable = mapped
    && (!mapped.needsTopTransform || validTopTransform(occupant.topTransform))
    && (!mapped.needsHeight || validHeightM(occupant.heightM));

  if (occupant.sizeKind === "named-box") {
    if (mappedUsable && mapped.expectedSizeKind === "named-box") {
      return Object.assign(base, {
        visual: "named-form",
        recipeId: mapped.id,
        envelope: true,
        cue: mapped.hasCue,
        label: mapped.label,
        summary: "Named box uses an original approximate grid-piece form.",
      });
    }
    return Object.assign(base, {
      visual: "named-box",
      recipeId: "named-box-pending",
      envelope: true,
      label: "Approximate named box — form coverage pending",
      summary: "Complete named dimensions, no committed family form.",
    });
  }

  if (occupant.sizeKind === "clearance-reserve") {
    const extendModel = mapped ? MODEL_BY_ID.get(mapped.id) : null;
    if (extendModel && Number.isInteger(extendModel.extendAxis) && classReserveLength(occupant)) {
      return Object.assign(base, {
        visual: "reserve",
        recipeId: mapped.id,
        envelope: true,
        cue: false,
        label: mapped.label,
        summary: "Neutral reserve uses class reference size. Saved length/height is unknown, so the adaptive model is not drawn.",
      });
    }
    if (extendModel && Number.isInteger(extendModel.extendAxis) && actorPose) {
      const saved = quantizedExtendM(actorPose[10 + extendModel.extendAxis]);
      if (saved != null && belowMinExtend(extendModel, saved)) {
        return Object.assign(base, {
          visual: "reserve",
          recipeId: mapped.id,
          envelope: true,
          cue: false,
          label: mapped.label,
          summary: "Saved length is below the authored form minimum. The reserve stays; no degenerate solid is drawn.",
        });
      }
    }
    if (mappedUsable && mapped.expectedSizeKind === "clearance-reserve") {
      return Object.assign(base, {
        visual: "reserve-cue",
        recipeId: mapped.id,
        envelope: true,
        cue: true,
        label: mapped.label,
        summary: "Neutral reserve remains the size authority; authored model proportions are approximate.",
      });
    }
    return Object.assign(base, {
      visual: "reserve",
      recipeId: "reserve-pending",
      envelope: true,
      label: "Neutral reserve — form coverage pending",
      summary: "Known clearance volume without a committed form. Not guessed into a family.",
    });
  }

  return Object.assign(base, {
    visual: "uncertain-marker",
    label: "Location marker — unsupported volume",
    summary: "No honest solid for this record.",
  });
}

export function recipeParts(recipeId) {
  const rec = RECIPES[recipeId];
  return rec ? rec.parts : [];
}

export const EXTENSIBLE_CACHE_LIMIT = 128;
const extensibleCache = new Map();

function cacheGet(key) {
  if (!extensibleCache.has(key)) {
    return undefined;
  }
  const value = extensibleCache.get(key);
  extensibleCache.delete(key);
  extensibleCache.set(key, value);
  return value;
}

function cacheSet(key, value) {
  if (extensibleCache.has(key)) {
    extensibleCache.delete(key);
  }
  extensibleCache.set(key, value);
  while (extensibleCache.size > EXTENSIBLE_CACHE_LIMIT) {
    extensibleCache.delete(extensibleCache.keys().next().value);
  }
}

export function clearExtensibleCache() {
  extensibleCache.clear();
}

export function extensibleCacheSize() {
  return extensibleCache.size;
}

/**
 * Parts for one occupant. Extensible models (extendAxis in the registry)
 * regenerate from a *saved* length in pose[10..12], not a class-reference
 * reserve (uncertainty class-reserve-length). Lifts regenerate from
 * occupant.topTransform; ladders from occupant.heightM. Missing extras,
 * class-reference extents, or a per-object primitive budget miss keep the
 * envelope-only recipe. The reserve envelope never varies.
 */
function liftVariantKey(top, tier, yaw) {
  const qcm = (v) => (Math.round(v * 100) / 100).toFixed(2);
  const y = (Math.round(yaw * 1000) / 1000).toFixed(3);
  const pt = top.passthroughEnds;
  return "Mk" + tier + "T" + qcm(top.translationM[0]) + "," + qcm(top.translationM[1]) + "," + qcm(top.translationM[2])
    + "Y" + y + "R" + (top.rotationPresent ? "1" : "0")
    + (pt && (pt[0] || pt[1]) ? "P" + (pt[0] ? "1" : "0") + (pt[1] ? "1" : "0") : "");
}

export function recipePartsForPose(recipeId, pose, occupant, deliveries, typePath, seatDepth) {
  const solids = deliveries?.get(recipeId);
  if (solids) {
    return { parts: occupant.sizeKind === "unknown" ? solids : [RESERVE_ENVELOPE, ...solids], variant: "" };
  }
  const rec = RECIPES[recipeId];
  if (!rec) return { parts: [], variant: "" };
  const model = MODEL_BY_ID.get(recipeId);
  if (recipeId === "conveyor-stackable-pole" && seatDepth) {
    const variant = "seat" + seatDepth;
    const key = recipeId + "@" + variant;
    let parts = cacheGet(key);
    if (!parts) {
      const envelope = rec.parts.filter(item => item.space === "reserve");
      parts = Object.freeze([...envelope, ...modelParts(model, seatDepth)]);
      cacheSet(key, parts);
    }
    return { parts, variant };
  }
  if (model && model.needsTopTransform) {
    const top = occupant && occupant.topTransform;
    if (!validTopTransform(top)) {
      return { parts: rec.parts, variant: "" };
    }
    const tier = Number(/^Build_ConveyorLiftMk([1-6])_C$/.exec(shortClassName(typePath))?.[1] ?? 1);
    const yaw = top.rotationPresent ? yawAboutActorZ(top.rotation) : 0;
    const variant = liftVariantKey(top, tier, yaw);
    const hasVolume = occupant && (occupant.sizeKind === "named-box" || occupant.sizeKind === "clearance-reserve");
    const cacheKey = recipeId + "@" + variant + (hasVolume ? "@E" : "@N");
    const hit = cacheGet(cacheKey);
    if (hit) {
      return { parts: hit, variant };
    }
    const envelope = hasVolume ? rec.parts.filter((item) => item.space === "reserve") : [];
    const parts = Object.freeze([...envelope, ...modelParts(model, {
      translationM: top.translationM, tier, yaw, passthroughEnds: top.passthroughEnds || [false, false],
    })]);
    cacheSet(cacheKey, parts);
    return { parts, variant };
  }
  if (model && (model.needsHeight || model.optionalHeight)) {
    const heightM = occupant && occupant.heightM;
    if (!validHeightM(heightM) || exceedsObjectGeometryBudget(model, occupant)) {
      return { parts: rec.parts, variant: "" };
    }
    const variant = "H" + (Math.round(heightM * 10) / 10).toFixed(1);
    const hasVolume = occupant && (occupant.sizeKind === "named-box" || occupant.sizeKind === "clearance-reserve");
    const cacheKey = recipeId + "@" + variant + (hasVolume ? "@E" : "@N");
    const hit = cacheGet(cacheKey);
    if (hit) {
      return { parts: hit, variant };
    }
    const envelope = hasVolume ? rec.parts.filter((item) => item.space === "reserve") : [];
    const parts = Object.freeze([...envelope, ...modelParts(model, heightM)]);
    cacheSet(cacheKey, parts);
    return { parts, variant };
  }
  if (!model || !Number.isInteger(model.extendAxis) || !pose || classReserveLength(occupant)) {
    return { parts: rec.parts, variant: "" };
  }
  const lengthM = quantizedExtendM(pose[10 + model.extendAxis]);
  if (lengthM == null || belowMinExtend(model, lengthM)) {
    return { parts: rec.parts, variant: "" };
  }
  const variant = "L" + lengthM.toFixed(2);
  const cacheKey = recipeId + "@" + variant;
  const hit = cacheGet(cacheKey);
  if (hit) {
    return { parts: hit, variant };
  }
  const envelope = rec.parts.filter((item) => item.space === "reserve");
  const parts = Object.freeze([...envelope, ...modelParts(model, lengthM)]);
  cacheSet(cacheKey, parts);
  return { parts, variant };
}

export function normalizeQuat(q) {
  const n = Math.hypot(q[0], q[1], q[2], q[3]);
  if (!(n > 0)) {
    return [0, 0, 0, 1];
  }
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

export function rotateByQuat(v, q) {
  const [x, y, z] = v;
  const [qx, qy, qz, qw] = q;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return [
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  ];
}

/**
 * World reconstruction: origin-relative position + R(scale * (offset + localPoint)).
 * `localNorm` is in [-0.5,+0.5] of each extent axis.
 */
export function actorWorldPoint(pose, actorLocalM) {
  const scale = [pose[7], pose[8], pose[9]];
  const scaled = [actorLocalM[0] * scale[0], actorLocalM[1] * scale[1], actorLocalM[2] * scale[2]];
  const rotated = rotateByQuat(scaled, normalizeQuat([pose[3], pose[4], pose[5], pose[6]]));
  return [pose[0] + rotated[0], pose[1] + rotated[1], pose[2] + rotated[2]];
}

export function occupantWorldPoint(pose, localNorm) {
  const offset = [pose[13], pose[14], pose[15]];
  const extent = [pose[10], pose[11], pose[12]];
  const local = [
    offset[0] + localNorm[0] * extent[0],
    offset[1] + localNorm[1] * extent[1],
    offset[2] + localNorm[2] * extent[2],
  ];
  return actorWorldPoint(pose, local);
}

/** Spatial behavior comes only from decoded source fields, never the visual recipe. */
export function classifySpatialOccupant(occupant, pose) {
  const transform = poseKnown(occupant);
  if (transform.unknownTransform) {
    return { kind: "origin", aabb: null };
  }
  if (occupant.recordKind === "path" && occupant.pathState === "linear") {
    return { kind: "path", aabb: null };
  }
  if (occupant.sizeKind === "unknown" || occupant.pathState === "unavailable" || !(occupant.poseFlags & 4)) {
    return { kind: "origin", aabb: null };
  }
  return { kind: "volume", aabb: occupantAabb(pose) };
}

export function occupantAabb(pose) {
  const corners = [];
  for (const x of [-0.5, 0.5]) {
    for (const y of [-0.5, 0.5]) {
      for (const z of [-0.5, 0.5]) {
        corners.push(occupantWorldPoint(pose, [x, y, z]));
      }
    }
  }
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  corners.forEach((p) => {
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p[i]);
      max[i] = Math.max(max[i], p[i]);
    }
  });
  return { min, max };
}

export const LEGEND_TEXT =
  "Simplified observation — not collision or connection validation. Named boxes are approximate; reserves are not shells; uncertain markers show locations only. Belt arrows show transport direction, even when idle.";

export function visualLegendEntries() {
  return [
    { visual: "named-form", structure: "solid grid-piece edges", label: "Named grid slab / ramp-box" },
    { visual: "named-box", structure: "solid approximate box", label: "Named box, form coverage pending" },
    { visual: "reserve-cue", structure: "open wire volume plus inner cue", label: "Reserve + schematic cue" },
    { visual: "reserve", structure: "occupancy box", label: "Neutral reserve, form coverage pending" },
    { visual: "uncertain-marker", structure: "screen-space cross/diamond", label: "Uncertain location marker" },
    { visual: "static-path", structure: "saved trace / Mk.1–6 belt profile / contact marker", label: "Clipped paths" },
  ];
}
