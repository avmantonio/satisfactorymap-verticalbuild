import {pipelineHead} from './pipelineHead.js';
import * as T from '../vendor/three.module.min.js';
import {block, slab, strut, pipe, orb} from './primitives.js';

// This batch contains only new silhouettes. The one generic Conveyor Lift
// remains unchanged, and no surface finishes are registered as extra forms.
const wiki='https://satisfactory.wiki.gg/wiki/';
const scim='https://satisfactory-calculator.com/en/structures/detail/id/';

function entry(name,en,className,size,summary,features,make,page,scimName) {
  return {name,en,className,layer:'Logistics',size,
    dims:size ? size.map(n=>String(n).replace('.',',')).join(' × ')+' m'
      : 'Envolvente física pendiente de verificar',
    summary,features,make,
    refs:[{label:'Ficha oficial e imágenes',url:wiki+page},
      {label:'Render y datos de Satisfactory Calculator',url:scim+className+'/name/'+scimName}],
  };
}

function torus(p,key,center,r=.72,t=.085,normal=[0,0,1]) {
  const geometry=new T.TorusGeometry(r,t,9,28);
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0,0,1),new T.Vector3(...normal).normalize()));
  geometry.translate(...center);
  p.push({key,geometry});
}

// Hollow cylindrical shell: the mouth of every tube is genuinely open, rather
// than a black disk pretending to be a tunnel.
function hollow(p,key,start,end,outer,inner) {
  const direction=new T.Vector3(end[0]-start[0],end[1]-start[1],end[2]-start[2]);
  const shape=new T.Shape();
  shape.absarc(0,0,outer,0,Math.PI*2,false);
  const bore=new T.Path();
  bore.absarc(0,0,inner,0,Math.PI*2,true);
  shape.holes.push(bore);
  const geometry=new T.ExtrudeGeometry(shape,{depth:direction.length(),steps:1,
    bevelEnabled:false,curveSegments:28});
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0,0,1),direction.normalize()));
  geometry.translate(...start);
  p.push({key,geometry});
}

function portRim(p,endpoint,normal,r,thickness=.09) {
  torus(p,'rib',endpoint,r,thickness,normal);
  const inside=endpoint.map((v,i)=>v-normal[i]*.15);
  torus(p,'silver',inside,r-.12,.045,normal);
}

function conveyorMonitor(p) {
  // The reference has two separated heads, connected by thin open rails.
  // It is not a four-legged scanner cage or a solid conveyor segment.
  slab(p,'steel',0,.20,.81,1.39,.40,.35,.11);
  block(p,'orange',0,.43,.80,1.39,.08,.38);
  block(p,'black',0,.24,1.002,1.13,.23,.024);
  for(const x of [-.40,-.13,.14,.41])
    block(p,'pale',x,.265,1.019,.10,.068,.013);
  block(p,'silver',0,.14,.61,1.04,.07,.11);
  // The red lines in the reference are optical beams, not physical runners.
  // The interval between reader and counter therefore remains entirely open.
  for(const x of [-.58,.58]) {
    block(p,'rib',x,.49,-.80,.13,.71,.18);
    block(p,'steel',x,.065,-.78,.21,.13,.42);
  }
  slab(p,'orange',0,.88,-.82,1.40,.24,.36,.06);
  block(p,'black',0,.81,-.623,1.12,.115,.024);
  block(p,'scanRed',0,.835,-.605,.88,.037,.013);
  block(p,'rib',0,1.011,-.82,1.18,.020,.26);
}

function cappedSocket(p,endpoint,normal) {
  // Existing connector positions and body remain unchanged.
  const axis=Math.abs(normal[0])>.5?'x':'z';
  pipelineHead(p,{center:endpoint.map((v,i)=>v-normal[i]*.067),axis,diameter:1.86,depth:.26});
}

function pipeJunctionT(p) {
  // Build-menu reference: an orange T pipe with three bolted, solid covers.
  const cx=-.50,y=1;
  pipe(p,'orange',[cx,y,-1.78],[cx,y,1.78],.69,20);
  pipe(p,'orange',[cx,y,0],[1.39,y,0],.66,20);
  orb(p,'orange',cx,y,0,.85,.995,.81);
  cappedSocket(p,[cx,y,-1.87],[0,0,-1]);
  cappedSocket(p,[cx,y,1.87],[0,0,1]);
  cappedSocket(p,[1.39,y,0],[1,0,0]);
}

function branchSocket(p,endpoint,normal) {
  portRim(p,endpoint,normal,.71,.10);
  const inset=endpoint.map((v,i)=>v-normal[i]*.28);
  torus(p,'orange',inset,.75,.13,normal);
}

function transitionShell(p,outline) {
  // Rounded, continuous central chamber seen from above. Each circular
  // connector remains a separate genuinely open pipe at the ends.
  const curve=new T.CatmullRomCurve3(outline.map(([x,z])=>new T.Vector3(x,z,0)),
    true,'centripetal');
  const shape=new T.Shape(curve.getPoints(outline.length*7).map(v=>new T.Vector2(v.x,v.y)));
  shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:1.21,steps:1,
    bevelEnabled:true,bevelSize:.20,bevelThickness:.18,bevelSegments:5,
    curveSegments:12});
  geometry.rotateX(Math.PI/2).translate(0,1.605,0);
  // The isolated junction's declared vertical envelope is exactly 2 m.
  geometry.computeBoundingBox();
  const low=geometry.boundingBox.min.y;
  const height=geometry.boundingBox.max.y-low;
  geometry.translate(0,-low,0).scale(1,2/height,1);
  p.push({key:'steel',geometry});
}

function fitJunctionFootprint(p) {
  // Both three-way attachments are placed in a documented 5 × 5 m footprint.
  // Keep the curved shoulder inside that limit after spline beveling.
  const bounds=new T.Box3();
  for(const part of p) {
    part.geometry.computeBoundingBox();
    bounds.union(part.geometry.boundingBox);
  }
  const size=bounds.getSize(new T.Vector3());
  const sx=Math.min(1,5/size.x),sz=Math.min(1,5/size.z);
  for(const part of p)part.geometry.scale(sx,1,sz);
}

function tubeJunction(p) {
  // Three open mouths form a Y. A straight T would be the *other* buildable.
  const center=[0,1,0];
  const ends=[[1.93,1,-1.87],[-1.93,1,-1.87],[0,1,2.37]];
  transitionShell(p,[[-.61,1.62],[-.61,.38],[-.85,-.24],[-2.05,-1.47],
    [-1.49,-2.10],[-.36,-.94],[0,-.63],[.36,-.94],
    [1.49,-2.10],[2.05,-1.47],[.85,-.24],[.61,.38],[.61,1.62]]);
  for(const end of ends) {
    const direction=new T.Vector3(...end).sub(new T.Vector3(...center)).normalize();
    const start=center.map((v,i)=>v+direction.toArray()[i]*.72);
    hollow(p,'steel',start,end,.71,.53);
    branchSocket(p,end,direction.toArray());
    const shoulder=[center[0]+direction.x*1.57,1,center[2]+direction.z*1.57];
    torus(p,'orange',shoulder,.76,.075,direction.toArray());
  }
  // No support pillar or inserted solid sphere: the chamber is one shell.
  for(const x of [-.25,.25])block(p,'pale',x,1.82,-.30,.12,.06,.18);
  fitJunctionFootprint(p);
}

function tubeBranch(p) {
  // Straight through-path along X; the side outlet bends towards positive Z.
  const lineZ=-1.74,y=1;
  transitionShell(p,[[-1.62,-2.35],[1.66,-2.35],[1.67,-1.10],
    [1.67,-.15],[1.67,1.54],[.68,1.54],[.68,.12],
    [.20,-1.10],[-1.62,-1.10]]);
  hollow(p,'steel',[-2.36,y,lineZ],[2.36,y,lineZ],.66,.49);
  const elbow=[[.17,y,lineZ],[.42,y,-.68],[1.34,y,1.15],[1.34,y,2.32]];
  for(let i=0;i<elbow.length-1;i++)
    hollow(p,'steel',elbow[i],elbow[i+1],.64,.47);
  for(const x of [-2.36,2.36])branchSocket(p,[x,y,lineZ],[x<0?-1:1,0,0]);
  branchSocket(p,elbow.at(-1),[0,0,1]);
  // The sweeping connection is built into the continuous chamber, not a ball.
  torus(p,'orange',[.42,y,-.64],.73,.11,[.24,0,.97]);
  block(p,'rib',.17,1.89,lineZ,.33,.12,.43);
  block(p,'pale',.17,1.96,lineZ,.25,.06,.15);
  fitJunctionFootprint(p);
}

function signalStem(p) {
  // The two official icons share a very slim rod and narrow two-light head.
  // No foundation slab or imaginary twelve-metre rail segment.
  slab(p,'steel',0,.06,0,.50,.12,.52,.07);
  for(const x of [-.16,.16])block(p,'rib',x,.07,0,.055,.14,.43);
  pipe(p,'silver',[-.06,.15,-.05],[-.06,2.19,-.05],.064,10);
  pipe(p,'rib',[-.06,.86,-.05],[-.06,.94,-.05],.092,10);
  block(p,'steel',0,2.47,.00,.37,.82,.26);
  block(p,'black',0,2.47,.145,.31,.71,.032);
  block(p,'rib',0,2.92,0,.39,.08,.30);
  block(p,'steel',0,2.04,.02,.27,.08,.32);
  for(const y of [2.66,2.27])torus(p,'rib',[0,y,.19],.157,.027);
}

function blockSignal(p) {
  signalStem(p);
  // Upper lens unlit; green lower lens, as in the isolated reference render.
  for(const [y,key] of [[2.66,'black'],[2.27,'signalGreen']]) {
    const g=new T.CylinderGeometry(.124,.124,.023,16).rotateX(Math.PI/2)
      .translate(0,y,.20);
    p.push({key,geometry:g});
  }
  for(const y of [2.27,2.66])block(p,'steel',.18,y,.03,.028,.10,.17);
}

function pathSignal(p) {
  signalStem(p);
  // Dark lower lens; amber route indication inside the narrow upper lens.
  for(const y of [2.27,2.66]) {
    const g=new T.CylinderGeometry(.123,.123,.023,16).rotateX(Math.PI/2)
      .translate(0,y,.20);
    p.push({key:'black',geometry:g});
  }
  strut(p,'amber',[-.075,2.64,.226],[0,2.72,.226],.040,.026);
  strut(p,'amber',[0,2.72,.226],[.075,2.64,.226],.040,.026);
  for(const y of [2.27,2.66])block(p,'steel',.18,y,.03,.028,.10,.17);
}

export const logisticsBatch3Forms={
  conveyorMonitor:entry('Monitor de flujo de cinta','Conveyor Throughput Monitor',
    'Build_ConveyorMonitor_C',[1.4,2,1],
    'Dos cabezales independientes, pantalla frontal y lector transversal',
    'SCIM registra 1,4 × 2 × 1 m. El icono tiene un contador frontal bajo y un lector transversal elevado, separados por haces ópticos, sin barras físicas que los unan. Se conserva el vacío intermedio y no se añaden texturas ni cifras ficticias. Clase Build_ConveyorMonitor_C.',
    conveyorMonitor,'Conveyor_Throughput_Monitor','Conveyor+Throughput+Monitor'),
  pipelineJunctionT:entry('Unión de tubería en T','Pipeline T-Junction',
    'Build_PipelineJunction_T_C',[3,4,2],
    'Conducto naranja en T, tres tapas circulares y pernos en las bridas',
    'Envolvente 3 × 4 × 2 m según Satisfactory Wiki; Satisfactory Calculator presenta otra huella (2 × 2 × 1 m). Se conserva el tubo naranja con tres tapas exteriores sólidas y pernos, según el render de construcción. Clase Build_PipelineJunction_T_C.',
    pipeJunctionT,'Pipeline_Junction','Pipeline+T-Junction'),
  hypertubeJunction:entry('Cruce de hipertubo','Hypertube Junction',
    'Build_HyperTubeJunction_C',[5,5,2],
    'Tres brazos tubulares abiertos en Y sobre una carcasa central naranja',
    'Envolvente 5 × 5 × 2 m según Satisfactory Calculator; tres rutas bidireccionales, sin un poste de soporte bajo el cruce. Los tres extremos quedan abiertos. Clase Build_HyperTubeJunction_C.',
    tubeJunction,'Hypertube_Junction','Hypertube+Junction'),
  hypertubeBranch:entry('Bifurcación de hipertubo','Hypertube Branch',
    'Build_HypertubeTJunction_C',[5,5,2],
    'Conducto principal recto con ramal curvado hacia un costado',
    'Envolvente 5 × 5 × 2 m según Satisfactory Calculator. A diferencia del cruce libre, conserva una trayectoria principal y una salida lateral. Clase Build_HypertubeTJunction_C.',
    tubeBranch,'Hypertube_Junction','Hypertube+Branch'),
  railroadBlockSignal:entry('Señal ferroviaria de bloqueo','Block Signal',
    'Build_RailroadBlockSignal_C',null,
    'Varilla metálica fina y pequeño cabezal negro de dos luces, verde abajo',
    'Medidas del cuerpo todavía no verificadas: la ficha SCIM declara 3 × 12 × 1 m, que no se toma como tamaño físico del poste. La referencia muestra un asta estrecha, indicador superior apagado e inferior verde. Cotas del modelo aproximadas. Clase Build_RailroadBlockSignal_C.',
    blockSignal,'Train_Signals','Block+Signal'),
  railroadPathSignal:entry('Señal ferroviaria de ruta','Path Signal',
    'Build_RailroadPathSignal_C',null,
    'Varilla metálica fina y cabezal vertical con indicación ámbar superior',
    'Medidas del cuerpo todavía no verificadas: la ficha SCIM declara 3 × 12 × 1 m, que no se traduce a tamaño del poste. Mismo perfil estrecho que Block Signal, con ruta ámbar arriba y lente inferior apagada. Clase Build_RailroadPathSignal_C.',
    pathSignal,'Train_Signals','Path+Signal'),
};

// The official page does not resolve physical post dimensions. Unlike a
// variable-length conveyor, these references have genuinely unknown axes.
for(const id of ['railroadBlockSignal','railroadPathSignal'])
  logisticsBatch3Forms[id].dimensionsNote=
    'Sin cota física independiente verificada. «≈» corresponde solamente al tamaño de la geometría simplificada, no a las medidas de colocación del juego.';

export function makeConveyorMonitor(parts){ conveyorMonitor(parts); }
export function makePipelineJunctionT(parts){ pipeJunctionT(parts); }
export function makeHypertubeJunction(parts){ tubeJunction(parts); }
export function makeHypertubeBranch(parts){ tubeBranch(parts); }
export function makeRailroadBlockSignal(parts){ blockSignal(parts); }
export function makeRailroadPathSignal(parts){ pathSignal(parts); }
