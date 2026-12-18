// Source: verticalbuild-visor-3d-v36/dist/architecture-forms.js
// (walkway/catwalk) and forms.js (catwalkTexture). Migrated 2026-12-18:
// all eleven types now use the v36 family construction — one
// walkway(type, modern) builder with industrial plate decks or the
// modern catwalkGrid surface — replacing the v27/v34 hybrid helpers.
// Authored study, not an extracted game mesh.
// Actor-local orientation measured from save chains: straight travels
// along actor X, T/corner exits toward -X, ramp and stairs ascend +X.
import * as T from '../vendor/three.module.min.js';
import { block, slab, strut } from './primitives.js';

const walkwayRise = { ramp: 2, stairs: 4 };
const stairTreads = 16;

// The same closed edges drive rail placement and leave all connection edges free.
const protectedSides = {
  straight: ['left', 'right'], corner: ['left', 'back'], cross: [],
  tee: ['left'], ramp: ['left', 'right'], stairs: ['left', 'right'],
};

function gridSurface(p, x, y, z, width, depth) {
  const g = new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(x, y, z);
  // Keep the same grid pitch as the original crossing, even on narrow treads.
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 3.94, uv.getY(i) * depth / 3.94);
  p.push({ key: 'catwalkGrid', texture: 'catwalk-grid', geometry: g });
}

function modernDeck(p) {
  slab(p, 'edge', 0, .055, 0, 4, .11, 4, .04);
  gridSurface(p, 0, .111, 0, 3.94, 3.94);
}

function industrialDeck(p, type) {
  slab(p, 'edge', 0, .13, 0, 4, .26, 4, .12);
  block(p, 'rib', 0, .261, 0, 3.84, .042, 3.84);
  // Cut a continuous dark channel pattern into the arrangement of the
  // metal plates, rather than laying blocking bars across the open edges.
  const grid = [-1.92, -.15, .15, 1.92];
  const channel = (x, z) => {
    if (type === 'cross' || type === 'straight') return x === 1 || z === 1;
    if (type === 'corner') return (x === 1 && z >= 1) || (z === 1 && x >= 1);
    if (type === 'tee') return x === 1 || (z === 1 && x >= 1);
    return x === 1;
  };
  for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 3; iz++) {
    const x = (grid[ix] + grid[ix + 1]) / 2, z = (grid[iz] + grid[iz + 1]) / 2;
    const w = grid[ix + 1] - grid[ix], d = grid[iz + 1] - grid[iz];
    const grooved = channel(ix, iz);
    block(p, grooved ? 'black' : 'silver', x, .296, z, w - .005, .028, d - .005);
    if (grooved && (w > .4 || d > .4)) {
      const alongZ = d > w, n = 9;
      for (let j = 0; j < n; j++) {
        const t = (j + .5) / n - .5;
        block(p, 'rib', x + (alongZ ? 0 : w * t), .309, z + (alongZ ? d * t : 0),
          alongZ ? w - .02 : .027, .007, alongZ ? .027 : d - .02);
      }
    }
  }
}

function railSection(p, side, modern, deckY, ownedPosts, postY = deckY) {
  const place = (s, h, base = deckY) => {
    const [x, z] = side === 'left' ? [-1.88, s] : side === 'right' ? [1.88, s] : [s, -1.88];
    return [x, base(z) + h, z];
  };
  for (const s of [-1.88, -.63, .63, 1.88]) {
    const [x, y, z] = place(s, .59, postY);
    const post = x + ':' + z;
    if (ownedPosts.has(post)) continue;
    ownedPosts.add(post);
    block(p, 'rib', x, y, z, .105, 1.18, .105);
    block(p, modern ? 'orange' : 'steel', x, y - .54, z, .17, .11, .17);
  }
  const top = modern ? 'orange' : 'silver', middle = modern ? 'orange' : 'rib';
  for (const [key, h, w] of [[top, 1.19, .09], [middle, .61, .065], [modern ? 'orange' : 'silver', .07, .09]])
    strut(p, key, place(-1.88, h), place(1.88, h), w);
}

function slope(g, heightAt) {
  const xyz = g.getAttribute('position');
  for (let i = 0; i < xyz.count; i++) xyz.setY(i, xyz.getY(i) + heightAt(xyz.getZ(i)));
  g.computeVertexNormals();
}

function walkway(p, type, modern) {
  const first = p.length;
  const stairs = type === 'stairs', rise = walkwayRise[type] ?? 0;
  const surface = modern ? .111 : .31;
  const heightAt = z => rise * (z + 2) / 4;
  const run = 4 / stairTreads;
  const treadY = i => surface + rise * i / (stairTreads - 1);
  const deckY = z => surface + heightAt(z);
  const stairRailY = z => surface + rise * (z + 2 - run / 2) / (4 - run);
  const stairPostY = z => treadY(Math.min(stairTreads - 1, Math.floor((z + 2) / run)));
  if (stairs) {
    for (let i = 0; i < stairTreads; i++) {
      const z = -2 + (i + .5) * run, y = treadY(i);
      block(p, 'edge', 0, y - .055, z, 3.72, .11, run);
      gridSurface(p, 0, y + .001, z, 3.69, run - .012);
    }
    for (const x of [-1.88, 1.88]) {
      block(p, 'steel', x, surface - .07, 0, .24, .18, 4);
      slope(p.at(-1).geometry, heightAt);
    }
  } else {
    if (modern) modernDeck(p);
    else industrialDeck(p, type);
    if (rise) for (let i = first; i < p.length; i++) slope(p[i].geometry, heightAt);
  }
  const ownedPosts = new Set();
  for (const side of protectedSides[type])
    railSection(p, side, modern, stairs ? stairRailY : deckY, ownedPosts, stairs ? stairPostY : deckY);
  // Junction corners on the industrial reference are low mounting tabs,
  // never standing posts. The modern crossing keeps its approved deck.
  if ((type === 'cross' || type === 'tee') && !modern) {
    for (const x of [-1.72, 1.72]) for (const z of [-1.72, 1.72]) {
      block(p, 'steel', x, .305, z, .32, .025, .085);
      block(p, 'steel', x, .305, z, .085, .025, .32);
    }
  }
  // Actor-local yaw measured from save chains (see header). The v36
  // catalogue rotates only risen pieces by PI; here straight, ramp and
  // stairs turn PI/2 (travel/ascend along actor X) and corner/tee turn
  // PI (exits toward actor -X/+Y); the crossing stays unrotated.
  const yaw = type === 'cross' ? 0 : (type === 'straight' || rise) ? Math.PI / 2 : Math.PI;
  if (yaw) for (let i = first; i < p.length; i++) p[i].geometry.rotateY(yaw);
}

export function makeWalkwayStraight(parts) { walkway(parts, 'straight', false); }
export function makeWalkwayCorner(parts) { walkway(parts, 'corner', false); }
export function makeWalkwayCrossing(parts) { walkway(parts, 'cross', false); }
export function makeWalkwayT(parts) { walkway(parts, 'tee', false); }
export function makeWalkwayRamp(parts) { walkway(parts, 'ramp', false); }
export function makeCatwalkStraight(parts) { walkway(parts, 'straight', true); }
export function makeCatwalkCorner(parts) { walkway(parts, 'corner', true); }
export function makeCatwalkCrossing(parts) { walkway(parts, 'cross', true); }
export function makeCatwalkT(parts) { walkway(parts, 'tee', true); }
export function makeCatwalkRamp(parts) { walkway(parts, 'ramp', true); }
export function makeCatwalkStairs(parts) { walkway(parts, 'stairs', true); }

// v36 forms.js catwalkTexture: 64px tile, 16px cells — dark seams, bright
// inner edge, mid base — over catalogue colour #c3c8c5. Regional textured
// batches render with white colour, so tones below already include it.
export function catwalkGridTexture(key, THREE) {
  if (key !== 'catwalk-grid') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgb(118,122,120)';
  ctx.fillRect(0, 0, 256, 256);
  for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
    const x = cx * 64, y = cy * 64;
    ctx.fillStyle = 'rgb(162,166,164)';
    ctx.fillRect(x + 8, y + 8, 4, 56);
    ctx.fillRect(x + 8, y + 8, 56, 4);
    ctx.fillStyle = 'rgb(57,59,58)';
    ctx.fillRect(x, y, 8, 64);
    ctx.fillRect(x, y, 64, 8);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.anisotropy = 4;
  return texture;
}
