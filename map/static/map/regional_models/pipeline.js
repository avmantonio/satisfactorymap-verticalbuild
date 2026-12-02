// Pipeline segments follow the belt pattern (belt.js): the centreline
// (straight/bends/slope) comes from saved fragments, the aesthetic is a
// fixed circular section swept along them. No fixed-length mesh.
// Authored geometry is Y-up metres like the belt study.
import * as T from '../vendor/three.module.min.js';

export const PIPE_CLASSES = Object.freeze([
  'Build_Pipeline_C', 'Build_Pipeline_NoIndicator_C',
  'Build_PipelineMK2_C', 'Build_PipelineMK2_NoIndicator_C',
]);

export function pipeRadiusForClass(className) {
  return /MK2/i.test(className ?? '') ? 0.45 : 0.30;
}

// Sweep a circular section (8-sided for batch reuse) along Y-up points.
// Points must be Vector3 with the pipe centreline in metres.
export function pipeParts(points, radius = 0.30) {
  if (points.length < 2 || !(radius > 0)) return [];
  const R = Math.max(0.05, radius);
  const sides = 8;
  const tangents = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    return b.clone().sub(a).normalize();
  });
  // Stable initial normal perpendicular to the first tangent.
  let normal = new T.Vector3(0, 1, 0);
  if (Math.abs(tangents[0].dot(normal)) > 0.9) normal = new T.Vector3(1, 0, 0);
  normal.crossVectors(tangents[0], normal).normalize();
  const frames = [];
  for (let i = 0; i < points.length; i++) {
    if (i > 0) {
      const q = new T.Quaternion().setFromUnitVectors(tangents[i - 1], tangents[i]);
      normal = normal.clone().applyQuaternion(q);
    }
    // Re-orthogonalize against the current tangent (guards numeric drift).
    const n = normal.clone().sub(tangents[i].clone().multiplyScalar(normal.dot(tangents[i]))).normalize();
    const b = new T.Vector3().crossVectors(tangents[i], n);
    frames.push({ n, b });
  }
  const rings = points.map((p, i) => {
    const ring = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      ring.push(p.clone().addScaledVector(frames[i].n, Math.cos(a) * R).addScaledVector(frames[i].b, Math.sin(a) * R));
    }
    return ring;
  });
  const vertices = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let s = 0; s < sides; s++) {
      const s2 = (s + 1) % sides;
      const a0 = rings[i][s], a1 = rings[i][s2], b0 = rings[i + 1][s], b1 = rings[i + 1][s2];
      vertices.push(a0.x, a0.y, a0.z, b0.x, b0.y, b0.z, b1.x, b1.y, b1.z, a0.x, a0.y, a0.z, b1.x, b1.y, b1.z, a1.x, a1.y, a1.z);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return [{ key: 'steel', geometry }];
}

// Regional vertices are already clipped, origin-relative, Z-up world points
// (same convention as regionalBeltParts). Angle reversal matches belts.
export function regionalPipeParts(points, radius = 0.30) {
  const vectors = points.map(([x, y, z]) => new T.Vector3(x, z, -y));
  const parts = pipeParts(vectors, radius);
  try {
    return parts.map(({ key, geometry }) => {
      geometry.rotateX(Math.PI / 2);
      return { key, positions: new Float32Array(geometry.attributes.position.array) };
    });
  } finally {
    parts.forEach(({ geometry }) => geometry.dispose());
  }
}
