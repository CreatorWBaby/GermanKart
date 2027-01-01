// Alles, was im Hintergrund unterwegs ist: Züge, Autos, Leute, Tiere, Boote, Vögel, Seilbahnen und Fahnen.
// Die Wege stehen in einer Textur, und die Grafikkarte setzt jedes Fahrzeug selbst an seine Stelle. Der Prozessor hat damit keine Arbeit pro Bild.
import { wagenseiten, drehgestell, front, buegel, autoteile, busteile, lastteile } from './turm.js';
import { WEGE } from './hamburg.js';
import * as THREE from 'three';
import { G, Build, PAT, REAL, CLOCK, toon, detailed, setFine, fine } from './gfx.js';
import { sample, place, mod, clamp, inGap } from './track.js';

const PI = Math.PI, N = 512, W = 0xffffff, OFF = 0xf6f8fb, DARK = 0x2a2a38, STEEL = 0x9fb0c2, LIT = 0xffe08a, LAMP = 0xfff3b0, RED = 0xe22b26, BACK = 0xff4a3a, GOLD = 0xffc62e;
let GLASS = 0x35506b; // nachts leuchten die Fenster von Zügen und Bussen
export const ANIM = { none: 0, walk: 1, flap: 2, boat: 3, cow: 4, hang: 5, crane: 6 };

/* ---------- Wege ---------- */
export class Routes {
  constructor(w) { this.w = w; this.rows = []; this.open = []; }
  // pts: [x, y, z]. Gleichmäßig nach Länge verteilt, damit alle gleich schnell fahren
  add(pts, open = false) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !open, 'centripetal'); c.arcLengthDivisions = Math.max(400, pts.length * 6); const len = c.getLength(), P = [];
    for (let i = 0; i < N; i++) { const v = c.getPointAt(open ? i / (N - 1) : i / N); P.push([v.x, v.y, v.z]); } this.rows.push({ P, len, open }); return this.rows.length - 1;
  }
  texture() {
    const h = Math.max(1, this.rows.length), a = new Float32Array(N * h * 4); this.rows.forEach((r, j) => r.P.forEach((p, i) => a.set([...p, r.len], (j * N + i) * 4)));
    const t = new THREE.DataTexture(a, N, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
  }
}
// Statt einer festen Lage stehen in der Matrix jeder Kopie: Weg, Startstelle, Tempo, Abstand zur Mitte | Achsabstand, Bewegungsart, Größe, Zufall | Höhe, hin und her, Haltezeit, Kranhöhe
const HEAD = `uniform highp sampler2D uRoute;uniform float uGo;mat4 gRoute;float gAn,gPh,gTop;
vec3 rAt(float u,int r,bool op){float k=floor(u),f=u-k;int i=int(k),a=op?clamp(i,0,${N - 1}):i&${N - 1},b=op?clamp(i+1,0,${N - 1}):(i+1)&${N - 1};return mix(texelFetch(uRoute,ivec2(a,r),0).xyz,texelFetch(uRoute,ivec2(b,r),0).xyz,f);}
void setRoute(){
  mat4 D=instanceMatrix;int r=int(D[0].x+.5);float L=texelFetch(uRoute,ivec2(0,r),0).w,s=D[0].y+D[0].z*uGo,dir=D[0].z<0.?-1.:1.,sc=D[1].z;bool op=D[2].y>.5;gAn=D[1].y;gPh=D[1].w;
  if(D[2].z>0.)s+=D[0].z*D[2].z*sin(uGo/D[2].z);
  float n=op?${N - 1}.:${N}.;if(op){s=mod(s,2.*L);if(s>L){s=2.*L-s;dir=-1.;}}else s=mod(s,L);
  float u=s/L*n,b=D[1].x/L*n;vec3 A=rAt(u+b,r,op),B=rAt(u-b,r,op),P=(A+B)*.5,F=(A-B)*dir;if(gAn==1.||gAn==4.||gAn==6.)F.y=0.;F=dot(F,F)<1e-8?vec3(0.,0.,1.):normalize(F);vec3 X=normalize(cross(vec3(0.,1.,0.),F));if(gAn==6.){F=vec3(sin(gPh),0.,cos(gPh));X=vec3(F.z,0.,-F.x);}
  vec3 Y=cross(F,X);P+=X*D[0].w*(op?dir:1.);P.y+=D[2].x;
  if(gAn==3.){P.y+=sin(uGo*1.1+gPh)*.16;X=normalize(X+Y*sin(uGo*.9+gPh)*.035);Y=cross(F,X);}
  gTop=(D[2].w-P.y)/sc;gRoute=mat4(vec4(X*sc,0.),vec4(Y*sc,0.),vec4(F*sc,0.),vec4(P,1.));
}
#define instanceMatrix gRoute
`;
const MOVE = `#include <begin_vertex>
  if(gAn==1.){float g=sin(uGo*7.+gPh);if(transformed.y<.62)transformed.z+=sign(transformed.x)*g*(.62-transformed.y)*.75;else if(abs(transformed.x)>.27&&transformed.y<1.4)transformed.z-=sign(transformed.x)*g*(1.4-transformed.y)*.7;transformed.y+=abs(cos(uGo*7.+gPh))*.05;}
  else if(gAn==2.){float a=abs(transformed.x),g=smoothstep(-.4,.5,sin(uGo*.6+gPh*3.));transformed.y+=a*(sin(uGo*(8.+gPh*.4)+gPh)*.62*g+.12);}
  else if(gAn==4.){float g=sin(uGo*2.2+gPh);if(transformed.y<.8&&abs(transformed.x)>.1)transformed.z+=sign(transformed.x*transformed.z)*g*(.8-transformed.y)*.3;if(transformed.z>.95)transformed.y-=smoothstep(.95,1.5,transformed.z)*(.35+.35*sin(uGo*.5+gPh*2.));}
  else if(gAn==5.)transformed.x+=transformed.y*sin(uGo*1.6+gPh)*.05;
  else if(gAn==6.&&transformed.y>3.5)transformed.y=gTop;`;
function onRoute(m, tex, key) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r); s.uniforms.uRoute = { value: tex }; s.uniforms.uGo = CLOCK;
    s.vertexShader = s.vertexShader.replace('void main() {', HEAD + 'void main() {\nsetRoute();').replace('#include <begin_vertex>', MOVE).replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=mix(color.rgb,color.rgb*instanceColor.rgb,step(.995,min(color.r,min(color.g,color.b))));\n#endif');
  }; m.customProgramCacheKey = () => 'weg' + key; return m;
}

/* ---------- Bänder entlang eines Weges ---------- */
// prof: Querschnitt als Liste [seitlich, Höhe], gezeichnet zwischen je zwei aufeinanderfolgenden Punkten
function band(b, row, prof, color, { step = 2, when = null, kind = 0 } = {}) {
  const P = row.P, o = b.kind, M = row.open ? N - 1 : N; b.kind = kind; const at = i => { const p = P[(i + N) % N], a = P[row.open ? Math.max(0, i - 1) : (i - 1 + N) % N], c = P[row.open ? Math.min(N - 1, i + 1) : (i + 1) % N], x = c[0] - a[0], z = c[2] - a[2], l = Math.hypot(x, z) || 1; return prof.map(([d, h]) => [p[0] - z / l * d, p[1] + h, p[2] + x / l * d]); };
  for (let i = 0; i < M; i += step) { const j = Math.min(i + step, row.open ? N - 1 : N); if (when && !when(i, P[i])) continue; const A = at(i), B = at(j % N); for (let k = 0; k + 1 < prof.length; k++) b.quad(A[k], A[k + 1], B[k + 1], B[k], color); } b.kind = o;
}
const yawAt = (row, i) => { const a = row.P[(i - 2 + N) % N], c = row.P[(i + 2) % N]; return Math.atan2(c[0] - a[0], c[2] - a[2]); };

/* ---------- Fahrzeuge, Leute und Tiere. Reines Weiß nimmt die Farbe der Kopie an ---------- */
const wheels = (k, x, zs, r = .36) => { for (const z of zs) for (const e of [-1, 1]) { k.add(G.cyl(r, r, .26, 12), 0x23232b, e * x, r, z, 0, 0, PI / 2); k.add(G.cyl(r * .55, r * .55, .28, 8), STEEL, e * x, r, z, 0, 0, PI / 2); } };
export const MODELS = {
  auto: k => { k.as(PAT.gloss, () => { k.add(G.rbox(1.9, .72, 4.2, .3, 2), W, 0, .72, 0); k.add(G.rbox(1.62, .62, 2.1, .3, 2), W, 0, 1.28, -.2); }); k.add(G.rbox(1.66, .44, 1.75, .14, 1), GLASS, 0, 1.3, -.2); k.add(G.rbox(1.4, .44, 2.16, .14, 1), GLASS, 0, 1.3, -.2); for (const e of [-1, 1]) { k.add(G.ball(.17, 8, 6), LAMP, e * .64, .8, 2.02); k.add(G.ball(.15, 8, 6), BACK, e * .66, .82, -2.04); } wheels(k, .84, [-1.3, 1.3]); autoteile(k, { b: .95, v: 2.1, h: -2.1, y: 1.02, d: 1.59, tueren: [.75, -.2, -1], spiegel: .72, scheibe: [1.24, .92, -.25] }); },
  bulli: k => { k.as(PAT.gloss, () => { k.add(G.rbox(1.95, 1, 4.4, .34, 2), W, 0, .9, 0); k.add(G.rbox(1.85, .9, 4.2, .34, 2), OFF, 0, 1.65, 0); }); k.add(G.rbox(1.9, .46, 3.5, .1, 1), GLASS, 0, 1.68, -.05); k.add(G.rbox(1.5, .5, 4.24, .1, 1), GLASS, 0, 1.66, 0); for (const e of [-1, 1]) { k.add(G.ball(.19, 8, 6), LAMP, e * .62, .95, 2.14); k.add(G.ball(.14, 8, 6), BACK, e * .72, .95, -2.16); } wheels(k, .86, [-1.4, 1.4]); autoteile(k, { b: .98, v: 2.2, h: -2.2, y: 1.36, d: 2.1, tueren: [1.5, .55, -.6], spiegel: 1.6, scheibe: [1.6, 2.14, -.05], grill: 1.1 }); },
  bus: k => { k.as(PAT.gloss, () => k.add(G.rbox(2.5, 2.6, 10.4, .3, 2), W, 0, 1.85, 0)); k.add(G.rbox(2.54, .95, 9.6, .08, 1), GLASS, 0, 2.2, -.1); k.add(G.rbox(2.2, 1.3, 10.46, .1, 1), GLASS, 0, 2.05, 0); k.add(G.rbox(1.9, .3, 10.5, .06, 1), LIT, 0, 2.92, 0); k.add(G.rbox(2.3, .3, 8, .1, 1), OFF, 0, 3.2, -.4); for (const e of [-1, 1]) { k.add(G.ball(.18, 8, 6), LAMP, e * .92, .95, 5.14); k.add(G.ball(.16, 8, 6), BACK, e * .95, .95, -5.16); } wheels(k, 1.14, [-3.2, 3.3], .48); busteile(k); },
  laster: k => { k.as(PAT.gloss, () => { k.add(G.rbox(2.4, 2.3, 2.2, .26, 2), OFF, 0, 1.85, 4); k.add(G.rbox(2.5, 2.7, 7.6, .08, 1), W, 0, 2.35, -1.2); }); k.add(G.rbox(2.2, .95, .3, .08, 1), GLASS, 0, 2.3, 5); k.add(G.rbox(2.44, .8, 1, .06, 1), GLASS, 0, 2.3, 4.3); k.add(G.box(2.2, .3, 9.6), DARK, 0, .85, 0); for (const e of [-1, 1]) { k.add(G.ball(.18, 8, 6), LAMP, e * .85, 1.05, 5.1); k.add(G.ball(.14, 8, 6), BACK, e * 1, .95, -5); } wheels(k, 1.1, [-4, -2.9, 3.8], .5); lastteile(k); },
  // Triebwagen: Kopf vorn, Mittelwagen, Kopf hinten. Weiß ist die Farbe der Linie
  kopf: k => wagon(k, 1), mitte: k => wagon(k, 0), ende: k => wagon(k, -1),
  lok: k => { k.as(PAT.gloss, () => { k.add(G.rbox(2.8, 2.8, 13, .34, 2), W, 0, 2.35, 0); k.add(G.rbox(2.84, .36, 12.6, .1, 1), OFF, 0, 1.55, 0); }); for (const e of [-1, 1]) { k.add(G.rbox(2.2, .95, .24, .1, 1), GLASS, 0, 3, e * 6.46); k.add(G.rbox(2.86, .7, 1.1, .06, 1), GLASS, 0, 3, e * 5.2); for (const x of [-.95, .95]) k.add(G.ball(.18, 8, 6), e > 0 ? LAMP : BACK, x, 1.55, e * 6.5); k.add(G.cyl(.05, .05, 1.8, 5), DARK, 0, 4.4, e * 3.4, .7); k.add(G.box(1.7, .07, .14), DARK, 0, 5, e * 2.8); } for (let i = -2; i < 3; i++) k.add(G.box(2.9, .8, .5), 0x6b7280, 0, 2.6, i * 1.5); bogies(k, 4.2); buegel(k, 3.72, 3.4); buegel(k, 3.72, -3.4); for (const e of [-1, 1]) { front(k, e * 6.5, e, .95, 1.55); for (let i = -2; i < 3; i++) for (let j = 0; j < 6; j++) k.add(G.box(.04, .05, .46), DARK, e * 1.47, 2.3 + j * .11, i * 1.5); for (let i = 0; i < 3; i++) k.add(G.box(.12, .05, .6), 0x565d6b, e * 1.42, .55 + i * .3, 5.2); k.add(G.cyl(.03, .03, 1.4, 6), GOLD, e * 1.46, 1.9, 4.5); k.add(G.cyl(.03, .03, 1.4, 6), GOLD, e * 1.46, 1.9, 5.9); } for (let i = 0; i < 4; i++) k.as(PAT.blech, () => k.add(G.rbox(1.3, .34, 1.1, .06, 1), 0x8b94a3, 0, 3.84, -1.8 + i * 1.2)); },
  tragwagen: k => { k.add(G.box(2.5, .3, 13), 0x4a4f5c, 0, 1.05, 0); k.as(PAT.metal, () => { k.add(G.rbox(2.4, 2.5, 12, .08, 1), W, 0, 2.5, 0); for (let i = 0; i < 9; i++) k.add(G.box(2.46, 2.1, .14), 0xd9dde4, 0, 2.5, -5.2 + i * 1.3); }); bogies(k, 4.4); },
  kohle: k => { k.add(G.rbox(2.6, 1.9, 10.4, .2, 1), 0x7a4a38, 0, 2, 0); k.add(G.box(2.7, .2, 10.6), 0x8e5a44, 0, 2.95, 0); for (let i = -2; i < 3; i++) { k.add(G.box(2.68, 1.7, .2), 0x5e382a, 0, 2, i * 2.3); k.add(G.ball(1, 8, 5), 0x24242c, 0, 2.85, i * 1.95, 0, 0, 0, 1.15, .55, 1.15); } bogies(k, 3.3); },
  // Schwebebahn: hängt unter der Schiene, der Ursprung liegt auf Schienenhöhe
  schwebe: k => { k.as(PAT.gloss, () => { k.add(G.rbox(2.3, 2.5, 11, .4, 2), W, 0, -3.1, 0); k.add(G.rbox(2.34, .3, 10.6, .08, 1), OFF, 0, -3.95, 0); }); k.add(G.rbox(2.36, .95, 9.8, .08, 1), GLASS, 0, -2.75, 0); k.add(G.rbox(1.8, 1.2, 11.06, .1, 1), GLASS, 0, -2.8, 0); for (const e of [-1, 1]) { for (const x of [-.7, .7]) k.add(G.ball(.15, 8, 6), e > 0 ? LAMP : BACK, x, -3.9, e * 5.45); k.add(G.rbox(.3, 1.9, .9, .1, 1), DARK, .75, -1, e * 3.4); k.add(G.rbox(.5, .5, 2, .1, 1), DARK, .3, -.05, e * 3.4); for (const z of [-.6, .6]) k.add(G.cyl(.36, .36, .2, 12), STEEL, 0, .28, e * 3.4 + z, 0, 0, PI / 2); }k.at(0, -5.15, 0, 0, b => wagenseiten(b, 11, { b: 1.16, yf: 2.4, hf: .95, tueren: [-3, 0, 3], dach: 3.35, glas: GLASS, tuer: OFF, unter: 1.05 })); },
  gondel: k => { k.add(G.cyl(.05, .05, 2.4, 6), DARK, 0, -1.2, 0); k.add(G.rbox(.3, .3, .9, .08, 1), STEEL, 0, 0, 0); k.as(PAT.gloss, () => { k.add(G.rbox(1.9, .8, 2.3, .3, 2), W, 0, -4, 0); k.add(G.rbox(1.9, .35, 2.3, .16, 1), W, 0, -2.5, 0); }); k.add(G.rbox(1.76, 1.3, 2.16, .2, 1), 0x8fc4e6, 0, -3.2, 0); },
  boot: k => { k.as(PAT.gloss, () => { rumpf(k, 4.6, 16, -.9, 1.1, W); rumpf(k, 4.8, 16.4, 1.1, 1.45, OFF); k.add(G.rbox(3.5, 1.7, 7.4, .3, 2), OFF, 0, 2.1, -1.2); }); k.add(G.rbox(3.56, .75, 6.6, .06, 1), GLASS, 0, 2.3, -1.2); k.add(G.rbox(2.6, 1.3, 2.2, .24, 1), OFF, 0, 3.5, .6); k.add(G.rbox(2.66, .6, 1.7, .06, 1), GLASS, 0, 3.65, .7); k.add(G.cyl(.42, .5, 1.5, 12), RED, 0, 3.6, -2.6); k.add(G.cyl(.43, .43, .3, 12), OFF, 0, 4, -2.6); k.add(G.cyl(.05, .05, 2.6, 5), OFF, 0, 5, .4); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) k.add(G.tor(.3, .11, 6, 12), 0xff6a2a, e * 2.24, .7, -4 + i * 2, 0, PI / 2); },
  segel: k => { k.as(PAT.gloss, () => { rumpf(k, 2.3, 8, -.5, .7, OFF); rumpf(k, 2.4, 8.2, .7, .86, 0xc78a4e); }); k.add(G.cyl(.06, .08, 8, 6), 0xc78a4e, 0, 4.4, .6); k.add(G.cyl(.05, .05, 3.4, 5), 0xc78a4e, 0, 1.3, -1, PI / 2); for (const s of [1, -1]) { const T3 = (a, b, c, col) => s > 0 ? k.tri(a, b, c, col) : k.tri(a, c, b, col); T3([.02 * s, 1.5, .5], [.02 * s, 8.2, .55], [.02 * s + .5, 1.5, -2.6], W); T3([.02 * s, 1.4, .8], [.35, 1.2, 3.8], [.02 * s, 7.4, .7], OFF); } },
  moewe: k => { k.add(G.ball(.3, 8, 6), OFF, 0, 0, 0, 0, 0, 0, .75, .7, 1.75); k.add(G.ball(.17, 8, 6), OFF, 0, .1, .55); k.add(G.cone(.07, .28, 5), 0xff9a2e, 0, .08, .8, PI / 2); for (const e of [-1, 1]) for (const f of [1, -1]) { const q = (a, b, c, col) => e * f > 0 ? k.tri(a, b, c, col) : k.tri(a, c, b, col); q([0, .05, .3], [e * .9, .12, .24], [0, .05, -.3], W); q([e * .9, .12, .24], [e * .85, .12, -.2], [0, .05, -.3], W); q([e * .9, .12, .24], [e * 1.7, .1, -.2], [e * .85, .12, -.2], 0x4a4f5c); } for (const f of [1, -1]) f > 0 ? k.tri([-.16, 0, -.8], [.16, 0, -.8], [0, 0, -.35], OFF) : k.tri([-.16, 0, -.8], [0, 0, -.35], [.16, 0, -.8], OFF); },
  flieger: k => { k.as(PAT.gloss, () => { k.add(G.caps(1.6, 17, 16), OFF, 0, 0, 0, PI / 2); k.add(G.rbox(26, .3, 3, .14, 1), OFF, 0, -.5, -.5); k.add(G.rbox(9, .24, 1.8, .1, 1), OFF, 0, .7, -9); k.add(G.rbox(.3, 4.2, 2.6, .12, 1), W, 0, 2.8, -9); for (const e of [-1, 1]) { k.add(G.caps(.7, 1.8, 10), W, e * 5, -1.4, .6, PI / 2); k.add(G.ball(.24, 8, 6), e > 0 ? BACK : 0x3dff8a, e * 13, -.4, -.5); } }); for (const e of [-1, 1]) k.add(G.box(.1, .5, 13), GLASS, e * 1.56, .3, .4); k.add(G.rbox(1.9, .6, 1.2, .2, 1), GLASS, 0, .75, 9.1, .35); },
  kuh: k => { k.add(G.rbox(.9, .95, 1.9, .34, 2), OFF, 0, 1.25, 0); for (const [x, y, z, s] of [[.4, 1.4, .3, .36], [-.42, 1.25, -.4, .42], [.38, 1.1, -.6, .3], [-.36, 1.5, .5, .28]]) k.add(G.ball(s, 9, 7), W, x, y, z, 0, 0, 0, .5, 1, 1); for (const x of [-.28, .28]) for (const z of [-.68, .68]) k.add(G.cyl(.12, .1, .85, 7), OFF, x, .42, z); k.add(G.rbox(.52, .52, .8, .2, 2), OFF, 0, 1.6, 1.35); k.add(G.rbox(.46, .32, .3, .13, 1), 0xf2b3a0, 0, 1.46, 1.75); for (const e of [-1, 1]) { k.add(G.ball(.06, 6, 5), DARK, e * .25, 1.7, 1.55); k.add(G.ball(.15, 7, 5), W, e * .38, 1.78, 1.2, 0, 0, e * .4, 1.5, .6, .5); k.add(G.cone(.05, .22, 6), 0xd9c79a, e * .18, 1.95, 1.25, 0, 0, -e * .4); } k.add(G.ball(.24, 8, 6), 0xf2b3a0, 0, .78, -.45, 0, 0, 0, 1, .6, 1); k.add(G.caps(.03, .8, 5), OFF, 0, 1.2, -1, .12); k.add(G.cyl(.09, .12, .16, 8), GOLD, 0, 1.2, 1.2); },
  schaf: k => { for (const [x, y, z, s] of [[0, .85, 0, .5], [.2, .95, .35, .36], [-.2, .92, -.35, .38], [-.2, .9, .3, .36], [.2, .92, -.3, .36], [0, 1.1, 0, .38]]) k.add(G.ball(s, 9, 7), OFF, x, y, z); for (const x of [-.2, .2]) for (const z of [-.35, .35]) k.add(G.cyl(.06, .05, .6, 6), DARK, x, .3, z); k.add(G.ball(.22, 9, 7), DARK, 0, 1.05, .98, .3, 0, 0, .8, .9, 1.25); for (const e of [-1, 1]) k.add(G.ball(.1, 6, 5), DARK, e * .24, 1.12, .9, 0, 0, e * .5, 1.5, .5, .6); },
  // Wildschwein mit Rüssel, Hauern und Borstenkamm
  eber: k => { k.add(G.caps(.42, .75, 9), W, 0, .78, 0, PI / 2); k.add(G.ball(.46, 10, 8), W, 0, .88, .4); k.add(G.cone(.3, .8, 9), W, 0, .78, 1, PI / 2); k.add(G.cyl(.13, .13, .12, 9), 0xc98a7a, 0, .78, 1.4, PI / 2); for (const e of [-1, 1]) { k.add(G.cone(.11, .28, 5), W, e * .22, 1.3, .6, 0, 0, e * -.3); k.add(G.cone(.035, .2, 5), OFF, e * .14, .78, 1.22, -.3); k.add(G.ball(.04, 5, 4), DARK, e * .17, .98, .92); for (const z of [-.4, .38]) k.add(G.cyl(.08, .06, .5, 6), DARK, e * .2, .25, z); } for (let i = 0; i < 6; i++) k.add(G.cone(.06, .24, 4), DARK, 0, 1.28 - Math.abs(i - 3) * .03, -.5 + i * .2); k.add(G.cyl(.025, .02, .34, 5), DARK, 0, .85, -.85, -.6); },
  // Container am Haken: Alles über 3,5 m Höhe bleibt an der Laufkatze
  haken: k => { k.as(PAT.metal, () => k.add(G.rbox(2.6, 2.5, 8, .08, 1), W, 0, 0, 0)); for (let i = 0; i < 6; i++) k.add(G.box(2.66, 2.1, .12), 0xd9dde4, 0, 0, -3.2 + i * 1.28); k.add(G.box(2.4, .3, 7), GOLD, 0, 1.5, 0); for (const x of [-.8, .8]) for (const z of [-2, 2]) k.add(G.box(.09, 4, .09), DARK, x, 3.6, z); },
};
for (let i = 0; i < 5; i++) MODELS['mensch' + i] = k => person(k, i);
// Bootsrumpf mit spitzem Bug bei +z, unten schmaler
function rumpf(k, b, l, y0, y1, c) { const P = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n, z = -l / 2 + l * u, x = b / 2 * (u < .55 ? .88 + .12 * Math.sin(u / .55 * PI / 2) : Math.sqrt(Math.max(0, 1 - ((u - .55) / .45) ** 2.2))); P.push([x, z]); } const R = [...P, ...P.slice(0, -1).reverse().map(([x, z]) => [-x, z])], m = R.length; for (let i = 0; i < m; i++) { const [a, z] = R[i], [d, q] = R[(i + 1) % m]; k.quad([a * .8, y0, z * .94], [a, y1, z], [d, y1, q], [d * .8, y0, q * .94], c); k.tri([0, y1, -l * .1], [d, y1, q], [a, y1, z], c); } }
const bogies = (k, z0) => drehgestell(k, z0);
function wagon(k, end) {
  const L = 13; k.as(PAT.blech, () => { k.add(G.rbox(2.8, 2.7, L, end ? .5 : .24, 3), W, 0, 2.05, 0); k.add(G.rbox(2.84, .3, L - .6, .08, 1), OFF, 0, 1.2, 0); k.add(G.rbox(2.4, .3, L - 1, .12, 1), 0xb8c0ca, 0, 3.42, 0); });
  wagenseiten(k, L, { glas: GLASS, tueren: [-3.6, 0, 3.6], tuer: OFF });
  if (end) { k.as(PAT.rubber, () => k.add(G.rbox(2.36, 1.4, .2, .1, 1), 0x1a1c24, 0, 2.6, end * L / 2)); k.add(G.rbox(2.2, 1.25, .26, .1, 1), GLASS, 0, 2.6, end * L / 2); for (const x of [-.95, .95]) k.add(G.ball(.18, 10, 8), end > 0 ? LAMP : BACK, x, 1.3, end * (L / 2 - .02)); k.add(G.rbox(1.3, .26, .2, .05, 1), LIT, 0, 3.3, end * (L / 2 - .1)); front(k, end * L / 2, end); }
  if (end <= 0) for (let i = 0; i < 7; i++) k.as(PAT.rubber, () => k.add(G.rbox(i % 2 ? 2.3 : 2.1, i % 2 ? 2.4 : 2.2, .12, .04, 1), 0x3a3f4a, 0, 2, L / 2 - .1 + i * .13)); if (!end) buegel(k, 3.56, 3.2); bogies(k, 4.3);
}
function person(k, i) {
  const skin = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a, 0xffd2ad][i], leg = [0x2c4a78, 0x4a3b2e, 0x2a2a38, 0x3d6b9a, 0x59616b][i], hair = [0x5a3018, 0xf3c64f, 0x1d1713, 0x2c1c14, 0xb8482a][i];
  for (const e of [-1, 1]) { k.add(G.caps(.105, .42, 5), leg, e * .13, .38, 0); k.add(G.rbox(.17, .1, .32, .04, 1), DARK, e * .13, .06, .05); k.add(G.caps(.075, .42, 5), W, e * .33, 1.06, 0, 0, 0, e * .16); k.add(G.ball(.085, 6, 5), skin, e * .38, .78, 0); k.add(G.ball(.03, 5, 4), DARK, e * .09, 1.62, .235); }
  k.add(G.caps(.235, .34, 8), W, 0, 1.02, 0); k.add(G.ball(.255, 10, 8), skin, 0, 1.6, 0); k.add(G.dome(.275, 10), hair, 0, 1.63, -.03, -.25); if (i % 2) k.add(G.ball(.12, 7, 5), hair, 0, 1.55, -.28);
  if (i === 0) { k.add(G.rbox(.42, .5, .2, .08, 1), RED, 0, 1.1, -.28); } if (i === 2) { k.add(G.dome(.29, 10), 0x2f8fe0, 0, 1.66, 0); k.add(G.cyl(.2, .2, .04, 10), 0x2f8fe0, 0, 1.68, .2); } if (i === 3) k.add(G.rbox(.12, .34, .3, .05, 1), 0xc78a4e, .42, .62, 0); if (i === 4) k.add(G.cone(.34, .5, 10), W, 0, .78, 0);
}
const PAINT = [RED, 0x2f8fe0, GOLD, 0xf4f6f9, 0x37b34a, 0xff8a1f, 0x8f5bd0, 0x3a3f4c, 0x9fd3e8], SHIRT = [RED, 0x2f8fe0, 0xffcf1f, 0x37b34a, 0xb04fd0, 0xff8a1f, 0xf4f6f9, 0x1f5a8a];

/* ---------- Aufbau in der Welt ---------- */
export class Leben {
  constructor(w) { this.w = w; this.R = new Routes(w); this.list = new Map(); this.geo = new Map(); this.flags = new Map(); }
  // Eine Kopie auf den Weg setzen
  put(model, route, s, v, { side = 0, base = 1.2, anim = 0, size = 1, y = 0, stop = 0, top = 0, color = W, ph = this.w.rnd() * 6.28 } = {}) {
    const row = this.R.rows[route], m = new THREE.Matrix4(), e = m.elements; [route, s, v, side, base, anim, size, ph, y, row.open ? 1 : 0, stop, top, 0, 0, 0, 1].forEach((q, i) => { e[i] = q; }); if (!this.list.has(model)) this.list.set(model, []); this.list.get(model).push([m, color]);
  }
  // Ein geschlossener Weg rund um die Strecke, der Häusern und Wahrzeichen ausweicht
  around(margin, clear = 7) {
    const w = this.w, T = w.T, cx = (Math.min(...T.x) + Math.max(...T.x)) / 2, cz = (Math.min(...T.z) + Math.max(...T.z)) / 2, n = 240, far = Math.max(...T.x.map((x, i) => Math.hypot(x - cx, T.z[i] - cz))) + margin + 130, big = w.solid.filter(q => q[2] >= 4), r = [];
    for (let i = 0; i < n; i++) { const c = Math.cos(i / n * 2 * PI), s = Math.sin(i / n * 2 * PI); let R = far; for (; R > 20; R -= 4) { const x = cx + c * R, z = cz + s * R; if (w.near(x, z).e < margin || big.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + clear) ** 2)) break; } r.push(R + 2); }
    const up = r.map((_, i) => { let m = 0; for (let k = -7; k <= 7; k++) m = Math.max(m, r[(i + k + n) % n]); return m; }), pts = []; for (let i = 0; i < n; i += 2) { let a = 0, b = 0; for (let k = -7; k <= 7; k++) { const g = Math.exp(-k * k / 18); a += up[(i + k + n) % n] * g; b += g; } const R = a / b; pts.push([cx + Math.cos(i / n * 2 * PI) * R, 0, cz + Math.sin(i / n * 2 * PI) * R]); } return pts;
  }
  // Höhe des Weges: nie unter dem Boden, über Wasser als Brücke, mit begrenzter Steigung
  lift(route, over, slope, bridge = 8) {
    const w = this.w, row = this.R.rows[route], P = row.P, wl = w.th.water ?? -999, d = row.len / N, h = P.map(([x, , z], i) => { const a = yawAt(row, i), c = Math.cos(a), s = Math.sin(a); const g = Math.max(...[-4, 0, 4].map(q => w.height(x + c * q, z - s * q))); return g < wl + .4 ? wl + bridge : g + over; }); let y = h.slice();
    for (const dir of [1, -1]) for (let k = 0; k < N * 2; k++) { const i = dir > 0 ? k % N : N - 1 - k % N, j = (i - dir + N) % N; y[i] = Math.max(y[i], y[j] - slope * d); } const f = y.map((_, i) => { let s = 0; for (let k = -6; k <= 6; k++) s += y[(i + k + N) % N]; return s / 13; }); P.forEach((p, i) => { p[1] = Math.max(f[i], h[i]); }); row.ground = P.map(([x, , z]) => w.height(x, z));
  }
  keep(route, r) { const P = this.R.rows[route].P, st = Math.max(1, Math.round(9 / (this.R.rows[route].len / N))); for (let i = 0; i < N; i += st) this.w.block(P[i][0], P[i][2], r); }
  pillars(route, every, make) { const row = this.R.rows[route], w = this.w, st = Math.max(1, Math.round(every / (row.len / N))); for (let i = 0; i < N - st / 2; i += st) { const [x, y, z] = row.P[i], g = w.height(x, z); if (y - g < 2.2 || w.near(x, z).e < 1.5 || this.road && this.road.P.some(p => Math.hypot(p[0] - x, p[2] - z) < 6.5) && row !== this.road) continue; w.b.at(x, g - 1, z, yawAt(row, i), k => make(k, y - g + 1)); } }

  strasse(margin = 30, pts = null) {
    const w = this.w, b = w.b, id = this.R.add(pts ?? this.around(margin)), row = this.R.rows[id]; this.lift(id, .22, .13); this.road = row; const hi = i => row.P[i][1] - row.ground[i] > 2.4;
    band(b, row, [[-4.1, 0], [4.1, 0]], w.th.night ? 0x4a4d57 : 0x686c77); for (const e of [-1, 1]) { band(b, row, e > 0 ? [[4.1, 0], [4.1, .2], [6, .2], [6.1, -4]] : [[-6.1, -4], [-6, .2], [-4.1, .2], [-4.1, 0]], 0xc9ced8); band(b, row, e > 0 ? [[3.6, .04], [3.8, .04]] : [[-3.8, .04], [-3.6, .04]], OFF); band(b, row, e > 0 ? [[5.8, .2], [5.8, 1.15], [6, 1.15], [6, .2]] : [[-6, .2], [-6, 1.15], [-5.8, 1.15], [-5.8, .2]], 0x8fa3b8, { when: hi }); }
    band(b, row, [[-.12, .04], [.12, .04]], OFF, { step: 1, when: i => i % 3 === 0 }); band(b, row, [[6, -.9], [-6, -.9]], 0xb7bdc8, { when: hi }); this.pillars(id, 26, (k, h) => { for (const e of [-1, 1]) k.add(G.cyl(.8, .95, h, 10), 0xc9ced8, e * 3.4, h / 2, 0); k.add(G.rbox(9.4, 1, 1.8, .2, 1), 0xc9ced8, 0, h - 1, 0); }); this.keep(id, 6.6); return id;
  }
  verkehr(id, dense = 1) {
    const r = this.w.rnd, L = this.R.rows[id].len, gap = [0, 95, 58, 42][this.w.q] / dense; if (!this.w.q) return; for (const [v, o] of [[13, 0], [-12, 7]]) for (let s = o; s < L - 16; s += gap * (.55 + r() * .9) + 12) { const q = r(), m = q < .6 ? 'auto' : q < .82 ? 'bulli' : q < .9 ? 'bus' : 'laster'; this.put(m, id, s, v, { side: -2.05, base: m === 'bus' || m === 'laster' ? 3.4 : 1.35, y: .02, color: m === 'bus' ? this.w.th.bus ?? 0xe0202c : PAINT[r() * 9 | 0] }); }
  }
  // Zug auf eigener Trasse. art: Triebwagen in Linienfarbe, Güterzug oder Schwebebahn
  bahn({ margin = 52, over = 7.6, art = 'tw', color = RED, trains = 2, cars = 4, v = 17, stop = 0, deck = 0x8fa3b8, pts = null }) {
    const w = this.w, b = w.b, id = this.R.add(pts ?? this.around(margin, 9)), row = this.R.rows[id], hang = art === 'schwebe'; this.lift(id, over, hang ? .02 : .055, Math.max(over, 9)); const rail = 0x8a93a3;
    if (hang) {
      band(b, row, [[-.18, .1], [.18, .1], [.18, -.7], [-.18, -.7], [-.18, .1]], 0x4f907c); band(b, row, [[-1.4, 1.5], [-1.1, 1.5], [-1.1, 1.2], [-1.4, 1.2], [-1.4, 1.5]], 0x4f907c); band(b, row, [[1.1, 1.5], [1.4, 1.5], [1.4, 1.2], [1.1, 1.2], [1.1, 1.5]], 0x4f907c);
      this.pillars(id, 24, (k, h) => { for (const e of [-1, 1]) { k.add(G.rbox(.7, Math.hypot(h, 4) + .6, .9, .12, 1), 0x4f907c, e * 3.6, h / 2, 0, 0, 0, e * Math.atan2(4, h)); k.add(G.cyl(.8, .9, .8, 10), 0xc9ced8, e * 5.6, .9, 0); } k.add(G.rbox(4.4, .7, 1, .12, 1), 0x4f907c, 0, h + 1.2, 0); k.add(G.rbox(.4, 1.6, .5, .08, 1), 0x4f907c, 0, h + .4, 0); }); for (let i = 0; i < N; i += 5) { const [x, y, z] = row.P[i]; b.at(x, y, z, yawAt(row, i), k => k.add(G.box(2.8, .14, .14), 0x4f907c, 0, 1.35, 0)); }
    } else {
      const hi = i => row.P[i][1] - row.ground[i] > 2.2; band(b, row, [[-2.6, -.1], [2.6, -.1]], 0x9a9186, { kind: PAT.plaster }); for (const e of [-1, 1]) { band(b, row, [[e * .85 - .1, 0], [e * .85 - .1, .2], [e * .85 + .1, .2], [e * .85 + .1, 0]], rail); band(b, row, e > 0 ? [[2.6, -.1], [2.6, .8], [3, .8], [3, -1.1]] : [[-3, -1.1], [-3, .8], [-2.6, .8], [-2.6, -.1]], deck, { when: hi }); band(b, row, e > 0 ? [[2.6, -.1], [4.2, -3]] : [[-4.2, -3], [-2.6, -.1]], 0xb8ae9c, { when: i => !hi(i) }); } band(b, row, [[3, -1.1], [-3, -1.1]], deck, { when: hi });
      const n = Math.round(row.len / 2.1), d = N / n; if (w.q > 1) for (let i = 0; i < n; i++) { const u = i * d, j = Math.floor(u), f = u - j, A = row.P[j % N], B = row.P[(j + 1) % N]; b.at(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f, yawAt(row, j), k => k.add(G.box(2.5, .14, .5), 0x6e5040, 0, 0, 0)); }
      this.pillars(id, 21, (k, h) => { for (const e of [-1, 1]) k.add(G.rbox(.9, h, 1.1, .16, 1), deck, e * 1.9, h / 2, 0); k.add(G.rbox(5.8, .9, 1.6, .2, 1), deck, 0, h - 1.2, 0); for (const e of [-1, 1]) k.add(G.rbox(.4, 2.4, .5, .08, 1), deck, e * 1.1, h - 2.4, 0, 0, 0, e * .8); });
    } this.keep(id, over > 3 ? 5 : 6);
    const step = art === 'gueter' ? 14.4 : hang ? 11.8 : 13.6; for (let t = 0; t < trains; t++) for (let c = 0; c < cars; c++) { const s = row.len * t / trains + (cars - 1 - c) * step, m = hang ? 'schwebe' : art === 'gueter' ? c ? w.th.kohle ? 'kohle' : 'tragwagen' : 'lok' : c === 0 ? 'kopf' : c === cars - 1 ? 'ende' : 'mitte'; this.put(m, id, s, v, { base: 4.2, y: hang ? 0 : .1, stop, color: art === 'gueter' && c ? PAINT[(c * 5 + t) % 8] : color }); } return id;
  }
  // Leute auf dem Weg hinter dem Zaun, sie gehen auf offenen Stücken hin und her
  leute(n) {
    const w = this.w, T = w.T, r = w.rnd; if (!n) return; const runs = []; for (const e of [-1, 1]) { let a = null; for (let s = 0; s <= T.len; s += 6) { const p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder + 3.9)), ok = s < T.len && w.open(s) && !inGap(T, s) && w.near(q.x, q.z).e > 3 && Math.abs(w.height(q.x, q.z) - p.y) < 2.2 && w.solid.every(o => Math.hypot(o[0] - q.x, o[1] - q.z) > o[2] * .85 + 1); if (ok) (a ??= []).push([q.x, w.height(q.x, q.z) + .03, q.z]); else { if (a?.length > 5) runs.push(a); a = null; } } }
    const all = runs.reduce((q, a) => q + a.length, 0); for (const a of runs) { const id = this.R.add(a, true), L = this.R.rows[id].len, k = Math.round(n * a.length / all); for (let i = 0; i < k; i++) this.put('mensch' + (r() * 5 | 0), id, r() * L * 2, 1.1 + r() * .7, { side: (r() - .5) * 1.5, base: .5, anim: ANIM.walk, size: .98 + r() * .2, color: SHIRT[r() * 8 | 0] }); for (let i = 0; i < a.length; i += 2) w.block(a[i][0], a[i][2], 1.1); }
  }
  // Schwärme, die in weiten Bögen kreisen
  voegel(n, spots) { const r = this.w.rnd; spots.forEach(([x, y, z, R], j) => { const pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI * (j % 2 ? -1 : 1), q = R * (1 + .28 * Math.sin(a * 2 + j) + .12 * Math.sin(a * 3 + j * 2)); pts.push([x + Math.cos(a) * q, y + 5 * Math.sin(a * 2 + j), z + Math.sin(a) * q]); } const id = this.R.add(pts), L = this.R.rows[id].len, k = Math.round(n / spots.length); for (let i = 0; i < k; i++) this.put('moewe', id, r() * (i % 3 ? L * .22 : L), 8.5 + (i % 3 ? 0 : 1.5), { side: (r() - .5) * 11, y: (r() - .5) * 6, base: 2, anim: ANIM.flap, size: 1.15 + r() * .5, color: this.w.th.birds ?? 0xe9eef5 }); }); }
  boote(list) { for (const [model, x, z, rx, rz, v, n, colors] of list) { const pts = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, c = Math.cos(a), s = Math.sin(a); pts.push([x + rx * Math.sign(c) * Math.abs(c) ** .7, this.w.th.water, z + rz * s]); } const id = this.R.add(pts), L = this.R.rows[id].len; for (let i = 0; i < n; i++) this.put(model, id, L * i / n + i * 7, v, { base: 5, anim: ANIM.boat, y: .1, size: model === 'segel' ? 1.25 : 1, color: colors[i % colors.length] }); } }
  // Boote längs eines Wasserabschnitts, hin im Abstand d0 und zurück im Abstand d1 von der Bojenkette
  ufer(z, e, d0, d1, model, n, v, colors) { const T = this.w.T, pts = [], m = Math.round(z.len / 24), at = (i, d) => { const s = z.s + 26 + (z.len - 52) * i / m, p = place(T, s, e * (sample(T, s).hw + T.shoulder + d)); return [p.x, this.w.th.water, p.z]; }; for (let i = 0; i <= m; i++) pts.push(at(i, d0)); for (let i = m; i >= 0; i--) pts.push(at(i, d1)); const id = this.R.add(pts), L = this.R.rows[id].len; for (let i = 0; i < n; i++) this.put(model, id, L * i / n + 9 * e, v, { base: 5, anim: ANIM.boat, y: .1, size: model === 'segel' ? 1.25 : 1, color: colors[i % colors.length] }); }
  herde(model, spots, n, colors) { const w = this.w, r = w.rnd; for (const [x, z, R] of spots) { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, q = R * (.8 + .3 * Math.sin(a * 3 + x)), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; pts.push([X, w.height(X, Z), Z]); } const id = this.R.add(pts); for (let i = 0; i < n; i++) this.put(model, id, r() * 200, .25 + r() * .25, { side: (r() - .5) * 5, base: .8, anim: ANIM.cow, size: model === 'kuh' ? 1.35 : 1.2, color: colors[i % colors.length] }); w.block(x, z, R + 4); } }
  // Seilbahn zwischen zwei Orten
  seilbahn(A, B, n, color) {
    const w = this.w, ya = w.height(...A), yb = w.height(...B), dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), nx = -dz / L * 3, nz = dx / L * 3, M = [4, 5, 3, 6, 2].find(m => Array.from({ length: m - 1 }, (_, i) => [A[0] + dx * (i + 1) / m, A[1] + dz * (i + 1) / m]).every(p => w.near(...p).e > 2.5 && w.solid.every(q => q[2] < 4 || Math.hypot(q[0] - p[0], q[1] - p[1]) > q[2] + 1))) ?? 1, at = (u, e) => { const f = u * M, g = f - Math.floor(f), base = i => { const x = A[0] + dx * i / M, z = A[1] + dz * i / M; return i === 0 ? ya + 7.5 : i === M ? yb + 7.5 : w.height(x, z) + 22; }, i = Math.min(M - 1, Math.floor(f)), q = u === 1 ? 1 : g; return [A[0] + dx * u + nx * e, base(i) + (base(i + 1) - base(i)) * q - 9 * q * (1 - q), A[1] + dz * u + nz * e]; };
    const pts = [], S = M * 8; for (let i = 0; i <= S; i++) pts.push(at(i / S, 1)); for (let i = S; i >= 0; i--) pts.push(at(i / S, -1)); const id = this.R.add(pts), row = this.R.rows[id]; band(w.b, row, [[-.05, .05], [.05, .05], [.05, -.05], [-.05, -.05], [-.05, .05]], DARK, { step: 1 }); const a = Math.atan2(dx, dz);
    for (let i = 1; i < M; i++) { const x = A[0] + dx * i / M, z = A[1] + dz * i / M, y = w.height(x, z); w.b.at(x, y - 1, z, a, k => { k.add(G.cyl(.45, .95, 23.6, 12), STEEL, 0, 11.8, 0); k.add(G.rbox(7.4, .5, .8, .12, 1), STEEL, 0, 23.2, 0); }); w.block(x, z, 2); } for (const [p, y] of [[A, ya], [B, yb]]) { w.b.at(p[0], y - .5, p[1], a, k => { k.add(G.box(11, 5, 10), OFF, 0, 2, 0); k.add(G.box(11.2, 1.2, 10.2), color, 0, 3.6, 0); k.add(G.prism(12.5, 3.4, 11.5), 0x8c2b22, 0, 8.6, 0); for (const e of [-1, 1]) for (const f of [-1, 1]) k.add(G.box(.6, 4.6, .6), 0x8a5630, e * 5, 6.4, f * 4.5); }); w.block(p[0], p[1], 9); }
    for (let i = 0; i < n; i++) this.put('gondel', id, row.len * i / n, 5, { base: .6, anim: ANIM.hang, y: .05, color: i % 2 ? color : W }); return id;
  }
  // Containerbrücke: Die Laufkatze pendelt zwischen Kai und Schiff
  kran(x, y, z, a, reach, top, color, o = 0) { const c = Math.cos(a), s = Math.sin(a), p = (d, h) => [x + s * d, h, z + c * d], id = this.R.add([p(3, y + 4.5), p(3, y + 10), p(3.6, top - 8), p(8, top - 6), p(reach - 5, top - 6), p(reach - .6, top - 8), p(reach, y + 14), p(reach, y + 9)], true); this.put('haken', id, o * 20, 5.5, { base: .4, anim: ANIM.crane, top, color, ph: a }); }
  fahne(x, y, z, art, size = 1, a = 0) { if (!this.flags.has(art)) this.flags.set(art, []); this.flags.get(art).push([x, y, z, size, a]); }
  mast(x, z, art, h = 8, size = 1, a = 0) { const y = this.w.height(x, z); this.w.b.add(G.cyl(.09, .14, h, 8), OFF, x, y + h / 2 - .3, z); this.w.b.add(G.ball(.2, 8, 6), GOLD, x, y + h - .2, z); this.fahne(x, y + h - 1.2 * size - .35, z, art, size, a); }

  // Netze und Materialien erzeugen, wenn alle Wege feststehen. Autos werfen keinen Schatten, ihre Straße liegt außerhalb der Schattenkarte
  finish() {
    const w = this.w, tex = this.tex = this.R.texture(), key = `${REAL}${w.q > 1}`, mat = onRoute(detailed(toon({ vertexColors: true })), tex, key), depth = onRoute(new THREE.MeshDepthMaterial(), tex, 'tiefe');
    const was = fine(); for (const [model, L] of this.list) { setFine(/mensch|moewe|schaf/.test(model) ? .45 : .6); const k = new Build(w.kinds), hell = w.th.night && ['kopf', 'mitte', 'ende', 'bus', 'schwebe', 'boot'].includes(model); GLASS = hell ? 0xffdf9a : 0x35506b; if (hell) w.kinds.set(GLASS, PAT.glow); MODELS[model](k); GLASS = 0x35506b; const m = new THREE.InstancedMesh(k.geo(), mat, L.length); L.forEach(([M, c], i) => { m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(c)); }); m.frustumCulled = false; m.castShadow = w.q > 1 && !['moewe', 'flieger', 'auto', 'bulli', 'bus', 'laster'].includes(model); m.receiveShadow = REAL; m.customDepthMaterial = depth; w.root.add(m); } setFine(was);
    if (this.flags.size) { const fm = detailed(toon({ vertexColors: true, side: THREE.DoubleSide }), { sway: 4 }); for (const [art, L] of this.flags) w.scatter(flagGeo(art), fm, L); }
  }
  dispose() { this.tex?.dispose(); }
}
// Fahnen: 2,4 m hoch, 3,8 m lang, am Mast bei x = 0. Der Wind kommt aus dem Shader
const FLAG = {
  de: [[0x24242c, 0, 1 / 3], [0xe22b26, 1 / 3, 2 / 3], [0xffc62e, 2 / 3, 1]], hamburg: [[0xd8202c, 0, 1]], berlin: [[0xe22b26, 0, .2], [OFF, .2, .8], [0xe22b26, .8, 1]], nrw: [[0x2f9a4a, 0, 1 / 3], [OFF, 1 / 3, 2 / 3], [0xe22b26, 2 / 3, 1]], sachsen: [[OFF, 0, .5], [0x2f9a4a, .5, 1]], hessen: [[0xe22b26, 0, .5], [OFF, .5, 1]], bw: [[0x24242c, 0, .5], [0xffc62e, .5, 1]], sh: [[0x1f6fd0, 0, 1 / 3], [OFF, 1 / 3, 2 / 3], [0xe22b26, 2 / 3, 1]], start: 'karo', bayern: 'rauten',
};
function flagGeo(art) {
  const b = new Build(), F = FLAG[art] ?? FLAG.de, nx = 14, H = 2.4, Lx = 3.8, cell = (x0, x1, y0, y1, c) => { b.kind = PAT.cloth; b.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], c); };
  for (let i = 0; i < nx; i++) { const x0 = i / nx * Lx, x1 = (i + 1) / nx * Lx; if (typeof F === 'string') { const ny = 8; for (let j = 0; j < ny; j++) cell(x0, x1, H - (j + 1) / ny * H, H - j / ny * H, F === 'karo' ? (i + j) % 2 ? 0x24242c : OFF : ((i + j) >> 1) % 2 ? 0x2f8fe0 : OFF); } else for (const [c, a, e] of F) cell(x0, x1, H - e * H, H - a * H, c); }
  if (art === 'niedersachsen') for (const s of [.02, -.02]) { b.quad([1.35, .5, s], [2.45, .5, s], [2.45, 1.95, s], [1.35, 1.95, s], RED); for (const [x, y, w, h] of [[1.62, 1.05, .52, .26], [1.62, .62, .1, .45], [1.98, .62, .1, .45], [2.04, 1.25, .16, .4], [2.1, 1.52, .24, .14], [1.5, 1, .13, .34]]) b.quad([x, y, s * 1.5], [x + w, y, s * 1.5], [x + w, y + h, s * 1.5], [x, y + h, s * 1.5], OFF); }
  if (art === 'hamburg') for (const s of [.02, -.02]) for (const [x, y, w, h] of [[1.5, .7, .9, .8], [1.5, 1.5, .22, .3], [1.84, 1.5, .22, .45], [2.18, 1.5, .22, .3]]) b.quad([x, y, s], [x + w, y, s], [x + w, y + h, s], [x, y + h, s], OFF);
  const g = b.geo(), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1); return g;
}

/* ---------- Was in welchem Ort unterwegs ist ---------- */
const HH = [[0xf4f6f9, RED, 0x1d7a4a], [0x1d7a4a, GOLD, 0x2f8fe0]], FELL = [0x7a4326, 0x3a2a22, 0x9a5a34];
const SZENEN = {
  hamburg(L) {
    L.bahn({ pts: WEGE.hafenbahn, over: .6, art: 'gueter', color: 0x2f6fc0, trains: 2, cars: 14, v: 12 }); L.verkehr(L.strasse(48, WEGE.hafenstrasse));
    L.boote([['boot', 690, -120, 46, 170, 6.5, 4, HH[0]], ['segel', 640, 60, 60, 60, 3.4, 3, [W, 0xffcf1f, RED]]]); L.vogel = [[470, 34, -160, 70], [180, 40, -90, 60], [40, 26, -210, 60], [600, 24, -60, 60]];
  },
  hamburg2(L) {
    L.bahn({ pts: WEGE.ubahn, over: 8, color: 0xffb92e, trains: 4, cars: 4, v: 15, stop: 5, deck: 0x5f7f93 });
    L.boote([['boot', 222, -190, 40, 60, 5, 2, HH[0]], ['boot', 190, -524, 200, 10, 6, 3, HH[1]], ['boot', -125, -145, 34, 150, 5.2, 3, HH[0]], ['segel', 505, -300, 50, 60, 3.3, 4, [W, 0xffcf1f, 0x9fd3e8, RED]]]); L.vogel = [[60, 26, -50, 60], [300, 30, -150, 80], [-20, 24, -220, 60], [180, 32, -300, 70]];
  },
  hamburg3(L) { L.bahn({ margin: 34, over: 8, color: 0xd8322a, trains: 6, cars: 5, v: 17, stop: 5, deck: 0x4a5568 }); L.verkehr(L.strasse(54), 1.4); },
  berlin(L) {
    L.bahn({ margin: 30, over: 8, color: 0xffcf1f, trains: 5, cars: 5, v: 17, stop: 5, deck: 0x4f907c }); L.verkehr(L.strasse(54), 1.2); L.boote([['boot', 318, 340, 12, 110, 4, 2, [0xf4f6f9, 0x2f8fe0, RED]], ['segel', 322, 440, 9, 90, 2.6, 3, [W, 0xffcf1f, RED]], ['boot', 150, 90, 90, 9, 3.6, 2, [GOLD, 0xf4f6f9]], ['boot', -230, 138, 130, 9, 4, 2, [0xf4f6f9, 0x2f8fe0]]]); L.vogel = [[122, 60, 152, 60], [310, 20, 330, 80], [150, 30, 80, 50]];
  },
  berlin2(L) { L.bahn({ margin: 30, over: .6, color: 0xffcf1f, trains: 7, cars: 3, v: 13, stop: 6, deck: 0x8fa3b8 }); L.verkehr(L.strasse(50), 1.5); },
  berlin3(L) { L.bahn({ margin: 66, over: 4, color: 0xc8362a, trains: 5, cars: 4, v: 18, stop: 5, deck: 0xb8ae9c }); L.verkehr(L.strasse(88), .8); L.vogel = [[214, 58, -330, 40], [2, 70, 80, 80]]; },
  bayern(L) { L.vogel = [[95, 40, 72, 60], [262, 60, -200, 40]]; }, bayern2(L) { L.verkehr(L.strasse(46), .7); L.vogel = [[90, 60, 60, 90]]; }, bayern3(L) { L.vogel = [[96, 135, -58, 40]]; },
  nrw(L) { L.bahn({ margin: 90, over: .6, art: 'gueter', color: 0x8a5630, trains: 3, cars: 11, v: 12 }); L.vogel = [[74, 60, 72, 50]]; },
  nrw2(L) { L.vogel = [[20, 30, 130, 60], [56, 70, -141, 50]]; }, nrw3(L) { L.vogel = [[-200, 35, -150, 50], [100, 75, -132, 40]]; },
  sachsen(L) { L.bahn({ margin: 26, over: 7.6, color: GOLD, trains: 4, cars: 4, v: 16, stop: 5, deck: 0xd9c28e }); L.verkehr(L.strasse(50), .8); },
  dresden(L) { L.vogel = [[60, 35, -100, 70], [-120, 40, -110, 50]]; }, bastei(L) { L.vogel = [[380, 75, 240, 60], [120, 80, 340, 60]]; }, denkmal(L) { L.vogel = [[250, 110, -120, 60]]; }, sylt(L) { L.vogel = [[660, 40, 120, 60], [640, 30, -80, 60], [560, 26, 300, 60], [240, 24, 250, 60], [60, 30, 300, 50]]; }, pilsum(L) { L.vogel = [[440, 40, 180, 60], [420, 26, -120, 60], [280, 24, -270, 60], [40, 24, -106, 40]]; }, harz(L) { L.vogel = [[60, 70, 120, 70], [-40, 60, 300, 60]]; }, heide(L) { L.vogel = [[60, 55, 80, 70], [180, 60, 200, 60]]; },
  hessen(L) { L.bahn({ margin: 26, over: 7.6, color: 0x2f9a8a, trains: 5, cars: 5, v: 19, stop: 5 }); L.verkehr(L.strasse(50), 1.3); L.planes = 3; },
  heidelberg(L) { L.vogel = [[80, 40, 100, 80], [-120, 60, -140, 40]]; }, schwarzwald(L) { L.vogel = [[60, 35, -110, 70]]; }, stuttgart(L) { L.vogel = [[60, 50, -60, 80]]; },
  frankfurt(L) { L.vogel = [[40, 30, 136, 80], [-60, 70, -100, 60]]; }, saalburg(L) { L.vogel = [[-74, 45, -122, 50], [160, 60, -240, 70]]; }, wilhelmshoehe(L) { L.vogel = [[40, 40, -40, 60], [-260, 70, 90, 60]]; },
  bw(L) { L.bahn({ margin: 28, over: .7, color: GOLD, trains: 4, cars: 4, v: 16, deck: 0xb8ae9c }); L.verkehr(L.strasse(54), .7); },
  kirmes(L) { L.bahn({ margin: 128, over: 7.6, color: RED, trains: 4, cars: 4, v: 16, stop: 5 }); L.vogel = [[60, 34, 40, 60], [-60, 40, -30, 70]]; },
  luebeck(L) { L.vogel = [[60, 70, 110, 60], [230, 30, 230, 50]]; }, kiel(L) { L.vogel = [[110, 30, 120, 70], [60, 24, 340, 60], [300, 34, 300, 60], [-90, 30, 200, 40]]; },
  sh(L) { L.bahn({ margin: 34, over: .7, art: 'gueter', color: 0x1f5a8a, trains: 2, cars: 9, v: 14 }); L.verkehr(L.strasse(62), .5); },
};
const FLAGGE = { dresden: 'sachsen', bastei: 'sachsen', denkmal: 'sachsen', hamburg2: 'hamburg', hamburg3: 'hamburg', berlin2: 'berlin', berlin3: 'berlin', bayern2: 'bayern', bayern3: 'bayern', nrw2: 'nrw', nrw3: 'nrw', heidelberg: 'bw', schwarzwald: 'bw', stuttgart: 'bw', frankfurt: 'hessen', saalburg: 'hessen', wilhelmshoehe: 'hessen', heide: 'niedersachsen', harz: 'niedersachsen', pilsum: 'niedersachsen', sylt: 'sh', luebeck: 'sh', kiel: 'sh' };
export function belebe(w) {
  const L = new Leben(w), id = w.T.def.id, T = w.T, q = w.q; if (!q) return L; for (const [x, z] of w.th.mills || []) w.block(x, z, 5); (SZENEN[id] ?? (l => l.verkehr(l.strasse(30))))(L);
  for (const [i, [x, y, z, a, c]] of (w.b.krane ?? []).entries()) L.kran(x, y, z, a, 34, y + 30, PAINT[(i * 3 + 1) % 7], i * 1.7);
  const cx = (Math.min(...T.x) + Math.max(...T.x)) / 2, cz = (Math.min(...T.z) + Math.max(...T.z)) / 2, ring = (R, y, n = 24) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * PI) * R, y, cz + Math.sin(i / n * 2 * PI) * R]);
  if (!w.th.night) { const far = L.R.add(ring(420, 135)); for (let i = 0; i < (L.planes ?? 1); i++) L.put('flieger', far, i * 700, 34, { base: 12, y: i * 18, color: [RED, 0x2f8fe0, GOLD][i], ph: 0 }); L.voegel([0, 14, 30, 48][q], L.vogel ?? [[cx, 34, cz, 80]]); }
  // Fahnen an der Startgeraden: Deutschland, das Bundesland und die Zielflagge im Wechsel
  const art = FLAGGE[id] ?? id; for (let i = 0; i < 12; i++) { const e = i % 2 ? 1 : -1, s = T.arena ? (i + .3) / 12 * T.len : -34 + Math.floor(i / 2) * 17, p = place(T, s, (T.arena ? -1 : e) * (sample(T, s).hw + T.shoulder + 1.15)); if (w.open(mod(s, T.len)) && w.solid.every(o => Math.hypot(o[0] - p.x, o[1] - p.z) > o[2] * .8)) { w.b.add(G.cyl(.08, .12, 7.4, 8), OFF, p.x, p.y + 3.4, p.z); w.b.add(G.ball(.18, 8, 6), GOLD, p.x, p.y + 7.15, p.z); L.fahne(p.x, p.y + 4.9, p.z, [art, 'de', 'start'][Math.floor(i / 2) % 3], .85, p.yaw + PI / 2 + (e > 0 ? 0 : PI) - e * .7); } }
  L.leute([0, 40, 80, 130][q]); return L;
}
