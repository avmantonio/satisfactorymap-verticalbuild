// Source: verticalbuild-visor-3d-v36/dist/research-expansion-forms.js
// (MAM, AWESOME Shop). Migrated 2026-12-15 from the v36 catalogue
// ("r35" delivery). Authored study, not an extracted game mesh.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save (see README.md).
import * as T from '../vendor/three.module.min.js';
import { block, cylinder, pipe, profile, slab, strut } from './primitives.js';

function mam(parts) {
  // El puesto se opera desde el lado largo. Construirlo en alzado y girarlo al final.
  const p = [], b = (...args) => block(p, ...args);
  slab(p, 'black', 0, .24, 0, 7.54, .32, 4.74, .47);
  slab(p, 'steel', 0, .45, 0, 7.6, .14, 4.8, .5);
  slab(p, 'rib', 0, .54, .16, 7.28, .06, 4.3, .37);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = 3.91 * s;
      b('black', x, .1, 2.02 * t, 1.18, .2, .96);
      b('steel', x, 1.02, .72 * t, .88, .39, 1.52);
      strut(p, 'steel', [x, 1.04, 1.38 * t], [x, .23, 1.94 * t], .86, .37);
      b('rib', x, 1.24, .93 * t, .81, .06, .66);
      for (let j = -1; j <= 1; j++)
        strut(p, 'hazardYellow', [x + j * .32 - .1, .19, t * 2.09], [x + j * .32 + .1, .19, t * 2.45], .105, .045);
    }
    b('steel', s * 3.6, .72, 0, .8, .8, 1.2);
    b('black', s * 3.68, 2.05, -.94, .24, 2.95, .24);
    strut(p, 'steel', [s * 3.68, 1.1, -.94], [s * 3.68, 3.65, .79], .18, .2);
    b('rib', s * 3.43, 4.87, .68, .14, 1.45, .14);
    b('steel', s * 3.47, 5.49, -.45, .19, .2, 2.7);
  }
  // Camara de analisis, panel circular y travesano naranja del instrumental.
  slab(p, 'portalDark', 2.2, 2.52, -.68, 2.27, 3.9, 2.53, .24);
  slab(p, 'ficsitOrange', 2.2, 3.54, -.64, 2.36, 1.97, 2.6, .19);
  for (const [y, h, w, key] of [[.92, .51, 2, 'rib'], [1.3, .18, 1.96, 'black'], [2.17, 1.47, 2.08, 'barrierWhite'], [3.26, .57, 1.97, 'steel'], [3.65, .17, 2.14, 'silver']])
    b(key, 2.2, y, .69, w, h, .26);
  for (const [z, r, key] of [[.84, .62, 'silver'], [.90, .55, 'lampWhite'], [.95, .43, 'ficsitOrange']])
    pipe(p, key, [2.2, 2.18, z - .06], [2.2, 2.18, z + .03], r, 12);
  strut(p, 'barrierWhite', [2.08, 2.06, .99], [2.32, 2.3, .99], .09, .04);
  for (let i = 0; i < 4; i++) b('silver', 1.89 + i * .21, 3.25, .83, .12, .07, .05);
  b('black', -.03, 4.17, -.65, 7.19, 1.04, 2.08);
  b('ficsitOrange', 0, 4.25, -.63, 6.86, .89, 2.2);
  for (const y of [3.98, 4.38, 4.7]) b('orange', 0, y, .48, 6.78, .042, .065);
  for (const x of [-2.7, -.83, .95, 2.68]) b('steel', x, 4.82, -.6, .14, .29, 2.3);
  b('rib', -1.19, 3.69, .06, 4.26, .2, .34);
  // Bastidor posterior y modulos bajo el meson.
  for (const x of [-2.98, .7]) b('steel', x, 2.21, -1.22, .26, 3.38, .32);
  for (const y of [1.18, 2.02, 3.39]) b('steel', -1.12, y, -1.31, 4.12, .19, .18);
  for (let i = 0; i < 4; i++) {
    const x = -2.82 + i * 1.08;
    b('portalDark', x, 1.11, -.22, 1.04, 1.08, 1.65);
    b(i === 1 ? 'ficsitOrange' : 'silver', x, 1.11, .63, .96, .99, .1);
    b('steel', x, 1.12, .7, .78, .8, .07);
    for (const y of [1, 1.24, 1.48]) b('rib', x, y, .75, .63, .06, .05);
  }
  slab(p, 'steel', -1.2, 1.73, -.18, 4.48, .17, 2, .13);
  for (const [x, y] of [[-2.64, 2.56], [-1.23, 2.97], [.16, 2.56]]) {
    pipe(p, 'silver', [x, 3.7, .07], [x, y, .07], .06);
    b('black', x, y, .19, 1.24, .84, .21);
    b('steel', x, y, .31, 1.09, .68, .05);
    b('statusBlue', x, y, .35, .29, .13, .035);
    b('barrierWhite', x, y + .13, .35, .1, .08, .04);
  }
  for (const [y, r, key] of [[1.85, .48, 'black'], [1.93, .41, 'silver'], [2.01, .3, 'statusBlue']])
    cylinder(p, key, -1.23, y, .35, r, .09);
  // Cubierta con faldon inclinado trasero, dos luminarias y franjas laterales.
  for (const x of [-3.88, -1.65, 1.65, 3.88]) {
    strut(p, 'black', [x, 5.02, -2.39], [x, 5.86, .93], .16, .25);
    b('black', x, 5.86, 1.61, .16, .25, 1.5);
  }
  for (const [z, y] of [[-2.36, 5.02], [.94, 5.86], [2.3, 5.86]]) b('portalDark', 0, y, z, 7.86, .28, .17);
  const roofStart = p.length;
  b('steel', 0, 5.45, -.73, 7.64, .12, 3.46);
  p[roofStart].geometry.translate(0, -5.45, .73).rotateX(-.244).translate(0, 5.45, -.73);
  b('steel', 0, 5.85, 1.58, 7.7, .1, 1.42);
  for (const x of [-.68, 1.26]) {
    b('black', x, 5.72, 2.28, 1.03, .39, .4);
    for (let i = -2; i <= 2; i++) b('lampWhite', x + i * .164, 5.68, 2.49, .13, .19, .02);
  }
  for (const item of p) { item.geometry.rotateY(Math.PI / 2); parts.push(item); }
}

export function makeMam(p) { mam(p); }

function shop(p) {
  const b = (...args) => block(p, ...args);
  slab(p, 'black', 0, .095, 0, 4, .19, 6, .2);
  slab(p, 'portalDark', 0, .21, 0, 3.85, .08, 5.86, .21);
  const shell = [[-1.77, .23], [-1.77, 3.07], [-1.69, 3.33], [-1.45, 3.49], [1.45, 3.49], [1.69, 3.33], [1.77, 3.07], [1.77, .23]];
  profile(p, 'steel', shell, 2.66, -2.66);
  for (const s of [-1, 1]) {
    const z = 2.69 * s;
    b('barrierWhite', 0, 1.8, z, 2.17, 3.04, .12);
    b('ficsitOrange', -.45 * s, 1.86, 2.765 * s, .85, 1.83, .055);
    for (let i = 0; i < 7; i++) b('orange', s * (-.78 + .11 * i), 1.86, 2.797 * s, .053, 1.68, .018);
    for (let i = 0; i < 4; i++) b('steel', .48 * s, 2.06 - i * .1, 2.757 * s, .66 - i * .065, .047, .03);
    b('black', 1.09 * s, 1.51, 2.81 * s, .38, .66, .21);
    b('rib', 1.09 * s, 1.51, 2.93 * s, .29, .55, .045);
    b('statusBlue', 1.09 * s, 1.59, 2.96 * s, .17, .08, .02);
    for (const t of [-1, 1]) {
      const x = t * 1.46;
      profile(p, 'orange', [[x - .29, .24], [x - .29, 3.26], [x - .15, 3.46], [x + .15, 3.46], [x + .29, 3.26], [x + .29, .24]], z + .11, z - .11);
      b('portalDark', t * 1.14, 1.79, z, .15, 3.09, .28);
      b('silver', t * 1.14, 1.79, 2.84 * s, .045, 3.01, .04);
      b('black', t * 1.78, .67, s * 2.02, .22, .98, 1.18);
      b('orange', t * 1.78, 2.2, s * 2.02, .22, 2.04, 1.19);
      for (let j = 0; j < 4; j++) b('ficsitOrange', t * 1.9, 1.55 + j * .37, s * 2.02, .035, .05, 1.12);
      strut(p, 'steel', [t * 1.86, .24, s * 2.90], [t * 1.86, .96, s * 2.56], .22, .22);
    }
    b('black', s * 1.78, 1.8, 0, .12, 3.14, 2.6);
    b('barrierWhite', s * 1.845, 1.8, 0, .05, 2.98, 2.08);
    b('ficsitOrange', s * 1.879, 1.81, .56 * s, .035, 1.92, .66);
    b('rib', s * 1.8, .3, 0, .31, .19, 2.67);
    b('silver', s * .93, 3.53, 0, .14, .12, 5.36);
  }
  slab(p, 'ficsitOrange', 0, 3.54, 0, 1.65, .1, 4.41, .18);
  cylinder(p, 'steel', 0, 3.62, 0, .43, .11);
  cylinder(p, 'black', 0, 3.86, 0, .07, .5);
  p.push({ key: 'orange', geometry: new T.TorusGeometry(.54, .06, 8, 32).translate(0, 4.4, 0) });
  pipe(p, 'black', [0, 4.4, -.045], [0, 4.4, .045], .5, 32);
  for (const s of [-1, 1]) {
    const z = s * .068;
    profile(p, 'statusBlue', [[-.34 * s, 4.45], [-.06 * s, 4.1], [.38 * s, 4.59], [.25 * s, 4.62], [0, 4.47]], z + .02, z - .02);
    profile(p, 'ficsitOrange', [[-.28 * s, 4.46], [-.19 * s, 4.63], [.01 * s, 4.67], [.15 * s, 4.5]], z + .02, z - .02);
    for (const x of [-.14, 0]) {
      pipe(p, 'lampWhite', [x * s, 4.39, .086 * s], [x * s, 4.39, .11 * s], .061);
      pipe(p, 'black', [x * s, 4.39, .11 * s], [x * s, 4.39, .12 * s], .026);
    }
  }
}

export function makeAwesomeShop(p) { shop(p); }
