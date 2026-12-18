import { deliveries } from "./deliveries.js";
import * as THREE from "../vendor/three.module.min.js";

// core-production-clean-rebuild-r2 exports the Blender default factor
// (uniform 0.8 grey) for every material; its palette is the diffuse colour
// list in that study's build_models.py. Coloured factors always win, so
// deliveries whose "Steel" already carries a colour are untouched.
const STUDY_PALETTE = {
  Shell: [.93, .243, .027, 1],
  Steel: [.47, .56, .62, 1],
  Iron: [.045, .068, .096, 1],
  Signal: [1, .59, .045, 1],
};

// R4 has three rigid nodes. Blender's default grey needs the study palette.
const LIFT_PALETTE = {
  shell: 0xb7c6ce, edge: 0x778997, rubber: 0x233242, inset: 0x121c26,
  signal: 0xff891f, light: 0x55cafa,
};

export function decodeDelivery(buffer, lift = false) {
  const view = new DataView(buffer);
  const u32 = (offset) => view.getUint32(offset, true);
  const bin = 20 + u32(12);
  if (u32(0) !== 0x46546c67 || u32(4) !== 2 || u32(8) !== buffer.byteLength ||
      u32(16) !== 0x4e4f534a || u32(bin + 4) !== 0x004e4942 || bin + 8 + u32(bin) !== buffer.byteLength) {
    throw new Error("Invalid regional GLB");
  }
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, u32(12))));
  if (lift) {
    if (doc.nodes.length !== 3 || doc.nodes.map(n => n.name).sort().join() !== 'bottom,shaft,top') {
      throw new Error('Expected three lift modules');
    }
    return Object.fromEntries(doc.nodes.map(node => [node.name, decodeNode(doc, node, buffer, bin, true)]));
  }
  if (doc.nodes.length !== 1 || doc.nodes[0].mesh !== 0) throw new Error('Expected one static mesh');
  return decodeNode(doc, doc.nodes[0], buffer, bin, false);
}

function decodeNode(doc, node, buffer, bin, lift) {
  const mesh = doc.meshes[node.mesh];
  if (node.matrix || node.scale || !mesh.primitives.length) {
    throw new Error("Expected an actor-local static mesh");
  }
  function read(index, vector) {
    const a = doc.accessors[index];
    const v = doc.bufferViews[a.bufferView];
    const ArrayType = vector ? Float32Array : a.componentType === 5123 ? Uint16Array : Uint32Array;
    const count = a.count * (vector ? 3 : 1);
    const offset = a.byteOffset || 0;
    if (v.buffer !== 0 || v.byteStride || a.sparse || !count ||
        (vector ? a.type !== "VEC3" || a.componentType !== 5126
                : a.type !== "SCALAR" || ![5123, 5125].includes(a.componentType)) ||
        offset + count * ArrayType.BYTES_PER_ELEMENT > v.byteLength) {
      throw new Error("Unsupported regional accessor");
    }
    return new ArrayType(buffer, bin + 8 + (v.byteOffset || 0) + offset, count);
  }

  // GLB (X,Z,Y) -> UE actor (X,Y,Z) in metres. Reflection reverses winding.
  const rotation = node.rotation && new THREE.Quaternion().fromArray(node.rotation);
  const translation = node.translation && new THREE.Vector3().fromArray(node.translation);
  const point = new THREE.Vector3();
  function actorVectors(index, position = false) {
    const values = read(index, true).slice();
    for (let j = 0; j < values.length; j += 3) {
      point.fromArray(values, j);
      if (rotation) point.applyQuaternion(rotation);
      if (position && translation) point.add(translation);
      values[j] = point.x;
      values[j + 1] = point.z;
      values[j + 2] = point.y;
    }
    return values;
  }
  return mesh.primitives.map((primitive, i) => {
    const positions = actorVectors(primitive.attributes.POSITION, true);
    const colors = primitive.attributes.COLOR_0 == null ? null : read(primitive.attributes.COLOR_0, true);
    const normals = actorVectors(primitive.attributes.NORMAL);
    const indices = read(primitive.indices, false).slice();
    if ((primitive.mode ?? 4) !== 4 || indices.length % 3 || positions.length !== normals.length ||
        (colors && (colors.length !== positions.length || !colors.every(Number.isFinite))) ||
        indices.some(index => index >= positions.length / 3) ||
        !positions.every(Number.isFinite) || !normals.every(Number.isFinite)) {
      throw new Error("Invalid regional triangles");
    }
    for (let j = 0; j < indices.length; j += 3) {
      const second = indices[j + 1];
      indices[j + 1] = indices[j + 2];
      indices[j + 2] = second;
    }
    const material = doc.materials[primitive.material];
    const factor = (material.pbrMetallicRoughness || {}).baseColorFactor || [1,1,1,1];
    const uniformDefault = factor.slice(0, 3).every(v => Math.abs(v - factor[0]) < 1e-6)
      && Math.abs(factor[0] - .8) < 1e-4;
    const rgba = uniformDefault ? (STUDY_PALETTE[material.name] || factor) : factor;
    return {
      name: "model-glb-" + i, kind: "solid", space: "model",
      positions, normals, indices, colors,
      color: lift && uniformDefault ? new THREE.Color(LIFT_PALETTE[material.name]) : new THREE.Color().fromArray(rgba),
      opacity: material.alphaMode === "BLEND" ? rgba[3] : 1,
    };
  });
}

export async function loadDeliveries(classes, signal) {
  const loaded = new Map();
  await Promise.all(Array.from(new Set(classes), async (name) => {
    if (!Object.hasOwn(deliveries, name)) return;
    const url = new URL(deliveries[name], import.meta.url);
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error("HTTP " + response.status);
      // Dynamic modules must never take the static delivery bypass (including
      // when the save has no top transform).
      const lift = /^Build_ConveyorLiftMk[1-6]_C$/.test(name);
      loaded.set(lift ? 'lift:' + name : name, decodeDelivery(await response.arrayBuffer(), lift));
    } catch (error) {
      if (!signal?.aborted) console.warn("Regional model unavailable", name, error);
    }
  }));
  return loaded;
}
