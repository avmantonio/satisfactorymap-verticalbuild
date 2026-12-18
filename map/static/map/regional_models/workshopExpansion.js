// Source: verticalbuild-visor-3d-v36/dist/workshop-expansion-forms.js
// (crafting bench, equipment workshop, biomass burners). Migrated 2026-12-15
// from the v36 catalogue ("r35" delivery). Authored study, not an extracted
// game mesh. The HUB bench/burner variants reuse the standalone forms; the
// legacy manual burner keeps the automated shell without the belt port.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save (see README.md).
import { block, pipe, profile, slab, strut, port } from './primitives.js';

const sides = [-1, 1];

function caution(p, x, y, z, w, h) {
  block(p, 'black', x, y, z, w, h, .06);
  for (let a = -w / 2 + h; a < w / 2 - h; a += h * 1.65)
    profile(p, 'hazardYellow', [[x + a - h * .65, y - h * .45], [x + a + .08 * h, y - h * .45], [x + a + .72 * h, y + h * .45], [x + a, y + h * .45]], z + .041, z + .03);
}

function screen(p, x, y, z, w, h) {
  block(p, 'black', x, y, z, w, h, .09);
  block(p, 'signScreen', x, y, z + .05, w * .86, h * .84, .03);
  for (let i = 0; i < 3; i++) block(p, i ? 'teal' : 'statusBlue', x - w * (.05 + .05 * i), y + h * (.21 - .19 * i), z + .07, w * (.65 - i * .1), h * .06, .015);
}

function bench(p, hub) {
  slab(p, 'steel', 0, .075, 0, 6, .15, 3, .25);
  slab(p, 'rib', 0, .16, 0, 5.78, .04, 2.8, .17);
  caution(p, 0, .085, 1.459, 5.46, .15);
  slab(p, 'towerDeck', 0, .194, 0, 4.32, .03, 2.34, .12);
  for (const s of sides) {
    const x = s * 2.58;
    block(p, 'steel', x, .91, 0, .55, .21, 1.55);
    for (const t of sides) {
      strut(p, 'steel', [x, .18, t * 1.28], [x, .915, t * .7], .46, .245);
      block(p, 'rib', x, .2, t * 1.24, .59, .12, .29);
      block(p, 'black', x, .46, t * .54, .32, .56, .14);
    }
    block(p, 'black', x, 1.06, 0, .6, .1, 1.53);
    block(p, 'rib', x, 1.135, 0, .45, .06, 1.45);
  }
  slab(p, 'steel', 0, .31, 0, 3.84, .2, .95, .1);
  block(p, 'rib', 0, .74, 0, 3.66, .73, .86);
  for (let i = 0; i < 4; i++) {
    const x = -1.32 + i * .88;
    block(p, 'steel', x, .73, .45, .83, .65, .06);
    if (i !== 2) {
      for (let j = 0; j < 3; j++) {
        block(p, 'rib', x, .95 - .207 * j, .49, .77, .17, .03);
        block(p, 'black', x, .99 - .207 * j, .51, .32, .034, .025);
      }
    } else {
      block(p, 'black', x, .74, .49, .74, .59, .04);
      for (const t of sides) for (let j = 0; j < 3; j++)
        pipe(p, j === 2 ? 'amber' : 'orange', [x + t * .16, .56 + j * .174, .54], [x + t * .16, .56 + j * .174, .46], .067);
    }
  }
  slab(p, 'silver', 0, 1.142, 0, 3.9, .115, 1.16, .08);
  slab(p, 'towerDeck', -.12, 1.21, 0, 2.4, .03, .79, .07);
  for (const t of sides) {
    block(p, 'scanRed', -1.3 + t * .16, 1.32, .05, .13, .245, .28);
    block(p, 'silver', -1.3 + t * .16, 1.45, .05, .14, .035, .3);
  }
  pipe(p, 'steel', [-1.62, 1.34, .05], [-.96, 1.34, .05], .04);
  block(p, 'steel', 1.64, 1.62, -.075, .61, .88, .7);
  screen(p, 1.62, 1.66, .295, .53, .39);
  for (const t of sides) {
    const z = t * .375;
    profile(p, 'orange', [[1.47, 1.12], [2.1, 1.12], [2.1, 2.59], [1.68, 3], [-2.08, 3], [-2.08, 2.85], [1.32, 2.85], [1.47, 2.62]], z + .076, z - .076);
    block(p, 'steel', -.38, 2.797, z, 3.36, .12, .085);
    for (let i = 0; i < 6; i++) block(p, 'silver', -1.92 + i * .603, 2.92, z + t * .09, .047, .05, .035);
  }
  block(p, 'steel', 1.81, 2.06, 0, .54, .99, .71);
  block(p, 'orange', 2.09, 1.845, 0, .11, 1.41, .84);
  block(p, 'black', -.32, 2.781, 0, 3.5, .13, .6);
  block(p, 'lampWhite', -.32, 2.704, 0, 3.28, .035, .33);
  for (const x of [-1.97, -.72, .62, 1.44]) block(p, 'rib', x, 2.94, 0, .095, .099, .75);
  if (hub) for (const s of sides) block(p, 'steel', 2.18 * s, .36, -1.38, .43, .48, .24);
}

export function makeCraftingBench(p) { bench(p, false); }
export function makeCraftingBenchHub(p) { bench(p, true); }

function workshop(p) {
  slab(p, 'steel', 0, .15, 0, 10, .3, 7, .32);
  slab(p, 'rib', 0, .326, 0, 9.76, .056, 6.82, .28);
  caution(p, 0, .155, 3.459, 9.31, .22);
  for (const t of sides) {
    profile(p, 'steel', [[-2.8, 3.57], [2.69, 3.57], [1.04, 4.85], [-2.8, 4.85]], .1, -.1);
    p.at(-1).geometry.rotateY(Math.PI / 2).translate(4.37 * t, 0, 0);
    for (let i = 0; i < 5; i++) block(p, 'rib', 4.49 * t, 3.63 + i * .168, .88, .07, .071, 2.95);
    block(p, 'amber', 3.42 * t, .365, 0, .115, .023, 6.41);
    for (const z of [-2.66, 0, 2.66]) {
      block(p, 'steel', 4.38 * t, 2.12, z, .37, 3.72, .31);
      strut(p, 'rib', [4.87 * t, .29, z], [4.34 * t, 1.24, z], .24, .64);
    }
    for (const z of [-1.32, 1.32]) {
      const x = 4.38 * t;
      block(p, 'steel', x, 2.05, z, .22, 3.45, 2.4);
      for (const y of [1.74, 2.96]) block(p, 'orange', 4.52 * t, y, z, .15, 1.02, 2.26);
      for (let j = 0; j < 5; j++) block(p, 'rib', 4.54 * t, .58 + .112 * j, z, .12, .04, 1.92);
      block(p, 'steel', 4.62 * t, 2.3, z, .15, .21, .51);
    }
    block(p, 'rib', 4.75 * t, 2.94, 1.35, .29, .76, 1.23);
    for (let j = 0; j < 4; j++) block(p, 'steel', 4.91 * t, 2.79 + j * .093, 1.47, .03, .046, .67);
    block(p, 'steel', 2.66 * t, 2.026, -2.68, 3.6, 3.44, .25);
    block(p, 'orange', 2.66 * t, 2.08, -2.83, 3.29, 1.92, .11);
    block(p, 'silver', .89 * t, 1.7, -2.66, .14, 2.7, .44);
    block(p, 'silver', 4.32 * t, 2.19, 2.89, .32, 3.74, .23);
    block(p, 'orange', 4.32 * t, 2.24, 3.017, .11, 1.05, .042);
    for (let j = 0; j < 3; j++) block(p, j ? 'amber' : 'signalGreen', 4.32 * t, 3.77 - j * .16, 3.025, .11, .096, .07);
    block(p, 'steel', 2.72 * t, .864, -1.85, 2.94, 1.01, 1.13);
    block(p, 'silver', 2.72 * t, 1.41, -1.85, 3.04, .135, 1.22);
    for (let j = 0; j < 3; j++) {
      block(p, 'rib', 2.86 * t, .64 + j * .264, -1.27, 1.66, .22, .058);
      block(p, 'black', 2.86 * t, .68 + j * .264, -1.23, .67, .045, .04);
    }
    block(p, 'steel', 3.79 * t, .86, -.28, .81, 1, 2.18);
    block(p, 'rib', 3.79 * t, 1.405, -.28, .95, .115, 2.24);
    if (t === 1) screen(p, 2.62, 2.29, -2.48, 2.21, 1.26);
    else for (let i = 0; i < 5; i++) {
      const x = -3.65 + i * .5;
      block(p, 'rib', x, 2.46, -2.45, .095, .74, .12);
      block(p, 'amber', x, 2.08, -2.45, .13, .36, .14);
    }
  }
  block(p, 'steel', 0, 3.41, -2.68, 1.8, .82, .27);
  block(p, 'silver', 0, 3, -2.67, 1.94, .14, .43);
  block(p, 'lampWhite', 0, 3.25, -2.514, .82, .11, .06);
  for (const x of [-4.34, -2.08, 2.08, 4.34]) {
    strut(p, 'steel', [x, 3.66, -2.7], [x, 4.84, -1.04], .19, .23);
    block(p, 'steel', x, 4.84, .9, .19, .25, 4);
    block(p, 'lampWhite', x, 4.69, .56, .136, .06, 2.32);
  }
  for (const x of [-3.22, 0, 3.22]) {
    const w = x === 0 ? 3.98 : 2.04;
    strut(p, 'steel', [x, 3.7, -2.7], [x, 4.89, -1.04], w, .13);
    block(p, 'rib', x, 4.87, .88, w, .18, 3.84);
    for (let i = 0; i < 4; i++) block(p, 'silver', x, 4.98, -.55 + i * .94, w * .77, .04, .085);
  }
  block(p, 'steel', 0, 4.39, 2.76, 8.82, 1.03, .32);
  block(p, 'silver', 0, 4.89, 2.84, 8.95, .22, .36);
  for (let j = 0; j < 4; j++) block(p, 'rib', 0, 3.88 + j * .125, 2.949, 8.3, .08, .09);
  for (const s of sides) block(p, 'orange', 4.39 * s, 4.65, .92, .25, .48, 3.87);
}

export function makeEquipmentWorkshop(p) { workshop(p); }

function burner(p, mode) {
  const auto = mode === 'belt', hub = mode === 'hub';
  const drum = (k, x, z, y, r, h, r2 = r, n = 12) => pipe(p, k, [x, y - h / 2, z], [x, y + h / 2, z], r2, n, r);
  slab(p, 'steel', 0, .15, 0, 8, .3, 8, .44);
  slab(p, 'rib', 0, .31, 0, 7.8, .1, 7.8, .42);
  slab(p, 'black', .17, .51, -.21, 6.79, .32, 5.92, .73);
  for (const s of sides) {
    slab(p, 'steel', s * 2.17, 1.23, -.41, 1.59, 1.39, 4.73, .31);
    slab(p, 'orange', s * 2.17, 1.2, -.41, 1.68, .76, 4.76, .33);
    for (const dx of [-.36, 0, .36]) block(p, 'rib', s * 2.17 + dx, 1.14, 1.99, .14, .86, .16);
  }
  // Combustion vessel and its vertical inspection slits.
  const x = .91, z = -.64;
  drum('steel', x, z, 4.68, 2.3, 5.56);
  for (const y of [2.01, 7.33]) drum('black', x, z, y, 2.53, .48);
  drum('rib', x, z, 7.69, 2.03, .37, 2.47);
  drum('steel', x, z, 7.93, 1.67, .18);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .43;
    for (const [k, r, w, h] of [['silver', 2.26, .385, 4.95], ['orange', 2.55, .175, 4.57], ['lampWhite', 2.68, .063, 4.29]])
      drum(k, x + r * Math.sin(a), z + r * Math.cos(a), 4.65, w, h, w, 8);
  }
  drum('black', x, z, 8.33, .49, .71);
  for (let j = 0; j < 4; j++) drum('rib', x, z, 8.11 + j * .16, .57, .062);
  // Smaller ribbed feed chamber with exposed helix and flanged return.
  const fx = -2.16, fz = .94;
  drum('black', fx, fz, 3.95, 1.06, 4.47);
  for (const y of [1.96, 4.93, 5.22, 6.48, 7.35]) drum('silver', fx, fz, y, 1.32, .19);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const pos = (angle, y) => [fx + 1.058 * Math.sin(angle), y, fz + 1.058 * Math.cos(angle)];
    pipe(p, 'rib', pos(a, 5.25), pos(a + .54, 6.45), .24, 7);
    if (i % 2 === 0) pipe(p, 'steel', pos(a, 2.04), pos(a, 4.98), .131, 8);
  }
  drum('orange', fx, fz, 6.925, 1.19, .8, 1.19, 16);
  drum('steel', fx, fz, 7.63, .76, .43, 1.11);
  drum('rib', fx, fz, 7.89, .62, .12);
  const bend = [[fx, 7.89, fz], [fx, 8.46, fz], [-1.95, 8.66, fz], [-1.09, 8.66, fz], [-.88, 8.44, fz], [-.88, 6.25, fz]];
  for (let i = 1; i < bend.length; i++) pipe(p, 'silver', bend[i - 1], bend[i], .167);
  for (const y of [7.95, 8.25]) drum('steel', fx, fz, y, .213, .1);
  drum('steel', -2.26, -1.58, 3.43, .89, 5.52);
  drum('rib', -2.26, -1.58, 6.35, .67, .33, .9);
  for (let j = 0; j < 5; j++) drum('black', -2.26, -1.58, 6.63 + j * .17, .39, .095);
  slab(p, 'steel', .02, 3.24, 1.68, 2.47, 3.96, 1.62, .26);
  block(p, 'orange', .02, 4.96, 2.04, 2.17, .6, 1.13);
  block(p, 'black', .02, 3.79, 2.55, 2.04, 1.61, .3);
  screen(p, .02, 4.08, 2.74, 1.49, .68);
  block(p, 'silver', .02, 3.18, 2.92, 2.06, .27, .91);
  caution(p, .02, 3.18, 3.396, 1.97, .23);
  block(p, 'steel', -.56, 5.82, 1.88, .48, 1.22, .49);
  drum('rib', -.56, 1.88, 7.78, .13, 3.09);
  drum('signalGreen', -.56, 1.88, 9.57, .108, .8);
  drum('silver', -.56, 1.88, 9.96, .154, .08);
  if (auto) {
    slab(p, 'steel', 0, 1.5, 2.63, 2.69, 2.32, 2.04, .13);
    port(p, 0, 1.48, 3.77, 2.17, 1.58, 1);
    for (const s of sides) block(p, 'orange', s * 1.27, 1.45, 3.16, .14, 1.31, 1.34);
  } else {
    slab(p, 'steel', 0, 1.37, 1.92, 2.91, 1.54, 1.15, .13);
    for (let j = 0; j < 7; j++) block(p, 'rib', 0, .94 + j * .152, 2.52, 2.52, .079, .14);
    slab(p, 'rib', 0, .62, 2.94, 4.23, .34, 1.24, .13);
    caution(p, 0, .65, 3.55, 3.62, .19);
  }
  if (hub) for (const { geometry } of p) geometry.scale(.75, .75, .75);
}

export function makeBiomassBurner(p) { burner(p, 'belt'); }
export function makeBiomassBurnerLegacy(p) { burner(p, 'manual'); }
export function makeBiomassBurnerHub(p) { burner(p, 'hub'); }
