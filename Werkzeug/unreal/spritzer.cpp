// Rechnet einmalig, was passiert, wenn das Logo ins Wasser fällt: eine räumliche Flüssigkeitssimulation (FLIP) mit einer Platte in Logogröße.
// Ergebnis: Wasserhöhe, Neigung und Schaum über die Zeit (Wurf.raw), die Gischt als Bilderfolge (Gischt.raw), einzelne Tropfen (Tropfen.bin).
// Aufruf: spritzer.exe <Ausgabeordner> <Threads> [Feinheit]. Einheiten wie im Shader: x rechts, y oben, z nach hinten, Schwerkraft 13
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <complex>
#include <omp.h>
typedef float F; using std::vector; using std::min; using std::max;
struct V { F x, y, z; }; static V operator+(V a, V b) { return { a.x + b.x, a.y + b.y, a.z + b.z }; } static V operator-(V a, V b) { return { a.x - b.x, a.y - b.y, a.z - b.z }; } static V operator*(V a, F s) { return { a.x * s, a.y * s, a.z * s }; } static F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V norm(V a) { return a * (1 / std::sqrt(dot(a, a))); } static V kreuz(V a, V b) { return { a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x }; }
static inline unsigned hh(unsigned x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ x >> 16; } static inline F zu(unsigned a, unsigned b) { return (hh(a * 2654435761u + b * 974634777u) & 0xffffff) / 16777216.f; }
static inline F glatt(F a, F b, F x) { x = min(1.f, max(0.f, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
const F G = 13, X0 = -2.8f, Y0 = -.8f, Z0 = -2.2f, X1 = 2.8f, Y1 = 2.4f, Z1 = 3.4f;
int main(int c, char** v)
{
	const std::string Aus = v[1]; omp_set_num_threads(atoi(v[2])); const F h = c > 3 ? (F)atof(v[3]) : .025f, ih = 1 / h; const int nx = (int)std::lround((X1 - X0) / h), ny = (int)std::lround((Y1 - Y0) / h), nz = (int)std::lround((Z1 - Z0) / h); const size_t N = (size_t)nx * ny * nz;
	auto I = [&](int i, int j, int k) { return ((size_t)k * ny + j) * nx + i; };
	vector<F> U[3], A[3], W[3], p(N), di(N), rho(N); for (int a = 0; a < 3; a++) { U[a].resize(N); A[a].resize(N); W[a].resize(N); } vector<unsigned char> T(N);
	struct P { V x, v; F luft; }; vector<P> q, q2; const int jw = (int)std::lround(-Y0 / h);
	for (int k = 1; k < nz - 1; k++) for (int j = 1; j < jw; j++) for (int i = 1; i < nx - 1; i++) for (int s = 0; s < 8; s++) { const unsigned n = (unsigned)(I(i, j, k) * 8 + s); q.push_back({ { X0 + h * (i + ((s & 1) + .15f + .7f * zu(n, 1)) * .5f), Y0 + h * (j + ((s >> 1 & 1) + .15f + .7f * zu(n, 2)) * .5f), Z0 + h * (k + ((s >> 2) + .15f + .7f * zu(n, 3)) * .5f) }, { 0, 0, 0 }, 0 }); }
	printf("Gitter %d x %d x %d, %zu Teilchen\n", nx, ny, nz, q.size()); fflush(stdout);
	// Kamera wie im Shader
	const V au = { 0, 3.7f, -2.75f }, fw = norm(V{ 0, .1f, .05f } - au), re = { 1, 0, 0 }, ob = kreuz(fw, re), so = norm(V{ .44f, .50f, .80f });
	// Platte: liegt quer zum Blick und fällt von der Kamera weg, also von vorn nach hinten
	const V pr = norm(V{ 1, -.055f, .03f }), pf = norm(fw - pr * dot(fw, pr)), po = kreuz(pf, pr); const V hp = { .80f, .20f, .05f }; auto Ort = [&](F t) { const F w = t < 0 ? 4.3f * t : 4.3f / 5.0f * (1 - std::exp(-5.0f * t)); return fw * w; }; auto Tempo = [&](F t) { return fw * (t < 0 ? 4.3f : 4.3f * std::exp(-5.0f * t)); };
	// Ausgabefelder
	const int HN = 256, HZ = 64; const F HL = 8, HD = .05f; vector<F> HF((size_t)HN * HN * HZ), SF(HF.size()); vector<F> Hk(nx * nz), Sch(nx * nz), Sch2(nx * nz), Ein(nx * nz); int hz = 0;
	const int GW = 682, GH = 512, GZ = 48; const F GX0 = -1.15f, GX1 = 1.15f, GY0 = -.68f, GY1 = GY0 + 2.3f * GH / GW, GD = 1 / 32.f; vector<F> GA((size_t)GW * GH * GZ), GL(GA.size()); int gz = 0; struct Tr { F t; V x, v; }; vector<Tr> Tro;
	const int SZ = 3; vector<vector<unsigned>> Fach(nz / SZ + 1); const F dt = .0045f * h / .025f; F t = -.02f; const int Ma = omp_get_max_threads(); double tt = omp_get_wtime(); int st = 0; F Ruhe = 0, Null = 0;
	while (hz < 24 || gz < GZ)
	{
		// Nach Ort sortieren, damit nahe Teilchen nah im Speicher liegen
		if (st % 6 == 0) { vector<unsigned> An(N + 1), Ze(q.size()); 
#pragma omp parallel for
			for (long long n = 0; n < (long long)q.size(); n++) { const V x = q[n].x; Ze[n] = (unsigned)I(min(nx - 1, max(0, (int)((x.x - X0) * ih))), min(ny - 1, max(0, (int)((x.y - Y0) * ih))), min(nz - 1, max(0, (int)((x.z - Z0) * ih)))); }
			for (unsigned z : Ze) An[z + 1]++; for (size_t i = 0; i < N; i++) An[i + 1] += An[i]; q2.resize(q.size()); for (size_t n = 0; n < q.size(); n++) q2[An[Ze[n]]++] = q[n]; q.swap(q2); }
		for (auto& f : Fach) f.clear(); for (size_t n = 0; n < q.size(); n++) Fach[min(nz - 1, max(0, (int)((q[n].x.z - Z0) * ih))) / SZ].push_back((unsigned)n);
#pragma omp parallel for
		for (long long i = 0; i < (long long)N; i++) { for (int a = 0; a < 3; a++) U[a][i] = W[a][i] = 0; rho[i] = 0; T[i] = 0; }
		auto Gew = [&](V x, int a, int& i, int& j, int& k, F* w) { F gx = (x.x - X0) * ih - (a == 0 ? 0 : .5f), gy = (x.y - Y0) * ih - (a == 1 ? 0 : .5f), gz_ = (x.z - Z0) * ih - (a == 2 ? 0 : .5f); i = min(nx - 2, max(0, (int)gx)); j = min(ny - 2, max(0, (int)gy)); k = min(nz - 2, max(0, (int)gz_)); const F u = gx - i, v = gy - j, s = gz_ - k; w[0] = (1 - u) * (1 - v) * (1 - s); w[1] = u * (1 - v) * (1 - s); w[2] = (1 - u) * v * (1 - s); w[3] = u * v * (1 - s); w[4] = (1 - u) * (1 - v) * s; w[5] = u * (1 - v) * s; w[6] = (1 - u) * v * s; w[7] = u * v * s; };
		const size_t O[8] = { 0, 1, (size_t)nx, (size_t)nx + 1, (size_t)nx * ny, (size_t)nx * ny + 1, (size_t)nx * ny + nx, (size_t)nx * ny + nx + 1 };
		for (int g = 0; g < 2; g++)
#pragma omp parallel for schedule(dynamic)
			for (int f = g; f < (int)Fach.size(); f += 2) for (unsigned n : Fach[f]) { const P& s = q[n]; int i, j, k; F w[8]; const F ve[3] = { s.v.x, s.v.y, s.v.z }; for (int a = 0; a < 4; a++) { Gew(s.x, a, i, j, k, w); const size_t b = I(i, j, k); if (a == 3) for (int e = 0; e < 8; e++) rho[b + O[e]] += w[e]; else for (int e = 0; e < 8; e++) { U[a][b + O[e]] += w[e] * ve[a]; W[a][b + O[e]] += w[e]; } } T[I(min(nx - 1, max(0, (int)((s.x.x - X0) * ih))), min(ny - 1, max(0, (int)((s.x.y - Y0) * ih))), min(nz - 1, max(0, (int)((s.x.z - Z0) * ih))))] = 1; }
		const V Pl = Ort(t), Pv = Tempo(t); const bool bPl = t < .55f; auto InPl = [&](V x, F r) { const V d = x - Pl; return std::fabs(dot(d, pr)) < hp.x + r && std::fabs(dot(d, po)) < hp.y + r && std::fabs(dot(d, pf)) < hp.z + r; };
#pragma omp parallel for schedule(dynamic, 2)
		for (int k = 0; k < nz; k++) for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) { const size_t b = I(i, j, k); if (i == 0 || j == 0 || k == 0 || i == nx - 1 || k == nz - 1) T[b] = 2; else if (bPl && InPl({ X0 + h * (i + .5f), Y0 + h * (j + .5f), Z0 + h * (k + .5f) }, 0)) T[b] = 3; for (int a = 0; a < 3; a++) { if (W[a][b] > 1e-6f) U[a][b] /= W[a][b]; A[a][b] = U[a][b]; } if (W[1][b] > 1e-6f) U[1][b] -= G * dt; }
		auto Fest = [&](int a, size_t b, size_t l) { const unsigned char m = max(T[b], T[l]); if (m >= 2) U[a][b] = m == 3 ? (a == 0 ? Pv.x : a == 1 ? Pv.y : Pv.z) : 0; };
#pragma omp parallel for
		for (int k = 1; k < nz; k++) for (int j = 1; j < ny; j++) for (int i = 1; i < nx; i++) { const size_t b = I(i, j, k); Fest(0, b, b - 1); Fest(1, b, b - nx); Fest(2, b, b - (size_t)nx * ny); }
		if (Ruhe == 0) { double s = 0; long long n = 0; for (int k = nz / 4; k < nz / 2; k++) for (int j = 3; j < jw - 3; j++) for (int i = nx / 4; i < nx / 2; i++) s += rho[I(i, j, k)], n++; Ruhe = (F)(s / n); }
		const size_t ly = nx, lz = (size_t)nx * ny;
#pragma omp parallel for
		for (int k = 1; k < nz - 1; k++) for (int j = 1; j < ny - 1; j++) for (int i = 1; i < nx - 1; i++) { const size_t b = I(i, j, k); if (T[b] != 1) { p[b] = 0; continue; } di[b] = U[0][b + 1] - U[0][b] + U[1][b + ly] - U[1][b] + U[2][b + lz] - U[2][b]; const F k_ = rho[b] / Ruhe - 1; if (k_ > 0) di[b] -= min(k_, .5f) * .12f / dt * h; }
		for (int it = 0; it < 90; it++) for (int f = 0; f < 2; f++)
#pragma omp parallel for
			for (int k = 1; k < nz - 1; k++) for (int j = 1; j < ny - 1; j++) { const size_t z = I(0, j, k); for (int i = 1 + ((j + k + f) & 1); i < nx - 1; i += 2) { const size_t b = z + i; if (T[b] != 1) continue; const size_t nb[6] = { b - 1, b + 1, b - ly, b + ly, b - lz, b + lz }; F s = 0; int n = 0; for (size_t o : nb) if (T[o] < 2) { s += p[o]; n++; } if (n) p[b] += 1.88f * ((s - di[b]) / n - p[b]); } }
#pragma omp parallel for
		for (int k = 1; k < nz; k++) for (int j = 1; j < ny; j++) for (int i = 1; i < nx; i++) { const size_t b = I(i, j, k), l[3] = { b - 1, b - ly, b - lz }; for (int a = 0; a < 3; a++) if (T[b] < 2 && T[l[a]] < 2 && (T[b] == 1 || T[l[a]] == 1)) U[a][b] -= p[b] - p[l[a]]; }
		// Oberfläche je Säule: bis wohin das Wasser vom Grund aus zusammenhängt
#pragma omp parallel for
		for (int k = 0; k < nz; k++) for (int i = 0; i < nx; i++) { int kk = min(nz - 2, max(1, k)), ii = min(nx - 2, max(1, i)), j = 1; while (j < ny - 2 && (T[I(ii, j, kk)] == 1 || T[I(ii, j, kk)] == 3)) j++; const F vo = min(1.f, rho[I(ii, j, kk)] / Ruhe * 2); Hk[k * nx + i] = Y0 + h * (j + (vo < 1 ? vo - .5f : 0)) + .25f * h; Ein[k * nx + i] = 0; }
		if (st == 0) { double s = 0; for (F x : Hk) s += x; Null = (F)(s / Hk.size()); } for (F& x : Hk) x -= Null; vector<vector<Tr>> Nt(Ma);
#pragma omp parallel for schedule(static)
		for (long long n = 0; n < (long long)q.size(); n++) { P& s = q[n]; int i, j, k; F w[8], ne[3], al[3]; for (int a = 0; a < 3; a++) { Gew(s.x, a, i, j, k, w); const size_t b = I(i, j, k); F su = 0, x = 0, y = 0; for (int e = 0; e < 8; e++) { const size_t o = b + O[e]; if (W[a][o] > 1e-6f) { su += w[e]; x += w[e] * U[a][o]; y += w[e] * A[a][o]; } } if (su > 1e-6f) { ne[a] = x / su; al[a] = y / su; } else ne[a] = al[a] = 0; }
			const V gn = { ne[0], ne[1], ne[2] }, ga = { al[0], al[1], al[2] }, vn = gn * .04f + (s.v + gn - ga) * .96f; const int ci = min(nx - 1, max(0, (int)((s.x.x - X0) * ih))), ck = min(nz - 1, max(0, (int)((s.x.z - Z0) * ih))); const F Hs = Hk[ck * nx + ci]; const bool frei = s.x.y > Hs + .6f * h; V vv = vn; const F rd = min(min(s.x.x - X0, X1 - s.x.x), min(s.x.z - Z0, Z1 - s.x.z)); if (!frei && rd < .5f) vv = vv * (1 - .06f * (1 - rd / .5f));
			if (frei) { vv = vv * (1 - .25f * dt); if (s.luft == 0 && vv.y > .6f && zu((unsigned)n, st + 9) < .03f) Nt[omp_get_thread_num()].push_back({ t, s.x, vv }); s.luft += dt; } else { if (s.luft > .05f) 
#pragma omp atomic
					Ein[ck * nx + ci] += min(1.f, std::fabs(s.v.y) * .35f); s.luft = 0; }
			s.v = vv; s.x = s.x + vv * dt; if (bPl && InPl(s.x, .15f * h)) { const V d = s.x - Pl; const F e[3] = { hp.x - std::fabs(dot(d, pr)), hp.y - std::fabs(dot(d, po)), hp.z - std::fabs(dot(d, pf)) }; const int m = e[2] <= e[0] && e[2] <= e[1] ? 2 : e[1] <= e[0] ? 1 : 0; const V r = m == 0 ? pr : m == 1 ? po : pf; s.x = s.x + r * ((dot(d, r) > 0 ? 1 : -1) * (e[m] + .15f * h)); }
			if (s.x.x < X0 + 1.1f * h || s.x.x > X1 - 1.1f * h || s.x.z < Z0 + 1.1f * h || s.x.z > Z1 - 1.1f * h || s.x.y > Y1 - 1.1f * h) if (frei) s.luft = -1;
			s.x.x = min(X1 - 1.01f * h, max(X0 + 1.01f * h, s.x.x)); s.x.y = min(Y1 - 1.01f * h, max(Y0 + 1.01f * h, s.x.y)); s.x.z = min(Z1 - 1.01f * h, max(Z0 + 1.01f * h, s.x.z)); }
		for (size_t n = 0; n < q.size();) if (q[n].luft < 0) { q[n] = q.back(); q.pop_back(); } else n++; // wer den Rand des Beckens erreicht, ist aus dem Bild
		for (auto& x : Nt) Tro.insert(Tro.end(), x.begin(), x.end());
		// Schaum: entsteht, wo Tropfen einschlagen und das Wasser an der Oberfläche heftig durcheinander läuft, treibt mit der Strömung und zerfällt
#pragma omp parallel for
		for (int k = 0; k < nz; k++) for (int i = 0; i < nx; i++) { const int j = min(ny - 2, max(1, (int)((Hk[k * nx + i] - Y0) * ih) - 1)); const int ii = min(nx - 2, max(1, i)), kk = min(nz - 2, max(1, k)); const size_t b = I(ii, j, kk); const F ux = W[0][b] > 0 ? U[0][b] : 0, uz = W[2][b] > 0 ? U[2][b] : 0, uy = W[1][b] > 0 ? U[1][b] : 0; const F x = min(nx - 1.01f, max(0.f, i - ux * dt * ih)), z = min(nz - 1.01f, max(0.f, k - uz * dt * ih)); const int a = (int)x, e = (int)z; const F u = x - a, w = z - e; F s = (Sch[e * nx + a] * (1 - u) + Sch[e * nx + a + 1] * u) * (1 - w) + (Sch[(e + 1) * nx + a] * (1 - u) + Sch[(e + 1) * nx + a + 1] * u) * w;
			const size_t b1 = I(min(nx - 2, ii + 1), j, kk), b2 = I(ii, j, min(nz - 2, kk + 1)); const F wi = std::fabs(U[0][b1] - ux) + std::fabs(U[2][b2] - uz) + std::fabs(U[1][b1] - uy) + std::fabs(U[1][b2] - uy); s += min(.5f, Ein[k * nx + i] * .030f) + max(0.f, wi - .55f) * dt * 7; s *= 1 - dt * .42f; Sch2[k * nx + i] = min(1.35f, s); }
		Sch.swap(Sch2); t += dt; st++;
		if (getenv("GK_SCHAU") && st % 25 == 0) { int y[13] = {}; double w[13] = {}, l[13] = {}; for (auto& s : q) if (s.x.y > .6f) { const int i = min(12, (int)(s.x.y * 5)); y[i]++; w[i] += s.v.y; l[i] += s.luft; } for (int i = 3; i < 13; i++) printf("  y%.1f n%d v%.1f l%.1f", i * .2, y[i], y[i] ? w[i] / y[i] : 0, y[i] ? l[i] / y[i] : 0); printf("\n"); }
		if (st % 25 == 0) { printf("t %.3f, %.0f s, Tropfen %zu, Hoehe %.2f\n", t, omp_get_wtime() - tt, Tro.size(), *std::max_element(Hk.begin(), Hk.end())); fflush(stdout); }
		// Höhenbild
		if (hz < 24 && t >= hz * HD) {
#pragma omp parallel for
			for (int y = 0; y < HN; y++) for (int x = 0; x < HN; x++) { const F wx = (x + .5f) / HN * HL - HL / 2, wz = (y + .5f) / HN * HL - HL / 2; F s = 0, m = 0, g = 0; const int R = max(1, (int)(.045f * ih)); const int ci = (int)((wx - X0) * ih), ck = (int)((wz - Z0) * ih); if (wx > X0 + .05f && wx < X1 - .05f && wz > Z0 + .05f && wz < Z1 - .05f) for (int b = -R; b <= R; b++) for (int a = -R; a <= R; a++) { const int i = ci + a, k = ck + b; if (i < 1 || k < 1 || i > nx - 2 || k > nz - 2) continue; const F e = std::exp(-(a * a + b * b) * 1.6f / (R * R)); s += e * min(.95f, Hk[k * nx + i]); m += e * Sch[k * nx + i]; g += e; } const F rd = min(min(wx - X0, X1 - wx), min(wz - Z0, Z1 - wz)), f = glatt(.05f, 1.1f, rd); HF[((size_t)hz * HN + y) * HN + x] = g > 0 ? s / g * f : 0; SF[((size_t)hz * HN + y) * HN + x] = g > 0 ? m / g * f : 0; } hz++; }
		// Gischtbild
		if (gz < GZ && t >= (gz + .5f) * GD) { const F l = .05f; const int lx = (int)((X1 - X0) / l), ly_ = (int)((Y1 - 0) / l) + 2, lz_ = (int)((Z1 - Z0) / l); vector<F> D((size_t)lx * ly_ * lz_), Li(D.size()); vector<unsigned> Lu; for (size_t n = 0; n < q.size(); n++) { const V x = q[n].x; if (x.y < -.08f || x.x * x.x + x.z * x.z > 1.9f * 1.9f) continue; const int ci = min(nx - 1, max(0, (int)((x.x - X0) * ih))), ck = min(nz - 1, max(0, (int)((x.z - Z0) * ih))); if (x.y > Hk[ck * nx + ci] + .7f * h) { Lu.push_back((unsigned)n); const int a = (int)((x.x - X0) / l), b = (int)(x.y / l), e = (int)((x.z - Z0) / l); if (b >= 0 && b < ly_ && a < lx && e < lz_) D[((size_t)e * ly_ + b) * lx + a] += 1; } }
			const F kd = h * h * h / 8 / (l * l * l) * 11; 
#pragma omp parallel for
			for (int e = 0; e < lz_; e++) for (int b = 0; b < ly_; b++) for (int a = 0; a < lx; a++) { F s = 0; for (int r = 1; r < 26; r++) { const int x = (int)(a + .5f + so.x * r), y = (int)(b + .5f + so.y * r), z = (int)(e + .5f + so.z * r); if (x < 0 || y < 0 || z < 0 || x >= lx || y >= ly_ || z >= lz_) break; s += D[((size_t)z * ly_ + y) * lx + x]; } Li[((size_t)e * ly_ + b) * lx + a] = std::exp(-s * kd); }
			F* Aa = &GA[(size_t)gz * GW * GH], * Ll = &GL[(size_t)gz * GW * GH]; const int Ki = 14, St = 6; const F Kg = .050f * (h / .025f) * (h / .025f) * (h / .025f);
			vector<vector<F>> Pa(Ma), Pl_(Ma);
#pragma omp parallel
			{ const int id = omp_get_thread_num(); auto& a_ = Pa[id]; auto& l_ = Pl_[id]; a_.assign(GW * GH, 0); l_.assign(GW * GH, 0);
#pragma omp for schedule(static)
				for (long long m = 0; m < (long long)Lu.size(); m++) { const P& s = q[Lu[m]]; F Na = 0; { const int a = (int)((s.x.x - X0) / l), c = (int)(s.x.y / l), e = (int)((s.x.z - Z0) / l); for (int k = 0; k < 27; k++) { const int a1 = a + k % 3 - 1, c1 = c + k / 3 % 3 - 1, e1 = e + k / 9 - 1; if (a1 >= 0 && a1 < lx && c1 >= 0 && c1 < ly_ && e1 >= 0 && e1 < lz_) Na += D[((size_t)e1 * ly_ + c1) * lx + a1]; } } Na *= (h / .022f) * (h / .022f) * (h / .022f); if (Na < 5) continue; const F Di = min(1.f, Na / 45); const unsigned id0 = (unsigned)(hh((unsigned)(s.v.x * 9000)) ^ hh((unsigned)(s.v.z * 9000) + 77)); for (int c = 0; c < Ki; c++) { const F br = h * .8f + .10f * min(.7f, s.luft); const V o = { (zu(id0, c * 3) + zu(id0, c * 3 + 50) - 1) * br, (zu(id0, c * 3 + 1) + zu(id0, c * 3 + 51) - 1) * br, (zu(id0, c * 3 + 2) + zu(id0, c * 3 + 52) - 1) * br }; for (int e = 0; e < St; e++) { const V x = s.x + o + s.v * (((e + zu(id0, e + 200)) / St - .5f) * GD * .55f), d = x - au; const F z = dot(d, fw); if (z < .25f) continue; const F sx = (d.x / z * 1.55f - GX0) / (GX1 - GX0) * GW - .5f, sy = (GY1 - dot(d, ob) / z * 1.55f) / (GY1 - GY0) * GH - .5f; const int ix = (int)std::floor(sx), iy = (int)std::floor(sy); if (ix < 1 || iy < 1 || ix >= GW - 2 || iy >= GH - 2) continue; const F tx = min(lx - 1.01f, max(0.f, (x.x - X0) / l - .5f)), ty = min(ly_ - 1.01f, max(0.f, x.y / l - .5f)), tz = min(lz_ - 1.01f, max(0.f, (x.z - Z0) / l - .5f)); const int ia = (int)tx, ib = (int)ty, ie = (int)tz; const F fa = tx - ia, fb = ty - ib, fe = tz - ie; auto LL = [&](int a, int b, int e) { return Li[((size_t)(ie + e) * ly_ + ib + b) * lx + ia + a]; }; const F li = ((LL(0, 0, 0) * (1 - fa) + LL(1, 0, 0) * fa) * (1 - fb) + (LL(0, 1, 0) * (1 - fa) + LL(1, 1, 0) * fa) * fb) * (1 - fe) + ((LL(0, 0, 1) * (1 - fa) + LL(1, 0, 1) * fa) * (1 - fb) + (LL(0, 1, 1) * (1 - fa) + LL(1, 1, 1) * fa) * fb) * fe, g = Kg * 21 / (z * z) * (GW / 682.f) * (1.1f - .6f * min(1.f, s.luft)) * Di * (z < 2 ? .25f * z * z * .5f : 1); const F u = sx - ix, w = sy - iy; for (int yy = 0; yy < 2; yy++) for (int xx = 0; xx < 2; xx++) { const F f = g * (xx ? u : 1 - u) * (yy ? w : 1 - w); a_[(iy + yy) * GW + ix + xx] += f; l_[(iy + yy) * GW + ix + xx] += f * li; } } } } }
			for (int th = 0; th < Ma; th++) if (Pa[th].size()) for (int i = 0; i < GW * GH; i++) Aa[i] += Pa[th][i], Ll[i] += Pl_[th][i];
			gz++; }
	}
	// Ab hier laufen die Wellen nach der Wellengleichung für tiefes Wasser weiter: jede Länge mit ihrer eigenen Geschwindigkeit
	typedef std::complex<double> C; const int M = 512; const double L = 16; auto fft = [&](vector<C>& a, int s) { auto eine = [&](C* d, int n) { for (int i = 1, j = 0; i < n; i++) { int b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) std::swap(d[i], d[j]); } for (int l = 2; l <= n; l <<= 1) { const C wl = std::polar(1., s * 6.283185307179586 / l); for (int i = 0; i < n; i += l) { C w = 1; for (int j = 0; j < l / 2; j++) { const C u = d[i + j], x = d[i + j + l / 2] * w; d[i + j] = u + x; d[i + j + l / 2] = u - x; w *= wl; } } } };
#pragma omp parallel for
		for (int y = 0; y < M; y++) eine(&a[(size_t)y * M], M);
#pragma omp parallel for
		for (int x = 0; x < M; x++) { vector<C> z(M); for (int y = 0; y < M; y++) z[y] = a[(size_t)y * M + x]; eine(z.data(), M); for (int y = 0; y < M; y++) a[(size_t)y * M + x] = z[y]; } };
	const int z1 = 17; vector<C> e0((size_t)M * M), w0((size_t)M * M); for (int y = 0; y < HN; y++) for (int x = 0; x < HN; x++) { const size_t i = (size_t)(y + M / 4) * M + x + M / 4; auto H = [&](int z) { return HF[((size_t)z * HN + y) * HN + x]; }; e0[i] = H(z1); w0[i] = (H(z1 + 2) - H(z1 - 2)) / (4 * HD); } fft(e0, -1); fft(w0, -1);
	for (int z = z1; z < HZ; z++) { const double ta = (z - z1) * HD; vector<C> e((size_t)M * M); for (int y = 0; y < M; y++) for (int x = 0; x < M; x++) { const size_t i = (size_t)y * M + x; const double kx = (x < M / 2 ? x : x - M) * 6.283185307 / L, kz = (y < M / 2 ? y : y - M) * 6.283185307 / L, k = std::hypot(kx, kz); if (k == 0) continue; const double o = std::sqrt(G * k + .02 * k * k * k), d = std::exp(-.0045 * k * k * ta - std::pow(k / 42, 4)); e[i] = (e0[i] * std::cos(o * ta) + w0[i] * std::sin(o * ta) / o) * d / (double)(M * M); } fft(e, 1);
		const F m = glatt(0, .35f, (F)ta); for (int y = 0; y < HN; y++) for (int x = 0; x < HN; x++) { F& o = HF[((size_t)z * HN + y) * HN + x]; const F wx = std::fabs((x + .5f) / HN * 2 - 1), wz = std::fabs((y + .5f) / HN * 2 - 1), f = glatt(1, .84f, max(wx, wz)), n = (F)e[(size_t)(y + M / 4) * M + x + M / 4].real() * f; o = z < 24 ? o * (1 - m) + n * m : n; if (z >= 24) SF[((size_t)z * HN + y) * HN + x] = SF[((size_t)(z - 1) * HN + y) * HN + x] * (1 - HD * .55f); } }
	auto B = [](F x) { return (unsigned char)min(255.f, max(0.f, x * 255 + .5f)); }; const F hm = 1, sm = 2; vector<unsigned char> R((size_t)2048 * 2048 * 4); for (int z = 0; z < HZ; z++) for (int y = 0; y < HN; y++) for (int x = 0; x < HN; x++) { auto H = [&](int a, int b) { return HF[((size_t)z * HN + min(HN - 1, max(0, b))) * HN + min(HN - 1, max(0, a))]; }; const size_t o = ((size_t)((z >> 3) * HN + y) * 2048 + (z & 7) * HN + x) * 4; const F d = 2 * HL / HN; R[o] = B(.5f + H(x, y) / hm / 2); R[o + 1] = B(.5f + (H(x + 1, y) - H(x - 1, y)) / d / sm / 2); R[o + 2] = B(.5f + (H(x, y + 1) - H(x, y - 1)) / d / sm / 2); R[o + 3] = max<unsigned char>(1, B(SF[((size_t)z * HN + y) * HN + x])); }
	auto Schreib = [&](const char* n, const void* d, size_t g) { FILE* f = fopen((Aus + "/" + n).c_str(), "wb"); fwrite(d, 1, g, f); fclose(f); }; Schreib("Wurf.raw", R.data(), R.size());
	vector<unsigned char> Q((size_t)4096 * 4096 * 4, 0); for (int z = 0; z < GZ; z++) for (int y = 0; y < GH; y++) for (int x = 0; x < GW; x++) { const size_t i = ((size_t)z * GH + y) * GW + x, o = ((size_t)(z / 6 * GH + y) * 4096 + z % 6 * GW + x) * 4; const F r = min(min(x, GW - 1 - x), min(y, GH - 1 - y)) / 14.f, a = (1 - std::exp(-GA[i])) * min(1.f, r); Q[o] = B(a); Q[o + 1] = B(GA[i] > 1e-5f ? GL[i] / GA[i] : .5f); } for (size_t i = 3; i < Q.size(); i += 4) Q[i] = 255; Schreib("Gischt.raw", Q.data(), Q.size());
	// Tropfen: eine Auswahl, mit Abflugzeit, Ort und Geschwindigkeit
	for (size_t i = Tro.size(); i > 1; i--) std::swap(Tro[i - 1], Tro[hh((unsigned)i * 77) % i]); if (Tro.size() > 3600) Tro.resize(3600); Schreib("Spritzer.bin", Tro.data(), Tro.size() * sizeof(Tr)); printf("FERTIG %zu Tropfen, %.0f s\n", Tro.size(), omp_get_wtime() - tt); return 0;
}
