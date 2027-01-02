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
  const R = a => Array.from(a, v => rund(v, 4)), tr = { name, step: T.step, len: T.len, n: T.N, shoulder: T.shoulder, x: R(T.x), y: R(T.y), z: R(T.z), hw: R(T.hw), tx: R(T.tx), tz: R(T.tz), k: Array.from(T.k, v => rund(v, 6)), boxes: T.boxes, ramps: T.ramps, pads: T.pads, stacks: T.stacks, oil: T.oil, waters: T.waters, tunnels: T.tunnels, ort: T.def.ort, land: T.def.name, tip: T.def.tip, gap: T.gap, abk: T.abk, eis: T.eis, belts: T.belts, rollers: T.rollers, presses: T.presses, trains: T.trains, gears: T.gears, tides: T.tides, winds: T.winds, runden: T.def.runden ?? 3, felsen: T.felsen, geysire: T.geysire, inseln: T.inseln, grate: (T.grate || []).map(({ s, len, d, w }) => ({ s, len, d, w })), ...(T.q.some(v => v) ? { q: R(T.q) } : {}), bruecken: T.bruecken, fassung: T.def.fassung ?? 1, belag: [...T.belag.map(({ s, len, art }) => ({ s, len, art })), ...(W.th.boden ? [{ s: 0, len: T.len, art: W.th.boden }] : [])] };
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
// Nitroflasche, Magnet und sein Magnetfeld (0.11.7). Das Feld liegt von z = 0 (Magnet) bis z = 1 (Vordermann) und wird im Spiel gestreckt
export async function kraftitems(name = 'Kraft') {
  const { Build, FIG, G, PAT } = gfx, PI = Math.PI, bau = f => { const b = new Build(); f(b); const o = new THREE.Group(); o.add(new THREE.Mesh(b.geo(), FIG)); return o; };
  const nummern = g => { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
  const nitro = b => {
    const BLAU = 0x1260ff, STAHL = 0xc9d2dc, MESSING = 0xe0a63a, r = .36;
    b.as(PAT.gloss, () => {
      b.add(G.cyl(r, r, .98, 40), BLAU, 0, -.22, 0); b.add(G.dome(r, 40), BLAU, 0, .27, 0, 0, 0, 0, 1, .82, 1); b.add(G.ball(r, 32, 16), BLAU, 0, -.7, 0, 0, 0, 0, 1, .36, 1);
      for (const y of [.2, -.62]) b.add(G.tor(r + .004, .016, 8, 44), 0xffffff, 0, y, 0, PI / 2);
      b.add(G.cyl(r + .006, r + .006, .3, 40, true), 0xffffff, 0, -.36, 0); b.add(G.cyl(r + .008, r + .008, .25, 40, true), 0x0b1f5c, 0, -.36, 0);
      // Schriftzug aus Balken, rund um die Flasche gelegt
      const Z = { N: [[-.045, 0, .026, .17], [.045, 0, .026, .17], [0, 0, .024, .18, .46]], I: [[0, 0, .028, .17]], T: [[0, .072, .12, .028], [0, -.01, .028, .15]], R: [[-.042, 0, .026, .17], [.008, .072, .08, .026], [.045, .04, .026, .08], [.008, .003, .08, .026], [.022, -.045, .026, .1, .5]], O: [[-.045, 0, .026, .13], [.045, 0, .026, .13], [0, .072, .08, .026], [0, -.072, .08, .026]] };
      [...'NITRO'].forEach((c, i) => { const m = [-.33, -.185, -.055, .09, .255][i]; for (const [x, y, w, h, q = 0] of Z[c]) { const a = (m + x) / r * 1.02; b.add(G.rbox(w, h, .03, .006), 0xffffff, Math.sin(a) * (r + .01), -.36 + y * 1.05, Math.cos(a) * (r + .01), 0, a, q); } });
      // Flamme als Zeichen darüber
      const fl = s => { const f = new THREE.Shape(); f.moveTo(0, -.13 * s); f.bezierCurveTo(.13 * s, -.13 * s, .12 * s, .02 * s, .05 * s, .06 * s); f.bezierCurveTo(.06 * s, .01 * s, .03 * s, 0, .02 * s, .02 * s); f.bezierCurveTo(.03 * s, .1 * s, -.02 * s, .15 * s, -.05 * s, .18 * s); f.bezierCurveTo(-.04 * s, .08 * s, -.13 * s, .04 * s, -.1 * s, -.06 * s); f.bezierCurveTo(-.09 * s, -.11 * s, -.05 * s, -.13 * s, 0, -.13 * s); return nummern(new THREE.ExtrudeGeometry(f, { depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 10 })); };
      b.add(fl(1), 0x8fe8ff, .01, .0, r - .005); b.add(fl(.55), 0xffffff, .012, -.045, r + .018);
    });
    b.as(PAT.metal, () => {
      // Hals, Ventil mit Handrad, Druckanzeige und Stahlschlauch
      b.add(G.cyl(.12, .15, .1, 24), STAHL, 0, .59, 0); for (let i = 0; i < 3; i++) b.add(G.tor(.118, .012, 6, 24), 0x8d99aa, 0, .565 + i * .03, 0, PI / 2);
      b.add(G.cyl(.085, .095, .2, 6), MESSING, 0, .73, 0); b.add(G.cyl(.05, .05, .3, 14), MESSING, .12, .74, 0, 0, 0, PI / 2); b.add(G.cyl(.075, .075, .08, 6), MESSING, .25, .74, 0, 0, 0, PI / 2); b.add(G.cyl(.022, .022, .16, 10), STAHL, 0, .88, 0);
      for (let i = 0; i < 26; i++) { const a = i / 25 * PI * .96; b.add(G.tor(.042, .018, 6, 14), i % 2 ? 0xaab4c2 : 0x6d7889, .29 + .0 + .17 * (1 - Math.cos(a)) * .9, .74 + .16 * Math.sin(a) - Math.max(0, i - 14) * .035, 0, 0, PI / 2, a - PI / 2); }
      for (const y of [.09, -.57]) { b.add(G.cyl(r + .022, r + .022, .075, 40, true), 0x2b2f38, 0, y, 0); b.add(G.rbox(.16, .1, .12, .02), 0x2b2f38, -r - .05, y, 0); for (const z of [-.03, .03]) b.add(G.cyl(.018, .018, .14, 6), STAHL, -r - .08, y, z); }
      b.add(G.cyl(.1, .1, .05, 28), STAHL, -.02, .74, .13, PI / 2); b.add(G.cyl(.03, .03, .08, 10), MESSING, -.02, .74, .09, PI / 2);
    });
    b.as(PAT.gloss, () => {
      b.add(G.tor(.15, .032, 10, 32), 0xe0342b, 0, .95, 0, PI / 2); for (let i = 0; i < 3; i++) b.add(G.rbox(.28, .03, .035, .01), 0xe0342b, 0, .95, 0, 0, i * PI / 3); b.add(G.ball(.045, 12, 8), 0xffc21f, 0, .965, 0);
      b.add(G.cyl(.084, .084, .012, 28), 0xffffff, -.02, .74, .158, PI / 2); b.add(G.rbox(.012, .07, .008, .003), 0xe0342b, -.005, .76, .168, 0, 0, -.7); for (let i = 0; i < 7; i++) { const a = -2.1 + i * .7; b.add(G.box(.007, .02, .006), i > 4 ? 0xe0342b : 0x14171f, -.02 + Math.sin(a) * .066, .74 + Math.cos(a) * .066, .166, 0, 0, -a); }
    });
  };
  const bogen = (ya, yb, rund) => { const s = new THREE.Shape(), A = .62, I = .29; if (rund) { s.moveTo(A, yb); s.lineTo(A, 0); s.absarc(0, 0, A, 0, -PI, true); s.lineTo(-A, yb); s.lineTo(-I, yb); s.lineTo(-I, 0); s.absarc(0, 0, I, -PI, 0, false); s.lineTo(I, yb); } else { s.moveTo(I, ya); s.lineTo(A, ya); s.lineTo(A, yb); s.lineTo(I, yb); } s.closePath(); return nummern(new THREE.ExtrudeGeometry(s, { depth: .26, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 4, curveSegments: 28 })); };
  const magnet = (b, blitze) => {
    const H = PI / 2, y = .13, rot = bogen(0, .26, true), pol = bogen(.36, .62);
    b.as(PAT.gloss, () => b.add(rot, 0xe0202b, 0, y, -.1, H));
    b.as(PAT.metal, () => { b.add(pol, 0xd6dee8, 0, y, -.1, H); b.add(pol, 0xd6dee8, -.91, y, -.1, H);
      for (const s of [-1, 1]) { b.add(G.rbox(.46, .38, .06, .02), 0xffc21f, s * .455, 0, .215); for (const q of [-1, 1]) { b.add(G.cyl(.035, .035, .03, 6), 0x8d99aa, s * .455 + q * .15, .19, .215); b.add(G.cyl(.045, .045, .03, 12), 0x8d99aa, s * .455, .172, .34 + q * .1); } for (let i = 0; i < 3; i++) b.add(G.rbox(.3, .012, .02, .004), 0x8d99aa, s * .455, .165, .42 + i * .05); }
      // Kupferspule im Scheitel und Halter
      for (let i = -4; i <= 4; i++) { const a = -H + i * .11; b.add(G.tor(.225, .028, 8, 26), i % 2 ? 0xd98548 : 0xb8642c, Math.cos(a) * .455, 0, -.1 + Math.sin(a) * .455, 0, H - a - H, 0, 1, .98, 1); }
      b.add(G.rbox(.2, .12, .34, .03), 0x2b2f38, 0, -.1, -.72); for (const s of [-1, 1]) b.add(G.cyl(.03, .03, .04, 6), 0xc9d2dc, s * .06, -.02, -.72);
    });
    b.as(PAT.gloss, () => { for (const s of [-1, 1]) b.add(G.rbox(.13, .012, .13, .004), 0xffffff, s * .455, .172, .06); b.add(G.rbox(.028, .016, .1, .004), 0xe0202b, .455, .178, .06); b.add(G.rbox(.028, .016, .1, .004), 0xe0202b, -.455, .178, .06); b.add(G.rbox(.1, .016, .028, .004), 0xe0202b, .455, .178, .06); });
    if (blitze) { const f = new THREE.Shape([[.1, .5], [-.16, -.02], [.0, -.02], [-.1, -.46], [.2, .1], [.04, .1], [.18, .5]].map(p => new THREE.Vector2(...p))), g = nummern(new THREE.ExtrudeGeometry(f, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 })); b.as(PAT.gloss, () => { for (const [x, z, w] of [[0, .78, 0], [-.52, .92, .35], [.52, .92, -.35]]) b.add(g, 0x6fe3ff, x, .03, z, H, 0, w, .62); }); }
  };
  const feld = b => { for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, a = i * 2.4, w = .16 + .5 * ((i * 5 % 12) / 11), P = []; for (let j = 0; j <= 20; j++) { const u = j / 20, h = Math.sin(u * PI) ** .8; P.push(new THREE.Vector3(s * .42 * (1 - u) + Math.cos(a) * (w * h + .3 * u), Math.sin(a) * (w * h + .3 * u), u)); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .02, 6), 0xffffff, 0, 0, 0); } };
  const L = { Nitro: bau(nitro), Magnet: bau(b => magnet(b, false)), Feld: bau(feld) }, aus = await dinge(name, L);
  const halter = (o, rx, ry, rz, s, y = 0) => { const g = new THREE.Group(); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.position.y = y; g.add(o); return g; };
  await bilder('Item', { 11: halter(bau(nitro), .1, -.12, -.3, 1.2, -.08), 3: halter(bau(b => magnet(b, true)), -PI / 2 + .5, .0, 0, 1.22, -.22) }, 256); return aus;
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
// Gewitterwolke und Blitz (0.10.4): die Wolke zieht über dem Kart auf, der Blitz fährt aus ihr herunter. y = 0 ist die Einschlagstelle
export async function wetter(name = 'Wetter') {
  const { Build, FIG, G, PAT } = gfx, netz = g => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, FIG)); return o; }, bau = f => { const b = new Build(); f(b); return netz(b.geo()); };
  const zufall = s => () => (s = s * 16807 % 2147483647) / 2147483647, V = (x, y, z) => new THREE.Vector3(x, y, z), e = new THREE.Euler(), q = new THREE.Quaternion();
  const stab = (b, a, c, r0, r1, f) => { const d = c.clone().sub(a), m = a.clone().add(c).multiplyScalar(.5); e.setFromQuaternion(q.setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); b.add(G.cyl(r1, r0, d.length() * 1.04, 7), f, m.x, m.y, m.z, e.x, e.y, e.z); b.add(G.ball(r1 * 1.02, 8, 6), f, c.x, c.y, c.z); };
  // Zickzack von oben nach unten, unterwegs zweigen dünnere Äste ab
  const zacken = (b, z, von, bis, n, weit, r, tiefe) => { let a = von.clone(); for (let i = 1; i <= n; i++) { const u = i / n, c = von.clone().lerp(bis, u); if (i < n) { c.x += (z() - .5) * weit + (i % 2 ? 1 : -1) * weit * .4; c.z += (z() - .5) * weit; c.y += (z() - .5) * weit * .3; } stab(b, a, c, r * (1 - .35 * (u - 1 / n)), r * (1 - .35 * u), 0xffffff); if (tiefe && i < n - 1 && z() < .75) { const w = z() * 6.28, l = 1 + z() * 1.6; zacken(b, z, c, c.clone().add(V(Math.cos(w) * l, -l * (.7 + z() * .5), Math.sin(w) * l)), 4, .35, r * .42, tiefe - 1); } a = c; } };
  const wolke = (b, z, n) => { for (let i = 0; i < n; i++) { const w = i * 2.4, k = Math.sqrt(i / n), r = .62 - k * .26 + z() * .12; const X = Math.cos(w) * k * 1.25, Y = (z() - .3) * .42 * (1 - k * .5), Z = Math.sin(w) * k * .85; b.add(G.ball(r, 22, 16), 0xffffff, X, Y, Z); for (let j = 0; j < 9; j++) { const a = j * 2.4 + z(), h = z() * 1.7 - .7, q = Math.sqrt(Math.max(0, 1 - h * h)), s = r * (.2 + z() * .24); b.add(G.ball(s, 12, 9), 0xffffff, X + Math.cos(a) * q * r * .92, Y + h * r * .92, Z + Math.sin(a) * q * r * .92); } } }; // jede Kugel trägt kleine Quellen, sonst wirkt die Wolke glatt
  const L = { Blitz: bau(b => zacken(b, zufall(41), V(.3, 9, -.4), V(0, 0, 0), 11, .95, .15, 2)), Wolke: bau(b => wolke(b, zufall(9), 26)) };
  const aus = await dinge(name, L);
  const form = new THREE.Shape([[.12, 1], [-.5, .02], [-.08, .02], [-.34, -1], [.52, .22], [.08, .22], [.5, 1]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(form, { depth: .16, bevelEnabled: true, bevelSize: .045, bevelThickness: .05, bevelSegments: 3 }); g.setIndex([...Array(g.attributes.position.count).keys()]);
  const bild = bau(b => { const z = zufall(9); b.as(PAT.gloss, () => { b.add(g, 0x8fe8ff, .02, -.52, .3, 0, 0, -.12, .74); b.add(g, 0x5a35e0, .02, -.52, .16, 0, 0, -.12, .86); for (let i = 0; i < 15; i++) { const w = i * 2.4, k = Math.sqrt(i / 15); b.add(G.ball(.36 - k * .1, 20, 14), i % 3 ? 0x4b4f7a : 0x6a6fa3, Math.cos(w) * k * .72, .5 + (z() - .3) * .3, Math.sin(w) * k * .3 - .12); } }); });
  await bilder('Item', { 12: bild }, 256); return aus;
}
// Köpfe für den Glanzhelm: alles, was oben oder seitlich aus dem Helm ragen würde (Mützen, Hüte, Krempen), fällt weg. Gesicht, Haare und Bart bleiben
export async function helmkoepfe(name = 'Helmkopf', RAND = 1.835, HALS = 1.3) {
  const { GEPAECK } = await import('/js/gepaeck.js'), L = {}, p = new THREE.Vector3(), inv = new THREE.Matrix4(), weg = [];
  for (let d = 0; d < GEPAECK.length; d++) {
    const K = window.kartModel(d, 0, true), W = new THREE.Group(); K.root.updateMatrixWorld(true); inv.copy(K.head.matrixWorld).invert(); let alle = 0, fort = 0;
    K.head.traverse(o => {
      if (!o.isMesh || !sichtbar(o)) return; const g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)), P = g.attributes.position, I = g.index ? g.index.array : [...Array(P.count).keys()], ix = [];
      const raus = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const y = p.y + HALS - RAND; raus[i] = y > 0 && Math.hypot(p.x, y, p.z + .045) > .333 ? 1 : 0; }
      for (let j = 0; j + 2 < I.length; j += 3) { alle++; if (raus[I[j]] || raus[I[j + 1]] || raus[I[j + 2]]) fort++; else ix.push(I[j], I[j + 1], I[j + 2]); } if (!ix.length) return; g.setIndex(ix); W.add(new THREE.Mesh(g, o.material));
    }); L[d] = W; weg.push(Math.round(fort / alle * 100));
  }
  return [await dinge(name, L), weg];
}
// Neun Reifenarten, jede mit eigener Form, Farbe, Lauffläche und Felge. Außen immer .35, die Größe im Spiel stellt Fuhrpark.cpp ein (Reifengroesse)
export async function reifen(name = 'Reifen') {
  const { Build, FIG, G, PAT } = gfx, PI = Math.PI, L = {}, K = window.kartModel(0, 0, true, false, 0); let schrift; K.root.traverse(o => { if (o.isMesh && o.geometry.type === 'RingGeometry') schrift ??= o; });
  const lathe = (p, n = 40, von = 0, weit = PI * 2) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n, von, weit), STAHL = 0xaebccb, DUNKEL = 0x565d6b;
  const rad = (nr, h, bauen, text) => {
    const b = new Build(), w = new THREE.Group(), seiten = f => { for (const s of [-1, 1]) f(s); };
    const z = {
      b, h, seiten,
      // Mantel: r Außenmaß, rund = wie weit die Schulter abfällt, i = Loch für die Felge
      mantel: (farbe, r, rund, i = .2, n = 44, von, weit) => b.as(PAT.rubber, () => b.add(lathe([[i - .02, -h + .035], [i, -h + .008], [i + .035, -h], [r - rund * .75, -h], [r - rund * .22, -h + rund * .3], [r, -h + rund], [r, 0], [r, h - rund], [r - rund * .22, h - rund * .3], [r - rund * .75, h], [i + .035, h], [i, h - .008], [i - .02, h - .035]], n, von, weit), farbe, 0, 0, 0, 0, 0, PI / 2)),
      block: (farbe, n, x, r, wx, hy, dz, gier = 0, ver = 0, k = .01) => b.as(PAT.rubber, () => { for (let i = 0; i < n; i++) { const a = (i + ver) * 2 * PI / n; b.add(G.rbox(wx, hy, dz, Math.min(k, hy * .45), 1), farbe, x, Math.cos(a) * r, Math.sin(a) * r, a, gier, 0); } }),
      ring: (farbe, x, R, d, m = PAT.gloss) => b.as(m, () => b.add(G.tor(R, d, 8, 44), farbe, x, 0, 0, 0, PI / 2)),
      strich: (farbe, n, R, lang, d, luecke = 0) => seiten(s => b.as(PAT.gloss, () => { for (let i = 0; i < n; i++) b.add(G.tor(R, d, 6, 14, lang), farbe, s * (h + .001), 0, 0, 0, PI / 2, i * 2 * PI / n + luecke); })),
      // Schüssel der Felge mit Horn, t = Tiefe
      schuessel: (horn, innen, i = .2, t = .06) => seiten(s => { b.as(PAT.metal, () => { b.add(lathe([[i - .004, h - .01], [i - .012, h - .02], [i - .03, h - t], [.001, h - t]], 36), innen, 0, 0, 0, 0, 0, -s * PI / 2); b.add(G.tor(i - .004, .012, 8, 40), horn, s * (h - .006), 0, 0, 0, PI / 2); }); }),
      speiche: (farbe, n, r0, r1, x, br, di, neig = 0, m = PAT.gloss, ver = 0) => seiten(s => b.as(m, () => { for (let i = 0; i < n; i++) { const a = (i + ver) * 2 * PI / n, r = (r0 + r1) / 2; b.add(G.rbox(di, r1 - r0, br, Math.min(di, br) * .3, 1), farbe, s * x, Math.cos(a) * r, Math.sin(a) * r, a + neig, 0, 0); } })),
      schraube: (farbe, n, R, x, d = .01, ver = .5) => seiten(s => b.as(PAT.metal, () => { for (let i = 0; i < n; i++) { const a = (i + ver) * 2 * PI / n; b.add(G.cyl(d, d, .014, 6), farbe, s * x, Math.cos(a) * R, Math.sin(a) * R, 0, 0, PI / 2); } })),
      nabe: (farbe, R, x, kappe) => seiten(s => { b.as(PAT.metal, () => b.add(lathe([[R, -.02], [R, .006], [R * .82, .02], [R * .5, .026], [.001, .028]], 26), farbe, s * x, 0, 0, 0, 0, -s * PI / 2)); if (kappe != null) b.as(PAT.gloss, () => b.add(G.ball(R * .52, 18, 12), kappe, s * (x + .024), 0, 0, 0, 0, 0, .45, 1, 1)); }),
    }; bauen(z); w.add(new THREE.Mesh(b.geo(), FIG));
    if (text && schrift) seiten(s => { const t = new THREE.Mesh(schrift.geometry, schrift.material); t.position.x = s * (h + .0025); t.rotation.y = s * PI / 2; w.add(t); }); L['Rad' + nr] = w;
  };
  // Allwetter: Pfeillamellen, fünf Doppelspeichen in Silber, rote Zierlinie
  rad(0, .15, z => { z.mantel(0x2b2c35, .334, .045); for (const s of [-1, 1]) { z.block(0x343541, 22, s * .078, .338, .1, .026, .05, s * .5, s > 0 ? .5 : 0); z.block(0x3d3e4b, 22, s * .136, .318, .02, .03, .045, 0, s > 0 ? .5 : 0); } z.block(0x343541, 30, 0, .339, .028, .024, .046); z.ring(0xe22b26, z.h, .315, .006); z.ring(0xe22b26, -z.h, .315, .006); z.schuessel(0xe4ebf2, DUNKEL); for (const v of [-.13, .13]) z.speiche(0xd5dee8, 5, .035, .185, .128, .026, .03, v, PAT.metal, v); z.nabe(STAHL, .05, .134, 0xe22b26); z.schraube(DUNKEL, 5, .072, .142, .008); }, true);
  // Slicks: glatt und breit, nachtblau mit pinken Marken, tiefe Kupferfelge mit gekreuzten Speichen
  rad(1, .19, z => { z.mantel(0x1c2550, .35, .04, .215, 52); for (const x of [-.1, .1]) z.ring(0x151b3c, x, .3475, .005, PAT.rubber); z.strich(0xff3d9a, 3, .312, 1.35, .009); z.strich(0xffffff, 3, .312, .32, .009, 1.56); z.schuessel(0xffa15e, 0x3a2a30, .215, .1); for (const v of [-.42, .42]) z.speiche(0xe07a3c, 9, .04, .2, .13 - v * .012, .014, .016, v, PAT.metal, v * .35); z.nabe(0xffa15e, .052, .135, 0xff3d9a); z.schraube(0xffe0c0, 18, .198, .183, .006); }, true);
  // Stollen: grobe Klötze bis auf die Flanke, Klemmring mit Schrauben, vier breite Speichen
  rad(2, .16, z => { z.mantel(0x3b2c24, .31, .05); for (const s of [-1, 1]) { z.block(0x5a4030, 11, s * .072, .324, .12, .056, .1, s * .28, s > 0 ? .5 : 0, .014); z.block(0x6d4d38, 11, s * .155, .283, .034, .085, .075, 0, s > 0 ? .5 : 0, .012); } z.block(0x6d4d38, 11, 0, .322, .05, .05, .05, .78, .25, .012); z.schuessel(0xff8a1f, 0x2e3324, .2, .075); z.seiten(s => z.b.as(PAT.metal, () => z.b.add(G.tor(.196, .02, 8, 40), 0xff8a1f, s * (z.h - .002), 0, 0, 0, PI / 2))); z.schraube(0xe8edf2, 12, .196, .176, .009); z.speiche(0x7d8c4a, 4, .03, .18, .112, .075, .04); z.speiche(0x55622f, 4, .06, .16, .134, .03, .012); z.nabe(0x7d8c4a, .055, .128, 0xff8a1f); });
  // Leichtlauf: schmal, mintfarben, große offene Felge mit vielen feinen Speichen
  rad(3, .1, z => { z.mantel(0x8fdcc8, .342, .05, .25); for (const x of [-.034, 0, .034]) z.ring(0x4fae9c, x, .3405, .005, PAT.rubber); z.block(0xa9ead9, 40, .056, .338, .024, .018, .03, .3); z.block(0xa9ead9, 40, -.056, .338, .024, .018, .03, -.3); z.ring(0xffffff, z.h - .004, .3, .005); z.ring(0xffffff, -z.h + .004, .3, .005); z.schuessel(0xf6fbff, 0x24505c, .25, .07); for (const v of [-.3, .3]) z.speiche(0xf6fbff, 14, .04, .235, .052 + v * .02, .008, .01, v, PAT.metal, v * .4); z.nabe(0x24b6c9, .046, .062, 0xf6fbff); });
  // Walzen: breite Trommel wie bei der Straßenwalze, Rippen, Warnkante in Gelb und Schwarz, Stahldeckel
  rad(4, .245, z => { z.mantel(0x3a3d46, .336, .03, .205); for (const x of [-.18, -.108, -.036, .036, .108, .18]) z.block(0x4a4e59, 26, x, .339, .052, .024, .062, 0, Math.abs(x) > .1 && Math.abs(x) < .15 || Math.abs(x) < .05 ? .5 : 0); z.strich(0xffc81e, 12, .29, .27, .014); z.schuessel(0xffc81e, 0x4a5160, .205, .03); z.seiten(s => z.b.as(PAT.metal, () => z.b.add(G.cyl(.15, .165, .03, 32), 0x8b94a3, s * .222, 0, 0, 0, 0, -s * PI / 2))); z.schraube(0xe8edf2, 8, .128, .24, .012); z.nabe(0xffc81e, .062, .24, 0x2a2a38); });
  // Weißwand: breiter heller Ring, Drahtspeichen und gewölbte Radkappe
  rad(5, .135, z => { z.mantel(0x26242b, .338, .06, .2); for (const x of [-.07, -.024, .024, .07]) z.block(0x33313a, 34, x, .339, .032, .02, .036, x > 0 ? .4 : -.4); z.seiten(s => z.b.as(PAT.gloss, () => z.b.add(lathe([[.292, -.004], [.288, .004], [.22, .006], [.207, -.002]], 44), 0xfbf4e2, s * z.h, 0, 0, 0, 0, -s * PI / 2))); z.ring(0xb3202c, z.h + .004, .252, .005); z.ring(0xb3202c, -z.h - .004, .252, .005); z.schuessel(0xf2f6fb, 0xb3202c, .2, .05); for (const v of [-.5, .5]) z.speiche(0xf2f6fb, 16, .07, .19, .105, .007, .008, v, PAT.metal, v * .3); z.nabe(0xf2f6fb, .092, .108, 0xb3202c); });
  // Regenreifen: tiefblau, V-Rillen und Mittelkanal, Turbinenfelge
  rad(6, .155, z => { z.mantel(0x173a78, .326, .05); for (const s of [-1, 1]) { z.block(0x2458ad, 18, s * .06, .335, .088, .032, .062, s * .8, 0, .012); z.block(0x3b7bd6, 18, s * .126, .318, .044, .034, .04, s * .4, .35, .01); } z.ring(0x7fe0ff, 0, .3255, .009, PAT.rubber); z.strich(0x7fe0ff, 6, .304, .62, .007); z.schuessel(0xe8f4ff, 0x10264f, .2, .07); z.speiche(0xbfe6ff, 13, .045, .188, .118, .034, .012, .55, PAT.metal); z.nabe(0xe8f4ff, .055, .125, 0x1fb6ff); }, true);
  // Spikes: frostgraues Gummi, Stahlstifte, Felge als Schneeflocke
  rad(7, .15, z => { z.mantel(0x6f7f93, .326, .04); for (const [x, v] of [[-.1, 0], [-.034, .5], [.034, 0], [.1, .5]]) { z.block(0x8a9bb0, 20, x, .332, .05, .028, .07, 0, v); z.b.as(PAT.metal, () => { for (let i = 0; i < 20; i += 1) { const a = (i + v) * PI / 10; z.b.add(G.cone(.0115, .034, 7), 0xeef4fa, x, Math.cos(a) * .36, Math.sin(a) * .36, a); } }); } z.ring(0xdff3ff, z.h, .306, .008); z.ring(0xdff3ff, -z.h, .306, .008); z.schuessel(0xdff3ff, 0x24406e, .205, .055); z.speiche(0xf4fbff, 6, .02, .195, .125, .022, .02); for (const [r, l] of [[.095, .05], [.145, .066]]) z.seiten(s => z.b.as(PAT.gloss, () => { for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { const a = i * PI / 3, y = Math.cos(a) * r - Math.sin(a) * q * l * .36, w = Math.sin(a) * r + Math.cos(a) * q * l * .36; z.b.add(G.rbox(.018, l, .014, .005, 1), 0xf4fbff, s * .125, y, w, a + q * .9, 0, 0); } })); z.nabe(0xdff3ff, .034, .13, 0x4aa8ff); });
  // Ballonreifen: prall und rund, Bahnen in Orange und Creme mit Nähten, breite Paddel, Ventil
  rad(8, .2, z => { for (let i = 0; i < 12; i++) z.mantel(i % 2 ? 0xf5e6c4 : 0xf0671f, .338, .16, .16, 6, i * PI / 6, PI / 6 + .002); for (let i = 0; i < 12; i++) z.b.as(PAT.rubber, () => { const a = i * PI / 6; for (const x of [-.066, -.022, .022, .066]) z.b.add(G.rbox(.026, .012, .01, .004, 1), 0x7a2f12, x, Math.cos(a) * .3385, Math.sin(a) * .3385, a); }); z.block(0x7a2f12, 12, 0, .336, .13, .028, .036, 0, .5, .012); z.schuessel(0x3fa34d, 0x1e5a2c, .16, .04); z.speiche(0x55c767, 6, .02, .145, .172, .045, .03); z.nabe(0xf5e6c4, .05, .18, 0xf0671f); z.seiten(s => z.b.as(PAT.metal, () => z.b.add(G.cyl(.008, .01, .05, 8), 0xffc62e, s * .195, .125, .05, 0, 0, PI / 2))); });
  return dinge(name, L);
}
