// Item-Kisten: schillernde Glaskästen mit Fragezeichen, die schweben, sich drehen und beim Durchfahren zerspringen
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import { G, Build, toon, ink } from './gfx.js';

const COLORS = [0xff3b4e, 0xffb400, 0x21c45a, 0x1f9bff, 0xb14bff].map(c => new THREE.Color(c)), PI = Math.PI, SIZE = 1.7;
const SHARDS = 180, MARKS = 10, PER_BOX = 16;
let tex; // Muster im Glas: kleine Brezeln und Sterne im Rautenraster
function patternTexture() {
  if (tex) return tex; const c = document.createElement('canvas'), n = c.width = c.height = 512, g = c.getContext('2d'), star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  const brezel = (x, y, r) => { g.lineWidth = r * .3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * .62, y + r * .62); g.bezierCurveTo(x - r * .1, y + r * .1, x + r * 1.5, y - r * .35, x + r * .62, y - r * .72); g.bezierCurveTo(x + r * .2, y - r * .9, x, y - r * .5, x, y - r * .3); g.bezierCurveTo(x, y - r * .5, x - r * .2, y - r * .9, x - r * .62, y - r * .72); g.bezierCurveTo(x - r * 1.5, y - r * .35, x + r * .1, y + r * .1, x + r * .62, y + r * .62); g.stroke(); };
  g.fillStyle = g.strokeStyle = '#fff'; for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) { const px = 60 + x * 98 + (y % 2) * 49, py = 48 + y * 83; if (px > n - 30) continue; (x + y) % 2 ? star(px, py, 30) : brezel(px, py, 30); }
  tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; return tex;
}
const GLASS_VERT = `varying vec2 u; varying vec3 n, v, tint, w; void main() { u = uv; tint = instanceColor; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); w = position / HALF; n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); v = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }`.replace('HALF', (SIZE / 2 - .05).toFixed(3));
// Klares Glas, dessen Farbe mit dem Blickwinkel wandert. Kanten glänzen, ein Lichtstreifen läuft über die Flächen.
const GLASS_FRAG = `uniform sampler2D map; uniform float t; varying vec2 u; varying vec3 n, v, tint, w;
vec3 rainbow(float h) { return .52 + .48 * cos(6.2832 * (h + vec3(0., .33, .67))); }
void main() {
  float front = gl_FrontFacing ? 1. : 0., face = abs(dot(normalize(n), normalize(v))), rim = pow(1. - face, 2.);
  vec3 a = abs(w); float mid = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)), edge = smoothstep(.8, .95, mid);
  float h = w.y * .3 + (w.x - w.z) * .18 + face * .4 + t * .07, m = texture2D(map, u * .62 + .02).r, s = fract((w.x + w.y * 1.5 + w.z) * .2 - t * .3), streak = smoothstep(0., .05, s) * smoothstep(.17, .1, s);
  vec3 c = mix(tint * 1.25, rainbow(h + tint.r * .6 + tint.b * .25), .6); c = mix(c, rainbow(h + .3) * 1.15, m * .75);
  float glint = .55 + .45 * sin((w.x - w.y + w.z) * 3. + t * 2.2); c = mix(c, vec3(1.), edge * glint * .85 + streak * .35 * front + rim * .2);
  float al = mix(.46, .2, front) + m * mix(.3, .22, front) + edge * .6 + rim * .3 + streak * .22 * front;
  gl_FragColor = vec4(c, min(al, .95));
  #include <colorspace_fragment>
}`;
// Fragezeichen wie aus einem Teigstrang gerollt, der Punkt ist ein Stern
function markGeo() {
  const b = new Build(), P = [[-.3, .24], [-.24, .47], [0, .58], [.25, .47], [.29, .22], [.12, .04], [0, -.08], [0, -.24]].map(([x, y]) => new THREE.Vector3(x, y, 0)), line = new THREE.CatmullRomCurve3(P), out = 0xffb01f, tip = .115;
  b.add(new THREE.TubeGeometry(line, 40, tip, 12), out); b.add(G.ball(tip * 1.12, 14, 10), out, ...P[0].toArray()); b.add(G.ball(tip * 1.02, 14, 10), out, ...P.at(-1).toArray());
  for (const e of [-1, 1]) b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => p.clone().setZ(e * .068))), 40, .072, 8), 0xfffbe8);
  const S = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? .105 : .2; S.lineTo ? (i ? S.lineTo(Math.cos(a) * q, Math.sin(a) * q) : S.moveTo(Math.cos(a) * q, Math.sin(a) * q)) : 0; } S.closePath();
  const st = new THREE.ExtrudeGeometry(S, { depth: .1, bevelSize: .035, bevelThickness: .05, bevelSegments: 2 }); st.translate(0, 0, -.05); b.add(st.index ? st : (() => { st.setIndex([...Array(st.attributes.position.count).keys()]); return st; })(), 0xffd84a, 0, -.53, 0);
  return b.geo();
}

export class Boxes {
  constructor(T, root) {
    this.T = T; const n = T.boxes.length, o = this.o = new THREE.Object3D();
    const inst = (g, m, k) => { const q = new THREE.InstancedMesh(g, m, k); q.frustumCulled = false; root.add(q); return q; };
    this.glassMat = new THREE.ShaderMaterial({ uniforms: { map: { value: patternTexture() }, t: { value: 0 } }, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.glass = inst(new RoundedBoxGeometry(SIZE - .1, SIZE - .1, SIZE - .1, 4, .2), this.glassMat, n); this.glass.renderOrder = 2; T.boxes.forEach((_, i) => this.glass.setColorAt(i, this.color(i)));
    // Fragezeichen in den Kisten und danach die, die beim Zerspringen aufsteigen
    const mg = markGeo(); this.mark = inst(mg, toon({ vertexColors: true, emissive: 0xffa81e, emissiveIntensity: .38 }), n + MARKS); this.markInk = inst(mg, ink(.045), n + MARKS); this.mark.castShadow = true;
    // Splitter und aufsteigende Fragezeichen kommen aus festen Vorräten
    const tri = new THREE.CylinderGeometry(.3, .3, .07, 3); this.shards = inst(tri, new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false }), SHARDS); this.shards.renderOrder = 3;
    this.bits = Array.from({ length: SHARDS }, (_, i) => { this.shards.setColorAt(i, COLORS[0]); return { life: 0 }; }); this.nb = 0;
this.marks = Array.from({ length: MARKS }, () => ({ life: 0 })); this.nm = 0;
    this.scale = new Float32Array(n).fill(1); this.vel = new Float32Array(n); this.on = new Array(n).fill(true); this.cool = new Float32Array(n); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < SHARDS; i++) this.shards.setMatrixAt(i, o.matrix);
  }
  color(i) { return COLORS[(i + Math.floor(i / 5) * 2) % COLORS.length]; }
  pop(i) {
    const b = this.T.boxes[i], c = this.color(i), R = Math.random, y = b.y + 1.4;
    for (let k = 0; k < PER_BOX; k++) { const j = this.nb = (this.nb + 1) % SHARDS, a = R() * PI * 2, v = 3 + R() * 6; Object.assign(this.bits[j], { life: .9, x: b.x + Math.cos(a) * .6, y: y + R() - .5, z: b.z + Math.sin(a) * .6, vx: Math.cos(a) * v, vy: 3 + R() * 6, vz: Math.sin(a) * v, r: R() * 6, w: 6 + R() * 12, s: .6 + R() * .9, floor: b.y + .08 }); this.shards.setColorAt(j, k % 2 ? c : COLORS[R() * 5 | 0]); } this.shards.instanceColor.needsUpdate = true;
    const m = this.marks[this.nm = (this.nm + 1) % MARKS]; Object.assign(m, { life: .75, x: b.x, y, z: b.z }); this.onPop?.(b, c.getHex());
  }
  // Im Zeitrennen gibt es keine Kisten
  weg() { this.leer = true; for (const m of [this.glass, this.mark, this.markInk]) m.visible = false; }
  update(real, race, eye) {
    if (this.leer) return;
    const dt = Math.min(.05, Math.max(0, real - (this.last ?? real))), o = this.o, T = this.T; this.last = real; this.glassMat.uniforms.t.value = real; const face = (x, z) => eye ? Math.atan2(eye.x - x, eye.z - z) : 0, put = j => { o.updateMatrix(); this.mark.setMatrixAt(j, o.matrix); this.markInk.setMatrixAt(j, o.matrix); };
    T.boxes.forEach((b, i) => {
      const on = !(race && race.boxT[i] > 0); this.cool[i] -= dt; if (!on && this.on[i] && this.cool[i] <= 0) { this.pop(i); this.cool[i] = .6; } this.on[i] = on;
      // Weg ist die Kiste sofort, zurück kommt sie federnd
      if (!on) { this.scale[i] = 0; this.vel[i] = 0; } else { this.vel[i] += ((1 - this.scale[i]) * 170 - this.vel[i] * 13) * dt; this.scale[i] += this.vel[i] * dt; }
      const w = real * 2.6 + i * 1.3, sq = Math.sin(w * 2) * .035, s = Math.max(.0001, this.scale[i]); o.position.set(b.x, b.y + 1.42 + Math.sin(w) * .2, b.z); o.rotation.set(Math.sin(w * .5) * .2, real * 1.3 + i * .7, Math.cos(w * .5) * .2); o.scale.set(s * (1 - sq), s * (1 + sq), s * (1 - sq)); o.updateMatrix(); this.glass.setMatrixAt(i, o.matrix);
      // Das Fragezeichen schaut immer zur Kamera und pendelt dabei leicht
      o.position.y -= .02; o.rotation.set(0, face(b.x, b.z) + Math.sin(real * 2 + i) * .45, Math.sin(real * 1.7 + i * 2) * .1); o.scale.setScalar(s * .92); put(i);
    });
    this.marks.forEach((m, j) => { m.life -= dt; const u = 1 - m.life / .75, on = m.life > 0; if (on) m.y += dt * 4.5 * (1 - u); o.position.set(m.x || 0, m.y || 0, m.z || 0); o.rotation.set(0, on ? face(m.x, m.z) + u * u * 6.28 : 0, 0); o.scale.setScalar(on ? (1 + .9 * Math.sin(Math.min(1, u * 1.6) * PI / 2)) * Math.min(1, (1 - u) * 4) : 0); put(T.boxes.length + j); });
    for (const m of [this.glass, this.mark, this.markInk]) m.instanceMatrix.needsUpdate = true;
    let any = false; this.bits.forEach((p, i) => {
      if (p.life <= 0) return; any = true; p.life -= dt; p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.floor && p.vy < 0) { p.y = p.floor; p.vy *= -.4; p.vx *= .6; p.vz *= .6; } p.r += p.w * dt;
      o.position.set(p.x, p.y, p.z); o.rotation.set(p.r, p.r * .7, p.r * .4); o.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 3) : 0); o.updateMatrix(); this.shards.setMatrixAt(i, o.matrix);
    }); if (any) this.shards.instanceMatrix.needsUpdate = true;
  }
}
