import * as T from '../vendor/three.module.min.js';
import {block, slab, cylinder, strut, pipe} from './primitives.js';

// These six buildables have different silhouettes and actor classes.  They do
// not replace or multiply the one generic Conveyor Lift sample in forms.js.
const wikiRoot='https://satisfactory.wiki.gg/wiki/';

function piece(name,en,className,size,summary,features,make,page,image) {
  return {
    name,en,className,layer:'Logistics',size,
    dims:size.map(n=>String(n).replace('.',',')).join(' × ')+' m',
    summary,features,make,
    refs:[
      {label:'Ficha y cotas oficiales',url:wikiRoot+page},
      {label:'Icono de referencia',url:wikiRoot+'File:'+image},
    ],
  };
}

function ring(p,key,x,y,z,r,t,axis='z') {
  const g=new T.TorusGeometry(r,t,10,32);
  if(axis==='y')g.rotateX(Math.PI/2);
  if(axis==='x')g.rotateY(Math.PI/2);
  g.translate(x,y,z);
  p.push({key,geometry:g});
}

function collar(p,key,x,y,z,outer,inner,depth,axis='z') {
  // Solid annular housing, not a flattened disc or a textured cylinder.
  const outline=new T.Shape();
  outline.absarc(0,0,outer,0,Math.PI*2,false);
  const opening=new T.Path();
  opening.absarc(0,0,inner,0,Math.PI*2,true);
  outline.holes.push(opening);
  const g=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:32,steps:1});
  g.translate(0,0,-depth/2);
  if(axis==='y')g.rotateX(Math.PI/2);
  g.translate(x,y,z);
  p.push({key,geometry:g});
}

function conveyorWallMount(p) {
  // A narrow cantilever extends sideways from a single vertical wall plate.
  // There is no broad tray and no sample wall behind the attachment.
  slab(p,'steel',-.94,.5,0,.12,1,.36,.035);
  for(const y of [.12,.88])for(const z of [-.12,.12])
    pipe(p,'silver',[-.876,y,z],[-.855,y,z],.035,6);
  block(p,'silver',0,.69,0,1.88,.13,.19);
  strut(p,'rib',[-.85,.22,0],[-.13,.63,0],.10,.12);
  for(let i=0;i<6;i++){
    const x=-.79+i*.10,y=.27+i*.057;
    const g=new T.BoxGeometry(.045,.095,.008).rotateZ(-.65).translate(x,y,.066);
    p.push({key:'hazardYellow',geometry:g});
  }
  slab(p,'rib',.16,.62,0,.39,.23,.32,.035);
  for(const x of [-.58,.77]){
  block(p,'rib',.97,.69,0,.06,.21,.26);
    block(p,'rib',x,.80,0,.23,.07,1);
    for(const dx of [-.095,.095])block(p,'silver',x+dx,.86,0,.04,.08,1);
  }
}

function clippedFloorRim(p,key,y,h,outer,inner,cut,innerCut) {
  const polygon=(w,c)=>{
    const v=w/2;
    return [[-v+c,-v],[v-c,-v],[v,-v+c],[v,v-c],[v-c,v],[-v+c,v],[-v,v-c],[-v,-v+c]]
      .map(([x,z])=>new T.Vector2(x,z));
  };
  const shape=new T.Shape(polygon(outer,cut));
  shape.holes.push(new T.Path(polygon(inner,innerCut).reverse()));
  const geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:1});
  geometry.rotateX(-Math.PI/2).translate(0,y-h/2,0);p.push({key,geometry});
}

function conveyorLiftFloorHole(p, heightM = 1) {
  // Centered on actor origin (foundation mid-plane). Both 0.30 m collars sit
  // completely proud of ±H/2; total height = H + 2 * 0.30 m.
  const H = Number.isFinite(heightM) && heightM > 0 ? heightM : 1;
  const face = H / 2, protrude = .30, half = face + protrude;
  clippedFloorRim(p, 'black', 0, H + .48, 1.88, 1.58, .20, .13);
  for (const sign of [-1, 1]) {
    clippedFloorRim(p, 'steel', sign * (face + .05), .10, 2, 1.58, .25, .13);
    clippedFloorRim(p, 'silver', sign * (half - .03), .06, 1.90, 1.58, .22, .13);
    const bandY = sign * (face + .17);
    for (const zSign of [-1, 1]) {
      block(p, 'black', 0, bandY, zSign * .945, 1.42, .12, .015);
      for (let i = 0; i < 10; i++) {
        const g = new T.BoxGeometry(.055, .10, .012).rotateZ(-.50).translate(-.63 + i * .14, bandY, zSign * .956);
        p.push({ key: 'hazardYellow', geometry: g });
      }
      for (const x of [-.72, .72]) cylinder(p, 'silver', x, sign * (face + .11), zSign * .94, .035, .035);
    }
  }
}

function hypertubeFloorHole(p, heightM = 1) {
  // Centered on actor origin (foundation mid-plane). Both 0.30 m crowns sit
  // completely proud of ±H/2; total height = H + 2 * 0.30 m.
  const H = Number.isFinite(heightM) && heightM > 0 ? heightM : 1;
  const face = H / 2, protrude = .30, half = face + protrude;
  const sleeve = (key, points) => p.push({ key, geometry: new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 32) });
  sleeve('orange', [[.63, -half + .08], [.96, -half + .08], [.96, half - .08], [.63, half - .08], [.63, -half + .08]]);
  sleeve('black', [[.61, -half + .09], [.65, -half + .09], [.65, half - .09], [.61, half - .09], [.61, -half + .09]]);
  // Both crowns have the same rounded section, reflected about mid-height.
  const crown = [[.64, 0], [.94, 0], [.985, .035], [1, .075], [.985, .115], [.94, .14], [.68, .14], [.64, .10], [.64, 0]];
  sleeve('silver', crown.map(([r, y]) => [r, -half + y]));
  sleeve('silver', crown.map(([r, y]) => [r, half - y]).reverse());
  for (const sign of [-1, 1]) {
    const y = sign * (half - .065);
    for (let i = 0; i < 36; i++) {
      const a = i * Math.PI / 18;
      pipe(p, 'rib', [Math.cos(a) * .661, y - .03, Math.sin(a) * .661],
        [Math.cos(a) * .661, y + .03, Math.sin(a) * .661], .012, 6);
    }
    for (const x of [-.90, .90]) {
      block(p, 'steel', x, y, 0, .16, .07, .24);
      block(p, 'signalGreen', x, y + sign * .035, 0, .14, .025, .17);
    }
    const plateY = sign * (face + .11);
    for (const zSign of [-1, 1]) {
      block(p, 'black', 0, plateY, zSign * .95, .62, .14, .025);
      for (const x of [-.20, 0, .20]) pipe(p, 'silver', [x, plateY - .06, zSign * .972], [x, plateY + .06, zSign * .972], .025, 8);
    }
  }
}

function hypertubeWallHole(p) {
  // Official render: a circular wall aperture, without a large square frame.
  collar(p,'orange',0,1,0,.95,.63,.66);
  ring(p,'silver',0,1,.42,.75,.08);
  ring(p,'rib',0,1,-.42,.75,.08);
  for(const x of [-.92,.92])block(p,'steel',x,1,0,.16,.20,.45);
  for(const y of [.08,1.92])block(p,'steel',0,y,0,.25,.16,.45);
}

function hypertubeWallSupport(p) {
  // The mounting profile is collinear with the circle's horizontal diameter,
  // not orthogonal to its back face. Unlike the pipe cap, this tube stays open.
  const cx=.5,cy=1;
  collar(p,'orange',cx,cy,0,.93,.64,.82);
  // Offset includes the tessellated torus radius, so measured depth is .935 m.
  ring(p,'silver',cx,cy,.33435,.86,.14);
  ring(p,'rib',cx,cy,.346,.68,.055);
  ring(p,'rib',cx,cy,-.33435,.86,.14);
  for(const y of [.14,1.86])block(p,'teal',cx,y,.38,.15,.08,.12);
  // One metre of exposed side profile in XY, with a small end wall plate.
  block(p,'rib',-1.00,1,0,.90,.16,.26);
  block(p,'steel',-1.45,1,0,.10,.46,.35);
  block(p,'steel',-.57,1,0,.22,.22,.30);
  for(const y of [.87,1.13])block(p,'silver',-1.49,y,.08,.02,.075,.075);
}

function hypertubeSupport(p, heightM = 2) {
  // Saved mHeight reaches the tube centre (ring centre). The authored
  // reference is H=2 (total 3 m): dz shifts the collar, struts and ring
  // together and stretches the column pipe between foot and ring.
  const H = Number.isFinite(heightM) && heightM > 0 ? heightM : 2;
  const dz = H - 2;
  slab(p,'steel',0,.065,0,.56,.13,1,.065);
  for(const z of [-.41,.41])block(p,'rib',0,.09,z,.34,.18,.16);
  cylinder(p,'rib',0,.24,0,.21,.34);
  const pipeTop = Math.max(.45, .94 + dz);
  pipe(p,'steel',[0,.38,0],[0,pipeTop,0],.125,12);
  cylinder(p,'orange',0,pipeTop + .04,0,.20,.12);
  const strutBase = Math.max(.45, .87 + dz);
  for(const x of [-.28,.28])strut(p,'rib',[0,strutBase,0],[x,Math.max(strutBase + .05, 1.10 + dz),0],.08);
  ring(p,'orange',0,H,0,.85,.15);
  ring(p,'silver',0,H,.04,.69,.06);
  for(const y of [H - .88, H + .88])block(p,'teal',0,y,.11,.15,.06,.10);
}

export const logisticsBatchForms={
  conveyorWallMount:piece('Soporte mural de cinta','Conveyor Wall Mount',
    'Build_ConveyorPoleWall_C',[2,1,1],
    'Ménsula metálica para cinta; sin poste ni pared ficticia',
    'Montaje lateral aislado de 2 × 1 × 1 m: una placa vertical, un brazo estrecho con riostra y dos guías transversales. Sin bandeja maciza ni pared añadida. Clase Build_ConveyorPoleWall_C.',
    conveyorWallMount,'Conveyor_Poles','Conveyor_Wall_Mount.png'),
  conveyorLiftFloorHole:piece('Pasasuelo de elevador de cinta','Conveyor Lift Floor Hole',
    'Build_FoundationPassthrough_Lift_C',[2,2,2],
    'Marco achaflanado continuo con paso rectangular abierto',
    'La huella oficial de colocación es 2 × 2 × 2 m como mínimo, con alturas opcionales de 3 y 5 m. La geometría visible es un marco bajo de unos 0,6 m de espesor estimado, no una torre de 2 m. El hueco está abierto. Clase Build_FoundationPassthrough_Lift_C.',
    conveyorLiftFloorHole,'Conveyor_Poles','Conveyor_Lift_Floor_Hole.png'),
  hypertubeFloorHole:piece('Pasasuelo de hipertubo','Hypertube Floor Hole',
    'Build_FoundationPassthrough_Hypertube_C',[2,2,1],
    'Tambor abierto con dos coronas y labio interior acanalado',
    'La huella oficial de colocación es 2 × 2 × 1 m para el cimiento mínimo, con compatibilidad de 1 a 4 m. La muestra conserva 0,6 m de altura física estimada: carcasa naranja, dos coronas claras e interior oscuro abierto desde arriba y debajo; sin cimiento ficticio. Clase Build_FoundationPassthrough_Hypertube_C.',
    hypertubeFloorHole,'Hypertube_Supports','Hypertube_Floor_Hole.png'),
  hypertubeSupport:piece('Soporte de hipertubo','Hypertube Support',
    'Build_PipeHyperSupport_C',[2,1,3],
    'Pequeña base metálica, columna inferior y aro libre',
    'Variante mínima: pedestal de 1 m y corona circular de 2 m, total 3 m. La columna termina justo debajo del aro, sin cruzar la abertura. Otras alturas oficiales: 5, 7 y 9 m. Clase Build_PipeHyperSupport_C.',
    hypertubeSupport,'Hypertube_Supports','Hypertube_Support.png'),
  hypertubeWallSupport:piece('Soporte mural de hipertubo','Hypertube Wall Support',
    'Build_HyperTubeWallSupport_C',[3,.935,2],
    'Corona abierta de Ø 2 m y un brazo mural en su mismo plano',
    'Envolvente medida por el usuario: 3,000 m lateral × 2,000 m alto × 0,935 m fondo. Un perfil recto de 1 m sale desde el costado de la corona, sin girar hacia atrás. A diferencia de la brida mural para tubería, el hipertubo sí conserva un paso abierto. Clase Build_HyperTubeWallSupport_C.',
    hypertubeWallSupport,'Hypertube_Supports','Hypertube_Wall_Support.png'),
  hypertubeWallHole:piece('Pasamuros de hipertubo','Hypertube Wall Hole',
    'Build_HyperTubeWallHole_C',[2,1,2],
    'Carcasa circular pasante con pestañas de fijación',
    'Pieza pasante de 2 × 1 × 2 m: anillo metálico y carcasa cilíndrica de exterior naranja, sin marco cuadrado ficticio. La apertura real permanece vacía. Clase Build_HyperTubeWallHole_C.',
    hypertubeWallHole,'Hypertube_Supports','Hypertube_Wall_Hole.png'),
};

// Clearance spans the full foundation thickness. A small physical collar
// should never be stretched until it matches the placement envelope.
logisticsBatchForms.conveyorLiftFloorHole.clearanceAxes=['height'];
logisticsBatchForms.hypertubeFloorHole.clearanceAxes=['height'];

export function makeConveyorWallMount(parts){ conveyorWallMount(parts); }
export function makeConveyorLiftFloorHole(parts, heightM){ conveyorLiftFloorHole(parts, heightM); }
export function makeHypertubeFloorHole(parts, heightM){ hypertubeFloorHole(parts, heightM); }
export function makeHypertubeWallHole(parts){ hypertubeWallHole(parts); }
export function makeHypertubeWallSupport(parts){ hypertubeWallSupport(parts); }
export function makeHypertubeSupport(parts, heightM){ hypertubeSupport(parts, heightM); }
