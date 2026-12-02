import * as T from '../vendor/three.module.min.js';
import {block, slab, cylinder, strut, pipe} from './primitives.js';

const wiki='https://satisfactory.wiki.gg/wiki/';

function entry(name,en,className,size,summary,features,make,page,file) {
  return {name,en,className,layer:'Logistics',size,
    dims:size.map(v=>String(v).replace('.',',')).join(' × ')+' m',
    summary,features,make,
    refs:[{label:'Ficha y medidas oficiales',url:wiki+page},
      {label:'Icono de Satisfactory Wiki',url:wiki+'File:'+file}],
  };
}

function ring(p,key,x,y,z,r,t,axis='z') {
  const geometry=new T.TorusGeometry(r,t,10,28);
  if(axis==='y')geometry.rotateX(Math.PI/2);
  geometry.translate(x,y,z);
  p.push({key,geometry});
}

function ceilingConveyorMount(p) {
  // Minimum 1 m sample: channel guides and two small ceiling anchors.
  // The long 3 m build-menu illustration is not the sample's chosen height.
  block(p,'silver',0,.14,0,1.88,.12,.20);
  slab(p,'rib',0,.14,0,.37,.28,.35,.035);
  for(const x of [-.93,.93]){
    block(p,'steel',x,.56,0,.14,.88,.22);
    for(const dx of [-.05,.05])block(p,'rib',x+dx,.56,-.125,.025,.88,.05);
    block(p,'silver',x,.96,0,.14,.08,.38);
    for(const z of [-.13,.13])cylinder(p,'steel',x,.995,z,.025,.01);
  }
  for(const x of [-.72,.72]){
    block(p,'rib',x,.23,0,.24,.07,1);
    for(const dx of [-.10,.10])block(p,'silver',x+dx,.285,0,.04,.06,1);
  }
  for(let i=0;i<5;i++){
    const g=new T.BoxGeometry(.075,.06,.01).rotateZ(-.65).translate(.93,.39+i*.11,.116);
    p.push({key:'hazardYellow',geometry:g});
  }
}

function conveyorWallHole(p) {
  // A free-standing inspection sample of the hollow wall-mounted portal.
  // SCIM 3D silhouette: dark portal with striped top and bottom lips.
  // Official wiki depth 2m is placement clearance; frame is about 0.8m.
  block(p,'steel',-.89,1,0,.22,2,.80);
  block(p,'rib',.94,1,0,.12,2,.80);
  for(const y of [.16,1.84])block(p,'steel',0,y,0,1.80,.32,.80);
  for(const z of [-.35,.35]) {
    for(const x of [-.70,.77])block(p,'rib',x,1,z,.09,1.60,.10);
    for(const y of [.31,1.69])block(p,'black',0,y,z,1.51,.10,.10);
  }
  for(const y of [.18,1.82])for(let i=0;i<11;i++){
    const x=-.78+i*.156;
    const geometry=new T.BoxGeometry(.09,.09,.022).rotateZ(-.34).translate(x,y,.402);
    p.push({key:i%2?'black':'hazardYellow',geometry});
  }
}

function stackableHypertubeSupport(p) {
  // Official silhouette: two telescopic legs, not four posts or ladders.
  for(const x of [-.88,.88]) {
    block(p,'steel',x,1.69,0,.22,3.38,.20);
    block(p,'orange',x,1.65,.11,.26,.87,.16);
    block(p,'silver',x,2.30,.10,.30,.18,.22);
    block(p,'rib',x*.94,2.68,0,.34,.16,.28);
    block(p,'rib',x,.08,0,.24,.16,1.00);
    block(p,'orange',x,3.37,0,.24,.34,.24);
    strut(p,'silver',[x,3.43,0],[x*.77,3.29,0],.12,.10);
  }
  ring(p,'orange',0,3.0,0,.82,.18);
  ring(p,'steel',0,3.0,.17,.68,.075);
  ring(p,'silver',0,3.0,-.11,.72,.045);
}

function pipelinePumpMk2(p) {
  // Inline 2 x 5 x 2m pump. Distinct from the shorter Mk.1 geometry.
  pipe(p,'steel',[0,1,-2.50],[0,1,2.50],.55,20);
  pipe(p,'orange',[0,1,-1.26],[0,1,1.26],.82,20);
  pipe(p,'steel',[0,1,-.92],[0,1,.92],.72,20);
  for(const z of [-2.34,2.34]) {
    pipe(p,'rib',[0,1,z-.12],[0,1,z+.12],.74,20);
    pipe(p,'silver',[0,1,z-.10],[0,1,z+.10],.81,20);
  }
  for(const z of [-1.16,1.16])pipe(p,'rib',[0,1,z-.13],[0,1,z+.13],.91,20);
  for(const x of [-.79,.79]) {
    block(p,'steel',x,1,0,.15,.30,1.8);
    pipe(p,'rib',[x,1,-.80],[x,1,.80],.09,12);
  }
  for(const x of [-.96,.96])block(p,'rib',x,1,0,.08,.18,1.2);
  // Mk.2 has a continuous orange housing, unlike the Mk.1 glass chambers.
  for(const x of [-.40,.40])
    pipe(p,'orange',[x,1.47,-1.20],[x,1.47,.85],.28,14);
  block(p,'rib',0,1.69,0,.42,.13,1.9);
  block(p,'silver',0,1.91,.45,.46,.18,.32);
  // Raised longitudinal arrow and mounting feet distinguish the longer case.
  strut(p,'pale',[.94,1.00,-.67],[.94,1.00,.56],.055,.055);
  strut(p,'pale',[.94,1.17,.36],[.94,1,.70],.055,.055);
  strut(p,'pale',[.94,.83,.36],[.94,1,.70],.055,.055);
  for(const z of [-.85,.85])block(p,'edge',0,.09,z,.68,.18,.55);
}

function dronePort(p) {
  // Low, open landing deck. Reference has no circular helipad marking.
  slab(p,'edge',0,.16,0,16,.32,20,.45);
  for(const x of [-8.5,8.5])for(const z of [-8.7,8.7]) {
    block(p,'steel',x,2.07,z,.45,3.82,.45);
    strut(p,'rib',[x,1.1,z],[x*.9,3.92,z*.92],.19,.19);
  }
  slab(p,'orange',0,4.06,0,24,.32,24,.5);
  slab(p,'rib',0,4.27,0,23.3,.12,23.3,.4);
  slab(p,'black',0,4.38,1.25,21.6,.12,18.5,.7);
  // Landing guides instead of a helipad circle.
  for(const x of [-5.5,5.5])block(p,'silver',x,4.475,4.2,.24,.07,6.8);
  block(p,'orange',0,4.475,7.4,11.2,.07,.24);
  for(const z of [-11.67,11.67])block(p,'rib',0,4.53,z,23.2,.22,.23);
  for(const x of [-11.67,11.67])block(p,'rib',x,4.53,0,.23,.22,23.2);
  for(const x of [-11,11])for(const z of [-11,11])
    block(p,'amber',x,4.52,z,.42,.12,.42);
  // Sparse rear safety railing and service cabinets.
  for(const x of [-10,-6,-2,2,6,10])block(p,'steel',x,5.33,-10.7,.12,1.8,.12);
  block(p,'silver',0,6.21,-10.7,20.4,.13,.13);
  block(p,'silver',0,5.52,-10.7,20.4,.11,.11);
  slab(p,'orange',7.0,5.25,-7.6,3.6,1.55,3.0,.26);
  block(p,'black',7,5.4,-6.04,2.4,.85,.10);
  // Narrow exposed control tower over four legs at rear-left, with a small cabin.
  for(const x of [-9.3,-7.1])for(const z of [-9.5,-7.3])
    block(p,'steel',x,7.1,z,.20,5.30,.20);
  for(const x of [-9.3,-7.1])strut(p,'rib',[x,5.1,-9.5],[x,8.9,-7.3],.12,.12);
  slab(p,'orange',-8.2,9.95,-8.4,3.15,1.95,3.25,.24);
  slab(p,'steel',-8.2,10.99,-8.4,3.50,.22,3.5,.21);
  block(p,'black',-8.2,10.05,-6.70,2.3,.80,.10);
  for(const x of [-8.9,-8.2,-7.5])block(p,'silver',x,10.05,-6.62,.08,.72,.11);
  // Radio mast sets the 15m envelope.
  cylinder(p,'steel',-8.2,12.97,-8.4,.16,3.94);
  cylinder(p,'silver',-8.2,14.92,-8.4,.31,.16);
  // Under-deck cargo/fuel sockets, without filling the access space.
  for(const x of [-5.2,-3.6,-2.0]) {
    block(p,'black',x,1.36,-11.93,1.12,1.15,.10);
    block(p,'silver',x,2.02,-11.935,1.22,.11,.13);
  }
}

function truckStation(p) {
  // Asymmetric machine: low cargo and fuel body with a projecting truss crane.
  slab(p,'edge',0,.15,0,16,.30,22,.46);
  for(const x of [-7.5,7.5])for(const z of [-9.4,9.4])
    block(p,'steel',x,.27,z,.72,.54,.84);
  for(const x of [-6.5,6.5])block(p,'rib',x,.52,0,.38,.22,19.9);
  // Rear distribution platform and covered machinery.
  slab(p,'steel',0,1.32,4.8,13.2,2.12,10.8,.44);
  block(p,'black',0,2.26,4.8,12.5,1.28,9.6);
  for(const z of [1.2,3.8,6.4])block(p,'rib',-5.9,2.3,z,.35,1.85,.30);
  // Orange ribbed storage container on the front-left of the machine.
  slab(p,'orange',-3.65,2.44,-3.7,6.7,3.70,6.7,.30);
  for(const x of [-6.5,-4.6,-2.7,-0.8])
    block(p,'steel',x,2.38,-.30,.20,3.48,.28);
  for(const z of [-6.4,-3.7,-1.1])
    block(p,'rib',-.22,2.45,z,.18,3.43,.22);
  slab(p,'rib',-3.65,4.44,-3.7,7.0,.24,6.9,.27);
  // Distinct pair of tall cylindrical fuel reservoirs behind the container.
  for(const x of [2.1,5.25]) {
    cylinder(p,'orange',x,4.60,6.4,1.42,6.45);
    cylinder(p,'steel',x,7.92,6.4,1.46,.22);
    cylinder(p,'rib',x,5.90,6.4,1.48,.19);
    pipe(p,'silver',[x,2.2,6.4],[x,1.65,4.7],.19,10);
  }
  // One high crane tower at the right rear, never a symmetrical gantry.
  for(const z of [4.8,7.4])block(p,'steel',7.12,5.90,z,.50,11.80,.46);
  for(const z of [4.8,7.4])strut(p,'rib',[7.12,3.0,z],[7.12,9.7,z===4.8?7.4:4.8],.17,.16);
  block(p,'steel',7.12,11.85,6.1,.84,.30,3.25);
  // Horizontal boom over the cargo lane: paired beams and repeated triangular web.
  for(const x of [4.2,5.3]) {
    block(p,'orange',x,11.25,-2.0,.22,.22,17.2);
    block(p,'rib',x,10.48,-2.0,.16,.16,17.2);
    for(let z=-9.75;z<5.5;z+=2.6) {
      strut(p,'steel',[x,10.48,z],[x,11.25,z+2.6],.13,.13);
      strut(p,'steel',[x,11.25,z],[x,10.48,z+2.6],.13,.13);
    }
  }
  for(const z of [-10.40,-5.2,0,5.4])
    block(p,'steel',4.75,10.85,z,1.30,.20,.20);
  strut(p,'silver',[4.75,10.45,-6.2],[4.75,6.0,-6.2],.15,.15);
  block(p,'rib',4.75,5.91,-6.2,.85,.34,.90);
  ring(p,'silver',4.75,5.60,-6.2,.32,.08,'y');
  // Belt inlets and outlets face the service end.
  for(const x of [-5.4,-3.7,-2.0]) {
    block(p,'black',x,1.32,-10.93,1.2,.95,.12);
    block(p,'silver',x,1.87,-10.935,1.3,.12,.13);
  }
}

export const logisticsBatch2Forms={
  conveyorCeilingMount:entry('Soporte de cinta de techo','Conveyor Ceiling Mount',
    'Build_ConveyorCeilingAttachment_C',[2,1,1],
    'Guías colgantes de perfil abierto y cuna inferior ligera',
    'Segmento mínimo de 1 m según la wiki, ampliable en pasos de 2 m. Silueta abierta en U, con dos guías de canal, pequeños anclajes superiores y dos apoyos de cinta. Sin tablero inferior ni bloque superior ficticio. Clase Build_ConveyorCeilingAttachment_C.',
    ceilingConveyorMount,'Conveyor_Poles','Conveyor_Ceiling_Mount.png'),
  conveyorWallHole:entry('Pasamuros de cinta','Conveyor Wall Hole',
    'Build_ConveyorWallHole_C',[2,2,2],
    'Portal industrial hueco con franjas de seguridad en ambos labios',
    'La ficha oficial indica una envolvente de colocación de 2 × 2 × 2 m. El espesor visible es de unos 0,8 m en Satisfactory Calculator: la pared no se incluye. Las franjas amarillas son piezas geométricas, no textura. Clase Build_ConveyorWallHole_C.',
    conveyorWallHole,'Conveyor_Poles','Conveyor_Wall_Hole.png'),
  hypertubeStackableSupport:entry('Soporte apilable de hipertubo','Stackable Hypertube Support',
    'Build_HyperPoleStackable_C',[2,1,4],
    'Dos montantes telescópicos y aro circular superior',
    'Se representa el módulo inferior de 4 m; los siguientes módulos apilados son de 2 m. Dos patas laterales sin escaleras ni travesaño sobre el hueco. Clase Build_HyperPoleStackable_C.',
    stackableHypertubeSupport,'Hypertube_Supports','Stackable_Hypertube_Support.png'),
  pipelinePumpMk2:entry('Bomba de tubería Mk.2','Pipeline Pump Mk.2',
    'Build_PipelinePumpMk2_C',[2,5,2],
    'Bomba longitudinal con carcasa ovalada, bridas y sentido de flujo',
    'La envolvente oficial es 2 × 5 × 2 m: un metro más de longitud que la Mk.1. Cuerpo naranja largo y redondeado, conexiones axiales, sin las cámaras transparentes de la Mk.1. Clase Build_PipelinePumpMk2_C.',
    pipelinePumpMk2,'Pipeline_Pump','Pipeline_Pump_Mk.2.png'),
  dronePort:entry('Puerto de drones','Drone Port',
    'Build_DroneStation_C',[24,24,15],
    'Plataforma industrial elevada, barandas traseras y torre de control',
    'Envolvente oficial de 24 × 24 × 15 m. Plataforma de aterrizaje abierta a unos 4 m, barandillas posteriores, una cabina de control estrecha sobre postes y tres conexiones inferiores. Sin círculo de helipuerto, que no aparece en el render de referencia. Clase Build_DroneStation_C.',
    dronePort,'Drone_Port','Drone_Port.png'),
  truckStation:entry('Estación de camiones','Truck Station',
    'Build_TruckStation_C',[16,22,12],
    'Grúa en voladizo con celosía, almacén y dos depósitos verticales',
    'Envolvente oficial de 16 × 22 × 12 m. Grúa longitudinal asimétrica de celosía con gancho suspendido, contenedor acanalado al costado, dos depósitos traseros y tres conexiones de cinta. Clase Build_TruckStation_C.',
    truckStation,'Truck_Station','Truck_Station.png'),
};

// Clearance measures the wall installation envelope, not metal thickness.
logisticsBatch2Forms.conveyorWallHole.clearanceAxes=['depth'];

export function makeConveyorCeilingMount(parts){ ceilingConveyorMount(parts); }
export function makeConveyorWallHole(parts){ conveyorWallHole(parts); }
export function makePipelinePumpMk2(parts){ pipelinePumpMk2(parts); }
export function makeDronePort(parts){ dronePort(parts); }
export function makeTruckStation(parts){ truckStation(parts); }
export function makeHypertubeStackableSupport(parts){ stackableHypertubeSupport(parts); }
