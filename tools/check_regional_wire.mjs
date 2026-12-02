#!/usr/bin/env node
// HEC-03/09: import the production decoder and form registry. This runner
// packs reference frames; it is not a second decoder oracle.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VECTOR_PATH = join(ROOT, "rust_parser", "core", "tests", "fixtures", "regional-scene-v1-vectors.json");
const CODEC_URL = pathToFileURL(join(ROOT, "map", "static", "map", "regional_codec.js")).href;
const FORMS_URL = pathToFileURL(join(ROOT, "map", "static", "map", "regional_forms.js")).href;
const SCENE_URL = pathToFileURL(join(ROOT, "map", "static", "map", "regional_scene.js")).href;

const { decodeRegionalScene } = await import(CODEC_URL);
const forms = await import(FORMS_URL);
const { occupantPaddedZ } = await import(SCENE_URL);

let failed = 0;
function check(name, ok, detail) {
  if (ok) {
    console.log("  PASS  " + name);
  } else {
    failed++;
    console.log("  FAIL  " + name + (detail ? "  -- " + detail : ""));
  }
}

function align8(n) {
  return (n + 7) & ~7;
}

function compact(value) {
  return JSON.stringify(value);
}

function putU32(buf, offset, value) {
  buf.writeUInt32LE(value >>> 0, offset);
}

function putF64(buf, offset, value) {
  buf.writeDoubleLE(value, offset);
}

function putF32(buf, offset, value) {
  buf.writeFloatLE(value, offset);
}

function packVector(vector) {
  const meta = vector.metadata;
  const n = vector.poses.length;
  const f = vector.fragments.length;
  const v = vector.vertices.length;
  const metadata = Buffer.from(compact(meta), "utf8");
  const po = align8(128 + metadata.length);
  const fo = align8(po + n * 64);
  const vo = align8(fo + f * 16);
  const vf = align8(vo + v * 36);
  const total = align8(vf + v * 4);
  const frame = Buffer.alloc(total);
  frame.write("SMREG3D\0", 0, 8, "latin1");
  putU32(frame, 8, 1);
  putU32(frame, 12, 128);
  putU32(frame, 16, total);
  putU32(frame, 20, metadata.length);
  putU32(frame, 24, n);
  putU32(frame, 28, f);
  putU32(frame, 32, v);
  putU32(frame, 36, 0);
  putF64(frame, 40, vector.originM[0]);
  putF64(frame, 48, vector.originM[1]);
  putF64(frame, 56, vector.originM[2]);
  const bounds = meta.effectiveBoundsM;
  const nums = bounds ? bounds.min.concat(bounds.max) : [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 6; i++) {
    putF64(frame, 64 + i * 8, nums[i]);
  }
  putU32(frame, 112, po);
  putU32(frame, 116, fo);
  putU32(frame, 120, vo);
  putU32(frame, 124, vf);
  metadata.copy(frame, 128);
  vector.poses.forEach((row, i) => {
    row.forEach((value, k) => putF32(frame, po + i * 64 + k * 4, value));
  });
  vector.fragments.forEach((row, i) => {
    row.forEach((value, k) => putU32(frame, fo + i * 16 + k * 4, value));
  });
  vector.vertices.forEach((row, i) => {
    row.forEach((value, k) => putF32(frame, vo + i * 36 + k * 4, value));
  });
  vector.vertexFlags.forEach((flags, i) => putU32(frame, vf + i * 4, flags));
  return frame;
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function codeOf(run) {
  try {
    run();
    return { ok: true };
  } catch (error) {
    return { ok: false, code: error && error.code, name: error && error.name, message: error && error.message };
  }
}

const document = JSON.parse(readFileSync(VECTOR_PATH, "utf8"));
check("vector file schema", document.schemaVersion === 1 && document.vectors.length === 6);

for (const vector of document.vectors) {
  const frame = packVector(vector);
  check(
    "golden pack " + vector.name,
    sha256(frame) === vector.expected.frameSha256,
    sha256(frame),
  );
  const decoded = decodeRegionalScene(new Uint8Array(frame), vector.request.requestId);
  check("decode requestId " + vector.name, decoded.requestId === vector.metadata.requestId);
  check("decode N " + vector.name, decoded.occupants.length === vector.metadata.admissionCount);
  check("decode emptyReason " + vector.name, decoded.emptyReason === vector.metadata.emptyReason);
  if (vector.metadata.occupants.length) {
    const first = decoded.occupants[0];
    const expect = vector.metadata.occupants[0];
    check(
      "decode occupant " + vector.name,
      first.id === expect.id
        && first.sizeKind === expect.sizeKind
        && first.poseFlags === expect.poseFlags
        && JSON.stringify(first.uncertainty) === JSON.stringify(expect.uncertainty)
        && JSON.stringify(first.topTransform) === JSON.stringify(expect.topTransform)
        && JSON.stringify(first.heightM) === JSON.stringify(expect.heightM),
    );
    const pose = Array.from(decoded.poses.subarray(0, 16));
    const match = pose.every((value, i) => Math.abs(value - vector.poses[0][i]) < 1e-6);
    check("decode pose " + vector.name, match);
  }
  if (vector.name === "unicode-reserve") {
    check("unicode label", decoded.types[0].label === "Dépôt");
    check("unicode id", decoded.occupants[0].id === "Factory:Dépot_1");
  }
  if (vector.name === "two-fragments-real-and-absent-tangents") {
    check("fragment count", decoded.counts.fragments === 2 && decoded.counts.vertices === 4);
    check("generated flag", decoded.vertexFlags[0] === 4);
    check("arrive tangent flag", decoded.vertexFlags[1] === 1);
  }
  if (vector.name === "zero-z-slab-point-contact") {
    check("point contact", decoded.counts.fragments === 1 && decoded.fragments[2] === 1);
  }
}

const named = document.vectors.find((v) => v.name === "named-box-offset");
const namedFrame = packVector(named);

function expectFail(name, bytes, expectedId, code) {
  const result = codeOf(() => decodeRegionalScene(bytes, expectedId || named.request.requestId));
  check(name, !result.ok && result.code === code, JSON.stringify(result));
}

{
  const bad = Buffer.from(namedFrame);
  bad[0] = 0x58;
  expectFail("reject magic", new Uint8Array(bad), named.request.requestId, "INVALID_FRAME");
}
{
  const bad = Buffer.from(namedFrame);
  putU32(bad, 8, 2);
  expectFail("reject version", new Uint8Array(bad), named.request.requestId, "UNSUPPORTED_SCHEMA");
}
{
  const bad = Buffer.from(namedFrame);
  putU32(bad, 112, named.expected.offsets[0] + 8);
  expectFail("reject offset", new Uint8Array(bad), named.request.requestId, "INVALID_FRAME");
}
{
  const bad = Buffer.from(namedFrame);
  bad[128 + named.expected.metadataBytes] = 1;
  expectFail("reject padding", new Uint8Array(bad), named.request.requestId, "INVALID_FRAME");
}
{
  const bad = Buffer.from(namedFrame);
  const nan = Buffer.alloc(4);
  nan.writeFloatLE(Number.NaN, 0);
  nan.copy(bad, named.expected.offsets[0]);
  expectFail("reject nonfinite", new Uint8Array(bad), named.request.requestId, "INVALID_FRAME");
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  meta.occupants[0].poseFlags = 16;
  const forged = Object.assign({}, named, { metadata: meta });
  expectFail("reject flags", new Uint8Array(packVector(forged)), named.request.requestId, "INVALID_FRAME");
}
{
  const json = compact(named.metadata);
  const dup = json.replace('"requestId":"regional:box"', '"requestId":"regional:box","requestId":"regional:box"');
  const metadata = Buffer.from(dup, "utf8");
  const po = align8(128 + metadata.length);
  const total = align8(po + 64);
  const frame = Buffer.alloc(total);
  namedFrame.copy(frame, 0, 0, 128);
  putU32(frame, 16, total);
  putU32(frame, 20, metadata.length);
  putU32(frame, 112, po);
  putU32(frame, 116, po + 64);
  putU32(frame, 120, po + 64);
  putU32(frame, 124, po + 64);
  metadata.copy(frame, 128);
  namedFrame.copy(frame, po, named.expected.offsets[0], named.expected.offsets[0] + 64);
  expectFail("reject duplicate keys", new Uint8Array(frame), named.request.requestId, "INVALID_FRAME");
}
{
  const bad = Buffer.from(namedFrame);
  bad[130] = 0x80;
  expectFail("reject utf-8", new Uint8Array(bad), named.request.requestId, "INVALID_FRAME");
}
{
  const forged = Object.assign({}, document.vectors.find((v) => v.name === "two-fragments-real-and-absent-tangents"));
  forged.fragments = [[1, 0, 2, 0], [1, 2, 2, 0]];
  expectFail(
    "reject fragment link",
    new Uint8Array(packVector(forged)),
    forged.request.requestId,
    "INVALID_FRAME",
  );
}
{
  const extra = Buffer.concat([namedFrame, Buffer.from([0])]);
  expectFail("reject trailing bytes", new Uint8Array(extra), named.request.requestId, "INVALID_FRAME");
}

function occupantRow(id) {
  return {
    id,
    typeIndex: 0,
    sourceKind: "actor",
    recordKind: "occupant",
    sizeKind: "named-box",
    poseFlags: 7,
    pathState: "not-path",
    uncertainty: [],
    topTransform: null,
    heightM: null,
  };
}

function capFrame(count) {
  const occupants = [];
  const poses = [];
  for (let i = 0; i < count; i++) {
    occupants.push(occupantRow("Cap:" + i));
    poses.push([-7, -6, -7, 0, 0, 0, 1, 1, 1, 1, 8, 8, 4, 0, 0, 0]);
  }
  return packVector({
    request: named.request,
    originM: [8, 8, 10],
    metadata: {
      requestId: "regional:box",
      admissionCount: count,
      effectiveBoundsM: { min: [0, 0, 0], max: [16, 16, 20] },
      emptyReason: null,
      types: [{ typePath: "/Fixture/Build_Box.Build_Box_C", label: "Box", category: "Foundation", subcategory: "Floors" }],
      occupants,
    },
    poses,
    fragments: [],
    vertices: [],
    vertexFlags: [],
  });
}

{
  const decoded = decodeRegionalScene(new Uint8Array(capFrame(8000)), "regional:box");
  check("accept N=8000", decoded.occupants.length === 8000);
}
{
  const result = codeOf(() => decodeRegionalScene(new Uint8Array(capFrame(8001)), "regional:box"));
  check("reject N=8001", !result.ok && result.code === "INVALID_FRAME", JSON.stringify(result));
}

const required = {
  Build_Foundation_8x1_01_C: "foundation-ficsit-1m",
  Build_Foundation_8x2_01_C: "foundation-ficsit-2m",
  Build_Foundation_8x4_01_C: "foundation-ficsit-4m",
  // 2026-11-30 pack: these ramps left the grid-ramp-reserve fallback for
  // authored wedge studies (ramps.js).
  Build_Ramp_8x4_01_C: "ramp-ficsit-4m",
  Build_Ramp_8x4_Inverted_01_C: "ramp-inverted-ficsit-4m",
  Build_Wall_8x4_01_C: "wall-panel",
  Build_Wall_8x4_02_C: "wall-panel",
  Build_PillarMiddle_C: "pillar-big-metal",
  Build_SmelterMk1_C: "smelter-cue",
  Build_ConstructorMk1_C: "constructor-cue",
  Build_StorageContainerMk1_C: "storage-cue",
  Build_StorageContainerMk2_C: "storage-cue-mk2",
};
for (const [cls, recipe] of Object.entries(required)) {
  check("registry " + cls, forms.recipeIdForClass("/Game/FactoryGame/Buildable/." + cls) === recipe);
}
check(
  "no substring match",
  forms.recipeIdForClass("/Game/FactoryGame/Buildable/Build_Foundation_8x1_01_C_Mod") === null,
);
{
  const pole = forms.classifyOccupant(
    occupant({sizeKind: "clearance-reserve", poseFlags: 7}),
    typeRow("/X.Build_PowerPoleMk1_C"),
  );
  check("power pole uses registered authored model",
    pole.visual === "reserve-cue" && pole.recipeId === "power-pole-mk1");
}

function occupant(partial) {
  return Object.assign({
    id: "x",
    typeIndex: 0,
    sourceKind: "actor",
    recordKind: "occupant",
    sizeKind: "named-box",
    poseFlags: 15,
    pathState: "not-path",
    uncertainty: [],
    topTransform: null,
    heightM: null,
  }, partial);
}

function typeRow(path, category) {
  return { typePath: path, label: "L", category: category || "Production", subcategory: null };
}

check(
  "override scale",
  forms.classifyOccupant(
    occupant({ poseFlags: 13, uncertainty: ["scale-unknown"] }),
    typeRow("/X.Build_SmelterMk1_C"),
  ).visual === "uncertain-marker",
);
check(
  "override orientation",
  forms.classifyOccupant(
    occupant({ poseFlags: 14, uncertainty: ["orientation-unknown"] }),
    typeRow("/X.Build_ConstructorMk1_C"),
  ).visual === "uncertain-marker",
);
check(
  "usable path",
  forms.classifyOccupant(
    occupant({ recordKind: "path", sizeKind: "unknown", poseFlags: 3, pathState: "linear" }),
    typeRow("/X.Build_ConveyorBeltMk1_C", "Logistics"),
  ).visual === "static-path",
);
check(
  "size unknown",
  forms.classifyOccupant(
    occupant({ sizeKind: "unknown", poseFlags: 3, uncertainty: ["size-unknown"] }),
    typeRow("/X.Build_SmelterMk1_C"),
  ).visual === "uncertain-marker",
);
{
  const smelter = forms.classifyOccupant(
    occupant({ sizeKind: "clearance-reserve", poseFlags: 7 }),
    typeRow("/X.Build_SmelterMk1_C"),
  );
  check("smelter envelope+cue", smelter.visual === "reserve-cue" && smelter.envelope && smelter.cue);
  check("smelter sizeKind unchanged", smelter.sizeKind === "clearance-reserve");
}
{
  const unlisted = forms.classifyOccupant(
    occupant({ sizeKind: "clearance-reserve", poseFlags: 7 }),
    typeRow("/X.Build_GeneratorNuclear_C"),
  );
  check("unlisted reserve pending", unlisted.visual === "reserve" && unlisted.envelope && unlisted.label.indexOf("pending") >= 0);
  const pendingParts = forms.recipeParts("reserve-pending");
  check(
    "unlisted reserve occupancy solid",
    pendingParts.some((p) => p.name === "slab" && p.kind === "solid")
      && pendingParts.some((p) => p.name === "envelope" && p.kind === "wire"),
  );
}
{
  const pending = forms.classifyOccupant(
    occupant({ sizeKind: "named-box", poseFlags: 7 }),
    typeRow("/X.Build_Foundation_8x1_02_C"),
  );
  check("unlisted named box pending", pending.visual === "named-box" && pending.label.indexOf("pending") >= 0);
}

{
  const pose = [-7, -6, -7, 0, 0, 0, 1, 1, 1, 1, 8, 8, 4, 0, 0, 2];
  const centre = forms.occupantWorldPoint(pose, [0, 0, 0]);
  check("offset centre", Math.abs(centre[2] - (-7 + 2)) < 1e-6, JSON.stringify(centre));
  const flipped = pose.slice();
  flipped[7] = -1;
  const a = forms.occupantWorldPoint(pose, [0.5, 0, 0]);
  const b = forms.occupantWorldPoint(flipped, [0.5, 0, 0]);
  check("negative scale flips", Math.abs(a[0] - (-7 + 4)) < 1e-5 && Math.abs(b[0] - (-7 - 4)) < 1e-5, JSON.stringify({ a, b }));
}

// The catalogue changes silhouettes, not size authority or unknown-pose policy.
const { BUILDABLE_MODELS } = await import(new URL('../map/static/map/regional_models/registry.js', import.meta.url));
for (const model of BUILDABLE_MODELS) {
  if (model.needsTopTransform || model.needsHeight || Number.isInteger(model.extendAxis)) {
    continue;
  }
  const parts = forms.recipeParts(model.id);
  const solids = parts.filter(p => p.kind === 'solid');
  check('authored solids '+model.id, solids.length > 0 && solids.every(p => p.color && p.positions.length >= 9 && p.positions.length % 9 === 0));
  check('material batching '+model.id, new Set(solids.map(p => p.color)).size === solids.length);
  const reserveParts = parts.filter(p => p.space === 'reserve');
  const modelParts = parts.filter(p => p.space === 'model');
  check('independent reserve remains drawable '+model.id,
    reserveParts.some(p => p.name === 'envelope' && p.kind === 'wire'));
  check('reserve geometry remains normalized '+model.id,
    reserveParts.every(p => p.positions.every(v => Number.isFinite(v) && Math.abs(v) <= .5 + 1e-7)));
  check('authored geometry has actor-local metres '+model.id,
    modelParts.length > 0 && modelParts.every(p => p.positions.every(Number.isFinite)));
  for (const cls of model.classes) {
    check('catalogue class '+cls, forms.recipeIdForClass('/X.'+cls) === model.id);
    const row = typeRow('/X.'+cls);
    const sizeKind = model.sizeKind || 'clearance-reserve';
    const classified = forms.classifyOccupant(occupant({sizeKind, poseFlags:7}), row);
    check('retains size authority '+cls, classified.recipeId === model.id && classified.sizeKind === sizeKind);
    check('unknown scale stays marker '+cls,
      forms.classifyOccupant(occupant({sizeKind, poseFlags:5, uncertainty:['scale-unknown']}), row).visual === 'uncertain-marker');
    check('no guessed variant '+cls, forms.recipeIdForClass('/X.'+cls+'_Mod') === null);
  }
}
check('glass remains translucent', forms.recipeParts('window-cue').some(p => p.kind === 'solid' && p.opacity < .5));
// wall-panel es panel macizo naranja v27 (2026-12-02, lista aprobada):
// se pierde el bastidor ámbar anterior a propósito.
check('FICSIT wall is solid orange panel (v27)',
  forms.recipeParts('wall-panel').some(p => p.name === 'model-orange')
    && !forms.recipeParts('wall-panel').some(p => p.name === 'model-amber'));
check('industrial container keeps its own form', forms.recipeIdForClass('/X.Build_StorageContainerMk2_C') !== forms.recipeIdForClass('/X.Build_StorageContainerMk1_C'));
check('unmodeled window pattern keeps fallback', forms.recipeIdForClass('/X.Build_Wall_Window_8x4_06_C') === null);

// Extensible beams/poles: procedural only from a saved length, not a
// class-reference reserve. No silent 1–40 / 1–9 / 1–7 clamp.
{
  const poseWithExtent = (x) => { const p = new Array(16).fill(0); p[10] = x; p[11] = .8; p[12] = 1; return p; };
  const modelSpan = (parts, axis) => {
    const v = parts.filter((part) => part.space === 'model')
      .flatMap((part) => Array.from(part.positions).filter((_, i) => i % 3 === axis));
    return Math.max(...v) - Math.min(...v);
  };
  const modelRange = (parts, axis) => {
    const v = parts.filter((part) => part.space === 'model')
      .flatMap((part) => Array.from(part.positions).filter((_, i) => i % 3 === axis));
    return { min: Math.min(...v), max: Math.max(...v) };
  };
  for (const model of BUILDABLE_MODELS) {
    if (!Number.isInteger(model.extendAxis)) continue;
    check('extensible static recipe is envelope only ' + model.id,
      forms.recipeParts(model.id).every((p) => p.space === 'reserve'));
  }
  for (const len of [1, 4, 12.3, 40, 50]) {
    const { parts, variant } = forms.recipePartsForPose('beam-metal', poseWithExtent(len));
    check('beam extends procedurally to ' + len + ' m',
      variant === 'L' + len.toFixed(2)
        && Math.abs(modelSpan(parts, 0) - len) < 1e-6
        && Math.abs(modelSpan(parts, 1) - .8) < 1e-6
        && Math.abs(modelSpan(parts, 2) - 1) < 1e-6);
  }
  check('beam without extent keeps envelope', forms.recipePartsForPose('beam-metal', poseWithExtent(0)).variant === '');
  check('non-extensible recipe never varies', forms.recipePartsForPose('smelter-cue', poseWithExtent(30)).variant === '');
  const classBeam = forms.recipePartsForPose(
    'beam-metal',
    poseWithExtent(8),
    occupant({ sizeKind: 'clearance-reserve', poseFlags: 7, uncertainty: ['class-reserve-length'] }),
  );
  check('class-reserve-length beam is envelope only',
    classBeam.variant === '' && classBeam.parts.every((p) => p.space === 'reserve'));
  const beamRow = typeRow('/X.Build_Beam_C');
  const classBeamVisual = forms.classifyOccupant(
    occupant({ sizeKind: 'clearance-reserve', poseFlags: 7, uncertainty: ['class-reserve-length'] }),
    beamRow,
  );
  check('class-reserve-length beam keeps reserve without cue',
    classBeamVisual.visual === 'reserve' && classBeamVisual.envelope && !classBeamVisual.cue);
  check('saved beam still uses reserve-cue',
    forms.classifyOccupant(occupant({ sizeKind: 'clearance-reserve', poseFlags: 7 }), beamRow).visual === 'reserve-cue');

  const posePole = (h) => { const p = new Array(16).fill(0); p[10] = 2; p[11] = 1; p[12] = h; return p; };
  const poleLayout = await import(new URL('../map/static/map/regional_models/pipeSupport.js', import.meta.url));
  for (const id of ['pipeline-support', 'conveyor-pole']) {
    const def = BUILDABLE_MODELS.find((m) => m.id === id);
    check(id + ' extendAxis is Z', def && def.extendAxis === 2);
    const short = forms.recipePartsForPose(id, posePole(1.0));
    const tall = forms.recipePartsForPose(id, posePole(7.0));
    check(id + ' variant follows pose Z',
      short.variant === 'L1.00' && tall.variant === 'L7.00');
    check(id + ' taller saved height grows model Z',
      modelSpan(tall.parts, 2) > modelSpan(short.parts, 2) + 4);
    const unknown = forms.recipePartsForPose(
      id,
      posePole(1.0),
      occupant({ sizeKind: 'clearance-reserve', poseFlags: 7, uncertainty: ['class-reserve-length'] }),
    );
    check(id + ' class-reserve-length is envelope only',
      unknown.variant === '' && unknown.parts.every((p) => p.space === 'reserve'));
  }

  const pipe175 = poleLayout.pipelineSupportLayout(1.75);
  check('pipeline support 1.75 m does not invert shaft',
    pipe175.poleTop >= 0 && pipe175.H === 1.75 && pipe175.headD === 1.75);
  const pipe15 = poleLayout.pipelineSupportLayout(15);
  check('pipeline support 15 m is not clamped to 9 m',
    pipe15.H === 15 && pipe15.poleTop === 13);
  const drawn175 = forms.recipePartsForPose('pipeline-support', posePole(1.75));
  const z175 = modelRange(drawn175.parts, 2);
  check('pipeline support 1.75 m stays above the floor', z175.min >= -1e-3);
  check('pipeline support 1.75 m matches saved height',
    drawn175.variant === 'L1.75' && Math.abs((z175.max - z175.min) - 1.75) < 0.05);
  const drawn15 = forms.recipePartsForPose('pipeline-support', posePole(15));
  const z15 = modelRange(drawn15.parts, 2);
  check('pipeline support 15 m matches saved height',
    drawn15.variant === 'L15.00' && Math.abs((z15.max - z15.min) - 15) < 0.05 && z15.min >= -1e-3);

  const convLayout = poleLayout.conveyorPoleLayout(1.75);
  check('conveyor pole 1.75 m is not clamped to 1 m', convLayout.H === 1.75 && convLayout.dz === 0.75);
  const convDrawn = forms.recipePartsForPose('conveyor-pole', posePole(1.75));
  const cz = modelRange(convDrawn.parts, 2);
  check('conveyor pole 1.75 m stays above the floor', cz.min >= -1e-3);
  check('conveyor pole 1.75 m matches saved height',
    convDrawn.variant === 'L1.75' && Math.abs((cz.max - cz.min) - 1.75) < 0.08);
  const convTall = poleLayout.conveyorPoleLayout(12);
  check('conveyor pole 12 m is not clamped to 7 m', convTall.H === 12 && convTall.dz === 11);

  for (const h of [2, 2.05]) {
    const drawn = forms.recipePartsForPose('pipeline-support', posePole(h));
    const z = modelRange(drawn.parts, 2);
    check('pipeline support ' + h + ' m stays in [0, H]',
      z.min >= -1e-3 && z.max <= h + 0.05);
    check('pipeline support ' + h + ' m matches saved height',
      drawn.variant === 'L' + h.toFixed(2) && Math.abs((z.max - z.min) - h) < 0.05);
  }

  const beam12 = modelRange(forms.recipePartsForPose('beam-metal', poseWithExtent(12)).parts, 0);
  check('12 m beam starts at actor X=0', beam12.min >= -1e-3 && beam12.min < 0.05);
  check('12 m beam ends at actor X=length', Math.abs(beam12.max - 12) < 0.05);
  const beam8 = modelRange(forms.recipePartsForPose('beam-metal', poseWithExtent(8)).parts, 0);
  check('8 m beam is 0..L not centred', beam8.min >= -1e-3 && Math.abs(beam8.max - 8) < 0.05);

  for (const [id, len] of [
    ['beam-shelf', 0.05],
    ['beam-painted', 0.05],
    ['beam-h', 0.05],
    ['beam-cross', 0.02],
    ['beam-concrete-round', 0.05],
    ['beam-braided', 0.02],
    ['beam-braided-cluster', 0.02],
  ]) {
    const tiny = forms.recipePartsForPose(id, poseWithExtent(len));
    check(id + ' rejects degenerate ' + len + ' m length',
      tiny.variant === '' && tiny.parts.every((p) => p.space === 'reserve'));
  }
  const shortVisual = forms.classifyOccupant(
    occupant({ sizeKind: 'clearance-reserve', poseFlags: 7 }),
    typeRow('/X.Build_Beam_Shelf_C'),
    poseWithExtent(0.05),
  );
  check('degenerate shelf keeps reserve without cue',
    shortVisual.visual === 'reserve' && shortVisual.envelope && !shortVisual.cue);

  forms.clearExtensibleCache();
  check('clearExtensibleCache empties', forms.extensibleCacheSize() === 0);
  for (let i = 0; i < forms.EXTENSIBLE_CACHE_LIMIT + 12; i++) {
    forms.recipePartsForPose('beam-metal', poseWithExtent(1 + i * 0.01));
  }
  check('extensible cache stays bounded',
    forms.extensibleCacheSize() > 0 && forms.extensibleCacheSize() <= forms.EXTENSIBLE_CACHE_LIMIT);
  forms.clearExtensibleCache();
  check('cache clear after fill', forms.extensibleCacheSize() === 0);
}

const { regionalBeltParts } = await import(new URL('../map/static/map/regional_models/belt.js', import.meta.url));
const beltParts = regionalBeltParts([[12,-5,3],[12,2,3],[8,6,5]]);
check('belt follows saved endpoints', beltParts.length > 0 && beltParts.every(p => Array.from(p.positions).every(Number.isFinite)));
const bed = beltParts.find(p => p.key === 'black').positions;
const beltZ = Array.from(bed).filter((v,i) => i % 3 === 2);
check('belt is Z-up with saved elevation', Math.abs(Math.min(...beltZ)-3) < 1e-6 && Math.abs(Math.max(...beltZ)-5) < 1e-6);
check('belt has width across route', Math.abs(bed[0]-12) > .5 && Math.abs(bed[1]+5) < 1e-6);
check('point contact creates no invented belt surface', regionalBeltParts([[1,2,3]]).length === 0);
for (const [label,points] of [
  ['short',[[0,0,0],[0,2,0]]],
  ['long',[[0,0,0],[0,200,0]]],
  ['steep',[[10,20,-10],[10,21,80]]],
  ['tight turn',[[0,0,0],[0,5,0],[.1,0,3]]],
  ['repeated point',[[0,0,0],[0,0,0],[0,5,0]]],
]) {
  const parts = regionalBeltParts(points);
  const lo = [0,1,2].map(k => Math.min(...points.map(p => p[k])));
  const hi = [0,1,2].map(k => Math.max(...points.map(p => p[k])));
  check('belt bounded around saved route '+label, parts.every(p => Array.from(p.positions).every((v,i) =>
    Number.isFinite(v) && v >= lo[i%3]-(i%3===2 ? .261 : .851) && v <= hi[i%3]+(i%3===2 ? .131 : .851))));
  if (label === 'short' || label === 'long') {
    const bed = parts.find(p => p.key === 'black').positions;
    const y = Array.from(bed).filter((v,i) => i%3===1);
    check('belt length comes from save '+label, Math.abs(Math.max(...y)-Math.min(...y)-hi[1]) < 1e-5);
  }
}

for (const height of [1,2,4]) {
  const recipeId = 'foundation-ficsit-'+height+'m';
  const parts = forms.recipeParts(recipeId).filter(p => p.space === 'model');
  const z = parts.flatMap(p => p.positions.filter((v,i) => i%3===2));
  check('foundation authored thickness '+height+'m',
    z.length > 0 && Math.abs(Math.max(...z)-Math.min(...z)-height) < 1e-6);
}
{
  const ficsit = forms.recipeParts('foundation-ficsit-1m').map(p => p.name);
  const concrete = forms.recipeParts('foundation-concrete-1m').map(p => p.name);
  check('FICSIT foundation reads as framed corrugated module',
    ficsit.includes('model-rib') && ficsit.includes('model-steel') && ficsit.includes('model-silver'));
  check('FICSIT and concrete foundation finishes differ',
    ficsit.join('|') !== concrete.join('|') && !ficsit.includes('model-concrete')
      && concrete.includes('model-concrete'));
}

{
  const reservePose = [20,30,40,0,0,0,1,1,1,1,8,8,4,0,0,2];
  const resizedReserve = reservePose.slice();
  resizedReserve[10] = 20;
  resizedReserve[12] = 12;
  resizedReserve[13] = 7;
  const modelPoint = [0,0,8];
  const modelA = forms.actorWorldPoint(reservePose, modelPoint);
  const modelB = forms.actorWorldPoint(resizedReserve, modelPoint);
  const reserveA = forms.occupantWorldPoint(reservePose, [0,0,.5]);
  const reserveB = forms.occupantWorldPoint(resizedReserve, [0,0,.5]);
  check('model transform ignores reserve extent and offset',
    JSON.stringify(modelA) === JSON.stringify(modelB) && JSON.stringify(reserveA) !== JSON.stringify(reserveB));
}

{
  const pose = new Float32Array([0,0,0,0,0,0,1,1,1,1,4,6,8,0,0,0]);
  const source = occupant({sizeKind:'clearance-reserve', poseFlags:7});
  const spatial = forms.classifySpatialOccupant(source, pose);
  check('spatial classification uses decoded volume', spatial.kind === 'volume' && !!spatial.aabb);
  const unknown = forms.classifySpatialOccupant(occupant({sizeKind:'unknown', poseFlags:3}), pose);
  check('unknown volume keeps origin fallback', unknown.kind === 'origin' && unknown.aabb === null);
  const path = forms.classifySpatialOccupant(occupant({recordKind:'path', sizeKind:'unknown', poseFlags:3, pathState:'linear'}), pose);
  check('linear path keeps path spatial rule', path.kind === 'path' && path.aabb === null);

  const domainModel = (typePath) => ({
    occupants:[source], types:[typeRow(typePath)], poses:pose,
  });
  const domainA = occupantPaddedZ(domainModel('/X.Build_SmelterMk1_C'));
  const domainB = occupantPaddedZ(domainModel('/X.Build_UnlistedReserve_C'));
  check('visual mapping cannot alter spatial Z domain', JSON.stringify(domainA) === JSON.stringify(domainB),
    JSON.stringify({domainA,domainB}));
}

{
  const liftRow = typeRow("/X.Build_ConveyorLiftMk1_C", "Logistics");
  const unknownLift = occupant({ sizeKind: "unknown", poseFlags: 3, topTransform: null });
  const classifiedMissing = forms.classifyOccupant(unknownLift, liftRow);
  check("lift without topTransform stays marker",
    classifiedMissing.visual === "uncertain-marker" && classifiedMissing.recipeId === null);
  const top = { translationM: [0, 0, 4], rotation: [0, 0, 0, 1], rotationPresent: false };
  const classified = forms.classifyOccupant(occupant({ sizeKind: "unknown", poseFlags: 3, topTransform: top }), liftRow);
  check("lift with saved topTransform uses lift recipe",
    classified.recipeId === "lift" && classified.visual === "named-form" && classified.envelope === false);
  check("lift class mapping is exact",
    forms.recipeIdForClass("/X.Build_ConveyorLiftMk6_C") === "lift"
      && forms.recipeIdForClass("/X.Build_ConveyorLiftMk7_C") === null);
  const pose = new Float32Array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]);
  const { parts, variant } = forms.recipePartsForPose("lift", pose, { sizeKind: "unknown", topTransform: top });
  const modelZ = parts.filter((p) => p.space === "model")
    .flatMap((p) => Array.from(p.positions).filter((_, i) => i % 3 === 2));
  const span4 = Math.max(...modelZ) - Math.min(...modelZ);
  check("lift height follows saved 4 m translation",
    variant.indexOf("T0.00,0.00,4.00") >= 0 && span4 > 4 && span4 < 8);
  const staticParts = forms.recipeParts("lift");
  check("lift static recipe does not use catalogue specimen",
    staticParts.every((p) => p.space === "reserve"));
  const tall = { translationM: [0, 0, 50], rotation: [0, 0, 0, 1], rotationPresent: false };
  const tallParts = forms.recipePartsForPose("lift", pose, { sizeKind: "unknown", topTransform: tall }).parts;
  const tallZ = tallParts.filter((p) => p.space === "model")
    .flatMap((p) => Array.from(p.positions).filter((_, i) => i % 3 === 2));
  check("lift does not clamp saved height", Math.max(...tallZ) - Math.min(...tallZ) > 45);
  const yawTop = { translationM: [0, 0, 4], rotation: [0, 0, -1, 0], rotationPresent: true };
  const yawed = forms.recipePartsForPose("lift", pose, { sizeKind: "unknown", topTransform: yawTop });
  check("lift yaw comes from saved relative rotation",
    yawed.variant.indexOf("Y3.142") >= 0 || yawed.variant.indexOf("Y-3.142") >= 0);
  const missingGeom = forms.recipePartsForPose("lift", pose, { sizeKind: "unknown", topTransform: null });
  check("missing topTransform does not fabricate lift solids",
    missingGeom.variant === "" && missingGeom.parts.every((p) => p.space === "reserve"));
  const spatialA = forms.classifySpatialOccupant(unknownLift, pose);
  const spatialB = forms.classifySpatialOccupant(
    occupant({ sizeKind: "unknown", poseFlags: 3, topTransform: top }),
    pose,
  );
  check("topTransform cannot change spatial classification",
    spatialA.kind === "origin" && JSON.stringify(spatialA) === JSON.stringify(spatialB));
  const domainLift = occupantPaddedZ({
    occupants: [occupant({ sizeKind: "unknown", poseFlags: 3, topTransform: top })],
    types: [liftRow],
    poses: pose,
  });
  const domainOther = occupantPaddedZ({
    occupants: [occupant({ sizeKind: "unknown", poseFlags: 3, topTransform: null })],
    types: [typeRow("/X.Build_Unlisted_C")],
    poses: pose,
  });
  check("lift visual cannot alter spatial Z domain", JSON.stringify(domainLift) === JSON.stringify(domainOther));
}

{
  const ladderRow = typeRow("/X.Build_Ladder_C", "Organisation");
  const unknownLadder = occupant({ sizeKind: "unknown", poseFlags: 3, heightM: null });
  const classifiedMissing = forms.classifyOccupant(unknownLadder, ladderRow);
  check("ladder without heightM stays marker",
    classifiedMissing.visual === "uncertain-marker" && classifiedMissing.recipeId === null);
  const classified = forms.classifyOccupant(occupant({ sizeKind: "unknown", poseFlags: 3, heightM: 4 }), ladderRow);
  check("ladder with saved height uses ladder recipe",
    classified.recipeId === "ladder" && classified.visual === "named-form" && classified.envelope === false);
  check("ladder class mapping is exact",
    forms.recipeIdForClass("/X.Build_Ladder_C") === "ladder"
      && forms.recipeIdForClass("/X.Build_LadderMk2_C") === null);
  const pose = new Float32Array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]);
  const { parts, variant } = forms.recipePartsForPose("ladder", pose, { sizeKind: "unknown", heightM: 4 });
  const modelZ = parts.filter((p) => p.space === "model")
    .flatMap((p) => Array.from(p.positions).filter((_, i) => i % 3 === 2));
  const span4 = Math.max(...modelZ) - Math.min(...modelZ);
  check("ladder height follows saved 4 m",
    variant === "H4.0" && span4 > 3 && span4 < 6);
  const staticParts = forms.recipeParts("ladder");
  check("ladder static recipe does not use catalogue specimen",
    staticParts.every((p) => p.space === "reserve"));
  const tallParts = forms.recipePartsForPose("ladder", pose, { sizeKind: "unknown", heightM: 20 }).parts;
  const tallZ = tallParts.filter((p) => p.space === "model")
    .flatMap((p) => Array.from(p.positions).filter((_, i) => i % 3 === 2));
  check("ladder does not clamp saved height", Math.max(...tallZ) - Math.min(...tallZ) > 18);
  const missingGeom = forms.recipePartsForPose("ladder", pose, { sizeKind: "unknown", heightM: null });
  check("missing heightM does not fabricate ladder solids",
    missingGeom.variant === "" && missingGeom.parts.every((p) => p.space === "reserve"));
  const spatialA = forms.classifySpatialOccupant(unknownLadder, pose);
  const spatialB = forms.classifySpatialOccupant(
    occupant({ sizeKind: "unknown", poseFlags: 3, heightM: 20 }),
    pose,
  );
  check("heightM cannot change spatial classification",
    spatialA.kind === "origin" && JSON.stringify(spatialA) === JSON.stringify(spatialB));
  const domainLadder = occupantPaddedZ({
    occupants: [occupant({ sizeKind: "unknown", poseFlags: 3, heightM: 20 })],
    types: [ladderRow],
    poses: pose,
  });
  const domainOtherLadder = occupantPaddedZ({
    occupants: [occupant({ sizeKind: "unknown", poseFlags: 3, heightM: null })],
    types: [typeRow("/X.Build_Unlisted_C")],
    poses: pose,
  });
  check("ladder visual cannot alter spatial Z domain", JSON.stringify(domainLadder) === JSON.stringify(domainOtherLadder));

  const { MAX_OBJECT_PRIMITIVES, exceedsObjectGeometryBudget } = forms;
  const { primitiveCount } = await import(new URL('../map/static/map/regional_models/ladder.js', import.meta.url));
  const overHeight = 400;
  check("400 m ladder exceeds per-object primitive budget",
    primitiveCount(overHeight) > MAX_OBJECT_PRIMITIVES
      && exceedsObjectGeometryBudget(BUILDABLE_MODELS.find((m) => m.id === "ladder"), { heightM: overHeight }));
  const hugeOcc = occupant({ sizeKind: "unknown", poseFlags: 3, heightM: overHeight });
  const hugeVisual = forms.classifyOccupant(hugeOcc, ladderRow);
  check("over-budget ladder uses uncertainty marker",
    hugeVisual.visual === "uncertain-marker" && hugeVisual.recipeId === null);
  check("over-budget ladder keeps saved heightM", hugeOcc.heightM === overHeight);
  const hugeParts = forms.recipePartsForPose("ladder", pose, hugeOcc);
  check("over-budget ladder does not emit rungs",
    hugeParts.variant === "" && hugeParts.parts.every((p) => p.space === "reserve"));
  const okHeight = 20;
  check("20 m ladder stays under budget", primitiveCount(okHeight) <= MAX_OBJECT_PRIMITIVES);
}

{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  delete meta.occupants[0].topTransform;
  const forged = Object.assign({}, named, { metadata: meta });
  expectFail("reject missing topTransform", new Uint8Array(packVector(forged)), named.request.requestId, "INVALID_FRAME");
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  meta.occupants[0].topTransform = {
    translationM: [0, 0, 4],
    rotation: [0, 0, 0, 1],
    rotationPresent: false,
    scale3D: [1, 1, 1],
  };
  const forged = Object.assign({}, named, { metadata: meta });
  expectFail("reject extra topTransform keys", new Uint8Array(packVector(forged)), named.request.requestId, "INVALID_FRAME");
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  meta.occupants[0].topTransform = {
    translationM: [0, 0, 4],
    rotation: [0, 0, 0, 1],
    rotationPresent: true,
  };
  const forged = Object.assign({}, named, { metadata: meta });
  const decoded = decodeRegionalScene(new Uint8Array(packVector(forged)), named.request.requestId);
  check("decode present identity rotation",
    decoded.occupants[0].topTransform.rotationPresent === true
      && decoded.occupants[0].topTransform.translationM[2] === 4);
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  meta.occupants[0].topTransform = {
    translationM: [0, 0, 4],
    rotation: [0, 0, 0, 0],
    rotationPresent: true,
  };
  const forged = Object.assign({}, named, { metadata: meta });
  expectFail("reject degenerate topTransform rotation", new Uint8Array(packVector(forged)), named.request.requestId, "INVALID_FRAME");
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  delete meta.occupants[0].heightM;
  const forged = Object.assign({}, named, { metadata: meta });
  expectFail("reject missing heightM", new Uint8Array(packVector(forged)), named.request.requestId, "INVALID_FRAME");
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  meta.occupants[0].heightM = 0;
  const forged = Object.assign({}, named, { metadata: meta });
  expectFail("reject non-positive heightM", new Uint8Array(packVector(forged)), named.request.requestId, "INVALID_FRAME");
}
{
  const meta = JSON.parse(JSON.stringify(named.metadata));
  meta.occupants[0].heightM = 4;
  const forged = Object.assign({}, named, { metadata: meta });
  const decoded = decodeRegionalScene(new Uint8Array(packVector(forged)), named.request.requestId);
  check("decode positive heightM", decoded.occupants[0].heightM === 4);
}

check("legend not color-only", forms.LEGEND_TEXT.indexOf("Named boxes") >= 0);
check("visual states labeled", forms.visualLegendEntries().length >= 6);

console.log("\n" + failed + " check(s) failed");
console.log("Decoder/registry checks are not actual-save geometry acceptance and not a completed viewer.");
process.exit(failed ? 1 : 0);
