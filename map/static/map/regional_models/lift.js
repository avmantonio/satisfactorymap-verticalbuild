// Source: verticalbuild-catalogo-3d/forms.js.
// Live scenes drive height and head yaw from saved mTopTransform only.
// Catalogue example endpoints (y=1 / y=8.5) and the 90° upper head are
// not used. Occupancy stays the classified volume or origin; this maker
// never fills a reserve or invents a missing transform.
import { block, slab, port, strut } from './primitives.js';

function actorToStudy(translationM) {
  return [translationM[0], translationM[2], -translationM[1]];
}

function yawAboutActorZ(q) {
  const [qx, qy, qz, qw] = q;
  return Math.atan2(2 * (qw * qz + qx * qy), 1 - 2 * (qy * qy + qz * qz));
}

function placeHead(parts, pos, yaw) {
  const head = [];
  slab(head, 'teal', 0, 0, 0, 1.89, 1.82, 1.89, 0.24);
  block(head, 'steel', 0, 0, 1.03, 1.51, 1.28, 0.47);
  port(head, 0, 0, 1.30, 1.20, 1.03, 1);
  for (const part of head) {
    part.geometry.rotateY(yaw).translate(pos[0], pos[1], pos[2]);
    parts.push(part);
  }
}

export function make(parts, top) {
  if (!top || !Array.isArray(top.translationM) || top.translationM.length !== 3) {
    return;
  }
  const translation = top.translationM;
  if (!translation.every(Number.isFinite)) {
    return;
  }
  const to = actorToStudy(translation);
  const yaw = top.rotationPresent === true && Array.isArray(top.rotation) && top.rotation.length === 4
    ? yawAboutActorZ(top.rotation)
    : 0;
  if (!Number.isFinite(yaw)) {
    return;
  }
  const span = Math.hypot(to[0], to[1], to[2]);
  if (span > 1e-6) {
    strut(parts, 'steel', [0, 0, 0], to, 1.25, 0.78);
    for (const x of [-0.62, 0.62]) {
      strut(parts, 'silver', [x, 0, 0.09], [to[0] + x, to[1], to[2] + 0.09], 0.22, 0.29);
    }
  }
  placeHead(parts, [0, 0, 0], 0);
  placeHead(parts, to, yaw);
}
