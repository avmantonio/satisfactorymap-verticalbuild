import * as T from '../vendor/three.module.min.js';
import { block, cylinder, pipe } from './primitives.js';

// Procedural static reconstruction of SM_TrainSwitch_01 for
// Build_RailroadSwitchControl_C. Authored in Three.js Y-up metres around the
// Blueprint Switch Component origin (scaled 0.75 from SM_TrainSwitch_01 and
// rotated Yaw -90 deg). registry.js applies anchorM [-2, 3.9, 0] to place the
// post beside the track with its tie-bar and clamp wings reaching under the
// rail at local Y = +1.20..+2.83 m.

function sideProfile(parts, key, pointsZY, halfWidthX) {
  const shape = new T.Shape(pointsZY.map(([z, y]) => new T.Vector2(z, y)));
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: halfWidthX * 2,
    bevelEnabled: false,
    curveSegments: 1,
  });
  // ExtrudeGeometry extrudes along +Z from the XY plane. Rotating -90 deg
  // around Y maps local (x, y, z) -> (-z, y, x), so shift +halfWidthX to
  // center on X=0 while keeping shape coordinates directly as (z, y).
  geometry.rotateY(-Math.PI / 2).translate(halfWidthX, 0, 0);
  parts.push({ key, geometry });
}

function diamondPlate(parts, key, cy, cz, radius, xCenter, thickness) {
  const r = radius;
  const cut = r * 0.04;
  const pts = [
    [cz - cut, cy + r - cut],
    [cz + cut, cy + r - cut],
    [cz + r, cy],
    [cz, cy - r],
    [cz - r, cy],
  ];
  const shape = new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y)));
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geometry.rotateY(-Math.PI / 2).translate(xCenter + thickness / 2, 0, 0);
  parts.push({ key, geometry });
}

function arrowFace(parts, key, cy, cz, xCenter, thickness) {
  // Static 45 deg diagonal turnout arrow (no invented animation or switch-state
  // guess), legible on both +X and -X faces along the track.
  const local = [
    [0, 0.48],
    [0.32, 0.10],
    [0.12, 0.10],
    [0.12, -0.44],
    [-0.12, -0.44],
    [-0.12, 0.10],
    [-0.32, 0.10],
  ];
  const s = Math.SQRT1_2;
  // Rotate 45 deg toward -z (+Y_actor) and +y (+Z_actor) so Front Y-Z reads ↗.
  const pts = local.map(([u, v]) => [
    cz + (-u - v) * s,
    cy + (-u + v) * s,
  ]);
  const shape = new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y)));
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geometry.rotateY(-Math.PI / 2).translate(xCenter + thickness / 2, 0, 0);
  parts.push({ key, geometry });
}

export function make(parts) {
  const mastZ = -0.10;
  const diamondY = 3.34;

  // Base housing + horizontal tie-bar reaching under the track (+Z in study
  // space maps to -Y in actor space, toward track centreline Y=0).
  sideProfile(parts, 'steel', [
    [-0.35, -0.22],
    [-0.08, -0.44],
    [2.40, -0.44],
    [2.70, -0.16],
    [2.70, 0.00],
    [1.26, 0.00],
    [1.26, 0.21],
    [0.86, 0.52],
    [-0.35, 0.52],
  ], 0.283);

  // Under-rail clamping wings spanning X = -0.842..+0.842 m at Z = -0.05..-0.01 m.
  block(parts, 'rib', 0, -0.032, 1.92, 1.684, 0.038, 0.62);

  // Top housing accent strip and latch rail.
  block(parts, 'orange', 0, 0.525, 0.30, 0.44, 0.03, 0.92);
  block(parts, 'silver', 0, 0.555, 0.46, 0.13, 0.055, 0.84);

  // Vertical mast and ribbed central collar.
  pipe(parts, 'silver', [0, 0.52, mastZ], [0, 1.96, mastZ], 0.11, 10);
  cylinder(parts, 'steel', 0, 1.12, mastZ, 0.175, 0.50);
  cylinder(parts, 'rib', 0, 0.87, mastZ, 0.19, 0.055);
  cylinder(parts, 'rib', 0, 1.37, mastZ, 0.19, 0.055);

  // Neck housing below the diamond panel.
  block(parts, 'steel', 0, 2.16, mastZ, 0.39, 0.42, 0.57);
  block(parts, 'rib', 0, 1.97, mastZ, 0.41, 0.055, 0.59);

  // Diamond sign casing, recessed dark screens and double-sided white arrows.
  diamondPlate(parts, 'steel', diamondY, mastZ, 1.105, 0, 0.36);
  diamondPlate(parts, 'rib', diamondY, mastZ, 1.02, 0, 0.39);
  for (const side of [-1, 1]) {
    diamondPlate(parts, 'signScreen', diamondY, mastZ, 0.86, side * 0.196, 0.016);
    arrowFace(parts, 'barrierWhite', diamondY, mastZ, side * 0.209, 0.012);
  }
}
