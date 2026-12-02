// Source: verticalbuild-visor-3d-v27/dist/architecture-forms.js
// (walkway/catwalk). Renovado 2026-12-02 al catálogo v27 aprobado: rampa
// con subida de 2 m y escalera moderna de 16 peldaños (alta 4 m), no el
// tablero de 6 peldaños anterior. Recta/esquina/cruce ya coincidían.
// Authored study, not an extracted game mesh.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save (see README.md).
import * as T from '../vendor/three.module.min.js';
import { block, slab, strut } from './primitives.js';

function floorGrating(p, modern) {
  slab(p, 'edge', 0, .13, 0, 3.98, .26, 3.98, .12);
  block(p, modern ? 'steel' : 'rib', 0, .28, 0, 3.84, .06, 3.84);
  for (const z of [-1.6, -1.2, -.8, -.4, 0, .4, .8, 1.2, 1.6]) {
    block(p, 'black', 0, .318, z, 3.70, .028, .06);
  }
  for (const x of [-1.92, 1.92]) block(p, 'silver', x, .30, 0, .09, .11, 3.95);
}

function railSide(p, axis, side, modern) {
  const key = modern ? 'orange' : 'silver';
  const place = (s, y) => axis === 'x' ? [side * 1.88, y, s] : [s, y, side * 1.88];
  const ends = [-1.72, -.61, .61, 1.72];
  for (const s of ends) {
    const [x, y, z] = place(s, 1.01);
    block(p, 'rib', x, y, z, .12, 1.35, .12);
  }
  strut(p, key, place(-1.79, 1.76), place(1.79, 1.76), .10);
  strut(p, 'rib', place(-1.79, .79), place(1.79, .79), .07);
}

function walkway(p, type, modern) {
  if (type === 'cross' && modern) {
    // A crossing is a flat gridded deck, not four short guard posts. The
    // catalogue's 1-m height is its placement envelope, not slab thickness.
    slab(p, 'edge', 0, .115, 0, 4, .23, 4, .06);
    block(p, 'steel', 0, .242, 0, 3.92, .028, 3.92);
    for (let i = -9; i <= 9; i++) {
      const v = i * .2;
      block(p, 'rib', v, .26, 0, .018, .025, 3.82);
      block(p, 'rib', 0, .263, v, 3.82, .025, .018);
    }
    for (const x of [-1.94, 1.94]) block(p, 'steel', x, .20, 0, .10, .16, 4);
    for (const z of [-1.94, 1.94]) block(p, 'steel', 0, .20, z, 4, .16, .10);
    return;
  }
  if (type === 'ramp' || type === 'stairs') {
    const first = p.length;
    const stairs = type === 'stairs', rise = stairs ? 4 : 2;
    const low = .16, run = 3.80, angle = Math.atan2(rise, run);
    const deckY = z => low + rise * (z + run / 2) / run;
    const sloped = (key, x, offset, width, thickness) => {
      const g = new T.BoxGeometry(width, thickness, Math.hypot(run, rise));
      g.rotateX(-angle).translate(x, low + rise / 2 + offset, 0);
      p.push({ key, geometry: g });
    };
    if (stairs) {
      // The earlier six shallow treads misread the steep stair specimen.
      // Sixteen regular treads approximate the current icon; this is not a
      // claimed independent survey of the original mesh's hidden dimensions.
      const count = 16, step = run / count;
      for (let i = 0; i < count; i++) {
        const z = -run / 2 + (i + .5) * step, y = low + rise * (i + 1) / count;
        block(p, 'silver', 0, y, z, 3.62, .11, step + .018);
        block(p, 'steel', 0, y - .095, z - step * .40, 3.62, .12, .055);
      }
    } else {
      sloped('rib', 0, 0, 3.72, .13);
      sloped('black', 0, .075, .28, .016);
      for (const z of [-1.46, -.78, -.10, .58, 1.26])
        block(p, 'silver', 0, deckY(z) + .065, z, 3.56, .018, .035);
    }
    for (const x of [-1.88, 1.88]) {
      sloped('steel', x, -.09, .20, .20);
      for (const z of [-1.75, -.58, .58, 1.75]) {
        const y = deckY(z);
        block(p, 'steel', x, y + .59, z, .105, 1.18, .105);
        block(p, 'rib', x, y + .10, z, .20, .18, .21);
      }
      for (const [offset, key, width] of [[1.19, stairs ? 'orange' : 'pale', .09], [.61, 'silver', .065]])
        strut(p, key, [x, deckY(-1.80) + offset, -1.80], [x, deckY(1.80) + offset, 1.80], width);
    }
    for (let i = first; i < p.length; i++) p[i].geometry.rotateY(Math.PI);
    return;
  }
  floorGrating(p, modern);
  if (type === 'straight') {
    railSide(p, 'x', -1, modern);
    railSide(p, 'x', 1, modern);
  } else if (type === 'corner') {
    railSide(p, 'x', -1, modern);
    railSide(p, 'z', -1, modern);
  } else if (type === 'cross') {
    // A crossing is open on four sides: mark only the corner guards.
    for (const x of [-1.82, 1.82]) for (const z of [-1.82, 1.82]) {
      block(p, 'orange', x, .50, z, .16, .58, .16);
    }
  }
}

export function makeWalkwayStraight(parts) { walkway(parts, 'straight', false); }
export function makeWalkwayCorner(parts) { walkway(parts, 'corner', false); }
export function makeWalkwayRamp(parts) { walkway(parts, 'ramp', false); }
export function makeCatwalkStraight(parts) { walkway(parts, 'straight', true); }
export function makeCatwalkCrossing(parts) { walkway(parts, 'cross', true); }
export function makeCatwalkStairs(parts) { walkway(parts, 'stairs', true); }
