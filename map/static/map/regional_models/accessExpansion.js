// Source: verticalbuild-visor-3d-v36/dist/access-forms.js
// (power towers, power switches, ramp railings, side stairs, jump pad,
// U-Jelly landing pad). Migrated 2026-12-15 from the v36 catalogue
// ("r35" delivery). Authored study, not an extracted game mesh.
// Ramp railings reuse the repo modern/industrial railing makes, skewed
// to the rise, as in the v36 catalogue. Registered in registry.js;
// actor-local pivot/orientation still needs visual review against a
// representative save (see README.md).
import * as T from '../vendor/three.module.min.js';
import { block, cylinder, pipe, profile, slab, strut } from './primitives.js';
import { make as modernRailingMake } from './modernRailing.js';
import { makeIndustrialRailing } from './wallDetail.js';

function insulator(p, x, z, bottom, h) {
  cylinder(p, 'black', x, bottom + h / 2, z, h * .18, h);
  for (let i = 0; i < 6; i++) cylinder(p, 'black', x, bottom + h * (.13 + i * .145), z, h * .28, h * .075);
  cylinder(p, 'silver', x, bottom + h * .965, z, h * .16, h * .065);
}

function outline(p, points, y, mat, thick) {
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    strut(p, mat, [a[0], y, a[1]], [b[0], y, b[1]], thick);
  }
}

function tower(p, platform) {
  const tiers = [[3.15, 2.5, 2.05], [7.2, 2.25, 1.84], [11.4, 1.99, 1.63],
    [15.6, 1.70, 1.37], [19.9, 1.42, 1.10], [24.1, 1.12, .86], [27.9, .96, .71]];
  const corners = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]];
  for (let t = 0; t < tiers.length; t++) {
    const [y, a, b] = tiers[t], ring = corners(a, b);
    outline(p, ring, y, 'steel', .20);
    if (!t) continue;
    const [y0, a0, b0] = tiers[t - 1], lower = corners(a0, b0);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const l = k => [lower[k][0], y0, lower[k][1]];
      const u = k => [ring[k][0], y, ring[k][1]];
      strut(p, 'rib', l(i), u(i), .24);
      strut(p, 'steel', l(i), u(j), .15);
      strut(p, 'rib', l(j), u(i), .13);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    block(p, 'amber', sx * 4.73, .15, sz * 5.35, 1.26, .30, 1.30);
    strut(p, 'amber', [sx * 4.75, .25, sz * 5.33], [sx * 2.82, 7.38, sz * 2.38], .66, .69);
    strut(p, 'rib', [sx * 4.59, .37, sz * 5.22], [sx * 2.57, 5.96, sz * 2.20], .28);
    block(p, 'silver', sx * 2.83, 7.13, sz * 2.39, .70, .48, .68);
    for (const xx of [-.43, .43]) block(p, 'black', sx * 4.73 + xx, .325, sz * 5.35, .11, .05, .15);
  }
  for (const z of [-.86, .86]) {
    for (const y of [26.35, 28.36]) block(p, 'steel', 0, y, z, 11.44, .24, .23);
    for (let i = 0; i <= 8; i++) {
      const x = -5.6 + i * 1.40;
      block(p, 'rib', x, 27.35, z, .16, 2.02, .16);
      if (i < 8) {
        strut(p, 'rib', [x, 26.35, z], [x + 1.40, 28.36, z], .12);
        strut(p, 'steel', [x, 28.36, z], [x + 1.40, 26.35, z], .12);
      }
    }
  }
  for (const x of [-5.52, -2.76, 0, 2.76, 5.52])
    for (const y of [26.35, 28.36]) block(p, 'steel', x, y, 0, .22, .24, 1.88);
  for (const s of [-1, 1]) {
    profile(p, 'amber', [[s * 5.45, 26.30], [s * 6.40, 26.30], [s * 7, 27.87], [s * 7, 28.45],
      [s * 6.10, 28.45], [s * 5.78, 27.90], [s * 5.45, 27.90]], 1, -1);
    strut(p, 'steel', [s * 5.67, 28.34, 0], [s * 6.64, 29.76, 0], .30);
    block(p, 'rib', s * 6.63, 29.86, 0, .53, .28, .64);
    insulator(p, s * 6.10, 0, 24.50, 1.90);
  }
  // PowerConnection (ordinary drop) sits inside the mast at 12.1 m.
  block(p, 'steel', 0, 11.25, 0, .46, .20, 3.42);
  insulator(p, 0, 0, 11.35, .75);
  if (platform) towerLanding(p);
}

function towerLanding(p) {
  // Ring made of four separate walkable strips, with a real opening for the mast.
  for (const z of [-2.73, 2.73]) block(p, 'towerDeck', 0, 18.13, z, 9.50, .15, 1.89);
  for (const x of [-3.24, 3.24]) block(p, 'towerDeck', x, 18.13, 0, 3.02, .15, 3.68);
  for (const x of [-4.73, 4.73]) block(p, 'steel', x, 18.14, 0, .14, .30, 7.34);
  for (const z of [-3.66, 3.66]) {
    block(p, 'steel', 0, 18.14, z, 9.50, .30, .14);
    block(p, 'amber', 0, 18.30, z, 9.32, .05, .065);
  }
  for (const x of [-4.36, 4.36]) strut(p, 'steel', [x, 18.04, 0], [Math.sign(x) * 1.60, 15.80, 0], .20);
  for (const x of [-.38, .38]) {
    block(p, 'steel', x, 9.68, 3.75, .09, 19.24, .15);
    block(p, 'amber', x, 18.83, 3.74, .11, 1.04, .15);
  }
  for (let y = .30; y < 18.2; y += .43) block(p, 'rib', 0, y, 3.75, .78, .07, .11);
  for (let y = 3.6; y < 18; y += 3.5) for (const x of [-.38, .38])
    strut(p, 'steel', [x, y, 3.78], [x, y, 1.55], .09);
}

export function makePowerTower(p) { tower(p, false); }
export function makePowerTowerPlatform(p) { tower(p, true); }

function powerSwitch(p, priority) {
  slab(p, 'steel', 0, .10, 0, 1.45, .2, .86, .08);
  block(p, 'amber', 0, 1.02, -.04, 1.27, 1.95, .76);
  block(p, 'steel', 0, 1.62, -.17, 1.12, 1.4, .64);
  for (const s of [-1, 1]) {
    const x = s * .66;
    block(p, 'silver', x, 1.10, .36, .13, 2.19, .17);
    strut(p, 'amber', [s * .50, 1.35, -.18], [s * .86, 2.46, -.18], .25, .27);
    block(p, 'steel', s * .86, 2.22, .08, .28, .32, .28);
    block(p, 'silver', s * .86, 2.24, .227, .106, .095, .018);
    cylinder(p, 'amber', s * .84, 2.50, -.13, .11, .35);
    insulator(p, s * .84, -.13, 2.60, .40);
    const cable = [[s * .92, 2.23, -.03], [s * .82, 1.79, .28], [s * .73, .70, .43], [s * .52, .61, .47], [s * .38, .85, .48]];
    for (let i = 1; i < cable.length; i++) pipe(p, 'black', cable[i - 1], cable[i], .035, 7);
  }
  block(p, 'silver', 0, 2.11, .36, 1.35, .25, .20);
  block(p, 'signScreen', 0, 2.104, .474, 1.13, .147, .030);
  block(p, 'black', 0, 2.245, .438, 1.21, .065, .12);
  for (const x of [-.52, -.38, .38, .52]) block(p, 'hazardYellow', x, 2.25, .504, .067, .053, .01);
  block(p, 'silver', 0, 1.53, .403, 1.13, .88, .11);
  for (const s of [-1, 1]) {
    if (priority) {
      block(p, 'signScreen', s * .36, 1.55, .47, .22, .64, .03);
      for (let i = 0; i < 3; i++) block(p, i === 2 ? 'statusBlue' : 'rib', s * .36, 1.36 + i * .16, .492, .082, .026, .012);
    } else {
      for (let i = 0; i < 6; i++) block(p, 'rib', s * .36, 1.22 + i * .104, .465, .25, .033, .036);
    }
  }
  block(p, 'rib', 0, 1.62, .49, .39, .50, .12);
  profile(p, 'hazardYellow', [[-.070, 1.64], [.070, 1.64], [0, 1.77]], .556, .552);
  strut(p, 'silver', [0, 1.48, .51], [0, 1.33, .60], .075);
  block(p, 'scanRed', 0, 1.32, .595, .25, .06, .07);
  slab(p, 'silver', 0, .87, .40, .70, .42, .24, .05);
  if (priority) block(p, 'signScreen', 0, .95, .531, .46, .07, .02);
}

export function makePowerSwitch(p) { powerSwitch(p, false); }
export function makePriorityPowerSwitch(p) { powerSwitch(p, true); }

function slopedRail(p, rise, industrial, dir) {
  const raw = [];
  if (industrial) makeIndustrialRailing(raw);
  else for (const x of [-2, 2]) {
    const segment = [];
    modernRailingMake(segment);
    for (const part of segment) { part.geometry.translate(x, 0, 0); raw.push(part); }
  }
  // Unlike a rigid rotation this preserves vertical posts on every grade.
  const skew = new T.Matrix4().set(1, 0, 0, 0, dir * rise / 8, 1, 0, rise / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  for (const part of raw) { part.geometry.applyMatrix4(skew); p.push(part); }
}

export function makeModernRailingRamp(p, rise) { slopedRail(p, rise, false, 1); }
export function makeIndustrialRailingRamp(p, rise, side) { slopedRail(p, rise, true, side === 'R' ? 1 : -1); }

function sideStairs(p, right) {
  const sign = right ? 1 : -1, x = sign * 2.8, w = 2.4;
  const deck = (cx, y, z, width, depth) => {
    block(p, 'black', cx, y - .20, z, width, .4, depth);
    for (const s of [-1, 1]) {
      block(p, 'rib', cx + s * (width / 2 - .040), y - .085, z, .09, .16, depth - .028);
      block(p, 'silver', cx, y - .13, z + s * (depth / 2 - .040), width - .018, .09, .09);
    }
    const step = width / Math.round(width / 2);
    for (let i = 0; i < Math.round(width / 2); i++) {
      slab(p, 'stairPanel', cx - width / 2 + step * (i + .5), y - .006, z, step - .14, .065, depth - .19, .12);
      block(p, 'teal', cx - width / 2 + step * (i + .5), y - .045, z, step - .20, .06, depth - .23);
    }
  };
  deck(0, 2, -2.45, 8, 1.10); deck(x, 0, 2.35, w, 1.30);
  const n = 9, z0 = 1.70, z1 = -1.90;
  for (let i = 0; i < n; i++) {
    const d = (z0 - z1) / n, y = 2 * (i + 1) / n, z = z0 - d * (i + .5);
    block(p, 'steel', x, y - .105, z, w, .21, d + .012);
    block(p, 'rib', x, y + .01, z, w - .17, .022, d - .034);
    block(p, 'silver', x, y + .02, z + d * .42, w - .15, .04, .045);
    if (i === 0 || i === n - 1) for (let j = 0; j < 10; j++)
      block(p, j % 2 ? 'black' : 'hazardYellow', x + (j - 4.5) * .22, y - .05, z + d * .51, .22, .082, .02);
  }
  for (const s of [-1, 1]) {
    const sx = x + s * (w / 2 - .07);
    strut(p, 'steel', [sx, -.19, z0 + .08], [sx, 1.87, z1 - .08], .27, .14);
    strut(p, 'silver', [sx, -.22, z0 + .1], [sx, 1.82, z1 - .1], .10, .16);
  }
}

export function makeSideStairsLeft(p) { sideStairs(p, false); }
export function makeSideStairsRight(p) { sideStairs(p, true); }

const JUMP_ANGLES = [25, 0, 45, 65, 90];

function jump(p, angle) {
  slab(p, 'black', 0, .13, 0, 5.96, .26, 6, .31);
  slab(p, 'steel', 0, .32, -.42, 5.58, .17, 4.46, .26);
  for (const s of [-1, 1]) {
    const x = s * 2.14;
    pipe(p, 'silver', [x, .55, -2.45], [x, .55, 1.25], .19);
    pipe(p, 'rib', [x, .54, 1.25], [x * .72, .53, 1.67], .16);
    cylinder(p, 'silver', x, .53, 1.30, .27, .19);
  }
  for (let i = 0; i < 3; i++)
    block(p, 'rib', 0, .2 + i * .19, 2.68 - i * .38, 4.43, .17, .61);
  insulator(p, -2.57, -1.04, .89, .95);
  cylinder(p, 'amber', -2.57, .67, -1.04, .17, .50);
  block(p, 'steel', 2.31, .54, -.80, .60, .34, .72);
  const pivotY = 1.02, pivotZ = 1.42, rad = angle * Math.PI / 180;
  const plate = [];
  slab(plate, 'amber', 0, -.125, -1.95, 4.85, .25, 3.84, .23);
  // A perforated skin sits in a recessed frame. The dark undertray behind
  // the real apertures provides contrast, without extruding every hole rim.
  const shape = new T.Shape();
  const corners = [[-2.21, -.24], [2.21, -.24], [2.34, .02], [2.34, 3.48], [2.13, 3.67], [-2.13, 3.67], [-2.34, 3.48], [-2.34, .02]];
  shape.moveTo(...corners[0]); for (const c of corners.slice(1)) shape.lineTo(...c); shape.closePath();
  for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) {
    const hole = new T.Path(); hole.absarc((i - 5) * .385, .20 + j * .438, .110, 0, 2 * Math.PI, true);
    shape.holes.push(hole);
  }
  const panel = new T.ExtrudeGeometry(shape, { depth: .07, bevelEnabled: false, curveSegments: 3 });
  panel.rotateX(-Math.PI / 2).translate(0, .04, -.20);
  plate.push({ key: 'silver', geometry: panel });
  block(plate, 'black', 0, -.009, -1.94, 4.52, .04, 3.51);
  pipe(plate, 'silver', [-2.25, -.04, 0], [2.25, -.04, 0], .16);
  for (const x of [-1.90, -.7, .7, 1.90]) block(plate, 'rib', x, .07, -.07, .43, .16, .25);
  for (const part of plate) { part.geometry.rotateX(rad).translate(0, pivotY, pivotZ); p.push(part); }
  for (const x of [-1.72, 1.72]) {
    const top = [x, pivotY + 2.42 * Math.sin(rad) - .20 * Math.cos(rad), pivotZ - 2.42 * Math.cos(rad) - .20 * Math.sin(rad)];
    pipe(p, 'steel', [x, .40, -1.48], top, .18);
    const middle = top.map((v, i) => (v + [x, .4, -1.48][i]) / 2);
    pipe(p, 'silver', middle, top, .10);
  }
}

// The catalogue maker receives an optional saved length as second
// argument, never a tilt angle; anything outside the five authored
// tilts keeps the default 25 degrees, as in the v36 catalogue.
export function makeJumpPad(p, version) {
  const angle = Number(version);
  jump(p, JUMP_ANGLES.includes(angle) ? angle : 25);
}

function landing(p) {
  slab(p, 'steel', 0, .34, 0, 9.7, .65, 9.78, 1.68);
  slab(p, 'silver', 0, .61, 0, 9.62, .155, 9.64, 1.65);
  slab(p, 'teal', 0, .70, 0, 9.30, .11, 9.32, 1.68);
  for (const [x, z, w, d] of [[0, 4.85, 2.34, 1.25], [4.56, 0, 1.07, 1.29], [-4.56, 0, 1.07, 1.29]]) {
    slab(p, 'steel', x, .27, z, w, .54, d, .20);
    slab(p, 'amber', x, .61, z, w, .17, d, .20);
    block(p, 'lampWhite', x, .706, z, .37, .022, .083);
  }
  const turn = (r, h, y, mat, top = r) => p.push({ key: mat, geometry: new T.CylinderGeometry(top, r, h, 44).translate(0, y, 0) });
  turn(3.97, .18, .83, 'amber');
  turn(3.69, .17, .90, 'black');
  turn(3.41, 2.35, 2.14, 'jellyPaint', 3.67);
  turn(3.59, .08, 3.34, 'jellySurface');
  const rim = new T.TorusGeometry(4.02, .055, 7, 56).rotateX(Math.PI / 2).translate(0, 2.94, 0);
  p.push({ key: 'silver', geometry: rim });
  strut(p, 'steel', [-4.2, .74, -.23], [-4.54, 3.9, -.36], .25);
  strut(p, 'amber', [-4.29, .81, -.23], [-4.47, 2.71, -.36], .30);
  for (const dz of [-.24, .24])
    strut(p, 'rib', [-4.48, 2.40, -.36 + dz], [-4.62, 4.40, -.36 + dz], .13);
  block(p, 'teal', -4.57, 4.51, -.36, .56, .38, .78);
  strut(p, 'silver', [-4.61, 2.94, -.36], [-3.99, 2.94, -.36], .09);
}

export function makeLandingPad(p) { landing(p); }
