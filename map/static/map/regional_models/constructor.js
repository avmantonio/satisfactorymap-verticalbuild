// Source: model-language-pilot/pilot.js, original detailed study.
import { pilotBox as box, pilotCylinder as cylinder, pilotChamfer as chamfer, pilotMouth as mouth } from './primitives.js';

export function make(parts) {
box(parts,0,.2,0,6.4,.4,7.2);for(const x of [-3,3])for(const z of [-2.8,2.8])box(parts,x,.4,z,.7,.8,1.2,'trim');
chamfer(parts,0,1.65,0,2.8,2.6,5.6,'frame');mouth(parts,0,1.5,2.87,1.7,1.8);mouth(parts,0,1.5,-2.87,1.7,1.8,true);
for(const x of [-2.15,2.15])for(const z of [-1.9,1.9]){box(parts,x,1.7,z,.95,2.3,1.1,'constructor');cylinder(parts,x,4.2,z,.28,3.6);cylinder(parts,x,2.95,z,.44,.45,'frame');}
chamfer(parts,0,6.05,0,5.65,.65,5.6,'constructor');box(parts,0,6.49,0,5.85,.23,6.4,'trim');
for(const x of [-2.4,2.4])box(parts,x,6.67,0,.1,.17,6,'frame');
box(parts,0,3.3,0,1.1,.8,1.8,'trim');for(const x of [-2.8,2.8]){box(parts,x,2.15,.2,1.25,.45,2.5,'constructor');cylinder(parts,x,2.65,.2,.28,.55,'frame');}
}
