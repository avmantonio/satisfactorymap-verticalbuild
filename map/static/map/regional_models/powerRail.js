import * as T from '../vendor/three.module.min.js';
import { block, cylinder, slab, port, strut, pipe, flange, orb } from './primitives.js';

// Coordinates in metres, Y up, ground Y=0. Wiki dimensions are authoritative;
// internal shapes and placements are visually estimated, not extracted game meshes.
const wiki = 'https://satisfactory.wiki.gg/wiki/';
const ref = (page) => ({label:'Ficha y medidas oficiales',url:wiki+page});
const img = (url) => ({label:'Referencia visual',url});

export const powerRailForms = {
  fuelGenerator: {
    name:'Generador de combustible',en:'Fuel-Powered Generator',layer:'Power',
    size:[20,20,27],dims:'20 × 20 × 27 m',
    summary:'Turbina, depósitos y admisión de combustible visible',
    features:'Cuerpo de combustión estriado, bastidor naranja abierto, depósitos laterales y cuatro escapes. La entrada de combustible es una sola boca circular con brida y conducto acodado, visible en el sector frontal derecho (sin tubería externa). Envolvente oficial 20 × 20 × 27 m; orientación exacta del puerto pendiente de contraste con el juego.',
    refs:[ref('Fuel-Powered_Generator'),img('https://satisfactory-layout-planner.vercel.app/images/fuelPoweredGenerator.webp')],
    make:fuelGenerator,
  },
  freightPlatform: {
    name:'Plataforma de carga ferroviaria',en:'Freight Platform',layer:'Logistics',
    size:[16,34,20],dims:'16 × 34 × 20 m',
    summary:'Grúa pórtico, zona de vagón y almacenaje',
    features:'Grúa pórtico abierta, travesaños superiores, cabina de izado, carriles integrados y módulo lateral con conexiones de cinta. Variante para carga sólida, sin vagón ni fábrica conectada.',
    refs:[ref('Freight_Platform'),img('https://steamcommunity.com/sharedfiles/filedetails/?id=3371492248')],
    make:freightPlatform,
  },
  powerPoleMk1: poleEntry(1,7,4),
  powerPoleMk2: poleEntry(2,8,7),
  powerPoleMk3: poleEntry(3,9,10),
};

function poleEntry(tier,height,connections) {
  return {
    name:`Poste eléctrico Mk.${tier}`,en:`Power Pole Mk.${tier}`,layer:'Power',
    size:[.8,.8,height],dims:`0,8 × 0,8 × ${height} m`,
    summary:`Mástil con cabezal de ${connections} conexiones`,
    features:`Mástil de metal, base de hormigón, anillos de refuerzo y ${connections} aisladores de conexión en ${tier} nivel${tier===1?'':'es'}. El modelo no incluye cables.${tier===1?' La altura oficial del Mk.1 es de 7 m; se ha reforzado la base sin cambiar esa medida.':''}`,
    refs:[ref('Power_Poles'),img('https://satisfactory.wiki.gg/wiki/Power_Poles#Power_Pole_Mk.'+tier)],
    make:(p)=>powerPole(p,tier,height,connections),
  };
}

function fuelGenerator(p) {
  slab(p,'edge',0,.34,0,20,.68,20,.95);
  slab(p,'black',0,.72,0,17.4,.20,17.3,.58);
  for (const x of [-7.65,7.65]) for (const z of [-7.5,7.5]) {
    slab(p,'rib',x,.58,z,2.60,1.06,2.78,.35);
    cylinder(p,'silver',x,1.14,z,.37,.18);
  }
  // The main combustion vessel is cylindrical and has stepped upper collars.
  cylinder(p,'steel',0,7.60,-1.38,4.65,11.20,4.98);
  cylinder(p,'rib',0,14.16,-1.38,4.16,2.18,4.65);
  cylinder(p,'orange',0,16.18,-1.38,3.60,2.36,4.05);
  cylinder(p,'steel',0,18.12,-1.38,3.17,2.17,3.68);
  for (const y of [3.25,7.5,11.65,14.82]) {
    cylinder(p,'rib',0,y,-1.38,5.02,.43);
    cylinder(p,'silver',0,y+.22,-1.38,4.78,.10);
  }
  // Narrow vertical cooling ribs break up the otherwise smooth oversized barrel.
  for (let i=0;i<12;i++) {
    const angle=i*Math.PI/6;
    const x=Math.sin(angle)*4.88,z=-1.38+Math.cos(angle)*4.88;
    strut(p,i%3===0?'orange':'rib',[x,3.64,z],[x,12.81,z],.16,.19);
    cylinder(p,'edge',x,12.82,z,.19,.16);
  }
  for (const z of [-4.72,1.96]) {
    block(p,'black',0,8.55,z,3.1,2.7,.14);
    for (const x of [-1.04,0,1.04]) block(p,'silver',x,8.55,z+(z>0?.09:-.09),.14,2.38,.10);
  }
  // Four corner legs and two open triangular side trusses.
  for (const x of [-5.25,5.25]) for (const z of [-6.4,3.78]) {
    strut(p,'orange',[x,.88,z],[x,19.1,z],.55,.56);
    slab(p,'silver',x,1.15,z,1.15,.24,1.18,.18);
  }
  for (const s of [-1,1]) {
    strut(p,'rib',[s*5.25,2,3.78],[s*5.25,10.1,-6.4],.25);
    strut(p,'rib',[s*5.25,10.1,3.78],[s*5.25,18.65,-6.4],.25);
    block(p,'orange',s*5.25,19.12,-1.28,.72,.65,11.12);
  }
  block(p,'orange',0,19.08,3.78,11.14,.72,.68);
  block(p,'orange',0,19.08,-6.4,11.14,.72,.68);
  // Two long fuel reservoirs and their return pipes.
  for (const x of [-7.12,7.12]) {
    cylinder(p,'steel',x,7.08,3.05,1.90,10.35);
    cylinder(p,'teal',x,10.15,3.05,1.98,1.12);
    cylinder(p,'orange',x,12.46,3.05,1.99,.67);
    cylinder(p,'black',x,12.85,3.05,1.56,.17);
    for (const y of [3.28,5.92,9.23]) cylinder(p,'rib',x,y,3.05,2.04,.23);
    for (const z of [1.36,4.74]) strut(p,'silver',[x,2.13,z],[x,11.85,z],.16);
    cylinder(p,'pale',x,13.14,3.05,.57,.27);
    pipe(p,'silver',[x,11.15,3.05],[x,13.86,1.16],.44);
    pipe(p,'orange',[x,13.86,1.16],[x*.55,15.85,.42],.46);
  }
  // Four recognizable exhaust chimneys, each below the 27-m height limit.
  for (const x of [-2.16,2.16]) for (const z of [-3.63,.73]) {
    pipe(p,'steel',[x,19.28,z],[x,26.72,z],.75,12,.94);
    cylinder(p,'orange',x,23.11,z,1.08,.75);
    cylinder(p,'rib',x,26.61,z,.96,.37);
    cylinder(p,'black',x,26.90,z,.70,.20);
  }
  // Single input nozzle (front is +Z). The stub and elbow belong to the machine,
  // not to any user-laid Pipeline. Keep the mouth fully within the 20 m envelope.
  const inletX=6.04,inletY=2.77;
  pipe(p,'rib',[7.12,2.77,3.05],[inletX,inletY,5.13],.79,14);
  orb(p,'rib',inletX,inletY,5.13,.80,.80,.80);
  pipe(p,'steel',[inletX,inletY,5.13],[inletX,inletY,9.24],.85,16);
  for (const z of [6.12,7.36,8.69]) {
    pipe(p,'orange',[inletX,inletY,z-.15],[inletX,inletY,z+.15],.97,16);
  }
  flange(p,inletX,inletY,9.53,1.10,1);
  // Recessed black aperture, thick silver lip and eight bolts face outward.
  pipe(p,'black',[inletX,inletY,9.58],[inletX,inletY,9.69],.80,20);
  const lip=new T.TorusGeometry(1.03,.14,8,24);
  lip.translate(inletX,inletY,9.77);
  p.push({key:'silver',geometry:lip});
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    const x=inletX+Math.sin(a)*1.02,y=inletY+Math.cos(a)*1.02;
    pipe(p,'amber',[x,y,9.76],[x,y,9.87],.08,8);
  }
  // Compact manifold behind the port connects the fuel inlet to the engine base.
  pipe(p,'orange',[inletX,inletY,5.13],[3.45,3.38,2.20],.52,12);
  cylinder(p,'rib',3.45,3.38,2.20,.76,.43);
  slab(p,'steel',0,7.15,7.43,10.8,.43,3.40,.32);
  for (const x of [-5.1,5.1]) {
    for (const z of [6,8.82]) strut(p,'silver',[x,7.55,z],[x,9.09,z],.13);
    strut(p,'amber',[x,9.06,6],[x,9.06,8.82],.15);
  }
  block(p,'orange',0,5,-7.55,6.9,3.65,2.45);
  for (const x of [-2.2,0,2.2]) block(p,'black',x,5.05,-8.83,1.52,1.64,.13);
  // Small electrical connector on the opposite face distinguishes it from fuel.
  block(p,'steel',3.2,2.14,-8.88,1.42,1.54,.62);
  cylinder(p,'silver',3.2,2.34,-9.24,.48,.58);
}

function freightPlatform(p) {
  // Registered with axes:'depth-width-height': the authored 34-m X axis
  // lands across the track (actor Y); 16 m remains along actor X. Rail
  // markings run along authored Z (actor X) on the front side; conveyor
  // ports sit on the rear authored +X edge (actor +Y, belt-endpoint side).
  slab(p,'edge',0,.34,0,34,.68,16,.36);
  for (let i = 0; i < 9; i++) {
    block(p,'rib',-2.34,.79,-7.84+i*1.96,3.02,.20,.32);
  }
  for (const x of [-3.18,-1.52]) block(p,'silver',x,1.03,0,.18,.28,15.6);
  for (const x of [-15.28,15.28]) for (const z of [-6.05,6.05]) {
    slab(p,'rib',x,1.21,z,2.28,1.05,2.22,.23);
    strut(p,'orange',[x,1.7,z],[x,17.07,z],.68,.76);
    strut(p,'silver',[x,1.7,z],[x+(x<0?2.4:-2.4),10.4,z],.30);
  }
  // Portal crane with an open centre and diagonal side braces.
  for (const z of [-6.05,6.05]) {
    block(p,'orange',0,17.50,z,31.32,1.15,1.10);
    block(p,'steel',0,18.19,z,32.25,.25,.98);
    for (const x of [-10.2,-5.1,0,5.1,10.2]) {
      strut(p,'rib',[x-2.45,14.6,z],[x+2.45,17,z],.20);
      strut(p,'rib',[x+2.45,14.6,z],[x-2.45,17,z],.20);
    }
  }
  for (const x of [-15.3,0,15.3]) {
    block(p,'orange',x,17.55,0,1.07,1.14,12.55);
    block(p,'rib',x,18.22,0,.90,.20,12.3);
  }
  // Storage chamber occupies the rear side (authored +X = actor +Y); the
  // railway side stays unobstructed. Its studded face looks toward the bay.
  slab(p,'steel',6,3.17,0,21.20,4.78,12,.44);
  slab(p,'orange',6,5.70,0,21.52,.45,12.26,.35);
  for (const z of [-5,-3,-1,1,3,5]) {
    block(p,'rib',-4.6,3.2,z,.21,4.10,.27);
    block(p,'black',-4.68,3.19,z+1,.08,2.66,1.55);
  }
  // Conveyor ports on the rear edge, facing authored +X (actor +Y).
  for (const z of [-3,3]) for (const y of [2.08,4.2]) {
    const tmp = [];
    port(tmp,0,0,0,2.05,1.34,1);
    for (const part of tmp) {
      part.geometry.rotateY(Math.PI / 2);
      part.geometry.translate(16.2,y,z);
      p.push(part);
    }
  }
  // Traverse, tackle and lift carriage parked over the train bay (front).
  block(p,'black',-3,17.10,-.85,7.25,.77,8.85);
  block(p,'orange',-3,16.34,-.85,6.35,1.33,5.15);
  // Upper machinery case brings the platform to its official 20-m height.
  block(p,'orange',-3,18.92,-.85,5.9,1.86,4.1);
  block(p,'steel',-3,19.91,-.85,5.25,.18,3.58);
  for (const z of [-3,1.30]) for (const x of [-5.35,-.65]) cylinder(p,'rib',x,15.63,z,.45,.52);
  strut(p,'steel',[-3,15.7,-1],[-3,11.1,-1],.38);
  block(p,'orange',-3,10.81,-1,4.15,.71,2.35);
  for (const x of [-4.53,-1.47]) strut(p,'silver',[x,10.48,-1],[x,9.06,-1],.16);
  block(p,'edge',-3,8.93,-1,5.05,.34,3);
  slab(p,'rib',-5.2,6.13,0,1.62,.20,12.3,.15);
  for (const z of [-5,-3,-1,1,3,5]) strut(p,'silver',[-5.2,6.22,z],[-5.2,8.25,z],.16);
  block(p,'amber',-5.2,8.17,0,.17,.16,12);
  for (const x of [-13.8,13.8]) for (const z of [-6.3,6.3]) {
    block(p,'pale',x,16.2,z,.68,.55,.21);
  }
}

function powerPole(p,tier,height,connections) {
  if(tier===1) {
    // Mk.1-specific proportions: a substantial, grounded concrete foot and a
    // narrow metal shaft with a single compact four-connection head.
    slab(p,'concrete',0,.25,0,.8,.50,.8,.10);
    slab(p,'concrete',0,.57,0,.66,.26,.66,.10);
    slab(p,'steel',0,.75,0,.49,.17,.49,.06);
    cylinder(p,'edge',0,.95,0,.20,.30);
    pipe(p,'rib',[0,.93,0],[0,6.22,0],.11,12,.10);
    for(const y of [1.22,3.0,5.80]) {
      cylinder(p,'steel',0,y,0,.155,.22);
      cylinder(p,'rib',0,y+.13,0,.16,.05);
    }
    cylinder(p,'steel',0,6.29,0,.30,.27);
    cylinder(p,'orange',0,6.48,0,.265,.25);
    cylinder(p,'rib',0,6.38,0,.31,.08);
    cylinder(p,'black',0,6.63,0,.29,.10);
    for(let i=0;i<4;i++) {
      const a=Math.PI*i/2;
      const x=Math.cos(a)*.285,z=Math.sin(a)*.285;
      cylinder(p,'black',x,6.70,z,.075,.15);
      cylinder(p,'silver',x,6.79,z,.079,.06);
    }
    cylinder(p,'rib',0,6.84,0,.32,.09);
    cylinder(p,'black',0,6.89,0,.24,.07);
    cylinder(p,'steel',0,6.965,0,.18,.07);
    return;
  }
  // Mk.2 and Mk.3 keep the same grounded pedestal, shaft and insulator motif
  // as Mk.1. Each upgrade adds one compact connector deck, not a new silhouette.
  slab(p,'concrete',0,.25,0,.8,.50,.8,.10);
  slab(p,'concrete',0,.57,0,.66,.26,.66,.10);
  slab(p,'steel',0,.75,0,.49,.17,.49,.06);
  cylinder(p,'edge',0,.95,0,.20,.30);
  const rows=tier===2?[4,3]:[4,3,3];
  const deckStart=height-(tier===2?1.26:1.74);
  pipe(p,'rib',[0,.93,0],[0,deckStart+.05,0],tier===2?.12:.135,12);
  for(const y of [1.22,3.0,5.80]) {
    cylinder(p,'steel',0,y,0,.16,.22);
    cylinder(p,'rib',0,y+.13,0,.17,.05);
  }
  if(tier===3) {
    for(const x of [-.19,.19]) {
      strut(p,'steel',[x,1.12,0],[x,3.65,0],.07);
    }
  }
  rows.forEach((count,row)=>{
    const y=deckStart+row*.48;
    // Each tier has an actual stacked head: orange generator socket, silver
    // disk and black insulator; Mk.3 carries a third structural disk.
    cylinder(p,'orange',0,y-.07,0,tier===2?.27:.29,.26);
    cylinder(p,'steel',0,y+.03,0,.305,.10);
    cylinder(p,'rib',0,y+.14,0,.34,.09);
    cylinder(p,'black',0,y+.20,0,.30,.055);
    for(let i=0;i<count;i++) {
      const angle=2*Math.PI*i/count+row*.14;
      const x=Math.cos(angle)*.29,z=Math.sin(angle)*.29;
      cylinder(p,'black',x,y+.24,z,.063,.19);
      cylinder(p,'silver',x,y+.33,z,.072,.07);
    }
  });
  cylinder(p,'rib',0,height-.18,0,tier===3?.34:.29,.13);
  cylinder(p,'steel',0,height-.05,0,.22,.10);
}

export function makeFuelGenerator(parts){ fuelGenerator(parts); }
export function makeFreightPlatform(parts){ freightPlatform(parts); }
