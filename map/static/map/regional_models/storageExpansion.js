// Source: verticalbuild-visor-3d-v36/dist/storage-expansion-forms.js
// (personal storage variants, industrial fluid buffer). Migrated 2026-12-15
// from the v36 catalogue ("r35" delivery). Authored study, not an extracted
// game mesh. Variant dimensions follow the catalogue sheet; the HUB and
// blueprint-console boxes are estimated from the standalone personal box.
// Registered in registry.js; actor-local pivot/orientation still needs
// visual review against a representative save (see README.md).
import * as T from '../vendor/three.module.min.js';
import { block, slab, strut, pipe, profile, rotated } from './primitives.js';
import { pipelineHead } from './pipelineHead.js';

function storageBox(p, id) {
  const med = id === 'medical', haz = id === 'hazard', bp = id === 'blueprint';
  const lid = med ? 'bufferBlue' : haz ? 'hazardYellow' : bp ? 'barrierWhite' : 'ficsitOrange';
  const latch = med ? 'silver' : haz || bp ? 'scanRed' : 'steel';
  slab(p, 'black', 0, .37, 0, 1.96, .74, .95, .045);
  slab(p, 'steel', 0, .038, 0, 1.98, .076, .96, .052);
  slab(p, lid, 0, .784, 0, 2, .115, 1, .052);
  profile(p, lid, [[-1, .83], [1, .83], [.935, .974], [-.935, .974]], .465, -.465);
  for (const s of [-1, 1]) {
    // Moulded X panels on the short ends.
    for (const a of [-1, 1]) strut(p, 'steel', [s * .983, .12, a * .32], [s * .983, .68, -a * .32], .026, .12);
    block(p, 'steel', s * .982, .41, 0, .024, .28, .56);
    block(p, 'black', s * .989, .825, 0, .022, .056, .31);
    block(p, 'steel', 0, .397, s * .473, 1.24, .535, .019);
    block(p, 'black', 0, .625, s * .485, 1.26, .106, .016);
    for (let i = -4; i <= 4; i++) strut(p, med ? 'bufferBlue' : 'hazardYellow', [i * .139 - .038, .666, s * .494], [i * .139 + .038, .584, s * .494], .075, .008);
    for (let i = -2; i <= 2; i++) block(p, 'portalDark', i * .212, .179, s * .484, .099, .215, .018);
    block(p, 'silver', 0, .45, s * .486, .43, .04, .015);
    for (const x of [-.735, .735]) {
      block(p, 'portalDark', x, .43, s * .472, .183, .86, .054);
      block(p, latch, x, .756, s * .478, .145, .236, .044);
      block(p, 'black', x, .765, s * .498, .088, .034, .004);
      block(p, 'amber', x, .48, s * .497, .068, .029, .005);
    }
    block(p, lid, s * .735, .923, 0, .22, .15, .955);
    if (med || haz) {
      block(p, med ? 'barrierWhite' : lid, s * .52, .979, 0, .115, .017, .931);
      for (let n = -2; n <= 2; n++) {
        if (haz) p.push({ key: 'black', geometry: new T.BoxGeometry(.187, .005, .068).rotateY(-s * .48).translate(s * .735, .9975, n * .16) });
        else for (const x of [.69, .78]) pipe(p, 'black', [x * s, .996, n * .158], [x * s, 1, n * .158], .023, 8);
      }
    }
  }
  block(p, 'black', 0, .979, .298, .395, .014, .163);
  pipe(p, lid, [-.18, .982, .3], [.18, .982, .3], .018);
  for (const s of [-1, 1]) block(p, 'steel', s * .165, .986, .3, .042, .026, .139);
  if (med) {
    for (const [w, d] of [[.49, .143], [.143, .49]]) {
      block(p, 'barrierWhite', 0, .979, -.113, w, w > .2 ? .011 : .013, d);
      for (const s of [-1, 1]) block(p, 'silver', s * .995, .39, 0, .01, w * .8, d * .8);
    }
  } else if (haz) {
    // Three broken circular lobes around a common hub.
    for (let i = 0; i < 3; i++) {
      const a = 2 * Math.PI * i / 3;
      p.push({ key: 'black', geometry: new T.TorusGeometry(.101, .023, 5, 18, 5.19)
        .rotateZ(2.12).translate(0, .125, 0).rotateZ(a).rotateX(-Math.PI / 2).translate(0, .975, -.103) });
    }
    pipe(p, 'black', [0, .975, -.103], [0, .991, -.103], .044);
  } else for (let i = -1; i <= 1; i++) block(p, lid, i * .215, .979, -.155, .1, .019, .473);
}

export function makePersonalStorage(p) { storageBox(p, 'standard'); }
export function makePersonalStorageMedical(p) { storageBox(p, 'medical'); }
export function makePersonalStorageHazard(p) { storageBox(p, 'hazard'); }
export function makePersonalStorageHub(p) { storageBox(p, 'hub'); }
export function makePersonalStorageBlueprint(p) { storageBox(p, 'blueprint'); }

// Industrial fluid buffer: nominal 14 x 14 x 12 m envelope (wiki). The
// physical sphere/cage is about 11.85 m wide, without placement clearance.
function tank(p) {
  const cy = 5.91, r = 5.27;
  const circle = (key, y, rad, tube) => p.push({ key, geometry: new T.TorusGeometry(rad, tube, 6, 48).rotateX(Math.PI / 2).translate(0, y, 0) });
  const disk = (key, y, rad, h) => pipe(p, key, [0, y - h / 2, 0], [0, y + h / 2, 0], rad, 40);
  p.push({ key: 'steel', geometry: new T.SphereGeometry(r, 40, 28).translate(0, cy, 0) });
  disk('steel', .32, 4.3, .64);
  disk('black', .775, 4.11, .35);
  disk('frameDark', 1.09, 3.89, .35);
  disk('orange', 10.28, 3.51, .66);
  disk('steel', 10.96, 3.43, .72);
  disk('black', 11.45, 3.86, .29);
  circle('orange', 11.61, 3.89, .144);
  disk('rib', 11.67, 1.64, .16);
  disk('steel', 11.84, 1.39, .17);
  for (const s of [-1, 1]) {
    const h = cy + s * 1.06;
    circle('bufferBlue', h, 5.097, .14);
    circle('silver', h + s * .151, 5.079, .055);
    circle('portalDark', cy + s * 3.3, 4.11, .108);
    for (const x of [-1.07, 1.07]) {
      block(p, 'rib', x, 5.74, s * 5.51, .245, 6.95, .31);
      strut(p, 'rib', [x, 9.16, s * 5.51], [x, 11.52, s * 3.56], .243);
      strut(p, 'steel', [x, 2.38, s * 5.51], [x, .75, s * 3.76], .285);
      block(p, 'orange', x * .79, 11.74, s * 3.88, .51, .52, .93);
    }
    for (const h of [4.3, 6.72, 10.38]) for (const x of [-.972, .972]) {
      const z = h > 9 ? 4.96 : 5.57;
      strut(p, 'steel', [x, h - 1, s * z], [-x, h + 1, s * (h > 9 ? 3.32 : z)], .134);
    }
    block(p, 'orange', 0, 9.18, s * 5.45, 2.59, .68, 1.27);
    block(p, 'amber', 0, 9.595, s * 5.31, 2.33, .17, .88);
    block(p, 'portalDark', 0, 2.69, s * 5.39, 1.99, 1.15, 1.09);
    for (let j = -2; j <= 2; j++) block(p, 'steel', 0, 2.69 + j * .133, s * 5.95, 1.14, .069, .07);
    pipe(p, 'steel', [0, 1.15, s * 3.59], [0, 1.15, s * 6.65], .87, 24);
    pipelineHead(p, { center: [0, 1.15, s * 6.562], diameter: 2.01, depth: .876, termination: 'valve', bolts: 10 });
    // Rails turn in over the rim and leave the central port clear.
    for (const z of [-.54, .54]) {
      pipe(p, 'steel', [s * 5.83, .06, z], [s * 5.83, 11.56, z], .094);
      pipe(p, 'black', [s * 5.83, 11.56, z], [s * 3.73, 11.56, z], .092);
      for (const y of [1.18, 5.92, 10.6]) pipe(p, 'steel', [s * (y === 5.92 ? 5.12 : 3.3), y, z], [s * 5.83, y, z], .085);
    }
    for (let i = 0; i < 25; i++) pipe(p, 'rib', [s * 5.83, .26 + i * .462, -.54], [s * 5.83, .26 + i * .462, .54], .05, 7);
  }
  for (let i = 0; i < 8; i++) rotated(p, (i + .5) * Math.PI / 4, q => {
    const path = [[3.53, .61], [3.71, 1.85], [4.89, 3.46], [5.36, 5.13], [5.35, 6.93], [4.83, 8.4], [3.53, 10.24], [3.97, 11.58]];
    for (let j = 1; j < path.length; j++) {
      const [z, y] = path[j - 1], [zz, yy] = path[j];
      strut(q, 'portalDark', [0, y, z], [0, yy, zz], .222, .223);
    }
    block(q, 'orange', 0, 1.09, 3.83, .79, .89, .56);
    block(q, 'steel', 0, .17, 4.11, .76, .34, .67);
    if (i % 2 === 0) for (const d of [-1, 1]) {
      strut(q, 'black', [0, 5.9, 5.41], [d * 1.54, 6.89, 5.13], .115);
      strut(q, 'black', [0, 5.9, 5.41], [d * 1.54, 4.92, 5.13], .115);
    }
  });
}

export function makeIndustrialFluidBuffer(p) { tank(p); }
