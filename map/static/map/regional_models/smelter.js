// Source: model-language-pilot/pilot.js, original detailed study.
import { pilotBox as box, pilotCylinder as cylinder, pilotChamfer as chamfer, pilotMouth as mouth } from './primitives.js';

export function make(parts) {
box(parts,0,.23,0,3.8,.46,7.8);for(const x of [-1.85,1.85])for(const z of [-2.7,2.7])box(parts,x,.28,z,.65,.55,1.1,'trim');
chamfer(parts,0,2.05,1.5,3.1,3.3,3.5,'smelter');box(parts,0,1.4,1.5,2.8,1.9,3.6,'frame');mouth(parts,0,1.65,3.36,1.65,1.9);
chamfer(parts,0,4.65,-1.35,2.9,7.5,3.0,'frame');chamfer(parts,0,7.84,-1.35,2.94,1.1,3.04,'smelter');box(parts,0,4.6,-2.88,.62,6.3,.12,'dark');box(parts,.95,4.4,-2.9,.25,4.3,.12,'trim');box(parts,1.46,6.25,-1.35,.1,2,1.4,'smelter');
mouth(parts,0,1.6,-2.97,1.65,1.85,true);cylinder(parts,0,8.46,-1.35,.7,.2,'dark',10);
for(const x of [-1.65,1.65]){box(parts,x,2.05,-.15,.5,2.0,2,'frame');cylinder(parts,x,3.4,-.4,.22,2.3);box(parts,x,4.4,-.9,.4,.35,1.3,'trim');}
box(parts,0,3.7,1.6,2.5,.2,2.8,'frame');box(parts,1.63,3,1.4,.12,1.5,1.8,'smelter');
}
