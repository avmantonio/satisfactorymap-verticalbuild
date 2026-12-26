// Visor 3D inventory: catalogue cues for the GLB deliveries transferred
// into the viewer by tools/regional_deliveries.py (regional_models) that had no
// regional_models entry. Simplified authored volumes in the production cue
// language; the approved GLB remains the visual authority in the regional
// viewer. Sizes follow buildings.json clearance envelopes where available.
import { block, cylinder, slab, strut, pipe, port, profile, orb, lathe, rotated,
  pilotBox, pilotMouth } from './primitives.js';

function ring(p, key, cx, cy, cz, r, tube, horizontal = false) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const pt = (a) => horizontal
      ? [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]
      : [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz];
    strut(p, key, pt(a0), pt(a1), tube);
  }
}

// Routing family: one junction body (splitter/merger shape) with the variant
// cues from the conveyor-routing-lowpoly GLBs.
function junction(p, { merge = false, smart = false, programmable = false, priority = false, lift = false } = {}) {
  slab(p, 'edge', 0, .33, 0, 3.92, .62, 3.92, .38);
  slab(p, 'black', 0, 1.32, 0, 2.42, 2.15, 2.42, .34);
  for (const x of [-1.45, 1.45]) for (const z of [-1.45, 1.45]) {
    slab(p, 'steel', x, 1.38, z, .79, 2.32, .79, .16);
    if (lift) {
      block(p, 'steel', x, 3.05, z, .6, 1.1, .6);
      block(p, 'steel', x, -.35, z, .6, 1.1, .6);
    }
  }
  slab(p, 'orange', 0, 2.50, 0, 3.51, .39, 3.51, .50);
  slab(p, 'edge', 0, 2.76, 0, 2.6, .15, 2.6, .24);
  if (programmable) {
    block(p, 'black', 0, 2.84, 0, 1.9, .08, 1.9);
    for (const s of [-1, 1]) {
      block(p, 'silver', s * .98, 2.84, 0, .1, .1, 1.9);
      block(p, 'silver', 0, 2.84, s * .98, 1.9, .1, .1);
    }
  } else {
    block(p, 'black', 0, 2.85, 0, .85, .06, .92);
  }
  if (smart) {
    slab(p, 'steel', 0, 3.02, 0, 3.2, .18, 3.2, .2);
    slab(p, 'orange', 0, 2.95, 1.45, 3.2, .3, .35, .1);
    const lamps = ['signalGreen', 'statusBlue', 'amber'];
    lamps.forEach((key, i) => block(p, key, (i - 1) * .8, 3.14, 1.5, .34, .1, .2));
  }
  if (priority) {
    for (const x of [-1.45, 1.45]) for (const z of [-1.45, 1.45])
      block(p, 'orange', x, 2.72, z, .95, .3, .95);
  }
  if (lift) {
    slab(p, 'edge', 0, 3.62, 0, 3.4, .22, 3.4, .2);
    slab(p, 'edge', 0, -1.0, 0, 3.4, .22, 3.4, .2);
  }
  for (let side = 0; side < 4; side++) {
    const output = merge ? side === 0 : side !== 0;
    const isLiftCap = lift && (side === 1 || side === 3);
    rotated(p, side * Math.PI / 2, (arm) => {
      if (isLiftCap) {
        slab(arm, 'black', 0, .8, 1.5, 2.2, .7, .6, .3);
        slab(arm, 'steel', 0, 1.5, 1.5, 1.5, .7, .55, .25);
        slab(arm, 'orange', 0, 2.2, 1.5, .8, .7, .5, .2);
        return;
      }
      for (const x of [-1.04, 1.04]) block(arm, 'rib', x, 1.31, 1.54, .24, 1.57, .80);
      block(arm, 'steel', 0, .45, 1.52, 1.98, .17, .83);
      block(arm, 'silver', 0, .56, 1.68, 1.46, .05, .35);
      block(arm, 'black', 0, 1.39, 1.28, 1.74, 1.58, .12);
      slab(arm, output ? 'silver' : 'orange', 0, 2.61, 1.57, 2.31, .24, .74, .10);
      if (output) {
        for (const x of [-1, 1]) strut(arm, 'black', [x * .23, 2.745, 1.45], [0, 2.745, 1.76], .078);
      } else {
        for (const x of [-.30, 0, .30]) block(arm, 'black', x, 2.748, 1.64, .075, .04, .32);
      }
    });
  }
}

export function makePriorityMerger(p) { junction(p, { merge: true, priority: true }); }
export function makeMergerLift(p) { junction(p, { merge: true, lift: true }); }
export function makePriorityMergerLift(p) { junction(p, { merge: true, priority: true, lift: true }); }
export function makeSplitterLift(p) { junction(p, { lift: true }); }
export function makeSmartSplitter(p) { junction(p, { smart: true }); }
export function makeProgrammableSplitter(p) { junction(p, { programmable: true }); }
export function makeSmartSplitterLift(p) { junction(p, { smart: true, lift: true }); }
export function makeProgrammableSplitterLift(p) { junction(p, { programmable: true, lift: true }); }

// Industrial Storage Container Mk2: Mk1 study scaled up, two mouths per end.
export function makeStorageContainerMk2(p) {
  pilotBox(p, 0, 2.3, 0, 5.2, 4.4, 11, 'frame');
  pilotBox(p, 0, 4.62, 0, 5.5, .3, 11.4, 'trim');
  for (const x of [-2.68, 2.68]) {
    pilotBox(p, x, 3.9, 0, .18, .6, 11.2, 'logistics');
    pilotBox(p, x, .6, 0, .2, .45, 11.2, 'trim');
    for (const z of [-5.3, -1.8, 1.8, 5.3]) pilotBox(p, x, 2.5, z, .28, 4.8, .22, 'trim');
    for (const z of [-3.5, 0, 3.5]) pilotBox(p, x * 1.03, 2.4, z, .1, 2.4, 2.8, 'dark');
  }
  for (const z of [-5.55, 5.55]) {
    for (const x of [-1.35, 1.35]) pilotMouth(p, x, 1.9, z, 1.5, 2.2, z < 0);
    for (const x of [-2.5, 2.5]) pilotBox(p, x, 2.4, z, .28, 4.8, .28, 'trim');
  }
}

// Miner Mk.2 / Mk.3: Mk1 tower study retimed taller with a larger drill.
function minerTier(p, s, drillR) {
  slab(p, 'edge', 0, .44 * s, .45, 5.87, .77 * s, 11.69, .40);
  for (const x of [-2.15, 2.15]) for (const z of [-4.1, -.1]) {
    strut(p, 'rib', [x, .72 * s, z], [x, 16.65 * s, z], .34, .45);
    block(p, 'steel', x, .55 * s, z, 1.23, .69 * s, 1.84);
  }
  for (const y of [2.2, 9.2, 16.5]) {
    slab(p, 'edge', 0, y * s, -2.1, 5.2, .43, 5.2, .35);
    if (y === 9.2) slab(p, 'orange', 0, (y + .25) * s, -2.1, 5.7, .25, 5.7, .35);
  }
  for (const x of [-2.17, 2.17]) {
    for (const [low, high] of [[2.45, 8.99], [9.41, 16.25]]) {
      strut(p, 'rib', [x, low * s, -3.95], [x, high * s, -.23], .28);
      strut(p, 'rib', [x, low * s, -.23], [x, high * s, -3.95], .28);
    }
  }
  cylinder(p, 'steel', 0, 12.47 * s, -2.1, 1.54 * drillR, 7.7 * s);
  cylinder(p, 'silver', 0, 4.83 * s, -2.10, .58 * drillR, 8.3 * s);
  cylinder(p, 'orange', 0, 16.93 * s, -2.1, 2.28 * drillR, .45);
  cylinder(p, 'rib', 0, 17.5 * s, -2.1, .58, .97);
  for (const x of [-.9, .9]) strut(p, 'orange', [x, 2.73 * s, 5.04], [x, 8.6 * s, -.24], .31, .73);
  strut(p, 'steel', [0, 2.73 * s, 5.04], [0, 8.6 * s, -.24], 1.77, .52);
  slab(p, 'orange', 0, 1.68 * s, 5.16, 3.25, 2.5, 3.14, .39);
  port(p, 0, 1.48 * s, 6.77, 1.88, 1.59, 1);
}
export function makeMinerMk2(p) { minerTier(p, 1.1, 1.15); }
export function makeMinerMk3(p) { minerTier(p, 1.22, 1.3); }

// AWESOME Sink: hopper body with the round intake on top.
export function makeAwesomeSink(p) {
  slab(p, 'edge', 0, .5, 0, 13, 1, 11, .5);
  slab(p, 'steel', 0, 3.2, 0, 11, 4.6, 9.4, .6);
  slab(p, 'orange', 0, 5.2, 0, 11.4, .8, 9.8, .4);
  slab(p, 'black', 0, 6.1, 0, 9.6, 1.1, 8.2, .5);
  cylinder(p, 'edge', 0, 7.3, 0, 3.4, 1.4);
  cylinder(p, 'dark', 0, 7.5, 0, 2.8, 1.5);
  for (const x of [-5.6, 5.6]) for (const z of [-4.6, 4.6]) {
    block(p, 'rib', x, 1.6, z, .8, 3.2, .8);
  }
  for (const s of [-1, 1]) {
    pipe(p, 'steel', [s * 5.4, 3.4, 0], [s * 7.4, 2.2, 0], .55);
    block(p, 'orange', s * 7.2, 2.0, 0, .9, .9, 1.6);
  }
  port(p, 0, 2.2, 5.1, 3.4, 2.2, 1);
}

// Train Station: platform with columned canopy over the track corridor.
export function makeTrainStation(p) {
  slab(p, 'concrete', 0, .5, 0, 15, 1, 32, .4);
  slab(p, 'edge', 0, 1.15, 0, 15.6, .3, 32.6, .2);
  for (const x of [-6.8, 6.8]) {
    slab(p, 'steel', x, 5.2, 0, 1.6, 8.4, 30, .3);
    slab(p, 'orange', x, 2.4, 0, 1.9, 1.1, 30.4, .2);
  }
  for (const z of [-13.5, -4.5, 4.5, 13.5]) slab(p, 'steel', 0, 6.8, z, 13.6, .7, 1.2, .15);
  slab(p, 'edge', 0, 9.8, 0, 16.4, .7, 32.4, .35);
  slab(p, 'orange', 0, 10.35, 0, 16.8, .35, 32.8, .15);
  for (const z of [-16, 16]) {
    slab(p, 'steel', 0, 5.2, z, 15, 8.4, 1.2, .3);
  }
}

// Nuclear Power Plant: reactor hall with two cooling towers and stacks.
export function makeNuclearPowerPlant(p) {
  slab(p, 'concrete', 0, .6, 0, 34, 1.2, 40, .8);
  slab(p, 'steel', 0, 7, -4, 24, 12, 26, 1.2);
  slab(p, 'orange', 0, 13.2, -4, 25, 1, 27, .5);
  slab(p, 'edge', 0, 14, -4, 20, 1.2, 22, .6);
  for (const x of [-12, 12]) {
    lathe(p, 'concrete', x, 1, 10, [[7.2, 0], [6.4, 4], [5.2, 9], [4.8, 13], [5.6, 16.5], [6.2, 17.5]]);
    cylinder(p, 'dark', x, 18.2, 10, 5.9, .6);
    cylinder(p, 'steel', x, 17, -14, 1.6, 20);
    cylinder(p, 'orange', x, 26.6, -14, 1.9, 1.2);
  }
  for (const x of [-7, 0, 7]) pipe(p, 'rib', [x, 13.5, 6], [x * 1.6, 4, 13], .5);
}

// Dimensional Depot Uploader: sloped housing with the upload slot on top.
export function makeDimensionalDepotUploader(p) {
  slab(p, 'edge', 0, .35, 0, 4.8, .7, 8.8, .3);
  profile(p, 'steel', [[-2.2, .6], [2.2, .6], [2.2, 2.6], [1.2, 3.9], [-2.2, 3.9]], 4.1, -4.1);
  block(p, 'black', 0, 3.35, 0, 2.2, .5, 6.4);
  block(p, 'orange', 0, 1.5, 4.25, 3.4, 1.4, .35);
  for (const s of [-1, 1]) {
    block(p, 'rib', s * 2.3, 1.8, 0, .25, 2.6, 8.2);
    pipe(p, 'steel', [s * 2.2, 1.2, -3], [s * 2.2, 1.2, 3.4], .3);
  }
  port(p, 0, 1.1, 4.45, 2.2, 1.4, 1);
}

// Resource Well Extractor: pad, mast and pump head over the well.
export function makeResourceWellExtractor(p) {
  slab(p, 'concrete', 0, .3, 0, 5, .6, 5, .25);
  cylinder(p, 'dark', 0, 1.1, 0, 1.1, 1.2);
  for (const x of [-1.6, 1.6]) strut(p, 'steel', [x, .4, -1.2], [x * .45, 4.6, -.4], .34);
  block(p, 'orange', 0, 4.9, 0, 2.6, 1.3, 2.2);
  block(p, 'steel', 0, 3.9, .9, 1.7, .9, .9);
  pipe(p, 'rib', [0, 4.4, 0], [0, 1.2, 0], .5);
  pipe(p, 'steel', [1.2, 4.6, 0], [2.3, 2.2, 1.2], .3);
  cylinder(p, 'silver', 0, 5.9, 0, .45, .9);
}

// Resource Well Pressurizer: tall pressure tank on a braced frame.
export function makeResourceWellPressurizer(p) {
  slab(p, 'concrete', 0, .5, 0, 11, 1, 11, .6);
  for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) {
    strut(p, 'steel', [x, .8, z], [x * .55, 13, z * .55], .5);
    block(p, 'edge', x, 1.5, z, 1.2, 2.2, 1.2);
  }
  for (const y of [4.5, 9, 13.2]) slab(p, 'edge', 0, y, 0, 7.8, .5, 7.8, .3);
  cylinder(p, 'steel', 0, 9.5, 0, 3.1, 15, 3.1);
  cylinder(p, 'orange', 0, 12, 0, 3.25, 1.1);
  lathe(p, 'steel', 0, 17, 0, [[3.1, 0], [2.2, 1.6], [.4, 2.6]]);
  pipe(p, 'rib', [0, 2, 0], [0, .8, 0], .8);
  for (const s of [-1, 1]) pipe(p, 'steel', [s * 3, 5, 0], [s * 5.2, 2.4, 0], .45);
  cylinder(p, 'amber', 0, 19.8, 0, .5, 1.2);
}

// Particle Accelerator: long hall with the standing accelerator ring.
export function makeParticleAccelerator(p) {
  slab(p, 'concrete', 0, .6, 0, 30, 1.2, 16, .6);
  slab(p, 'steel', 0, 5.5, 0, 26, 10, 13, 1);
  slab(p, 'orange', 0, 8.2, 0, 26.5, 1, 13.5, .4);
  slab(p, 'edge', 0, 10.8, 0, 24, 1, 12, .5);
  slab(p, 'black', 0, 5.5, 6.6, 18, 6, .5, .3);
  ring(p, 'steel', 0, 8.5, 9.5, 5.6, .8);
  ring(p, 'orange', 0, 8.5, 9.5, 4.7, .45);
  for (const x of [-4.5, 4.5]) block(p, 'edge', x, 3.4, 9.5, 1.4, 6.8, 1.6);
  for (const s of [-1, 1]) cylinder(p, 'steel', s * 11, 9, -7.5, 1.4, 14);
}

// Converter: boxy process hall with twin stacks.
export function makeConverter(p) {
  slab(p, 'edge', 0, .6, 0, 15, 1.2, 15, .6);
  slab(p, 'steel', 0, 4.8, 0, 13, 8, 13, .8);
  slab(p, 'orange', 0, 7.6, 0, 13.5, 1.1, 13.5, .4);
  slab(p, 'black', 0, 4.8, 6.6, 9, 5.5, .5, .3);
  for (const x of [-3.6, 3.6]) {
    cylinder(p, 'steel', x, 11.5, -3, 1.5, 6);
    cylinder(p, 'orange', x, 14.6, -3, 1.8, 1);
  }
  for (const s of [-1, 1]) pipe(p, 'rib', [s * 6.4, 6.5, 0], [s * 7.6, 3, 0], .55);
  port(p, 0, 2.4, 6.7, 3.6, 2.4, 1);
  port(p, -3.4, 2.4, -6.7, 3.6, 2.4, -1);
}

// Quantum Encoder: hall, central emitter tower and suspended ring.
export function makeQuantumEncoder(p) {
  slab(p, 'concrete', 0, .6, 0, 20, 1.2, 18, .7);
  slab(p, 'steel', 0, 4.2, 0, 16, 7, 14, .8);
  slab(p, 'orange', 0, 6.9, 0, 16.6, .9, 14.6, .4);
  cylinder(p, 'edge', 0, 10.5, 0, 2.6, 7);
  cylinder(p, 'dark', 0, 13.2, 0, 1.5, 2.4);
  ring(p, 'steel', 0, 11.5, 0, 5.2, .5, true);
  orb(p, 'amber', 0, 11.5, 0, 1.5);
  for (const a of [0, 1, 2, 3]) {
    const x = Math.cos(a * Math.PI / 2 + .78) * 7.5, z = Math.sin(a * Math.PI / 2 + .78) * 6.5;
    strut(p, 'rib', [x * .45, 7.4, z * .45], [0, 10.6, 0], .3);
  }
}

// Main Portal: full frame with the standing ring.
export function makeMainPortal(p) {
  slab(p, 'edge', 0, .5, 0, 7.6, 1, 7.6, .4);
  for (const x of [-3.2, 3.2]) {
    block(p, 'steel', x, 5.4, 0, 1.3, 9.8, 1.8);
    block(p, 'orange', x, 2, 0, 1.6, 1.2, 2.2);
  }
  block(p, 'steel', 0, 10.6, 0, 7.8, 1.4, 1.8);
  slab(p, 'orange', 0, 11.5, 0, 8.2, .6, 2.2, .2);
  ring(p, 'steel', 0, 5.6, 0, 3.4, .55);
  ring(p, 'scanRed', 0, 5.6, 0, 2.75, .28);
  orb(p, 'dark', 0, 5.6, 0, 2.4, 2.4, .35);
}

// Satellite Portal: single pylon ring on a pad.
export function makeSatellitePortal(p) {
  slab(p, 'edge', 0, .45, 0, 6.4, .9, 6.4, .35);
  block(p, 'steel', 0, 1.8, -.9, 4.6, 2.2, 1.4);
  for (const x of [-2.4, 2.4]) block(p, 'steel', x, 5.2, -.4, .9, 5.4, 1.2);
  ring(p, 'steel', 0, 5.4, .3, 2.6, .45);
  ring(p, 'scanRed', 0, 5.4, .3, 2.05, .22);
  orb(p, 'dark', 0, 5.4, .3, 1.8, 1.8, .3);
}

// Alien Power Augmenter: stepped base, tapered spire and crystal.
export function makeAlienPowerAugmenter(p) {
  slab(p, 'concrete', 0, .7, 0, 16, 1.4, 16, .7);
  slab(p, 'edge', 0, 2.4, 0, 11, 2, 11, .6);
  slab(p, 'steel', 0, 5, 0, 7.5, 3.4, 7.5, .5);
  cylinder(p, 'steel', 0, 11, 0, 2.6, 9, 1.5);
  cylinder(p, 'orange', 0, 15.4, 0, 1.7, 1.1);
  orb(p, 'scanRed', 0, 18.2, 0, 1.7, 2.6, 1.7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 5.2, z = Math.sin(a) * 5.2;
    strut(p, 'rib', [x * .55, 6.4, z * .55], [x, 11.5, z], .42);
    orb(p, 'amber', x, 3.6, z, .55);
  }
  ring(p, 'steel', 0, 1.6, 0, 6.8, .35, true);
}

// Fluid Freight Platform: platform with a horizontal tank.
export function makeFluidFreightPlatform(p) {
  slab(p, 'concrete', 0, .8, 0, 15, 1.6, 32, .5);
  slab(p, 'edge', 0, 1.75, 0, 15.6, .3, 32.6, .2);
  pipe(p, 'steel', [0, 5.2, -11], [0, 5.2, 11], 3.4, 18);
  for (const z of [-7, 0, 7]) pipe(p, 'orange', [0, 5.2, z - 1], [0, 5.2, z + 1], 3.52, 18);
  for (const z of [-11, 0, 11]) {
    for (const y of [2.2, 5.2]) slab(p, 'edge', 0, y, z, 7.6, .6, 1.4, .15);
    for (const x of [-3.2, 3.2]) block(p, 'rib', x, 2.6, z, .7, 3.4, .9);
  }
  for (const z of [-14, 14]) {
    slab(p, 'steel', 0, 6.4, z, 12, .8, 1.6, .2);
    for (const x of [-5.4, 5.4]) block(p, 'steel', x, 3.6, z, 1, 5.4, 1.2);
  }
  port(p, 0, 2.6, 16.2, 4, 2.4, 1);
  port(p, 0, 2.6, -16.2, 4, 2.4, -1);
}

// Lookout Tower: braced legs, cabin and stepped roof.
export function makeLookoutTower(p) {
  slab(p, 'concrete', 0, .35, 0, 7.6, .7, 7.6, .35);
  for (const x of [-2.7, 2.7]) for (const z of [-2.7, 2.7]) {
    strut(p, 'steel', [x, .6, z], [x * .48, 10.6, z * .48], .42);
    block(p, 'edge', x, 1.1, z, 1, 1.4, 1);
  }
  for (const y of [3.4, 6.6, 9.4]) {
    const s = 5.4 - (y - 3.4) * .3;
    slab(p, 'rib', 0, y, 0, s, .35, s, .12);
  }
  slab(p, 'steel', 0, 10.9, 0, 4.6, .6, 4.6, .2);
  slab(p, 'orange', 0, 12.3, 0, 4.2, 2.4, 4.2, .3);
  block(p, 'glass', 0, 12.9, 2.15, 3.4, 1.1, .2);
  slab(p, 'edge', 0, 14, 0, 5.4, .6, 5.4, .25);
  slab(p, 'edge', 0, 14.7, 0, 3.6, .6, 3.6, .2);
  slab(p, 'orange', 0, 15.3, 0, 1.8, .6, 1.8, .15);
  cylinder(p, 'amber', 0, 16.2, 0, .35, 1.2);
}

// The HUB: main hall with gabled roof, door and antenna.
export function makeTheHub(p) {
  slab(p, 'concrete', 0, .4, 0, 13, .8, 24, .5);
  slab(p, 'steel', 0, 3.2, 0, 12, 5.2, 21, .6);
  slab(p, 'orange', 0, 5.4, 0, 12.5, .9, 21.5, .35);
  slab(p, 'edge', 0, 6.6, 0, 9.5, 1.6, 19, .4);
  slab(p, 'edge', 0, 7.6, 0, 6, 1.2, 17, .35);
  slab(p, 'dark', 0, 8.3, 0, 3.2, .8, 15, .3);
  port(p, 0, 2.2, 10.6, 3.4, 3.4, 1);
  for (const x of [-4.2, 4.2]) block(p, 'glass', x, 3.8, 10.6, 2.2, 1.6, .25);
  cylinder(p, 'steel', 5.2, 10.5, -8, .22, 6);
  orb(p, 'scanRed', 5.2, 13.7, -8, .5);
}

// Hub Terminal: freestanding terminal kiosk with a lit screen.
export function makeHubTerminal(p) {
  slab(p, 'edge', 0, .25, 0, 3.2, .5, 2.2, .2);
  block(p, 'steel', 0, 1.7, 0, 2.6, 2.6, 1.3);
  slab(p, 'orange', 0, 3.15, 0, 2.9, .35, 1.6, .15);
  block(p, 'statusBlue', 0, 2.2, .68, 2.1, 1.3, .1);
  block(p, 'black', 0, 1.1, .68, 2.1, .5, .1);
  for (const x of [-1, 1]) cylinder(p, 'amber', x, 3.5, 0, .16, .5);
}

// Fluid Truck Station: dock platform with a vertical fluid tank.
export function makeFluidTruckStation(p) {
  slab(p, 'concrete', 0, .5, 0, 16, 1, 8.6, .4);
  slab(p, 'edge', 0, 1.15, 0, 16.4, .3, 9, .15);
  cylinder(p, 'steel', -5.4, 3.4, 0, 2.9, 4.8, 2.9);
  cylinder(p, 'orange', -5.4, 4.6, 0, 3.05, .9);
  lathe(p, 'steel', -5.4, 5.8, 0, [[2.9, 0], [1.8, 1], [.3, 1.5]]);
  block(p, 'steel', 2.8, 2.2, 0, 6.4, 2.6, 5.2);
  slab(p, 'orange', 2.8, 3.7, 0, 6.8, .5, 5.6, .2);
  pipe(p, 'steel', [-3.4, 3.4, 0], [0, 3, 0], .5);
  pipe(p, 'rib', [-5.4, 1.2, 2.8], [-5.4, 1.2, 4.2], .5);
  port(p, 6.2, 1.8, 0, 2.4, 1.8, 1);
  port(p, 2.8, 1.8, 2.7, 3.4, 1.8, 1);
}
