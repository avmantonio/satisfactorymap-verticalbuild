// Source: verticalbuild-visor-3d-v27/dist/forms.js + wall-forms.js
// (straightWall, wall 4 m). Delegates to walls.js so Build_Wall_8x4_01/02_C
// share the same lightweight 12-triangle textured FICSIT wall panel.
import { makeStraightWall } from './walls.js';

export function make(parts) {
  makeStraightWall(parts, 4, 'orange');
}
