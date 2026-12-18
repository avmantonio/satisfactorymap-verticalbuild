import * as T from '../vendor/three.module.min.js';

// Z-up metres, clean architectural cross-section distilled from SM_TrainTrack_02
// LOD0 (12 m repeat, 5.60 m wide, 1.352 m tall, base flush at Z = 0).
// Swept along saved cubic Hermite spline fragments in the regional 3D viewer
// and reused directly by make(parts, lengthM) for the catalogue & asset viewer.
export const RAILWAY_CLASSES = Object.freeze([
  'Build_RailroadTrack_C',
  'Build_RailroadTrackIntegrated_C',
]);

export const RAILWAY_DEFAULT_LENGTH_M = 12;

// Symmetric right-half cross-section [lateral X (m), height Z (m), material]
// walking from the top monorail edge down/out to the flat base at Z = 0.
const MAIN_HALF_STEPS = Object.freeze([
  // Top monorail cap bevel & vertical edge
  [0.82, 1.31, 'trim'],
  [0.82, 1.25, 'trim'],
  // Recessed dark neck beneath the monorail head
  [0.71, 1.22, 'dark'],
  [0.71, 0.95, 'dark'],
  [0.80, 0.87, 'steel'],
  // Clean sloped steel armour apron
  [1.42, 0.51, 'steel'],
  // Crisp lower channel step + outer rib
  [1.54, 0.47, 'rib'],
  [1.56, 0.36, 'dark'],
  [1.86, 0.28, 'steel'],
  [1.92, 0.16, 'dark'],
  // Outer structural base curb
  [2.04, 0.16, 'black'],
  [2.06, 0.25, 'black'],
  [2.30, 0.25, 'black'],
  [2.32, 0.12, 'black'],
  [2.32, 0.00, 'black'],
]);

// Clean 4-sided tilted outer power/guide rail (right side; mirrored for left).
const OUTER_RAIL_RING = Object.freeze([
  [2.66, 0.34, 'silver'],
  [2.74, 0.41, 'silver'],
  [2.80, 0.33, 'trim'],
  [2.72, 0.26, 'trim'],
]);

const TOP_HALF_X = 0.78;
const TOP_Z = 1.352;
const BASE_HALF_X = 2.32;
const BRACKET_SPACING_M = 6;
const BRACKET_HALF_LEN_M = 0.20;

let cachedMainCap = null;
function mainCapTriangles() {
  if (!cachedMainCap) {
    // Clockwise in (x, z) so positive-side triangles face +f when ordered (a, b, c)
    const contour = [new T.Vector2(0, TOP_Z), new T.Vector2(TOP_HALF_X, TOP_Z)];
    for (const [x, z] of MAIN_HALF_STEPS) contour.push(new T.Vector2(x, z));
    contour.push(new T.Vector2(0, 0));
    const faces = T.ShapeUtils.triangulateShape(contour, []);
    cachedMainCap = faces.flatMap((face) => face.map((i) => contour[i]));
  }
  return cachedMainCap;
}

function buildPathFrames(points, endTangents = []) {
  const path = [];
  let length = 0;
  for (const [x, y, z] of points) {
    const prev = path.at(-1);
    if (prev) {
      const dx = x - prev.x, dy = y - prev.y, dz = z - prev.z;
      const span = Math.hypot(dx, dy, dz);
      if (span < 1e-6) continue;
      length += span;
      const h = Math.hypot(dx, dy);
      prev.out = h > 1e-6 ? [-dy / h, dx / h] : (prev.incoming || [0, 1]);
      prev.pitch = Math.atan2(dz, h);
    }
    path.push({ x, y, z, length, incoming: prev?.out });
  }
  if (!length || path.length < 2) return null;

  for (const [i, p] of path.entries()) {
    const a = p.incoming || p.out;
    const b = p.out || a;
    const x = a[0] + b[0], y = a[1] + b[1], h = Math.hypot(x, y);
    p.nx = h > 1e-6 ? x / h : b[0];
    p.ny = h > 1e-6 ? y / h : b[1];
    const before = path[i - 1]?.pitch ?? p.pitch;
    let pitch = (before + (p.pitch ?? before)) / 2;
    const tangent = i === 0 ? endTangents[0] : i === path.length - 1 ? endTangents[1] : null;
    if (tangent && Math.hypot(...tangent) > 1e-6) {
      pitch = Math.atan2(tangent[2], Math.hypot(tangent[0], tangent[1]));
    }
    p.ux = -p.ny * Math.sin(pitch);
    p.uy = p.nx * Math.sin(pitch);
    p.uz = Math.cos(pitch);
    p.fx = p.ny * Math.cos(pitch);
    p.fy = -p.nx * Math.cos(pitch);
    p.fz = Math.sin(pitch);
  }
  return { path, length };
}

function sampleFrameAt(path, s) {
  let hi = 1;
  while (hi < path.length - 1 && path[hi].length < s) hi++;
  const a = path[hi - 1], b = path[hi];
  const span = Math.max(1e-6, b.length - a.length);
  const t = Math.max(0, Math.min(1, (s - a.length) / span));
  const lerp = (u, v) => u + (v - u) * t;
  const nx = lerp(a.nx, b.nx), ny = lerp(a.ny, b.ny);
  const nh = Math.hypot(nx, ny) || 1;
  const ux = lerp(a.ux, b.ux), uy = lerp(a.uy, b.uy), uz = lerp(a.uz, b.uz);
  const uh = Math.hypot(ux, uy, uz) || 1;
  const fx = lerp(a.fx, b.fx), fy = lerp(a.fy, b.fy), fz = lerp(a.fz, b.fz);
  const fh = Math.hypot(fx, fy, fz) || 1;
  return {
    x: lerp(a.x, b.x), y: lerp(a.y, b.y), z: lerp(a.z, b.z),
    nx: nx / nh, ny: ny / nh,
    ux: ux / uh, uy: uy / uh, uz: uz / uh,
    fx: fx / fh, fy: fy / fh, fz: fz / fh,
  };
}

// Regional vertices are already clipped, origin-relative, Z-up world metres
// (same convention as regionalBeltParts). All faces keep outward winding.
export function regionalRailwayParts(points, endTangents = []) {
  if (!points || points.length < 2) return [];
  const built = buildPathFrames(points, endTangents);
  if (!built) return [];
  const { path, length } = built;

  const parts = new Map();
  function bucket(key) {
    if (!parts.has(key)) parts.set(key, []);
    return parts.get(key);
  }
  function pushVertex(positions, p, lx, lz, lf = 0) {
    positions.push(
      p.x + p.nx * lx + p.ux * lz + (p.fx || 0) * lf,
      p.y + p.ny * lx + p.uy * lz + (p.fy || 0) * lf,
      p.z + p.uz * lz + (p.fz || 0) * lf,
    );
  }
  // Swept quad strip with outward normal = f × ((x1 - x0) n + (z1 - z0) u).
  function strip(key, x0, z0, x1, z1) {
    const positions = bucket(key);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      pushVertex(positions, a, x0, z0);
      pushVertex(positions, b, x0, z0);
      pushVertex(positions, b, x1, z1);
      pushVertex(positions, a, x0, z0);
      pushVertex(positions, b, x1, z1);
      pushVertex(positions, a, x1, z1);
    }
  }
  // Mirror-aware strip: reverses segment order on the left (-1) side so
  // both halves share consistent outward-facing normals.
  function symStrip(side, key, x0, z0, x1, z1) {
    if (side === 1) strip(key, x0, z0, x1, z1);
    else strip(key, -x1, z1, -x0, z0);
  }

  // Central monorail top surface (+u) and flat underside (-u)
  strip('silver', -TOP_HALF_X, TOP_Z, TOP_HALF_X, TOP_Z);
  strip('dark', BASE_HALF_X, 0, -BASE_HALF_X, 0);

  // Symmetric sides of the main viaduct body + outer power/guide rails
  for (const s of [-1, 1]) {
    let x = TOP_HALF_X, z = TOP_Z;
    for (const [nx, nz, key] of MAIN_HALF_STEPS) {
      symStrip(s, key, x, z, nx, nz);
      x = nx;
      z = nz;
    }
    for (let i = 0; i < OUTER_RAIL_RING.length; i++) {
      const [rx0, rz0, key] = OUTER_RAIL_RING[i];
      const [rx1, rz1] = OUTER_RAIL_RING[(i + 1) % OUTER_RAIL_RING.length];
      symStrip(s, key, rx0, rz0, rx1, rz1);
    }
  }

  // Periodic closed bracket clamps tying the outer power/guide rails to the curb
  // (every 6 m, matching the 2 brackets per 12 m SM_TrainTrack_02 tile).
  const bracketPos = bucket('frame');
  const firstBracket = length < BRACKET_SPACING_M ? length / 2 : BRACKET_SPACING_M / 2;
  for (let sPos = firstBracket; sPos < length - BRACKET_HALF_LEN_M; sPos += BRACKET_SPACING_M) {
    const f = sampleFrameAt(path, sPos);
    const hl = Math.min(BRACKET_HALF_LEN_M, length * 0.25);
    for (const side of [-1, 1]) {
      // 4-point cross-section of bracket bar from curb (2.26, 0.14..0.22) to rail (2.71, 0.26..0.34)
      const c = [
        [2.26, 0.22],
        [2.71, 0.34],
        [2.71, 0.26],
        [2.26, 0.14],
      ];
      const quad = (p0, p1, p2, p3) => {
        if (side === 1) {
          pushVertex(bracketPos, f, p0[0], p0[1], p0[2]);
          pushVertex(bracketPos, f, p1[0], p1[1], p1[2]);
          pushVertex(bracketPos, f, p2[0], p2[1], p2[2]);
          pushVertex(bracketPos, f, p0[0], p0[1], p0[2]);
          pushVertex(bracketPos, f, p2[0], p2[1], p2[2]);
          pushVertex(bracketPos, f, p3[0], p3[1], p3[2]);
        } else {
          pushVertex(bracketPos, f, -p0[0], p0[1], p0[2]);
          pushVertex(bracketPos, f, -p3[0], p3[1], p3[2]);
          pushVertex(bracketPos, f, -p2[0], p2[1], p2[2]);
          pushVertex(bracketPos, f, -p0[0], p0[1], p0[2]);
          pushVertex(bracketPos, f, -p2[0], p2[1], p2[2]);
          pushVertex(bracketPos, f, -p1[0], p1[1], p1[2]);
        }
      };
      // 4 side faces along the bracket span
      for (let i = 0; i < 4; i++) {
        const a = c[i], b = c[(i + 1) % 4];
        quad([a[0], a[1], -hl], [a[0], a[1], hl], [b[0], b[1], hl], [b[0], b[1], -hl]);
      }
      // Front (+hl) and back (-hl) end caps
      quad([c[0][0], c[0][1], hl], [c[3][0], c[3][1], hl], [c[2][0], c[2][1], hl], [c[1][0], c[1][1], hl]);
      quad([c[0][0], c[0][1], -hl], [c[1][0], c[1][1], -hl], [c[2][0], c[2][1], -hl], [c[3][0], c[3][1], -hl]);
    }
  }

  // Close the two exposed cut ends (main trackbed + both outer rails) with outward normals.
  const ends = bucket('dark');
  const cap = mainCapTriangles();
  function pushCapTri(p, side, flip, a, b, c) {
    const rev = (side === -1) !== flip;
    const v0 = a, v1 = rev ? c : b, v2 = rev ? b : c;
    pushVertex(ends, p, side * v0[0], v0[1]);
    pushVertex(ends, p, side * v1[0], v1[1]);
    pushVertex(ends, p, side * v2[0], v2[1]);
  }
  const endSpecs = [
    [path[0], true],
    [path.at(-1), false],
  ];
  for (const [p, flip] of endSpecs) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < cap.length; i += 3) {
        pushCapTri(p, side, flip, [cap[i].x, cap[i].y], [cap[i + 1].x, cap[i + 1].y], [cap[i + 2].x, cap[i + 2].y]);
      }
      const r = OUTER_RAIL_RING;
      pushCapTri(p, side, flip, r[0], r[1], r[2]);
      pushCapTri(p, side, flip, r[0], r[2], r[3]);
    }
  }

  return Array.from(parts, ([key, positions]) => ({
    key,
    positions: new Float32Array(positions),
  }));
}

// Authored extensible catalogue model (depth-width-height: study Z = length,
// X = lateral, Y = height). Reuses the exact swept cross-section above so
// catalogue, asset viewer and regional 3D scene stay 100% consistent.
export function make(parts, lengthM = RAILWAY_DEFAULT_LENGTH_M) {
  const L = Number.isFinite(lengthM) && lengthM > 0 ? lengthM : RAILWAY_DEFAULT_LENGTH_M;
  const swept = regionalRailwayParts([[-L / 2, 0, 0], [L / 2, 0, 0]]);
  for (const { key, positions } of swept) {
    const out = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      // Z-up (x=len, y=lat, z=up) -> depth-width-height study (y, z, x)
      out[i] = positions[i + 1];
      out[i + 1] = positions[i + 2];
      out[i + 2] = positions[i];
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(out, 3));
    geometry.computeVertexNormals();
    parts.push({ key, geometry });
  }
}
