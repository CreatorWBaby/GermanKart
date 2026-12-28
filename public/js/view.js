// 3D-Ansicht: Kamera, Licht, Karts, Effekte. Liest den Rennzustand nur, ändert ihn nie.
import * as THREE from 'three';
import { World } from './world.js';
import { kartModel, far, itemModel, ladybug, swimRing, runner, roadSign } from './models.js';
import { G, Build, toon, MAT, FIG, DETAIL, CLOCK, REAL, setFine, setStyle } from './gfx.js';
import { Post } from './post.js';
import { podest, PLATZ } from './podest.js';
import { kehrmaschine, flagge } from './spielart.js';
import { Herzen, krone, herzGeo } from './kirmes.js';
import { sample, place, project, ground, surf, zone, VOID, clamp, inGap, mod } from './track.js';
import { DRIFT_T, ITEM, ITEMS, DT, HZ, DRIVERS, KARTS, LIFT_T, SIGN, CLOCK_T, TICKET, TEAMS } from './sim.js';

const lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SPARK = [0x9fe8ff, 0xffb02e, 0xff4fd8];      // Farben der drei Driftstufen
class Particles {
  constructor(n) {
    this.n = n; this.i = 0; this.P = Array.from({ length: n }, () => ({ life: 0 })); const g = this.g = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['color', 3], ['data', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { h: { value: 900 } }, vertexShader: 'attribute vec3 color;attribute vec2 data;varying vec3 c;varying float a;uniform float h;void main(){c=color;a=data.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(data.x*h/-p.z,h*.22);}', fragmentShader: 'varying vec3 c;varying float a;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.5)discard;float hot=step(1.3,max(c.r,max(c.g,c.b)));float sh=smoothstep(.45,-.35,q.y+q.x*.4);gl_FragColor=hot>.5?vec4(mix(c,vec3(max(c.r,max(c.g,c.b))),smoothstep(.2,.0,r)),a*smoothstep(.5,.12,r)):vec4(c*(.68+.4*sh),a*.85*smoothstep(.5,.24,r));\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, size, life, color, grav = 0, grow = 0, hot = 1) { const p = this.P[this.i = (this.i + 1) % this.n]; Object.assign(p, { x, y, z, vx, vy, vz, size, life, max: life, grav, grow }); (p.c ??= new THREE.Color()).set(color).multiplyScalar(hot); }
  step(dt) {
    const { position: a, color: b, data: d } = this.g.attributes; let n = 0;
    for (const p of this.P) { if (p.life <= 0) continue; p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; const u = Math.max(0, p.life / p.max); a.setXYZ(n, p.x, p.y, p.z); b.setXYZ(n, p.c.r, p.c.g, p.c.b); d.setXY(n, p.size, Math.min(1, u * 2)); n++; }
    this.g.setDrawRange(0, n); a.needsUpdate = b.needsUpdate = d.needsUpdate = true;
  }
}

// Wirft nur den Schatten: Für fremde Karts übernimmt das die einfache Form
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(68, 1, .3, 1600); this.cy = 0; this.look = { x: 0, y: 0, idle: 9 }; this.opt = { quality: 2, scale: 1, free: false }; this.shake = 0;
  }
  options(o) { Object.assign(this.opt, o); DETAIL.value = this.opt.quality > 0 ? 1 : 0; this.resize(true); }
  resize(force) {
    const w = innerWidth, h = innerHeight, pr = Math.min(3, devicePixelRatio * this.opt.scale); if (!force && w === this.w && h === this.h && pr === this.pr) return; Object.assign(this, { w, h, pr });
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.fx) this.fx.m.material.uniforms.h.value = h * pr;
  }
  // Himmel und Boden als Umgebung: daraus kommen Spiegelungen und weiches Licht von allen Seiten
  surround(scene, dome, ground) {
    const e = new THREE.Scene(), b = new Build(); if (dome) { const d = new THREE.Mesh(dome.geometry, dome.material); d.scale.setScalar(.5); e.add(d); } else e.background = new THREE.Color(0xbfe0f5);
    b.add(G.cyl(300, 300, 1, 24), new THREE.Color(ground).lerp(new THREE.Color(0x9a9ca4), .7).getHex(), 0, -8, 0); for (let i = 0; i < 7; i++) b.add(G.ball(1, 12, 8), 0xffffff, Math.cos(i * .9) * 170, 60 + (i % 3) * 30, Math.sin(i * .9) * 170, 0, 0, 0, 40, 11, 26); e.add(new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    this.pm ??= new THREE.PMREMGenerator(this.r); this.env?.dispose(); this.env = this.pm.fromScene(e, .02, .1, 1200); scene.environment = this.env.texture;
  }
  target() { this.r.toneMapping = REAL ? THREE.NeutralToneMapping : THREE.NoToneMapping; if (this.opt.quality < 2) { this.post?.dispose(); this.post = null; return; } if (this.post?.q !== this.opt.quality) { this.post?.dispose(); this.post = new Post(this.r, this.opt.quality); } this.post.size(this.w * this.pr, this.h * this.pr); }
  draw(scene) { this.target(); if (this.post) this.post.render(scene, this.cam); else { this.r.setRenderTarget(null); this.r.render(scene, this.cam); } }
  lights(scene, th, far) {
    scene.add(this.hemi = new THREE.HemisphereLight(0xffffff, REAL ? 0x84868c : 0xa8b890, REAL ? .55 : 1.7)); const s = this.sun = new THREE.DirectionalLight(th.sun, (REAL ? 3.6 : 2.3) * (th.sunI ?? 1)); this.hemi.intensity *= th.hemiI ?? 1; if (th.night) this.hemi.color.set(0x8fa4e8); this.day = [this.hemi.intensity, s.intensity, .85 * (th.envI ?? 1)]; scene.environmentIntensity = this.day[2]; s.shadow.radius = 2.2; s.castShadow = this.opt.quality > 0; const q = [0, 1024, 2048, 4096][this.opt.quality]; if (q) s.shadow.mapSize.set(q, q);
    const c = s.shadow.camera; c.left = c.bottom = -far; c.right = c.top = far; c.near = 1; c.far = 260; s.shadow.bias = -.0006; s.shadow.normalBias = .06; scene.add(s, s.target); this.sunDir = new THREE.Vector3(...th.sunDir).normalize().multiplyScalar(130);
  }
  clear() { this.seen = null; if (this.scene) { this.world?.dispose(); this.free(this.scene); this.sun?.shadow.map?.dispose(); this.scene = null; } this.world = null; this.K = []; this.kehr = this.herzen = this.krone = null; this.garage = this.podest = null; }
  // Gibt den Speicher auf der Grafikkarte frei. Gemeinsam genutzte Netze lädt Three.js beim nächsten Zeichnen von selbst neu
  free(root) { root.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } }); }
  load(race, labels = [], me = -1, geist = null) {
    this.clear(); const s = this.scene = new THREE.Scene(); this.T = race.T; const q = this.opt.quality; setStyle(q); setFine([.45, .6, .8, 1][q]); this.world = new World(race.T, q); setFine([.55, .75, 1, 1][q]); s.add(this.world.root); s.fog = new THREE.Fog(this.world.th.fog, REAL ? 70 : 160, REAL ? 640 : 760); this.lights(s, this.world.th, 62); if (REAL) this.surround(s, this.world.dome, this.world.th.ground);
    this.K = race.karts.map((k, i) => { const own = i === me; setFine([.45, .6, own ? 1 : .6, own ? 1 : .75][q]); const m = kartModel(k.driver, k.kart, own, false, k.reifen, k.lack); s.add(m.root); m.pitch = 0; m.spin = 0; m.was = {}; m.sq = 1; m.roll = 0; if (REAL) { this.gtex ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.12)'); g.addColorStop(.82, 'rgba(255,255,255,.025)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(); m.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.gtex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.glow.visible = false; s.add(m.glow); } if (labels[i]) { m.tag = this.tag(labels[i], race.regel === 'team' ? TEAMS[k.team].css : undefined); s.add(m.tag); } return m; });
    if (race.regel === 'team') this.K.forEach((m, i) => { m.wimpel = flagge(race.karts[i].team); m.wimpel.root.position.set(.56, .5, -1.02); m.root.add(m.wimpel.root); });
    if (race.regel === 'ko') { this.kehr = { ...kehrmaschine(), s: null, d: 0, holt: null, t: 0 }; s.add(this.kehr.root); }
    this.geist = geist && this.spuk(s, geist); if (race.solo) this.world.boxes.weg();
    this.lamp = null; if (race.T.tunnels.length) { this.lamp = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 46, 1.1); s.add(l); return l; }); } this.fogC = new THREE.Color(this.world.th.fog); this.gl = 0; this.wetV = 0;
    this.fx = new Particles(1800); this.fx.m.material.uniforms.h.value = this.h * this.pr; s.add(this.fx.m); this.world.boxes.onPop = (b, c) => { for (let i = 0; i < 12; i++) { const q = Math.random() * 6.28, u = 2 + Math.random() * 6; this.fx.add(b.x, b.y + 1.4, b.z, Math.cos(q) * u, 1 + Math.random() * 5, Math.sin(q) * u, .28, .5, i % 3 ? 0xffffff : c, 8); } };
    if (race.T.arena) { this.herzen = new Herzen(race.T, s, this.fx); this.krone = krone(); this.krone.visible = false; s.add(this.krone); }
    const proto = []; this.shots = [10, 12, 4, 12].map((n, t) => Array.from({ length: n }, () => { const e = t === 2 ? runner() : t === 3 ? roadSign() : null, m = e ? e.root : (proto[t] ??= itemModel(t ? ITEM.FASS : ITEM.BREZEL)).clone(); m.scale.setScalar([1.25, 1.35, 1.15, 1.25][t]); m.visible = false; m.parts = e; s.add(m); return m; }));
    this.ropes = race.karts.map(() => { const m = new THREE.Mesh(G.cyl(.07, .07, 1, 6), toon({ color: 0xffb02e })); m.visible = false; s.add(m); return m; });
    this.flash = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ color: 0xfff6a8, transparent: true, side: THREE.DoubleSide, depthWrite: false })); this.flash.rotation.x = -Math.PI / 2; this.flash.visible = false; s.add(this.flash);
    setFine(1); this.marks(s); this.lines(s); this.snapCam = true;
    // Marienkäfer und Schwimmringe stehen von Anfang an bereit, damit im Rennen nichts mehr gebaut wird
    for (const m of this.K) { m.bug = ladybug(); m.bug.away = 9; m.bug.root.visible = false; s.add(m.bug.root); if (race.T.waters.length) { m.ring = swimRing(); m.ring.sc = .01; m.ring.root.visible = false; m.root.add(m.ring.root); } }
    this.tidy(s);
  }
  // Three.js prüft ein Material jedes Mal komplett neu, wenn es zwischen einzelnen und vervielfachten Netzen wechselt oder doppelseitig durchsichtig ist.
  // Das kostet pro Bild viel Zeit und Speicher. Deshalb bekommen vervielfachte Netze eigene Fassungen.
  tidy(s) {
    const own = this.twins ??= new Map(), solo = new Set(); s.traverse(o => { const m = o.material; if (!m || Array.isArray(m)) return; if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; if (!o.isInstancedMesh) solo.add(m); });
    s.traverse(o => { const m = o.material; if (o.isInstancedMesh && o.castShadow) o.customDepthMaterial ??= this.depthI ??= new THREE.MeshDepthMaterial(); if (!o.isInstancedMesh || m.isShaderMaterial) return; const k = m.uuid + (o.instanceColor ? 'c' : ''); let t = own.get(k); if (!t) { if (!solo.has(m) && !own.has(m.uuid + (o.instanceColor ? '' : 'c'))) { own.set(k, m); return; } t = m.clone(); t.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) t.customProgramCacheKey = m.customProgramCacheKey; own.set(k, t); } o.material = t; });
  }
  // Zeichnet noch im Ladebildschirm alles einmal, was im Rennen vorkommen kann. Sonst lädt die Grafikkarte es erst, wenn es ins Bild kommt, und das ruckelt.
  async warm() {
    const s = this.scene, r = this.r, keep = [], dist = this.K.map(m => m.dist.material), n = this.fx.g.drawRange.count; if (!s) return;
    this.resize(); this.target(); this.cam.updateMatrixWorld(); r.setRenderTarget(this.post?.main ?? null); if (r.extensions.has('KHR_parallel_shader_compile')) await r.compileAsync(s, this.cam); if (this.scene !== s) return;
    s.traverse(o => { keep.push([o, o.visible, o.frustumCulled, o.count]); if (o.isLight) return; o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; }); this.fx.g.setDrawRange(0, 1);
    for (const mat of [FIG, GHOST]) { for (const m of this.K) m.dist.material = mat; this.draw(s); }
    keep.forEach(([o, v, f, c]) => { o.visible = v; o.frustumCulled = f; if (o.isInstancedMesh) o.count = c; }); this.K.forEach((m, i) => { m.dist.material = dist[i]; }); this.fx.g.setDrawRange(0, n); if (this.world.was) this.world.was = null;
    const gl = r.getContext(); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wartet, bis die Grafikkarte wirklich fertig ist
  }
  // Der Geist im Zeitrennen: erst nur die Tiefe, dann die Farbe. So sieht man durch ihn hindurch, aber nicht in ihn hinein
  spuk(s, ist) {
    const g = far(ist.driver, ist.kart, ist.reifen, ist.lack), root = new THREE.Group(), stoff = c => { const t = FIG.clone(); t.onBeforeCompile = FIG.onBeforeCompile; if (Object.hasOwn(FIG, 'customProgramCacheKey')) t.customProgramCacheKey = FIG.customProgramCacheKey; t.transparent = true; t.colorWrite = c; t.color.set(0xd6ecff); t.emissive?.set(0x4f9dff); t.emissiveIntensity = .75; return t; }, farbe = stoff(true);
    [stoff(false), farbe].forEach((t, i) => { const q = new THREE.Mesh(g, t); q.renderOrder = 4 + i; root.add(q); }); farbe.depthWrite = false; root.visible = false; s.add(root); return { root, farbe, ist, o: {} };
  }
  // Reifenspuren: ein Ringpuffer aus kurzen Streifen
  marks(s) { const n = this.mn = this.opt.quality ? 900 : 1, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 18), 3).setUsage(THREE.DynamicDrawUsage)); this.mk = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x14141f, transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); this.mk.frustumCulled = false; this.mi = 0; s.add(this.mk); }
  mark(m, i, a, b) { const L = m.trail ??= [], o = L[i]; if (!a) { L[i] = null; return; } if (o && Math.hypot(a[0] - o[0][0], a[2] - o[0][2]) < .5) return; L[i] = [a, b]; if (!o || this.mn < 2 || Math.hypot(a[0] - o[0][0], a[2] - o[0][2]) > 4) return; const P = this.mk.geometry.attributes.position, k = this.mi = (this.mi + 1) % this.mn; [o[0], o[1], b, o[0], b, a].forEach((v, j) => P.setXYZ(k * 6 + j, v[0], v[1], v[2])); P.addUpdateRange(k * 18, 18); P.needsUpdate = true; }
  // Tempolinien bei Schub, liegen als dünne Schicht vor der Kamera
  lines(s) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.sl = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 }, r: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform float t,a,r;float h(float n){return fract(sin(n*91.7)*4375.5);}void main(){vec2 p=vec2(v.x*r,v.y+.1);float an=atan(p.y,p.x)*14.,i=floor(an),f=abs(fract(an)-.5),d=length(p);float k=h(i+floor(t*16.)*3.1);float s=step(.55,k)*smoothstep(.2*k,.0,f)*smoothstep(.75+.4*h(i),1.55,d);gl_FragColor=vec4(1.,1.,1.,s*a);}' })); this.sl.frustumCulled = false; this.sl.renderOrder = 20; s.add(this.sl); }
  tag(text, farbe = '#0b57a4') { const c = document.createElement('canvas'); c.width = 384; c.height = 80; const x = c.getContext('2d'); x.font = '700 46px Barlow'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(text).width + 44; x.fillStyle = farbe; x.beginPath(); x.roundRect(192 - w / 2, 6, w, 68, 16); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#fff'; x.fillText(text, 192, 43); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, fog: false })); s.scale.set(4.2, .88, 1); return s; }

  // a = Anteil bis zum nächsten Rechenschritt, err = noch auszugleichende Abweichung online
  frame(dt, race, a, me, { err, back, demo } = {}) {
    this.resize(); const real = performance.now() / 1000, T = this.T, mk = race.karts[me];
    race.karts.forEach((k, i) => this.kart(k, this.K[i], a, dt, err?.[i], race, i === me && !demo));
    this.world.eye = this.cam.position; this.world.update((mk.clock - 1 + a) * DT, real, race);
    this.throws(race, a, real, dt); if (this.herzen) this.arena(race, dt, real, demo); if (this.kehr) this.fege(race, dt, real, demo ? null : mk);
    if (this.geist) { const G = this.geist, r = G.root, o = G.o, d = G.ist.at(mk.clock - 1 + a, o); r.visible = d; if (d) { r.position.set(o.x, o.y, o.z); G.neig = lerp(G.neig || 0, o.neig, 1 - Math.exp(-dt * 12)); r.rotation.set(G.neig, o.yaw, 0, 'YXZ'); G.farbe.opacity = clamp(.1 + (r.position.distanceTo(this.cam.position) - 5) / 22, .1, .8) * clamp(mk.clock / 60 + 1, 0, 1); } }
    if (this.world.grabs) this.world.grabs.forEach((g, i) => { const k = race.karts[i], m = this.K[i]; g.visible = !!k && k.crane > 0; if (g.visible) { g.position.copy(m.root.position); g.rotation.y = m.root.rotation.y; } });
    this.fx.step(dt); if (demo) this.demoCam(dt, race, me); else this.chase(dt, mk, this.K[me], back);
    // Karts direkt vor der Linse ausblenden, damit niemand die Sicht verdeckt
    if (!demo) this.K.forEach((m, i) => { if (i !== me && this.cam.position.distanceTo(m.root.position) < 5.2) m.root.visible = false; });
    const f = demo ? this.K[me].root.position : this.focus(this.K[me].root.position); this.sun.target.position.copy(f); this.sun.position.copy(f).add(this.sunDir);
    this.mood(dt, f);
    // Taucht das eigene Kart ab, während die Kamera noch über Wasser ist, wird die Oberfläche durchsichtig
    if (this.world.sea?.transparent) { const wl = this.world.th.water, deep = this.world.diveAt(mk.s, 40) && this.K[me].root.position.y + .2 < wl && this.cam.position.y > wl - .3; this.world.sea.opacity = lerp(this.world.sea.opacity, deep ? .34 : 1, 1 - Math.exp(-dt * 10)); }
    CLOCK.value = real; const bo = !demo && (mk.boost > 0 || mk.rocket > 0) ? .5 : 0, U = this.sl.material.uniforms; U.a.value = lerp(U.a.value, bo, 1 - Math.exp(-dt * 9)); U.t.value = real; U.r.value = this.w / this.h; this.sl.visible = U.a.value > .02;
    if (this.world.dome) this.world.dome.position.set(this.cam.position.x, 0, this.cam.position.z);
    if (this.post) this.post.speed = lerp(this.post.speed, demo ? 0 : bo * 2, 1 - Math.exp(-dt * 7)); this.cam.updateMatrixWorld(); this.world.cull(this.cam); this.draw(this.scene);
  }
  // Alles, was auf der Strecke unterwegs ist: Brezeln, Fässer, Gartenzwerge und Schilder
  throws(race, a, real, dt) {
    const T = this.T, free = this.shots.map(l => [...l]), seen = this.seen ??= new Map();
    for (const o of race.shots) {
      if (o.type === 4) continue; const m = free[o.type].pop(); if (!m) continue; const p = sample(T, o.s), x = o.x + o.vx * DT * (a - 1), z = o.z + o.vz * DT * (a - 1); m.visible = true;
      if (o.type === 0) { m.position.set(x, p.y + 1, z); m.rotation.set(-Math.PI / 2 + .3, 0, real * 14); }
      else if (o.type === 1) { m.position.set(x, p.y + .75, z); m.rotation.set(0, o.id, 0); }
      else if (o.type === 2) {                                            // rennt, hüpft und schlenkert mit den Beinen
        const w = real * 19 + o.id; m.position.set(x, ground(T, o.s, 0) > -900 ? p.y + Math.abs(Math.sin(w)) * .16 : p.y, z); m.rotation.set(.16, Math.atan2(o.vx, o.vz), Math.sin(w) * .09); m.parts.legs.forEach((l, i) => { l.rotation.x = Math.sin(w + i * Math.PI) * 1.05; }); m.parts.in_.rotation.y = Math.sin(w) * .16;
        if (Math.random() < dt * 26) this.fx.add(x, p.y + .15, z, (Math.random() - .5) * 2, 1 + Math.random(), (Math.random() - .5) * 2, .34, .45, 0xe9e2d2, 2, 1);
      } else {                                                            // fliegt im Bogen, landet und wippt nach
        const u = clamp((o.life - SIGN.life) / SIGN.fly, 0, 1), q = clamp((SIGN.life - o.life) / .7, 0, 1), way = Math.atan2(p.tx, p.tz); m.position.set(o.x, p.y + Math.sin(Math.PI * u) * 5, o.z); m.rotation.set(u ? 0 : Math.sin(q * 16) * .3 * (1 - q), way + Math.PI + u * 15, u ? 0 : Math.sin(real * 2 + o.id) * .02);
      }
      seen.set(o.id, [x, p.y, z, o.type, real]);
    }
    for (const [id, [x, y, z, t, w]] of seen) if (w !== real) { seen.delete(id); if (t === 2) this.puff(x, y + .7, z, [0xe0301e, 0x2b62c4, 0xf7f4ee]); else if (t === 3) this.puff(x, y + 1, z, [0xffcf14, 0x23222e, 0xffffff]); }
    for (const l of free) for (const m of l) m.visible = false;
  }
  // Arena: Lebkuchenherzen und die Krone über dem, der gerade führt
  arena(race, dt, real, demo) {
    this.herzen.update(real, race, this.K); const k = race.order[0], m = this.K[k.id].root, C = this.krone; C.visible = !demo && race.tick > 0 && k.herzS > 0 && m.visible; if (!C.visible) return;
    if (this.koenig !== k.id) { this.koenig = k.id; this.kt = 0; } this.kt = (this.kt || 0) + dt; const u = Math.min(1, this.kt / .45); C.position.set(m.position.x, m.position.y + 3 + Math.sin(real * 2.6) * .08 + (1 - u) * 2.5, m.position.z); C.rotation.y = real * 1.6; C.scale.setScalar(1.1 + (1 - u));
  }
  // Kehrmaschine im K.-o.-Rennen: fährt dem Letzten hinterher, kommt immer näher und fegt ihn am Ende von der Straße. Nur zum Anschauen, entschieden wird in sim.js
  fege(race, dt, real, mk) {
    const K = this.kehr, T = this.T, R = K.root, neu = race.karts.find((k, i) => k.raus && !this.K[i].gefegt); if (neu) { this.K[neu.id].gefegt = 1; if (race.tick - neu.raus < 2 * HZ) { K.holt = neu; K.t = 0; } }
    if (K.holt && (K.t += dt) > 1.15) K.holt = null; const z = K.holt ?? (race.koNoch > 1 ? race.letzter : null), nah = z === mk ? 13 : 8;
    const ziel = z ? z.s - (K.holt ? 1.4 - Math.min(3, K.t * 2.6) : clamp(5 + race.koZeit * 2.4, nah, 36)) : K.s, weit = K.s === null ? 1e9 : mod(ziel - K.s + T.len / 2, T.len) - T.len / 2;
    if (Math.abs(weit) > 170) K.s = ziel; else K.s += ((z && !K.holt ? Math.max(0, z.v) : 0) + clamp(weit * (K.holt ? 7 : 3), -22, 85)) * dt; K.s = mod(K.s, T.len);
    const w = sample(T, K.s).hw - (K.holt ? .4 : 1.9); K.d = lerp(K.d, clamp(z?.d ?? 0, -w, w), 1 - Math.exp(-dt * (K.holt ? 8 : 2.2))); const p = place(T, K.s, K.d), v = place(T, mod(K.s + 2, T.len), K.d); R.position.set(p.x, p.y + Math.abs(Math.sin(real * 15)) * .03, p.z); R.rotation.set(-Math.atan2(v.y - p.y, 2), p.yaw, Math.sin(real * 13) * .008, 'YXZ');
    K.teller.forEach((t, i) => { t.rotation.y = real * (i ? -9 : 9); }); K.walze.rotation.x = real * 14; K.licht.forEach((l, i) => { const an = Math.sin(real * 11 + i * Math.PI) > 0; l.scale.setScalar(an ? 1.25 : .8); l.material.color.set(an ? 0xffb52e : 0x8a4a10); });
    const c = this.cam.position; if (Math.hypot(c.x - p.x, c.z - p.z) < 60 && Math.random() < dt * (K.holt ? 90 : 34)) { const q = Math.random() * 2 - 1, s = Math.sin(p.yaw), o = Math.cos(p.yaw); this.fx.add(p.x + s * 2.7 + o * q * 1.4, p.y + .25, p.z + o * 2.7 - s * q * 1.4, o * q * 3 + s * 2, 1 + Math.random() * 2, -s * q * 3 + o * 2, .5, .7, 0xcfc4ae, 1, 1.4); }
  }
  puff(x, y, z, cols, n = 18, v = 8, size = .42) { const r = Math.random; for (let i = 0; i < n; i++) { const q = r() * 6.28, u = r() * v; this.fx.add(x, y, z, Math.cos(q) * u, 2 + r() * v * .8, Math.sin(q) * u, size * (.6 + r() * .7), .7, cols[r() * cols.length | 0], 14); } }
  // Was gerade am Kart hängt: Kuckucksuhr, Umleitungsschild, Strafzettel
  extras(k, m, x, y, z, yaw, dt, t, W, mine) {
    const U = m.uhr, c = k.uhr, near = m.root.visible && !(k.rocket > 0);
    if (U.root.visible = near && c > 0) {
      const u = 1 - Math.min(1, c / CLOCK_T), beat = Math.sin(this.tack(k, c) * Math.PI * 2), last = c < 2.2; U.root.rotation.set(0, Math.PI, beat * (.06 + u * .16)); U.root.scale.setScalar(.74 * (1 + (last ? .18 * Math.max(0, beat) : 0))); U.hand.rotation.z = -u * Math.PI * 2; U.hand2.rotation.z = -u * Math.PI / 2 - 1; U.vogel.position.z = last ? .26 + Math.abs(beat) * .22 : .02;
      if (last && Math.random() < dt * 30) this.fx.add(x, y + 2.6, z, (Math.random() - .5) * 3, 2 + Math.random() * 2, (Math.random() - .5) * 3, .3, .4, 0xff8a1f, 0, 0);
    }
    if (W.uhr > 0 && !c && !(k.uhrS > 0) && !k.fin) { this.puff(x, y + 1.6, z, [0xff8a1f, 0xffe45c, 0xffffff, 0x4a4a58], 46, 15, .95); this.puff(x, y + 1.6, z, [0x9c6433, 0x6d4122, 0x4f8f3a], 20, 11, .5); if (mine) this.shake = 1.1; }
    m.sign.visible = near && k.wirr > 0; if (k.wirr > 0) { m.sign.rotation.set(-.15, 0, Math.sin(t * 9) * .12); if (Math.random() < dt * 12) this.fx.add(x + Math.sin(t * 6) * .8, y + 2.6, z + Math.cos(t * 6) * .8, 0, .5, 0, .34, .4, 0xffcf14, 0); }
    // Der Strafzettel segelt aus der Luft heran und klatscht dem Fahrer an den Helm
    const Z = m.ticket, f = k.zettel - TICKET.on; if (Z.visible = near && k.zettel > 0) { if (f > 0) { const u = f / (TICKET.all - TICKET.on); Z.position.set(Math.sin(t * 3.1) * 2.2 * u, 1.7 + u * 7, -.5 + Math.cos(t * 2.3) * 1.6 * u - u * 2); Z.rotation.set(Math.sin(t * 4) * .9 * u - .2, t * 3 * u + Math.PI, Math.sin(t * 5) * .8 * u); Z.scale.setScalar(.75 + u * .8); } else { Z.position.set(0, 1.62, -.62); Z.rotation.set(.12 + Math.sin(t * 23) * .1, Math.PI, Math.sin(t * 17) * .07); Z.scale.setScalar(.62); } }
    W.uhr = c;
  }
  // Zählt die Schläge der Uhr. Sie tickt immer schneller
  tack(k, c) { const e = CLOCK_T - c; return e * 1.6 + e * e * .16; }
  // Licht und Dunst passen sich an, wenn die Kamera unter die Erde oder unter Wasser kommt
  mood(dt, f) {
    const w = this.world, c = this.cam.position; if (!this.T.tunnels.length && !this.T.waters.length) return; const n = w.near(c.x, c.z), g = w.gloom(n.s, c.y), k = 1 - Math.exp(-dt * 6); this.gl = lerp(this.gl, g.v, k); this.wetV = lerp(this.wetV, g.dive ? 1 : 0, 1 - Math.exp(-dt * 14)); const u = 1 - this.gl * .93, q = this.wetV, F = this.scene.fog;
    this.hemi.intensity = this.day[0] * (REAL ? u : 1 - this.gl * .45) * (1 + q * .5); this.sun.intensity = this.day[1] * (1 - this.gl) * (1 - q * .62); if (REAL) this.scene.environmentIntensity = this.day[2] * (1 - this.gl * .74) * (1 - q * .3);
    F.color.copy(this.fogC).lerp(this.tc ??= new THREE.Color(), 0); if (this.gl > .01) F.color.lerp(this.tc.set(g.lamp ?? 0x443830).multiplyScalar(.1), this.gl); if (q > .01) F.color.lerp(this.tc.set(w.th.river ? 0x1d6f6a : 0x0f7f9f), q); F.near = lerp(REAL ? 70 : 160, 2, q); F.far = lerp(lerp(REAL ? 640 : 760, 260, this.gl), 92, q);
    if (w.dome) w.dome.visible = q < .5; if (this.lamp) { if (g.lamp) this.lamp[0].color.set(g.lamp), this.lamp[1].color.set(g.lamp); this.lamp.forEach((l, i) => { const r = place(this.T, n.s + 9 + i * 26, 0); l.intensity = this.gl * (REAL ? 46 : 26); l.position.set(r.x, r.y + 4, r.z); }); }
  }
  focus(p) { this.fv ??= new THREE.Vector3(); return this.fv.set(p.x + Math.sin(this.cy) * 30, p.y, p.z + Math.cos(this.cy) * 30); }
  kart(k, m, a, dt, e, race, mine) {
    const R = m.root, fx = this.fx, x = lerp(k.px, k.x, a) + (e?.x || 0), y = lerp(k.py, k.y, a) + (e?.y || 0), z = lerp(k.pz, k.z, a) + (e?.z || 0), yaw = k.pyaw + wrap(k.yaw - k.pyaw) * a + (e?.yaw || 0), slip = lerp(k.pslip ?? k.slip, k.slip, a), W = m.was, rnd = Math.random;
    if (W.x !== undefined && Math.hypot(x - W.x, z - W.z) > 12) W.x = undefined;
    R.visible = !(k.dead > 0) || k.dead > 1.0; R.position.set(x, y, z); R.rotation.set(0, yaw - slip, 0, 'YXZ');
    if (k.raus) { const u = m.weg = (m.weg || 0) + dt, e = clamp((u - .42) / .45, 0, 1); if (e > 0 && !m.staub) { m.staub = 1; this.puff(x, y + .8, z, [0xcfc4ae, 0xe9e2d2, 0xffffff], 34, 9, .8); } R.visible = u < 5 && e < 1; R.position.y += Math.sin(e * Math.PI) * 1.3; m.eng = 1 - e; } else m.weg = m.staub = 0;
    const wt = k.clock * DT, p0 = sample(this.T, k.s), wet = this.T.waters.length, g = ground(this.T, k.s, k.d, p0) + (wet ? surf(this.T, k.s, k.d, wt) : 0), ga = ground(this.T, k.s + 1.4, k.d) + (wet ? surf(this.T, k.s + 1.4, k.d, wt) : 0), pit = k.air ? clamp(-k.vy * .02, -.3, .3) : g > -900 && ga > -900 ? -Math.atan2(ga - g, 1.4) * Math.cos(yaw - Math.atan2(p0.tx, p0.tz)) : 0; m.pitch += (pit - m.pitch) * Math.min(1, dt * 12); R.rotation.x = m.pitch;
    if (k.spin > 0) m.spin += dt * 12.5; else m.spin += -wrap(m.spin) * Math.min(1, dt * 9); if (k.trick) m.flip = Math.min(1, (m.flip || 0) + dt * 2.2); else m.flip = 0;
    // Beim Kreiseln und beim Sprung-Trick drehen sich die Räder sichtbar durch. Die Lenkung wird für das Bild geglättet, sonst ruckt sie im Takt der Rechenschritte
    const rund = (m.flip || 0) * m.flip * (3 - 2 * m.flip) * Math.PI * 2, wirbel = k.spin > 0 || m.flip > 0 && m.flip < 1; m.st = lerp(m.st || 0, k.st, 1 - Math.exp(-dt * 14)); m.dd = lerp(m.dd || 0, k.dd, 1 - Math.exp(-dt * 11)); m.slip = slip;
    m.sq += ((k.squash > 0 ? .28 : 1) - m.sq) * Math.min(1, dt * 14); R.scale.set(1 + (1 - m.sq) * .35, m.sq, 1 + (1 - m.sq) * .35); if (k.raus) { R.scale.multiplyScalar(Math.max(.02, m.eng)); R.rotation.y += (1 - m.eng) * 9; }
    const spd = Math.abs(k.v), t = performance.now() / 1000; m.car.rotation.y = m.spin + rund; m.car.rotation.z = lerp(m.car.rotation.z, m.st * .07 + m.dd * .1, Math.min(1, dt * 10)); m.car.position.y = spd > 1 && !k.air ? Math.abs(Math.sin(t * 21 + k.id)) * .025 : Math.sin(t * 34 + k.id) * .008;
    m.man.rotation.z = -m.st * .12 - m.dd * .14; m.man.rotation.y = -m.st * .18; m.man.position.y = m.flip ? .35 : .02;
    const ouch = k.spin > 0 || k.squash > 0 || k.dead > 0 || k.stall > 0, joy = k.boost > 0 || k.rocket > 0 || k.fin || k.trick, look = clamp(-m.st * .45 - m.dd * .3, -.7, .7); m.head.rotation.y = lerp(m.head.rotation.y, ouch ? Math.sin(t * 22) * .3 : look, Math.min(1, dt * 9)); m.head.rotation.z = m.st * .07 + m.dd * .09; m.head.rotation.x = joy ? -.08 : 0; m.eyes.position.x = clamp(look * .035, -.022, .022); [!ouch && !joy, !ouch && joy, ouch].forEach((v, i) => { m.mouths[i].visible = !!v; });
    m.rad.rotation.y = m.car.rotation.y; m.rad.visible = !(k.rocket > 0);
    // Sichtbar rollen: schneller als 15 rad/s wirkt ein Rad bei 60 Bildern wie stehend. In der Luft, beim Schleudern und unter der Presse drehen sie frei weiter
    const frei = wirbel || k.air || k.squash > 0, roll = frei ? 13 : clamp(k.v / .4, -15, 15);
    for (const w of m.W) { w.w.rotation.x += roll * dt; if (w.front) w.st.rotation.y = wirbel ? Math.sin(t * 14) * .5 : -m.st * .42 - m.dd * .1; }
    m.umbrella.visible = k.shield > 0 && !k.lift && (k.shield > 1.5 || Math.sin(t * 24) > 0); m.umbrella.rotation.y = t * 3; m.rocket.visible = k.rocket > 0; m.car.visible = !(k.rocket > 0); if (k.rocket > 0) m.rocket.rotation.z = t * 5;
    this.extras(k, m, x, y, z, yaw, dt, t, W, mine);
    const away = Math.hypot(x - this.cam.position.x, z - this.cam.position.z) > [16, 24, 34, 48][this.opt.quality] && !mine && k.rocket <= 0; m.dist.visible = away || !m.own && k.rocket <= 0; m.dist.material = away ? FIG : GHOST; m.dist.rotation.copy(m.car.rotation); if (away) m.car.visible = false; for (const w of m.W) w.st.visible = !away;
    if (m.wimpel) { m.wimpel.root.visible = !(k.rocket > 0); m.wimpel.tuch.rotation.set(Math.sin(t * 7 + k.id) * .06, Math.sin(t * 9 + k.id) * (.12 + Math.min(.2, spd * .008)), 0); }
    if (m.tag) { m.tag.visible = R.visible; m.tag.position.set(x, y + 3.5, z); }
    // Marienkäfer: hält das Kart an Seilen, lässt los und fliegt weg
    if (m.bug) { const B = m.bug; if (k.lift > 0) { B.away = 0; B.root.position.set(x, y + 3.15 + Math.sin(t * 9) * .06, z); B.root.rotation.set(0, yaw, Math.sin(t * 5) * .06); } else B.away += dt; B.root.visible = B.away < 1.3; B.ropes.visible = B.away === 0; if (B.away > 0) { B.root.position.y += dt * (3 + B.away * 14); B.root.position.x += Math.sin(yaw) * dt * 5; B.root.position.z += Math.cos(yaw) * dt * 5; B.root.rotation.x = -.35; B.root.rotation.y += dt * 2; } for (const [w, s] of B.wing) w.rotation.z = s * (.45 + Math.sin(t * 95) * .55); }
    // Wasserfahrt: Schwimmring, Gischt und Kielwasser, unter Wasser Luftblasen
    const wz = this.T.waters.length && !k.dead ? zone(this.T.waters, this.T, k.s) : null, swim = !!wz && !wz.under && !away && k.rocket <= 0; 
    if (m.ring) { m.ring.sc = lerp(m.ring.sc, swim ? 1 : 0, Math.min(1, dt * 9)); m.ring.root.visible = m.ring.sc > .04; m.ring.root.scale.setScalar(Math.max(.01, m.ring.sc)); m.ring.root.position.y = .42; m.ring.prop.rotation.z += dt * (6 + spd * 2); }
    // Effekte
    const s = Math.sin(yaw - slip), c = Math.cos(yaw - slip), at = (lx, ly, lz) => [x + c * lx + s * lz, y + ly, z - s * lx + c * lz], some = n => rnd() < n * dt;
    if (m.glow) { const lv = k.dd && !k.air ? DRIFT_T.filter(q => k.charge >= q).length : 0, f = k.boost > 0 || k.rocket > 0, on = lv ? .55 + lv * .15 : f ? .7 : 0; m.gl = lerp(m.gl || 0, on, Math.min(1, dt * 12)); m.glow.visible = m.gl > .02 && R.visible; if (on) m.glow.material.color.set(lv ? SPARK[lv - 1] : 0xff8a2e); m.glow.material.opacity = m.gl * (.85 + rnd() * .3); m.glow.position.set(...at(0, .07, f && !lv ? -2 : -1)); m.glow.rotation.set(-Math.PI / 2 + m.pitch * 0, 0, 0); m.glow.scale.setScalar(lv ? 5.6 : 5); }
    if (k.dd && !k.air) { const lv = DRIFT_T.filter(q => k.charge >= q).length; for (const e2 of [-1, 1]) { if (some(38)) { const p = at(e2 * .75, .12, -.85); fx.add(...p, (rnd() - .5) * 2, 1.5 + rnd() * 1.5, (rnd() - .5) * 2, .3, .35, 0xf3f6fa, 0, 1.1); } if (lv && some(70 + lv * 14)) { const p = at(e2 * .75, .15, -.85); fx.add(...p, -s * 4 + (rnd() - .5) * 6, 2 + rnd() * 4, -c * 4 + (rnd() - .5) * 6, .22 + lv * .07, .34, SPARK[lv - 1], 16, 0, 3.4); } } }
    const slide = !k.air && !k.dead && !k.rocket && (k.dd || k.spin > 0 || k.clock > 0 && k.clock < 40); [[-.7, 0], [.7, 1]].forEach(([w, i]) => slide ? this.mark(m, i, at(w - .11, .05, -.72), at(w + .11, .05, -.72)) : this.mark(m, i, null)); m.lids.visible = (t * .7 + k.id * .37) % 2.6 < .09 || k.spin > 0 && Math.sin(t * 30) > 0;
    if (k.boost > 0 || k.rocket > 0) for (const e2 of [-1, 1]) if (some(k.rocket ? 90 : 60)) { const p = at(e2 * .3, .58, k.rocket ? -2 : -1.4); fx.add(...p, -s * 7 + (rnd() - .5) * 2, rnd() * 1.4, -c * 7 + (rnd() - .5) * 2, .5 + rnd() * .3, .28, [0xffe45c, 0xff8a1f, 0xff4a2e][rnd() * 3 | 0], 0, -1, 2.6); }
    const off = Math.abs(k.d) > p0.hw + .9; if (off && !k.air && spd > 6 && some(30)) fx.add(...at((rnd() - .5) * 1.4, .1, -.9), (rnd() - .5) * 2, 2 + rnd() * 2, (rnd() - .5) * 2, .4, .5, this.world.th.verge, 6, .8);
    if (k.clock < 0 && k.prev & 1 && some(24)) fx.add(...at(rnd() < .5 ? -.3 : .3, .55, -1.4), (rnd() - .5), 1.2, (rnd() - .5), .4, .6, 0xe8edf3, 0, 1);
    if (wz && !wz.under && !k.air && spd > 5 && !away) for (const e2 of [-1, 1]) { if (some(26)) fx.add(...at(e2 * 1.0, .15, .7), c * e2 * (2 + spd * .08) + (rnd() - .5) * 2, 2.5 + rnd() * spd * .12, -s * e2 * (2 + spd * .08) + (rnd() - .5) * 2, .32, .5, rnd() < .5 ? 0xffffff : 0xcfeeff, 12); if (some(16)) fx.add(...at(e2 * .55, .08, -1.7), (rnd() - .5), .3, (rnd() - .5), .5, .8, 0xe9f7ff, .5, .9); }
    if (wz && wz.under && !away && some(14)) fx.add(...at((rnd() - .5) * .8, 1.6, -.4), (rnd() - .5) * .8, 2.4 + rnd() * 1.6, (rnd() - .5) * .8, .12 + rnd() * .16, 1.4, 0xd8f6ff, -1);
    if (k.stall > 0 && some(30)) fx.add(...at(0, 1, .4), (rnd() - .5) * 2, 3, (rnd() - .5) * 2, .6, .7, 0x4a4a58, 0, 1.4);
    // Schleudern und Unfälle: dicke Rauchwolken von den Reifen
    const rauch = (e2, u, gross) => fx.add(...at(e2 * .8 + (rnd() - .5) * .4, .2, u), (rnd() - .5) * 2.4, .6 + rnd() * 1.8, (rnd() - .5) * 2.4, gross * (.7 + rnd() * .6), .9 + rnd() * .5, rnd() < .5 ? 0xf1f2f4 : 0xb9bdc6, -.4, 2.2);
    if ((k.spin > 0 || k.squash > 2.1) && !k.dead && !away) for (const e2 of [-1, 1]) { if (some(34)) rauch(e2, -.75, .6); if (some(12)) rauch(e2, .75, .45); }
    if (k.spin > (W.spin || 0) + .1 || k.squash > (W.squash || 0) + .1) for (let i = 0; i < 16; i++) rauch(i % 2 ? 1 : -1, (rnd() - .5) * 2, .9);
    if (k.spin > 0 && some(26)) { const q = t * 7 + rnd(); fx.add(x + Math.cos(q) * .7, y + 2.5, z + Math.sin(q) * .7, 0, .6, 0, .38, .35, 0xffe45c); }
    const burst = (n, cols, v, size) => { for (let i = 0; i < n; i++) { const q = rnd() * 6.28, u = rnd() * v; fx.add(x, y + 1, z, Math.cos(q) * u, 2 + rnd() * v * .8, Math.sin(q) * u, size * (.6 + rnd() * .7), .7, cols[rnd() * cols.length | 0], 14); } };
    if (k.spin > (W.spin || 0) + .1) { burst(22, [0xffe45c, 0xff8a1f, 0xffffff], 9, .5); if (mine) this.shake = .5; }
    // Neue Turbostufe: Funkenkranz an den Hinterrädern. Beim Loslassen ein Feuerstoß nach hinten, je Stufe kräftiger
    { const lv = k.dd ? DRIFT_T.filter(q => k.charge >= q).length : 0; if (lv > (W.lv || 0) && k.dd) for (const e2 of [-1, 1]) for (let i = 0; i < 9 + lv * 4; i++) { const q = rnd() * 6.28, u = 2 + rnd() * (3 + lv * 1.5); fx.add(...at(e2 * .75, .3, -.85), Math.cos(q) * u, 1.5 + rnd() * 4, Math.sin(q) * u, .26 + lv * .07, .45, i % 4 ? SPARK[lv - 1] : 0xffffff, 10, 0, 3.4); }
      if (!k.dd && W.lv && k.boost > (W.boost || 0) + .1) { for (let i = 0; i < 12 + W.lv * 8; i++) fx.add(...at((rnd() - .5) * 1.2, .5, -1.5), -s * (6 + rnd() * 9) + (rnd() - .5) * 5, rnd() * 3, -c * (6 + rnd() * 9) + (rnd() - .5) * 5, .34 + W.lv * .08, .5, i % 3 ? SPARK[W.lv - 1] : 0xffe45c, 2, -.6, 3); } }
    if (k.squash > (W.squash || 0) + .1) { burst(26, [0xc9ced8, 0xffffff], 10, .7); if (mine) this.shake = .8; }
    if (k.dead > 0 && !(W.dead > 0) && this.world.th.water !== undefined) for (let i = 0; i < 30; i++) fx.add(x + (rnd() - .5) * 3, this.world.th.water, z + (rnd() - .5) * 3, (rnd() - .5) * 6, 8 + rnd() * 9, (rnd() - .5) * 6, .7, 1.1, i % 2 ? 0xffffff : 0x8fdcff, 18);
    if (k.fin && !W.fin && !race.quiet) burst(70, [0xe22b26, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xffffff], 13, .4);
    if (k.emp > (W.emp || 0) + .1) { this.fk = k.id; if (mine) this.shake = .3; } if (this.fk === k.id) { const u = 1 - k.emp / .7; this.flash.visible = k.emp > 0; this.flash.position.set(x, y + .7, z); this.flash.scale.setScalar(Math.max(.1, 24 * u)); this.flash.material.opacity = 1 - u * .8; if (!k.emp) this.fk = -1; }
    const rope = this.ropes[k.id]; rope.visible = false; if (k.pull > 0) { let o = null; const weit = q => this.T.arena ? Math.hypot(q.x - k.x, q.z - k.z) : q.prog - k.prog; for (const q of race.karts) if (q !== k && q.slow > 0 && weit(q) > 0 && (!o || weit(q) < weit(o))) o = q; if (o) { const A = new THREE.Vector3(x, y + .8, z), B = this.K[o.id].root.position.clone(); B.y += .8; const L = A.distanceTo(B); if (L < 95) { rope.visible = true; rope.position.copy(A).lerp(B, .5); rope.scale.set(1, L, 1); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); } } }
    Object.assign(W, { x, z, spin: k.spin, squash: k.squash, roul: k.roul, dead: k.dead, fin: k.fin, emp: k.emp, lv: k.dd ? DRIFT_T.filter(q => k.charge >= q).length : 0, boost: k.boost });
  }
  // Automatisch: schwenkt mit dem Kart mit. Frei: Maus oder rechter Stick drehen, danach kehrt sie zurück.
  chase(dt, k, m, back) {
    const p = m.root.position, L = this.look, yaw = (k.raus ? k.yaw : m.root.rotation.y) + (m.slip ?? k.slip) * .55, snap = this.snapCam; this.snapCam = false;
    this.cy += wrap(yaw - this.cy) * (snap ? 1 : 1 - Math.exp(-dt * (k.dd ? 4.2 : 7))); L.idle += dt; if (!this.opt.free || L.idle > 1.1) { const q = Math.exp(-dt * 3.4); L.x *= q; L.y *= q; }
    const boost = k.boost > 0 || k.rocket > 0, D = this.dist = lerp(this.dist ?? 7, k.raus ? 13 : k.crane ? 10 : boost ? 7.9 : 7, 1 - Math.exp(-dt * 5)), a = this.cy + (back ? Math.PI : 0) + L.x, H = this.hoch = snap && !k.raus ? 0 : lerp(this.hoch || 0, k.raus ? 1 : 0, 1 - Math.exp(-dt * 4)), el = clamp(.33 + L.y + H * .4, .06, 1.1);
    this.ty = snap ? p.y : lerp(this.ty, p.y, 1 - Math.exp(-dt * 11)); const c = this.cam.position; c.set(p.x - Math.sin(a) * D * Math.cos(el), this.ty + 1.35 + D * Math.sin(el), p.z - Math.cos(a) * D * Math.cos(el));
    const n = this.world.near(c.x, c.z), floor = (n.e < 2 ? n.y : this.world.height(c.x, c.z, n)) + .6; if (!inGap(this.T, n.s)) c.y = Math.max(c.y, floor + surf(this.T, n.s, 0, k.clock * DT));
    const tz = this.world.tunnelAt(n.s) || this.world.tunnelAt(k.s); if (tz) { c.y = Math.min(c.y, Math.min(n.y, p.y) + tz.h - 1.5); const q = project(this.T, c.x, c.z, n.s), l = q.p.hw + this.T.shoulder - .4; if (Math.abs(q.d) > l) { const o = Math.abs(q.d) - l, e = Math.sign(q.d); c.x += q.p.tz * e * o; c.z -= q.p.tx * e * o; } }
    this.shake = Math.max(0, this.shake - dt * 1.6); if (this.shake && this.opt.shake !== false) { c.x += (Math.random() - .5) * this.shake * .5; c.y += (Math.random() - .5) * this.shake * .5; }
    this.cam.up.set(0, 1, 0); this.cam.lookAt(p.x + Math.sin(a) * 3, this.ty + 1.75, p.z + Math.cos(a) * 3);
    const fov = boost ? 82 : 68; if (Math.abs(this.cam.fov - fov) > .05) { this.cam.fov = lerp(this.cam.fov, fov, 1 - Math.exp(-dt * 6)); this.cam.updateProjectionMatrix(); }
  }
  demoCam(dt, race, me) {
    this.dt = (this.dt || 0) + dt; const p = this.K[me].root.position, a = this.dt * .11, k = race.karts[me], y = this.K[me].root.rotation.y + Math.PI + Math.sin(a) * .9; this.cy += wrap(y - this.cy) * (this.snapCam ? 1 : 1 - Math.exp(-dt * 1.6)); this.snapCam = false;
    const c = this.cam.position, D = 8.5; c.set(p.x - Math.sin(this.cy) * D, p.y + 2.8 + Math.sin(a * 1.7) * .8, p.z - Math.cos(this.cy) * D); const n = this.world.near(c.x, c.z); if (!inGap(this.T, n.s)) c.y = Math.max(c.y, n.y + .8);
    const rx = Math.cos(this.cy), rz = -Math.sin(this.cy); this.cam.lookAt(p.x + rx * 2.6, p.y + 1.6, p.z + rz * 2.6); if (this.cam.fov !== 58) { this.cam.fov = 58; this.cam.updateProjectionMatrix(); }
  }
  mouse(dx, dy) { if (!this.opt.free) return; this.look.x = clamp(this.look.x - dx, -Math.PI, Math.PI); this.look.y = clamp(this.look.y + dy, -.3, .8); this.look.idle = 0; }

  // Werkstatt: Fahrer und Kart auf der Drehscheibe
  openGarage(driver, kart, reifen = 0, lack = 0) {
    if (!this.garage) {
      this.clear(); const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x2f8fd6); this.lights(s, { sun: 0xfff3d6, sunDir: [.45, .8, .6] }, 8); if (REAL) this.surround(s, null, 0x9fb0c2); const b = new Build();
      b.add(G.cyl(30, 30, .2, 40), 0x1f78bd, 0, -.62, 0); b.add(G.cyl(3, 3.2, .5, 48), 0xffffff, 0, -.27, 0); b.add(G.cyl(3.02, 3.02, .16, 48), 0xe22b26, 0, -.2, 0); b.add(G.cyl(2.8, 2.8, .1, 48), 0xffcf1f, 0, -.03, 0); s.add(b.mesh()); this.garage = { s, a: 0 };
    }
    const g = this.garage; if (g.d === driver && g.k === kart && g.r === reifen && g.l === lack) return; if (g.m) { g.s.remove(g.m.root); this.free(g.m.root); } g.m = kartModel(driver, kart, true, false, reifen, lack); g.s.add(g.m.root); g.d = driver; g.k = kart; g.r = reifen; g.l = lack; g.pop = 0;
  }
  frameGarage(dt) {
    CLOCK.value = performance.now() / 1000; this.resize(); const g = this.garage; g.m.lids.visible = performance.now() % 3100 < 120; g.a += dt * .55; g.pop = Math.min(1, g.pop + dt * 3.5); g.m.root.rotation.y = g.a + .5; const u = 1 - (1 - g.pop) ** 3; g.m.root.scale.setScalar(.7 + .3 * u + Math.sin(u * Math.PI) * .08); this.cam.fov = 40; this.cam.updateProjectionMatrix();
    const wide = this.w / this.h > 1.2, D = wide ? 9.4 : 11; this.cam.position.set(0, 2.7, D); this.cam.lookAt(0, 1.15, 0); if (wide) this.cam.setViewOffset(this.w, this.h, -this.w * .3, 0, this.w, this.h); this.sun.position.copy(this.sunDir); this.draw(g.s); this.cam.clearViewOffset();
  }
  // Siegerehrung: Podest vor dem Startbogen der gerade gefahrenen Strecke. Die ersten drei stehen mit ihren Karts darauf
  openPodest(top, art) {
    const s = this.scene, T = this.T, q = this.opt.quality; for (const m of this.K) for (const o of [m.root, m.tag, m.glow, m.bug?.root]) if (o) o.visible = false; for (const o of [...this.ropes, ...this.shots.flat(), this.flash, this.mk, this.sl, this.geist?.root, this.krone]) if (o) o.visible = false;
    const P = this.podest = podest(art), p = place(T, -13, 0); P.root.position.set(p.x, p.y, p.z); P.root.rotation.y = p.yaw + Math.PI; s.add(P.root); setFine([.55, .75, 1, 1][q]);
    P.K = top.map((r, i) => { const m = kartModel(r.driver, r.kart, true, false, r.reifen, r.lack), [x, y] = PLATZ[i]; m.root.position.set(x, y, 0); m.root.rotation.y = [0, .32, -.32][i]; m.mouths.forEach((e, j) => { e.visible = j === 1; }); P.root.add(m.root); return m; }); setFine(1); P.t = 0; P.next = 0; this.tidy(s); P.root.updateMatrixWorld(true);
  }
  framePodest(dt) {
    this.resize(); const P = this.podest, R = P.root, t = P.t += dt, real = performance.now() / 1000, C = this.cam, at = (x, y, z) => R.localToWorld(new THREE.Vector3(x, y, z)), f = R.position;
    // Erst der Dritte, dann der Zweite, dann der Sieger, danach alle drei. Die Fahrt dazwischen ist weich
    const n = P.K.length, folge = [2, 1, 0].filter(i => i < n), zug = 1.7, k = Math.min(folge.length, Math.floor(t / zug)), u = clamp((t - k * zug) / .7, 0, 1), e = u * u * (3 - 2 * u), dreh = Math.sin(t * .16) * .55;
    const blick = i => i < folge.length ? (([x, y]) => [x * .8 + (x ? Math.sign(x) * 1.2 : 1.4), y + 2.1, 7.4, x, y + .62, 0])(PLATZ[folge[i]]) : [Math.sin(dreh) * 14, 4.9, Math.cos(dreh) * 14, 0, 1.35, 0], A = blick(Math.max(0, k - 1)), B = blick(k), v = A.map((a, i) => lerp(a, B[i], k ? e : 1));
    C.position.copy(at(v[0], v[1], v[2])); C.up.set(0, 1, 0); C.lookAt(at(v[3], v[4], v[5])); C.fov = 46; C.updateProjectionMatrix();
    P.K.forEach((m, i) => { const w = real * (2.2 + i * .3) + i; m.car.position.y = Math.abs(Math.sin(w * 1.6)) * .07; m.man.rotation.z = Math.sin(w) * .13; m.head.rotation.y = Math.sin(w * .7) * .35; m.head.rotation.x = -.12; m.lids.visible = (real * .7 + i * .37) % 2.6 < .09; }); P.pokal.rotation.y = real * .9;
    // Konfetti: ein Schuss für jeden Platz, danach regnet es weiter
    const bunt = [0xe22b26, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xffffff, 0xff7ab8], rnd = Math.random, stueck = (q, vx, vy, vz, l) => this.fx.add(q.x, q.y, q.z, vx, vy, vz, .2 + rnd() * .16, l, bunt[rnd() * 6 | 0], 5.5, 0);
    if (P.next <= folge.length && t > P.next * zug) { for (const x of [-6.6, 6.6]) for (let i = 0; i < (P.next === folge.length - 1 ? 110 : 45); i++) stueck(at(x, 1, 1.5), (rnd() - .5) * 7, 7 + rnd() * 8, (rnd() - .5) * 7, 2.6); P.next++; }
    if (t > zug * folge.length) for (let i = 0; i < 3; i++) if (rnd() < dt * 26) stueck(at((rnd() - .5) * 20, 11, (rnd() - .5) * 9), (rnd() - .5) * 2, -.5, (rnd() - .5) * 2, 3);
    this.fx.step(dt); this.world.eye = C.position; this.world.update(real, real, null); this.sun.target.position.copy(f); this.sun.position.copy(f).add(this.sunDir); CLOCK.value = real; this.mood(dt, f); if (this.world.dome) this.world.dome.position.set(C.position.x, 0, C.position.z); if (this.post) this.post.speed = 0; C.updateMatrixWorld(); this.world.cull(C); this.draw(this.scene);
  }
  // Kleine Bilder für Auswahl und Anzeige, einmal beim Start erzeugt
  // Bilder der Items für Anzeige und Hinweise. Fahrer und Karts liegen fertig unter bilder/ (werkzeug/bilder)
  pictures() {
    const S = 192, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50), out = { drivers: DRIVERS.map((_, i) => `bilder/fahrer-${i}.webp`), karts: KARTS.map((_, i) => `bilder/kart-${i}.webp`), items: [null] }; s.add(new THREE.HemisphereLight(0xffffff, 0xb8c4d8, 1.9)); const l = new THREE.DirectionalLight(0xfff3d6, 2.4); l.position.set(2, 4, 5); s.add(l); setStyle(this.opt.quality); if (REAL) { this.surround(s, null, 0x9fb0c2); s.children[0].intensity = .7; }
    this.r.setPixelRatio(1); this.r.setSize(S, S, false); this.r.setClearColor(0, 0); const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const shot = o => { s.add(o); this.r.setRenderTarget(null); this.r.render(s, c); s.remove(o); x.clearRect(0, 0, S, S); x.drawImage(this.r.domElement, 0, 0, S, S); return cv.toDataURL('image/png'); };
    for (let i = 1; i < ITEMS.length; i++) { const m = itemModel(i); c.position.set(0, 1, 4.6); c.lookAt(0, -.02, 0); if (i === ITEM.BREZEL) { m.rotation.x = -.15; } out.items.push(shot(m)); }
    { const m = kehrmaschine().root; m.scale.setScalar(.47); m.position.y = -.68; m.rotation.y = -.62; const g = new THREE.Group(); g.add(m); out.kehr = shot(g); }
    for (const n of ['herz', 'gold']) { const m = new THREE.Mesh(herzGeo(n === 'gold'), MAT); m.rotation.y = -.35; c.position.set(0, .15, 4.6); c.lookAt(0, .05, 0); out[n] = shot(m); }
    this.w = 0; this.resize(true); return out;
  }
}
