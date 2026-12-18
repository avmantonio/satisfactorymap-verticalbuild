// Source: verticalbuild-visor-3d-v27/dist/wall-forms.js
// (straightWall/tiltedWall/triangularWall). Surface identity (FICSIT orange
// recessed panels, Concrete seams/tie-holes, Steel horizontal slats + dark
// rails) is painted onto procedural CanvasTextures on clean low-poly geometry.
import * as T from '../vendor/three.module.min.js';

const FINISH_BY_KEY = Object.freeze({
  orange: 'ficsit',
  ficsit: 'ficsit',
  steel: 'steel',
  concrete: 'concrete',
});

function wallFinish(key) {
  return FINISH_BY_KEY[key] || null;
}

function wallTextureKey(key, heightM) {
  const finish = wallFinish(key);
  if (!finish) return null;
  return 'wall-' + finish + '-' + (heightM <= 1 ? '1m' : '4m');
}

export function makeStraightWall(parts, heightM, key) {
  const geometry = new T.BoxGeometry(8, heightM, 0.5).translate(0, heightM / 2, 0);
  const texture = wallTextureKey(key, heightM);
  parts.push(texture ? { key, texture, geometry } : { key, geometry });
}

function tiltedWall(parts, height, kind, key) {
  if (kind === 'corner') return tiltedCornerPanel(parts, height, key);
  const num = kind === 'panel' ? 1 : 8;
  const size = 8;
  const thickness = Math.min(.22, height * .04);
  const positions = [];
  const uv = [];
  const quad = (a, b, c, d, ua, ub, uc, ud) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  };
  const at = (i, j, face) => {
    const u = i / num, v = j / num;
    const s = kind === 'corner' ? Math.min(u, v) : kind === 'concave' ? Math.max(u, v) : v;
    const y = (height - thickness) * s + (face === 'top' ? thickness : 0);
    return [-size / 2 + size * u, y, -size / 2 + size * v];
  };
  for (let i = 0; i < num; i++) for (let j = 0; j < num; j++) {
    const u0 = i / num, u1 = (i + 1) / num, v0 = j / num, v1 = (j + 1) / num;
    quad(at(i, j, 'top'), at(i, j + 1, 'top'), at(i + 1, j + 1, 'top'), at(i + 1, j, 'top'),
      [u0, v0], [u0, v1], [u1, v1], [u1, v0]);
    quad(at(i, j, 'bottom'), at(i + 1, j, 'bottom'), at(i + 1, j + 1, 'bottom'), at(i, j + 1, 'bottom'),
      [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  }
  for (let i = 0; i < num; i++) {
    const u0 = i / num, u1 = (i + 1) / num;
    quad(at(i, 0, 'bottom'), at(i, 0, 'top'), at(i + 1, 0, 'top'), at(i + 1, 0, 'bottom'),
      [u0, 0], [u0, 1], [u1, 1], [u1, 0]);
    quad(at(i + 1, num, 'bottom'), at(i + 1, num, 'top'), at(i, num, 'top'), at(i, num, 'bottom'),
      [u1, 0], [u1, 1], [u0, 1], [u0, 0]);
  }
  for (let j = 0; j < num; j++) {
    const v0 = j / num, v1 = (j + 1) / num;
    quad(at(0, j + 1, 'bottom'), at(0, j + 1, 'top'), at(0, j, 'top'), at(0, j, 'bottom'),
      [v1, 0], [v1, 1], [v0, 1], [v0, 0]);
    quad(at(num, j, 'bottom'), at(num, j, 'top'), at(num, j + 1, 'top'), at(num, j + 1, 'bottom'),
      [v0, 0], [v0, 1], [v1, 1], [v1, 0]);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const texture = wallTextureKey(key, height);
  parts.push(texture ? { key, texture, geometry } : { key, geometry });
}

function tiltedCornerPanel(parts, height, key) {
  const shape = new T.Shape([new T.Vector2(-4, -4), new T.Vector2(4, -4), new T.Vector2(4, 4)]);
  const depth = .20;
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  const pos = geometry.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getY(i), t = pos.getZ(i);
    const y = (height - depth) * (z + 4) / 8 + t;
    pos.setXYZ(i, x, y, z);
    uv[i * 2] = (x + 4) / 8;
    uv[i * 2 + 1] = Math.max(0, Math.min(1, y / height));
  }
  const a = pos.array;
  for (let i = 0; i < a.length; i += 9) {
    for (let j = 0; j < 3; j++) [a[i + 3 + j], a[i + 6 + j]] = [a[i + 6 + j], a[i + 3 + j]];
    const vi = (i / 3);
    for (let j = 0; j < 2; j++) [uv[(vi + 1) * 2 + j], uv[(vi + 2) * 2 + j]] = [uv[(vi + 2) * 2 + j], uv[(vi + 1) * 2 + j]];
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const texture = wallTextureKey(key, height);
  parts.push(texture ? { key, texture, geometry } : { key, geometry });
}

function triangularWall(parts, height, upper, key) {
  const shape = new T.Shape();
  if (upper) {
    shape.moveTo(-4, 0);
    shape.lineTo(-4, height);
    shape.lineTo(4, height);
  } else {
    shape.moveTo(-4, 0);
    shape.lineTo(4, 0);
    shape.lineTo(4, height);
  }
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: false, curveSegments: 1 });
  geometry.translate(0, 0, -.25);
  const pos = geometry.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + 4) / 8;
    uv[i * 2 + 1] = pos.getY(i) / height;
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const texture = wallTextureKey(key, height);
  parts.push(texture ? { key, texture, geometry } : { key, geometry });
}

export function makeTiltedPanel(parts, heightM, key) { tiltedWall(parts, heightM, 'panel', key); }
export function makeTiltedCorner(parts, heightM, key) { tiltedWall(parts, heightM, 'corner', key); }
export function makeTiltedConcave(parts, heightM, key) { tiltedWall(parts, heightM, 'concave', key); }
export function makeRampWall(parts, heightM, key) { triangularWall(parts, heightM, false, key); }
export function makeRampWallInverted(parts, heightM, key) { triangularWall(parts, heightM, true, key); }

function drawFicsitWall(ctx, w, h, is1m) {
  ctx.fillStyle = '#d77238';
  ctx.fillRect(0, 0, w, h);

  // Subtle perimeter seam for panel readability
  ctx.strokeStyle = 'rgba(72, 32, 12, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  if (is1m) {
    // 1 m FICSIT wall: clean orange band with subtle vertical rib grooves
    ctx.fillStyle = 'rgba(84, 38, 14, 0.28)';
    for (const x of [16, 20, 126, 130, 236, 240]) ctx.fillRect(x, 2, 2, h - 4);
    return;
  }

  // Vertical trim grooves separating the two recessed bays (IconDesc_FicsitWall8x4_512)
  ctx.fillStyle = 'rgba(84, 38, 14, 0.30)';
  for (const x of [14, 18, 126, 130, 238, 242]) ctx.fillRect(x, 3, 2, h - 6);

  for (const bx of [28, 144]) {
    const bw = 84;
    const by = 12;
    const bh = h - 24;
    // Recessed bay background
    ctx.fillStyle = '#c8652e';
    ctx.fillRect(bx, by, bw, bh);
    // Top shadow & bottom highlight inside recess
    ctx.fillStyle = 'rgba(55, 22, 8, 0.48)';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = 'rgba(255, 182, 132, 0.25)';
    ctx.fillRect(bx, by + bh - 3, bw, 3);
    // Two horizontal upper bands + lower panel outline
    ctx.strokeStyle = 'rgba(82, 34, 12, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 4, by + 5, bw - 8, 18);
    ctx.strokeRect(bx + 4, by + 25, bw - 8, 16);
    ctx.strokeRect(bx + 4, by + 44, bw - 8, bh - 49);
    // Signature dark vertical slots flanking the lower panel shoulders
    ctx.fillStyle = '#1b2024';
    ctx.fillRect(bx + 6, by + 46, 4, 18);
    ctx.fillRect(bx + bw - 10, by + 46, 4, 18);
  }
}

function drawConcreteWall(ctx, w, h, is1m) {
  ctx.fillStyle = '#8b9088';
  ctx.fillRect(0, 0, w, h);

  // Outer panel seam
  ctx.strokeStyle = 'rgba(42, 46, 44, 0.52)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  if (is1m) {
    ctx.strokeStyle = 'rgba(46, 50, 48, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 6, w - 16, h - 12);
    return;
  }

  // Chamfered inner concrete frame + horizontal mid seam (IconDesc_ConcWall8x4_512)
  ctx.strokeStyle = 'rgba(44, 48, 46, 0.44)';
  ctx.lineWidth = 2;
  const m = 12, c = 10;
  ctx.beginPath();
  ctx.moveTo(m + c, m);
  ctx.lineTo(w - m - c, m);
  ctx.lineTo(w - m, m + c);
  ctx.lineTo(w - m, h - m - c);
  ctx.lineTo(w - m - c, h - m);
  ctx.lineTo(m + c, h - m);
  ctx.lineTo(m, h - m - c);
  ctx.lineTo(m, m + c);
  ctx.closePath();
  ctx.stroke();

  // Mid horizontal seam
  ctx.beginPath();
  ctx.moveTo(m, h / 2);
  ctx.lineTo(w - m, h / 2);
  ctx.stroke();

  // Four subtle tie-rod holes
  ctx.fillStyle = 'rgba(38, 42, 40, 0.55)';
  for (const x of [76, 180]) {
    for (const y of [h / 2 - 8, h / 2 + 8]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSteelWall(ctx, w, h, is1m) {
  // Base charcoal steel
  ctx.fillStyle = '#363e44';
  ctx.fillRect(0, 0, w, h);

  // Horizontal steel slats (IconDesc_SteelWall8x4_512)
  const slats = is1m ? 4 : 14;
  const railH = is1m ? 6 : 11;
  const innerH = h - railH * 2;
  const step = innerH / slats;
  for (let i = 0; i < slats; i++) {
    const y = railH + i * step;
    ctx.fillStyle = '#262d32';
    ctx.fillRect(0, y, w, step * 0.28);
    ctx.fillStyle = '#5c666e';
    ctx.fillRect(0, y + step * 0.28, w, step * 0.46);
    ctx.fillStyle = '#8b959c';
    ctx.fillRect(0, y + step * 0.74, w, Math.max(1, step * 0.16));
  }

  // Subtle vertical rivet columns
  ctx.fillStyle = 'rgba(28, 34, 38, 0.55)';
  for (const x of [48, 128, 208]) {
    for (let i = 0; i < slats; i += 2) {
      ctx.fillRect(x - 1, Math.round(railH + (i + 0.5) * step) - 1, 2, 2);
    }
  }

  // Top & bottom dark structural rails + thin side edge
  ctx.fillStyle = '#181e22';
  ctx.fillRect(0, 0, w, railH);
  ctx.fillRect(0, h - railH, w, railH);
  ctx.fillRect(0, 0, 5, h);
  ctx.fillRect(w - 5, 0, 5, h);
}

export function wallTexture(key, THREE) {
  if (typeof key !== 'string' || !key.startsWith('wall-')) return null;
  const match = key.match(/^wall-(ficsit|concrete|steel)-(1m|4m)$/);
  if (!match) return null;
  const [, finish, size] = match;
  const is1m = size === '1m';
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = is1m ? 48 : 128;
  const ctx = canvas.getContext('2d');
  if (finish === 'ficsit') drawFicsitWall(ctx, canvas.width, canvas.height, is1m);
  else if (finish === 'concrete') drawConcreteWall(ctx, canvas.width, canvas.height, is1m);
  else drawSteelWall(ctx, canvas.width, canvas.height, is1m);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
