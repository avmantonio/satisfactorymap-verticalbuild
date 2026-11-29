// Source: verticalbuild-catalogo-3d/forms.js; points come from the save, never the demo.
import * as T from '../vendor/three.module.min.js';

export function beltParts(points, width = 1.7) {
  if (points.length < 2) return [];
  const parts = [];
  const offsets = points.map((point, index) => {
    const before = points[Math.max(index-1,0)];
    const after = points[Math.min(index+1,points.length-1)];
    const side = new T.Vector3(after.z-before.z,0,before.x-after.x);
    return (side.lengthSq() ? side.normalize() : side.set(1,0,0));
  });
  function edge(side,height) {
    return points.map((p,i) => p.clone().addScaledVector(offsets[i],side).add(new T.Vector3(0,height,0)));
  }
  function strip(key,a,b) {
    const vertices = [];
    for (let i = 0; i < a.length-1; i++) {
      for (const point of [a[i],b[i],b[i+1],a[i],b[i+1],a[i+1],b[i+1],b[i],a[i],a[i+1],b[i+1],a[i]]) {
        vertices.push(point.x,point.y,point.z);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    parts.push({ key, geometry });
  }
  const half = width/2;
  strip('black',edge(-half,0),edge(half,0));
  for (const side of [-1,1]) {
    strip('teal',edge(side*half,-.26),edge(side*half,.13));
    strip('silver',edge(side*half,.13),edge(side*(half-.12),.13));
  }
  return parts;
}

export const BELT_CLASSES = Object.freeze(Array.from({length:6},(_,i)=>'Build_ConveyorBeltMk'+(i+1)+'_C'));

// Regional vertices are already clipped, origin-relative, Z-up world points.
// Converting the study's Y-up axes is a proper rotation (no mirrored winding).
export function regionalBeltParts(points) {
  const vectors = points.map(([x,y,z])=>new T.Vector3(x,z,-y));
  const parts = beltParts(vectors);
  try {
    return parts.map(({key,geometry})=>{
      geometry.rotateX(Math.PI/2);
      return {key,positions:new Float32Array(geometry.attributes.position.array)};
    });
  } finally {
    parts.forEach(({geometry})=>geometry.dispose());
  }
}

