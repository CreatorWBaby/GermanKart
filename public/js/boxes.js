// Item-Kisten: bunte Glaskästen mit Fragezeichen, die schweben, sich drehen und beim Durchfahren zerspringen
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import { G, Build, MAT, ink } from './gfx.js';

const COLORS = [0xff3b4e, 0xffb400, 0x21c45a, 0x1f9bff, 0xb14bff].map(c => new THREE.Color(c)), PI = Math.PI, SIZE = 1.7;
const SHARDS = 180, MARKS = 10, PER_BOX = 16;
let tex; // weißes Fragezeichen mit dunklem Rand, aus der eigenen Spielschrift
function markTexture() {
  if (tex) return tex; const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d');
  g.translate(n / 2, n / 2); g.rotate(-.1); g.font = '196px Titan'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 34; g.strokeStyle = '#1c2340'; g.strokeText('?', 0, 14); g.fillStyle = '#fff'; g.fillText('?', 0, 8); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
const GLASS_VERT = `varying vec2 u; varying vec3 n, v, tint, w; void main() { u = uv; tint = instanceColor; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); w = position; n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); v = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }`;
// Rand leuchtet, ein Lichtstreifen wandert über die Fläche, das Fragezeichen bleibt deckend
const GLASS_FRAG = `uniform sampler2D map; uniform float t; varying vec2 u; varying vec3 n, v, tint, w; void main() {
  float front = gl_FrontFacing ? 1. : 0., rim = pow(1. - abs(dot(normalize(n), normalize(v))), 2.);
  float s = fract((w.x + w.y * 1.4 + w.z) * .22 - t * .35), streak = smoothstep(.0, .06, s) * smoothstep(.2, .12, s);
  vec3 c = tint * (.8 + .4 * u.y) + rim * .12 + streak * .35; float a = mix(.32, .46, front) + rim * .35 + streak * .25 * front;
  vec4 q = texture2D(map, (u - .5) * 1.12 + .5); float k = q.a * mix(.18, 1., front); c = mix(c, q.rgb, k); a = max(a, k);
  gl_FragColor = vec4(c, min(a, 1.)); #include <colorspace_fragment>
}`.replace('#include', '\n#include').replace('fragment>', 'fragment>\n');

export class Boxes {
  constructor(T, root) {
    this.T = T; const n = T.boxes.length, o = this.o = new THREE.Object3D(), h = SIZE / 2 - .04, b = new Build();
    // Heller Rahmen aus Kanten und dicken Ecken
    for (const x of [-h, h]) for (const y of [-h, h]) { b.add(G.box(.09, .09, SIZE - .3), 0xffffff, x, y, 0); b.add(G.box(.09, SIZE - .3, .09), 0xffffff, x, 0, y); b.add(G.box(SIZE - .3, .09, .09), 0xffffff, 0, x, y); for (const z of [-h, h]) b.add(G.rbox(.3, .3, .3, .09, 2), 0xffffff, x, y, z); }
    const frame = b.geo(), inst = (g, m, k) => { const q = new THREE.InstancedMesh(g, m, k); q.frustumCulled = false; root.add(q); return q; };
    this.glassMat = new THREE.ShaderMaterial({ uniforms: { map: { value: markTexture() }, t: { value: 0 } }, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.frame = inst(frame, MAT, n); this.frame.castShadow = true; this.edge = inst(frame, ink(.05), n); this.glass = inst(new RoundedBoxGeometry(SIZE - .1, SIZE - .1, SIZE - .1, 2, .12), this.glassMat, n); this.glass.renderOrder = 2;
    const pale = new THREE.Color(); T.boxes.forEach((_, i) => { const c = this.color(i); this.glass.setColorAt(i, c); this.frame.setColorAt(i, pale.copy(c).lerp(new THREE.Color(0xffffff), .12)); });
    // Splitter und aufsteigende Fragezeichen kommen aus festen Vorräten
    const tri = new THREE.CylinderGeometry(.3, .3, .07, 3); this.shards = inst(tri, new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false }), SHARDS); this.shards.renderOrder = 3;
    this.bits = Array.from({ length: SHARDS }, (_, i) => { this.shards.setColorAt(i, COLORS[0]); return { life: 0 }; }); this.nb = 0;
    this.marks = Array.from({ length: MARKS }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTexture(), transparent: true, depthWrite: false })); s.visible = false; s.life = 0; s.renderOrder = 4; root.add(s); return s; }); this.nm = 0;
    this.scale = new Float32Array(n).fill(1); this.vel = new Float32Array(n); this.on = new Array(n).fill(true); this.cool = new Float32Array(n); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < SHARDS; i++) this.shards.setMatrixAt(i, o.matrix);
  }
  color(i) { return COLORS[(i + Math.floor(i / 5) * 2) % COLORS.length]; }
  pop(i) {
    const b = this.T.boxes[i], c = this.color(i), R = Math.random, y = b.y + 1.4;
    for (let k = 0; k < PER_BOX; k++) { const j = this.nb = (this.nb + 1) % SHARDS, a = R() * PI * 2, v = 3 + R() * 6; Object.assign(this.bits[j], { life: .9, x: b.x + Math.cos(a) * .6, y: y + R() - .5, z: b.z + Math.sin(a) * .6, vx: Math.cos(a) * v, vy: 3 + R() * 6, vz: Math.sin(a) * v, r: R() * 6, w: 6 + R() * 12, s: .6 + R() * .9, floor: b.y + .08 }); this.shards.setColorAt(j, k % 4 ? c : COLORS[R() * 5 | 0]); } this.shards.instanceColor.needsUpdate = true;
    const m = this.marks[this.nm = (this.nm + 1) % MARKS]; m.life = .75; m.position.set(b.x, y, b.z); this.onPop?.(b, c.getHex());
  }
  update(real, race) {
    const dt = Math.min(.05, Math.max(0, real - (this.last ?? real))), o = this.o, T = this.T; this.last = real; this.glassMat.uniforms.t.value = real;
    T.boxes.forEach((b, i) => {
      const on = !(race && race.boxT[i] > 0); this.cool[i] -= dt; if (!on && this.on[i] && this.cool[i] <= 0) { this.pop(i); this.cool[i] = .6; } this.on[i] = on;
      // Weg ist die Kiste sofort, zurück kommt sie federnd
      if (!on) { this.scale[i] = 0; this.vel[i] = 0; } else { this.vel[i] += ((1 - this.scale[i]) * 170 - this.vel[i] * 13) * dt; this.scale[i] += this.vel[i] * dt; }
      const w = real * 2.6 + i * 1.3, sq = Math.sin(w * 2) * .035, s = Math.max(.0001, this.scale[i]); o.position.set(b.x, b.y + 1.42 + Math.sin(w) * .2, b.z); o.rotation.set(Math.sin(w * .5) * .2, real * 1.3 + i * .7, Math.cos(w * .5) * .2); o.scale.set(s * (1 - sq), s * (1 + sq), s * (1 - sq)); o.updateMatrix(); for (const m of [this.frame, this.edge, this.glass]) m.setMatrixAt(i, o.matrix);
    });
    for (const m of [this.frame, this.edge, this.glass]) m.instanceMatrix.needsUpdate = true;
    let any = false; this.bits.forEach((p, i) => {
      if (p.life <= 0) return; any = true; p.life -= dt; p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.floor && p.vy < 0) { p.y = p.floor; p.vy *= -.4; p.vx *= .6; p.vz *= .6; } p.r += p.w * dt;
      o.position.set(p.x, p.y, p.z); o.rotation.set(p.r, p.r * .7, p.r * .4); o.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 3) : 0); o.updateMatrix(); this.shards.setMatrixAt(i, o.matrix);
    }); if (any) this.shards.instanceMatrix.needsUpdate = true;
    for (const m of this.marks) { m.life -= dt; m.visible = m.life > 0; if (!m.visible) continue; const u = 1 - m.life / .75; m.position.y += dt * 4.5 * (1 - u); m.scale.setScalar(1.2 + 1.3 * Math.sin(Math.min(1, u * 1.6) * PI / 2)); m.material.opacity = Math.min(1, (1 - u) * 2.2); }
  }
}
