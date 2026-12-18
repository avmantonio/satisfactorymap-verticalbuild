// All matrices here are in the same origin-relative frame as the scene.
import * as T from '../vendor/three.module.min.js';

// R4's authored specimen has heads 6 m apart and the upper port turned +90°.
// Undo only that specimen pose. Never scale a mouth to fit a short lift.
export function liftAssembly(actor, top, yaw, modules) {
  const [x, y, z] = top.translationM;
  const remote = actor.clone().multiply(new T.Matrix4().makeTranslation(x, y, z))
    .multiply(new T.Matrix4().makeRotationZ(yaw));
  const heads = [actor, remote]; // ConveyorAny0/1 are not sorted by elevation.
  const passthrough = top.passthroughEnds || [false, false];
  if (!modules) return { heads, passthrough, front: 1.44, center: .10 };
  const descending = z < 0;
  const [lower, upper] = descending ? [remote, actor] : heads;
  const [lowerHole, upperHole] = descending ? [passthrough[1], passthrough[0]] : passthrough;
  const matrices = {};
  if (!lowerHole) matrices.bottom = lower;
  if (!upperHole) {
    matrices.top = upper.clone().multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2))
      .multiply(new T.Matrix4().makeTranslation(0, 0, -6));
  }
  const lo = 2.18, hi = 4.92;
  const start = lowerHole ? 0 : lo;
  const end = Math.abs(z) - (upperHole ? 0 : 6 - hi);
  const travel = end - start;
  if (travel > 0) {
    // When only the upper end has a head, align the shaft spine with upper's yaw.
    const shaftBase = lowerHole && !upperHole
      ? lower.clone().multiply(new T.Matrix4().makeRotationZ(descending ? -yaw : yaw))
      : lower;
    // Allow a lateral offset without tilting either head. Express the upper
    // pivot in shaftBase space, so descending and rotated lifts work too.
    const tip = new T.Vector3().setFromMatrixPosition(upper).applyMatrix4(shaftBase.clone().invert());
    const span = hi - lo;
    const dx = tip.x / span, dy = tip.y / span, dz = travel / span;
    matrices.shaft = shaftBase.clone().multiply(new T.Matrix4().set(
      1, 0, dx, -lo * dx, 0, 1, dy, -lo * dy, 0, 0, dz, start - lo * dz, 0, 0, 0, 1));
  }
  return { heads, passthrough, matrices, front: 1.075, center: .55 };
}

// Probe the two jambs, not the recessed back wall. The caller has already
// selected exactly one owner by saved component link. No spatial search.
function rimDistance(parts, matrix, center) {
  const origin = new T.Vector3(0, 0, center).applyMatrix4(matrix);
  const axis = new T.Vector3(1, 0, center).applyMatrix4(matrix).sub(origin);
  const scale = axis.length();
  if (!(scale > 0)) return null;
  const direction = axis.normalize();
  // Start a full housing behind the pivot. With a clipped-in splitter the
  // inlet can already be behind x=0; starting inside would find its rear wall.
  const back = 2.2;
  const rays = [-.955, .955].map(y => new T.Ray(new T.Vector3(-back, y, center).applyMatrix4(matrix), direction));
  const nearest = [Infinity, Infinity];
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), hit = new T.Vector3();
  for (const { positions, indices, kind, space } of parts) {
    if (space !== 'model' || kind !== 'solid') continue;
    const n = indices ? indices.length : positions.length / 3;
    for (let i = 0; i < n; i += 3) {
      a.fromArray(positions, 3 * (indices ? indices[i] : i));
      b.fromArray(positions, 3 * (indices ? indices[i + 1] : i + 1));
      c.fromArray(positions, 3 * (indices ? indices[i + 2] : i + 2));
      for (let j = 0; j < 2; j++) {
        if (rays[j].intersectTriangle(a, b, c, false, hit)) {
          nearest[j] = Math.min(nearest[j], hit.distanceTo(rays[j].origin) / scale);
        }
      }
    }
  }
  const distance = Math.min(...nearest);
  return Number.isFinite(distance) ? distance - back : null;
}

// Unit-length open octagonal bellows. Share geometry across all instances;
// length is a matrix scale, never a loop proportional to a save value.
export function sleevePart() {
  const rings = [[0, .99], [.09, .99], [.11, .91]];
  for (let i = 0; i < 8; i++) rings.push([.11 + (i + .45) * .0975, .979], [.11 + (i + 1) * .0975, .91]);
  rings.push([.91, .99], [1, .99], [1, .83], [0, .83]);
  const loops = rings.map(([x, w]) => {
    const h = w - .028, r = .19;
    return [[-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r]]
      .map(([y,z]) => [x,y,z]);
  });
  const positions = [];
  loops.forEach((a, i) => {
    const b = loops[(i + 1) % loops.length];
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      positions.push(...a[j], ...a[k], ...b[k], ...a[j], ...b[k], ...b[j]);
    }
  });
  return { name: 'lift-sleeve', space: 'model', kind: 'solid', color: '#586875', opacity: 1, positions };
}

export function forEachSleeve(records, emit) {
  const distances = new Map();
  records.forEach(({ occupant, lift }, owner) => {
    if (!lift) return;
    occupant.topTransform.connectedOwners?.forEach((index, end) => {
      if (index == null || index === owner || lift.passthrough?.[end]) return;
      const peer = records[index];
      if (!peer) return;
      const head = lift.heads[end];
      let distance;
      if (peer.lift) {
        // Both records report the same edge. Never bridge parallel/stacked
        // lifts simply because their owners happen to be linked elsewhere.
        if (owner > index) return;
        const inverse = head.clone().invert();
        const ends = peer.occupant.topTransform.connectedOwners;
        for (let j = 0; j < 2; j++) {
          if (ends?.[j] !== owner || peer.lift.passthrough?.[j]) continue;
          const local = inverse.clone().multiply(peer.lift.heads[j]);
          const point = new T.Vector3(peer.lift.front, 0, peer.lift.center).applyMatrix4(local);
          if (local.elements[0] < -.99 && Math.hypot(point.y, point.z - lift.center) < .1) distance = point.x;
        }
      } else {
        if (!peer.modelParts) return; // no belts, markers or clearance boxes
        const local = peer.matrix.clone().invert().multiply(head);
        // Reuse measurements across repeated, identically mounted machines.
        const key = peer.modelKey + ':' + local.elements.map(x => Math.round(x * 1000)).join(',') + ':' + lift.center;
        if (!distances.has(key)) distances.set(key, rimDistance(peer.modelParts, local, lift.center));
        distance = distances.get(key);
      }
      if (!(distance > lift.front + .005)) return; // overlapping or flush
      const matrix = head.clone().multiply(new T.Matrix4().makeTranslation(lift.front - .025, 0, lift.center))
        .scale(new T.Vector3(distance - lift.front + .075, 1, 1));
      emit(owner, index, matrix);
    });
  });
}
