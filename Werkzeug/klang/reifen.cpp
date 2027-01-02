// Realistischer Driftklang: Jeder Reifen hat viele Gummistollen, die auf rauem Asphalt haften, abreißen und wieder greifen (Haftgleiten).
// Das Quietschen entsteht dabei von selbst, kein Ton wird vorgegeben. Je stärker der Drift, desto schneller rutscht das Gummi.
// Aufruf: reifen <Importordner> <Ziel.wav> <griff> <grundton Hz> <rauheit 0..1> <quietschen laut> <gummi laut>   z. B. 2.4 960 .5 .62 .5
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <string>
#include <vector>
#include <algorithm>
#include <random>
using V = std::vector<float>; const int R = 48000, UE = 4; const float P2 = 6.2831853f, D = 8.4f; const int N = int(D * R);
static float sm(float a, float b, float x) { x = std::clamp((x - a) / (b - a), 0.f, 1.f); return x * x * (3 - 2 * x); }
// Stärke des Drifts: erst ein kurzer leichter, dann ein langer, der immer härter wird
static float Fest = -1; static bool Anfang = false; // für die Schleifen im Spiel bleibt die Stärke gleich, beim Einlenken schießt sie kurz hoch
static float Kraft(float t) { if (Anfang) return .95f * sm(0, .05f, t) * (1 - sm(.10f, .46f, t)); if (Fest >= 0) return Fest; float a = .34f * sm(.6f, .8f, t) * (1 - sm(1.75f, 1.95f, t)), b = sm(2.8f, 2.95f, t) * (1 - sm(6.75f, 6.9f, t)) * (.52f + .46f * sm(3.1f, 6.3f, t)); return std::max(a, b); }
struct Irr { std::mt19937 r; float k, v = 0, w = 0, z = 0; int n, i = 0; Irr(int s, float hz, float rate) : r(s) { k = 1 - std::exp(-P2 * hz / rate); n = std::max(1, int(rate / hz / 3)); } float operator()() { if (i++ % n == 0) z = std::uniform_real_distribution<float>(-1, 1)(r); v += k * (z - v); w += k * (v - w); return 1.6f * w; } };
static V Lade(const std::string& p) { FILE* f = fopen(p.c_str(), "rb"); if (!f) { printf("fehlt %s\n", p.c_str()); exit(1); } std::vector<uint8_t> b(50000000); b.resize(fread(b.data(), 1, b.size(), f)); fclose(f); size_t o = 12; while (std::string((char*)&b[o], 4) != "data") o += 8 + *(uint32_t*)&b[o + 4]; uint32_t n = *(uint32_t*)&b[o + 4]; V a(n / 2); for (size_t i = 0; i < a.size(); i++) a[i] = ((int16_t*)&b[o + 8])[i] / 32768.f; return a; }
static void Reifen(int seed, float f0, float last, float quietsch, float rau, V& A)
{
	const int S = 14; const float Ra = float(R * UE), dt = 1 / Ra; std::mt19937 r(seed); std::normal_distribution<float> g; std::uniform_real_distribution<float> u(-1, 1);
	float x[S] = {}, v[S] = {}, w[S], gn[S], X = 0, W = 0, X2 = 0, W2 = 0, rn[S] = {}; for (int j = 0; j < S; j++) { w[j] = P2 * f0 * (1 + .10f * u(r)); gn[j] = .8f + .3f * u(r); }
	Irr weit(seed + 1, .8f, R), greif(seed + 2, 5.5f, R), eng(seed + 3, 23, R), spur(seed + 4, 11, R); float lp = 0, lp2 = 0, dec[4] = {}; A.assign(N, 0);
	for (int i = 0; i < N; i++)
	{
		const float t = float(i) / R, K = Kraft(t); const float ww = weit(), gg = greif(), ee = eng(), ss = spur(); if (K < .002f) { for (int j = 0; j < S; j++) { v[j] *= .99f; x[j] *= .99f; } X *= .995f; W *= .995f; }
		const float Vs = .35f + .95f * K + .12f * ss * K, Ton = (1 + .05f * ww + .012f * ee) * (1.07f - .15f * K), Druck = last * std::max(0.f, K * (1 + .65f * gg + .25f * ee)) * quietsch; float aus = 0;
		for (int q = 0; q < UE; q++)
		{
			const float C = W; float F = 0;
			for (int j = 0; j < S; j++)
			{
				rn[j] += .10f * (g(r) - rn[j]); const float wj = w[j] * Ton, vr = Vs - v[j], av = std::fabs(vr), mu = (.62f + .62f * std::exp(-av / (.42f * (.5f + Vs)))) * std::tanh(vr * 14), No = 5200 * gn[j] * Druck * std::max(0.f, 1 + rau * 2.2f * rn[j]);
				v[j] += dt * (No * mu - wj * wj * x[j] - (.05f * wj + 60) * v[j] + 900 * (C - v[j])); x[j] += dt * v[j]; F += v[j];
			}
			F /= S; const float wc = P2 * f0 * Ton; W += dt * (-wc * wc * X - .07f * wc * W + 2200 * (F - W)); X += dt * W; // gemeinsame Seitenwand koppelt die Stollen
			const float wr = P2 * 232; W2 += dt * (-wr * wr * X2 - .22f * wr * W2 + 900 * F); X2 += dt * W2; aus += F + .35f * W + .25f * W2;
		}
		A[i] = aus / UE;
	}
	float h = 0, z = 0; double s = 0; for (float& y : A) { const float alt = y; h += .02f * (y - h); y = .35f * (y - h) + 5.5f * (alt - z); z = alt; s += y * y; } s = .2 * last / std::sqrt(s / N + 1e-9); for (float& y : A) y *= float(s); // abgestrahlt wird vor allem die Beschleunigung, dadurch klingen die Obertöne mit
}
// Gummi schrubbt über die Körnung der Straße: unzählige kleine Abrisse statt glattem Rauschen
static void Schrubben(int seed, float rau, V& A)
{
	std::mt19937 r(seed); std::normal_distribution<float> g; std::uniform_real_distribution<float> u(0, 1); Irr m(seed + 1, 9, R), m2(seed + 2, 47, R); float a = 0, b = 0, c = 0, d = 0, e = 0, l = 0, korn = 0; A.assign(N, 0);
	for (int i = 0; i < N; i++)
	{
		const float K = Kraft(float(i) / R), mm = m(), nn = m2(); if (u(r) < (900 + 2600 * K) / R) korn += u(r) * u(r) * 2.4f * (u(r) < .5f ? -1 : 1); korn *= .86f; const float n = g(r) * .35f + korn;
		const float k1 = 1 - std::exp(-P2 * (900 + 1900 * K) / R); a += k1 * (n - a); b += k1 * (a - b); c += .018f * (b - c); d += .035f * (g(r) - d); e += .035f * (d - e); l += .007f * (e - l);
		A[i] = std::pow(K, .8f) * std::max(0.f, 1 + .35f * mm + .4f * nn * K) * (1.5f * (b - c) + (3.2f + 2 * rau) * (e - l));
	}
}
// Eine Spur als Schleife ohne hörbare Naht schreiben, dafür geht das Ende weich in den Anfang über
static void Spur(const std::string& Ziel, const V& A, int von, int lang, bool Schleife, float Laut)
{
	const int b = Schleife ? int(.35f * R) : 0; V x(A.begin() + von, A.begin() + von + lang + b); for (int i = 0; i < b; i++) { const float u = float(i) / b; x[i] = x[i] * std::sqrt(u) + x[lang + i] * std::sqrt(1 - u); } x.resize(lang);
	double s = 0; for (float y : x) s += y * y; const float g = Laut / std::sqrt(float(s / lang)); float m = 0; std::vector<int16_t> q(lang); for (int i = 0; i < lang; i++) { const float y = std::tanh(x[i] * g * 1.1f) / std::tanh(1.1f) * .92f; m = std::max(m, std::fabs(y)); q[i] = int16_t(y * 32000); }
	FILE* w = fopen(Ziel.c_str(), "wb"); uint32_t G = lang * 2, H[11] = { 0x46464952, 36 + G, 0x45564157, 0x20746d66, 16, 0x00010001, (uint32_t)R, (uint32_t)R * 2, 0x00100002, 0x61746164, G }; fwrite(H, 4, 11, w); fwrite(q.data(), 2, q.size(), w); fclose(w); printf("%s %.2f s, Spitze %.2f, Naht %.3f\n", Ziel.c_str(), lang / float(R), m, std::fabs(x[0] - x[lang - 1]) * g);
}
// Klänge fürs Spiel: leichtes und starkes Quietschen, schrubbendes Gummi, kurzes Aufjaulen beim Einlenken. Aufruf: reifen spiel <Ziel> <griff> <grundton> <rauheit>
static int Spiel(char** a)
{
	const std::string Ziel = a[2]; const float G = (float)atof(a[3]), Hz = (float)atof(a[4]), Rau = (float)atof(a[5]), f[4] = { 1, 1.13f, .86f, .955f }, last[4] = { .8f, 1.15f, .75f, 1.1f };
	auto Alle = [&](int Saat) { V T[4], M(N, 0.f); 
#pragma omp parallel for
		for (int k = 0; k < 4; k++) Reifen(Saat + k * 10, Hz * f[k], last[k], G, Rau, T[k]);
		for (int k = 0; k < 4; k++) for (int i = 0; i < N; i++) M[i] += T[k][i]; return M; };
	Fest = .42f; Spur(Ziel + "/S_drift_leicht.wav", Alle(100), R, 4 * R, true, .22f); Fest = .92f; Spur(Ziel + "/S_drift.wav", Alle(200), R, 4 * R, true, .24f);
	V S; Fest = .75f; Schrubben(300, Rau, S); Spur(Ziel + "/S_drift_gummi.wav", S, R, 3 * R + 700, true, .22f);
	Anfang = true; V A = Alle(400), B; Schrubben(410, Rau, B); for (int i = 0; i < N; i++) A[i] = A[i] + .15f * B[i]; Spur(Ziel + "/S_drift_an.wav", A, 0, R / 2, false, .2f); return 0;
}
int main(int n, char** a)
{
	if (std::string(a[1]) == "spiel") return Spiel(a);
	const std::string Ein = a[1]; const float Quietsch = (float)atof(a[3]), Hz = (float)atof(a[4]), Rau = (float)atof(a[5]); V L(N), Q(N), T[4], S[2];
	const float f[4] = { 1, 1.13f, .86f, .955f }, last[4] = { .8f, 1.15f, .75f, 1.1f }, pan[4] = { -.35f, .45f, -.6f, .65f }; // außen liegt mehr Last
#pragma omp parallel for
	for (int k = 0; k < 6; k++) k < 4 ? Reifen(100 + k * 10, Hz * f[k], last[k], Quietsch, Rau, T[k]) : Schrubben(300 + k * 10, Rau, S[k - 4]);
	auto Rms = [](const V& x) { double s = 0; for (float y : x) s += y * y; return float(std::sqrt(s / x.size())); }; for (int k = 0; k < 4; k++) printf("Reifen %d RMS %.3f\n", k, Rms(T[k])); printf("Schrubben %.3f\n", Rms(S[0]));
	const V Ma = Lade(Ein + "/S_Motor0a.wav"), Mb = Lade(Ein + "/S_Motor0b.wav"), St = Lade(Ein + "/S_asphalt.wav"), Sch = Lade(Ein + "/S_schub_drift3.wav"); double pm = 0; float luft = 0, luft2 = 0;
	auto Hole = [](const V& m, double p) { p = std::fmod(p, double(m.size())); const size_t i = size_t(p); return m[i] + float(p - i) * (m[(i + 1) % m.size()] - m[i]); };
	const float gq = (float)atof(a[6]), gs = (float)atof(a[7]);
	for (int i = 0; i < N; i++)
	{
		const float t = float(i) / R, K = Kraft(t), Schub = sm(6.85f, 6.95f, t) * (1 - sm(7.7f, 8.3f, t)); float l = 0, q = 0; for (int k = 0; k < 4; k++) { l += T[k][i] * (1 - pan[k]) * gq; q += T[k][i] * (1 + pan[k]) * gq; }
		luft += .55f * (l - luft); luft2 += .55f * (q - luft2); l = luft; q = luft2; l += S[0][i] * gs; q += S[1][i] * gs;
		const float Mix = .25f + .5f * K + .25f * Schub; pm += .96 + .16 * K + .22 * Schub; const float mo = (Hole(Ma, pm) * (1 - Mix) + Hole(Mb, pm * .8) * Mix) * .30f + Hole(St, i) * .10f;
		const int s = i - int(6.86f * R); const float b = s >= 0 && s < (int)Sch.size() ? Sch[s] * .5f : 0; L[i] = std::tanh(l) * .8f + mo + b; Q[i] = std::tanh(q) * .8f + mo + b;
	}
	const int d1 = int(.029f * R), d2 = int(.041f * R); float p = 0, o = 0; for (int i = d2; i < N; i++) { p += .22f * (Q[i - d1] - p); o += .22f * (L[i - d2] - o); L[i] += .16f * p; Q[i] += .16f * o; }
	float m = 0; for (int i = 0; i < N; i++) m = std::max({ m, std::fabs(L[i]), std::fabs(Q[i]) }); std::vector<int16_t> x(N * 2); for (int i = 0; i < N; i++) { const float e = std::min(1.f, i / (.05f * R)) * std::min(1.f, (N - i) / (.3f * R)) * 30000 / m; x[2 * i] = int16_t(L[i] * e); x[2 * i + 1] = int16_t(Q[i] * e); }
	FILE* w = fopen(a[2], "wb"); uint32_t G = N * 4, H[11] = { 0x46464952, 36 + G, 0x45564157, 0x20746d66, 16, 0x00020001, (uint32_t)R, (uint32_t)R * 4, 0x00100004, 0x61746164, G }; fwrite(H, 4, 11, w); fwrite(x.data(), 2, x.size(), w); fclose(w); printf("fertig, Spitze %.2f\n", m);
}
