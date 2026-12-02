// Source: verticalbuild-visor-3d-v27/dist/power-rail-forms.js (powerPole).
// Renovar 2026-12-02: cabecera v27 aprobada (zócalo naranja, disco
// plateado, aislador negro). Authored study, not an extracted game mesh.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save. No cables are drawn.
import { cylinder, pipe, slab, strut } from './primitives.js';

function powerPole(p, tier, height) {
  if (tier === 1) {
    // Mk.1-specific proportions: a substantial, grounded concrete foot and a
    // narrow metal shaft with a single compact four-connection head.
    slab(p, 'concrete', 0, .25, 0, .8, .50, .8, .10);
    slab(p, 'concrete', 0, .57, 0, .66, .26, .66, .10);
    slab(p, 'steel', 0, .75, 0, .49, .17, .49, .06);
    cylinder(p, 'edge', 0, .95, 0, .20, .30);
    pipe(p, 'rib', [0, .93, 0], [0, 6.22, 0], .11, 12, .10);
    for (const y of [1.22, 3.0, 5.80]) {
      cylinder(p, 'steel', 0, y, 0, .155, .22);
      cylinder(p, 'rib', 0, y + .13, 0, .16, .05);
    }
    cylinder(p, 'steel', 0, 6.29, 0, .30, .27);
    cylinder(p, 'orange', 0, 6.48, 0, .265, .25);
    cylinder(p, 'rib', 0, 6.38, 0, .31, .08);
    cylinder(p, 'black', 0, 6.63, 0, .29, .10);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * i / 2;
      const x = Math.cos(a) * .285, z = Math.sin(a) * .285;
      cylinder(p, 'black', x, 6.70, z, .075, .15);
      cylinder(p, 'silver', x, 6.79, z, .079, .06);
    }
    cylinder(p, 'rib', 0, 6.84, 0, .32, .09);
    cylinder(p, 'black', 0, 6.89, 0, .24, .07);
    cylinder(p, 'steel', 0, 6.965, 0, .18, .07);
    return;
  }
  // Mk.2 and Mk.3 keep the same grounded pedestal, shaft and insulator motif
  // as Mk.1. Each upgrade adds one compact connector deck, not a new silhouette.
  slab(p, 'concrete', 0, .25, 0, .8, .50, .8, .10);
  slab(p, 'concrete', 0, .57, 0, .66, .26, .66, .10);
  slab(p, 'steel', 0, .75, 0, .49, .17, .49, .06);
  cylinder(p, 'edge', 0, .95, 0, .20, .30);
  const rows = tier === 2 ? [4, 3] : [4, 3, 3];
  const deckStart = height - (tier === 2 ? 1.26 : 1.74);
  pipe(p, 'rib', [0, .93, 0], [0, deckStart + .05, 0], tier === 2 ? .12 : .135, 12);
  for (const y of [1.22, 3.0, 5.80]) {
    cylinder(p, 'steel', 0, y, 0, .16, .22);
    cylinder(p, 'rib', 0, y + .13, 0, .17, .05);
  }
  if (tier === 3) {
    for (const x of [-.19, .19]) {
      strut(p, 'steel', [x, 1.12, 0], [x, 3.65, 0], .07);
    }
  }
  rows.forEach((count, row) => {
    const y = deckStart + row * .48;
    // Each tier has an actual stacked head: orange generator socket, silver
    // disk and black insulator; Mk.3 carries a third structural disk.
    cylinder(p, 'orange', 0, y - .07, 0, tier === 2 ? .27 : .29, .26);
    cylinder(p, 'steel', 0, y + .03, 0, .305, .10);
    cylinder(p, 'rib', 0, y + .14, 0, .34, .09);
    cylinder(p, 'black', 0, y + .20, 0, .30, .055);
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count + row * .14;
      const x = Math.cos(angle) * .29, z = Math.sin(angle) * .29;
      cylinder(p, 'black', x, y + .24, z, .063, .19);
      cylinder(p, 'silver', x, y + .33, z, .072, .07);
    }
  });
  cylinder(p, 'rib', 0, height - .18, 0, tier === 3 ? .34 : .29, .13);
  cylinder(p, 'steel', 0, height - .05, 0, .22, .10);
}

export function makePowerPoleMk1(parts) { powerPole(parts, 1, 7); }
export function makePowerPoleMk2(parts) { powerPole(parts, 2, 8); }
export function makePowerPoleMk3(parts) { powerPole(parts, 3, 9); }
