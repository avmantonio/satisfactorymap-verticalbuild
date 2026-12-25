import * as THREE from "./vendor/three.module.min.js";

// Dynamic buffers are compacted on every visibility change. Store starts in
// vertex units, not one owner per triangle (especially costly for pipes).
export function pickRanges(mesh) {
  const starts = [];
  const owners = [];
  return {
    add(floatOffset, owner) {
      starts.push(floatOffset / 3);
      owners.push(owner);
    },
    appendLines(record, positions) {
      const attr = mesh.geometry.attributes.position;
      for (let i = 0; i < owners.length; i++) {
        if (owners[i] !== record) continue;
        const end = starts[i + 1] ?? mesh.geometry.drawRange.count;
        for (let v = starts[i] * 3; v < end * 3; v++) positions.push(attr.array[v]);
      }
    },
    owner(hit) {
      const vertex = mesh.isMesh ? hit.faceIndex * 3 : hit.index;
      let low = 0, high = starts.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (starts[mid] <= vertex) low = mid + 1;
        else high = mid;
      }
      return owners[low - 1];
    },
  };
}

export function createInspector({ root, canvas, camera, scene, originZ, listen, ledger, invalidate, onFocus }) {
  const targets = new Map();
  const ray = new THREE.Raycaster();
  const panel = document.createElement("aside");
  panel.className = "regionalInspector";
  panel.setAttribute("aria-label", "Selected object");
  panel.hidden = true;
  const bar = document.createElement("div");
  bar.className = "regionalSceneHudActions";
  const count = document.createElement("span");
  count.setAttribute("aria-live", "polite");
  const content = document.createElement("div");
  content.className = "regionalInspectorContent";
  const pin = document.createElement("div");
  pin.className = "regionalPickPin";
  pin.hidden = true;
  root.append(pin, panel);
  panel.append(bar, content);
  function button(text, label, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "btn btn-sm";
    el.textContent = text;
    el.setAttribute("aria-label", label);
    listen(el, "click", action);
    return el;
  }
  const prev = button("←", "Previous object", () => show(index - 1));
  const next = button("→", "Next object", () => show(index + 1));
  const focusBtn = button("Focus", "Focus camera on selected object", () => focusCurrent());
  focusBtn.title = "Focus camera on selected object (F)";
  bar.append(prev, count, next, focusBtn, button("Close", "Close object details", () => {
    clear();
    canvas.focus();
  }));

  // Reuse the selected instance's geometry, never recolor the shared batch.
  const tint = new THREE.MeshBasicMaterial({ color: 0xffbc41, transparent: true,
    opacity: 0.38, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  ledger.add("materials", tint, (material) => material.dispose());
  const highlight = new THREE.Group();
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: tint.color, depthTest: false, depthWrite: false, transparent: true }));
  ledger.add("geometries", lines.geometry, (geometry) => geometry.dispose());
  ledger.add("materials", lines.material, (material) => material.dispose());
  lines.renderOrder = 11;
  lines.frustumCulled = false;
  scene.add(highlight);
  let hits = [], index = 0, ticket = 0;
  function clear() {
    if (!hits.length) return false;
    ticket++;
    hits = [];
    highlight.clear();
    panel.hidden = pin.hidden = true;
    content.replaceChildren();
    invalidate();
    return true;
  }
  function updatePin() {
    if (!hits.length) return;
    const point = hits[index].point.clone().project(camera);
    pin.hidden = Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) > 1;
    pin.style.left = (point.x + 1) * 50 + "%";
    pin.style.top = (1 - point.y) * 50 + "%";
  }
  async function show(i) {
    index = (i + hits.length) % hits.length;
    const { record } = hits[index];
    const request = ++ticket;
    highlight.clear();
    const positions = [];
    for (const [mesh, target] of targets) {
      if (mesh.isLineSegments) target.appendLines(record, positions);
      if (!mesh.isInstancedMesh) continue;
      const slot = target.owners.indexOf(record);
      if (slot < 0) continue;
      const part = new THREE.Mesh(mesh.geometry, tint);
      part.matrixAutoUpdate = false;
      mesh.getMatrixAt(slot, part.matrix);
      part.renderOrder = 10;
      highlight.add(part);
    }
    if (positions.length) {
      lines.geometry.dispose();
      lines.geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      highlight.add(lines);
    }
    invalidate();
    panel.hidden = false;
    prev.disabled = next.disabled = hits.length === 1;
    count.textContent = `${index + 1} / ${hits.length}`;
    const label = record.label || record.classification.label || record.occupant.id;
    content.textContent = label + "…";
    const node = await window.Tooltip.instanceContent(record.occupant.id, label, originZ + record.pose[2]);
    if (ticket !== request || ledger.disposed) return;
    content.replaceChildren(node);
    content.scrollTop = 0;
  }

  function focusCurrent() {
    if (!hits.length || typeof onFocus !== "function") return false;
    const current = hits[index];
    onFocus(current.record, current.point, false);
    return true;
  }

  let lastX = 0, lastY = 0;
  function raycastEvent(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    camera.updateMatrixWorld();
    // Filter by projected depth below: camera near/far are planes, not ray distances.
    const seen = new Map();
    // Exact hits first, then adjacent solids in a small CSS-pixel cross.
    // Lines and markers already get a screen-space tolerance on the first ray.
    for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) {
      const xy = new THREE.Vector2(2 * (event.clientX - rect.left + dx) / rect.width - 1,
        1 - 2 * (event.clientY - rect.top + dy) / rect.height);
      ray.setFromCamera(xy, camera);
      const nearby = dx !== 0 || dy !== 0;
      const intersections = [];
      for (const mesh of targets.keys()) {
        if (!mesh.visible || (nearby && !mesh.isMesh)) continue;
        const tolerance = mesh.isPoints ? mesh.material.size / 2 : 4;
        if (!mesh.isMesh) {
          const threshold = tolerance * 2 * camera.far / (rect.height * camera.projectionMatrix.elements[5]);
          ray.params.Line.threshold = ray.params.Points.threshold = threshold;
        }
        mesh.raycast(ray, intersections);
      }
      for (const hit of intersections) {
        const mesh = hit.object;
        const record = targets.get(mesh).owner(hit);
        if (!record || !record.drawn) continue;
        if (mesh.material.clippingPlanes?.some((p) => p.distanceToPoint(hit.point) < 0)) continue;
        const point = mesh.isPoints ? new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, hit.index) : hit.point;
        const screen = point.clone().project(camera);
        if (Math.abs(screen.z) > 1) continue;
        if (!mesh.isMesh && Math.hypot((screen.x - xy.x) * rect.width, (screen.y - xy.y) * rect.height)
            > (mesh.isPoints ? mesh.material.size : 8)) continue;
        const old = seen.get(record);
        if (!old || (old.nearby === nearby && hit.distance < old.distance)) {
          seen.set(record, { record, point, nearby, distance: hit.distance });
        }
      }
    }
    return [...seen.values()].sort((a, b) => a.nearby - b.nearby || a.distance - b.distance);
  }

  function pick(event) {
    const candidates = raycastEvent(event);
    const sameSpot = Math.hypot(event.clientX - lastX, event.clientY - lastY) <= 5;
    lastX = event.clientX;
    lastY = event.clientY;
    const repeat = hits.length === candidates.length && hits.every((hit, i) => hit.record === candidates[i].record);
    clear();
    hits = candidates;
    if (hits.length) show(repeat && sameSpot ? index + 1 : 0);
  }

  let press = null;
  listen(canvas, "pointerdown", (event) => { press = event.isPrimary && event.button === 0 ? event : null; });
  listen(canvas, "pointercancel", () => { press = null; });
  function moved(event) {
    return event.pointerId !== press.pointerId || Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 4;
  }
  listen(canvas, "pointermove", (event) => { if (press && moved(event)) press = null; });
  listen(canvas, "pointerup", (event) => {
    const click = press && event.button === 0 && !moved(event);
    press = null;
    if (click) pick(event);
  });
  listen(canvas, "dblclick", (event) => {
    if (typeof onFocus !== "function") return;
    const candidates = raycastEvent(event);
    if (candidates.length) {
      onFocus(candidates[0].record, candidates[0].point, true);
    }
  });
  return { clear, updatePin, targets, focusCurrent };
}
