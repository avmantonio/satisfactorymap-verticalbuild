// Source: verticalbuild-visor-3d-v27/dist/structural-forms.js
// (pillar/pillarSupport). Renovado 2026-12-02 al catálogo v27 aprobado:
// pilar pequeño de entramado abierto sin cruces en X, pilar grande con
// zapatas de acero, soporte naranja detallado (no bloque de hormigón).
// Authored studies, not extracted game meshes.
// Registered in registry.js per exact segment class (base/middle/small);
// actor-local pivots still need visual review against a representative save.
import { block, cylinder, pipe, profile, slab, strut } from './primitives.js';

function squareBand(p, key, y, w, thickness, depth = .16) {
  for (const x of [-1, 1]) block(p, key, x * (w - thickness) / 2, y, 0, thickness, depth, w);
  for (const z of [-1, 1]) block(p, key, 0, y, z * (w - thickness) / 2, w, depth, thickness);
}

function pillar(p, w, style) {
  const half = w / 2;
  if (style === 'concrete') {
    // Plain extruded chamfered rectangle. No artificial seams or base collars.
    slab(p, 'concrete', 0, 2, 0, w, 4, w, Math.min(.12, w * .03));
  } else if (style === 'metal') {
    // The reference has a single uninterrupted metal shell with clipped corners.
    slab(p, 'silver', 0, 2, 0, w, 4, w, Math.min(.12, w * .03));
  } else if (w === 2) {
    // The current Small Frame Pillar has unobstructed rectangular sides.
    // Its triangular plates belong to the corners, not to diagonal X braces.
    const post = .22;
    for (const x of [-.89, .89]) for (const z of [-.89, .89]) {
      block(p, 'steel', x, 2, z, post, 4, post);
      for (const dx of [-.067, .067]) block(p, 'rib', x + dx, 2, z, .022, 3.45, .23);
    }
    squareBand(p, 'steel', .15, 2, .24, .30);
    squareBand(p, 'steel', 3.85, 2, .24, .30);
    for (let side = 0; side < 4; side++) for (const sign of [-1, 1]) for (const top of [false, true]) {
      const y = top ? 4 : 0, dy = top ? -.45 : .45;
      const parts = [];
      profile(parts, 'rib', [[sign * .98, y], [sign * .98, y + dy], [sign * .56, y]], 1, .965);
      for (const part of parts) { part.geometry.rotateY(side * Math.PI / 2); p.push(part); }
    }
  } else {
    // The frame variant is open: dark central space, four posts, X-braces.
    const post = .16 * w;
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      block(p, 'steel', x * (half - post / 2), 2, z * (half - post / 2), post, 4, post);
      slab(p, 'steel', x * (half - post / 2), .14, z * (half - post / 2), post, .28, post, .04);
    }
    squareBand(p, 'rib', .24, w, post, .24);
    squareBand(p, 'rib', 3.78, w, post, .24);
    for (const z of [-1, 1]) {
      const zz = z * (half - post / 2);
      strut(p, 'silver', [-half + post, .43, zz], [half - post, 3.55, zz], post * .36);
      strut(p, 'silver', [half - post, .43, zz], [-half + post, 3.55, zz], post * .36);
    }
    for (const x of [-1, 1]) {
      const xx = x * (half - post / 2);
      strut(p, 'silver', [xx, .43, -half + post], [xx, 3.55, half - post], post * .36);
      strut(p, 'silver', [xx, .43, half - post], [xx, 3.55, -half + post], post * .36);
    }
  }
}

function pillarSupport(p, w, h) {
  // Both support sizes are the same observed construction at half scale.
  const s = w / 8, base = .35 * s, head = 4 * s;
  slab(p, 'orange', 0, base / 2, 0, w, base, w, .38 * s);
  slab(p, 'orange', 0, (base + head - .17 * s) / 2, 0, 4 * s, head - .17 * s - base, 4 * s, .24 * s);
  for (let side = 0; side < 4; side++) {
    const brace = [];
    profile(brace, 'orange', [[1.92 * s, base], [3.28 * s, base], [3.28 * s, 1.67 * s], [1.92 * s, 3.27 * s]], .27 * s, -.27 * s);
    for (const part of brace) { part.geometry.rotateY(side * Math.PI / 2); p.push(part); }
    for (const offset of [-2.55, 0, 2.55]) {
      const angle = side * Math.PI / 2, x = offset * s * Math.cos(angle) - 3.38 * s * Math.sin(angle), z = offset * s * Math.sin(angle) + 3.38 * s * Math.cos(angle);
      cylinder(p, 'steel', x, base + .018 * s, z, .23 * s, .036 * s);
      pipe(p, 'silver', [x, base + .036 * s, z], [x, base + .17 * s, z], .16 * s, 6);
    }
    // The narrow hazard band is visible below the top rim in the current icon.
    for (let i = 0; i < 8; i++) {
      const stripe = [], x = (-1.61 + i * .43) * s;
      strut(stripe, 'black', [x, head - .41 * s, 2.008 * s], [x + .17 * s, head - .16 * s, 2.008 * s], .10 * s, .025 * s);
      for (const part of stripe) { part.geometry.rotateY(side * Math.PI / 2); p.push(part); }
    }
  }
  slab(p, 'orange', 0, h - .13 * s, 0, 4.12 * s, .14 * s, 4.12 * s, .24 * s);
  squareBand(p, 'orange', h - .03 * s, 4.12 * s, .20 * s, .06 * s);
  // The insert must sit above the solid bed, not coplanar with an orange cap.
  slab(p, 'silver', 0, h - .065 * s, 0, 3.72 * s, .04 * s, 3.72 * s, .19 * s);
}

export function makePillarBigMetal(parts) { pillar(parts, 4, 'metal'); }
export function makePillarBigConcrete(parts) { pillar(parts, 4, 'concrete'); }
export function makePillarBigFrame(parts) { pillar(parts, 4, 'frame'); }
export function makePillarSmallMetal(parts) { pillar(parts, 2, 'metal'); }
export function makePillarSmallConcrete(parts) { pillar(parts, 2, 'concrete'); }
export function makePillarSmallFrame(parts) { pillar(parts, 2, 'frame'); }
export function makePillarSupportBig(parts) { pillarSupport(parts, 8, 4); }
export function makePillarSupportSmall(parts) { pillarSupport(parts, 4, 2); }
