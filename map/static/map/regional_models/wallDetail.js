// Source: verticalbuild-visor-3d-v34/dist/wall-detail-forms.js. Migrated
// 2026-12-11 from the v34 catalogue. Finish variants only recolor the frame
// ('orange' authored parts); panes and mullions keep their own keys, as in
// the zip's versions/recolorKeys scheme.
// Authored study, not an extracted game mesh. Registered in registry.js;
// actor-local pivot/orientation still needs visual review (see README.md).
import { block, profile, strut } from './primitives.js';

function windowWall(p, type, frameKey) {
  const custom = ['single', 'frame', 'panel', 'reinforced'].includes(type);
  const edge = custom ? frameKey : type === 'triple' ? 'silver' : 'edge', inside = custom ? 'edge' : 'black';
  const border = custom || type === 'triple' ? .28 : .13;
  for (const x of [-4 + border / 2, 4 - border / 2]) block(p, edge, x, 2, 0, border, 4, .50);
  for (const y of [border / 2, 4 - border / 2]) block(p, edge, 0, y, 0, 8 - 2 * border, border, .50);
  const x0 = -4 + border, x1 = 4 - border, y0 = border, y1 = 4 - border;
  for (const x of [x0 + .055, x1 - .055]) block(p, inside, x, 2, 0, .11, y1 - y0, .32);
  for (const y of [y0 + .055, y1 - .055]) block(p, inside, 0, y, 0, x1 - x0, .11, .32);
  block(p, 'glass', 0, 2, 0, x1 - x0 - .15, y1 - y0 - .15, .055);
  const bar = (x, y, u, v, w = .10, d = .20, key = 'black') => strut(p, key, [x, y, 0], [u, v, 0], w, d);
  const vbar = (x, w) => bar(x, y0, x, y1, w);
  if (['frame', 'panel'].includes(type)) for (const x of [-1.25, 1.25]) vbar(x, .115);
  if (type === 'panel') {
    for (const x of [-2.45, 0, 2.45]) vbar(x, .035);
    for (const y of [1.14, 2, 2.86]) bar(x0, y, x1, y, .036, .11);
  }
  if (type === 'reinforced') {
    for (const y of [.72, 3.28]) {
      block(p, 'black', 0, y, 0, x1 - x0, .72, .44);
      block(p, 'rib', 0, y + (y < 2 ? .30 : -.30), 0, x1 - x0, .058, .452);
    }
    bar(-2.12, 1.07, -1.20, 2.93, .17, .28);
    bar(1.57, 1.07, 1.02, 2.93, .17, .28);
  }
  if (type === 'angled') {
    bar(-2.55, y0, -1.68, y1, .17, .30);
    bar(2.55, y0, 1.68, y1, .17, .30);
  }
  if (type === 'triple') {
    for (const x of [-1.31, 1.31]) bar(x, y0, x, y1, .22, .44, 'silver');
    bar(x0, 2.89, x1, 2.89, .19, .44, 'silver');
    for (const z of [-.23, .23]) for (const x of [-2.64, 0, 2.64])
      block(p, 'steel', x, .17, z, 2.29, .089, .033);
  }
  if (type === 'hex') {
    bar(x0, 1.99, x1, 1.99, .17, .24);
    for (const v of [
      [x0 + .25, y1, -2.37, 1.99], [-2.37, 1.99, -3.51, y0],
      [-1.36, 1.99, -.33, y1], [-2.37, 1.99, -.90, y0],
      [.64, y1, 1.53, 1.99], [1.53, 1.99, .55, y0],
      [2.48, 1.99, x1 - .12, y1], [2.48, 1.99, 3.62, y0],
    ]) bar(...v, .145, .21);
  }
  if (type === 'honeycomb') honeycomb(bar, 1.73);
  if (type === 'angled') for (const x of [-3.73, 0, 3.73]) for (const y of [border / 2, 4 - border / 2])
    block(p, 'amber', x, y, 0, .32, border * .83, .50);
  if (custom) for (const x of [-3.75, 0, 3.75]) for (const y of [border / 2, 4 - border / 2])
    block(p, frameKey, x, y, 0, .20, border * .72, .50);
}
function honeycomb(bar, r) {
  const lines = new Set();
  const segment = (a, b) => {
    // Clip every bar to the inside of the glazing frame, de-duplicate shared edges.
    const c = a.slice(), d = b.slice();
    for (const [i, min, max] of [[0, -3.86, 3.86], [1, .14, 3.86]]) {
      if (Math.max(c[i], d[i]) < min || Math.min(c[i], d[i]) > max) return;
      const j = 1 - i;
      for (const v of [c, d]) {
        const other = v === c ? d : c;
        const bound = Math.min(max, Math.max(min, v[i]));
        if (bound !== v[i]) { v[j] += (other[j] - v[j]) * (bound - v[i]) / (other[i] - v[i]); v[i] = bound; }
      }
    }
    const key = [c, d].map(v => v.map(n => n.toFixed(4)).join(',')).sort().join('/');
    if (lines.has(key) || Math.hypot(c[0] - d[0], c[1] - d[1]) < .025) return;
    lines.add(key); bar(...c, ...d, .072, .115, 'silver');
  };
  const dx = Math.sqrt(3) * r, dy = 1.5 * r;
  for (let col = -2; col <= 2; col++)
    for (let row = -1; row <= 1; row++) {
      const x = (col + (Math.abs(row) % 2) * .5 + .15) * dx, y = 2 + row * dy;
      const points = Array.from({ length: 6 }, (_, k) => {
        const a = k * Math.PI / 3 + Math.PI / 6; return [x + r * Math.cos(a), y + r * Math.sin(a)];
      });
      points.forEach((a, k) => segment(a, points[(k + 1) % 6]));
    }
}

export function makeWindowSingle(parts, frameKey) { windowWall(parts, 'single', frameKey); }
export function makeWindowFrame(parts, frameKey) { windowWall(parts, 'frame', frameKey); }
export function makeWindowPanel(parts, frameKey) { windowWall(parts, 'panel', frameKey); }
export function makeWindowReinforced(parts, frameKey) { windowWall(parts, 'reinforced', frameKey); }
export function makeWindowAngled(parts) { windowWall(parts, 'angled'); }
export function makeWindowHex(parts) { windowWall(parts, 'hex'); }
export function makeWindowHoneycomb(parts) { windowWall(parts, 'honeycomb'); }
export function makeWindowTriple(parts) { windowWall(parts, 'triple'); }

function conveyorWall(p, count, frameKey) {
  const holeWidth = 2.05, holeBottom = .43, holeTop = 2.25;
  const xs = count === 1 ? [0] : count === 2 ? [-2.29, 2.29] : [-2.29, 0, 2.29];
  block(p, frameKey, 0, holeBottom / 2, 0, 8, holeBottom, .46);
  block(p, frameKey, 0, (4 + holeTop) / 2, 0, 8, 4 - holeTop, .46);
  let left = -4;
  for (const x of xs) {
    const a = x - holeWidth / 2, b = x + holeWidth / 2;
    block(p, frameKey, (left + a) / 2, (holeBottom + holeTop) / 2, 0, a - left, holeTop - holeBottom, .46);
    left = b;
    for (const end of [a, b]) block(p, 'edge', end, (holeBottom + holeTop) / 2, 0, .095, holeTop - holeBottom, .47);
    block(p, 'edge', x, holeBottom + .025, 0, holeWidth - .095, .075, .43);
    for (const dx of [-.57, 0, .57]) block(p, 'rib', x + dx, holeBottom + .061, 0, .23, .016, .28);
    for (const z of [-.218, .218]) for (const y of [holeBottom + .055, holeTop - .055]) {
      block(p, 'black', x, y, z, holeWidth - .09, .105, .055);
      block(p, 'hazardYellow', x, y, z + Math.sign(z) * .031, holeWidth - .14, .048, .006);
    }
  }
  block(p, frameKey, (left + 4) / 2, (holeBottom + holeTop) / 2, 0, 4 - left, holeTop - holeBottom, .46);
  for (const x of [-3.92, 3.92]) block(p, frameKey, x, 2, 0, .16, 4, .50);
}

export function makeConveyorWall(parts, count, frameKey) { conveyorWall(parts, count, frameKey); }

function industrialRailing(p) {
  for (const z of [-.38, .38]) {
    block(p, 'silver', 0, .045, z, 8, .09, .24);
    for (const x of [-3.86, -2.50, -1.24, 0, 1.24, 2.50, 3.86]) {
      block(p, 'steel', x, .48, z, .095, .87, .13);
      for (const y of [.17, .86]) block(p, 'amber', x, y, z, .13, .085, .15);
    }
    block(p, 'silver', 0, .91, z, 8, .10, .14);
    block(p, 'amber', 0, .982, z, 7.94, .036, .051);
    block(p, 'rib', 0, .53, z, 7.92, .052, .10);
  }
}

function barrier(p, high) {
  const h = high ? 2 : 1;
  const section = (key, points) => {
    const i = p.length;
    profile(p, key, points, 2, -2);
    p[i].geometry.rotateY(Math.PI / 2);
  };
  section('concrete', [[-.5, 0], [.5, 0], [.5, .083], [.39, .20], [-.39, .20], [-.5, .083]]);
  section('amber', [[-.433, .10], [.433, .10], [.398, .17], [-.398, .17]]);
  section('steel', [[-.38, .17], [.38, .17], [.336, h - .20], [.23, h], [-.23, h], [-.336, h - .20]]);
  for (const side of [-1, 1]) {
    const z = side * .36;
    for (let i = 0; i < 7; i++) {
      const x = -1.94 + i * .56, top = high ? .71 : .65;
      const pts = i % 2 === 0 ? [[x + .04, .25], [x + .50, .25], [x + .27, top]] :
        [[x + .04, top], [x + .27, .25], [x + .50, top]];
      profile(p, 'black', pts, z + .011, z - .011);
      for (let j = 0; j < 3; j++) {
        const a = pts[j], b = pts[(j + 1) % 3];
        strut(p, 'rib', [...a, z], [...b, z], .039, .035);
      }
    }
    for (const x of [-1.41, -.47, .47, 1.41]) block(p, 'black', x, h - .105, side * .284, .69, .041, .05);
    if (high) {
      const panel = [[-1.79, .79], [1.79, .79], [1.86, .87], [1.86, 1.62],
        [1.77, 1.71], [-1.77, 1.71], [-1.86, 1.62], [-1.86, .87]];
      profile(p, 'edge', panel, side * .347 + .014, side * .347 - .014);
      for (let j = 0; j < panel.length; j++) strut(p, 'rib', [...panel[j], side * .36], [...panel[(j + 1) % panel.length], side * .36], .038, .035);
    }
  }
}

function fence(p, tarp) {
  for (const x of [-1.87, 1.87]) {
    block(p, 'concrete', x, .08, 0, .26, .16, 1);
    block(p, 'steel', x, 1.02, 0, .095, 1.96, .12);
    block(p, 'amber', x, .54, 0, .15, .73, .16);
  }
  for (const y of [.25, 1.97]) block(p, y < 1 ? 'amber' : 'steel', 0, y, 0, 3.67, .06, .085);
  if (tarp) {
    const x0 = -1.82, w = 3.64, n = 10;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * w / n, center = x + w / (2 * n);
      profile(p, i % 5 === 0 ? 'rib' : 'bufferBlue', [[x, .31], [x + w / n, .31], [x + w / n, 1.91], [x, 1.91]],
        i % 2 ? .039 : .030, i % 2 ? -.039 : -.030);
      if (i % 2 === 0) block(p, 'rib', center, 1.91, 0, .039, .07, .11);
    }
  } else {
    block(p, 'glass', 0, 1.115, 0, 3.63, 1.65, .02);
    strut(p, 'steel', [-1.815, .29, 0], [1.815, 1.94, 0], .028);
    strut(p, 'steel', [-1.815, 1.94, 0], [1.815, .29, 0], .028);
  }
}

export function makeIndustrialRailing(parts) { industrialRailing(parts); }
export function makeBarrierLow(parts) { barrier(parts, false); }
export function makeBarrierHigh(parts) { barrier(parts, true); }
export function makeChainLinkFence(parts) { fence(parts, false); }
export function makeTarpFence(parts) { fence(parts, true); }
