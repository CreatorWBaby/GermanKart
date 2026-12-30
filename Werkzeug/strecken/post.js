// Nachbearbeitung des Bildes: Umgebungsschatten in Ecken, Lichtschein, Farbabstimmung, Tempounschärfe bei Schub
import * as THREE from 'three';
const QUAD = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
const T = () => ({ value: null });
const AO = n => `varying vec2 u;uniform sampler2D d;uniform vec2 px;uniform mat4 ip;uniform float focal;
vec3 pos(vec2 q){vec4 p=ip*vec4(vec3(q,texture2D(d,q).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){
  vec3 P=pos(u);float z=-P.z;if(z>120.){gl_FragColor=vec4(1.);return;}
  vec3 a=pos(u+vec2(px.x,0.))-P,b=P-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-P,e=P-pos(u-vec2(0.,px.y));
  vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
  float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),R=min(.16,1.1*focal/z),s=0.;
  for(int i=0;i<${n};i++){float k=(float(i)+n)/${n}.,t=(float(i)+n)*2.39996;vec2 o=vec2(cos(t),sin(t)*px.y/px.x)*R*sqrt(k)*k;vec3 v=pos(u+o)-P;float l=length(v);s+=max(0.,dot(v,N)/(l+.001)-.12)*smoothstep(1.7,.35,l);}
  gl_FragColor=vec4(vec3(mix(max(0.,1.-1.9*s/${n}.),1.,smoothstep(50.,120.,z))),1.);
}`;
const BLUR4 = 'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++)s+=texture2D(t,u+(vec2(x,y)+.5)*px).r;gl_FragColor=vec4(vec3(s/16.),1.);}';
const BRIGHT = 'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(texture2D(t,u+(vec2(x,y)*2.-1.)*px).rgb,vec3(6.));c*=.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.92,1.7,m),1.);}';
const GAUSS = 'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+px*1.385).rgb+texture2D(t,u-px*1.385).rgb)*.316;c+=(texture2D(t,u+px*3.23).rgb+texture2D(t,u-px*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}';
const FINAL = `varying vec2 u;uniform sampler2D t,ao,b1,b2;uniform float speed,aoOn;
vec3 neutral(vec3 c){const float S=.8-.04,D=.15;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<S)return c;float d=1.-S,n=1.-d*d/(p+d-S);c*=n/p;float g=1.-1./(D*(p-n)+1.);return mix(c,vec3(n),g);}
void main(){
  vec2 q=u-vec2(.5,.46);vec3 c=texture2D(t,u).rgb;float r=length(q*vec2(1.4,1.));
  if(speed>.02){float k=speed*.05*smoothstep(.3,.95,r);for(int i=1;i<6;i++)c+=texture2D(t,u-q*k*float(i)).rgb;c/=6.;}
  if(aoOn>.5)c*=mix(vec3(.1,.11,.17),vec3(1.),texture2D(ao,u).r);
  c+=texture2D(b1,u).rgb*.42+texture2D(b2,u).rgb*.5;
  c*=1.-.24*smoothstep(.45,1.05,r);c=neutral(c*1.04);float l=dot(c,vec3(.21,.72,.07));c=mix(vec3(l),c,1.1);c=mix(c,c*c*(3.-2.*c),.16);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
  #include <colorspace_fragment>
}`;
export class Post {
  constructor(r, quality) {
    this.r = r; this.q = quality; this.speed = 0; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const hf = { type: THREE.HalfFloatType, depthBuffer: false }, rt = o => new THREE.WebGLRenderTarget(4, 4, o);
    this.main = rt({ type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.a1 = rt({ depthBuffer: false }); this.a2 = rt({ depthBuffer: false }); this.b = [rt(hf), rt(hf), rt(hf), rt(hf)];
    const px = () => ({ value: new THREE.Vector2() });
    this.ao = mat(AO(quality > 2 ? 14 : 8), { d: { value: this.main.depthTexture }, px: px(), ip: { value: new THREE.Matrix4() }, focal: { value: 1 } }); this.bl = mat(BLUR4, { t: T(), px: px() }); this.br = mat(BRIGHT, { t: T(), px: px() }); this.ga = mat(GAUSS, { t: T(), px: px() });
    this.fi = mat(FINAL, { t: T(), ao: T(), b1: T(), b2: T(), speed: { value: 0 }, aoOn: { value: 1 } });
  }
  size(w, h) { w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; const s = (t, k) => t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); s(this.main, 1); s(this.a1, 2); s(this.a2, 2); this.b.forEach((t, i) => s(t, i < 2 ? 4 : 10)); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  blur(a, b, from = a) { const g = this.ga.uniforms; g.t.value = from.texture; g.px.value.set(1 / a.width, 0); this.pass(this.ga, b); g.t.value = b.texture; g.px.value.set(0, 1 / a.height); this.pass(this.ga, a); }
  render(scene, cam) {
    const { r, w, h } = this; r.setRenderTarget(this.main); r.render(scene, cam); this.info = { ...r.info.render };
    const shadow = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; let u = this.ao.uniforms; u.px.value.set(1 / w, 1 / h); u.ip.value.copy(cam.projectionMatrixInverse); u.focal.value = cam.projectionMatrix.elements[5] * .5; this.pass(this.ao, this.a1); u = this.bl.uniforms; u.t.value = this.a1.texture; u.px.value.set(1 / this.a1.width, 1 / this.a1.height); this.pass(this.bl, this.a2);
    const [a, b, c, d] = this.b; u = this.br.uniforms; u.t.value = this.main.texture; u.px.value.set(1 / w, 1 / h); this.pass(this.br, a); this.blur(a, b); this.blur(c, d, a); this.blur(c, d);
    u = this.fi.uniforms; u.t.value = this.main.texture; u.ao.value = this.a2.texture; u.b1.value = a.texture; u.b2.value = c.texture; u.speed.value = this.speed; this.pass(this.fi, null); r.shadowMap.autoUpdate = shadow;
  }
  dispose() { for (const t of [this.main, this.a1, this.a2, ...this.b]) t.dispose(); this.main.depthTexture.dispose(); for (const m of [this.ao, this.bl, this.br, this.ga, this.fi]) m.dispose(); this.quad.geometry.dispose(); }
}
