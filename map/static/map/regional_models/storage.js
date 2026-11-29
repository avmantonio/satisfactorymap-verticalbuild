// Source: model-language-pilot/pilot.js, original detailed study.
import { pilotBox as box, pilotCylinder as cylinder, pilotChamfer as chamfer, pilotMouth as mouth } from './primitives.js';

export function make(parts) {
box(parts,0,1.7,0,4.1,3.2,9.6,'frame');box(parts,0,3.45,0,4.35,.28,10,'trim');
for(const x of [-2.1,2.1]){box(parts,x,2.85,0,.16,.48,9.8,'logistics');box(parts,x,.5,0,.17,.35,9.8,'trim');for(const z of [-4.65,-1.6,1.6,4.65])box(parts,x,1.85,z,.25,3.5,.2,'trim');for(const z of [-3.1,0,3.1])box(parts,x*1.025,1.75,z,.08,1.8,2.5,'dark');}
for(const z of [-4.9,4.9]){mouth(parts,0,1.5,z,1.9,2,z<0);for(const x of [-1.95,1.95])box(parts,x,1.8,z,.25,3.5,.25,'trim');}
}
