// Schreibt Strecke und Kart aus dem bisherigen Spiel als GLB (Netze), PNG (Schilder) und JSON (Streckendaten, Instanzen, Materialien).
// Achsen: GLB bleibt in three.js-Achsen (y oben, Meter). Alles im JSON steht schon in Unreal-Achsen (z oben, Zentimeter).
import * as THREE from 'three';
const { gfx } = window;
const rund = (v, n = 4) => +v.toFixed(n);
const srgb = c => c <= 0 ? 0 : c < .0031308 ? c * 12.92 : Math.min(1, 1.055 * c ** (1 / 2.4) - .055);
const post = async (name, data) => { const r = await fetch('/' + name, { method: 'POST', body: data }); if (!r.ok) throw new Error(name); };
export const ort = v => [rund(v.x * 100, 2), rund(v.z * 100, 2), rund(v.y * 100, 2)];

class Materialien {
  constructor(prefix) { this.p = prefix; this.map = new Map(); this.tex = new Map(); this.list = []; this.warten = []; }
  bild(t) {
    const img = t.image; let n = this.tex.get(t.uuid); if (n) return n; n = `T_${this.p}_${this.tex.size}`; this.tex.set(t.uuid, n);
    let c = img; if (!c.toBlob) { c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); }
    this.warten.push(new Promise((ok, no) => c.toBlob(b => b ? post(n + '.png', b).then(ok, no) : no(new Error(n)), 'image/png'))); return n;
  }
  // Beschreibt ein three.js-Material so, dass Unreal es auf eines der eigenen Grundmaterialien abbilden kann
  von(o) {
    const m = o.material, a = o.geometry.attributes, key = m.uuid + !!a.kind + !!a.color + !!o.instanceColor; let e = this.map.get(key); if (e) return e;
    const ck = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : '', d = { farbe: m.color ? m.color.toArray().map(v => rund(v)) : [1, 1, 1] };
    if (m.isShaderMaterial) { d.art = m.blending === THREE.AdditiveBlending ? 'strahl' : 'auslassen'; if (m.uniforms.c) d.farbe = m.uniforms.c.value.toArray(); }
    else if (ck === 'water' || ck === 'swell') { d.art = 'wasser'; d.welle = ck === 'swell' ? 1 : 0; }
    else if (ck.startsWith('road')) d.art = 'strasse';
    else if (ck.startsWith('ink') || m.side === THREE.BackSide) d.art = 'auslassen';
    else if (m.isMeshBasicMaterial) d.art = m.blending === THREE.AdditiveBlending ? 'auslassen' : m.map ? 'schild' : 'leucht';
    else if (m.map) d.art = 'bild'; else d.art = m.transparent ? 'glas' : 'welt';
    d.bewegt = ck.startsWith('detail') ? +ck.slice(6).split(',')[1] : ck.startsWith('weg') ? 5 : 0;
    d.ecken = m.vertexColors && a.color ? 1 : 0; d.inst = o.instanceColor ? 1 : 0; d.beidseitig = m.side === THREE.DoubleSide ? 1 : 0; d.deckkraft = m.transparent ? m.opacity : 1;
    if (m.roughness !== undefined) d.rau = m.roughness; if (m.metalness) d.metall = m.metalness; if (m.emissive && m.emissive.getHex()) d.glut = m.emissive.toArray().map(v => rund(v * m.emissiveIntensity));
    if (m.map && d.art !== 'auslassen') { d.tex = this.bild(m.map); d.kachel = m.map.wrapS === THREE.RepeatWrapping ? 1 : 0; d.uv = [m.map.repeat.x, m.map.repeat.y, m.map.offset.x, m.map.offset.y]; d.flipY = m.map.flipY ? 1 : 0; }
    const gleich = JSON.stringify(d); e = this.list.find(q => q.key === gleich); if (!e) { e = { key: gleich, name: `${d.art}_${this.list.length}`, ...d }; this.list.push(e); } this.map.set(key, e); return e;
  }
}
class Netz {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.k = []; this.i = []; }
  dazu(g, M, mat) {
    const P = g.attributes.position, N = g.attributes.normal, C = mat.ecken ? g.attributes.color : null, U = g.attributes.uv, K = g.attributes.kind, Z = g.attributes.zusatz, idx = g.index, n = idx ? idx.count : P.count, neu = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(M), dreht = M.determinant() < 0;
    const start = Math.max(0, g.drawRange.start), ende = Math.min(n, g.drawRange.count === Infinity ? n : start + g.drawRange.count), L = [];
    for (let j = start; j < ende; j++) {
      const a = idx ? idx.getX(j) : j; let b = neu.get(a);
      if (b === undefined) {
        b = this.p.length / 3; neu.set(a, b); v.fromBufferAttribute(P, a).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
        if (N) v.fromBufferAttribute(N, a).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); if (!(v.lengthSq() > .5)) v.set(0, 1, 0); this.n.push(v.x, v.y, v.z);
        if (C) this.c.push(srgb(C.getX(a)), srgb(C.getY(a)), srgb(C.getZ(a)), 1); else this.c.push(1, 1, 1, 1);
        this.u.push(U ? U.getX(a) : 0, U ? U.getY(a) : 0); this.k.push(K ? Math.round(K.getX(a)) : 0, Z ? Z.getX(a) : 0);
      } L.push(b);
    }
    for (let j = 0; j + 2 < L.length; j += 3) if (dreht) this.i.push(L[j], L[j + 2], L[j + 1]); else this.i.push(L[j], L[j + 1], L[j + 2]);
  }
}
// Schlanker GLB-Schreiber. teile: [{ name, stuecke: Map(Materialname -> Netz) }]
function glb(teile) {
  const bin = [], J = { asset: { version: '2.0', generator: 'GermanKart' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{}] }; let off = 0; const mats = new Map();
  const acc = (arr, type, comp, target, extra = {}) => { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; J.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.length, target }); bin.push(b, new Uint8Array(pad)); off += b.length + pad; J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: comp, count: arr.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type], type, ...extra }); return J.accessors.length - 1; };
  for (const t of teile) {
    const primitives = []; for (const [mat, z] of t.stuecke) {
      if (!z.i.length) continue; if (!mats.has(mat)) { mats.set(mat, J.materials.length); J.materials.push({ name: mat }); }
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < z.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], z.p[i]); hi[i % 3] = Math.max(hi[i % 3], z.p[i]); }
      const f = a => Math.fround(a); primitives.push({ material: mats.get(mat), indices: acc(new Uint32Array(z.i), 'SCALAR', 5125, 34963), attributes: { POSITION: acc(new Float32Array(z.p), 'VEC3', 5126, 34962, { min: lo.map(f), max: hi.map(f) }), NORMAL: acc(new Float32Array(z.n), 'VEC3', 5126, 34962), TEXCOORD_0: acc(new Float32Array(z.u), 'VEC2', 5126, 34962), TEXCOORD_1: acc(new Float32Array(z.k), 'VEC2', 5126, 34962), COLOR_0: acc(new Float32Array(z.c), 'VEC4', 5126, 34962) } });
    }
    if (!primitives.length) continue; J.meshes.push({ name: t.name, primitives }); J.nodes.push({ name: t.name, mesh: J.meshes.length - 1 }); J.scenes[0].nodes.push(J.nodes.length - 1);
  }
  J.buffers[0].byteLength = off; let js = new TextEncoder().encode(JSON.stringify(J)); const pad = (4 - js.length % 4) % 4, q = new Uint8Array(js.length + pad).fill(32); q.set(js); js = q;
  const kopf = new Uint32Array([0x46546C67, 2, 12 + 8 + js.length + 8 + off, js.length, 0x4E4F534A]), mitte = new Uint32Array([off, 0x004E4942]); return new Blob([kopf, js, mitte, ...bin]);
}
const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

// Findet alles, was sich von allein bewegt (Riesenrad, Bahnen, Achterbahn, Fontänen), und zeichnet die Wege als Stützpunkte auf
function bewegtes(W, weglassen, HZ = 10, DAUER = 60) {
  const lauf = t => { for (const f of W.tick) f(t); }, alle = [], lesen = o => { o.updateWorldMatrix(true, false); return o.matrixWorld.elements.slice(); }, fern = (a, b) => { let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(a[i] - b[i]) * (i > 11 ? 1 : 8)); return d; };
  W.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !weglassen.has(o) && sichtbar(o)) alle.push(o); }); lauf(0); const a = alle.map(lesen); lauf(1.3); const b = alle.map(lesen); lauf(7.1); const c = alle.map(lesen);
  const M = alle.filter((o, i) => fern(a[i], b[i]) + fern(a[i], c[i]) > .01), wege = M.map(() => []); for (let k = 0; k <= DAUER * HZ + 1; k++) { lauf(k / HZ); M.forEach((o, i) => wege[i].push(lesen(o))); }
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), X = new THREE.Matrix4();
  return M.map((o, i) => { const w = wege[i]; let n = 0, best = 1e9; for (let k = 30; k <= DAUER * HZ; k++) { const d = fern(w[0], w[k]) + fern(w[1], w[k + 1]); if (d < best - .02) { best = d; n = k; } } // beste Schleifenlänge suchen
    const t = [], ende = w[n]; for (let k = 0; k < n; k++) { X.fromArray(w[k].map((v, j) => v + (w[0][j] - ende[j]) * k / n)).decompose(p, q, s); t.push(...ort(p), rund(-q.x, 5), rund(-q.z, 5), rund(-q.y, 5), rund(q.w, 5), rund(s.x), rund(s.z), rund(s.y)); } return { o, hz: HZ, n, sprung: rund(best, 2), t }; });
}
export async function strecke(W, T, name, weglassen = new Set()) {
  for (const f of W.tick) f(3); // bewegte Dinge einmal an ihren Platz stellen
  W.root.updateMatrixWorld(true); const mat = new Materialien(name), zellen = new Map(), inst = [], instNetze = [], weg = {}; let j = 0;
  const beweger = bewegtes(W, weglassen), bNetze = [], bListe = [], tropfen = new Set(); { const L = []; W.root.traverse(o => { if (o.isInstancedMesh && !weglassen.has(o)) L.push(o); }); const lies = t => { for (const f of W.tick) f(t); return L.map(o => o.instanceMatrix.array.slice()); }, a = lies(0), b = lies(1.3); L.forEach((o, i) => { if (a[i].some((v, k) => Math.abs(v - b[i][k]) > .01)) tropfen.add(o); }); } for (const f of W.tick) f(3); W.root.updateMatrixWorld(true);
  for (const b of beweger) { const m = mat.von(b.o); if (m.art === 'auslassen') continue; const id = `B_${name}_${bNetze.length}`, z = new Netz(); z.dazu(b.o.geometry, new THREE.Matrix4(), m); bNetze.push({ name: id, stuecke: new Map([[m.name, z]]) }); bListe.push({ netz: id, hz: b.hz, n: b.n, sprung: b.sprung, t: b.t }); weglassen.add(b.o); }
  W.root.traverse(o => {
    if (!o.isMesh || !sichtbar(o) || weglassen.has(o)) return; const m = mat.von(o); if (m.art === 'auslassen') { weg[o.material.type] = (weg[o.material.type] || 0) + 1; return; }
    if (o.isInstancedMesh) {
      const n = o.instanceMatrix.array.length / 16, pack = W.packs?.find(p => p.m === o || p.f === o); if (pack && pack.f === o) return; const src = pack ? pack.src : o.instanceMatrix.array, col = pack ? pack.col : o.instanceColor?.array, zahl = pack ? pack.n : o.count; if (!zahl) return;
      const id = `I_${name}_${j++}`, z = new Netz(); z.dazu(o.geometry, new THREE.Matrix4(), m); instNetze.push({ name: id, stuecke: new Map([[m.name, z]]) });
      const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), t = [], f = [];
      for (let i = 0; i < zahl; i++) { M.fromArray(src, i * 16).premultiply(o.matrixWorld).decompose(p, q, s); if (Math.abs(s.x * s.y * s.z) < 1e-9) continue; t.push(...ort(p), rund(-q.x, 5), rund(-q.z, 5), rund(-q.y, 5), rund(q.w, 5), rund(s.x), rund(s.z), rund(s.y)); if (col) f.push(rund(col[i * 3]), rund(col[i * 3 + 1]), rund(col[i * 3 + 2])); }
      let fern = false; for (let i = 0; i < t.length; i += 10) if (Math.abs(t[i]) + Math.abs(t[i + 1]) > 1) { fern = true; break; } if (!fern) { weg.ohnePlatz = (weg.ohnePlatz || 0) + 1; instNetze.pop(); return; }
      if (t.length) inst.push({ netz: id, mat: m.name, t, f, ...(tropfen.has(o) ? { fontaene: 1 } : {}) }); return;
    }
    o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld), gross = m.art === 'wasser' ? 400 : 110, zelle = `${m.art === 'wasser' ? 'W' : 'Z'}_${name}_${Math.floor(c.x / gross) + 50}_${Math.floor(c.z / gross) + 50}`;
    if (!zellen.has(zelle)) zellen.set(zelle, new Map()); const S = zellen.get(zelle); if (!S.has(m.name)) S.set(m.name, new Netz()); S.get(m.name).dazu(o.geometry, o.matrixWorld, m);
  });
  await Promise.all(mat.warten); const A = [...zellen].map(([n, s]) => ({ name: n, stuecke: s }));
  await post(`${name}_Welt.glb`, glb(A)); await post(`${name}_Dinge.glb`, glb(instNetze)); await post(`${name}_Bewegt.glb`, glb(bNetze)); await post(`${name}_Bewegt.json`, JSON.stringify({ teile: bListe, fontaenen: (W.jets || []).map(([x, z]) => ort({ x, y: 0, z })) }));
  const R = a => Array.from(a, v => rund(v, 4)), tr = { name, step: T.step, len: T.len, n: T.N, shoulder: T.shoulder, x: R(T.x), y: R(T.y), z: R(T.z), hw: R(T.hw), tx: R(T.tx), tz: R(T.tz), k: Array.from(T.k, v => rund(v, 6)), boxes: T.boxes, ramps: T.ramps, pads: T.pads, stacks: T.stacks, oil: T.oil, waters: T.waters, tunnels: T.tunnels };
  const lichter = W.pools.map(([x, y, z, r, , c]) => { const f = new THREE.Color(c); return { ort: ort({ x, y, z }), radius: r, farbe: [f.r, f.g, f.b].map(v => rund(v)) }; });
  const aus = { strecke: tr, thema: W.th, materialien: mat.list.map(({ key, ...d }) => d), instanzen: inst, lichter, zellen: A.map(a => a.name) }; await post(`${name}.json`, JSON.stringify(aus));
  return { zellen: A.length, inst: inst.map(i => [i.netz, i.mat, i.t.length / 10].join(' ')), mats: mat.list.length, weg, bewegt: bListe.map(b => [b.netz, b.n, b.sprung].join(' ')) };
}
export async function kart(K, name) {
  K.root.updateMatrixWorld(true); const mat = new Materialien(name), inv = new THREE.Matrix4(), teile = [];
  const nimm = (n, wurzel, filter = () => true, bezug = wurzel) => { inv.copy(bezug.matrixWorld).invert(); const S = new Map(); wurzel.traverse(o => { if (!o.isMesh || !filter(o) || !sichtbar(o)) return; const m = mat.von(o); if (m.art === 'auslassen') return; if (!S.has(m.name)) S.set(m.name, new Netz()); S.get(m.name).dazu(o.geometry, inv.clone().multiply(o.matrixWorld), m); }); teile.push({ name: `${name}_${n}`, stuecke: S }); };
  const unter = (o, p) => { for (; o; o = o.parent) if (o === p) return true; return false; };
  nimm('Aufbau', K.car, o => !unter(o, K.man)); nimm('Koerper', K.man, o => !unter(o, K.head)); nimm('Kopf', K.head); nimm('Rad', K.W[1].st);
  await Promise.all(mat.warten); await post(`${name}.glb`, glb(teile));
  const w = K.W.map(q => ({ ort: ort(q.st.position), s: rund(q.st.scale.x), vorn: q.front })); await post(`${name}.json`, JSON.stringify({ materialien: mat.list.map(({ key, ...d }) => d), raeder: w, mann: ort(K.man.position), kopf: ort(K.head.position), teile: teile.map(t => t.name) }));
  return teile.map(t => [t.name, [...t.stuecke].map(([m, z]) => m + ':' + z.i.length / 3)].join(' '));
}

// Einzelne Dinge in eine Datei: liste = { Netzname: Objekt }
export async function dinge(name, liste) {
  const mat = new Materialien(name), teile = [];
  for (const [n, wurzel] of Object.entries(liste)) { wurzel.updateMatrixWorld(true); const S = new Map(); wurzel.traverse(o => { if (!o.isMesh || !sichtbar(o)) return; const m = mat.von(o); if (m.art === 'auslassen') return; if (!S.has(m.name)) S.set(m.name, new Netz()); S.get(m.name).dazu(o.geometry, o.matrixWorld, m); }); teile.push({ name: `${name}_${n}`, stuecke: S }); }
  await Promise.all(mat.warten); await post(`${name}.glb`, glb(teile)); await post(`${name}.json`, JSON.stringify({ materialien: mat.list.map(({ key, ...d }) => d), teile: teile.map(t => t.name) }));
  return teile.map(t => [t.name, [...t.stuecke].map(([m, z]) => m + ':' + z.i.length / 3)].join(' '));
}
// Kleine freigestellte Bilder für die Anzeige
export async function bilder(name, liste, S = 192) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(S, S, false); r.setClearColor(0, 0); const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50), l = new THREE.DirectionalLight(0xfff3d6, 2.4); l.position.set(2, 4, 5); s.add(new THREE.HemisphereLight(0xffffff, 0xb8c4d8, 1.9), l); c.position.set(0, 1, 4.6); c.lookAt(0, -.02, 0);
  for (const [n, o] of Object.entries(liste)) { s.add(o); r.render(s, c); s.remove(o); await post(`T_${name}_${n}.png`, await new Promise(ok => r.domElement.toBlob(ok, 'image/png'))); } r.dispose(); return Object.keys(liste).length;
}
// Schneidet Klänge aus den Sammeldateien des bisherigen Spiels
export async function klaenge(namen) {
  const K = await (await fetch('/audio/klang.json')).json(), ac = new OfflineAudioContext(1, 48000, 48000), b = await ac.decodeAudioData(await (await fetch('/audio/effekte.ogg')).arrayBuffer()), da = [];
  for (const name of namen) {
    if (!K.effekte[name]) continue; const [a, l] = K.effekte[name], sr = b.sampleRate, n = Math.round(l * sr), o = Math.round(a * sr), B = new DataView(new ArrayBuffer(44 + n * 2)), W = (p, t) => [...t].forEach((c, i) => B.setUint8(p + i, c.charCodeAt(0))), C = [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i));
    W(0, 'RIFF'); B.setUint32(4, 36 + n * 2, true); W(8, 'WAVEfmt '); B.setUint32(16, 16, true); B.setUint16(20, 1, true); B.setUint16(22, 1, true); B.setUint32(24, sr, true); B.setUint32(28, sr * 2, true); B.setUint16(32, 2, true); B.setUint16(34, 16, true); W(36, 'data'); B.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) B.setInt16(44 + i * 2, Math.max(-1, Math.min(1, C.reduce((s, q) => s + (q[o + i] || 0), 0) / C.length)) * 32767, true); await post(`S_${name}.wav`, B.buffer); da.push(name);
  } return da;
}
