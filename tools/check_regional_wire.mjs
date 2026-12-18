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
  const decoded = decodeRegionalScene(new Uint8Array(capFrame(24000)), "regional:box");
  check("accept N=24000", decoded.occupants.length === 24000);
}
{
  const result = codeOf(() => decodeRegionalScene(new Uint8Array(capFrame(24001)), "regional:box"));
  check("reject N=24001", !result.ok && result.code === "INVALID_FRAME", JSON.stringify(result));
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
    typeRow("/X.Build_SpaceElevator_C"),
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
  check('material batching '+model.id, new Set(solids.map(p => p.texture || p.color)).size === solids.length);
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
// wall-panel es panel macizo naranja texturizado (12 triángulos, sin relieves 3D):
// se pierde el bastidor ámbar anterior a propósito.
check('FICSIT wall is lightweight textured orange panel',
  forms.recipeParts('wall-panel').some(p => p.texture === 'wall-ficsit-4m' && p.positions.length === 108)
    && !forms.recipeParts('wall-panel').some(p => p.name === 'model-amber'));
check('Steel and concrete straight walls use 12-triangle textured panels',
  ['wall-straight-4m-steel', 'wall-straight-4m-concrete'].every((id) => {
    const solids = forms.recipeParts(id).filter(p => p.space === 'model');
    return solids.length === 1 && solids[0].positions.length === 108 && solids[0].texture && solids[0].uv;
  }));
check('FICSIT and metal ramps use distinct foundation textures',
  forms.recipeParts('ramp-ficsit-4m').some(p => p.texture === 'foundation-ficsit-top')
    && forms.recipeParts('ramp-metal-4m').some(p => p.texture === 'foundation-metal-top')
    && forms.recipeParts('ramp-asphalt-4m').some(p => p.texture === 'foundation-concrete-side'));
check('Quarter pipes and half-foundations reuse foundation textures with UVs',
  ['quarter-straight-ficsit', 'quarter-inner-grip', 'quarter-outer-asphalt',
    'quarter-extension-inner-polished-2m', 'quarter-extension-outer-concrete-1m', 'half-foundation-ficsit-4m']
    .every((id) => forms.recipeParts(id).filter(p => p.space === 'model')
      .every(p => p.texture && p.uv && p.uv.length * 3 === p.positions.length * 2))
    && forms.recipeParts('quarter-straight-ficsit').some(p => p.texture === 'foundation-ficsit-top')
    && forms.recipeParts('quarter-inner-grip').some(p => p.texture === 'foundation-metal-top')
    && forms.recipeParts('quarter-outer-asphalt').some(p => p.texture === 'foundation-concrete-side')
    && forms.recipeParts('quarter-straight-concretepolished').some(p => p.texture === 'foundation-polished-top'));
check('industrial container keeps its own form', forms.recipeIdForClass('/X.Build_StorageContainerMk2_C') !== forms.recipeIdForClass('/X.Build_StorageContainerMk1_C'));
check('modeled window pattern resolves', forms.recipeIdForClass('/X.Build_Wall_Window_8x4_06_C') !== null);
check('unmodeled class keeps fallback', forms.recipeIdForClass('/X.Build_SpaceElevator_C') === null);

// Actor-local connection planes in metres. Inspect the rendered port material
// so a change to a study or to the axis conversion also exercises the anchor.
for (const [id, material, expectedZ] of [
  ['pipe-cross-cue', 'black', 0], ['pipeline-junction-t', 'black', 0],
  ['pump-cue', 'black', 0], ['pipeline-pump-mk2', 'orange', 0],
  ['pipeline-valve', 'black', 0], ['pipeline-wall-hole', 'black', 0],
  ['pipeline-floor-hole', 'black', 0], ['pipeline-wall-support', 'black', 0],
  ['water-cue', 'black', 2.40], ['buffer-cue', 'black', 1.75],
  ['hypertube-junction', 'silver', 0], ['hypertube-branch', 'silver', 0],
  ['merger-cue', 'black', 0], ['splitter-cue', 'black', 0],
]) {
  const port = forms.recipeParts(id).find(p => p.name === 'model-' + material);
  let low = Infinity, high = -Infinity;
  for (let i = 2; i < port.positions.length; i += 3) {
    // Isolate the four black port panels from the central body and roof.
    if ((id === 'merger-cue' || id === 'splitter-cue')
        && Math.abs(Math.max(Math.abs(port.positions[i-2]), Math.abs(port.positions[i-1])) - 1.34) > .001) continue;
    low = Math.min(low, port.positions[i]);
    high = Math.max(high, port.positions[i]);
  }
  check(id + ' port centre matches local path Z', Math.abs((low + high) / 2 - expectedZ) < 1e-4);
}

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
  for (const id of ['pipeline-support', 'conveyor-pole', 'hypertube-support']) {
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

  // Measure the actual rendered rings, independently of the layout helper.
  for (const h of [.75, 1.75, 2, 2.05, 15]) {
    const drawn = forms.recipePartsForPose('pipeline-support', posePole(h));
    const z = modelRange(drawn.parts, 2);
    const ring = modelRange(drawn.parts.filter(p => p.name === 'model-black'), 2);
    check('pipeline support centres its head on the saved pipe at ' + h + ' m',
      drawn.variant === 'L' + h.toFixed(2) && Math.abs((ring.max + ring.min) / 2 - h) < 1e-4
        && z.min >= -1e-3 && Math.abs(z.max - h - Math.min(1, h)) < 1e-3);
  }

  const convLayout = poleLayout.conveyorPoleLayout(1.75);
  check('conveyor pole 1.75 m is not clamped to 1 m', convLayout.H === 1.75 && convLayout.dz === 0.75);
  const convDrawn = forms.recipePartsForPose('conveyor-pole', posePole(1.75));
  const cz = modelRange(convDrawn.parts, 2);
  check('conveyor pole 1.75 m stays above the floor', cz.min >= -1e-3);
  check('conveyor pole 1.75 m matches saved height',
    convDrawn.variant === 'L1.75' && Math.abs((cz.max - cz.min) - 1.75) < 0.08);
  const convTall = poleLayout.conveyorPoleLayout(12);
  check('conveyor pole 12 m is not clamped to 7 m', convTall.H === 12 && convTall.dz === 11);

  // Hypertube support: saved mHeight reaches the ring centre, so the
  // authored 3 m form is 1.75 m axis + 1 m ring radius at the corpus minimum.
  const hyperDrawn = forms.recipePartsForPose('hypertube-support', posePole(1.75));
  const hz = modelRange(hyperDrawn.parts, 2);
  check('hypertube support 1.75 m tops at ring top',
    hyperDrawn.variant === 'L1.75' && Math.abs(hz.max - 2.75) < 0.08 && hz.min >= -1e-3);

  // Orientation measured in saves: connected centrelines run along actor X
  // for pipe/hypertube supports, so the head depth lies on actor X and the
  // ring diameter spans actor Y (depth-width-height conversion).
  const supDrawn = forms.recipePartsForPose('pipeline-support', posePole(1.75));
  const sx = modelRange(supDrawn.parts, 0);
  const sy = modelRange(supDrawn.parts, 1);
  check('pipeline support depth lies on actor X and head spans actor Y',
    Math.abs((sx.max - sx.min) - 1.0) < 0.15 && Math.abs((sy.max - sy.min) - 2.0) < 0.15);
  const stackDrawn = forms.recipePartsForPose('pipeline-stackable-support', posePole(2));
  const stx = modelRange(stackDrawn.parts, 0);
  const sty = modelRange(stackDrawn.parts, 1);
  check('stackable pipe support spans actor Y with depth on actor X',
    (sty.max - sty.min) > 2.3 && (stx.max - stx.min) < 1.2);

  // Stackable conveyor pole: real saves carry separate actors every exactly
  // 2.00 m (614 stacks in the 50 MB corpus), no saved mHeight, and the belt
  // centreline passes at actor origin +3.00 m along local X. The authored
  // form follows the extracted mesh bounds, not the wiki size.
  {
    const def = BUILDABLE_MODELS.find((m) => m.id === 'conveyor-stackable-pole');
    check('conveyor stackable pole is a static form (no extendAxis)',
      def && !Number.isInteger(def.extendAxis));
    const drawn = forms.recipePartsForPose('conveyor-stackable-pole', posePole(2));
    const spanX = modelRange(drawn.parts, 0);
    const spanY = modelRange(drawn.parts, 1);
    const spanZ = modelRange(drawn.parts, 2);
    check('stackable pole is narrow along the belt (actor X)',
      Math.abs((spanX.max - spanX.min) - 0.86) < 0.02);
    check('stackable pole spans the belt (actor Y)',
      Math.abs((spanY.max - spanY.min) - 2.49) < 0.02);
    check('stackable pole foot sits 0.095 m below actor origin',
      Math.abs(spanZ.min + 0.095) < 0.02);
    check('stackable pole top matches extracted mesh +3.072 m',
      Math.abs(spanZ.max - 3.072) < 0.02);
    const vis = forms.classifyOccupant(
      occupant({ sizeKind: 'clearance-reserve', poseFlags: 7 }),
      typeRow('/X.Build_ConveyorPoleStackable_C', 'Logistics'),
    );
    check('stackable pole occupant draws its authored form',
      vis.visual === 'reserve-cue' && vis.recipeId === 'conveyor-stackable-pole' && vis.cue);
    // BuildITBIIIIIG, relative to (1392,-1064,-7). Both towers face
    // yaw 180°. Check the actual skirts against all three modules, not
    // just the matching level: a higher ladder can block a lower belt.
    const { regionalBeltParts } = await import('../map/static/map/regional_models/belt.js');
    const { Box3, Triangle, Vector3 } = await import('../map/static/map/vendor/three.module.min.js');
    for (const end of [0, 54]) {
      const tower = [];
      for (const base of [0, 2, 4]) for (const part of drawn.parts) {
        if (part.space !== 'model') continue;
        const v = part.positions;
        const point = i => new Vector3(end - v[i], -v[i+1], base + v[i+2]);
        for (let i = 0; i < v.length; i += 9) tower.push(new Triangle(point(i), point(i+3), point(i+6)));
      }
      for (const z of [3, 5, 7]) {
        const belt = new Box3();
        for (const {positions} of regionalBeltParts([[0,0,z],[54,0,z]])) {
          belt.union(new Box3().setFromArray(positions));
        }
        const seat = belt.min.z;
        belt.min.z += .001;
        check(`clear belt passage at ${end} m, level ${z}`, !tower.some(t => belt.intersectsTriangle(t)));
        for (const side of [-1, 1]) {
          const contact = new Box3(new Vector3(end-.4, side*.85-.005, seat-.002),
            new Vector3(end+.4, side*.85+.005, seat+.001));
          check(`skirt ${side} supported at ${end} m, level ${z}`, tower.some(t => contact.intersectsTriangle(t)));
        }
      }
    }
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

const { regionalBeltParts, stackableSeats } = await import(new URL('../map/static/map/regional_models/belt.js', import.meta.url));
const beltSizes = [
  [.891,.182,.096], [.894,.182,.163], [.897,.214,.275],
  [.991,.578,.297], [.989,.578,.425], [.992,.232,.177],
];
for (const [i,[half,depth,height]] of beltSizes.entries()) {
  const tier = i+1;
  const parts = regionalBeltParts([[0,0,3],[1,0,3],[8,0,3]], tier);
  const coords = axis => parts.flatMap(p => Array.from(p.positions).filter((_,j) => j%3 === axis));
  const near = (a,b) => Math.abs(a-b)<1e-5;
  for (const sign of [-1,1]) {
    const slope = [[0,0,0],[4,0,3*sign]];
    const ramp = regionalBeltParts(slope,tier);
    const offsets = ramp.flatMap(({positions:v}) => {
      const normal = [];
      for (let k=0; k<v.length; k+=3) normal.push((4*v[k+2]-3*sign*v[k])/5);
      return normal;
    });
    check('Mk'+tier+' full section normal to grade '+sign,
      near(Math.min(...offsets),-depth) && near(Math.max(...offsets),height));
    const ports = regionalBeltParts([[0,0,0],[2,0,sign],[4,0,2*sign]],tier,[[4,0,0],[4,0,0]]);
    check('Mk'+tier+' level port caps '+sign, ports.every(p => p.positions.every((x,k) =>
      k%3 || near(x,0) || near(x,4) || Math.abs(x-2)<1)));
  }
  check('Mk'+tier+' measured section', near(Math.max(...coords(1)),half) && near(Math.min(...coords(1)),-half)
    && near(Math.min(...coords(2)),3-depth) && near(Math.max(...coords(2)),3+height));
  const tread = parts.find(p => p.key === 'belt-bed-'+tier);
  check('Mk'+tier+' forward UV, four tiles across unequal spans', tread.uv.length === 24 &&
    Array.from(tread.uv).every((v,j) => j%2 || near(v,tread.positions[j/2*3]/2)));
  const seat = stackableSeats({fragments:[0,0,2,0], vertexFlags:[0,4],
    vertices:new Float32Array([0,0,3,0,0,0,0,0,0,8,0,3])}, [{beltTier:tier}]);
  const at = x => ({elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1]});
  check('Mk'+tier+' only adjusts the saved end', seat(at(0)) === depth && seat(at(8)) === undefined);
  const pole = forms.recipePartsForPose('conveyor-stackable-pole', null, null, null, null, seat(at(0)));
  check('Mk'+tier+' supports reach the skirt', pole.parts.some(p => p.space === 'model' &&
    p.positions.some((z,k,v) => k%3 === 2 && near(z,3-depth) && near(Math.abs(v[k-1]),1.05))));
}
const beltParts = regionalBeltParts([[12,-5,3],[12,2,3],[8,6,5]]);
check('belt follows saved endpoints', beltParts.length > 0 && beltParts.every(p => Array.from(p.positions).every(Number.isFinite)));
const bed = beltParts.find(p => p.key === 'belt-bed-1').positions;
const beltZ = Array.from(bed).filter((v,i) => i % 3 === 2);
check('belt is Z-up with saved elevation', Math.abs(Math.min(...beltZ)-3) < 1e-6 && Math.abs(Math.max(...beltZ)-5) < 1e-6);
check('belt has width across route', Math.abs(bed[0]-12) > .5 && Math.abs(bed[1]+5) < 1e-6);
check('point contact creates no invented belt surface', regionalBeltParts([[1,2,3]]).length === 0);
const tinyBed = regionalBeltParts([[1,0,0],[.5,0,0]]).find(p => p.key === 'belt-bed-1');
check('short reverse span keeps the arrow centred along decreasing X',
  tinyBed.positions[3] < tinyBed.positions[0] && tinyBed.uv[0] === .375 && tinyBed.uv[2] === .625);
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
    Number.isFinite(v) && v >= lo[i%3]-(i%3===2 ? .183 : .892) && v <= hi[i%3]+(i%3===2 ? .097 : .892))));
  if (label === 'short' || label === 'long') {
    const bed = parts.find(p => p.key === 'belt-bed-1').positions;
    const y = Array.from(bed).filter((v,i) => i%3===1);
    check('belt length comes from save '+label, Math.abs(Math.max(...y)-Math.min(...y)-hi[1]) < 1e-5);
  }
}

// Foundation actors are centred. On a flat installation belt samples and
// merger/splitter origins sit 1 m above the top face (Z=3 on a 4 m block).
for (const [recipeId, height] of [
  ...[1,2,4].flatMap(h => ['ficsit','asphalt','polished','concrete','metal'].flatMap(finish => [
    [`foundation-${finish}-${h}m`, h],
    [`half-foundation-${finish === 'metal' ? 'grip' : finish}-${h}m`, h],
  ])),
  ['frame-foundation', 4], ['frame-glass-foundation', 1],
]) {
  const parts = forms.recipeParts(recipeId).filter(p => p.space === 'model');
  const z = parts.flatMap(p => p.positions.filter((v,i) => i%3===2));
  check(recipeId + ' centred on saved origin',
    Math.abs(Math.min(...z)+height/2) < 1e-6 && Math.abs(Math.max(...z)-height/2) < 1e-6);
  if (height === 4) {
    check(recipeId + ' leaves 1 m to the saved belt bed', Math.abs(bed[2]-Math.max(...z)-1) < 1e-6);
  }
}
{
  const ficsit = forms.recipeParts('foundation-ficsit-1m').filter(p => p.space === 'model');
  const concrete = forms.recipeParts('foundation-concrete-1m').filter(p => p.space === 'model');
  const asphalt = forms.recipeParts('foundation-asphalt-4m').filter(p => p.space === 'model');
  const ficsitTris = ficsit.reduce((n, p) => n + p.positions.length / 9, 0);
  check('FICSIT foundation uses a lightweight textured prism (12 triangles)',
    ficsitTris === 12
      && ficsit.every(p => p.texture && p.uv && p.uv.length * 3 === p.positions.length * 2)
      && ficsit.some(p => p.texture === 'foundation-ficsit-top')
      && ficsit.some(p => p.texture === 'foundation-ficsit-side-1m'));
  check('FICSIT and concrete foundation finishes differ',
    ficsit.map(p => p.texture).join('|') !== concrete.map(p => p.texture).join('|')
      && concrete.some(p => p.texture === 'foundation-concrete-top'));
  check('Asphalt foundation uses dark top and concrete sides',
    asphalt.some(p => p.texture === 'foundation-asphalt-top')
      && asphalt.some(p => p.texture === 'foundation-concrete-side'));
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
  // Belt tangents point out of each mouth along its own +X. Test actual
  // geometry, not just the yaw string: +Z in study space used to become -Y.
  const liftVariants = new Set(), liftShapes = new Set();
  for (let mk = 1; mk <= 6; mk++) {
    const path = `/X.Build_ConveyorLiftMk${mk}_C`;
    for (const [angle, height] of [[0, 4], [90, -4], [-90, 4], [180, -4]]) {
      const a = angle * Math.PI / 180;
      const transform = { translationM: [0, 0, height], rotationPresent: angle !== 0,
        rotation: [0, 0, Math.sin(a / 2), Math.cos(a / 2)] };
      const drawn = forms.recipePartsForPose('lift', pose,
        { sizeKind: 'unknown', topTransform: transform }, null, path);
      if (!angle) {
        liftVariants.add(drawn.variant);
        liftShapes.add(JSON.stringify(drawn.parts.map(p => p.positions)));
      }
      for (const [z, yaw] of [[0, 0], [height, a]]) {
        let front = -Infinity, back = -Infinity, side = 0;
        for (const { positions: v } of drawn.parts) {
          for (let i = 0; i < v.length; i += 3) {
            if (Math.abs(v[i + 2] - z) > 1.1) continue;
            const x = v[i] * Math.cos(yaw) + v[i + 1] * Math.sin(yaw);
            front = Math.max(front, x);
            back = Math.max(back, -x);
            side = Math.max(side, Math.abs(v[i + 1] * Math.cos(yaw) - v[i] * Math.sin(yaw)));
          }
        }
        check(`Mk${mk} ${angle}° head z=${z} projects toward belt`, front > Math.max(back, side) + .15);
      }
    }
  }
  check('lift tiers have separate batches and geometry at identical poses',
    liftVariants.size === 6 && liftShapes.size === 6);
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
  for (const bad of [[0, null], [null, 999], [-1, null], [null], ['1', null]]) {
    meta.occupants[0].topTransform.connectedOwners = bad;
    expectFail('reject invalid lift peers ' + JSON.stringify(bad), new Uint8Array(packVector(forged)),
      named.request.requestId, 'INVALID_FRAME');
  }
  delete meta.occupants[0].topTransform.connectedOwners;
  meta.occupants[0].topTransform.passthroughEnds = [true, false];
  const decodedPt = decodeRegionalScene(new Uint8Array(packVector(forged)), named.request.requestId);
  check("decode lift passthroughEnds",
    decodedPt.occupants[0].topTransform.passthroughEnds[0] === true
      && decodedPt.occupants[0].topTransform.passthroughEnds[1] === false);
  for (const bad of [[true], [true, false, false], [1, 0], [true, null], 'yes']) {
    meta.occupants[0].topTransform.passthroughEnds = bad;
    expectFail('reject invalid passthroughEnds ' + JSON.stringify(bad), new Uint8Array(packVector(forged)),
      named.request.requestId, 'INVALID_FRAME');
  }
}
{
  const { liftAssembly, forEachSleeve } = await import('../map/static/map/regional_models/liftAssembly.js');
  const { Matrix4, Vector3 } = await import('../map/static/map/vendor/three.module.min.js');
  const top = { translationM: [0, 0, -8] };
  const lift = liftAssembly(new Matrix4(), top, Math.PI / 2, {});
  const point = (matrix, z) => new Vector3(0, 0, z).applyMatrix4(matrix);
  check('descending R4 places bottom at remote and upper at actor',
    point(lift.matrices.bottom, 0).z === -8 && point(lift.matrices.top, 6).z === 0);
  check('only the R4 shaft spans the extra height',
    Math.abs(point(lift.matrices.shaft, 2.18).z + 5.82) < 1e-6 &&
    Math.abs(point(lift.matrices.shaft, 4.92).z + 1.08) < 1e-6);
  function wall(x) { return [x,-2,-2,x,2,-2,x,2,2,x,-2,-2,x,2,2,x,-2,2]; }
  const owner = { lift, occupant: { topTransform: top } };
  const peer = { modelKey: 'machine', matrix: new Matrix4(), modelParts: [
    {kind: 'solid', space: 'model', positions: [...wall(2), ...wall(4)]},
  ] };
  function joints() {
    const result = [];
    forEachSleeve([owner, peer, { modelKey: 'belt' }], (a, b, matrix) => result.push(matrix));
    return result;
  }
  check('no proximity joint', joints().length === 0);
  top.connectedOwners = [2, null];
  check('belt link never bridges to adjacent machine', joints().length === 0);
  top.connectedOwners = [1, null];
  check('direct link bridges only to first wall', Math.abs(joints()[0].elements[0] - 1) < 1e-6);
  peer.matrix.makeTranslation(-2.5, 0, 0);
  check('embedded head never bridges through to rear wall', joints().length === 0);
  top.connectedOwners = [null, 1];
  peer.matrix.makeRotationZ(Math.PI / 2).setPosition(0, 0, -8);
  const remote = joints();
  check('remote link follows saved yaw and negative height', remote.length === 1 &&
    Math.abs(remote[0].elements[1] - 1) < 1e-6 && Math.abs(remote[0].elements[14] + 7.45) < 1e-6);

  // Floor-hole passthrough cases.
  const shortUp = liftAssembly(new Matrix4(), { translationM: [0, 0, 1.5], passthroughEnds: [true, false] }, Math.PI, {});
  check('hyper-short lift exiting floor hole omits bottom head and keeps top head',
    !shortUp.matrices.bottom && !!shortUp.matrices.top && Math.abs(point(shortUp.matrices.top, 6).z - 1.5) < 1e-6);
  check('hyper-short lift shaft runs from floor hole into top head aligned with upper yaw',
    Math.abs(point(shortUp.matrices.shaft, 2.18).z) < 1e-6 &&
    Math.abs(point(shortUp.matrices.shaft, 4.92).z - 0.42) < 1e-6 &&
    Math.abs(new Vector3(1, 0, 2.18).applyMatrix4(shortUp.matrices.shaft).x + 1) < 1e-6);

  const shortDown = liftAssembly(new Matrix4(), { translationM: [0, 0, -1.5], passthroughEnds: [false, true] }, 0, {});
  check('hyper-short descending lift into floor hole omits bottom head and keeps top head',
    !shortDown.matrices.bottom && !!shortDown.matrices.top && Math.abs(point(shortDown.matrices.top, 6).z) < 1e-6 &&
    Math.abs(point(shortDown.matrices.shaft, 2.18).z + 1.5) < 1e-6 &&
    Math.abs(point(shortDown.matrices.shaft, 4.92).z + 1.08) < 1e-6);

  const lowerIntoHole = liftAssembly(new Matrix4(), { translationM: [0, 0, 6], passthroughEnds: [false, true] }, 0, {});
  check('lift entering floor hole from below omits top head and extends shaft to hole',
    !!lowerIntoHole.matrices.bottom && !lowerIntoHole.matrices.top &&
    Math.abs(point(lowerIntoHole.matrices.shaft, 2.18).z - 2.18) < 1e-6 &&
    Math.abs(point(lowerIntoHole.matrices.shaft, 4.92).z - 6) < 1e-6);

  const holeToHole = liftAssembly(new Matrix4(), { translationM: [0, 0, 8], passthroughEnds: [true, true] }, 0, {});
  check('lift between two floor holes emits only vertical shaft',
    !holeToHole.matrices.bottom && !holeToHole.matrices.top &&
    Math.abs(point(holeToHole.matrices.shaft, 2.18).z) < 1e-6 &&
    Math.abs(point(holeToHole.matrices.shaft, 4.92).z - 8) < 1e-6);

  const ptTop = { translationM: [0, 0, -8], connectedOwners: [1, null], passthroughEnds: [true, false] };
  const ptOwner = { lift: liftAssembly(new Matrix4(), ptTop, 0, {}), occupant: { topTransform: ptTop } };
  const ptPeer = { modelKey: 'machine', matrix: new Matrix4(), modelParts: [
    { kind: 'solid', space: 'model', positions: [...wall(2)] },
  ] };
  let ptSleeves = 0;
  forEachSleeve([ptOwner, ptPeer], () => { ptSleeves++; });
  check('passthrough end never emits a horizontal sleeve', ptSleeves === 0);

  const procPose = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
  const procNorm = forms.recipePartsForPose('lift', procPose,
    { sizeKind: 'unknown', topTransform: { translationM: [0, 0, 4], rotation: [0, 0, 0, 1], rotationPresent: false } },
    null, '/X.Build_ConveyorLiftMk1_C');
  const procHole = forms.recipePartsForPose('lift', procPose,
    { sizeKind: 'unknown', topTransform: { translationM: [0, 0, 4], rotation: [0, 0, 0, 1], rotationPresent: false, passthroughEnds: [true, false] } },
    null, '/X.Build_ConveyorLiftMk1_C');
  const verts = (r) => r.parts.reduce((n, p) => n + p.positions.length, 0);
  check('procedural lift omits floor-hole head and uses distinct variant',
    procHole.variant !== procNorm.variant && verts(procHole) < verts(procNorm));

  // Floor holes adapt vertically to saved foundation thickness (1 m, 2 m, 4 m)
  // centered on Z=0, with full protruding collars above +H/2 and below -H/2.
  for (const [id, cls, protrude] of [
    ['conveyor-lift-floor-hole', '/X.Build_FoundationPassthrough_Lift_C', .30],
    ['pipeline-floor-hole', '/X.Build_FoundationPassthrough_Pipe_C', .25],
    ['hypertube-floor-hole', '/X.Build_FoundationPassthrough_Hypertube_C', .30],
  ]) {
    const zBounds = (h) => {
      const r = forms.recipePartsForPose(id, procPose, { sizeKind: 'clearance-reserve', heightM: h }, null, cls);
      const zs = r.parts.filter(p => p.space === 'model').flatMap(p => Array.from(p.positions).filter((_, i) => i % 3 === 2));
      return { variant: r.variant, min: Math.min(...zs), max: Math.max(...zs) };
    };
    const h1 = zBounds(1), h2 = zBounds(2), h4 = zBounds(4);
    check(id + ' adapts to 1/2/4 m foundations centered on Z=0',
      h1.variant === 'H1.0' && h2.variant === 'H2.0' && h4.variant === 'H4.0' &&
      Math.abs((h1.min + h1.max) / 2) < 1e-4 &&
      Math.abs((h2.min + h2.max) / 2) < 1e-4 &&
      Math.abs((h4.min + h4.max) / 2) < 1e-4 &&
      Math.abs((h1.max - h1.min) - (1 + 2 * protrude)) < 1e-3 &&
      Math.abs((h2.max - h2.min) - (2 + 2 * protrude)) < 1e-3 &&
      Math.abs((h4.max - h4.min) - (4 + 2 * protrude)) < 1e-3);
  }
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
