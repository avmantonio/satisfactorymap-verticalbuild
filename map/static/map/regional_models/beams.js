// Source: verticalbuild-visor-3d-v27/dist/structural-forms.js
// (beams; braided cables added 2026-12-02 as length-adaptive cylinders).
// Renovado 2026-12-02 al catálogo v27 aprobado: viga metálica escalonada,
// viga de repisa hueca 1 m, soporte naranja (no hormigón). El resto
// (pintada/H/cruz/conectores) ya coincidía con v27.
// Authored studies, not extracted game meshes. Registered in registry.js.
// Beams are length-adaptive in game (1-40 m): each maker is procedural in
// lengthM, so the cross-section (forma base) stays constant, end details
// stay at the ends and only the spanning members grow. The scene supplies
// the saved length (decoded BeamLength, in the reserve extent); the default
// 8 m is only the catalogue specimen used by static recipes/previews.
import { block, cylinder, pipe, profile, slab, strut } from './primitives.js';

function beamLength(lengthM) {
  return Number.isFinite(lengthM) && lengthM > 0 ? lengthM : 8;
}

// Smallest L where every subtraction used as a Box/pipe size stays > 0
// (and end-cap offsets stay on the span). Not a game clamp.
export const BEAM_MIN_LENGTH_M = Object.freeze({
  'beam-metal': 0.01,
  'beam-painted': 0.14,
  'beam-h': 0.06,
  'beam-shelf': 0.14,
  'beam-cross': 0.03,
  'beam-concrete-round': 0.10,
  'beam-braided': 0.04,
  'beam-braided-cluster': 0.04,
});

function section(p, key, points, lengthM) {
  const half = beamLength(lengthM) / 2;
  profile(p, key, points, half, -half);
}

function metalBeam(p, lengthM) {
  // V27: stepped flanges and a recessed web, rather than a decorated solid box.
  const L = beamLength(lengthM);
  section(p, 'steel', [[-.4, 0], [.4, 0], [.4, .09], [.29, .18], [.16, .18], [.16, .82],
    [.29, .82], [.4, .91], [.4, 1], [-.4, 1], [-.4, .91], [-.29, .82], [-.16, .82], [-.16, .18], [-.29, .18], [-.4, .09]], L);
  for (const x of [-.17, .17]) block(p, 'edge', x, .50, 0, .018, .53, L);
  for (const y of [.035, .965]) block(p, 'rib', 0, y, 0, .77, .035, L);
}

function paintedBeam(p, lengthM) {
  const L = beamLength(lengthM), end = L / 2 - .07;
  section(p, 'orange', [[-.50, 0], [.50, 0], [.50, 1], [-.50, 1]], L);
  block(p, 'steel', 0, .5, 0, .74, .72, L - .01);
  for (const x of [-.45, .45]) block(p, 'silver', x, .5, 0, .08, .84, L);
  for (const z of [-end, end]) block(p, 'pale', 0, .5, z, .94, .94, .12);
}

function hBeam(p, lengthM) {
  const L = beamLength(lengthM);
  section(p, 'rib', [[-.5, 0], [.5, 0], [.5, .18], [.13, .18], [.13, .82], [.5, .82],
    [.5, 1], [-.5, 1], [-.5, .82], [-.13, .82], [-.13, .18], [-.5, .18]], L);
  for (const y of [.09, .91]) block(p, 'silver', 0, y, 0, .99, .05, L - .06);
  block(p, 'steel', 0, .50, 0, .16, .62, L - .05);
}

function shelfBeam(p, lengthM) {
  // V27: open, square box profile (1 m sample). Extensible: the hollow
  // cross-section is constant and the box grows along Z to L (1-40 m).
  const L = beamLength(lengthM);
  const z0 = -L / 2, z1 = L / 2;
  const body = L - .14;
  const bodyC = z0 + .14 + body / 2;
  block(p, 'orange', 0, .5, z0 + .14, 1, 1, .28); // rear
  for (const x of [-.445, .445]) block(p, 'orange', x, .5, bodyC, .11, 1, body);
  for (const y of [.055, .945]) block(p, 'orange', 0, y, bodyC, .79, .11, body);
  block(p, 'orange', 0, .5, z0 + .295, .78, .78, .055); // inset panel
  for (const x of [-.375, .375]) block(p, 'edge', x, .5, z1 - .045, .016, .76, .035);
  for (const y of [.125, .875]) block(p, 'edge', 0, y, z1 - .045, .76, .016, .035);
}

function crossBeam(p, lengthM) {
  const L = beamLength(lengthM);
  section(p, 'rib', [[-.16, 0], [.16, 0], [.16, .34], [.5, .34], [.5, .66], [.16, .66],
    [.16, 1], [-.16, 1], [-.16, .66], [-.5, .66], [-.5, .34], [-.16, .34]], L);
  block(p, 'silver', 0, .5, 0, .18, .97, L - .03);
  block(p, 'steel', 0, .5, 0, .98, .18, L - .02);
}

function concreteBeam(p, lengthM) {
  const L = beamLength(lengthM), end = L / 2 - .05;
  pipe(p, 'concrete', [0, .5, -L / 2 + .01], [0, .5, L / 2 - .01], .5, 16);
  for (const z of [-end, end]) pipe(p, 'edge', [0, .5, z - .02], [0, .5, z + .02], .48, 16);
}

function beamSupport(p) {
  // V27: orange plate with four dark fasteners and a raised square head
  // carried by diagonal braces, not a concrete hollow socket.
  slab(p, 'orange', 0, .055, 0, 2, .11, 2, .14);
  slab(p, 'edge', 0, .19, 0, 1.35, .16, 1.35, .13);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    strut(p, 'orange', [x * .71, .14, z * .71], [x * .45, .37, z * .45], .20);
    cylinder(p, 'steel', x * .79, .155, z * .79, .115, .09);
  }
  slab(p, 'orange', 0, .425, 0, 1.40, .14, 1.40, .16);
  // Shallow edge of the recessed top panel, modeled in relief, not a texture.
  for (const x of [-.49, .49]) block(p, 'amber', x, .497, 0, .018, .006, 1.01);
}

function beamConnector(p, length) {
  slab(p, 'steel', 0, .625, 0, 1.25, 1.25, length, .10);
  for (const z of [-length / 2 + .075, length / 2 - .075]) {
    block(p, 'steel', 0, 1.17, z, 1.16, .13, .12);
    block(p, 'steel', 0, .08, z, 1.16, .13, .12);
    for (const x of [-.56, .56]) block(p, 'steel', x, .625, z, .12, 1.10, .12);
  }
  for (const x of [-.56, .56]) for (const y of [.12, 1.13]) {
    block(p, 'steel', x, y, 0, .10, .10, length - .18);
  }
  if (length > 2) {
    block(p, 'steel', 0, 1.17, 0, 1.18, .13, .09);
    block(p, 'steel', 0, .08, 0, 1.18, .13, .09);
    for (const x of [-.56, .56]) block(p, 'steel', x, .625, 0, .10, 1.10, .09);
  }
}

export function makeBeamMetal(parts, lengthM) { metalBeam(parts, lengthM); }
export function makeBeamPainted(parts, lengthM) { paintedBeam(parts, lengthM); }
export function makeBeamH(parts, lengthM) { hBeam(parts, lengthM); }
export function makeBeamShelf(parts, lengthM) { shelfBeam(parts, lengthM); }
export function makeBeamCross(parts, lengthM) { crossBeam(parts, lengthM); }
export function makeBeamConcreteRound(parts, lengthM) { concreteBeam(parts, lengthM); }
export function makeBeamSupport(parts) { beamSupport(parts); }
export function makeBeamConnector(parts) { beamConnector(parts, 1.25); }
export function makeBeamConnectorDouble(parts) { beamConnector(parts, 2.25); }

// Braided cables: same beam criterion (length-adaptive), circular
// cross-section instead of square: fixed bundle of straight wire cylinders
// from -L/2 to +L/2, no helical false geometry.
function braidedBundle(p, cx, cy, radius, rings, lengthM) {
  const L = beamLength(lengthM);
  const spacing = radius * 2;
  const centres = [[0, 0]];
  for (let ring = 1; ring <= rings; ring++) {
    for (let i = 0; i < ring * 6; i++) {
      const a = (i / (ring * 6)) * Math.PI * 2;
      centres.push([ring * spacing * Math.cos(a), ring * spacing * Math.sin(a)]);
    }
  }
  for (const [x, y] of centres) {
    pipe(p, 'steel', [cx + x, cy + y, -L / 2 + 0.02], [cx + x, cy + y, L / 2 - 0.02], radius, 8);
  }
}

function braidedCable(p, lengthM) {
  braidedBundle(p, 0, 0.5, 0.06, 2, lengthM);
}

function braidedCluster(p, lengthM) {
  const L = beamLength(lengthM);
  const packs = [[0.23, 0.744], [-0.23, 0.5], [0.23, 0.256]];
  for (const [cx, cy] of packs) {
    pipe(p, 'steel', [cx, cy, -L / 2 + 0.02], [cx, cy, L / 2 - 0.02], 0.049, 8);
    for (let ring = 1; ring <= 2; ring++) {
      for (let i = 0; i < ring * 6; i++) {
        const a = (i / (ring * 6)) * Math.PI * 2;
        const rad = 0.090 * ring;
        pipe(p, ring === 1 ? 'steel' : 'rib', [cx + rad * Math.cos(a), cy + rad * Math.sin(a), -L / 2 + 0.02], [cx + rad * Math.cos(a), cy + rad * Math.sin(a), L / 2 - 0.02], 0.049, 8);
      }
    }
  }
}

export function makeBeamBraided(parts, lengthM) { braidedCable(parts, lengthM); }
export function makeBeamBraidedCluster(parts, lengthM) { braidedCluster(parts, lengthM); }
