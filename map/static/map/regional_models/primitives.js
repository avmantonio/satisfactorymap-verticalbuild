// Shared modeling primitives from verticalbuild-catalogo-3d. Authored geometry, not game meshes.
import * as T from '../vendor/three.module.min.js';

export function block(parts, key, x, y, z, w, h, d) {
  parts.push({ key, geometry:new T.BoxGeometry(w,h,d).translate(x,y,z) });
}

export function cylinder(parts, key, x, y, z, r, h, r2 = r) {
  parts.push({ key, geometry:new T.CylinderGeometry(r,r2,h,10).translate(x,y,z) });
}

export function slab(parts, key, x, y, z, w, h, d, cut) {
  const shape = new T.Shape();
  shape.moveTo(-w/2+cut,-d/2);
  for (const [a,b] of [[w/2-cut,-d/2],[w/2,-d/2+cut],[w/2,d/2-cut],[w/2-cut,d/2],
    [-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]]) shape.lineTo(a,b);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape,{ depth:h, bevelEnabled:false, curveSegments:1 });
  geometry.rotateX(-Math.PI/2).translate(x,y-h/2,z);
  parts.push({ key, geometry });
}

export function port(parts, x, y, z, width, height, direction) {
  block(parts,'black',x,y,z,width,height,.10);
  for (const side of [-1,1]) {
    block(parts,'silver',x + side*width/2,y,z+direction*.06,.19,height+.28,.32);
    block(parts,'rib',x,y+side*height/2,z+direction*.06,width,.19,.32);
  }
  block(parts,'amber',x,y+height/2+.17,z+direction*.10,width*.72,.16,.18);
}

export function strut(parts,key,from,to,width,depth=width) {
  const a=new T.Vector3(...from), b=new T.Vector3(...to);
  const span=b.clone().sub(a);
  const geometry=new T.BoxGeometry(width,span.length(),depth);
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),span.normalize()));
  geometry.translate(...a.add(b).multiplyScalar(.5).toArray());
  parts.push({key,geometry});
}

export function pipe(parts,key,from,to,radius,sides=12,radiusEnd=radius) {
  const a=new T.Vector3(...from), b=new T.Vector3(...to);
  const span=b.clone().sub(a);
  const geometry=new T.CylinderGeometry(radiusEnd,radius,span.length(),sides);
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),span.normalize()));
  geometry.translate(...a.add(b).multiplyScalar(.5).toArray());
  parts.push({key,geometry});
}

export function profile(parts,key,points,front,back) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:front-back,bevelEnabled:false,curveSegments:1});
  geometry.translate(0,0,back);
  parts.push({key,geometry});
}

export function orb(parts,key,x,y,z,rx,ry=rx,rz=rx) {
  const geometry=new T.SphereGeometry(1,12,8).scale(rx,ry,rz).translate(x,y,z);
  parts.push({key,geometry});
}

export function lathe(parts,key,x,y,z,profile) {
  const geometry=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16).translate(x,y,z);
  parts.push({key,geometry});
}

export function flange(parts,x,y,z,r,direction) {
  pipe(parts,'steel',[x,y,z-direction*.63],[x,y,z],r*.90);
  pipe(parts,'silver',[x,y,z-direction*.20],[x,y,z+direction*.11],r,12);
  pipe(parts,'black',[x,y,z+direction*.113],[x,y,z+direction*.14],r*.72);
}

export function rotated(parts,angle,build) {
  const out=[];
  build(out);
  for (const part of out) {
    part.geometry.rotateY(angle);
    parts.push(part);
  }
}

// The pilot uses material-last helpers and a different chamfer convention.
export function pilotBox(parts,x,y,z,w,h,d,key='frame') {
  block(parts,key,x,y,z,w,h,d);
}

export function pilotCylinder(parts,x,y,z,r,h,key='trim',sides=8) {
  parts.push({key,geometry:new T.CylinderGeometry(r,r,h,sides).translate(x,y,z)});
}

export function pilotChamfer(parts,x,y,z,w,h,d,key) {
  slab(parts,key,x,y,z,w,h,d,Math.min(w,d)*.15);
}

export function pilotMouth(parts,x,y,z,w,h,reverse=false,key='trim') {
  const sign=reverse?-1:1;
  pilotBox(parts,x,y,z-sign*.08,w,h,.16,'dark');
  pilotBox(parts,x-w/2,y,z,.16,h+.25,.32,key);
  pilotBox(parts,x+w/2,y,z,.16,h+.25,.32,key);
  pilotBox(parts,x,y+h/2,z,w,.16,.32,key);
  pilotBox(parts,x,y-h/2,z,w,.16,.32,key);
}
