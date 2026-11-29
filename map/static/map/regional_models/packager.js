// Source: verticalbuild-catalogo-3d/additional-forms.js.
import { cylinder, slab, port, strut, pipe, profile, flange } from './primitives.js';

function base(p,w,d) { slab(p,'edge',0,.28,0,w,.56,d,.3); }

export function make(p) {
  base(p,7.87,7.80);
  slab(p,'steel',0,2.18,.58,6.92,3.62,6.41,.57);
  slab(p,'orange',0,2.3,-.23,7.06,2.68,4.01,.42);
  profile(p,'edge',[[-2.64,1],[2.64,1],[2.64,4.85],[1.82,5.29],[-1.82,5.29],[-2.64,4.85]],3.66,1.53);
  port(p,0,1.42,3.71,2.22,1.65,1);
  flange(p,0,3.66,3.72,1.02,1);
  port(p,-1.83,1.44,-3.35,1.84,1.69,-1);
  flange(p,1.34,1.59,-3.48,.82,-1);
  cylinder(p,'steel',-1.03,8.10,-1.3,1.82,6.60,1.21);
  cylinder(p,'orange',-1.03,11.4,-1.3,1.95,.63);
  cylinder(p,'rib',-1.03,11.76,-1.3,1.76,.28);
  pipe(p,'rib',[-2.4,8.9,-.41],[-2.4,5.23,2.2],.44);
  strut(p,'orange',[1.5,4.14,.35],[.4,6.25,1.04],.81);
  strut(p,'orange',[.4,6.25,1.04],[-.22,7.9,-.27],.65);
  pipe(p,'silver',[1.25,5.32,2.75],[.6,5.32,3.15],.58);
}
