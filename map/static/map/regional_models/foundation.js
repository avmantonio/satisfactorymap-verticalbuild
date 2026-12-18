// Source dimensions: exact Foundation class variants (8xH x 8 m) and extracted
// U5 Foundation surfaces/icons. Geometry is a single 12-triangle prism per block;
// surface identity (FICSIT, Grip Metal, Concrete, Polished Concrete, Asphalt) is
// painted onto procedural CanvasTextures rather than modelled as extra geometry.
import * as T from '../vendor/three.module.min.js';

const W = 8;

const FINISH_CONFIG = Object.freeze({
  ficsit:   { finish: 'ficsit',   topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  metal:    { finish: 'metal',    topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  steel:    { finish: 'metal',    topKey: 'rib',      sideKey: 'steel',    sizedSide: true },
  concrete: { finish: 'concrete', topKey: 'concrete', sideKey: 'edge',     sizedSide: false },
  polished: { finish: 'polished', topKey: 'silver',   sideKey: 'edge',     sizedSide: false },
  silver:   { finish: 'polished', topKey: 'silver',   sideKey: 'edge',     sizedSide: false },
  asphalt:  { finish: 'asphalt',  topKey: 'dark',     sideKey: 'concrete', sizedSide: false },
  dark:     { finish: 'asphalt',  topKey: 'dark',     sideKey: 'concrete', sizedSide: false },
});

function buildQuads(quads) {
  const positions = [];
  const uv = [];
  for (const [a, b, c, d] of quads) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function make(parts, heightM = 1, surface = 'concrete') {
  if (![1, 2, 4].includes(heightM)) throw new Error('Unsupported foundation height: ' + heightM);
  const cfg = FINISH_CONFIG[surface];
  if (!cfg) throw new Error('Unsupported foundation surface: ' + surface);

  const h = heightM;
  const x0 = -W / 2, x1 = W / 2;
  const z0 = -W / 2, z1 = W / 2;

  const topBottom = buildQuads([
    // Top (+Y)
    [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]],
    // Bottom (-Y)
    [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]],
  ]);
  const sides = buildQuads([
    // Front (+Z)
    [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]],
    // Back (-Z)
    [[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]],
    // Right (+X)
    [[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]],
    // Left (-X)
    [[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]],
  ]);

  const sideFinish = cfg.finish === 'asphalt' ? 'concrete' : cfg.finish;
  const sideTexture = 'foundation-' + sideFinish + '-side' + (cfg.sizedSide ? '-' + h + 'm' : '');
  parts.push({ key: cfg.topKey, texture: 'foundation-' + cfg.finish + '-top', geometry: topBottom });
  parts.push({ key: cfg.sideKey, texture: sideTexture, geometry: sides });
}

function drawCorrugatedSide(ctx, w, h, heightM, diagonalBrace) {
  // Base metal sheet
  ctx.fillStyle = '#384147';
  ctx.fillRect(0, 0, w, h);

  // Vertical corrugated ribs
  const ribs = 20;
  const step = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step;
    ctx.fillStyle = '#252c30';
    ctx.fillRect(x, 0, step * 0.32, h);
    ctx.fillStyle = '#4c575e';
    ctx.fillRect(x + step * 0.32, 0, step * 0.42, h);
    ctx.fillStyle = '#606d75';
    ctx.fillRect(x + step * 0.74, 0, step * 0.14, h);
  }

  // Subtle rivet rows matching the corrugated panel
  const rows = heightM === 1 ? [0.5] : heightM === 2 ? [0.3, 0.7] : [0.22, 0.5, 0.78];
  ctx.fillStyle = 'rgba(205, 214, 218, 0.42)';
  for (const ry of rows) {
    const y = Math.round(h * ry);
    for (let i = 0; i < ribs; i += 2) {
      ctx.fillRect(Math.round((i + 0.5) * step) - 1, y - 1, 2, 2);
    }
  }

  // Dark frame rails (constant physical thickness ~0.22 m)
  const railH = Math.max(5, Math.round((h / heightM) * 0.22));
  const postW = 11;
  ctx.fillStyle = '#181e22';
  ctx.fillRect(0, 0, w, railH);
  ctx.fillRect(0, h - railH, w, railH);
  ctx.fillRect(0, 0, postW, h);
  ctx.fillRect(w - postW, 0, postW, h);

  // Subtle inner edge highlight on rails
  ctx.fillStyle = 'rgba(150, 165, 174, 0.28)';
  ctx.fillRect(postW, railH, w - postW * 2, 1.5);
  ctx.fillRect(postW, h - railH - 1.5, w - postW * 2, 1.5);

  if (diagonalBrace) {
    const bw = Math.max(5, Math.round(railH * 0.85));
    ctx.save();
    ctx.beginPath();
    ctx.rect(postW - 2, railH - 2, w - (postW - 2) * 2, h - (railH - 2) * 2);
    ctx.clip();
    ctx.strokeStyle = '#535e65';
    ctx.lineWidth = bw + 2.5;
    ctx.beginPath();
    ctx.moveTo(postW, railH);
    ctx.lineTo(w - postW, h - railH);
    ctx.stroke();
    ctx.strokeStyle = '#181e22';
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.moveTo(postW, railH);
    ctx.lineTo(w - postW, h - railH);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFicsitTop(ctx, s) {
  // Outer dark structural frame
  ctx.fillStyle = '#1f262b';
  ctx.fillRect(0, 0, s, s);

  // Subtle separation hairline on the outer rim
  ctx.strokeStyle = '#111619';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, s - 2, s - 2);

  // Mid border band around the grates
  const pad = 12;
  ctx.fillStyle = '#323b41';
  ctx.fillRect(pad, pad, s - pad * 2, s - pad * 2);

  // Perimeter slotted grates (2 bands per edge, matching the U5 FICSIT top)
  const drawGrate = (x, y, w, h, verticalSlots) => {
    ctx.fillStyle = '#b4bcc0';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#20272c';
    if (verticalSlots) {
      for (let gx = x + 3; gx < x + w - 3; gx += 6) {
        ctx.fillRect(gx, y + 2, 2.5, h - 4);
      }
    } else {
      for (let gy = y + 3; gy < y + h - 3; gy += 6) {
        ctx.fillRect(x + 2, gy, w - 4, 2.5);
      }
    }
  };
  const gOff = 18;
  const gThick = 14;
  const gLen = 84;
  // Top & bottom grates
  drawGrate(34, gOff, gLen, gThick, true);
  drawGrate(s - 34 - gLen, gOff, gLen, gThick, true);
  drawGrate(34, s - gOff - gThick, gLen, gThick, true);
  drawGrate(s - 34 - gLen, s - gOff - gThick, gLen, gThick, true);
  // Left & right grates
  drawGrate(gOff, 34, gThick, gLen, false);
  drawGrate(gOff, s - 34 - gLen, gThick, gLen, false);
  drawGrate(s - gOff - gThick, 34, gThick, gLen, false);
  drawGrate(s - gOff - gThick, s - 34 - gLen, gThick, gLen, false);

  // Corner reinforcement plates
  const corner = 24;
  ctx.fillStyle = '#181e22';
  for (const [cx, cy] of [[0, 0], [s - corner, 0], [0, s - corner], [s - corner, s - corner]]) {
    ctx.fillRect(cx, cy, corner, corner);
  }

  // Light inner trim around the central tiled deck
  const inner = 38;
  ctx.fillStyle = '#adb5b9';
  ctx.fillRect(inner, inner, s - inner * 2, s - inner * 2);

  // Central grey tiled deck (3x3 panel pattern)
  const deck = 42;
  const deckW = s - deck * 2;
  ctx.fillStyle = '#626b72';
  ctx.fillRect(deck, deck, deckW, deckW);

  ctx.strokeStyle = '#384148';
  ctx.lineWidth = 2;
  const third = deckW / 3;
  for (let i = 1; i <= 2; i++) {
    const p = Math.round(deck + third * i);
    ctx.beginPath();
    ctx.moveTo(p, deck); ctx.lineTo(p, deck + deckW);
    ctx.moveTo(deck, p); ctx.lineTo(deck + deckW, p);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220, 228, 232, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(deck + 1, deck + 1, deckW - 2, deckW - 2);
}

function drawMetalTop(ctx, s) {
  // Outer dark frame + corners
  ctx.fillStyle = '#1d2429';
  ctx.fillRect(0, 0, s, s);

  const pad = 12;
  ctx.fillStyle = '#677179';
  ctx.fillRect(pad, pad, s - pad * 2, s - pad * 2);

  // Simplified diamond-plate tread (low contrast to avoid aliasing at distance)
  ctx.fillStyle = '#7b868f';
  const step = 16;
  for (let y = pad + 6; y < s - pad - 4; y += step) {
    for (let x = pad + 6; x < s - pad - 4; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(alt ? Math.PI / 4 : -Math.PI / 4);
      ctx.fillRect(-3.5, -1, 7, 2);
      ctx.restore();
    }
  }

  // 4-quadrant panel seams
  ctx.strokeStyle = '#2d363c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s / 2, pad); ctx.lineTo(s / 2, s - pad);
  ctx.moveTo(pad, s / 2); ctx.lineTo(s - pad, s / 2);
  ctx.stroke();

  // Corner caps
  const corner = 20;
  ctx.fillStyle = '#161b1f';
  for (const [cx, cy] of [[0, 0], [s - corner, 0], [0, s - corner], [s - corner, s - corner]]) {
    ctx.fillRect(cx, cy, corner, corner);
  }
}

function drawConcreteTop(ctx, s) {
  ctx.fillStyle = '#8b9088';
  ctx.fillRect(0, 0, s, s);
  // Subtle outer separation seam for 8x8 m grid readability
  ctx.strokeStyle = 'rgba(42, 46, 44, 0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
  // Faint inner bevel seam
  ctx.strokeStyle = 'rgba(54, 58, 55, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, s - 20, s - 20);
}

function drawConcreteSide(ctx, w, h) {
  ctx.fillStyle = '#777c75';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(40, 44, 42, 0.36)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
}

function drawPolishedTop(ctx, s) {
  const grad = ctx.createLinearGradient(0, 0, s, s);
  grad.addColorStop(0, '#b5bbc0');
  grad.addColorStop(0.5, '#a6adb3');
  grad.addColorStop(1, '#98a0a7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  // Subtle separation border and faint quadrant cross
  ctx.strokeStyle = 'rgba(52, 58, 63, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
  ctx.strokeStyle = 'rgba(52, 58, 63, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(s / 2, 4); ctx.lineTo(s / 2, s - 4);
  ctx.moveTo(4, s / 2); ctx.lineTo(s - 4, s / 2);
  ctx.stroke();
}

function drawPolishedSide(ctx, w, h) {
  ctx.fillStyle = '#5a6064';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(28, 32, 35, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
}

function drawAsphaltTop(ctx, s) {
  ctx.fillStyle = '#33363b';
  ctx.fillRect(0, 0, s, s);
  // Subtle separation seam so adjacent 8x8 m asphalt tiles stay readable
  ctx.strokeStyle = 'rgba(14, 16, 19, 0.62)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.strokeRect(3.5, 3.5, s - 7, s - 7);
}

export function foundationTexture(key, THREE) {
  if (typeof key !== 'string' || !key.startsWith('foundation-')) return null;
  const sideMatch = key.match(/^foundation-(ficsit|metal)-side-(\d+)m$/);
  const canvas = document.createElement('canvas');
  if (sideMatch) {
    const heightM = Number(sideMatch[2]);
    canvas.width = 256;
    canvas.height = heightM * 64;
    const ctx = canvas.getContext('2d');
    drawCorrugatedSide(ctx, canvas.width, canvas.height, heightM, sideMatch[1] === 'ficsit');
  } else if (key === 'foundation-concrete-side' || key === 'foundation-polished-side') {
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (key === 'foundation-concrete-side') drawConcreteSide(ctx, 128, 128);
    else drawPolishedSide(ctx, 128, 128);
  } else {
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (key === 'foundation-ficsit-top') drawFicsitTop(ctx, 256);
    else if (key === 'foundation-metal-top') drawMetalTop(ctx, 256);
    else if (key === 'foundation-concrete-top') drawConcreteTop(ctx, 256);
    else if (key === 'foundation-polished-top') drawPolishedTop(ctx, 256);
    else if (key === 'foundation-asphalt-top') drawAsphaltTop(ctx, 256);
    else return null;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (key.includes('-side')) texture.wrapS = THREE.RepeatWrapping;
  return texture;
}
