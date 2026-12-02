// Source: verticalbuild-visor-3d-v27/dist/wall-forms.js
// (straightWall/tiltedWall/triangularWall). Renovado 2026-12-02 al
// catálogo v27 aprobado: esquina inclinada como triángulo extruido
// (no malla subdividida). Rectas/panel/cóncavas/triangulares ya
// coincidían; se conserva el parámetro key (acabado) de producción.
// Ajuste 2026-12-02: relieve textura metal/hormigón según muestra
// wiki Walls (acero tablillas horizontales claras, hormigón juntas
// de paños), dentro del mismo volumen 8x0,5xH.
// Authored studies, not extracted game meshes. Registered in registry.js.
// Physical thickness is 0.5 m centred at Z=-0.25..+0.25 (wiki placement
// footprint is 1 m). Angular tilted walls keep their thin surface over
// the 8 m slope. The finish key recolours the same silhouette (orange
// FICSIT, steel, concrete).
import * as T from '../vendor/three.module.min.js';
import { block } from './primitives.js';

export function makeStraightWall(parts, heightM, key) {
  if (key !== 'steel' && key !== 'concrete') {
    // FICSIT (naranja): panel macizo v27 sin relieve adicional.
    block(parts, key, 0, heightM / 2, 0, 8, heightM, .5);
    return;
  }
  // Base ligeramente más fina para que el relieve no exceda 0,5 m.
  block(parts, key, 0, heightM / 2, 0, 8, heightM, .48);
  const H = heightM;
  for (const side of [-1, 1]) {
    const z = side * .24;
    if (key === 'steel') {
      // Muestra wiki Basic Wall (Steel): tablillas horizontales claras
      // sobre cuerpo carbón; bandas de borde superior/inferior oscuras.
      const ribs = H >= 4 ? 12 : 4;
      for (let i = 1; i <= ribs; i++) {
        const y = (i / (ribs + 1)) * (H - .3) + .15;
        block(parts, 'silver', 0, y, z, 7.9, .04, .02);
      }
      block(parts, 'black', 0, .09, z, 7.95, .18, .02);
      block(parts, 'black', 0, H - .09, z, 7.95, .18, .02);
    } else {
      // Muestra wiki Basic Wall (Concrete): paños grandes con juntas
      // horizontales/verticales y bulones, sin tablillas.
      block(parts, 'edge', 0, H / 2, z, 7.95, .035, .02);
      for (const x of [-2.66, 2.66]) block(parts, 'edge', x, H / 2, z, .035, H - .4, .02);
      for (const x of [-3.2, 0, 3.2]) block(parts, 'rib', x, H / 2, z, .09, .09, .02);
    }
  }
}

function tiltedWall(parts, height, kind, key) {
  if (kind === 'corner') return tiltedCornerPanel(parts, height, key);
  const num = kind === 'panel' ? 1 : 8;
  const size = 8;
  const thickness = Math.min(.22, height * .04);
  const positions = [];
  const quad = (a, b, c, d) => positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  const at = (i, j, face) => {
    const u = i / num, v = j / num;
    const s = kind === 'corner' ? Math.min(u, v) : kind === 'concave' ? Math.max(u, v) : v;
    const y = (height - thickness) * s + (face === 'top' ? thickness : 0);
    return [-size / 2 + size * u, y, -size / 2 + size * v];
  };
  for (let i = 0; i < num; i++) for (let j = 0; j < num; j++) {
    quad(at(i, j, 'top'), at(i, j + 1, 'top'), at(i + 1, j + 1, 'top'), at(i + 1, j, 'top'));
    quad(at(i, j, 'bottom'), at(i + 1, j, 'bottom'), at(i + 1, j + 1, 'bottom'), at(i, j + 1, 'bottom'));
  }
  for (let i = 0; i < num; i++) {
    quad(at(i, 0, 'bottom'), at(i, 0, 'top'), at(i + 1, 0, 'top'), at(i + 1, 0, 'bottom'));
    quad(at(i + 1, num, 'bottom'), at(i + 1, num, 'top'), at(i, num, 'top'), at(i, num, 'bottom'));
  }
  for (let j = 0; j < num; j++) {
    quad(at(0, j + 1, 'bottom'), at(0, j + 1, 'top'), at(0, j, 'top'), at(0, j, 'bottom'));
    quad(at(num, j, 'bottom'), at(num, j, 'top'), at(num, j + 1, 'top'), at(num, j + 1, 'bottom'));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  parts.push({ key, geometry });
}

function tiltedCornerPanel(parts, height, key) {
  const shape = new T.Shape([new T.Vector2(-4, -4), new T.Vector2(4, -4), new T.Vector2(4, 4)]);
  const depth = .20;
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  // Local XY is the triangular plan; local extrusion Z is physical thickness.
  // A shear raises the rear vertex, preserving a single planar triangle.
  const pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getY(i), t = pos.getZ(i);
    pos.setXYZ(i, x, (height - depth) * (z + 4) / 8 + t, z);
  }
  // Mapping plan XY to world XZ reflects orientation: restore outward faces.
  const a = pos.array;
  for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) [a[i + 3 + j], a[i + 6 + j]] = [a[i + 6 + j], a[i + 3 + j]];
  geometry.computeVertexNormals();
  parts.push({ key, geometry });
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
  parts.push({ key, geometry });
}

export function makeTiltedPanel(parts, heightM, key) { tiltedWall(parts, heightM, 'panel', key); }
export function makeTiltedCorner(parts, heightM, key) { tiltedWall(parts, heightM, 'corner', key); }
export function makeTiltedConcave(parts, heightM, key) { tiltedWall(parts, heightM, 'concave', key); }
export function makeRampWall(parts, heightM, key) { triangularWall(parts, heightM, false, key); }
export function makeRampWallInverted(parts, heightM, key) { triangularWall(parts, heightM, true, key); }
