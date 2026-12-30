// Weiche, zusammenhängende Körper: Kugeln, Kegel und Kästen verschmelzen zu einer Form (Abstandsfunktion),
// daraus entsteht ein glattes Netz. So bekommen Figuren Gesichter, Hände, Haare und Stoff statt sichtbarer Grundformen.
import * as THREE from 'three';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, M = new THREE.Matrix4(), E = new THREE.Euler(), C = new THREE.Color(), C2 = new THREE.Color();
let GRID = new Float32Array(1), IDX = new Int32Array(1);

export class Form {
  // k = wie weich Teile ineinander übergehen, res = Kantenlänge des Netzes
  constructor(color, { kind = 0, k = .03, res = .014 } = {}) { Object.assign(this, { color, kind, k, res, ops: [], paints: [], waves: [], tints: [] }); }
  op(t, c, R, p, o = {}) {
    const q = { t, x: c[0], y: c[1], z: c[2], R, p, s: o.cut ? -1 : 1, k: o.k ?? this.k, m: null };
    if (o.rot) { E.set(...o.rot); M.makeRotationFromEuler(E).transpose(); const e = M.elements; q.m = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]]; }
    this.ops.push(q); return this;
  }
  ball(x, y, z, a, b = a, c = a, o) { return this.op(0, [x, y, z], Math.max(a, b, c), [a, b, c], o); }
  // Runder Kegel von A nach B
  cone(ax, ay, az, bx, by, bz, ra, rb = ra, o) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz, rr = ra - rb; if (l2 <= rr * rr + 1e-9) return this.ball(ax, ay, az, Math.max(ra, rb), undefined, undefined, o);
    return this.op(1, [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], Math.sqrt(l2) / 2 + Math.max(ra, rb), [-dx / 2, -dy / 2, -dz / 2, dx, dy, dz, ra, rb, l2, rr, l2 - rr * rr, 1 / l2], o);
  }
  // Kette aus Kegeln: [x, y, z, r], ...
  rope(pts, o) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; this.cone(a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3], o); } return this; }
  box(x, y, z, w, h, d, r = .02, o) { return this.op(2, [x, y, z], Math.hypot(w, h, d) / 2 + r, [w / 2 - r, h / 2 - r, d / 2 - r, r], o); }
  ring(x, y, z, R, r, o) { return this.op(3, [x, y, z], R + r, [R, r, o?.sx ?? 1], o); }
  // Trommel: unten Radius a, oben b, Höhe h, runde Kanten. Für Hutbänder, Krempen und Mützen. sz streckt nach vorn
  drum(x, y, z, a, b, h, r = .012, o) { return this.op(4, [x, y, z], Math.hypot(Math.max(a, b) * Math.max(1, o?.sz ?? 1), h / 2) + r, [a - r, b - r, Math.max(0, h / 2 - r), r, o?.sz ?? 1], o); }
  // beide Seiten
  pair(fn) { for (const s of [-1, 1]) fn(s); return this; }
  paint(x, y, z, a, b, c, color, amount = 1, soft = .5) { this.paints.push([x, y, z, a, b, c, new THREE.Color(color), amount, soft]); return this; }
  // Stoffmuster: fn(x, y, z) liefert nichts oder [Farbe, Stärke]
  tint(fn) { this.tints.push(fn); return this; }
  wave(fn, max = .012) { this.waves.push(fn); this.wm = Math.max(this.wm || 0, max); return this; }

  dist(q, X, Y, Z) {
    let x = X - q.x, y = Y - q.y, z = Z - q.z; const p = q.p, m = q.m; if (m) { const a = m[0] * x + m[1] * y + m[2] * z, b = m[3] * x + m[4] * y + m[5] * z; z = m[6] * x + m[7] * y + m[8] * z; x = a; y = b; }
    if (q.t === 0) { const a = x / p[0], b = y / p[1], c = z / p[2], k0 = Math.sqrt(a * a + b * b + c * c), u = a / p[0], v = b / p[1], w = c / p[2], k1 = Math.sqrt(u * u + v * v + w * w); return k1 < 1e-6 ? -Math.min(p[0], p[1], p[2]) : k0 * (k0 - 1) / k1; }
    if (q.t === 1) {
      x -= p[0]; y -= p[1]; z -= p[2]; const [, , , dx, dy, dz, ra, rb, l2, rr, a2, il2] = p, Y1 = x * dx + y * dy + z * dz, z1 = Y1 - l2, ux = x * l2 - dx * Y1, uy = y * l2 - dy * Y1, uz = z * l2 - dz * Y1, x2 = ux * ux + uy * uy + uz * uz, y2 = Y1 * Y1 * l2, z2 = z1 * z1 * l2, k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(z1) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb; if (Math.sign(Y1) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra; return (Math.sqrt(x2 * a2 * il2) + Y1 * rr) * il2 - ra;
    }
    if (q.t === 2) { const a = Math.abs(x) - p[0], b = Math.abs(y) - p[1], c = Math.abs(z) - p[2]; return Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2 + Math.max(c, 0) ** 2) + Math.min(Math.max(a, b, c), 0) - p[3]; }
    if (q.t === 4) { const u = clamp(y / (p[2] || 1) * .5 + .5, 0, 1), a = Math.sqrt(x * x + (z / p[4]) ** 2) - (p[0] + (p[1] - p[0]) * u), b = Math.abs(y) - p[2]; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - p[3]; }
    const h = Math.sqrt((x / p[2]) ** 2 + z * z) - p[0]; return Math.sqrt(h * h + y * y) - p[1];
  }
  at(x, y, z, L = this.ops, waves = true) {
    let d = 9; for (const q of L) { const e = this.dist(q, x, y, z), k = q.k; if (q.s > 0) { if (d > 8) { d = e; continue; } const h = k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h / k * .25 : 0); } else { const h = k - Math.abs(d + e); d = Math.max(d, -e) + (h > 0 ? h * h / k * .25 : 0); } }
    if (waves && this.waves.length && d < .05) for (const w of this.waves) d += w(x, y, z, d); return d;
  }
  // z der Oberfläche von vorn gesehen
  front(x, y, from = .8) { let z = from; for (let i = 0; i < 80; i++) { const d = this.at(x, y, z); if (d < .0006) return z; z -= Math.max(d * .8, .0006); if (z < -.6) return null; } return z; }

  // Netz an ein Build anhängen. zoom > 1 = gröber. shade(x,y,z,nx,ny,nz) = Verschattung durch andere Teile
  into(b, zoom = 1, shade = null) {
    const h = this.res * zoom, S = 5, add = this.ops.filter(q => q.s > 0), pad = h * 2 + (this.wm || 0) + .01; let x0 = 9, y0 = 9, z0 = 9, x1 = -9, y1 = -9, z1 = -9;
    for (const q of add) { x0 = Math.min(x0, q.x - q.R); x1 = Math.max(x1, q.x + q.R); y0 = Math.min(y0, q.y - q.R); y1 = Math.max(y1, q.y + q.R); z0 = Math.min(z0, q.z - q.R); z1 = Math.max(z1, q.z + q.R); }
    x0 -= pad; y0 -= pad; z0 -= pad; const nx = Math.ceil((x1 + pad - x0) / h / S) * S + 1, ny = Math.ceil((y1 + pad - y0) / h / S) * S + 1, nz = Math.ceil((z1 + pad - z0) / h / S) * S + 1, N = nx * ny * nz, sy = nx, sz = nx * ny;
    if (GRID.length < N) { GRID = new Float32Array(N); IDX = new Int32Array(N); } GRID.fill(NaN, 0, N); IDX.fill(-1, 0, N);
    const cells = [], half = S * h / 2, diag = half * 1.7321;
    for (let k = 0; k + S < nz; k += S) for (let j = 0; j + S < ny; j += S) for (let i = 0; i + S < nx; i += S) {
      const cx = x0 + i * h + half, cy = y0 + j * h + half, cz = z0 + k * h + half, L = this.ops.filter(q => { const r = q.R + diag + q.k + .02, a = cx - q.x, c = cy - q.y, e = cz - q.z; return a * a + c * c + e * e < r * r; }); if (!L.some(q => q.s > 0)) continue;
      if (Math.abs(this.at(cx, cy, cz, L, false)) > diag * 1.7 + (this.wm || 0)) continue; cells.push([i, j, k, L]);
      for (let c = 0; c <= S; c++) for (let v = 0; v <= S; v++) for (let u = 0; u <= S; u++) { const n = i + u + (j + v) * sy + (k + c) * sz; if (GRID[n] !== GRID[n]) GRID[n] = this.at(x0 + (i + u) * h, y0 + (j + v) * h, z0 + (k + c) * h, L); }
    }
    const base = b.p.length / 3, kind = this.kind, e = h * .35; C2.set(this.color); let count = 0; const pc = this.paints, col0 = [C2.r, C2.g, C2.b];
    for (const [i, j, k, L] of cells) for (let c = 0; c < S; c++) for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const X = i + u, Y = j + v, Z = k + c, n = X + Y * sy + Z * sz; let m = 0, px = 0, py = 0, pz = 0, cnt = 0;
      for (let q = 0; q < 8; q++) if (GRID[n + (q & 1) + (q >> 1 & 1) * sy + (q >> 2) * sz] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
      for (const [a, o] of EDGES) if ((m >> a & 1) !== (m >> o & 1)) { const A = GRID[n + (a & 1) + (a >> 1 & 1) * sy + (a >> 2) * sz], B = GRID[n + (o & 1) + (o >> 1 & 1) * sy + (o >> 2) * sz], t = A / (A - B); px += (a & 1) + ((o & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((o >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((o >> 2) - (a >> 2)) * t; cnt++; }
      if (!(cnt > 0)) continue; px = x0 + (X + px / cnt) * h; py = y0 + (Y + py / cnt) * h; pz = z0 + (Z + pz / cnt) * h;
      const a1 = this.at(px + e, py - e, pz - e, L), a2 = this.at(px - e, py - e, pz + e, L), a3 = this.at(px - e, py + e, pz - e, L), a4 = this.at(px + e, py + e, pz + e, L); let gx = a1 - a2 - a3 + a4, gy = -a1 - a2 + a3 + a4, gz = -a1 + a2 - a3 + a4; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
      const d = clamp((a1 + a2 + a3 + a4) / 4, -h * .5, h * .5); px -= gx * d; py -= gy * d; pz -= gz * d;
      let ao = clamp(this.at(px + gx * .035, py + gy * .035, pz + gz * .035, L, false) / .035, 0, 1) * .45 + .55; if (shade) ao *= shade(px, py, pz, gx, gy, gz, this);
      let r = col0[0], g = col0[1], bl = col0[2]; for (const q of pc) { const D = Math.hypot((px - q[0]) / q[3], (py - q[1]) / q[4], (pz - q[2]) / q[5]); if (D < 1) { const w = q[7] * clamp((1 - D) / q[8], 0, 1), f = q[6]; r += (f.r - r) * w; g += (f.g - g) * w; bl += (f.b - bl) * w; } } for (const t of this.tints) { const q = t(px, py, pz); if (q) { const f = q[0], w = q[1]; r += (f.r - r) * w; g += (f.g - g) * w; bl += (f.b - bl) * w; } }
      IDX[n] = base + count++; b.p.push(px, py, pz); b.n.push(gx, gy, gz); b.c.push(r * ao, g * ao, bl * ao); b.e.push(1); b.kd.push(kind);
    }
    for (const [i, j, k] of cells) for (let c = 0; c < S; c++) for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const X = i + u, Y = j + v, Z = k + c, n = X + Y * sy + Z * sz, A = GRID[n] < 0; for (const [d1, d2, d3, w] of [[1, sy, sz, X], [sy, sz, 1, Y], [sz, 1, sy, Z]]) { const B = GRID[n + d1] < 0; if (A === B) continue; const q0 = IDX[n], q1 = IDX[n - d2], q2 = IDX[n - d2 - d3], q3 = IDX[n - d3]; if (q0 < 0 || !(q1 >= 0) || !(q2 >= 0) || !(q3 >= 0)) continue; if (A) b.i.push(q0, q1, q2, q0, q2, q3); else b.i.push(q0, q2, q1, q0, q3, q2); }
    }
    return b;
  }
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// Verschattung an Stellen, wo Teile aneinanderstoßen, zum Beispiel unter Hut und Kinn
export const shadeOf = parts => (x, y, z, nx, ny, nz, self) => { let a = 1; for (const r of [.03, .09]) { const X = x + nx * r, Y = y + ny * r, Z = z + nz * r; let d = 9; for (const f of parts) { if (f === self) continue; for (const q of f.ops) { if (q.s < 0) continue; const u = X - q.x, v = Y - q.y, w = Z - q.z, R = q.R + r; if (u * u + v * v + w * w < R * R) d = Math.min(d, f.dist(q, X, Y, Z)); } } a *= .62 + .38 * clamp(d / r, 0, 1); } return a; };
