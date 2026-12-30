// Die Deutschlandkarte zur Länderwahl: bunte 3D-Landschaft mit Meer, Bergen, Flüssen, kleinen Wahrzeichen und dem eigenen Fahrer.
// Die Umrisse sind grob von Hand gesetzt (Grad Ost, Grad Nord). Länder ohne fertigen Cup liegen unter Wolken.
import * as THREE from 'three';
import { G, Build, toon, waterMaterial } from './gfx.js';
import { kartModel } from './models.js';
import { CUPS, clamp } from './track.js';

const PI = Math.PI, S = 10, KX = Math.cos(51.2 * PI / 180), C = .075;
const px = lon => (lon - 10.4) * KX * S, pz = lat => -(lat - 51.2) * S;
const UMRISS = [[8.4, 55], [9.4, 54.83], [10, 54.45], [11.1, 54.4], [10.8, 54], [11.5, 54], [12.2, 54.25], [13, 54.45], [13.4, 54.65], [13.7, 54.3], [14.2, 53.9], [14.4, 53.3], [14.15, 52.85], [14.6, 52.5], [14.75, 52.1], [15, 51.3], [14.8, 50.85], [14.3, 51], [13.5, 50.7], [12.9, 50.45], [12.1, 50.3], [12.5, 49.9], [12.7, 49.4], [13.4, 48.95], [13.8, 48.7], [13.45, 48.55], [12.9, 48.2], [13, 47.5], [12.2, 47.6], [11.2, 47.4], [10.2, 47.3], [9.6, 47.55], [8.6, 47.7], [7.6, 47.6], [7.55, 48.1], [8.2, 48.98], [6.7, 49.2], [6.35, 49.45], [6.4, 49.8], [6.1, 50.1], [6, 50.75], [5.9, 51.05], [6.2, 51.5], [6, 51.85], [6.8, 52], [7.05, 52.4], [6.7, 52.55], [7.1, 52.85], [7.2, 53.25], [7, 53.35], [7.2, 53.7], [8.1, 53.7], [8.5, 53.55], [8.7, 53.9], [9, 53.9], [8.85, 54.3], [8.6, 54.9]];
// Reihenfolge wie CUPS. Jedes Land hat mehrere Kerne; die Stadtstaaten und das Saarland sind Kreise
const KERNE = [[], [], [[11.5, 48.8], [10.8, 48.1], [12.3, 48.5], [11, 49.6], [10, 49.95], [12, 49.4], [11, 47.8], [10.2, 48.3]], [[7.2, 51.5], [8.3, 51.9], [6.5, 51.2], [8.2, 51.2], [8.9, 52.15], [7, 50.8]], [[13.4, 51], [12.5, 51.2], [14.4, 51.2], [12.6, 50.55]], [[9.2, 50.9], [8.6, 50.3], [9.6, 51.3], [8.9, 49.8]], [[9, 48.6], [8.2, 48], [9.7, 49], [9.4, 48], [8.6, 49.2]], [[9.5, 54.3], [9, 54.7], [10.4, 54.1], [10.7, 53.75]], [[9, 52.9], [7.5, 52.8], [10.2, 52.7], [9.7, 52], [7.6, 53.2], [10.6, 53.1], [10.2, 51.75]], [], [[12.5, 53.8], [11.6, 53.7], [13.5, 53.7], [13.4, 54.4]], [[13.3, 52.9], [14, 52.3], [13.2, 52], [12.5, 52.7], [14, 51.75], [13, 52.35]], [[7.2, 50.2], [7.7, 49.6], [6.8, 49.9], [8.1, 49.4], [7.9, 50.45]], [], [[10.8, 51], [11.6, 50.7], [10.4, 51.35], [11, 50.6], [12.1, 50.9]], [[11.7, 52.5], [11.7, 51.9], [12.2, 51.7], [11.3, 52.7], [11.4, 51.6]]];
const KREIS = { 0: [10, 53.55, .24], 1: [13.4, 52.52, .27], 9: [8.8, 53.12, .2], 13: [6.95, 49.38, .34] };
const MITTE = [[10, 53.56], [13.4, 52.52], [11.5, 48.7], [7.4, 51.45], [13.3, 51.05], [9.1, 50.55], [9, 48.6], [9.6, 54.2], [9.3, 52.75], [8.8, 53.12], [12.5, 53.75], [13.6, 52.0], [7.35, 49.95], [6.95, 49.38], [11.05, 50.9], [11.7, 52.05]];
const FARBE = [0xff7b5c, 0xffb13d, 0x5fb4ef, 0x7ccf5a, 0xf29bc1, 0xf6d64a, 0xb48ae8, 0x58d1c0, 0xa6d95a, 0xff8f8f, 0x7fd6f0, 0xf4c56a, 0xcfa0f0, 0xffd9a0, 0x8fdc92, 0xf7e27a];
const BERGE = [[10.2, 47.4, .35, 4], [11, 47.42, .3, 5], [12, 47.6, .35, 4], [12.95, 47.6, .3, 4.5], [10.6, 47.55, .3, 2.5], [10.6, 51.75, .35, 2], [8.15, 48.15, .55, 2], [13, 50.5, .6, 1.3], [12.9, 49.05, .5, 1.5], [6.7, 50.3, .6, .8], [8.3, 51.15, .55, 1], [10.75, 50.65, .5, 1.1], [9.4, 48.4, .6, .9], [9.9, 50.45, .4, .9], [7.6, 49.7, .5, .7]];
const FLUESSE = [[[7.6, 47.6], [7.7, 48.5], [8.45, 49.4], [8.25, 50], [7.6, 50.35], [6.95, 50.94], [6.75, 51.45], [6.1, 51.85]], [[14.2, 50.9], [13.7, 51.05], [12.9, 51.6], [12.1, 51.9], [11.65, 52.15], [11.9, 52.7], [11, 53.1], [10, 53.54], [9.2, 53.85]], [[8.2, 48], [9.2, 48.1], [10, 48.4], [11, 48.75], [12.1, 49.02], [13.45, 48.57]]];

function drin(lon, lat) { let in_ = false; for (let i = 0, j = UMRISS.length - 1; i < UMRISS.length; j = i++) { const [x1, y1] = UMRISS[i], [x2, y2] = UMRISS[j]; if (y1 > lat !== y2 > lat && lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1) in_ = !in_; } return in_; }
const welle = (a, b) => Math.sin(a * 6.1 + Math.sin(b * 4.3) * 2) * .5 + Math.sin(b * 7.7 - a * 2.9) * .5;
// Welches Land liegt hier? -1: Nachbarland, -2: Meer
function landAt(lon, lat) {
  if (!drin(lon, lat)) return lat > 53.45 && !(lat > 54.85 && lon > 8.2 && lon < 9.7) && !(lon > 14.15 && lat < 54.1) ? -2 : lat > 55.4 ? -2 : -1;
  for (const i in KREIS) { const [a, b, r] = KREIS[i]; if (Math.hypot((lon - a) * KX, lat - b) < r) return +i; }
  const u = lon + welle(lon, lat) * .09, v = lat + welle(lat, lon) * .06; let best = 1e9, land = 2;
  KERNE.forEach((K, i) => { for (const [a, b] of K) { const d = ((u - a) * KX) ** 2 + (v - b) ** 2; if (d < best) { best = d; land = i; } } });
  return land;
}
const hoehe = (lon, lat, l) => { if (l === -2) return -1.2; let h = (l < 0 ? .55 : 1.3) + welle(lon * 1.7, lat * 1.7) * .14; for (const [a, b, r, H] of BERGE) { const d = Math.hypot((lon - a) * KX, lat - b) / r; if (d < 1.6) h += H * Math.exp(-d * d * 2.2) * (1 + .35 * welle(lon * 5, lat * 5)); } return h; };

const LON0 = -4, LON1 = 25, LAT0 = 43, LAT1 = 57.5;
function baueSzene(offen) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fd0ff); scene.fog = new THREE.Fog(0x8fd0ff, 150, 290);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.1); sun.position.set(-50, 90, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -60; sc.right = sc.top = 60; sc.far = 220; sun.shadow.bias = -.0005;
  scene.add(sun, new THREE.HemisphereLight(0xcfe8ff, 0x5a7a48, 1.25));
  // Gelände als Raster, an den Ländergrenzen heller Rand
  const nx = Math.round((LON1 - LON0) / C), nz = Math.round((LAT1 - LAT0) / C), L = new Int8Array((nx + 1) * (nz + 1)), pos = [], col = [], idx = [], c = new THREE.Color(), H = [];
  const at = (i, j) => L[j * (nx + 1) + i], lon = i => LON0 + i * C, lat = j => LAT0 + j * C;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) L[j * (nx + 1) + i] = landAt(lon(i), lat(j));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const l = at(i, j), x = lon(i), y = lat(j), h = hoehe(x, y, l); H.push(h); pos.push(px(x), h, pz(y));
    let rand = false; if (l >= 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = at(Math.min(nx, Math.max(0, i + a)), Math.min(nz, Math.max(0, j + b))); if (m !== l) rand = true; }
    const kueste = l === -1 || l === -2 ? false : h < 1.35 && y > 53.45;
    if (l === -2) c.set(0xd9c58c); else if (l < 0) c.set(welle(x * 3, y * 3) > 0 ? 0x68806a : 0x60775f); else { c.set(FARBE[l]); if (!offen(l)) c.lerp(new THREE.Color(0xb8c4d0), .16); c.multiplyScalar(1 + welle(x * 4, y * 4) * .06); if (h > 2.6) c.lerp(new THREE.Color(0x8d8a92), Math.min(1, (h - 2.6) * .8)); if (h > 4) c.lerp(new THREE.Color(0xffffff), Math.min(1, (h - 4) * 1.2)); if (rand) c.lerp(new THREE.Color(0xffffff), .72); else if (kueste) c.set(0xf0dc9a); }
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const boden = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); boden.receiveShadow = boden.castShadow = true; scene.add(boden);
  const see = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-PI / 2), waterMaterial(0x1278c4, 0x45c4e6)); see.position.y = .1; scene.add(see);
  const y0 = (a, b) => hoehe(a, b, landAt(a, b));
  const b = new Build(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
  // Flüsse
  for (const F of FLUESSE) for (let i = 0; i + 1 < F.length; i++) for (let k = 0; k < 10; k++) { const P = t => { const a = F[i][0] + (F[i + 1][0] - F[i][0]) * t, q = F[i][1] + (F[i + 1][1] - F[i][1]) * t, u = a + welle(a * 3, q * 3) * .04, v = q + welle(q * 3, a * 3) * .03; return [px(u), y0(u, v) + .09, pz(v)]; }, A = P(k / 10), B = P((k + 1) / 10), dx = B[0] - A[0], dz = B[2] - A[2], n = Math.hypot(dx, dz) || 1, ox = -dz / n * .22, oz = dx / n * .22; b.quad([A[0] - ox, A[1], A[2] - oz], [A[0] + ox, A[1], A[2] + oz], [B[0] + ox, B[1], B[2] + oz], [B[0] - ox, B[1], B[2] - oz], 0x2f9fe0); b.quad([B[0] - ox, B[1], B[2] - oz], [B[0] + ox, B[1], B[2] + oz], [A[0] + ox, A[1], A[2] + oz], [A[0] - ox, A[1], A[2] - oz], 0x2f9fe0); }
  // Wälder und Dörfer
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const frei = (x, z) => MITTE.every(([a, q]) => Math.hypot(px(a) - x, pz(q) - z) > 3.4);
  for (let n = 0; n < 2600; n++) { const u = 4 + r() * 13, v = 46 + r() * 10, l = landAt(u, v); if (l === -2) continue; const h = hoehe(u, v, l); if (h > 3.6 || !frei(px(u), pz(v))) continue;
    if (n % 13 === 0 && l >= 0 && h < 2) b.at(px(u), h - .05, pz(v), r() * 6, q => { for (let i = 0; i < 3; i++) { const x = (i - 1) * .62, z = (i % 2) * .45; q.add(G.box(.42, .34, .4), 0xfff4dc, x, .17, z); q.add(G.prism(.54, .3, .48), 0xc4503a, x, .34, z); } });
    else { const s = .55 + r() * .55, f = l < 0 ? 0x5f8a58 : [0x2f8f46, 0x3da052, 0x277a44][n % 3]; b.add(G.cone(.3 * s, .95 * s, 7), f, px(u), h + .42 * s, pz(v)); } }
  // Windräder im Norden
  const rotoren = [];
  for (const [u, v] of [[8.9, 54.5], [9.3, 54.1], [7.6, 53.3], [8.4, 53.45], [12, 54], [11.3, 52.3], [13.9, 53.2]]) { const h = y0(u, v); b.add(G.cyl(.05, .09, 2, 8), 0xffffff, px(u), h + 1, pz(v)); const k = new Build(); for (let i = 0; i < 3; i++) k.add(G.box(.09, .9, .04), 0xffffff, Math.sin(-i * PI * 2 / 3) * .45, Math.cos(i * PI * 2 / 3) * .45, 0, 0, 0, i * PI * 2 / 3); const m = k.mesh(mat); m.position.set(px(u), h + 2, pz(v) + .1); scene.add(m); rotoren.push(m); }
  wahrzeichen(b, y0);
  const feld = b.mesh(mat); feld.castShadow = feld.receiveShadow = true; scene.add(feld);
  // Wolken über den Ländern, die noch kommen
  const w = new Build(); w.add(G.ball(.75, 10, 8), 0xffffff); w.add(G.ball(.55, 10, 8), 0xf2f8ff, .75, -.08, .1); w.add(G.ball(.5, 10, 8), 0xf2f8ff, -.72, -.1, -.08); w.add(G.ball(.42, 10, 8), 0xffffff, .2, .38, -.2);
  const orte = []; for (let n = 0; n < 6000 && orte.length < 60; n++) { const u = 5.5 + r() * 10, v = 47.2 + r() * 8, l = landAt(u, v); if (l < 0 || offen(l)) continue; const x = px(u), z = pz(v); if (orte.some(o => Math.hypot(o[0] - x, o[2] - z) < 5.2)) continue; orte.push([x, hoehe(u, v, l) + 3.4 + r(), z, .8 + r() * .45, r() * 6]); }
  const wolken = new THREE.InstancedMesh(w.mesh(mat).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x8796a8, emissiveIntensity: .35, transparent: true, opacity: .92 }), Math.max(1, orte.length)), o = new THREE.Object3D(); wolken.count = orte.length; scene.add(wolken);
  const zieh = t => { orte.forEach(([x, y, z, s, p], i) => { o.position.set(x + Math.sin(t * .25 + p) * .5, y + Math.sin(t * .6 + p) * .2, z); o.scale.set(s, s * .75, s); o.updateMatrix(); wolken.setMatrixAt(i, o.matrix); }); wolken.instanceMatrix.needsUpdate = true; };
  // Schiffe auf dem Meer
  const schiffe = [[7.4, 54.4, 1.2], [12.6, 54.8, -1], [6.4, 54.1, .8]].map(([u, v, d], i) => { const k = new Build(); k.add(G.rbox(1.7, .35, .65, .15), [0xd9402f, 0x2f62b8, 0x2f8a5a][i], 0, .25, 0); k.add(G.box(.7, .35, .45), 0xffffff, -.25, .58, 0); k.add(G.cyl(.09, .11, .5, 8), 0x2a2a38, -.3, 1, 0); const m = k.mesh(mat); scene.add(m); return t => { m.position.set(px(u) + Math.sin(t * .09 * d + i) * 6, Math.sin(t * 1.6 + i) * .06, pz(v) + Math.cos(t * .07 + i)); m.rotation.y = Math.cos(t * .09 * d + i) * d > 0 ? 0 : PI; }; });
  return { scene, y0, tick: t => { zieh(t); rotoren.forEach((m, i) => { m.rotation.z = t * 1.4 + i; }); schiffe.forEach(f => f(t)); see.material.userData.t && (see.material.userData.t.value = t); } };
}

// Kleine eigene Modelle, je fertigem Land eins pro Strecke
function wahrzeichen(b, y0) {
  const W = 0xffffff, GOLD = 0xffc62e, STEIN = 0xe6dbc6, ROT = 0xb0533a, BLAU = 0x3f73b8, GRUEN = 0x3f8f78, DUNKEL = 0x2a2a38;
  const auf = (lon, lat, fn, s = 2.1) => b.at(px(lon), y0(lon, lat) - .05, pz(lat), 0, fn, s);
  // Hamburg: Konzerthaus mit Wellendach, Frachter und Speicher
  auf(10.25, 53.68, q => { q.add(G.box(1.5, .8, .9), ROT, 0, .4, 0); q.add(G.box(1.4, .8, .85), 0x9fd0f0, 0, 1.2, 0); for (let i = 0; i < 4; i++) q.add(G.cone(.24, .45 + (i % 2) * .25, 8), W, -.52 + i * .35, 1.8 + (i % 2) * .1, 0); });
  auf(9.62, 53.45, q => { for (let i = 0; i < 3; i++) { q.add(G.box(.5, .75, .5), ROT, i * .55 - .55, .38, 0); q.add(G.prism(.58, .42, .56), GRUEN, i * .55 - .55, .75, 0); } });
  // Berlin: Tor und Fernsehturm
  auf(13.12, 52.4, q => { for (let i = 0; i < 6; i++) q.add(G.cyl(.08, .09, 1, 8), STEIN, -.75 + i * .3, .5, 0); q.add(G.box(1.8, .28, .45), STEIN, 0, 1.12, 0); q.add(G.box(.5, .2, .2), GRUEN, 0, 1.36, 0); });
  auf(13.72, 52.62, q => { q.add(G.cyl(.08, .18, 2.6, 8), 0xc9d3df, 0, 1.3, 0); q.add(G.ball(.34, 14, 10), 0xaebccb, 0, 2.65, 0); q.add(G.cyl(.03, .03, 1, 6), ROT, 0, 3.3, 0); });
  // Bayern: Schloss, Festzelt, Berg mit Gipfelkreuz
  auf(10.75, 47.95, q => { q.add(G.box(1.5, .9, .7), W, 0, .45, 0); q.add(G.prism(1.6, .5, .8), BLAU, 0, .9, 0); for (const [x, h] of [[-.85, 1.7], [.8, 2.1], [.25, 1.4]]) { q.add(G.cyl(.2, .22, h, 10), W, x, h / 2, .2); q.add(G.cone(.28, .75, 10), BLAU, x, h + .36, .2); } });
  auf(11.75, 48.25, q => { for (let i = 0; i < 6; i++) { const f = i % 2 ? W : BLAU; q.add(G.box(.3, .55, 1), f, -.75 + i * .3, .28, 0); q.add(G.prism(1.1, .5, .3), f, -.75 + i * .3, .55, 0, 0, PI / 2); } q.add(G.tor(.75, .07, 8, 28), GOLD, 1.7, .95, 0); for (let i = 0; i < 4; i++) q.add(G.box(1.5, .04, .04), W, 1.7, .95, 0, 0, 0, i * PI / 4); q.add(G.box(.1, 1, .5), 0x59616b, 1.7, .45, 0); });
  auf(11.0, 47.5, q => { q.add(G.cone(1.1, 2.1, 7), 0x8d8a92, 0, .9, 0); q.add(G.cone(.55, 1.02, 7), W, 0, 1.48, 0); q.add(G.box(.09, .65, .09), GOLD, 0, 2.25, 0); q.add(G.box(.38, .09, .09), GOLD, 0, 2.36, 0); });
  // Nordrhein-Westfalen: Dom und Förderturm
  auf(6.95, 50.95, q => { q.add(G.box(.7, .9, 1.3), 0x8d8496, 0, .45, -.3); q.add(G.prism(.8, .5, 1.35), GRUEN, 0, .9, -.3); for (const e of [-1, 1]) { q.add(G.box(.36, 1.6, .36), 0x746c80, e * .26, .8, .4); q.add(G.cone(.28, 1.2, 8), 0x8d8496, e * .26, 2.2, .4); } });
  auf(7.55, 51.65, q => { for (const e of [-1, 1]) q.add(G.box(.12, 1.8, .12), 0xd8392c, e * .35, .85, 0, 0, 0, e * .22); q.add(G.box(.12, 1.6, .12), 0xd8392c, .75, .7, 0, 0, 0, .65); q.add(G.tor(.3, .05, 6, 18), DUNKEL, 0, 1.8, 0); q.add(G.box(1, .55, .6), ROT, -.95, .28, 0); });
  // Die übrigen Länder bekommen je ein Zeichen, das unter den Wolken hervorschaut
  auf(14.1, 50.98, q => { for (const [x, h] of [[0, 1.5], [.4, 1.1], [-.38, .9]]) q.add(G.cyl(.14, .24, h, 6), STEIN, x, h / 2, 0); }); auf(8.68, 50.1, q => { for (const [x, h] of [[0, 2.2], [.42, 1.5], [-.4, 1.2]]) q.add(G.box(.3, h, .3), 0x8fb8d8, x, h / 2, 0); });
  auf(8.25, 48.05, q => { q.add(G.box(.8, .9, .5), 0x8a5630, 0, .5, 0); q.add(G.prism(1.1, .6, .7), 0x5a3b2e, 0, .95, 0); q.add(G.cyl(.24, .24, .08, 14), W, 0, .6, .28, PI / 2); }); auf(13.4, 54.45, q => { for (let i = 0; i < 4; i++) q.add(G.box(.35, .9 - i * .12, .3), W, -.5 + i * .34, .4, 0); });
  auf(9.6, 54.55, q => { for (let i = 0; i < 4; i++) q.add(G.cyl(.2 - i * .02, .22 - i * .02, .4, 10), i % 2 ? W : 0xd9402f, 0, .2 + i * .4, 0); q.add(G.cone(.24, .35, 10), DUNKEL, 0, 1.9, 0); });
  auf(10.75, 52.45, q => { for (let i = 0; i < 4; i++) q.add(G.cyl(.11, .13, 1.5, 8), ROT, -.6 + i * .4, .75, 0); q.add(G.box(1.9, .5, .7), ROT, 0, .25, .1); }); auf(10.3, 50.95, q => { q.add(G.cone(.8, .7, 7), 0x3da052, 0, .35, 0); q.add(G.box(.9, .45, .4), STEIN, 0, .85, 0); q.add(G.box(.28, .9, .28), STEIN, .35, 1.05, 0); });
}

let K = null;                                                          // ein Fenster und eine Szene für alle Aufrufe
export function karte(host, { offen, auswahl, fahrer, onPick, zusatz }) {
  const bereit = i => !!CUPS[i] && offen(i), key = CUPS.map((_, i) => +bereit(i)).join('') + fahrer.join(',');
  if (!K) { const r = new THREE.WebGLRenderer({ antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; K = { r, el: document.createElement('div'), cam: new THREE.PerspectiveCamera(36, 1, 1, 600), pos: null }; K.el.className = 'land3d'; K.el.append(r.domElement); }
  if (K.key !== key) {
    K.key = key; K.s = baueSzene(bereit); const m = kartModel(fahrer[0], fahrer[1], true, false, fahrer[2], fahrer[3]); m.root.scale.setScalar(2); K.s.scene.add(m.root); K.kart = m;
  }
  const wo = i => { const [a, b] = MITTE[i]; return [px(a) - .2, pz(b) + 1.5]; };
  K.ziel = auswahl ?? 2; if (!K.pos) K.pos = wo(K.ziel);
  K.el.querySelectorAll('.schild').forEach(e => e.remove());
  K.schilder = CUPS.map((c, i) => { const e = document.createElement('div'); e.className = `schild${bereit(i) ? ' ok' : ''}${i === auswahl ? ' an' : ''}`; e.innerHTML = `${c.name.replace('-', '-<wbr>')}${zusatz?.(i) ?? ''}`; if (bereit(i)) e.addEventListener('click', () => onPick(i)); K.el.append(e); return e; });
  K.bereit = bereit; host.append(K.el);
  const ray = new THREE.Raycaster(), ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4), P = new THREE.Vector3();
  K.r.domElement.onclick = e => { const b = K.r.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, K.cam); if (!ray.ray.intersectPlane(ebene, P)) return; const i = landAt(P.x / KX / S + 10.4, 51.2 - P.z / S); if (i >= 0 && bereit(i)) onPick(i); };
  if (K.laeuft) return; K.laeuft = true; let alt = performance.now(), w = 0, h = 0; const v = new THREE.Vector3();
  const bild = now => {
    if (!K.el.isConnected) { K.laeuft = false; return; } requestAnimationFrame(bild); if (now - alt < 15) return; const dt = Math.min(.1, (now - alt) / 1000), t = now / 1000; alt = now;
    const W = K.el.clientWidth, H = K.el.clientHeight; if (!W || !H) return;
    if (W !== w || H !== h) { w = W; h = H; K.r.setPixelRatio(Math.min(2, devicePixelRatio)); K.r.setSize(W, H, false); K.cam.aspect = W / H; K.cam.updateProjectionMatrix(); }
    // Ganz Deutschland im Bild, leicht zum gewählten Land geneigt
    const d = Math.max(114, 100 / K.cam.aspect), [zx, zz] = wo(K.ziel); K.cam.position.set(zx * .08, d * .87, d * .49 + zz * .05 + 3); K.cam.lookAt(zx * .08, 0, 3.5 + zz * .05); K.cam.updateMatrixWorld();
    const dx = zx - K.pos[0], dz = zz - K.pos[1], weit = Math.hypot(dx, dz), m = K.kart;
    if (weit > .15) { const s = Math.min(weit, dt * Math.max(14, weit * 2.6)); K.pos = [K.pos[0] + dx / weit * s, K.pos[1] + dz / weit * s]; m.root.rotation.y = Math.atan2(dx, dz); } else m.root.rotation.y += (.35 - m.root.rotation.y) * Math.min(1, dt * 6);
    const lon = K.pos[0] / KX / S + 10.4, lat = 51.2 - K.pos[1] / S; m.root.position.set(K.pos[0], Math.max(.3, K.s.y0(lon, lat)) + Math.min(3, weit * .2) + Math.abs(Math.sin(t * 9)) * (weit > .15 ? .15 : .04), K.pos[1]);
    K.s.tick(t); K.r.render(K.s.scene, K.cam);
    K.schilder.forEach((e, i) => { const [a, b] = MITTE[i]; v.set(px(a), K.s.y0(a, b) + (K.bereit(i) ? .4 : 2.6), pz(b) - (K.bereit(i) ? 1.7 : 0)).project(K.cam); const halb = (e.offsetWidth >> 1) + 4; e.style.left = `${clamp((v.x + 1) / 2 * W, halb, W - halb)}px`; e.style.top = `${(1 - v.y) * 50}%`; });
  };
  requestAnimationFrame(bild);
}
