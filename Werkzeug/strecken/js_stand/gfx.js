// Zeichenhelfer: Materialien und ein Baukasten, der viele Formen zu einer verschmilzt.
// Ab Grafikstufe Mittel rechnet das Licht physikalisch (Glanz, Metall, Spiegelungen), auf Niedrig bleibt die schnelle Comic-Schattierung.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

// Drei weiche Helligkeitsstufen statt harter Übergänge
const ramp = new Uint8Array(64); for (let i = 0; i < 64; i++) { const u = i / 63, st = (a, b) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); }; ramp[i] = 118 + 72 * st(.42, .52) + 65 * st(.72, .8); }
const gradient = new THREE.DataTexture(ramp, 64, 1, THREE.RedFormat); gradient.minFilter = gradient.magFilter = THREE.LinearFilter; gradient.needsUpdate = true;
export let REAL = true, FINE = true;       // FINE: Relief aus den Mustern, ab Grafikstufe Hoch
export const toon = (o = {}) => REAL ? new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, ...o }) : new THREE.MeshToonMaterial({ gradientMap: gradient, ...o });
// Muster je Fläche, im Shader gerechnet: scharf aus der Nähe, weich ausgeblendet in der Ferne. Abschaltbar für hohe Bildraten.
export const DETAIL = { value: 1 }, CLOCK = { value: 0 };
// Lacke ab 20: Galaxie, Chrom, Gold, Regenbogen, Lava. Reine Optik, bewegt sich mit der Uhr
const LACK = `
uniform float uClock;vec3 lGlow=vec3(0.);
vec3 lackFarbe(float k,vec3 p,vec3 n){
  float t=uClock;n=normalize(n);
  if(k<20.5){vec2 u=vec2(p.x+p.z*.7,p.y+p.z*.3);float a=vn(u*2.3+vec2(t*.12,-t*.08)),b=vn(u*4.7-vec2(t*.2,t*.1));
    vec3 c=mix(vec3(.012,.008,.07),vec3(.2,.02,.36),smoothstep(.35,.75,a));c=mix(c,vec3(.0,.2,.45),smoothstep(.45,.85,b));
    vec2 q=u*17.+vec2(t*.5,0.);vec2 i=floor(q),f=fract(q)-.5;float s=step(.86,h21(i))*smoothstep(.3,.04,length(f));s*=.55+.45*sin(t*3.+h21(i+7.)*6.3);
    lGlow=vec3(.9,.95,1.)*s*1.6+c*.5;return c+s;}
  if(k<21.5){float h=n.y*.6+n.x*.25+.45*sin(p.y*13.+n.x*4.+n.z*2.)+.15*vn(p.xz*3.);vec3 c=mix(vec3(.015,.02,.035),vec3(.26,.36,.55),smoothstep(-.4,.2,h));c=mix(c,vec3(.95,.97,1.),smoothstep(.45,.8,h));
    float g=smoothstep(.93,1.,sin((p.z+p.y*.6)*4.-t*2.2));lGlow=vec3(g*.5);return c+g*.35;}
  if(k<22.5){float h=n.y*.6+n.x*.3+.35*sin(p.y*12.+n.x*4.+n.z*2.)+.15*vn(p.xz*3.);vec3 c=mix(vec3(.16,.06,.0),vec3(.82,.42,.015),smoothstep(-.4,.25,h));c=mix(c,vec3(1.,.82,.25),smoothstep(.5,.95,h));
    float g=smoothstep(.95,1.,sin((p.z+p.x)*5.-t*2.6));lGlow=vec3(1.,.8,.3)*g*.6;return c+g*.3;}
  if(k<23.5){float h=fract((p.z+p.y*.8+p.x*.4)*.42-t*.22);vec3 c=clamp(abs(fract(h+vec3(0.,.666,.333))*6.-3.)-1.,0.,1.);c=c*.8+.05;lGlow=c*.18;return c;}
  vec2 u=vec2(p.x+p.y*.5,p.z+p.y*.8);float a=vn(u*4.+vec2(0.,t*.45)),b=vn(u*9.-vec2(t*.3,0.));float r=1.-abs(a*.65+b*.35-.5)*2.;float g=smoothstep(.84,.99,r);
  lGlow=vec3(1.3,.4,.02)*g*(.85+.15*sin(t*4.));return mix(vec3(.05,.012,.008),vec3(1.,.3,.01),g)+vec3(1.,.75,.1)*smoothstep(.93,1.,r);
}`;
export const PAT = { brick: 1, tiles: 2, wood: 3, stone: 4, leaf: 5, grass: 6, plaster: 7, metal: 8, gloss: 9, rubber: 10, skin: 11, cloth: 12, glow: 13, hair: 14, concrete: 15, blech: 16, rock: 17, nass: 18, reet: 20, watt: 21, duene: 22, schnee: 23, eis: 24 };
const PATTERN = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 pattern(vec3 c,float k,vec3 p,vec3 n){
  if(k>23.5){float a=vn(p.xz*.7),l=smoothstep(.03,.0,abs(vn(p.xz*.35)-.5)),s=smoothstep(.02,.0,abs(vn(p.xz*vec2(1.1,.7)+a*2.)-.5));return c*(.8+.3*a)+vec3(.25)*l+vec3(.12)*s;}
  if(k>22.5){float a=vn(p.xz*.5+p.y),d=vn(p.xz*2.3+p.y*2.);return c*mix(vec3(.84,.9,1.),vec3(1.05),a*.6+d*.4);}
  if(k>21.5){float r=sin((p.x*.8+p.z*.6)*30.+vn(p.xz*.9)*9.);return c*(.86+.1*r+.24*(vn(p.xz*9.)-.5)+.2*(vn(p.xz*.4)-.5));}
  if(k>20.5){float r=sin((p.x*.35+p.z*.94)*13.+vn(p.xz*.6)*8.),q=smoothstep(.52,.6,vn(p.xz*.16)*.6+vn(p.xz*.5)*.4);return mix(c*(.82+.2*r+.25*(vn(p.xz*3.)-.5)),vec3(.36,.43,.48),q*.8);}
  if(k>19.5){float y=p.y/.8;return c*(.55+.55*fract(y)+.4*(vn(vec2((p.x+p.z)*20.,p.y*2.))-.5));}
  if(k>16.5)return c*(.55+.5*vn(vec2(p.x+p.z,p.y*.3)*.06)+.35*vn(vec2(p.x-p.z,p.y*.5)*.2));
  if(k>14.5)return c*(.8+.22*vn(vec2(p.x+p.z,p.y*.2)*1.6)+.2*vn(vec2(p.x-p.z,p.y)*.4));
  if(k>13.5){float a=atan(p.x,p.z+.05),y=p.y;return c*(.7+.42*vn(vec2(a*34.+.7*sin(y*13.),y*7.))+.28*vn(vec2(a*92.+sin(y*17.),y*13.)));}
  if(k>12.5)return c;
  if(k>11.5){vec2 u=abs(n.z)>.5?p.xy:abs(n.x)>.5?p.zy:p.xz;float w=max(fwidth(u.x),fwidth(u.y)),e=1.-smoothstep(.0008,.0026,w);vec2 g=sin(u*820.);return c*(1.+.1*g.x*g.y*e+.12*(vn(u*9.)-.5));}
  if(k>7.5)return c;
  n=normalize(n);vec3 t=abs(n.y)>.96?vec3(1,0,0):normalize(cross(vec3(0,1,0),n));vec3 b=cross(n,t);vec2 u=vec2(dot(p,t),dot(p,b));
  float w=max(fwidth(u.x),fwidth(u.y));
  if(k<1.5){vec2 q=u/vec2(.95,.38);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float e=1.-smoothstep(.12,.42,w);float m=max(step(f.x,.07),step(f.y,.15));float v=h21(floor(q))-.5;return mix(c,mix(c*(1.+v*.34),c*1.25+.1,m),e);}
  if(k<2.5){vec2 q=u/vec2(.85,.75);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float e=1.-smoothstep(.2,.7,w);float a=f.y-.32*(1.-sqrt(max(0.,1.-pow(2.*f.x-1.,2.))));float v=h21(floor(q))-.5;return mix(c,c*(1.+v*.26)*mix(.62,1.08,smoothstep(.02,.2,a)),e);}
  if(k<3.5){vec2 q=u/vec2(4.,.42);float r=floor(q.y);float e=1.-smoothstep(.1,.4,w);float g=vn(vec2(u.x*1.4+r*7.,u.y*13.));return mix(c,c*(.88+.24*g+.14*(h21(vec2(r,3.))-.5))*mix(.6,1.,step(.09,fract(q.y))),e);}
  if(k<4.5){vec2 q=u/vec2(2.3,1.15);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float e=1.-smoothstep(.2,.8,w);float m=max(step(f.x,.035),step(f.y,.07));float v=h21(floor(q))-.5;return mix(c,mix(c*(1.+v*.16+.1*(vn(u*3.)-.5)),c*.72,m),e);}
  if(k<5.5){float e=1.-smoothstep(.15,.7,w);float a=vn(p.xz*2.6+p.y*1.9),d=vn(p.xy*4.3+p.z*3.1);float g=vn(p.xy*11.+p.z*7.),h=vn(p.zy*13.-p.x*6.);return c*mix(1.,.74+.42*smoothstep(.35,.62,a*.6+d*.4)+.34*(smoothstep(.4,.6,g*.5+h*.5)-.5),e)*(.9+.2*vn(p.xz*.5));}
  if(k<6.5){float a=vn(p.xz*.11),d=vn(p.xz*vec2(2.2,3.4)),g=vn(p.xz*vec2(9.,4.));float e=1.-smoothstep(.1,.5,w);float f=vn(p.xz*vec2(31.,19.)),e2=1.-smoothstep(.03,.14,w),q=vn(p.xz*.55+7.);c=mix(c,c*vec3(1.22,1.06,.62),.5*smoothstep(.52,.78,vn(p.xz*.045+3.)));return c*(.78+.24*a+.14*q+(.26*(smoothstep(.35,.65,d)-.5)+.22*(g-.5))*e+.3*(f-.5)*e2);}
  float e=1.-smoothstep(.2,.8,w);return c*(1.+(.1*(vn(u*1.3)-.5)+.05*(vn(u*7.)-.5))*e);
}`;
// Aus dem Muster wird auch ein Relief: helle Stellen stehen vor, dunkle Fugen liegen tiefer
const EMIT = 'if(vKind>12.5&&vKind<13.5)outgoingLight=diffuseColor.rgb*2.1;\n';
const BUMP = `
      if(uDetail>.5&&abs(vHx)+abs(vHy)>.00001){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);vec3 gr=sign(dt)*(vHx*R1+vHy*R2)*BUMPK;gr*=min(1.,.38*abs(dt)/max(length(gr),1e-9));normal=normalize(abs(dt)*normal-gr);}`;
const SURFACE = `
      if(vKind>99.5){metalnessFactor=vKind<20.5?.1:vKind<22.5?.55:.15;roughnessFactor=vKind<20.5?.25:vKind<22.5?.16:.3;}else if(vKind>7.5){if(vKind<8.5){metalnessFactor=.85;roughnessFactor=.4;}else if(vKind<9.5){roughnessFactor=.2;metalnessFactor=.05;}else if(vKind<10.5)roughnessFactor=.62;else if(vKind<11.5)roughnessFactor=.46;else if(vKind<13.5)roughnessFactor=.92;else roughnessFactor=.55;}`;
export function detailed(m, { rim = 0, sway = 0 } = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uDetail = DETAIL; s.uniforms.uClock = CLOCK;
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float kind;varying float vKind;varying vec3 vP,vNo;uniform float uClock;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      vKind=kind;vP=position;vNo=normal;
      #ifdef USE_INSTANCING
      ${sway === 1 ? 'float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;transformed.x+=sin(uClock*2.1+ph)*.16*position.y;transformed.z+=cos(uClock*1.7+ph)*.1*position.y;' : sway === 2 ? 'float ph=instanceMatrix[3].x*7.3+instanceMatrix[3].z*5.1;float hop=abs(sin(uClock*4.4+ph))*step(.35,fract(ph*.37));transformed.y+=hop*.34;if(position.y>1.05&&abs(position.x)>.3)transformed.x+=sin(uClock*9.+ph)*.16;' : sway === 4 ? 'float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*1.3,fx=position.x,fa=uClock*(5.4+sin(uClock*.4+ph))-fx*1.9+ph;transformed.z+=sin(fa)*.13*fx;transformed.y-=fx*fx*.035*(1.+.5*sin(uClock*.7+ph));transformed.x*=.97;\n#ifdef USE_COLOR\nvColor.rgb*=1.+cos(fa)*.28*clamp(fx,0.,1.);\n#endif\n' : sway === 3 ? 'float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17,ty=max(0.,position.y-1.6);transformed.x+=(sin(uClock*1.1+ph)*.02+sin(uClock*2.7+ph*2.+position.x)*.008)*ty;transformed.z+=(cos(uClock*.9+ph)*.016+sin(uClock*3.1+position.z+ph)*.007)*ty;' : ''}
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vKind;varying vec3 vP,vNo;uniform float uDetail;float vHx=0.,vHy=0.;${PATTERN}${LACK}\nfloat lum(vec3 c){return dot(c,vec3(1.));}\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      if(vKind>99.5)diffuseColor.rgb=lackFarbe(floor(vKind+.5),vP,vNo);
      else if(uDetail>.5&&vKind>.5){vec3 c0=diffuseColor.rgb;diffuseColor.rgb=pattern(c0,floor(vKind+.5),vP,vNo);${FINE ? 'if(vKind<7.5||vKind>11.5){float hb=lum(c0)+.05,h0=lum(diffuseColor.rgb);vHx=clamp((lum(pattern(c0,floor(vKind+.5),vP+dFdx(vP),vNo))-h0)/hb,-1.,1.);vHy=clamp((lum(pattern(c0,floor(vKind+.5),vP+dFdy(vP),vNo))-h0)/hb,-1.,1.);}' : ''}}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>${SURFACE}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${FINE ? BUMP.replace('BUMPK', '.02') : ''}`)
      .replace('#include <opaque_fragment>', EMIT + 'outgoingLight+=lGlow*.6;\n#include <opaque_fragment>').replace('#include <opaque_fragment>', rim ? REAL ? `float fr=1.-max(0.,dot(normal,normalize(vViewPosition)));outgoingLight+=.1*smoothstep(.6,1.,fr)*vec3(.85,.93,1.);
      #include <opaque_fragment>` : `vec3 vd=normalize(vViewPosition);float fr=1.-max(0.,dot(normal,vd));outgoingLight+=${rim.toFixed(2)}*smoothstep(.55,.95,fr)*vec3(.85,.93,1.);
      if(uDetail>.5){float gl=max(0.,dot(normal,normalize(vd+vec3(.25,.75,.35))));outgoingLight+=.2*smoothstep(.955,.975,gl);}
      #include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  const key = `detail${rim},${sway},${REAL},${FINE}`; m.customProgramCacheKey = () => key; return m;
}
export let MAT, FIG, TREE, SWAY, CROWD, GLASS;
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
export function setStyle(quality) {
  if (MAT && REAL === quality > 0 && FINE === quality > 1) return; REAL = quality > 0; FINE = quality > 1;
  MAT = detailed(toon({ vertexColors: true })); FIG = detailed(toon({ vertexColors: true, ...(REAL ? { roughness: .55 } : {}) }), { rim: .3 }); TREE = detailed(toon({ vertexColors: true }), { sway: 3 }); SWAY = detailed(toon({ vertexColors: true, side: THREE.DoubleSide }), { sway: 1 }); CROWD = detailed(toon({ vertexColors: true }), { sway: 2 }); GLASS = toon({ vertexColors: true, transparent: true, opacity: .55 });
}
setStyle(1);
// Wasser: glatte, bewegte Oberfläche, in der sich der Himmel spiegelt, dazu Schaum und Glitzern
export function waterMaterial(deep = 0x0d6fae, shallow = 0x35b4d8, swell = null) {
  const m = new THREE.MeshStandardMaterial({ color: deep, roughness: .12, metalness: .1, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uClock = CLOCK; s.uniforms.sh = { value: new THREE.Color(shallow) }; if (swell) { s.uniforms.uT = swell.t; s.uniforms.uL = { value: swell.len }; s.uniforms.uW = { value: swell.w }; }
    // Gleiche Formel wie waveH() in track.js, damit die Karts genau auf der sichtbaren Welle fahren
    s.vertexShader = s.vertexShader.replace('void main() {', `varying vec3 vP;varying float vCrest;${swell ? 'uniform float uT,uL,uW;float wh(vec2 q){float u=q.y;return (.55*sin(u*.27-uT*2.1+q.x*.09)+.22*sin(u*.61+q.x*.33-uT*2.9))*clamp(min(u,uL-u)/14.,0.,1.)*(1.-smoothstep(uW,uW+13.,abs(q.x)));}' : ''}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vCrest=0.;${swell ? 'float h0=wh(uv);transformed.y+=h0;vCrest=h0;' : ''}vP=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vP;varying float vCrest;uniform float uClock;uniform vec3 sh;${PATTERN}
float wv(vec2 p){float t=uClock;return vn(p*.16+vec2(t*.12,t*.07))*2.4+vn(p*.47-vec2(t*.2,-t*.16))*1.+vn(p*1.3+vec2(t*.35,-t*.3))*.34+vn(p*3.1-vec2(t*.6,t*.5))*.1;}
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      float w0=wv(vP.xz);diffuseColor.rgb=mix(diffuseColor.rgb,sh,smoothstep(1.,3.3,w0)*.6);float nr=1.-smoothstep(60.,220.,length(vViewPosition));float fo=abs(vn(vP.xz*.55+vec2(uClock*.16,0.)+w0*.5)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.98,1.),smoothstep(.035,.008,fo)*smoothstep(1.7,2.5,w0)*.75*nr);float cr=smoothstep(.5,.92,vCrest+.4*(vn(vP.xz*1.3)-.5)+.25*(vn(vP.xz*4.1+uClock*.3)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.99,1.),cr*.8*smoothstep(.3,.62,vn(vP.xz*3.3-uClock*.3)));`)
      .replace('#include <normal_fragment_maps>', `{float e=.25+length(vViewPosition)*.006;vec3 g=vec3(wv(vP.xz)-wv(vP.xz+vec2(e,0.)),0.,wv(vP.xz)-wv(vP.xz+vec2(0.,e)))/e;normal=normalize(normal+(viewMatrix*vec4(g*.42*mix(.25,1.,nr),0.)).xyz);}`); };
  m.customProgramCacheKey = () => swell ? 'swell' : 'water'; return m;
}
// Fahrbahn: Körnung, Glitzern im Gegenlicht, glatt gefahrene Spuren
export function roadMaterial(map) {
  const m = toon({ map, vertexColors: true, ...(REAL ? { roughness: .86 } : {}) }); if (!REAL) return m;
  m.onBeforeCompile = s => {
    s.uniforms.uDetail = DETAIL; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vP;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vP;uniform float uDetail;float vHx=0.,vHy=0.;float glit=0.;${PATTERN}\nfloat rh(vec2 g,float e,float e2){return (vn(g*17.)-.5)*1.1*e2+(vn(g*41.)-.5)*1.3*e;}\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 g=vP.xz;float w=max(fwidth(g.x),fwidth(g.y)),e=1.-smoothstep(.02,.12,w),e2=1.-smoothstep(.06,.3,w);
      float a=h21(floor(g*26.)),b=vn(g*17.),c=vn(g*41.),big=vn(g*.23),mid=vn(g*1.7);
      float grain=(a-.5)*.34*e+(b-.5)*.4*e2+(c-.5)*.3*e;${FINE ? 'float h0=rh(g,e,e2);vHx=rh(g+dFdx(g),e,e2)-h0;vHy=rh(g+dFdy(g),e,e2)-h0;' : ''}
      diffuseColor.rgb=diffuseColor.rgb*vec3(1.2,1.13,1.04)+.012;diffuseColor.rgb*=.86+.22*big+.12*(mid-.5)+grain;
      vec2 cell=floor(g*19.);float rnd=h21(cell+3.7);vec2 f=fract(g*19.)-.5;float tw=fract(rnd*57.+dot(normalize(vViewPosition),vec3(3.1,5.7,2.3))*2.2);
      glit=step(.988,rnd)*smoothstep(.32,.05,length(f))*smoothstep(.6,1.,tw)*(1.-smoothstep(.03,.1,w));}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor-.22*vn(vP.xz*.35)-.1*vn(vP.xz*3.),.3,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${FINE ? BUMP.replace('BUMPK', '.007') : ''}`).replace('#include <opaque_fragment>', 'outgoingLight+=glit*vec3(.95,1.,1.1)*1.1;\n#include <opaque_fragment>');
  }; const key = `road${FINE}`; m.customProgramCacheKey = () => key; return m;
}

const INK = (w) => { const m = new THREE.MeshBasicMaterial({ color: 0x1b1a2b, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(3)} * edge;`).replace('void main() {', 'attribute float edge;\nvoid main() {'); }; m.customProgramCacheKey = () => 'ink' + w; return m; };
const inks = {}; export const ink = (w = .035) => inks[w] ??= INK(w);

const cache = {}; const geo = (key, make) => cache[key] ??= make();
// Rundungen gröber rechnen: spart auf niedrigen Grafikstufen viele Dreiecke
let fineV = 1; export const setFine = v => { fineV = v; }, fine = () => fineV;
const seg = n => n <= 8 ? n : Math.max(8, Math.round(n * fineV / 2) * 2);
export const G = {
  box: (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w, h, d, r = .08, n = 3, m = Math.max(1, Math.round(n * fineV))) => geo(`r${w},${h},${d},${r},${m}`, () => new RoundedBoxGeometry(w, h, d, m, r)),
  ball: (r, a = 20, b = 14) => geo(`s${r},${seg(a)},${Math.max(6, Math.round(b * fineV))}`, () => new THREE.SphereGeometry(r, seg(a), Math.max(6, Math.round(b * fineV)))),
  dome: (r, a = 20) => geo(`d${r},${seg(a)}`, () => new THREE.SphereGeometry(r, seg(a), Math.max(5, Math.round(10 * fineV)), 0, Math.PI * 2, 0, Math.PI / 2)),
  cyl: (a, b, h, n = 20, open = false) => geo(`c${a},${b},${h},${seg(n)},${open}`, () => new THREE.CylinderGeometry(a, b, h, seg(n), 1, open)),
  cone: (r, h, n = 16) => geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)),
  caps: (r, l, n = 14) => geo(`p${r},${l},${seg(n)},${fineV < .9}`, () => new THREE.CapsuleGeometry(r, l, fineV < .9 ? 4 : 6, seg(n))),
  tor: (R, r, a = 10, b = 24, arc = Math.PI * 2) => geo(`t${R},${r},${seg(a)},${seg(b)},${arc}`, () => new THREE.TorusGeometry(R, r, seg(a), seg(b), arc)),
  prism: (w, h, d) => geo(`g${w},${h},${d}`, () => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }),
  lathe: (pts, n = 24) => geo(`l${pts},${seg(n)}`, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg(n))),
};
const COMMON = new Map([[0x9fb0c2, 8], [0xaebccb, 8], [0x8c97a8, 8], [0xffc62e, 8], [0x565d6b, 8], [0x8b94a3, 8], [0x2a2a38, 10], [0x2d2d3a, 10], [0xffc9a0, 11], [0xf2b184, 11], [0xc98457, 11], [0x8d5a3a, 11], [0xc78a4e, 3], [0x9c6433, 3]]);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), N3 = new THREE.Matrix3();
// Große Flächen ohne eigenes Muster bekommen eine passende Oberfläche: Beton, Putz, Blech, Holz oder Ziegel. Glas spiegelt
const GLAS = new Set([0x7fb7dd, 0x35506b, 0x8fc4e6, 0x5f7f93]);
export const glas = c => GLAS.add(c);
const maler = (color, form = '') => {
  const r = color >> 16 & 255, g = color >> 8 & 255, b = color & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0; if (hi < 26) return 0;
  const h = hi === lo ? 0 : hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? 2 + (b - r) / (hi - lo) : 4 + (r - g) / (hi - lo);
  if (form === 'Sphere') return sat > .25 && h > 1.1 && h < 2.8 ? 6 : sat > .3 ? 0 : 7; if (form === 'Cone') return sat < .2 ? 15 : 0; if (form === 'Flaeche') return sat > .25 && h > 1.1 && h < 2.8 ? 6 : sat < .13 ? hi > 225 ? 7 : 15 : sat < .4 && h < 1.2 ? 7 : 0;
  if (sat < .16) return hi > 222 ? 7 : hi < 60 ? 16 : 15; if (h < 1.1 && sat < .42 && hi > 150) return 7; if (h > .15 && h < .75 && hi < 205 && sat > .3) return 3; if (form === 'Extrude' && (h < .5 || h > 5.6)) return 2; return 16;
};
const grob = (g, color, sx, sy, sz, k) => {
  if (GLAS.has(color)) return 9; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox, d = [(q.max.x - q.min.x) * sx, (q.max.y - q.min.y) * sy, (q.max.z - q.min.z) * sz].map(Math.abs).sort((a, b) => b - a);
  if (d[1] < 2.4) return k; const m = maler(color, g.type.replace('Geometry', '')); return k === 9 ? m && !/Sphere|Capsule/.test(g.type) ? 16 : 9 : m;
};
export class Build {
  // kinds: Zuordnung Farbe -> Muster. min: Teile, die kleiner sind, fallen weg (für Modelle in der Ferne)
  constructor(kinds = null, min = 0) { this.kinds = kinds; this.min = min; this.kind = 0; this.kd = []; this.p = []; this.n = []; this.c = []; this.i = []; this.e = []; this.edge = 1; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  // Alles, was fn zeichnet, wird verschoben, um y gedreht und skaliert
  at(x, y, z, ry, fn, s = 1) { this.stack.push(this.top.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)))); fn(this); this.stack.pop(); return this; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    if (this.min) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * Math.max(sx, sy, sz) < this.min) return this; }
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).premultiply(this.top); N3.getNormalMatrix(M); C.set(color);
    const ck = COMMON.get(color), k0 = ck > 7 ? ck : this.kind || this.kinds?.get(color) || ck || 0, kd = k0 && k0 !== 9 ? k0 : grob(g, color, sx, sy, sz, k0), base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(C.r, C.g, C.b); this.e.push(this.edge); this.kd.push(kd); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    return this;
  }
  // Fertiges Netz mit eigenen Farben und Mustern anhängen
  geo2(g) { const base = this.p.length / 3, A = n => g.attributes[n], P = A('position'), N = A('normal'), c = A('color').array, e = A('edge').array, k = A('kind').array; N3.getNormalMatrix(this.top); for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(this.top); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]); this.e.push(e[i]); this.kd.push(k[i]); } for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); return this; }
  tri(a, b, c, color) {                       // einzelne Fläche, Normale aus der Reihenfolge
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = V.set(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]).normalize(), base = this.p.length / 3, kd = this.kind || (Math.hypot(...u) > 3 && Math.hypot(...v) > 3 ? maler(typeof color === 'number' ? color : 0, 'Flaeche') : 0); C.set(color);
    for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.c.push(C.r, C.g, C.b); this.e.push(1); this.kd.push(kd); } this.i.push(base, base + 1, base + 2); return this;
  }
  quad(a, b, c, d, color) { return this.tri(a, b, c, color).tri(a, c, d, color); }
  // Teile ohne Umrisslinie, zum Beispiel dünne Bügel
  plain(fn) { this.edge = 0; fn(this); this.edge = 1; return this; }
  // Alles in fn bekommt dieses Muster
  as(kind, fn) { const o = this.kind; this.kind = kind; fn(this); this.kind = o; return this; }
  // Einzelne Blätter auf runden Formen. blobs: [x, y, z, Radius, Farbe]; das Licht fällt wie auf eine weiche Kugel
  leaves(blobs, n, size, rnd, squash = 1) {
    const [cx, cy, cz] = [0, 1, 2].map(k => blobs.reduce((s, q) => s + q[k], 0) / blobs.length), all = blobs.reduce((s, q) => s + q[3] ** 2, 0), t = new THREE.Vector3(), u = new THREE.Vector3(), d = new THREE.Vector3(), nn = new THREE.Vector3();
    for (const [x, y, z, R, col] of blobs) for (let i = 0; i < n * R * R / all; i++) {
      const h = rnd() * 1.75 - .75, a = rnd() * 6.283, w = Math.sqrt(Math.max(0, 1 - h * h)); d.set(Math.cos(a) * w, h, Math.sin(a) * w); const px = x + d.x * R * .97, py = y + d.y * R * squash * .97, pz = z + d.z * R * .97;
      if (blobs.some(q => q[0] !== x && Math.hypot(px - q[0], py - q[1], pz - q[2]) < q[3] * .8)) continue;
      nn.copy(d).add(V.set(rnd() - .5, rnd() - .3, rnd() - .5).multiplyScalar(1.15)).normalize(); t.set(rnd() - .5, rnd() - .9, rnd() - .5).cross(nn).normalize(); u.crossVectors(nn, t); const k = size * (.7 + rnd() * .6), base = this.p.length / 3; C.set(col).multiplyScalar(.72 + rnd() * .5 + d.y * .12); if (rnd() < .12) C.lerp(new THREE.Color(0xe9f07a), .35);
      V.set((px - cx) * .5 + d.x, (py - cy) * .5 + d.y + .15, (pz - cz) * .5 + d.z).normalize(); const L = [V.x, V.y, V.z];
      for (const [a1, b1, c1] of [[0, -.5, 0], [.34, .05, .1], [0, .62, .02], [-.34, .05, .1]]) { this.p.push(px + (t.x * a1 + u.x * b1 + nn.x * c1) * k, py + (t.y * a1 + u.y * b1 + nn.y * c1) * k, pz + (t.z * a1 + u.z * b1 + nn.z * c1) * k); this.n.push(...L); this.c.push(C.r, C.g, C.b); this.e.push(0); this.kd.push(0); } this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    } return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(this.kd, 1)); g.setAttribute('edge', new THREE.Float32BufferAttribute(this.e, 1)); g.setIndex(this.i); return g; }
  mesh(mat = MAT, { cast = true, get = true } = {}) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = get; return m; }
  // Figur mit Umrisslinie
  figure(w = .035) { const g = this.geo(), m = new THREE.Mesh(g, FIG), r = new THREE.Group(); m.castShadow = m.receiveShadow = true; r.add(m); if (!REAL) r.add(new THREE.Mesh(g, ink(w))); return r; }
}
