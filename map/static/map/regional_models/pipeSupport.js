import * as T from '../vendor/three.module.min.js';
import {block, slab, cylinder, pipe, strut, profile, rotated} from './primitives.js';
import {pipelineHead} from './pipelineHead.js';

const wiki=(page)=>({label:'Ficha y dimensiones oficiales',url:'https://satisfactory.wiki.gg/wiki/'+page});
function model(name,en,layer,size,summary,features,make,page) {
  return {name,en,layer,size,summary,features,make,
    dims:size.map(v=>String(v).replace('.',',')).join(' × ')+' m',
    refs:[wiki(page)]};
}

function pipelineEntry(mk,clean) {
  const name=`Tubería ${clean?'limpia ':''}Mk.${mk}`;
  const en=`${clean?'Clean ':''}Pipeline Mk.${mk}`;
  if(clean && mk===1)return model(name,en,'Logistics',[2,8,2],
    'Cilindro Mk.1 continuo sin indicador',
    'Tramo recto individual de 8 m. En el juego la longitud admite 1–56 m y la sección ocupa 2 × 2 m. Variante limpia: superficie continua, sin anillos del indicador.',
    (p)=>pipeline(p,1,true),'Pipelines');
  return model(name,en,'Logistics',[2,8,2],
    clean?`Tubo Mk.${mk} sin indicador externo`:`Tubo Mk.${mk} con acople central de tres bandas`,
    `Tramo recto individual de 8 m. En el juego la longitud admite 1–56 m y la sección ocupa 2 × 2 m. ${clean?(mk===2?'La versión limpia Mk.2 conserva juntas discretas y cierres de la carcasa, sin indicador central.':'Variante limpia: superficie continua, sin anillos del indicador.'):(mk===2?'El indicador Mk.2 tiene tres aros más separados sobre un núcleo oscuro.':'El indicador Mk.1 tiene tres bandas próximas y un cuerpo central más lleno.')} Las proporciones internas y el estado del indicador son aproximaciones al icono actual.`,
    (p)=>pipeline(p,mk,clean),'Pipelines');
}

export const pipeSupportForms={
  pipelineMk1:pipelineEntry(1,false),
  pipelineMk2:pipelineEntry(2,false),
  pipelineCleanMk1:pipelineEntry(1,true),
  pipelineCleanMk2:pipelineEntry(2,true),
  pipelineValve:model('Válvula de tubería','Valve','Logistics',[2,2,2],
    'Cuerpo longitudinal con manómetro y rueda lateral',
    'Accesorio independiente de 2 × 2 × 2 m. Carcasa naranja entre dos bridas, manómetro en un costado y rueda roja lateral, con su eje perpendicular a la tubería. Los extremos muestran tapas aisladas, sin tubos instalados; los detalles internos no se representan.',valve,'Valve'),
  pipelineSupport:model('Soporte de tubería regulable','Pipeline Support','Logistics',[2,1,7],
    'Poste regulable y cabezal circular con tapa de aislamiento',
    'Variante regulable de 5 m más 2 m de cabezal: altura de referencia 7 m. El fuste termina bajo el cabezal. Se muestra la tapas en ambas caras cerrada del estado aislado, no el estado conectado. Otras alturas oficiales: 3, 5 y 9 m.',pipelineSupport,'Pipeline_Supports'),
  pipelineStackableSupport:model('Soporte apilable de tubería','Stackable Pipeline Support','Logistics',[2.48,.94,4.85],
    'Bastidor apilable con dos patas y cabezal circular tapado',
    'Envolvente física medida: 2,48 × 0,94 × 4,85 m. Bastidor 2,48 × 0,86 × 3,17 m y cabezal con apoyo inferior 2,00 × 0,94 × 2,14 m; solapamiento 0,46 m. Origen 0,095 m sobre el extremo inferior. Incremento de apilamiento: 2 m según la wiki; no equivale a la altura física. Peldaños y pernos simplificados según el icono actual.',stackablePipeSupport,'Pipeline_Supports'),
  pipelineWallSupport:model('Soporte mural de tubería','Pipeline Wall Support','Logistics',[3,.935,2],
    'Disco cilíndrico frontal sólido con brazo mural lateral',
    'Envolvente medida por el usuario: 3,000 m de largo lateral × 2,000 m de alto × 0,935 m de fondo. Disco frontal cerrado de Ø 2 m y un brazo recto que continúa 1 m hacia el costado en el plano del disco; no apunta hacia atrás. Dimensiones internas simplificadas.',wallPipeSupport,'Pipeline_Supports'),
  pipelineWallHole:model('Pasamuros de tubería','Pipeline Wall Hole','Logistics',[2,1,2],
    'Manguito circular con bridas, pernos y tapas en ambas caras',
    'Pieza circular de 2 × 1 × 2 m, sin pared añadida. El icono actual muestra una tapa central cerrada en estado aislado, dos bridas naranjas y pernos de unión; la geometría conectada no se deduce de esa vista.',wallPipeHole,'Pipeline_Supports'),
  pipelineFloorHole:model('Pasasuelo de tubería','Pipeline Floor Hole','Logistics',[2,2,1],
    'Tambor circular con dos bridas y tirantes verticales',
    'Muestra aislada de 2 × 2 × 1 m. Dos bridas naranjas rodean un cuerpo oscuro de altura visible, con pernos verticales y tapas superior e inferior cerradas según el icono actual. No se añade un cimiento ni se representa el estado conectado.',floorPipeHole,'Pipeline_Supports'),
  conveyorPole:model('Poste de cinta transportadora','Conveyor Pole','Logistics',[2,1,1],
    'Soporte corto regulable con cuna para cinta',
    'Se muestra la variante más baja, de 1 m. También existen alturas oficiales de 3, 5 y 7 m. Base de metal visible; el hormigón figura como material de construcción, no como pedestal externo.',conveyorPole,'Conveyor_Poles'),
  conveyorStackablePole:model('Poste apilable de cinta','Stackable Conveyor Pole','Logistics',[.86,2.49,3.17],
    'Pórtico transversal con escaleras laterales y doble travesaño',
    'Malla de 0,86 × 2,49 × 3,17 m. La cinta sigue X a +3 m. Los montantes se estrechan para encajar con el siguiente módulo cada 2 m.',stackableConveyorPole,'Conveyor_Poles'),
};

function torus(p,key,x,y,z,r,t,axis='z') {
  const geometry=new T.TorusGeometry(r,t,8,20);
  if(axis==='y') geometry.rotateX(Math.PI/2);
  if(axis==='x') geometry.rotateY(Math.PI/2);
  geometry.translate(x,y,z);
  p.push({key,geometry});
}

function pipeline(p,mk,clean) {
  // Preserve the approved smooth Mk.1 sample exactly.
  if(clean && mk===1){pipe(p,'steel',[0,1,-4],[0,1,4],.995,24);return;}
  if(clean){
    pipe(p,'orange',[0,1,-4],[0,1,4],.94,24);
    // Flush shell joints and small latches, not a flow-indicator assembly.
    for(const z of [-3.2,-1.6,0,1.6,3.2]){
      torus(p,'steel',0,1,z,.942,.018);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2,x=Math.cos(a)*.965,y=1+Math.sin(a)*.965;
        const g=new T.BoxGeometry(.065,.15,.20).rotateZ(a).translate(x,y,z);
        p.push({key:'silver',geometry:g});
      }
    }
    return;
  }
  pipe(p,'orange',[0,1,-4],[0,1,4],.72,24);
  const spread=mk===1?.44:.68,half=mk===1?.88:1.10;
  pipe(p,'black',[0,1,-half],[0,1,half],mk===1?.88:.73,24);
  for(const z of [-spread,0,spread]){
    const d=mk===1?.22:.16;
    pipe(p,'orange',[0,1,z-d/2],[0,1,z+d/2],.965,24);
    for(const side of [-1,1])torus(p,'rib',0,1,z+side*d/2,.947,.053);
  }
  for(const z of [-half,half])pipe(p,'steel',[0,1,z-.05],[0,1,z+.05],.98,24);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,x=Math.cos(a)*.73,y=1+Math.sin(a)*.73;
    block(p,'steel',x,y,0,.09,.09,7.96);
    const aa=a+Math.PI/4,xx=Math.cos(aa)*.87,yy=1+Math.sin(aa)*.87;
    pipe(p,'silver',[xx,yy,-half-.04],[xx,yy,half+.04],.035,8);
  }
}

function valve(p) {
  const cx=-.06,cy=1;
  pipe(p,'steel',[cx,cy,-.88],[cx,cy,.88],.79,32);
  pipe(p,'orange',[cx,cy,-.67],[cx,cy,.48],.85,32);
  for(const z of [-.87,.87])pipelineHead(p,{center:[cx,cy,z],diameter:1.88,depth:.26,termination:'valve'});
  // Shallow dark retaining bands keep the orange jacket longitudinal.
  for(const z of [-.58,.42])torus(p,'steel',cx,cy,z,.847,.027);
  for(const z of [-.45,.28]){
    block(p,'orange',cx,1.91,z,.30,.18,.15);
    pipe(p,'silver',[cx-.11,1.94,z+.08],[cx+.11,1.94,z+.08],.035,8);
  }
  // A side mounted handwheel lies in YZ, with an axle along X.
  pipe(p,'rib',[.66,1,-.35],[.95,1,-.35],.10,12);
  torus(p,'scanRed',.955,1,-.35,.285,.035,'x');
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    strut(p,'scanRed',[.955,1,-.35],[.955,1+Math.cos(a)*.28,-.35+Math.sin(a)*.28],.038);
  }
  pipe(p,'scanRed',[.93,1,-.35],[.99,1,-.35],.07,12);
  // The gauge shares the wheel's flank, separated along the pipe axis.
  pipe(p,'rib',[.65,1.12,.50],[.98,1.12,.50],.24,24);
  pipe(p,'barrierWhite',[.981,1.12,.50],[.991,1.12,.50],.18,24);
  strut(p,'black',[.997,1.12,.50],[.997,1.23,.56],.018);
}

/** Saved mHeight reaches the pipe axis. Only shrink the 2 m head when
 * its lower half would extend through the floor. */
export function pipelineSupportLayout(heightM) {
  const H = Number.isFinite(heightM) && heightM > 0 ? heightM : 7;
  const headD = Math.min(2, 2 * H);
  const poleTop = H - headD / 2;
  const poleBottom = Math.min(.35, poleTop);
  return { H, headD, poleTop, poleBottom, headY: H };
}

function pipelineSupport(p, heightM = 7) {
  const { H, headD, poleTop, poleBottom, headY } = pipelineSupportLayout(heightM);
  if (H >= .18) slab(p,'steel',0,.09,0,.62,.18,1,.09);
  if (poleTop > .25) slab(p,'rib',0,.25,0,.40,.20,.62,.06);
  if (poleTop > poleBottom) {
    const poleH = poleTop - poleBottom;
    const poleC = (poleTop + poleBottom) / 2;
    block(p,'steel',0,poleC,0,.18,poleH,.24);
    for(const x of [-.11,.11])block(p,'rib',x,poleC,0,.04,poleH,.30);
  }
  if (H >= 2) {
    const collarH = .28, collarY = poleTop + .10;
    if (collarY - collarH / 2 >= 0 && collarY + collarH / 2 <= H) {
      slab(p,'orange',0,collarY,0,.40,collarH,.40,.06);
    }
    const strutFrom = poleTop - .18, strutTo = poleTop + .06;
    if (strutFrom >= 0 && strutTo <= H) {
      for(const x of [-.34,.34])strut(p,'rib',[0,strutFrom,0],[x*.53,strutTo,0],.10);
    }
  }
  pipelineHead(p,{center:[0, headY, 0], diameter:headD, depth:1});
}

function stackablePipeSupport(p) {
  // Physical envelope, in metres. Origin is 9.5 cm above the lowest foot.
  // Frame: 2.48 x .86 x 3.17. Head with lower lug: 2 x .94 x 2.14.
  const floor=-.095,top=3.075,cy=3.755;
  for(const x of [-1.10,1.10]){
    slab(p,'steel',x,floor+.06,0,.28,.12,.86,.025);
    for(const z of [-.32,.32]){
      block(p,'steel',x,(floor+.12+top)/2,z,.16,top-floor-.12,.12);
      block(p,'rib',x-Math.sign(x)*.075,1.66,z,.035,2.64,.16);
    }
    for(let i=0;i<7;i++)block(p,'silver',x,.29+i*.40,0,.075,.065,.75);
    block(p,'orange',x,1.18,-.397,.18,1.05,.025);
    for(const z of [-.27,.27])pipe(p,'silver',[x,floor+.12,z],[x,floor+.145,z],.035,6);
  }
  block(p,'steel',0,2.68,0,2.20,.14,.54);
  for(const x of [-.91,.91])strut(p,'rib',[x,2.68,0],[x*.72,3.02,0],.10);
  block(p,'orange',0,2.79,0,.40,.35,.40);
  pipelineHead(p,{center:[0,cy,0],diameter:2,depth:.94});
}

function wallPipeSupport(p) {
  // v34 refresh (2026-12-11): steel arm block plus rib cap plate.
  pipelineHead(p,{center:[.5,1,0],depth:.935});
  block(p,'steel',-1.00,1,0,.90,.21,.29);
  block(p,'rib',-1.04,1.09,0,.79,.045,.30);
  block(p,'steel',-1.45,1,0,.10,.46,.35);
  block(p,'steel',-.57,1,0,.22,.22,.30);
  for(const y of [.87,1.13])block(p,'silver',-1.49,y,.08,.02,.075,.075);
}

function wallPipeHole(p) {
  pipelineHead(p,{center:[0,1,0],depth:1});
}

function floorPipeHole(p, heightM = 1) {
  // Centered on actor origin (foundation mid-plane). Both 0.25 m flanges sit
  // completely proud of ±H/2; total height = H + 2 * 0.25 m.
  const H = Number.isFinite(heightM) && heightM > 0 ? heightM : 1;
  pipelineHead(p,{center:[0,0,0],axis:'y',depth:H + .50});
}

/** Saved height in metres, no 1–7 clamp. H < 1 m is a stub in [0, H]. */
export function conveyorPoleLayout(heightM) {
  const H = Number.isFinite(heightM) && heightM > 0 ? heightM : 1;
  return { H, dz: Math.max(0, H - 1), compact: H < 1 };
}

function conveyorPole(p, heightM = 1) {
  // Compact telescopic foot and an open cradle, without a table-like deck.
  // Pie fijo, fuste central telescópico, trillo sin cambio de forma.
  const { H, dz, compact } = conveyorPoleLayout(heightM);
  if (compact) {
    slab(p,'steel',0,H / 2,0,.80,H,.78,.12);
    return;
  }
  slab(p,'steel',0,.085,0,.80,.17,.78,.12);
  slab(p,'rib',0,.205,0,.46,.13,.46,.05);
  block(p,'black',0,.35,0,.32,.40,.32);
  slab(p,'silver',0,.52,0,.43,.43,.40,.035);
  block(p,'black',0,.32,0,.46,.14,.42);
  for(const z of [-.216,.216])for(let i=0;i<5;i++){
    const g=new T.BoxGeometry(.033,.13,.008).rotateZ(-.55).translate(-.17+i*.085,.32,z);
    p.push({key:'hazardYellow',geometry:g});
  }
  if (dz > 0) {
    const y0 = .55, y1 = .62 + dz;
    const h = Math.max(.1, y1 - y0);
    block(p,'steel',0,(y0 + y1) / 2,0,.18,h,.24);
    for (const x of [-.11,.11]) block(p,'rib',x,(y0 + y1) / 2,0,.04,h,.30);
  }
  block(p,'rib',0,.78 + dz,0,1.88,.12,.20);
  slab(p,'silver',0,.79 + dz,0,.65,.12,.48,.04);
  for(const z of [-.40,.40]){
    block(p,'rib',0,.65 + dz,z,1.68,.07,.07);
    for(const x of [-.80,.80])block(p,'rib',x,.735 + dz,z,.08,.20,.07);
  }
  for(const x of [-.88,.88]){
    block(p,'rib',x,.91 + dz,0,.24,.08,1);
    for(const dx of [-.10,.10])block(p,'silver',x+dx,.96 + dz,0,.04,.08,1);
  }
}

function stackableConveyorPole(p, depth = .182) {
  // LOD0 is Y-up: X follows the belt, study Z spans the opening.
  // Extrude each bent upright along X. The neck fits inside the next
  // ladder, whose feet start at 2 - .095 m above this actor.
  const leg = [[1.09,-.095],[1.217,-.095],[1.217,1.89],[1.08,2.17],
    [1.08,2.8],[1.01,2.8],[1.01,2.13],[1.09,1.89]];
  for(const side of [-1,1]) {
    rotated(p,side*Math.PI/2,rails => {
      for(const x of [-.355,.355]) profile(rails,'steel',leg,x+.029,x-.029);
    });
    for(const x of [-.355,.355]) block(p,'rib',x,1.87,side*1.16,.10,.22,.17);
    block(p,'rib',0,.95,side*1.087,.54,1.80,.04);
    for(const h of [.22,.70,1.18,1.66]) block(p,'silver',0,h,side*1.15,.70,.07,.10);
    block(p,'steel',0,2.84,side*1.09,.858,.14,.16);
    block(p,'steel',0,2.75,side*1.09,.56,.10,.15);
    const handle = side*1.09;
    profile(p,'silver',[[-.32,2.90],[-.26,3.072],[.26,3.072],[.32,2.90],
      [.265,2.90],[.22,3.02],[-.22,3.02],[-.265,2.90]],handle+.03,handle-.03);
  }
  // The bed stays at +3 m. Seat the crossbars under the deeper of the
  // two adjoining skirts when a tier changes at this pole.
  for(const x of [-.19,.19]) block(p,'silver',x,3-depth-.035,0,.09,.07,2.10);
}

pipeSupportForms.pipelineStackableSupport.originOffsetM=.095;
pipeSupportForms.pipelineStackableSupport.stackSpacingM=2;
pipeSupportForms.pipelineStackableSupport.componentDimensions={frame:[2.48,.86,3.17],head:[2,.94,2.14],overlap:.46};
pipeSupportForms.conveyorStackablePole.originOffsetM=.095;
pipeSupportForms.conveyorStackablePole.stackSpacingM=2;
pipeSupportForms.conveyorStackablePole.componentDimensions={mesh:[.86,2.49,3.17]};

export function makePipelineValve(parts){ valve(parts); }
export function makePipelineWallHole(parts){ wallPipeHole(parts); }
export function makePipelineFloorHole(parts, heightM){ floorPipeHole(parts, heightM); }
export function makePipelineStackableSupport(parts){ stackablePipeSupport(parts); }
export function makeConveyorStackablePole(parts, depth){ stackableConveyorPole(parts, depth); }
export function makePipelineSupport(parts, heightM){ pipelineSupport(parts, heightM); }
export function makeConveyorPole(parts, heightM){ conveyorPole(parts, heightM); }
export function makePipelineWallSupport(parts) { wallPipeSupport(parts); }
