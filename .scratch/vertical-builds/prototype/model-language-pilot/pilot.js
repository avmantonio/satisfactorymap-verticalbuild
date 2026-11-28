// Throwaway visual study for tickets 87–90. No spatial/session dependencies.
import * as T from '/vendor/three.module.min.js';
import {OrbitControls} from '/vendor/OrbitControls.js';
const $=id=>document.getElementById(id);
const scene=new T.Scene();scene.background=new T.Color('#182127');
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
$('stage').prepend(renderer.domElement);
const camera=new T.PerspectiveCamera(40,1,.1,500);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.93;
scene.add(new T.HemisphereLight(0xd6e9ff,0x69705d,2.5));const sun=new T.DirectionalLight(0xffead0,3);sun.position.set(-14,28,12);scene.add(sun);
const fill=new T.DirectionalLight(0xb5d8ff,1.4);fill.position.set(20,10,-15);scene.add(fill);
const palette={frame:'#49565c',dark:'#17242b',trim:'#9ca9aa',smelter:'#c9844b',constructor:'#d4bd6c',logistics:'#6e9d9a',concrete:'#92968c',smooth:'#d0d4ca',metal:'#627983',glass:'#9fcbd4'};
const mats={};Object.entries(palette).forEach(([k,v])=>{mats[k]=new T.MeshStandardMaterial({color:v,roughness:k==='smooth'?.28:k==='metal'?.4:.72,metalness:k==='metal'||k==='trim'?.45:.15,transparent:k==='glass',opacity:k==='glass'?.24:1,depthWrite:k!=='glass',side:k==='glass'?T.DoubleSide:T.FrontSide});});
const root=new T.Group();scene.add(root);let groups={};
function mesh(g,geo,x,y,z,material){const m=new T.Mesh(geo,mats[material]);m.position.set(x,y,z);m.userData.materialKey=material;g.add(m);return m;}
function box(g,x,y,z,w,h,d,m='frame'){return mesh(g,new T.BoxGeometry(w,h,d),x,y,z,m);}
function cylinder(g,x,y,z,r,h,m='trim',sides=8){return mesh(g,new T.CylinderGeometry(r,r,h,sides),x,y,z,m);}
function chamfer(g,x,y,z,w,h,d,m){const c=Math.min(w,d)*.15;const s=new T.Shape();s.moveTo(-w/2+c,-d/2);s.lineTo(w/2-c,-d/2);s.lineTo(w/2,-d/2+c);s.lineTo(w/2,d/2-c);s.lineTo(w/2-c,d/2);s.lineTo(-w/2+c,d/2);s.lineTo(-w/2,d/2-c);s.lineTo(-w/2,-d/2+c);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);return mesh(g,geo,x,y-h/2,z,m);}
function mouth(g,x,y,z,w,h,reverse=false,color='trim'){const sign=reverse?-1:1;box(g,x,y,z-sign*.08,w,h,.16,'dark');box(g,x-w/2,y,z,.16,h+.25,.32,color);box(g,x+w/2,y,z,.16,h+.25,.32,color);box(g,x,y+h/2,z,w,.16,.32,color);box(g,x,y-h/2,z,w,.16,.32,color);}
function make(id){const g=new T.Group();g.name=id;groups[id]=g;root.add(g);return g;}
const s=make('smelter');
box(s,0,.23,0,3.8,.46,7.8);for(const x of [-1.85,1.85])for(const z of [-2.7,2.7])box(s,x,.28,z,.65,.55,1.1,'trim');
chamfer(s,0,2.05,1.5,3.1,3.3,3.5,'smelter');box(s,0,1.4,1.5,2.8,1.9,3.6,'frame');mouth(s,0,1.65,3.36,1.65,1.9);
chamfer(s,0,4.65,-1.35,2.9,7.5,3.0,'frame');chamfer(s,0,7.84,-1.35,2.94,1.1,3.04,'smelter');box(s,0,4.6,-2.88,.62,6.3,.12,'dark');box(s,.95,4.4,-2.9,.25,4.3,.12,'trim');box(s,1.46,6.25,-1.35,.1,2,1.4,'smelter');
mouth(s,0,1.6,-2.97,1.65,1.85,true);cylinder(s,0,8.46,-1.35,.7,.2,'dark',10);
for(const x of [-1.65,1.65]){box(s,x,2.05,-.15,.5,2.0,2,'frame');cylinder(s,x,3.4,-.4,.22,2.3);box(s,x,4.4,-.9,.4,.35,1.3,'trim');}
box(s,0,3.7,1.6,2.5,.2,2.8,'frame');box(s,1.63,3,1.4,.12,1.5,1.8,'smelter');
const c=make('constructor');
box(c,0,.2,0,6.4,.4,7.2);for(const x of [-3,3])for(const z of [-2.8,2.8])box(c,x,.4,z,.7,.8,1.2,'trim');
chamfer(c,0,1.65,0,2.8,2.6,5.6,'frame');mouth(c,0,1.5,2.87,1.7,1.8);mouth(c,0,1.5,-2.87,1.7,1.8,true);
for(const x of [-2.15,2.15])for(const z of [-1.9,1.9]){box(c,x,1.7,z,.95,2.3,1.1,'constructor');cylinder(c,x,4.2,z,.28,3.6);cylinder(c,x,2.95,z,.44,.45,'frame');}
chamfer(c,0,6.05,0,5.65,.65,5.6,'constructor');box(c,0,6.49,0,5.85,.23,6.4,'trim');
for(const x of [-2.4,2.4])box(c,x,6.67,0,.1,.17,6,'frame');
box(c,0,3.3,0,1.1,.8,1.8,'trim');for(const x of [-2.8,2.8]){box(c,x,2.15,.2,1.25,.45,2.5,'constructor');cylinder(c,x,2.65,.2,.28,.55,'frame');}
const storage=make('storage');box(storage,0,1.7,0,4.1,3.2,9.6,'frame');box(storage,0,3.45,0,4.35,.28,10,'trim');
for(const x of [-2.1,2.1]){box(storage,x,2.85,0,.16,.48,9.8,'logistics');box(storage,x,.5,0,.17,.35,9.8,'trim');for(const z of [-4.65,-1.6,1.6,4.65])box(storage,x,1.85,z,.25,3.5,.2,'trim');for(const z of [-3.1,0,3.1])box(storage,x*1.025,1.75,z,.08,1.8,2.5,'dark');}
for(const z of [-4.9,4.9]){mouth(storage,0,1.5,z,1.9,2,z<0);for(const x of [-1.95,1.95])box(storage,x,1.8,z,.25,3.5,.25,'trim');}
const belt=make('belt');
function ribbon(g,points,width=1.65){const pos=[],edges=[[],[]];for(let i=0;i<points.length;i++){const p=new T.Vector3(...points[i]);const prev=new T.Vector3(...points[Math.max(0,i-1)]);const next=new T.Vector3(...points[Math.min(points.length-1,i+1)]);const tangent=next.sub(prev).normalize();const across=new T.Vector3(-tangent.z,0,tangent.x).normalize();for(let j=0;j<2;j++)edges[j].push(p.clone().addScaledVector(across,(j?1:-1)*width/2));}
function strip(a,b,mat){const vertices=[];for(let i=0;i<a.length-1;i++){for(const p of [a[i],b[i],b[i+1],a[i],b[i+1],a[i+1]])vertices.push(...p.toArray());}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const m=new T.Mesh(geo,mats[mat]);m.material=m.material.clone();m.material.side=T.DoubleSide;m.userData.materialKey=mat;g.add(m);}
strip(edges[0],edges[1],'dark');for(let j=0;j<2;j++){strip(edges[j],edges[j].map(p=>p.clone().add(new T.Vector3(0,-.24,0))),'logistics');for(let i=0;i<points.length-1;i++){const a=edges[j][i],b=edges[j][i+1];const rail=box(g,...a.clone().add(b).multiplyScalar(.5).add(new T.Vector3(0,.08,0)).toArray(),.13,.16,a.distanceTo(b),'logistics');rail.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),b.clone().sub(a).normalize());}}
}
const path=[];for(let i=0;i<=12;i++){const a=i/12*Math.PI/2;path.push([4*Math.cos(a),.7,4*Math.sin(a)]);}path.push([-2,.7,4],[-4,1.5,4],[-6,2.5,4],[-8,3.5,4]);ribbon(belt,path);
for(const i of [0,6,12,16]){const [x,y,z]=path[i];box(belt,x,(y-.1)/2,z,.25,y-.1,.4,'trim');box(belt,x,.1,z,1.7,.2,.8,'frame');}
const lift=make('lift');
for(const x of [-.5,.5])box(lift,x,4.8,0,.18,7.5,.3,'trim');box(lift,0,4.8,-.3,.8,7.5,.22,'frame');
function head(y,angle){const g=new T.Group();lift.add(g);g.position.y=y;g.rotation.y=angle;chamfer(g,0,0,0,1.8,1.8,1.9,'logistics');box(g,0,0,1.12,1.4,1.3,.4,'frame');mouth(g,0,0,1.38,1.15,1.15);box(g,0,.65,-.88,1.1,.15,.2,'trim');}
head(1,0);head(8.6,Math.PI/2);
const materials=make('materials');
for(let i=0;i<3;i++){const material=['concrete','metal','smooth'][i];box(materials,(i-1)*8,.25,0,8,.5,8,material);box(materials,(i-1)*8,5.9,-8,8,.2,4,material);box(materials,(i-1)*8,2.9,-9.9,8,5.8,.2,material);}
for(const x of [-11.8,-4,4,11.8]){box(materials,x,3.4,3.7,.18,6.3,.18,'metal');}box(materials,0,5.95,3.7,24,.2,.18,'metal');box(materials,0,.6,3.7,24,.18,.18,'metal');for(let i=0;i<3;i++)box(materials,(i-1)*8,3.25,3.7,7.7,5.1,.07,'glass');
// Preserve the first study for an actual visual A/B comparison.
const originalGroups={...groups};groups={};
function flatMouth(g,x,y,z,w,h,reverse=false){box(g,x,y,z,w+.25,h+.25,.12,'trim');box(g,x,y,z+(reverse?-.08:.08),w,h,.04,'dark');}
const rs=make('smelter');
box(rs,0,.23,0,3.8,.46,7.8);box(rs,0,2.05,1.5,3.1,3.3,3.5,'smelter');
box(rs,0,4.65,-1.35,2.9,7.5,3,'frame');box(rs,0,7.84,-1.35,2.94,1.1,3.04,'smelter');
box(rs,0,4.65,-2.88,.62,5.8,.05,'dark');flatMouth(rs,0,1.65,3.36,1.65,1.9);flatMouth(rs,0,1.6,-2.97,1.65,1.85,true);
for(const x of [-1.65,1.65])box(rs,x,2.05,-.15,.5,2,2,'frame');box(rs,0,3.74,1.5,2.8,.12,3,'frame');
const rc=make('constructor');box(rc,0,.2,0,6.4,.4,7.2);box(rc,0,1.65,0,2.8,2.6,5.6,'frame');
flatMouth(rc,0,1.5,2.87,1.7,1.8);flatMouth(rc,0,1.5,-2.87,1.7,1.8,true);
for(const x of [-2.15,2.15])for(const z of [-1.9,1.9]){box(rc,x,1.7,z,.95,2.3,1.1,'constructor');cylinder(rc,x,4.2,z,.28,3.6,'trim',4);}
box(rc,0,6.05,0,5.65,.65,5.6,'constructor');box(rc,0,6.49,0,5.85,.23,6.4,'trim');
for(const x of [-2.8,2.8])box(rc,x,2.15,.2,1.25,.45,2.5,'constructor');
const rt=make('storage');box(rt,0,1.7,0,4.1,3.2,9.6,'frame');box(rt,0,3.45,0,4.35,.28,10,'logistics');
for(const x of [-2.1,2.1]){box(rt,x,1.85,-4.65,.2,3.5,.2,'trim');box(rt,x,1.85,4.65,.2,3.5,.2,'trim');box(rt,x,1.75,0,.06,1.8,8.5,'dark');}
flatMouth(rt,0,1.5,4.9,1.9,2);flatMouth(rt,0,1.5,-4.9,1.9,2,true);
const rb=make('belt');
// Continuous strips replace dozens of separate rail boxes; fewer curve samples.
const lowPath=[];for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;lowPath.push(new T.Vector3(4*Math.cos(a),.7,4*Math.sin(a)));}lowPath.push(new T.Vector3(-2,.7,4),new T.Vector3(-4,1.5,4),new T.Vector3(-8,3.5,4));
const left=[],right=[];lowPath.forEach((p,i)=>{const d=lowPath[Math.min(i+1,lowPath.length-1)].clone().sub(lowPath[Math.max(0,i-1)]).normalize();const n=new T.Vector3(-d.z,0,d.x).normalize();left.push(p.clone().addScaledVector(n,-.825));right.push(p.clone().addScaledVector(n,.825));});
function flatStrip(a,b,key){const p=[];for(let i=0;i<a.length-1;i++)for(const v of [a[i],b[i],b[i+1],a[i],b[i+1],a[i+1]])p.push(...v.toArray());const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.computeVertexNormals();const m=mesh(rb,geo,0,0,0,key);m.material=m.material.clone();m.material.side=T.DoubleSide;}
flatStrip(left,right,'dark');for(const edge of [left,right]){flatStrip(edge,edge.map(p=>p.clone().add(new T.Vector3(0,-.24,0))),'logistics');const inner=edge.map((p,i)=>p.clone().lerp(lowPath[i],.12).add(new T.Vector3(0,.08,0)));flatStrip(edge.map(p=>p.clone().add(new T.Vector3(0,.08,0))),inner,'logistics');}
for(const i of [0,6,9]){const p=lowPath[i];box(rb,p.x,(p.y-.1)/2,p.z,.25,p.y-.1,.4,'trim');}
const rl=make('lift');for(const x of [-.5,.5])box(rl,x,4.8,0,.18,7.5,.3,'trim');box(rl,0,4.8,-.3,.8,7.5,.22,'frame');
for(const [y,angle]of [[1,0],[8.6,Math.PI/2]]){const g=new T.Group();rl.add(g);g.position.y=y;g.rotation.y=angle;box(g,0,0,0,1.8,1.8,1.9,'logistics');flatMouth(g,0,0,1.02,1.15,1.15);}
groups.materials=originalGroups.materials.clone();root.add(groups.materials);
const variants={original:originalGroups,reduced:{...groups}};
let stress=null,stressStats=null;const batchCache=new Map();
// Prototype-only batching by machine family and material. Production has its own
// instance path; this experiment does not exercise membership or extraction.
function packed(id){const cacheKey=$('detail').value+id;if(batchCache.has(cacheKey))return batchCache.get(cacheKey);const source=groups[id];source.position.set(0,0,0);source.updateMatrixWorld(true);const arrays=new Map();source.traverse(o=>{if(!o.isMesh)return;const key=o.userData.materialKey;const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld);if(!arrays.has(key))arrays.set(key,{p:[],n:[]});const out=arrays.get(key);out.p.push(...geo.attributes.position.array);out.n.push(...geo.attributes.normal.array);geo.dispose();});const packedParts=[];arrays.forEach((v,key)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(v.n,3));packedParts.push({geo,key});});batchCache.set(cacheKey,packedParts);return packedParts;}
function clearStress(){if(stress){scene.remove(stress);stress.traverse(o=>{if(o.isInstancedMesh)o.dispose();});stress=null;}stressStats=null;}
function buildStress(count){stress=new T.Group();scene.add(stress);const families=chosen==='smelter'||chosen==='constructor'?[chosen]:['smelter','constructor'];const columns=Math.ceil(Math.sqrt(count));stressStats={parts:0,triangles:0,vertices:0};families.forEach((id,familyIndex)=>{const indices=[];for(let i=familyIndex;i<count;i+=families.length)indices.push(i);packed(id).forEach(({geo,key})=>{const m=new T.InstancedMesh(geo,mats[key],indices.length);indices.forEach((i,j)=>{m.setMatrixAt(j,new T.Matrix4().makeTranslation((i%columns-(columns-1)/2)*10,0,(Math.floor(i/columns)-(Math.ceil(count/columns)-1)/2)*12));});m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();m.userData.materialKey=key;stress.add(m);stressStats.parts++;stressStats.triangles+=geo.attributes.position.count/3*indices.length;stressStats.vertices+=geo.attributes.position.count*indices.length;});});}
const grid=new T.GridHelper(100,50,0x405962,0x2b3c44);grid.position.y=-.03;scene.add(grid);
const placement={smelter:[-8,.5,0],constructor:[0,.5,0],storage:[8,.5,-.5],belt:[3,0,10],lift:[-14,0,0],materials:[0,0,0]};
const info={
all:['Escena de conjunto','Una muestra pequeña para comparar formas, recorridos y acabados. Las cintas y el elevador se exponen como piezas de estudio; su proximidad no afirma conexiones.','Foundations',null,'Compara la fundición alta con el constructor abierto. Gira al reverso y prueba el color neutro.'],
smelter:['Fundición','Cuerpo alto posterior, carcasa baja escalonada, bocas y grandes volúmenes laterales. Se omiten aletas, tornillos y tubos finos.','File:Smelter.png','Smelter.png','Comprueba la relación entre el cuerpo alto y la carcasa inferior. Contrasta también el reverso con Starting Smelters.'],
constructor:['Constructor','Plataforma superior profunda, cuatro soportes y cuerpo inferior compacto. El centro permanece abierto.','File:Constructor.png','Constructor.png','Comprueba plataforma, columnas y huecos. El modelo es estático y las proporciones son estimaciones visuales.'],
storage:['Contenedor','Contenedor normal alargado, marco estructural y una boca en cada extremo. Paneles laterales simplificados.','File:Storage_Container.png','Storage_Container.png','Comprueba longitud, marco y aberturas. No representa la variante industrial.'],
belt:['Cintas: curva y pendiente','Superficie con espesor, dos bordes y apoyos simples. Curva segmentada y tramo que sube.','File:Conveyor_Belts_screenshot.png',null,'Comprueba la continuidad de los bordes y la lectura del desnivel. Ruta sintética, sin objetos ni animación.'],
lift:['Elevador de cintas','Cabezal inferior, cabezal superior girado y mecanismo vertical estrecho. Altura ilustrativa.','File:Conveyor_Lift_Mk.1.png','Conveyor_Lift_Mk.1.png','Comprueba los cabezales desde ambos lados. No se deducen flujo ni conexiones del aspecto del modelo.'],
materials:['Pisos, paredes y vidrio','Tres acabados de prueba: concreto, metal y superficie lisa. Un segundo nivel y vidrio con marcos sencillos.','Walls',null,'Comprueba espesores, transparencia y separación de niveles. Las propiedades de los materiales aún están por evaluar.']};
let chosen='all',view='perspective';
function framing(){controls.enableDamping=false;controls.update();const bounds=new T.Box3();if(stress)bounds.expandByObject(stress);else Object.entries(groups).forEach(([id,g])=>{if(g.visible)bounds.expandByObject(g);});const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());const radius=size.length()/2;const distance=radius/Math.sin(T.MathUtils.degToRad(camera.fov/2))*1.05/Math.min(1,camera.aspect);const dir={perspective:[1,.75,1.25],front:[0,.12,1],back:[0,.12,-1],top:[0,1,.001]}[view];camera.position.copy(center).addScaledVector(new T.Vector3(...dir).normalize(),distance);camera.near=.1;camera.far=Math.max(500,distance*5);camera.updateProjectionMatrix();controls.target.copy(center);controls.update();controls.enableDamping=true;}
function stats(){let triangles=0,vertices=0,parts=0;Object.values(groups).forEach(g=>{if(g.visible)g.traverse(o=>{if(o.isMesh){parts++;vertices+=o.geometry.attributes.position.count;triangles+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;}});});if(stressStats)({triangles,vertices,parts}=stressStats);$('stats').textContent=`${parts} ${stress?'lotes':'piezas'} · ${triangles.toLocaleString('es')} triángulos · ${vertices.toLocaleString('es')} ${stress?'vértices procesados (geometría compartida)':'vértices de búfer'}`;}
function select(){clearStress();root.children.forEach(g=>g.visible=false);groups=variants[$('detail').value];chosen=$('model').value;const quantity=Number($('quantity').value);for(const [id,g]of Object.entries(groups)){g.visible=quantity===1&&(chosen==='all'?(id!=='materials'||$('context').checked):id===chosen);g.position.set(...(chosen==='all'?placement[id]:[0,0,0]));}if(quantity>1)buildStress(quantity);$('wire').disabled=quantity>1;if(quantity>1)$('wire').checked=false;appearance();const [title,desc,source,img,compare]=info[chosen];$('name').textContent=quantity>1?`${quantity.toLocaleString('es')} máquinas`:title;$('description').textContent=quantity>1?'Repetición sintética de fundición y constructor, o del tipo seleccionado. Sin vidrio, contexto ni aristas; geometría agrupada por material y repetida con instancias.':desc;$('compare').textContent=compare;$('source').href=`https://satisfactory.wiki.gg/wiki/${source}`;$('reference').hidden=!img||quantity>1;if(img)$('reference').src=`https://satisfactory.wiki.gg/images/${img}`;frameSamples.length=0;cpuSamples.length=0;warmup=30;stats();framing();}
function appearance(){const neutral=$('neutral').checked,wire=$('wire').checked;Object.values(groups).forEach(g=>g.traverse(o=>{if(o.isMesh){const key=o.userData.materialKey;o.material.color.set(neutral?(key==='dark'?'#253037':key==='glass'?'#adbdbf':'#a6aca6'):palette[key]);if(wire&&!o.userData.edges){const edges=new T.LineSegments(new T.EdgesGeometry(o.geometry,30),new T.LineBasicMaterial({color:0x17232a,transparent:true,opacity:.7}));o.add(edges);o.userData.edges=edges;}if(o.userData.edges)o.userData.edges.visible=wire;}}));}
let frameSamples=[],cpuSamples=[],lastFrame=0,lastReport=0,warmup=30;
$('model').onchange=select;$('context').onchange=select;$('detail').onchange=select;$('quantity').onchange=select;$('neutral').onchange=appearance;$('wire').onchange=appearance;document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;framing();});
const resize=()=>{const r=$('stage').getBoundingClientRect();renderer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();};new ResizeObserver(resize).observe($('stage'));resize();select();
renderer.setAnimationLoop(now=>{
  const dt=lastFrame?now-lastFrame:0;lastFrame=now;
  const start=performance.now();controls.update();renderer.render(scene,camera);
  const cpu=performance.now()-start;
  if(document.hidden){frameSamples.length=0;cpuSamples.length=0;warmup=30;}
  else if(warmup)warmup--;
  else{frameSamples.push(dt);cpuSamples.push(cpu);if(frameSamples.length>120){frameSamples.shift();cpuSamples.shift();}}
  if(now-lastReport<500)return;
  lastReport=now;
  const sorted=[...frameSamples].sort((a,b)=>a-b);
  const median=sorted[Math.floor(sorted.length/2)]||0;
  const p95=sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]||0;
  const cpuMean=cpuSamples.reduce((a,b)=>a+b,0)/(cpuSamples.length||1);
  const metrics={variant:$('detail').value,quantity:Number($('quantity').value),selected:chosen,drawCalls:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,frameMedianMs:median,frameP95Ms:p95,cpuSubmissionMs:cpuMean,samples:frameSamples.length,timingValid:!document.hidden&&frameSamples.length>=60,pixelRatio:renderer.getPixelRatio(),viewport:[renderer.domElement.width,renderer.domElement.height]};
  window.pilotMetrics=metrics;
  const timing=metrics.timingValid?`Cuadro mediana/p95: ${median.toFixed(1)} / ${p95.toFixed(1)} ms\nEnvío CPU: ${cpuMean.toFixed(2)} ms · ${metrics.samples} muestras`:document.hidden?'Restaura la ventana para medir tiempos.':'Recogiendo muestras de tiempo…';
  $('performance').style.whiteSpace='pre-line';
  $('performance').textContent=`${metrics.drawCalls} llamadas de dibujo · ${metrics.renderedTriangles.toLocaleString('es')} triángulos visibles\n${timing}\nMedida local orientativa; incluye espera del navegador y no mide tiempo GPU.`;
});
