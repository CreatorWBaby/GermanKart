// Schreibt Strecke und Kart aus dem bisherigen Spiel als GLB (Netze), PNG (Schilder) und JSON (Streckendaten, Instanzen, Materialien).
// Achsen: GLB bleibt in three.js-Achsen (y oben, Meter). Alles im JSON steht schon in Unreal-Achsen (z oben, Zentimeter).
import * as THREE from 'three';
import { World } from '/js/world.js';
const { gfx } = window;
const rund = (v, n = 4) => +v.toFixed(n);
const srgb = c => c <= 0 ? 0 : c < .0031308 ? c * 12.92 : Math.min(1, 1.055 * c ** (1 / 2.4) - .055);
const post = async (name, data) => { const r = await fetch('/' + name, { method: 'POST', body: data }); if (!r.ok) throw new Error(name); };
export const ort = v => [rund(v.x * 100, 2), rund(v.z * 100, 2), rund(v.y * 100, 2)];

// Tunnelwände sind im bisherigen Spiel nur von einer Seite zu sehen; hier bekommen sie eine Rückseite
if (!World.prototype.portalAlt) {
  World.prototype.portalAlt = World.prototype.portal;
  World.prototype.portal = function (...a) {
    const n = this.root.children.length; this.portalAlt(...a); const m = this.root.children[n]; if (!m) return; const g = m.geometry.clone(), N = g.attributes.normal.array, I = g.index.array;
    for (let i = 0; i < N.length; i++) N[i] = -N[i]; for (let i = 0; i + 2 < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } const r = m.clone(); r.geometry = g; this.root.add(r);
  };
}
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
    else if (ck.startsWith('road')) { d.art = 'strasse'; d.belag = m.userData.belag ?? 0; }
    else if (ck.startsWith('ink') || (m.side === THREE.BackSide && !m.map)) d.art = 'auslassen';
    else if (m.isMeshBasicMaterial) d.art = m.blending === THREE.AdditiveBlending ? 'auslassen' : m.map ? 'schild' : m.transparent && m.opacity < .6 ? 'glas' : 'leucht';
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
    for (let j = 0; j < P.array.length; j++) if (!Number.isFinite(P.array[j])) { (window.kaputt ??= []).push([mat.name, P.count, j, g.type]); break; }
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
    // Lose Fassadenteile, die im bisherigen Spiel am Weltmittelpunkt über dem Start schweben, bleiben weg
    const lose = b => { const x = this.p[b * 3], y = this.p[b * 3 + 1], z = this.p[b * 3 + 2]; return Math.abs(x) < 6.5 && z > 3 && z < 6.5 && y > 4.8 && this.c[b * 4 + 1] > .85 && this.c[b * 4 + 2] < .93; };
    for (let j = 0; j + 2 < L.length; j += 3) if (C && L.length > 3000 && lose(L[j]) && lose(L[j + 1]) && lose(L[j + 2])) continue; else if (dreht) this.i.push(L[j], L[j + 2], L[j + 1]); else this.i.push(L[j], L[j + 1], L[j + 2]);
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
function bewegtes(W, weglassen, HZ = 10, DAUER = 200) {
  const lauf = t => { for (const f of W.tick) f(t); }, alle = [], lesen = o => { o.updateWorldMatrix(true, false); return o.matrixWorld.elements.slice(); }, fern = (a, b) => { let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(a[i] - b[i]) * (i > 11 ? 1 : 8)); return d; };
  W.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !weglassen.has(o) && sichtbar(o)) alle.push(o); }); lauf(0); const a = alle.map(lesen); lauf(1.3); const b = alle.map(lesen); lauf(7.1); const c = alle.map(lesen);
  const M = alle.filter((o, i) => fern(a[i], b[i]) + fern(a[i], c[i]) > .01), wege = M.map(() => []); for (let k = 0; k <= DAUER * HZ + 1; k++) { lauf(k / HZ); M.forEach((o, i) => wege[i].push(lesen(o))); }
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), X = new THREE.Matrix4();
  return M.map((o, i) => { const w = wege[i]; let n = 0, best = 1e9; for (let k = 30; k <= DAUER * HZ; k++) { const d = fern(w[0], w[k]) + fern(w[1], w[k + 1]); if (d < best - (k > 600 ? .6 : .02)) { best = d; n = k; } } // beste Schleifenlänge suchen
    // Findet sich keine Schleife: Gleitendes (Ballons) wird über die ganze Aufnahme sanft zurückgeführt, Springendes fängt einfach neu an
    let sprung = false; for (let k = 1; k < n && !sprung; k++) sprung = Math.hypot(w[k][12] - w[k - 1][12], w[k][13] - w[k - 1][13], w[k][14] - w[k - 1][14]) > 6; if (best > 1 && !sprung) n = DAUER * HZ; const t = [], ende = best > 1 && sprung ? w[0] : w[n]; for (let k = 0; k < n; k++) { X.fromArray(w[k].map((v, j) => v + (w[0][j] - ende[j]) * k / n)).decompose(p, q, s); t.push(...ort(p), rund(-q.x, 5), rund(-q.z, 5), rund(-q.y, 5), rund(q.w, 5), rund(s.x), rund(s.z), rund(s.y)); } return { o, hz: HZ, n, sprung: rund(best, 2), t }; });
}
// Viele gleiche Teile, die sich bewegen (Brunnentropfen, Wasserfall, Sitze im Kettenkarussell): ein Umlauf als Stützpunkte für jedes Teil
function schwarm(W, o, HZ = 12, DAUER = 90) {
  const lies = k => { for (const f of W.tick) f(k / HZ); o.updateWorldMatrix(true, false); return o.instanceMatrix.array.slice(0, o.count * 16); }, w = []; for (let k = 0; k <= DAUER * HZ; k++) w.push(lies(k));
  const weit = (a, b, i) => Math.hypot(a[i + 12] - b[i + 12], a[i + 13] - b[i + 13], a[i + 14] - b[i + 14]); let n = 0, best = 1e9; for (let k = 12; k <= DAUER * HZ; k++) { let d = 0; for (let i = 0; i < o.count * 16; i += 16) d += Math.min(3, weit(w[0], w[k], i)) / o.count; if (d < best - .02) { best = d; n = k; } }
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), t = []; for (let k = 0; k < n; k++) for (let i = 0; i < o.count; i++) { const j = i * 16, m = Array.from(w[k].slice(j, j + 16)); if (weit(w[0], w[n], j) < 3) for (let c = 12; c < 15; c++) m[c] += (w[0][j + c] - w[n][j + c]) * k / n; M.fromArray(m).premultiply(o.matrixWorld).decompose(p, q, s); t.push(...ort(p), rund(-q.x, 4), rund(-q.z, 4), rund(-q.y, 4), rund(q.w, 4), rund(s.x), rund(s.z), rund(s.y)); }
  return { hz: HZ, n, zahl: o.count, sprung: rund(best, 2), t };
}
// Was an der Rennuhr hängt, bekommt eine eigene Marke statt eines Weges: rollende Fässer, Hämmer, Züge, Lampen, Schranken, Kran-Greifer.
// Jeder Eintrag: [Art, Nummer, Objekt, Bezug]. Das Netz steht im Raum des Bezugs, der Bezug wird das Grundmaß des Akteurs
function hindernisse(W) {
  const L = []; (W.rollers || []).forEach(({ g, m, p }, i) => { if (p) m.rotation.z = 0; L.push(p ? ['pendel', i, m, m] : ['rolle', i, g, m]); });
  (W.presses || []).forEach(({ st, lamp, mark }, i) => { const q = lamp.parent.children.filter(o => o !== st && o !== mark && o.material === lamp.material || o === lamp); L.push(['stempel', i, st, st.parent], ['feld', i, mark, st.parent]); q.forEach(o => L.push(['ampel', i, o, st.parent])); });
  (W.rails || []).forEach(({ g, m, lamps, lim }, i) => { L.push(['zug', i, m, g, lim]); lamps.forEach(([l, a]) => L.push([a ? 'blink1' : 'blink0', i, l, l])); });
  (W.sonder || []).forEach(q => L.push(q)); // Laufbänder, Katapulte, Fontänen
  (W.tore || []).forEach((g, i) => L.push(['schranke', i, g, g])); if (W.grabs?.length) { W.grabs[0].visible = true; L.push(['greifer', 0, W.grabs[0], W.grabs[0]]); } return L;
}
export async function strecke(W, T, name, weglassen = new Set()) {
  for (const b of Object.values(W.boxes || {})) b?.traverse?.(o => weglassen.add(o)); W.update(3, 3, null); for (const q of W.presses || []) q.st.position.y = 0; for (const q of W.rails || []) { q.m.visible = true; q.m.position.z = 0; } const besonders = hindernisse(W); for (const [, , o] of besonders) o.traverse(q => weglassen.add(q)); for (const g of W.grabs || []) g.traverse(q => weglassen.add(q));
  for (const f of W.tick) f(3); // bewegte Dinge einmal an ihren Platz stellen
  W.root.updateMatrixWorld(true); const mat = new Materialien(name), zellen = new Map(), inst = [], instNetze = [], weg = {}; let j = 0;
  const schwaerme = []; const beweger = bewegtes(W, weglassen), bNetze = [], bListe = [], tropfen = new Set(); { const L = []; W.root.traverse(o => { if (o.isInstancedMesh && !weglassen.has(o)) L.push(o); }); const lies = t => { for (const f of W.tick) f(t); return L.map(o => o.instanceMatrix.array.slice()); }, a = lies(0), b = lies(1.3); L.forEach((o, i) => { if (a[i].some((v, k) => Math.abs(v - b[i][k]) > .01)) tropfen.add(o); }); } for (const f of W.tick) f(3); W.root.updateMatrixWorld(true);
  for (const b of beweger) { const m = mat.von(b.o); if (m.art === 'auslassen') continue; const id = `B_${name}_${bNetze.length}`, z = new Netz(); z.dazu(b.o.geometry, new THREE.Matrix4(), m); bNetze.push({ name: id, stuecke: new Map([[m.name, z]]) }); bListe.push({ netz: id, hz: b.hz, n: b.n, sprung: b.sprung, t: b.t }); weglassen.add(b.o); }
  for (const [art, nr, o, bezug, lim] of besonders) {
    const id = `B_${name}_${bNetze.length}`, S = new Map(), inv = bezug.matrixWorld.clone().invert(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); o.traverse(u => { if (!u.isMesh) return; const m = mat.von(u); if (m.art === 'auslassen') return; if (!S.has(m.name)) S.set(m.name, new Netz()); S.get(m.name).dazu(u.geometry, inv.clone().multiply(u.matrixWorld), m); });
    bezug.matrixWorld.decompose(p, q, s); bNetze.push({ name: id, stuecke: S }); bListe.push({ netz: id, art, nr, ...(lim ? { lim } : {}), hz: 1, n: 1, sprung: 0, t: [...ort(p), rund(-q.x, 5), rund(-q.z, 5), rund(-q.y, 5), rund(q.w, 5), rund(s.x), rund(s.z), rund(s.y)] });
  }
  W.root.traverse(o => {
    if (!o.isMesh || !sichtbar(o) || weglassen.has(o)) return; const m = mat.von(o); if (m.art === 'auslassen') { weg[o.material.type] = (weg[o.material.type] || 0) + 1; return; }
    if (o.isInstancedMesh) {
      const n = o.instanceMatrix.array.length / 16, pack = W.packs?.find(p => p.m === o || p.f === o); if (pack && pack.f === o) return; const src = pack ? pack.src : o.instanceMatrix.array, col = pack ? pack.col : o.instanceColor?.array, zahl = pack ? pack.n : o.count; if (!zahl) return;
      const id = `I_${name}_${j++}`, z = new Netz(); z.dazu(o.geometry, new THREE.Matrix4(), m); instNetze.push({ name: id, stuecke: new Map([[m.name, z]]) });
      const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), t = [], f = [];
      for (let i = 0; i < zahl; i++) { M.fromArray(src, i * 16).premultiply(o.matrixWorld).decompose(p, q, s); if (Math.abs(s.x * s.y * s.z) < 1e-9) continue; t.push(...ort(p), rund(-q.x, 5), rund(-q.z, 5), rund(-q.y, 5), rund(q.w, 5), rund(s.x), rund(s.z), rund(s.y)); if (col) f.push(rund(col[i * 3]), rund(col[i * 3 + 1]), rund(col[i * 3 + 2])); }
      let fern = false; for (let i = 0; i < t.length; i += 10) if (Math.abs(t[i]) + Math.abs(t[i + 1]) > 1) { fern = true; break; } if (!fern) { weg.ohnePlatz = (weg.ohnePlatz || 0) + 1; instNetze.pop(); return; }
      if (t.length && tropfen.has(o) && !W.jets?.length) schwaerme.push({ netz: id, ...schwarm(W, o) }); if (t.length) inst.push({ netz: id, mat: m.name, t, f, ...(tropfen.has(o) ? { fontaene: 1 } : {}) }); return;
    }
    o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld), gross = m.art === 'wasser' ? 400 : 110, zelle = `${m.art === 'wasser' ? 'W' : 'Z'}_${name}_${Math.floor(c.x / gross) + 50}_${Math.floor(c.z / gross) + 50}`;
    if (!zellen.has(zelle)) zellen.set(zelle, new Map()); const S = zellen.get(zelle); if (!S.has(m.name)) S.set(m.name, new Netz()); S.get(m.name).dazu(o.geometry, o.matrixWorld, m);
    // Kurventafeln bekommen auch hinten ihr Bild, sonst sieht man beim Anfahren oft nur die schwarze Rückseite
    const G4 = o.geometry.parameters; if (o.geometry.type === 'PlaneGeometry' && G4.width === 4.4 && G4.height === 2.2) S.get(m.name).dazu(o.geometry, o.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -.28)), m);
  });
  await Promise.all(mat.warten); const A = [...zellen].map(([n, s]) => ({ name: n, stuecke: s }));
  await post(`${name}_Welt.glb`, glb(A)); await post(`${name}_Dinge.glb`, glb(instNetze)); await post(`${name}_Bewegt.glb`, glb(bNetze)); await post(`${name}_Bewegt.json`, JSON.stringify({ teile: bListe, fontaenen: (W.jets || []).map(([x, z]) => ort({ x, y: 0, z })), schwaerme }));
  const R = a => Array.from(a, v => rund(v, 4)), tr = { name, step: T.step, len: T.len, n: T.N, shoulder: T.shoulder, x: R(T.x), y: R(T.y), z: R(T.z), hw: R(T.hw), tx: R(T.tx), tz: R(T.tz), k: Array.from(T.k, v => rund(v, 6)), boxes: T.boxes, ramps: T.ramps, pads: T.pads, stacks: T.stacks, oil: T.oil, waters: T.waters, tunnels: T.tunnels, ort: T.def.ort, land: T.def.name, tip: T.def.tip, gap: T.gap, abk: T.abk, eis: T.eis, belts: T.belts, rollers: T.rollers, presses: T.presses, trains: T.trains, gears: T.gears, tides: T.tides, winds: T.winds, runden: T.def.runden ?? 3, felsen: T.felsen, geysire: T.geysire, inseln: T.inseln, ...(T.q.some(v => v) ? { q: R(T.q) } : {}), bruecken: T.bruecken, fassung: T.def.fassung ?? 1, belag: [...T.belag.map(({ s, len, art }) => ({ s, len, art })), ...(W.th.boden ? [{ s: 0, len: T.len, art: W.th.boden }] : [])] };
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
export async function musik(lied, name) {
  const L = (await (await fetch('/audio/musik/lieder.json')).json())[lied], ac = new OfflineAudioContext(2, 48000, 48000), b = await ac.decodeAudioData(await (await fetch(`/audio/musik/${lied}.ogg`)).arrayBuffer()), sr = b.sampleRate, o = Math.round(L[0] * sr), n = Math.round((L[1] - L[0]) * sr), k = b.numberOfChannels, B = new DataView(new ArrayBuffer(44 + n * 2 * k)), W = (p, t) => [...t].forEach((c, i) => B.setUint8(p + i, c.charCodeAt(0))), C = [...Array(k)].map((_, i) => b.getChannelData(i));
  W(0, 'RIFF'); B.setUint32(4, 36 + n * 2 * k, true); W(8, 'WAVEfmt '); B.setUint32(16, 16, true); B.setUint16(20, 1, true); B.setUint16(22, k, true); B.setUint32(24, sr, true); B.setUint32(28, sr * 2 * k, true); B.setUint16(32, 2 * k, true); B.setUint16(34, 16, true); W(36, 'data'); B.setUint32(40, n * 2 * k, true);
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) B.setInt16(44 + (i * k + c) * 2, Math.max(-1, Math.min(1, C[c][o + i] || 0)) * 32767, true); await post(`S_Musik_${name}.wav`, B.buffer); return [lied, L, n / sr, k].join(' ');
}
export async function klaenge(namen, datei = 'effekte') {
  const K = await (await fetch('/audio/klang.json')).json(), ac = new OfflineAudioContext(1, 48000, 48000), b = await ac.decodeAudioData(await (await fetch('/audio/' + datei + '.ogg')).arrayBuffer()), da = [];
  for (const name of namen) {
    if (!K[datei][name]) continue; const [a, l] = K[datei][name], sr = b.sampleRate, n = Math.round(l * sr), o = Math.round(a * sr), B = new DataView(new ArrayBuffer(44 + n * 2)), W = (p, t) => [...t].forEach((c, i) => B.setUint8(p + i, c.charCodeAt(0))), C = [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i));
    W(0, 'RIFF'); B.setUint32(4, 36 + n * 2, true); W(8, 'WAVEfmt '); B.setUint32(16, 16, true); B.setUint16(20, 1, true); B.setUint16(22, 1, true); B.setUint32(24, sr, true); B.setUint32(28, sr * 2, true); B.setUint16(32, 2, true); B.setUint16(34, 16, true); W(36, 'data'); B.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) B.setInt16(44 + i * 2, Math.max(-1, Math.min(1, C.reduce((s, q) => s + (q[o + i] || 0), 0) / C.length)) * 32767, true); await post(`S_${name}.wav`, B.buffer); da.push(name);
  } return da;
}
// Alle Fahrer, Karts und Reifen einzeln, damit man sie im Spiel frei zusammenstellen kann. Flächen in der Berufsfarbe werden nicht fest eingefärbt:
// Farbe = Eckenfarbe + zusatz * Berufsfarbe. Dafür wird jedes Kart mit zwei Probefarben gebaut und verglichen
export async function fuhrpark(name = 'Fuhrpark') {
  const { BODIES, fahrwerk, MOTOREN, AUSPUFFE, AERO } = await import('/js/karts.js'), { GEPAECK } = await import('/js/gepaeck.js'), { size } = await import('/js/models.js'), { Build, FIG } = gfx, mat = new Materialien(name), teile = [], inv = new THREE.Matrix4();
  const netz = g => { const o = new THREE.Mesh(g, FIG); o.updateMatrixWorld(true); return o; };
  const nimm = (n, wurzeln, bezug, filter = () => true) => { if (bezug) inv.copy(bezug.matrixWorld).invert(); else inv.identity(); const S = new Map(); for (const w of wurzeln) w.traverse(o => { if (!o.isMesh || !filter(o) || !sichtbar(o)) return; const m = mat.von(o); if (m.art === 'auslassen') return; if (!S.has(m.name)) S.set(m.name, new Netz()); S.get(m.name).dazu(o.geometry, inv.clone().multiply(o.matrixWorld), m); }); teile.push({ name: `${name}_${n}`, stuecke: S }); };
  const unter = (o, p) => { for (; o; o = o.parent) if (o === p) return true; return false; }, A = new THREE.Color(0x000102), B = new THREE.Color(0xfffefd), bunt = [];
  // Jedes Grundteil merkt sich, zu welchem Bauteil es gehört: mit Marke Motor oder Auspuff, sonst nach seiner Lage Front, Mitte oder Heck
  const markiert = c => { const q = new Build(); q.teil = null; q.wer = []; for (const fn of ['add', 'tri', 'geo2']) { const alt = q[fn]; q[fn] = function (...a) { const v = q.wer.length; alt.apply(q, a); const n = q.p.length / 3; if (n > v) { let u = 1e9, o = -1e9; for (let j = v; j < n; j++) { const z = q.p[j * 3 + 2]; u = Math.min(u, z); o = Math.max(o, z); } const m = (u + o) / 2, w = q.teil ?? (m > .5 && u > -.1 ? 'Front' : m < -.56 && o < .1 ? 'Heck' : 'Kart'); for (let j = v; j < n; j++) q.wer.push(w); } return q; }; } return q; };
  const auszug = (g, wer, w) => { const nr = new Map(), ix = []; for (let j = 0; j < g.index.count; j++) { const v = g.index.getX(j); if (wer[v] !== w) continue; if (!nr.has(v)) nr.set(v, nr.size); ix.push(nr.get(v)); } if (!ix.length) return null; const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const d = new a.array.constructor(nr.size * a.itemSize); for (const [v, z] of nr) for (let c = 0; c < a.itemSize; c++) d[z * a.itemSize + c] = a.array[v * a.itemSize + c]; n.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize, a.normalized)); } n.setIndex(ix); return n; };
  const BAU = [...BODIES.map((f, i) => [i, (q, c) => { q.as(gfx.PAT.gloss, () => f(q, c)); fahrwerk(q, c, i); }]), ...Object.entries({ Motor: MOTOREN, Auspuff: AUSPUFFE, Aero: AERO }).flatMap(([n, L]) => L.map((f, i) => [n + i, f]))];
  BAU.forEach(([i, f]) => {
    const marken = [], [a, b] = [0x000102, 0xfffefd].map(c => { const q = markiert(c); f(q, c); marken.push(q.wer); return q.p.length ? q.geo() : null; }); if (!a) return; const ca = a.attributes.color, cb = b.attributes.color; if (ca.count !== cb.count) throw new Error('Kart ' + i);
    const c = new Float32Array(ca.count * 3), z = new Float32Array(ca.count); let n = 0; for (let j = 0; j < ca.count; j++) { const t = (cb.getY(j) - ca.getY(j)) / (B.g - A.g), u = Math.abs(t) < .004 ? 0 : t; z[j] = u; n += u > 0; c[j * 3] = Math.max(0, ca.getX(j) - u * A.r); c[j * 3 + 1] = Math.max(0, ca.getY(j) - u * A.g); c[j * 3 + 2] = Math.max(0, ca.getZ(j) - u * A.b); }
    a.setAttribute('color', new THREE.BufferAttribute(c, 3)); a.setAttribute('zusatz', new THREE.BufferAttribute(z, 1)); if (typeof i === 'string') nimm(i, [netz(a)]); else for (const w of ['Kart', 'Front', 'Heck']) { const g = auszug(a, marken[0], w); if (g) nimm(`${w}${i}`, [netz(g)]); } bunt.push(Math.round(n / ca.count * 100));
  });
// Für die Gesten in der Werkstatt: der Körper ohne Arme (Rumpf) und die Arme in Teilen. Gelenke wie in Source/GermanKart/Gesten.cpp
  const { JOBS } = await import('/js/berufe.js'), { G, PAT } = gfx;
  const arme = (d, K) => {
    let haut; K.man.traverse(o => { if (!haut && o.isMesh && !unter(o, K.head) && sichtbar(o)) haut = o; }); K.man.updateMatrixWorld(true);
    const M = inv.copy(K.man.matrixWorld).invert().clone().multiply(haut.matrixWorld), g = haut.geometry.clone().applyMatrix4(M), P = g.attributes.position, I = g.index.array, w = JOBS[d].chest ?? 1, V = (x, y, z) => new THREE.Vector3(x, y, z), seg = new THREE.Line3(), q = new THREE.Vector3(), p = new THREE.Vector3(), wer = new Array(P.count).fill('Rumpf'), glied = [];
    const nah = (a, b) => { seg.set(a, b); const t = seg.closestPointToPointParameter(p, false); return [seg.closestPointToPoint(p, true, q).distanceTo(p), t]; };
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const S = V(s * .235 * w, 1.165, -.1), E = V(s * (.355 + .02 * w), .965, .075), W = V(s * .285, 1.05, .405), H = V(s * .243, 1.07, .53); glied.push({ s, n, S, E, W, H, P: S.clone().lerp(E, .2) }); }
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); for (const a of glied) { if (p.x * a.s < .1) continue; const [dh] = nah(a.W, a.H), [du, tu] = nah(a.E, a.W), [dO, tO] = nah(a.S, a.E);
      if (dh < .115 && p.z > .36 && tu > .93) wer[i] = 'Griff' + a.n; else if (du < .115 && (tu > .02 || du < dO)) wer[i] = tu > 1 ? 'Griff' + a.n : 'Unterarm' + a.n; else if (dO < .125 && tO > .2) wer[i] = 'Oberarm' + a.n; } }
    const teil = name => { const nr = new Map(), ix = []; for (let j = 0; j < I.length; j += 3) { const k = [wer[I[j]], wer[I[j + 1]], wer[I[j + 2]]], m = k[1] === k[2] ? k[1] : k[0]; if (m !== name) continue; for (let c = 0; c < 3; c++) { const v = I[j + c]; if (!nr.has(v)) nr.set(v, nr.size); ix.push(nr.get(v)); } } const n = new THREE.BufferGeometry(); for (const [key, a] of Object.entries(g.attributes)) { const da = new a.array.constructor(nr.size * a.itemSize); for (const [v, z] of nr) for (let c = 0; c < a.itemSize; c++) da[z * a.itemSize + c] = a.array[v * a.itemSize + c]; n.setAttribute(key, new THREE.BufferAttribute(da, a.itemSize, a.normalized)); } n.setIndex(ix); return n; };
    // Farbe und Muster an einer Stelle: häufigstes Muster und mittlere Farbe der Ecken ringsum
    const probe = (name, o, r) => { const c = g.attributes.color, k = g.attributes.kind.array, zahl = new Map(), F = []; for (let i = 0; i < P.count; i++) { if (wer[i] !== name) continue; p.fromBufferAttribute(P, i); F.push([p.distanceTo(o), i]); } F.sort((a, b) => a[0] - b[0]); const L = F.slice(0, Math.max(30, F.filter(f => f[0] < r).length)); for (const [, i] of L) zahl.set(k[i], (zahl.get(k[i]) || 0) + 1); const art = [...zahl].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0, C = [0, 0, 0]; let n = 0; for (const [, i] of L) if (k[i] === art) { C[0] += c.getX(i); C[1] += c.getY(i); C[2] += c.getZ(i); n++; } return { art, farbe: new THREE.Color(C[0] / n, C[1] / n, C[2] / n) }; };
    const kugel = (o, r, f) => { const b = new gfx.Build(); b.kind = f.art; b.add(G.ball(r, 18, 14), 0xffffff, o.x, o.y, o.z); const h = b.geo(), c = h.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, f.farbe.r, f.farbe.g, f.farbe.b); return netz(h); };
    const rumpf = [netz(teil('Rumpf'))];
    for (const a of glied) {
      const schulter = probe('Oberarm' + a.n, a.P, .06), ell = probe('Unterarm' + a.n, a.E, .05), hand = probe('Griff' + a.n, a.H, .07);
      rumpf.push(kugel(a.P, .083, schulter)); nimm(`Oberarm${a.n}${d}`, [netz(teil('Oberarm' + a.n)), kugel(a.P, .086, schulter), kugel(a.E, .07, ell)], null);
      nimm(`Unterarm${a.n}${d}`, [netz(teil('Unterarm' + a.n)), kugel(a.E, .069, ell)], null); nimm(`Griff${a.n}${d}`, [netz(teil('Griff' + a.n))], null);
      // Offene Hand zum Winken: in Verlängerung des Unterarms, Handfläche beim Heben nach vorn
      const b = new gfx.Build(); b.kind = hand.art; b.add(G.ball(1, 18, 14), 0xffffff, 0, .062, 0, 0, 0, 0, .058, .066, .03);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .029, rz = -(i - 1.5) * .11, l = [.06, .074, .07, .052][i]; b.add(G.caps(.0145, l, 10), 0xffffff, x - Math.sin(rz) * (l / 2), .112 + Math.cos(rz) * (l / 2), 0, 0, 0, rz); }
      b.add(G.caps(.018, .05, 10), 0xffffff, -a.s * .062, .075, .008, 0, 0, a.s * .9); b.add(G.ball(.04, 14, 10), 0xffffff, 0, .008, 0);
      const h = b.geo(), c = h.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, hand.farbe.r, hand.farbe.g, hand.farbe.b);
      const o = netz(h); o.position.copy(a.W); o.quaternion.setFromUnitVectors(V(0, 1, 0), a.W.clone().sub(a.E).normalize()); o.updateMatrixWorld(true); nimm(`Hand${a.n}${d}`, [o], null);
    }
    nimm(`Rumpf${d}`, rumpf, null);
  };
  const KN = teile.length;
  for (let d = 0; d < GEPAECK.length; d++) {
    const K = window.kartModel(d, 0, true); K.root.updateMatrixWorld(true); const probe = new Build(); GEPAECK[d](probe); const s = size(probe), b = new Build(); b.at(0, .62, -.98, 0, q => GEPAECK[d](q), Math.min(1.05 / s.y, 1 / s.x, .8));
    nimm(`Gepaeck${d}`, [netz(b.geo()), K.car.children[2]]); nimm(`Koerper${d}`, [K.man], K.man, o => !unter(o, K.head)); nimm(`Kopf${d}`, [K.head], K.head); arme(d, K);
  }
  for (let r = 0; r < 9; r++) { const K = window.kartModel(0, 0, true, false, r); K.root.updateMatrixWorld(true); nimm(`Rad${r}`, [K.W[1].st], K.W[1].st); }
  await Promise.all(mat.warten); const gr = []; for (const [k, L] of Object.entries({ Karts: teile.slice(0, KN), Leute: teile.slice(KN) })) { const g = glb(L); gr.push(g.byteLength ?? g.size); await post(`${name}_${k}.glb`, g); }
  await post(`${name}.json`, JSON.stringify({ materialien: mat.list.map(({ key, ...d }) => d), teile: teile.map(t => t.name) }));
  return { zahl: teile.length, gr, bunt, mats: mat.list.map(m => m.name + ':' + m.art + ':' + (m.rau ?? '')).join(' '), drei: teile.map(t => Math.round([...t.stuecke.values()].reduce((s, z) => s + z.i.length / 3000, 0))).join(',') };
}
// Modelle und Bilder für die übrigen Items, das K.-o.-, Team- und Arena-Rennen und die Siegerehrung
export async function sonder(name = 'Sonder') {
  const D = await import('/js/dinge.js'), S = await import('/js/spielart.js'), H = await import('/js/kirmes.js'), P = await import('/js/podest.js'), { ladybug, itemModel } = await import('/js/models.js'), { Build, FIG, G } = gfx, L = {};
  const netz = g => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, FIG)); return o; }, bau = f => { const b = new Build(); f(b); return netz(b.geo()); };
  L.Schild = bau(D.schildSteht); L.Uhr = D.uhr().root; L.Zettel = netz(D.zettel().geometry); L.Herz = netz(H.herzGeo()); L.HerzGold = netz(H.herzGeo(true)); L.Krone = H.krone(); L.Muenze = netz(D.muenzGeo()); L.Kaefer = ladybug().root; L.Seil = bau(b => b.add(G.cyl(.07, .07, 1, 10), 0xff9a1f, 0, 0, .5, Math.PI / 2));
  const K = S.kehrmaschine(), lose = [...K.teller, K.walze]; lose.forEach(o => K.root.remove(o)); L.Kehrmaschine = K.root; K.teller[0].position.set(0, 0, 0); L.Teller = K.teller[0]; K.walze.position.set(0, 0, 0); L.Walze = K.walze;
  for (const t of [0, 1]) L['Flagge' + t] = S.flagge(t).root; const p = P.podest('cup'); p.root.remove(p.pokal); p.pokal.position.set(0, 0, 0); p.pokal.scale.setScalar(1); L.Podest = p.root; L.Pokal = p.pokal;
  const aus = await dinge(name, L), dreh = (o, y) => { const g = new THREE.Group(); o.rotation.y = y; g.add(o); return g; };
  await bilder('Item', Object.fromEntries([3, 9, 10, 12].map(i => [i, itemModel(i)]))); await bilder('Zeichen', { Herz: dreh(netz(H.herzGeo()), -.3), Gold: dreh(netz(H.herzGeo(true)), -.3), Muenze: dreh(netz(D.muenzGeo()), -.3) });
  return aus;
}

// Die Items ab 0.10.1: Energy Drink, Schutzhelme, die Metallrakete mit Gesicht und der Felsen. Figur-Maße: x links, y oben, z vorn
export async function neuitems(name = 'Neu') {
  const { Build, FIG, G, PAT } = gfx, PI = Math.PI;
  const netz = g => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, FIG)); return o; }, bau = f => { const b = new Build(); f(b); return netz(b.geo()); };
  const drink = b => {
    b.as(PAT.metal, () => { b.add(G.cyl(.3, .3, .86, 28), 0x14171f, 0, 0, 0); b.add(G.cyl(.25, .3, .08, 28), 0xc9d2dc, 0, .47, 0); b.add(G.cyl(.3, .25, .08, 28), 0xc9d2dc, 0, -.47, 0); b.add(G.tor(.25, .025, 8, 28), 0xe8eef5, 0, .51, 0, PI / 2); b.add(G.rbox(.09, .03, .17, .014), 0xaab4c2, 0, .525, .05); });
    b.as(PAT.gloss, () => { b.add(G.cyl(.304, .304, .44, 28, true), 0x37e62a, 0, -.02, 0); for (const y of [.26, -.3]) b.add(G.tor(.303, .014, 6, 28), 0xffd21f, 0, y, 0, PI / 2); });
    for (const [y, x, w, r] of [[.13, .03, .25, -.95], [0, 0, .2, .35], [-.14, -.03, .25, -.95]]) b.add(G.rbox(w, .075, .05, .02), 0xfff04a, x, y, .3, 0, 0, -r);
  };
  const helm = (b, c, c2) => b.as(PAT.gloss, () => {
    b.add(G.dome(.44, 32), c, 0, -.08, 0); b.add(G.cyl(.445, .47, .07, 32), c, 0, -.1, 0); b.add(G.tor(.5, .045, 8, 36), c2, 0, -.13, .03, PI / 2);
    b.add(G.rbox(.6, .05, .25, .024), c2, 0, -.13, .46, .14); b.add(G.tor(.425, .05, 8, 28, PI), c2, 0, -.08, 0, 0, PI / 2); for (const s of [-1, 1]) b.add(G.tor(.4, .03, 6, 24, PI), c2, s * .19, -.09, 0, 0, PI / 2);
    b.add(G.cyl(.09, .1, .1, 18), 0x2b2f38, 0, .14, .4, PI / 2 - .5); b.add(G.ball(.075, 14, 10), 0xfff6c0, 0, .165, .44, 0, 0, 0, 1, 1, .55);
  });
  const jagd = b => { helm(b, 0xd4203c, 0x2b2f38); b.add(G.cyl(.11, .13, .06, 18), 0x2b2f38, 0, .37, 0); b.as(PAT.glow, () => b.add(G.dome(.1, 18), 0x3aa9ff, 0, .39, 0));
    for (const s of [-1, 1]) { b.add(G.ball(.095, 14, 10), 0xffffff, s * .14, .03, .41, 0, 0, 0, 1, 1, .6); b.add(G.ball(.045, 10, 8), 0x14171f, s * .13, .02, .47); b.add(G.rbox(.2, .045, .05, .02), 0x14171f, s * .14, .14, .43, 0, 0, s * .45); } };
  const rakete = b => {
    const liegt = PI / 2;
    b.as(PAT.metal, () => {
      b.add(G.cyl(.92, .92, 2.3, 36), 0xb9c4d2, 0, 0, -.25, liegt); b.add(G.cyl(.68, .92, .45, 36), 0x8d99aa, 0, 0, -1.62, liegt); b.add(G.cyl(.5, .66, .34, 30), 0x3a414e, 0, 0, -1.98, liegt);
      for (const z of [-1.2, .05]) { b.add(G.tor(.935, .06, 8, 44), 0x6d7889, 0, 0, z); for (let i = 0; i < 18; i++) { const a = i * PI / 9; b.add(G.ball(.05, 8, 6), 0xe7edf5, Math.cos(a) * .985, Math.sin(a) * .985, z); } }
    });
    b.as(PAT.gloss, () => {
      b.add(G.dome(.92, 36), 0xe0342b, 0, 0, .9, liegt, 0, 0, 1, 1.15, 1); b.add(G.ball(.2, 16, 12), 0xffc21f, 0, 0, 1.98);
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; b.add(G.rbox(.09, .9, .8, .04), 0xe0342b, -Math.sin(a) * 1.1, Math.cos(a) * 1.1, -1.55, -0, 0, a); }
      // Gesicht: große Augen unter einer Schutzbrille, Brauen und ein breites Grinsen mit Zähnen
      for (const s of [-1, 1]) {
        b.add(G.ball(.25, 20, 14), 0xffffff, s * .34, .42, 1.55, 0, 0, 0, 1, 1.1, .7); b.add(G.ball(.11, 14, 10), 0x1d2b52, s * .3, .41, 1.73); b.add(G.ball(.035, 8, 6), 0xffffff, s * .3 + .04, .46, 1.83);
        b.add(G.tor(.29, .055, 10, 30), 0xffc21f, s * .34, .42, 1.69, -.2, s * .2); b.add(G.rbox(.46, .09, .12, .04), 0x2b2f38, s * .36, .77, 1.5, -.5, 0, s * .28);
      }
      b.add(G.rbox(.16, .06, .1, .02), 0xffc21f, 0, .44, 1.76);
      b.add(G.ball(.42, 24, 16), 0x4a0f14, 0, -.28, 1.62, .35, 0, 0, 1.25, .5, .55); for (let i = -3; i <= 3; i++) b.add(G.rbox(.11, .13, .08, .025), 0xffffff, i * .125, -.17 - .006 * (9 - i * i), 1.86 - .02 * i * i, .25);
      // Zwei Greifarme mit dicken Handschuhen, nach vorn gereckt
      for (const s of [-1, 1]) {
        b.add(G.ball(.24, 16, 12), 0x6d7889, s * .9, -.2, .1); b.add(G.caps(.13, .7, 12), 0x8d99aa, s * 1.17, -.3, .42, liegt - .15, s * .65); b.add(G.ball(.17, 14, 10), 0x6d7889, s * 1.4, -.36, .76); b.add(G.caps(.12, .6, 12), 0x8d99aa, s * 1.36, -.22, 1.14, liegt - .4, -s * .1);
        b.add(G.tor(.17, .07, 8, 20), 0xe0342b, s * 1.33, -.05, 1.5, -.4); b.add(G.ball(.29, 20, 14), 0xffc21f, s * 1.32, .04, 1.74, 0, 0, 0, 1, .9, 1.05); for (let f = -1; f <= 1; f++) b.add(G.caps(.085, .2, 10), 0xffc21f, s * 1.32 + f * .17, .1, 2.02, liegt - .25); b.add(G.caps(.09, .16, 10), 0xffc21f, s * 1.05, .08, 1.82, liegt - .2, -s * .9);
      }
    });
    b.as(PAT.glow, () => { b.add(G.cone(.46, 1.3, 20), 0xff8a1f, 0, 0, -2.75, -liegt); b.add(G.cone(.28, .9, 16), 0xffe36a, 0, 0, -2.62, -liegt); });
  };
  const fels = b => b.as(PAT.rock, () => {
    const teile = [[0, 0, 0, 1, .82, .92], [.55, -.2, .2, .55, .5, .55], [-.6, -.1, -.15, .6, .55, .5], [.1, .45, -.3, .55, .45, .55], [-.2, -.3, .55, .55, .45, .5]];
    // Kugel, von zufälligen Ebenen beschnitten: große Bruchflächen mit scharfen Kanten
    let saat = 7; const zuf = () => (saat = saat * 16807 % 2147483647) / 2147483647, ebenen = Array.from({ length: 16 }, () => { const u = zuf() * 2 - 1, a = zuf() * PI * 2, w = Math.sqrt(1 - u * u); return [new THREE.Vector3(w * Math.cos(a), u, w * Math.sin(a)), .62 + zuf() * .2]; });
    const kugel = new THREE.IcosahedronGeometry(1, 5), kp = kugel.attributes.position, kv = new THREE.Vector3(); for (let i = 0; i < kp.count; i++) { kv.fromBufferAttribute(kp, i).normalize(); let r = 1; for (const [n, d] of ebenen) { const q = kv.dot(n); if (q > 0) r = Math.min(r, d / q); } kv.multiplyScalar(r); kp.setXYZ(i, kv.x, kv.y, kv.z); }
    const ecke = kugel.index ? kugel.toNonIndexed() : kugel; ecke.computeVertexNormals(); ecke.setIndex([...Array(ecke.attributes.position.count).keys()]);
    teile.forEach(([x, y, z, sx, sy, sz], i) => b.add(ecke, [0x9aa0a8, 0x7f858d, 0xb0b5bc, 0x8b9199, 0x72787f][i], x, y, z, i * .7, i * 1.3, i * .4, sx, sy, sz));
  });
  const L = { Helm: bau(b => helm(b, 0xff8a1f, 0xffd43a)), Verfolger: bau(jagd), Glanzhelm: bau(b => helm(b, 0xf4f7fb, 0xdfe6f0)), Rakete: bau(rakete), Fels: bau(fels), Drink: bau(drink) };
  const aus = await dinge(name, L), bunt = bau(b => b.as(PAT.gloss, () => {
    const F = [0xff3b4e, 0xff9a1f, 0xffe23a, 0x3ddc4a, 0x22b8ff, 0x8a5cff];
    F.forEach((c, i) => b.add(new THREE.SphereGeometry(.44, 8, 16, i * PI / 3, PI / 3, 0, PI / 2), c, 0, -.08, 0)); b.add(G.cyl(.445, .47, .07, 32), 0xffffff, 0, -.1, 0); b.add(G.tor(.5, .045, 8, 36), 0xffffff, 0, -.13, .03, PI / 2); b.add(G.rbox(.6, .05, .25, .024), 0xffffff, 0, -.13, .46, .14);
  }));
  const kopie = (o, ry, s = 1, y = 0) => { const g = new THREE.Group(), c = o.clone(); c.rotation.y = ry; c.scale.setScalar(s); c.position.y = y; g.add(c); return g; };
  await bilder('Item', { 1: kopie(L.Drink, -.25, 1.45), 2: kopie(L.Helm, -.6, 1.6, .05), 5: kopie(bunt, -.5, 1.6, .05), 7: kopie(L.Rakete, -.95, .46), 8: kopie(L.Verfolger, -.3, 1.55), 12: kopie(L.Fels, -.4, .85) }, 256);
  return aus;
}
// Startlicht, das der Marienkäfer an seinen vier Schnüren hält (die Schnüre enden bei y = -2.5)
export async function startlicht(name = 'Licht') {
  const { Build, FIG, G, PAT } = gfx, PI = Math.PI, b = new Build(), Z = 0x1c1d26, R = 0x343845, GELB = 0xffc21a, STAHL = 0xaab4c2;
  b.as(PAT.metal, () => {
    for (const s of [-1, 1]) { b.add(G.cyl(.05, .05, 1.8, 10), STAHL, s * .62, -2.52, -.05, PI / 2); for (const z of [.8, -.9]) b.add(G.ball(.09, 12, 8), GELB, s * .62, -2.52, z); b.add(G.cyl(.06, .06, .22, 10), STAHL, s * .62, -2.6, 0); b.add(G.cyl(.14, .14, .05, 14), STAHL, s * .62, -2.69, 0); }
    b.add(G.rbox(2.12, .1, .62, .035), R, 0, -2.72, 0); b.add(G.rbox(2.12, .1, .62, .035), R, 0, -3.62, 0); for (const s of [-1, 1]) b.add(G.rbox(.1, .96, .62, .035), R, s * 1.03, -3.17, 0);
  });
  b.as(PAT.blech, () => b.add(G.rbox(1.98, .84, .44, .1), Z, 0, -3.15, 0));
  b.as(PAT.gloss, () => {
    for (const x of [-.6, 0, .6]) { b.add(G.tor(.245, .04, 10, 30), STAHL, x, -3.13, .235); b.add(G.cyl(.23, .23, .03, 28), 0x08090c, x, -3.13, .22, PI / 2); b.add(new THREE.CylinderGeometry(.29, .27, .26, 24, 1, true, -PI * .6, PI * 1.2), Z, x, -3.13, .35, -PI / 2, PI); }
    for (let i = 0; i < 12; i++) b.add(G.rbox(.17, .07, .04, .012), i % 2 ? GELB : 0x15161e, -.94 + i * .171, -3.62, .31, 0, 0, .5);
    for (const s of [-1, 1]) for (const y of [-2.82, -3.5]) { b.add(G.cyl(.035, .035, .05, 8), 0xe8eef5, s * .9, y, .23, PI / 2); b.add(G.box(.04, .01, .01), R, s * .9, y, .26, 0, 0, s * .7); }
    for (let i = 0; i < 4; i++) b.add(G.box(1.2, .03, .02), R, 0, -2.98 - i * .11, -.225);
  });
  const o = new THREE.Group(); o.add(new THREE.Mesh(b.geo(), FIG)); return dinge(name, { Start: o });
}
