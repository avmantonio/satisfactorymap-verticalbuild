import * as T from '../vendor/three.module.min.js';
import {block,cylinder,slab,port,strut,pipe,flange} from './primitives.js';

const wiki=(page)=>({label:'Ficha y dimensiones oficiales',url:'https://satisfactory.wiki.gg/wiki/'+page});
const image=(url)=>({label:'Referencia visual',url});

export const newPowerForms = {
  geothermalGenerator:{
    name:'Generador geotérmico',en:'Geothermal Generator',layer:'Power',
    size:[19,20,34],dims:'19 × 20 × 34 m',
    summary:'Turbinas y ocho intercambiadores verticales',
    features:'Bastidor industrial abierto, cámara sobre la boca del géiser, dos hileras de intercambiadores de calor, colectores y plataformas de mantenimiento. No tiene entrada de cinta ni de tubería: se construye sobre un géiser. Envolvente oficial: 19 × 20 × 34 m. Disposición de detalles aproximada a partir de imágenes.',
    refs:[wiki('Geothermal_Generator'),image('https://satisfactory-layout-planner.vercel.app/images/geothermalGenerator.webp')],
    make:geothermalGenerator,
  },
  coalGenerator:{
    name:'Generador de carbón',en:'Coal-Powered Generator',layer:'Power',
    size:[10,26,36],dims:'10 × 26 × 36 m',
    summary:'Gran caldera, chimenea y dos tipos de entrada',
    features:'Caldera longitudinal sobre soportes, chimenea alta, cámaras y conductos visibles. La abertura rectangular frontal representa una entrada de carbón por cinta; la boca circular con brida, a su derecha, representa la entrada de agua. Son dos entradas distintas, sin conexiones externas instaladas. Envolvente oficial: 10 × 26 × 36 m; las posiciones concretas de las bocas son aproximadas.',
    refs:[wiki('Coal-Powered_Generator'),image('https://satisfactory.wiki.gg/images/7/78/Coal-Powered_Generator.png')],
    make:coalGenerator,
  },
};

function geothermalGenerator(p) {
  slab(p,'edge',0,.31,0,18.70,.62,19.60,.72);
  slab(p,'black',0,.72,0,15.6,.20,16.8,.47);
  // The lower ring represents the geyser contact point, not a fluid port.
  cylinder(p,'rib',0,1.30,0,3.28,2.28);
  cylinder(p,'steel',0,2.63,0,2.78,.57);
  cylinder(p,'black',0,2.94,0,1.84,.16);
  for(let i=0;i<10;i++) {
    const a=i*2*Math.PI/10;
    cylinder(p,'silver',Math.cos(a)*2.72,2.94,Math.sin(a)*2.72,.15,.20);
  }
  // Raised turbine platform and its exposed rotor housing.
  for(const x of [-7.4,7.4]) for(const z of [-7.65,7.65]) {
    slab(p,'steel',x,.62,z,1.45,.56,1.65,.14);
    strut(p,'orange',[x,.86,z],[x,14.65,z],.54,.60);
    strut(p,'rib',[x,.86,z],[x<0?x+1.3:x-1.3,7.2,z],.24);
  }
  slab(p,'steel',0,4.67,0,14.6,.62,14.1,.42);
  slab(p,'orange',0,5.10,0,14.8,.24,14.3,.34);
  cylinder(p,'steel',0,7.16,0,3.33,3.38);
  cylinder(p,'orange',0,9.11,0,3.66,.58);
  cylinder(p,'rib',0,9.57,0,2.86,.43);
  cylinder(p,'steel',0,10.49,0,2.52,1.61);
  for(const x of [-4.7,4.7]) {
    block(p,'orange',x,6.87,0,2.65,3.7,7.3);
    for(const z of [-2.3,0,2.3]) {
      block(p,'black',x+(.035*Math.sign(x)),6.92,z,2.16,2.34,1.77);
      for(const u of [-.63,0,.63]) block(p,'silver',x+u,6.94,z+1.03,.12,2.08,.10);
    }
  }
  // Eight tall vertical exchanger vessels: four each on the front and rear.
  const xCoords=[-5.9,-1.96,1.96,5.9];
  for(const z of [-5.25,5.25]) for(const x of xCoords) {
    const front=z>0;
    cylinder(p,'steel',x,21.45,z,1.28,13.8);
    cylinder(p,'rib',x,15.18,z,1.37,.43);
    cylinder(p,'orange',x,16.42,z,1.36,.86);
    cylinder(p,'teal',x,23.10,z,1.32,1.08);
    cylinder(p,'orange',x,27.63,z,1.36,.71);
    cylinder(p,'rib',x,28.57,z,1.28,.49);
    cylinder(p,'black',x,29.08,z,1.03,.21);
    for(const y of [18.3,20.72,25.16]) cylinder(p,'rib',x,y,z,1.34,.18);
    for(const side of [-1,1]) strut(p,'silver',[x+side*1.31,16.75,z],[x+side*1.31,27.28,z],.11);
    // Inlets/outlets between exchangers are included, but no user pipelines.
    pipe(p,'orange',[x,14.51,z],[x,12.55,front?2.5:-2.5],.37);
    cylinder(p,'silver',x,14.55,z,.57,.22);
  }
  // Twin manifolds run below the exchanger banks.
  for(const z of [-5.25,5.25]) {
    pipe(p,'rib',[-6.68,13.16,z],[6.68,13.16,z],.50,14);
    for(const x of xCoords) pipe(p,'silver',[x,13.17,z],[x,14.56,z],.33,10);
    for(const x of [-7.75,7.75]) {
      strut(p,'orange',[x,5.40,z],[x,30.43,z],.47,.50);
      strut(p,'rib',[x,5.4,z],[x,14.0,z>0?2.24:-2.24],.25);
    }
  }
  // Open gantry connects the uprights with sloping upper braces.
  for(const z of [-7.65,7.65]) {
    block(p,'orange',0,30.65,z,15.8,.66,.63);
    for(const x of [-5.3,0,5.3]) {
      strut(p,'rib',[x-2.15,28.71,z],[x+2.15,30.37,z],.19);
    }
  }
  for(const x of [-7.64,7.64]) {
    block(p,'steel',x,30.70,0,.45,.53,15.3);
    strut(p,'rib',[x,14.0,-7.65],[x,30.2,7.65],.28);
  }
  slab(p,'rib',0,11.92,0,12.7,.37,5.25,.26);
  for(const x of [-5.89,5.89]) {
    block(p,'orange',x,12.17,0,.18,.44,5.25);
    for(const z of [-2.0,0,2.0]) strut(p,'silver',[x,12.22,z],[x,13.29,z],.14);
  }
  // Electrical collector and warning lights within the 34 m ceiling.
  block(p,'orange',0,32.16,-6.62,4.7,1.52,1.60);
  block(p,'black',0,32.29,-7.46,3.82,.78,.13);
  for(const x of [-1.42,0,1.42]) {
    cylinder(p,'silver',x,33.24,-6.62,.23,.59);
    cylinder(p,'amber',x,33.70,-6.62,.32,.21);
  }
  // Ladder at the rear is thin and intentionally not a solid wall.
  for(const x of [-.46,.46]) strut(p,'silver',[x,1.0,-9.4],[x,12.13,-9.4],.13);
  for(let i=0;i<23;i++) block(p,'rib',0,1.15+i*.46,-9.4,.94,.10,.12);
}

function coalGenerator(p) {
  slab(p,'edge',0,.32,0,9.82,.64,25.74,.65);
  slab(p,'black',0,.73,0,8.25,.18,23.8,.50);
  for(const x of [-3.65,3.65]) for(const z of [-9.65,8.95]) {
    slab(p,'steel',x,.76,z,1.47,.66,1.57,.18);
    strut(p,'orange',[x,.94,z],[x,9.16,z],.60,.66);
  }
  // Long boiler vessel and industrial furnace, both carried on steel trestles.
  for(const z of [-8.15,5.85]) for(const x of [-3.50,3.50]) {
    strut(p,'rib',[x,1.05,z],[x,10.19,z],.34);
    strut(p,'silver',[x,2.0,z],[x*.62,8.0,z],.25);
  }
  pipe(p,'steel',[0,10.95,-8.8],[0,10.95,7.80],3.22,16);
  pipe(p,'rib',[0,10.95,-8.78],[0,10.95,-8.38],3.36,16);
  pipe(p,'orange',[0,10.95,7.35],[0,10.95,7.85],3.54,16);
  for(const z of [-7.30,-3.85,-.40,3.05,6.55]) {
    pipe(p,'rib',[0,10.95,z-.18],[0,10.95,z+.18],3.39,16);
    for(const x of [-2.45,2.45]) {
      block(p,'silver',x,10.80,z,.17,3.6,.22);
    }
  }
  // Narrow raised firebox leading to the coal conveyor.
  slab(p,'orange',0,3.65,9.35,7.95,5.05,6.26,.58);
  slab(p,'steel',0,6.30,9.35,7.65,.48,5.87,.40);
  slab(p,'black',0,2.27,9.48,5.50,2.83,5.42,.27);
  for(const x of [-2.58,2.58]) block(p,'rib',x,3.08,10.05,.27,4.60,4.52);
  // Front is +Z: rectangular solid-fuel belt mouth, circular water pipe mouth.
  port(p,-1.75,1.72,12.70,2.32,1.50,1);
  pipe(p,'steel',[2.35,2.12,8.30],[2.35,2.12,12.09],.69,16);
  for(const z of [9.48,11.10]) pipe(p,'orange',[2.35,2.12,z-.14],[2.35,2.12,z+.14],.78,16);
  flange(p,2.35,2.12,12.68,.86,1);
  pipe(p,'black',[2.35,2.12,12.79],[2.35,2.12,12.87],.60,16);
  const rim=new T.TorusGeometry(.84,.10,7,20);
  rim.translate(2.35,2.12,12.86);
  p.push({key:'silver',geometry:rim});
  // Flame chamber front, with vent louvers and a recognizable orange lid.
  slab(p,'orange',0,6.52,9.34,8.25,.48,6.86,.52);
  for(const x of [-3.47,3.47]) {
    block(p,'black',x,4.63,10.64,.15,2.10,2.64);
    for(let i=0;i<7;i++) block(p,'silver',x+(x>0?.09:-.09),3.76+i*.28,10.66,.08,.06,2.34);
  }
  // Tall exhaust stack starts over the rear part of the boiler.
  const stackX=-.70,stackZ=-8.50;
  pipe(p,'steel',[stackX,14.0,stackZ],[stackX,35.38,stackZ],1.42,16,1.15);
  pipe(p,'orange',[stackX,20.80,stackZ],[stackX,22.25,stackZ],1.58,16);
  pipe(p,'orange',[stackX,31.56,stackZ],[stackX,32.39,stackZ],1.49,16);
  pipe(p,'rib',[stackX,35.28,stackZ],[stackX,35.75,stackZ],1.41,16);
  cylinder(p,'black',stackX,35.86,stackZ,1.13,.18);
  for(let y=17.0;y<=32.0;y+=3.05) {
    pipe(p,'rib',[stackX,y-.18,stackZ],[stackX,y+.18,stackZ],1.55,16);
  }
  // Feedwater and exhaust return pipes have visible bends and brackets.
  for(const x of [-3.75,3.75]) {
    pipe(p,'silver',[x,4.15,-6.15],[x,17.7,-6.15],.47,10);
    pipe(p,'orange',[x,17.7,-6.15],[x*.58,18.6,-8.20],.49,12);
    for(const y of [5.25,11.08,16.3]) cylinder(p,'rib',x,y,-6.15,.65,.24);
  }
  pipe(p,'rib',[2.35,2.12,8.30],[3.51,5.50,5.92],.48,12);
  pipe(p,'silver',[3.51,5.50,5.92],[3.51,8.05,5.92],.44,12);
  // Side deck and handrails keep the silhouette open and readable.
  slab(p,'rib',0,16.84,-1.52,9.10,.38,10.22,.36);
  for(const x of [-4.30,4.30]) {
    for(const z of [-5.9,-3.0,0,2.9]) strut(p,'silver',[x,17.03,z],[x,18.38,z],.13);
    block(p,'orange',x,18.39,-1.5,.19,.15,9.9);
  }
  for(const x of [-3.15,3.15]) {
    slab(p,'orange',x,17.11,1.98,.78,.32,3.34,.16);
    pipe(p,'steel',[x,17.08,1.55],[x,24.28,1.55],.53,12);
    cylinder(p,'black',x,24.41,1.55,.58,.29);
  }
  // Distinct metal grille on the outward-facing side of the boiler.
  for(const z of [-4.55,-2.8,-1.05,.70]) {
    block(p,'black',4.33,9.95,z,.11,2.27,1.23);
    for(let i=0;i<5;i++) block(p,'silver',4.40,9.05+i*.41,z,.09,.12,1.14);
  }
}

export function makeGeothermalGenerator(parts){ geothermalGenerator(parts); }
export function makeCoalGenerator(parts){ coalGenerator(parts); }
