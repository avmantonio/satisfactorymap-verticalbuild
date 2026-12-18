// Source: verticalbuild-visor-3d-v34/dist/facility-forms.js (signs, lights,
// power storage, wall outlets). Migrated 2026-12-11 from the v34 catalogue.
// Authored study, not an extracted game mesh. Sign casing thickness is
// estimated from the catalogue icon (see facility spec notes in the zip).
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save (see README.md).
import * as T from '../vendor/three.module.min.js';
import { block, cylinder, pipe, profile, slab, strut } from './primitives.js';

function sign(p, w, h, d) {
  const b = Math.min(.085, h * .055, w * .055);
  const rim = .52 * d;
  profile(p, 'steel', [[-w / 2 + b, 0], [w / 2 - b, 0], [w / 2, b], [w / 2, h - b], [w / 2 - b, h], [-w / 2 + b, h], [-w / 2, h - b], [-w / 2, b]], d * .34, -d / 2);
  block(p, 'signScreen', 0, h / 2, d * .40, w - b * 2, h - b * 2, d * .10);
  for (const x of [-w / 2 + b / 2, w / 2 - b / 2]) {
    block(p, 'rib', x, h / 2, d * .22, b, h - b * 1.6, rim);
  }
  for (const y of [b / 2, h - b / 2]) block(p, 'edge', 0, y, d * .33, w - 2 * b, b, d * .32);
  for (const y of [h * .18, h * .82]) block(p, 'black', 0, y, -d * .46, w * .86, b * .72, d * .08);
  // Single illuminated bar keeps the sign readable without 54 glyph cubes.
  block(p, 'lampWhite', 0, h * .51, d * .45, (w - b * 2) * .62, Math.min(h * .14, .28), d * .006);
}

export function makeSignSmall(parts) { sign(parts, 2, .5, .15); }
export function makeSignSmallWide(parts) { sign(parts, 3, .5, .15); }
export function makeSignSmallVeryWide(parts) { sign(parts, 4, .5, .15); }
export function makeSignSquareTiny(parts) { sign(parts, .5, .5, .13); }
export function makeSignSquareSmall(parts) { sign(parts, 1, 1, .16); }
export function makeSignSquare(parts) { sign(parts, 2, 2, .18); }
export function makeSignMedium(parts) { sign(parts, 2, 1, .15); }
export function makeSignPortrait(parts) { sign(parts, 2, 3, .17); }
export function makeSignLarge(parts) { sign(parts, 8, 4, .23); }
export function makeSignHuge(parts) { sign(parts, 16, 8, .30); }

// Sign poles: one prism post under the matching standalone panel. No
// clearance entry exists for these classes, so pole heights are authored.
function signOnPole(p, maker, poleH) {
  block(p, 'steel', 0, poleH / 2, 0, .18, poleH, .18);
  const panel = [];
  maker(panel);
  for (const part of panel) { part.geometry.translate(0, poleH, 0); p.push(part); }
}
export function makeSignPoleSmall(parts) { signOnPole(parts, makeSignSmall, 1.6); }
export function makeSignPoleMedium(parts) { signOnPole(parts, makeSignMedium, 2.0); }
export function makeSignPolePortrait(parts) { signOnPole(parts, makeSignPortrait, 1.6); }
export function makeSignPoleLarge(parts) { signOnPole(parts, makeSignLarge, 3.0); }
export function makeSignPoleHuge(parts) { signOnPole(parts, makeSignHuge, 4.0); }

function ceiling(p) {
  for (const z of [-5.82, 5.82]) block(p, 'edge', 0, .66, z, 12, .29, .36);
  for (const x of [-5.35, -2.675, 0, 2.675, 5.35]) {
    block(p, 'steel', x, .47, 0, 1.30, .42, 12);
    for (const z of [-3.91, 0, 3.91]) block(p, 'lampWhite', x, .10, z, 1.07, .20, 3.77);
    for (const z of [-1.955, 1.955]) block(p, 'rib', x, .16, z, 1.30, .30, .14);
  }
  block(p, 'steel', 0, .86, -4.73, 1.54, .28, 1.03);
  pipe(p, 'orange', [0, .80, -4.5], [0, .78, -3.78], .18);
}

function street(p) {
  const mast = -1.58;
  slab(p, 'steel', 0, .12, mast, 1, .24, 1, .12);
  for (const [lo, hi, r, key] of [[.24, 2.6, .22, 'black'], [2.6, 5.35, .14, 'rib'], [5.35, 7.83, .11, 'steel']])
    cylinder(p, key, 0, (lo + hi) / 2, mast, r, hi - lo);
  for (const y of [2.51, 5.29, 7.62]) cylinder(p, 'silver', 0, y, mast, .175, .17);
  block(p, 'orange', 0, 7.83, mast, .47, .55, .42);
  strut(p, 'orange', [0, 7.32, mast], [0, 8.06, -1.12], .18);
  pipe(p, 'steel', [0, 8.03, -1.12], [0, 9.80, 1.87], .085);
  slab(p, 'steel', 0, 9.88, 2.09, .59, .24, .65, .11);
  slab(p, 'lampWhite', 0, 9.71, 2.09, .45, .10, .49, .09);
  pipe(p, 'black', [.17, 7.95, -1.66], [.24, 7.16, -1.57], .04);
  pipe(p, 'black', [.24, 7.16, -1.57], [.19, 7.4, -1.19], .04);
}

function floodLamp(p, w, h, cy, cz, tilt) {
  const out = [];
  block(out, 'steel', 0, 0, 0, w, h, .34);
  block(out, 'black', 0, 0, .20, w * .965, h * .9, .11);
  for (const y of [-h * .225, h * .225]) for (let i = 0; i < 16; i++)
    block(out, 'lampWhite', (i - 7.5) * w * .057, y, .274, w * .038, h * .34, .045);
  for (const y of [-h / 2 + .045, 0, h / 2 - .045]) block(out, 'rib', 0, y, .245, w, .09, .15);
  for (const x of [-w / 2 + .045, w / 2 - .045]) block(out, 'rib', x, 0, .245, .09, h, .15);
  for (const part of out) {
    part.geometry.rotateX(tilt).translate(0, cy, cz);
    p.push(part);
  }
}
function wallFlood(p) {
  block(p, 'orange', 0, .65, -.66, 1.76, 1.3, .48);
  block(p, 'steel', 0, .72, -.18, 1.6, .63, .67);
  for (const x of [-.72, .72]) strut(p, 'black', [x, .28, -.52], [x, 1.60, .36], .34, .42);
  pipe(p, 'rib', [-1.01, 1.24, .39], [1.01, 1.24, .39], .26, 16);
  floodLamp(p, 8, 3.75, 3.14, .48, .13);
}
function floodTower(p) {
  for (const x of [-2.88, 2.88]) for (const z of [-2.88, 2.88]) {
    slab(p, 'edge', x, .22, z, 2.24, .44, 2.24, .22);
    strut(p, 'steel', [x, .39, z], [x * .27, 2.18, z * .27], .40, .43);
  }
  slab(p, 'orange', 0, .60, 0, 2.05, 1.20, 2.09, .26);
  slab(p, 'black', 0, 2.02, 0, 1.51, 1.86, 1.52, .13);
  const lower = 2.87, upper = 29.86, spread = .67;
  for (const x of [-spread, spread]) for (const z of [-spread, spread])
    strut(p, 'steel', [x, lower, z], [x, upper, z], .16);
  for (let i = 0; i < 12; i++) {
    const y = lower + (upper - lower) * i / 12, h = (upper - lower) / 12;
    for (const s of [-1, 1]) {
      strut(p, 'rib', [-spread, y, s * spread], [spread, y + h, s * spread], .11);
      strut(p, 'rib', [s * spread, y, spread], [s * spread, y + h, -spread], .11);
      strut(p, 'steel', [-spread, y, s * spread], [spread, y, s * spread], .10);
      strut(p, 'steel', [s * spread, y, -spread], [s * spread, y, spread], .10);
    }
  }
  slab(p, 'orange', 0, 30.05, 0, 2.35, .41, 1.85, .20);
  for (const x of [-.94, .94]) strut(p, 'black', [x, 30.1, -.31], [x, 31.13, .14], .35);
  floodLamp(p, 8, 3.48, 32.19, 0, .08);
}

export function makeCeilingLight(parts) { ceiling(parts); }
export function makeStreetLight(parts) { street(parts); }
export function makeFloodlightWall(parts) { wallFlood(parts); }
export function makeFloodlightPole(parts) { floodTower(parts); }

function ringsY(p, x, y, z, r) {
  cylinder(p, 'black', x, y, z, r * .82, .45);
  for (let i = 0; i < 4; i++) cylinder(p, 'steel', x, y - .16 + i * .10, z, r, .05);
}
function lightControls(p) {
  slab(p, 'steel', 0, .10, 0, 2, .20, 1, .13);
  block(p, 'orange', 0, .50, 0, 1.52, .93, .82);
  block(p, 'black', 0, .56, .421, .18, .88, .044);
  block(p, 'orange', 0, 1.46, -.04, 1.70, 1.07, .80);
  block(p, 'edge', 0, 1.73, .38, 1.36, .29, .13);
  block(p, 'black', 0, 1.74, .464, 1.19, .19, .035);
  const panel = new T.BoxGeometry(1.54, .54, .13).rotateX(-.56).translate(0, 1.25, .302);
  p.push({ key: 'steel', geometry: panel });
  for (const x of [-.53, -.43, .42, .53]) cylinder(p, x < 0 ? 'amber' : 'bufferBlue', x, 1.28, .455, .05, .08);
  for (const [x, y] of [[-.76, 2.71], [.79, 2.34]]) {
    block(p, 'orange', x, (y + 1.65) / 2, -.06, .37, y - 1.65, .41);
    ringsY(p, x, y, -.06, .18);
    cylinder(p, 'silver', x, y + .235, -.06, .10, .11);
  }
}

export function makeLightsControlPanel(parts) { lightControls(parts); }

function storagePlinth(p) {
  // One continuous clipped-square perimeter. Each raised central bridge clears the
  // recess visible under the silver mounting tab, while the four corners meet the floor.
  const edge = [];
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    for (const [x, y] of [[-2.13, 0], [-1.32, 0], [-.61, .74], [.61, .74], [1.32, 0], [2.13, 0]])
      edge.push([c * x + s * 2.997, y, c * 2.997 - s * x]);
  }
  const inner = ([x, y, z]) => [x * .79, y, z * .79];
  const up = ([x, y, z]) => [x, y + .29, z];
  function quad(key, a, b, c, d) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals();
    p.push({ key, geometry: g });
  }
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length], u = inner(a), v = inner(b);
    quad('steel', up(a), up(b), up(v), up(u));
    quad('edge', a, b, up(b), up(a));
    quad('black', up(u), up(v), v, u);
    quad('black', a, u, v, b);
    if (a[1] !== 0 || b[1] !== 0) continue;
    const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), n = Math.ceil(len / .18);
    const point = (t, y) => [a[0] + t * dx - dz * .003 / len, y, a[2] + t * dz + dx * .003 / len];
    for (let k = 0; k < n; k++) {
      const start = k / n, end = start + .42 / n, slant = .45 / n;
      quad('hazardYellow', point(start, .065), point(end, .065), point(end + slant, .239), point(start + slant, .239));
    }
  }
  cylinder(p, 'black', 0, .21, 0, 2.08, .42);
  cylinder(p, 'steel', 0, .54, 0, 1.98, .32, 2.08);
  cylinder(p, 'edge', 0, 1.14, 0, 1.94, 1.18);
  cylinder(p, 'rib', 0, 1.78, 0, 2.03, .30);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a), z = Math.cos(a);
    // Broad pressed ribs hug the central body all the way down into the plinth.
    const local = [];
    block(local, 'steel', 0, 1.39, 2.02, .48, 2.00, .30);
    strut(local, 'rib', [0, .19, 2.98], [0, .60, 2.17], .50, .27);
    block(local, 'edge', 0, 2.31, 2.06, .64, .37, .36);
    block(local, 'rib', 0, 2.48, 2.13, .48, .16, .28);
    for (const { key, geometry } of local) p.push({ key, geometry: geometry.rotateY(a) });
    const b = i * Math.PI / 2;
    const cap = new T.BoxGeometry(.79, .15, .51).translate(0, 1.02, 2.43).rotateY(b);
    p.push({ key: 'silver', geometry: cap });
  }
}

function powerStorage(p) {
  storagePlinth(p);
  cylinder(p, 'steel', 0, 2.23, 0, 2.06, 1.06, 1.55);
  cylinder(p, 'black', 0, 4.47, 0, 2.21, 3.72);
  cylinder(p, 'steel', 0, 6.53, 0, 2.25, .42);
  cylinder(p, 'bufferBlue', 0, 7.89, 0, 2.32, .35);
  cylinder(p, 'orange', 0, 8.77, 0, 2.45, 1.36);
  cylinder(p, 'orange', 0, 9.46, 0, 2.29, .65);
  cylinder(p, 'rib', 0, 9.84, 0, 1.99, .15);
  for (const side of [-1, 1]) {
    for (const x of [-.99, .99]) {
      block(p, 'orange', x, 6.05, side * 1.95, .42, 3.41, .60);
      block(p, 'steel', x, 4.20, side * 1.98, .52, 1.06, .61);
      block(p, 'edge', x, 8.95, side * 2.19, .31, .35, .24);
    }
    block(p, 'rib', 0, 6.36, side * 2.06, .63, 2.07, .54);
    block(p, 'silver', 0, 6.39, side * 2.343, .43, 1.80, .08);
    block(p, 'steel', 0, 6.35, side * 2.389, .27, 1.54, .02);
  }
  block(p, 'orange', -.93, 10.03, .76, .65, .64, .64);
  cylinder(p, 'steel', -.93, 10.48, .76, .24, .50);
  for (let i = 0; i < 6; i++) cylinder(p, 'black', -.93, 10.66 + .22 * i, .76, .24, .10);
  cylinder(p, 'silver', -.93, 11.91, .76, .22, .18);
  pipe(p, 'black', [-.93, 9.83, 1.04], [-.93, 8.49, 2.43], .075);
}

export function makePowerStorageMk1(parts) { powerStorage(parts); }

function wallOutlet(p, tier, double) {
  // Saved contacts lie on local X, measured from the wall pivot.
  const cy = 0;
  const socket = (side) => {
    const z = (d) => side * d * (double ? .70 : .80) / .725;
    const rod = (key, lo, hi, r, r2 = r) => pipe(p, key, [0, cy, z(lo)], [0, cy, z(hi)], r, 10, r2);
    rod('black', 0, .65, .311, .247);
    rod('edge', 0, .14, .400);
    rod('steel', .26, .34, .34);
    rod('silver', .638, .693, .271);
    rod('black', .692, .716, .225);
    if (tier > 1) {
      const half = tier === 2 ? .455 : .52;
      block(p, 'steel', 0, cy, z(-.037), half * 2, tier === 2 ? .90 : .78, .090);
      if (tier === 3) for (const x of [-.39, .39])
        block(p, 'rib', x, cy, z(-.025), .26, 1.04, .095);
      if (tier === 3) for (const x of [-.157, .157]) block(p, 'statusBlue', x, cy - .128, z(.718), .048, .05, .013);
    }
  };
  if (double) {
    pipe(p, 'black', [0, cy, -.30], [0, cy, .30], .33, 10);
    socket(-1);
  }
  socket(1);
}

export function makePowerPoleWall(parts) { wallOutlet(parts, 1, false); }
export function makePowerPoleWallDouble(parts) { wallOutlet(parts, 1, true); }
export function makePowerPoleWallMk2(parts) { wallOutlet(parts, 2, false); }
export function makePowerPoleWallDoubleMk2(parts) { wallOutlet(parts, 2, true); }
export function makePowerPoleWallMk3(parts) { wallOutlet(parts, 3, false); }
export function makePowerPoleWallDoubleMk3(parts) { wallOutlet(parts, 3, true); }
