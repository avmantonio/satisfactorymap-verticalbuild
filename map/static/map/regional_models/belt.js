import { ShapeUtils, Vector2 } from '../vendor/three.module.min.js';

// Z-up metres, measured on SM_ConveyorBelt_Mk1..6 LOD0. Each section starts
// at the running surface and goes out over the rail, then under the chassis.
export const BELT_CLASSES = Object.freeze(Array.from({length:6}, (_,i) => 'Build_ConveyorBeltMk'+(i+1)+'_C'));

const profiles = [
  // Half width, bottom, top, inner edge, outer paint ends.
  [.891, -.182, .096, .740, -.063],
  [.894, -.182, .163, .740, -.060],
  [.897, -.214, .275, .740, -.055],
  [.991, -.578, .297, .710, -.323],
  [.989, -.578, .425, .710, -.323],
  [.992, -.232, .177, .791, -.125],
];

// Match only coincident saved endpoints, never a regional cut or a nearby
// parallel line. The pole's actor-local bed is at (0, 0, 3).
export function stackableSeats(model, records) {
  const key = (x,y,z) => [x,y,z].map(v => Math.round(v*100)).join(',');
  const depths = new Map();
  for (let f=0; f<model.fragments.length; f+=4) {
    const owner = model.fragments[f], first = model.fragments[f+1], count = model.fragments[f+2];
    const tier = records[owner]?.beltTier;
    if (!tier || count < 2) continue;
    for (const i of [first, first+count-1]) {
      if (model.vertexFlags[i] & 4) continue;
      const k = key(...model.vertices.subarray(i*9,i*9+3));
      depths.set(k, Math.max(depths.get(k) || 0, -profiles[tier-1][1]));
    }
  }
  return matrix => {
    const m = matrix.elements;
    return depths.get(key(m[12]+3*m[8], m[13]+3*m[9], m[14]+3*m[10]));
  };
}

const caps = new Map();

export function regionalBeltParts(points, tier = 1, endTangents = []) {
  const profile = profiles[tier-1];
  if (!profile || points.length < 2) return [];
  const [width, bottom, top, inner, skirt] = profile;
  const path = [];
  let length = 0;
  for (const [x,y,z] of points) {
    const prev = path.at(-1);
    if (prev) {
      const dx = x-prev.x, dy = y-prev.y;
      const span = Math.hypot(dx,dy,z-prev.z);
      if (span < 1e-6) continue;
      length += span;
      const h = Math.hypot(dx,dy);
      prev.out = h ? [-dy/h,dx/h] : prev.incoming || [1,0];
      prev.pitch = Math.atan2(z-prev.z,h);
    }
    path.push({x,y,z,length,incoming:prev?.out});
  }
  if (!length) return [];
  // Average unit directions, so a long straight cannot skew a short bend.
  // Fit whole 2 m tiles to the fragment and keep phase across all knots.
  // A short cut gets the middle of one tile. Squeezing a full tile into
  // a few centimetres would flatten the chevron into a transverse line.
  const repeats = length < 1.5 ? Math.max(.25,length/2) : Math.round(length/2);
  const phase = repeats < 1 ? (1-repeats)/2 : 0;
  for (const [i,p] of path.entries()) {
    const a = p.incoming || p.out, b = p.out || a;
    const x = a[0]+b[0], y = a[1]+b[1], h = Math.hypot(x,y);
    p.nx = h ? x/h : b[0];
    p.ny = h ? y/h : b[1];
    // Bank stays level across the belt. Pitch the section about this
    // lateral axis to preserve the rail and chassis thickness on grades.
    const before = path[i-1]?.pitch ?? p.pitch;
    let pitch = (before + (p.pitch ?? before))/2;
    const tangent = i === 0 ? endTangents[0] : i === path.length-1 ? endTangents[1] : null;
    if (tangent && Math.hypot(...tangent) > 1e-6) {
      pitch = Math.atan2(tangent[2],Math.hypot(tangent[0],tangent[1]));
    }
    p.ux = -p.ny*Math.sin(pitch);
    p.uy = p.nx*Math.sin(pitch);
    p.uz = Math.cos(pitch);
    p.u = phase + p.length/length*repeats;
  }

  const parts = new Map();
  function sectionVertex(positions,p,x,z) {
    positions.push(p.x+p.nx*x+p.ux*z, p.y+p.ny*x+p.uy*z, p.z+p.uz*z);
  }
  function strip(key, x0,z0, x1,z1) {
    if (!parts.has(key)) parts.set(key, {key, positions:[], uv:key.startsWith('belt-') ? [] : null});
    const {positions,uv} = parts.get(key);
    function vertex(p,x,z,v) {
      sectionVertex(positions,p,x,z);
      if (uv) uv.push(p.u,v);
    }
    for (let i=1; i<path.length; i++) {
      const a=path[i-1], b=path[i];
      vertex(a,x0,z0,0); vertex(b,x0,z0,0); vertex(b,x1,z1,1);
      vertex(a,x0,z0,0); vertex(b,x1,z1,1); vertex(a,x1,z1,1);
    }
  }
  strip('belt-bed-'+tier, -inner,0, inner,0);
  const base = tier===6 ? -.031 : tier<=3 ? -.138 : -.55;
  strip('dark', inner,base, -inner,base);
  const contour = caps.has(tier) ? null : [new Vector2(0,0), new Vector2(inner,0)];
  for (const s of [-1,1]) {
    let x=inner, z=0;
    function to(key, next, height) {
      strip(key,s*x,z,s*next,height);
      if (contour && s===1) contour.push(new Vector2(next,height));
      x=next; z=height;
    }
    if (tier===6) {
      // Recessed power strip between two separate C channels.
      to('statusBlue',.866,.018);
      to('lampWhite',.866,.083);
      to('steel',.71,.094);
      to('orange',.71,top);
      to('amber',.922,top);
      to('trim',width,.105);
      to('belt-side-6',width,skirt);
      to('steel',.912,bottom);
      to('frame',.71,bottom);
      to('steel',.71,-.135);
      to('dark',.865,-.105);
      to('statusBlue',.865,base);
      to('dark',inner,base);
      continue;
    }
    const lip = tier===3 ? .136 : tier===5 ? .297 : top;
    to('trim',tier<=3 ? .78 : .82,lip);
    if (tier===3 || tier===5) {
      to('steel',width-.065,lip);
      to('dark',width-.065,top-.035);
      to('silver',width-.085,top);
      to('trim',width-.018,top);
      to('frame',width-.018,lip);
    }
    to('silver',width,lip-.042);
    to('belt-side-'+tier,width,skirt);
    to('steel',width-.032,bottom);
    to('frame',inner,bottom);
    to('steel',inner,base);
  }
  // Close the two exposed cuts, never the joins between spline samples.
  if (contour) {
    contour.push(new Vector2(0,base));
    const faces = ShapeUtils.triangulateShape(contour, []);
    caps.set(tier, faces.flatMap(face => face.map(i => contour[i])));
  }
  const ends = parts.get('dark').positions;
  for (const p of [path[0],path.at(-1)]) {
    for (const side of [-1,1]) {
      for (const {x,y} of caps.get(tier)) {
        sectionVertex(ends,p,side*x,y);
      }
    }
  }
  return Array.from(parts.values(), p => ({
    key:p.key, positions:new Float32Array(p.positions), uv:p.uv && new Float32Array(p.uv),
  }));
}

// Paint the repeating details once per material. U increases from the saved
// ConveyorAny0 (upstream) to ConveyorAny1, including through bends and grades.
export function beltTexture(key, THREE) {
  const tier = Number(key.at(-1));
  const side = key.startsWith('belt-side-');
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = side ? 64 : 192;
  const ctx = canvas.getContext('2d');
  const fill = (color,x,y,w,h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  };
  function stroke(color,width,...points) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.stroke();
  }
  if (side) {
    fill(tier===6 ? '#584d48' : '#313a43',0,0,256,64);
    fill(['#bd7541','#df802d','#e88730','#d87327','#f09539','#b58358'][tier-1],4,2,248,39);
    const n = [4,2,2,1,1,1][tier-1];
    for (let i=0; i<n; i++) {
      const w = [9,22,61,95,110,158][tier-1];
      fill(tier===6 ? '#e2faff' : '#fff1b8',(i+.5)*256/n-w/2,46,w,11);
    }
  } else {
    fill(['#414449','#505155','#383d43','#4e5559','#303940','#b7caff'][tier-1],0,0,256,192);
    if (tier===6) {
      const glow = ctx.createLinearGradient(0,0,0,192);
      ['#faffff','#91abf6','#edf3ff','#91abf6','#faffff'].forEach((c,i)=>glow.addColorStop(i/4,c));
      fill(glow,0,0,256,192);
    } else {
      for (let y=0; y<192; y+=4) fill('#ffffff17',0,y,256,1);
      if (tier<=3) {
        for (let x=0; x<=256; x+=64) {
          const k = (tier-1)*8;
          stroke('#171d24',5,[x,0],[x,39],[x+k,68],[x+k,124],[x,153],[x,192]);
          stroke('#878a8c',1,[x+3,0],[x+3,39],[x+k+3,68],[x+k+3,124],[x+3,153],[x+3,192]);
        }
      } else {
        for (const x of [0,128,256]) {
          fill('#20282e',x-9,0,18,192);
          for (let y=0; y<192; y+=32) fill('#969ea0',x-8,y,16,28);
        }
        if (tier===4) {
          for (let x=32;x<256;x+=64) for (let y=22;y<192;y+=37) {
            ctx.fillStyle='#949b9e';
            ctx.beginPath(); ctx.arc(x,y,5,0,2*Math.PI); ctx.fill();
          }
        } else {
          for (const x of [46,174]) {
            stroke('#798993',12,[x,20],[x+33,51]);
            stroke('#798993',12,[x,172],[x+33,141]);
          }
        }
      }
    }
    const arrow = [[110,66],[144,96],[110,126]];
    stroke(tier===6 ? '#e6faff' : '#172532',17,...arrow);
    stroke(tier===6 ? '#224480' : '#92f4ff',9,...arrow);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
