#include "Rennen.h"

namespace GK
{
	static double Mod(double a, double n) { const double r = FMath::Fmod(a, n); return r < 0 ? r + n : r; }
	static double Kl(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
	static double Vz(double v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
	static double Winkel(double a) { return Mod(a + PI, 2 * PI) - PI; }
	static double Weit(double x, double z) { return FMath::Sqrt(x * x + z * z); }
	constexpr double R_KART = 1.15, ZWERG_V = 42, ZWERG_T = 9;
	const TCHAR* ItemName(int32 I) { switch (I) { case I_WURST: return TEXT("Currywurst"); case I_BREZEL: return TEXT("Wurfbrezel"); case I_FASS: return TEXT("Ölfass"); case I_SCHIRM: return TEXT("Regenschirm"); case I_BLITZER: return TEXT("Blitzer"); case I_RAKETE: return TEXT("Silvesterrakete"); case I_ZWERG: return TEXT("Gartenzwerg"); case I_KAFFEE: return TEXT("Kaffee to go"); } return TEXT(""); }

	// Gewichte je Item: ganz vorn, Mitte, ganz hinten. Vorn gibt es Schutz, hinten gibt es Tempo
	struct FLos { int32 Item; double Vorn, Mitte, Hinten; };
	static const FLos LOSE[] = { { I_WURST, 2, 6, 9 }, { I_BREZEL, 4, 3, 1 }, { I_FASS, 5, 2, 0 }, { I_SCHIRM, 7, 4, 2 }, { I_BLITZER, 0, .7, 1.5 }, { I_RAKETE, 0, 0, 4 }, { I_ZWERG, 0, 2, 2 }, { I_KAFFEE, 4, 6, 4 } };

	double FRennen::Rel(double s, const FKart& k) const { return Mod(s - k.s + T->Laenge / 2, T->Laenge) - T->Laenge / 2; }
	void FRennen::Melde(int32 Art, int32 Nr, int32 Wert) { const FKart& k = K[Nr]; Meldungen.Add({ Art, Nr, Wert, k.x, k.y, k.z }); }

	void FRennen::Start(const FStrecke& Bahn, const FFahrwerte& Werte, int32 Keim, int32 Stufe, const TArray<FStarter>& Feld)
	{
		T = &Bahn; W = Werte; Wer = Feld; Staerke = Stufe; Z.Initialize(Keim); K.SetNum(KARTS); H.Init(FHirn(), KARTS); G.Reset(); Kisten.Init(0, Bahn.Kisten.Num()); Naechste = 1; Meldungen.Reset(); Treffer = 0; FMemory::Memzero(Vergeben);
		// Der Mensch steht in der dritten Reihe, die Gegner jedes Mal anders gemischt
		TArray<int32> Platz; for (int32 i = 0; i < KARTS; i++) if (i != 8) Platz.Add(i); for (int32 i = Platz.Num() - 1; i > 0; i--) Platz.Swap(i, Z.RandRange(0, i));
		static const double Quer[4] = { -7.2, -2.4, 2.4, 7.2 };
		for (int32 i = 0; i < KARTS; i++) { const int32 p = i ? Platz[i - 1] : 8; Aufstellen(K[i], Bahn, 6 + (p / 4) * 6.4 + (p % 4) * 1.3, Quer[p % 4]); Wer[i].Anwenden(K[i]); H[i].Spur = i ? ((p * 37) % 11 - 5) * 1.35 : 0; H[i].Form = Z.FRand() * .018; }
		Reihen();
	}
	double FRennen::Zeit(int32 i) const { const FKart& k = K[i]; if (k.Fertig > 0) return k.Fertig; return k.Weg > T->Laenge * .5 ? k.Uhr * DT * RUNDEN * T->Laenge / k.Weg : 0; }
	double FRennen::Verfolger(int32 i) const { double d = 1e9; for (const FGeschoss& g : G) if (g.Art == 2 && g.Ziel == i) { const double q = -Rel(g.s, K[i]); if (q > 0 && q < d) d = q; } return d < 90 ? d : -1; }
	int32 FRennen::Vor(int32 i, double Max) const { int32 b = -1; double g = Max; for (int32 j = 0; j < K.Num(); j++) { const double q = K[j].Weg - K[i].Weg; if (j != i && !(K[j].Fertig > 0) && !(K[j].Weg0 > 0) && q > 2 && q < g) { g = q; b = j; } } return b; }

	void FRennen::Treffen(int32 i, double Dauer)
	{
		FKart& k = K[i]; if (k.Schutz > 0 || k.Rakete > 0 || k.Fest()) return; if (k.Schirm > 0) { k.Schirm = 0; k.Schutz = 1.2; Melde(M_SCHIRM, i); return; }
		k.Dreher = Dauer; k.Schutz = Dauer + 1.4; k.Drift = 0; k.Ladung = 0; k.Schub = 0; k.v *= .6; k.Ereignisse |= E_DREHER; Treffer++; Melde(M_TREFFER, i);
	}
	void FRennen::Geben(int32 i)
	{
		FKart& k = K[i]; const double u = (k.Platz - 1) / double(K.Num() - 1); double Summe = 0; TArray<double, TInlineAllocator<12>> w;
		int32 Zwerge = 0; for (const FKart& o : K) Zwerge += o.Item == I_ZWERG; for (const FGeschoss& g : G) Zwerge += g.Art == 2;
		for (const FLos& l : LOSE) { const double v = l.Item == I_ZWERG && Zwerge > 2 ? 0 : u < .5 ? FMath::Lerp(l.Vorn, l.Mitte, u * 2) : FMath::Lerp(l.Mitte, l.Hinten, u * 2 - 1); w.Add(v); Summe += v; }
		double r = Z.FRand() * Summe; int32 n = 0; while (n < w.Num() - 1 && (r -= w[n]) > 0) n++;
		k.Item = LOSE[n].Item; k.ItemN = k.Item == I_KAFFEE || (k.Item == I_WURST && u > .6) ? 3 : 1; Vergeben[FMath::Min(2, (k.Platz - 1) * 3 / K.Num())][k.Item]++;
	}
	void FRennen::Nutzen(int32 i, bool Hinten)
	{
		FKart& k = K[i]; if (!k.Item || k.Dreher > 0 || k.Platt > 0 || k.Fest() || k.Rakete > 0) return; const int32 it = k.Item; if (--k.ItemN <= 0) k.Item = k.ItemN = 0; Melde(M_NUTZEN, i, it);
		const double fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier); FGeschoss g; g.Von = i; g.s = k.s; auto Neu = [&] { g.Id = Naechste++; G.Add(g); };
		switch (it)
		{
		case I_WURST: k.Schub = FMath::Max(k.Schub, 1.35); k.Ereignisse |= E_SCHUB; break;
		case I_KAFFEE: k.Schub = FMath::Max(k.Schub, .62); k.Ereignisse |= E_SCHUB; break;
		case I_SCHIRM: k.Schirm = 9; break;
		case I_RAKETE: k.Rakete = 3.6; k.Drift = 0; k.Ladung = 0; break;
		case I_BLITZER: k.Blitz = .7; for (int32 j = 0; j < K.Num(); j++) if (j != i && Weit(K[j].x - k.x, K[j].z - k.z) < 24) Treffen(j); break;
		case I_BREZEL: { const double r = Hinten ? -1 : 1, v = Hinten ? 34 : FMath::Max(50., k.v + 18); g.Art = 0; g.x = k.x + fx * r * 2.6; g.z = k.z + fz * r * 2.6; g.vx = fx * r * v; g.vz = fz * r * v; g.Leben = 4.5; Neu(); break; }
		case I_ZWERG: g.Art = 2; g.x = k.x + fx * 2.8; g.z = k.z + fz * 2.8; g.vx = fx * ZWERG_V; g.vz = fz * ZWERG_V; g.Leben = ZWERG_T; g.Ziel = Vor(i, 160); Neu(); break;
		case I_FASS:
		{
			// Fässer stauen sich nicht: auf 45 Metern höchstens zwei, in Kurven nur eins
			const int32 Max = FMath::Abs(T->Punkt(k.s).k) > .014 ? 0 : 1; TArray<int32> Da; for (int32 j = 0; j < G.Num(); j++) if (G[j].Art == 1 && G[j].Leben > 0 && FMath::Abs(Rel(G[j].s, k)) < 45) Da.Add(j); for (int32 j = 0; j < Da.Num() - Max; j++) G[Da[j]].Leben = 0;
			g.Art = 1; g.x = k.x - fx * 3.4; g.z = k.z - fz * 3.4; g.Leben = 25; Neu(); break;
		}
		}
	}

	void FRennen::Karts()
	{
		for (int32 i = 0; i < K.Num(); i++) for (int32 j = i + 1; j < K.Num(); j++)
		{
			FKart &a = K[i], &b = K[j]; if (a.Fest() || b.Fest() || FMath::Abs(a.y - b.y) > 1.8) continue;
			double dx = b.x - a.x, dz = b.z - a.z; const double l = Weit(dx, dz), R = 2 * R_KART; if (l >= R || l < 1e-6) continue; dx /= l; dz /= l;
			if ((a.Rakete > 0) != (b.Rakete > 0)) { Treffen(a.Rakete > 0 ? j : i); continue; }
			const double ma = b.Masse / (a.Masse + b.Masse), mb = 1 - ma, p = R - l, va = (FMath::Sin(a.Gier) * dx + FMath::Cos(a.Gier) * dz) * a.v, vb = (FMath::Sin(b.Gier) * dx + FMath::Cos(b.Gier) * dz) * b.v, Rel2 = FMath::Max(0., va - vb) * .55 + 2.5;
			// Nur ein heftiger Aufprall bringt ins Schleudern, kleine Rempler nicht
			if (va - vb > 13) { if (va > 7 && vb < -7) { Schleudern(a, .8); Schleudern(b, .8); } else Schleudern(FMath::Abs(va) < FMath::Abs(vb) ? a : b, .8); }
			a.x -= dx * p * ma; a.z -= dz * p * ma; b.x += dx * p * mb; b.z += dz * p * mb; a.kx -= dx * Rel2 * ma; a.kz -= dz * Rel2 * ma; b.kx += dx * Rel2 * mb; b.kz += dz * Rel2 * mb; if (Rel2 > 3.6) { a.Ereignisse |= E_REMPLER; b.Ereignisse |= E_REMPLER; }
		}
	}
	void FRennen::Geschosse()
	{
		double s, d; FPunkt p;
		for (FGeschoss& o : G)
		{
			o.Leben -= DT; if (o.Art == 1) continue;
			if (o.Art == 2)
			{
				// Der Zwerg läuft der Strecke nach und nimmt erst auf den letzten Metern sein Ziel aufs Korn
				const FKart* t = o.Ziel >= 0 ? &K[o.Ziel] : nullptr; const double q = t ? Mod(t->s - o.s + T->Laenge / 2, T->Laenge) - T->Laenge / 2 : 1e3; if (t && q < -9) { o.Leben = 0; continue; }
				double x, y, z, r; T->Ort(o.s + 11, Kl(t ? t->d : 0, -6, 6), x, y, z, r); if (t && q < 24 && !(t->Weg0 > 0)) { x = t->x; z = t->z; } const double l = FMath::Max(.01, Weit(x - o.x, z - o.z)); o.vx += ((x - o.x) / l * ZWERG_V - o.vx) * .16; o.vz += ((z - o.z) / l * ZWERG_V - o.vz) * .16;
			}
			o.x += o.vx * DT; o.z += o.vz * DT; T->Suche(o.x, o.z, o.s, s, d, p); o.s = s; if (T->Luecke(s)) o.Leben = 0; const double Rand = p.hw + T->Rand - .5;
			if (FMath::Abs(d) > Rand) { const double e = Vz(d), nx = -p.tz * e, nz = p.tx * e, vn = o.vx * nx + o.vz * nz; if (vn > 0) { o.vx -= 2 * vn * nx; o.vz -= 2 * vn * nz; if (o.Art == 0 && ++o.Prall > 5) o.Leben = 0; } o.x -= nx * (FMath::Abs(d) - Rand); o.z -= nz * (FMath::Abs(d) - Rand); }
		}
		static const double Eigen[3] = { 4.1, 24.4, 0 }; // so lange ist der Werfer vor dem eigenen Geschoss sicher
		for (FGeschoss& o : G) { const double y = T->Punkt(o.s).y; for (int32 i = 0; i < K.Num(); i++) { FKart& k = K[i]; if (o.Leben <= 0 || k.Fest() || (o.Von == i && (o.Art == 2 || o.Leben > Eigen[o.Art]))) continue; if (Weit(o.x - k.x, o.z - k.z) < 1.9 && FMath::Abs(k.y - y) < 2.2) { Treffen(i); o.Leben = 0; } } }
		for (FGeschoss& o : G) if (o.Art == 2) for (FGeschoss& q : G) if (&q != &o && q.Leben > 0 && o.Leben > 0 && q.Von != o.Von && Weit(o.x - q.x, o.z - q.z) < 1.6) o.Leben = q.Leben = 0;
		G.RemoveAll([](const FGeschoss& o) { return o.Leben <= 0; });
	}
	void FRennen::Reihen()
	{
		Folge.SetNum(K.Num()); for (int32 i = 0; i < K.Num(); i++) Folge[i] = i;
		Folge.Sort([this](int32 a, int32 b) { const double fa = K[a].Fertig > 0 ? K[a].Fertig : 1e9, fb = K[b].Fertig > 0 ? K[b].Fertig : 1e9; return fa != fb ? fa < fb : K[a].Weg != K[b].Weg ? K[a].Weg > K[b].Weg : a < b; }); for (int32 i = 0; i < Folge.Num(); i++) K[Folge[i]].Platz = i + 1;
	}

	void FRennen::Schritt(const FEingabe& Mensch, double WellenZeit, bool bKi)
	{
		Welle = WellenZeit; const bool Los = K[0].Uhr >= 0; bool Finale = false; for (const FKart& k : K) Finale |= k.Weg >= (RUNDEN - 1) * T->Laenge; for (FKart& k : K) k.Finale = Finale;
		for (int32 i = 0; i < K.Num(); i++)
		{
			const FEingabe E = i || bKi || K[0].Fertig > 0 ? Denke(i) : Mensch; const bool Neu = (E.Tasten & NUTZEN) && !(K[i].Vorher & NUTZEN); GK::Schritt(K[i], *T, W, E, WellenZeit);
			if (Neu && K[i].Uhr > 0 && !(K[i].Fertig > 0)) Nutzen(i, (E.Tasten & BREMSE) != 0);
		}
		if (Los) Karts(); Geschosse();
		for (int32 b = 0; b < Kisten.Num(); b++)
		{
			if (Kisten[b] > 0) { Kisten[b] = FMath::Max(0., Kisten[b] - DT); continue; } const FStelle& o = T->Kisten[b];
			for (int32 i = 0; i < K.Num(); i++) { FKart& k = K[i]; if (k.Fest() || FMath::Abs(k.x - o.x) >= 1.9 || FMath::Abs(k.z - o.z) >= 1.9 || FMath::Abs(k.y - o.y) >= 3) continue; Kisten[b] = 2.2; Meldungen.Add({ M_KISTE, i, b, o.x, o.y, o.z }); if (!k.Item && !(k.Los > 0) && !(k.Fertig > 0)) { k.Los = 1.1; k.Wunsch = true; } break; }
		}
		const double Ziel = RUNDEN * T->Laenge;
		for (int32 i = 0; i < K.Num(); i++) { FKart& k = K[i]; if (k.Wunsch && !(k.Los > 0)) { k.Wunsch = false; Geben(i); } if (!(k.Fertig > 0) && k.Weg >= Ziel) { k.Fertig = k.Uhr * DT - (k.Weg - Ziel) / FMath::Max(5., k.v); k.Item = k.ItemN = 0; k.Wunsch = false; Melde(M_ZIEL, i); } }
		// Gegner bleiben in Reichweite: Wer dem Menschen enteilt, fährt etwas langsamer, wer zurückliegt, etwas schneller
		static const double Kraft[3] = { .885, .935, .975 }, Band[3] = { .06, .06, .035 }; if (K[0].Uhr % 15 == 0) for (int32 i = 1; i < K.Num(); i++) K[i].Faktor = Kraft[Staerke] * (1 - Kl((K[i].Weg - K[0].Weg) / 90, -1, 1) * Band[Staerke]) + H[i].Form;
		Reihen();
	}

	FEingabe FRennen::Denke(int32 i)
	{
		FKart& k = K[i]; FHirn& A = H[i]; FEingabe E; E.Tasten = GAS; if (k.Uhr < 0) { if (k.Uhr <= -(30 + (i * 13) % 50)) E.Tasten = 0; return E; } if (k.Fest() || k.Rakete > 0) return E;
		if ((A.Fest = k.v < 5 && !A.Halt && !(k.Dreher > 0) ? A.Fest + 1 : 0) > 2.5 * HZ) { A.Fest = 0; E.Tasten = ZURUECK; return E; }
		const double v = FMath::Max(6., k.v), Blick = 7 + v * .42; const FPunkt p = T->Punkt(k.s + Blick), Fern = T->Punkt(k.s + Blick + 14); const double Max = p.hw - 1.2; double Spur = Kl(A.Spur + Kl((p.k + Fern.k) * 55, -4, 4), -Max, Max); bool Halt = false; const double t = k.Uhr * DT;
		if (T->bKran) { const double q = Rel(T->Kran.s0, k); if (q > -5 && q < 70) Spur = -4; }
		if (!k.Item && !(k.Los > 0)) for (int32 b = 0; b < T->Kisten.Num(); b++) { const FStelle& o = T->Kisten[b]; const double q = Rel(o.s, k); if (q > 6 && q < 40 && !(Kisten[b] > 0) && FMath::Abs(o.d - A.Spur) < 2) Spur = o.d; }
		auto Meide = [&](double s, double d, double r, double w) { const double q = Rel(s, k); if (q > -1 && q < w && FMath::Abs(Spur - d) < r) Spur = d + (Spur >= d ? 1 : -1) * r; if (FMath::Abs(Spur) > p.hw + 1) Spur = d - Vz(Spur) * r; };
		for (const FStelle& o : T->Hindernisse) Meide(o.s, o.d, 4.2, 38); for (const FStelle& o : T->Oel) Meide(o.s, o.d, 3.8, 34);
		for (const FStelle& r : T->Rollen) { const double q = Rel(r.s, k); if (q > 0 && q < 40) Meide(r.s, FassQuer(r, t + q / v), 4.6, 40); }
		if (Staerke > 0 || k.Fertig > 0) for (const FAbkuerzung& a : T->Kurz) { const double q = Rel(a.s0, k); if (q > 0 && q < 34 && FMath::Abs(k.d - a.d0) < 2 + q * .25 && (a.Finale ? k.Finale : k.Schub > q / v)) Spur = a.d0; }
		for (const FStelle& b : T->Baender) { const double q = Rel(b.s, k); if (b.v > 0 && q < 26 && q > -b.len + 4) Spur = b.d; }
		for (const FStelle& z : T->Zuege) { const double q = Rel(z.s, k); if (q < 3 || q > 44) continue; auto Zu = [&](double u) { const double f = ZugSpitze(z, t + u); return f > -p.hw - 5 && f - ZUG_LEN < p.hw + 5; }; const double a = (q - 3) / v, b = (q + 5) / v; if (q < 30 && (Zu(a) || Zu(b) || Zu((a + b) / 2))) Halt = true; }
		for (const FStelle& h : T->Haemmer)
		{
			const double q = Rel(h.s, k); if (q < -h.w || q > 42) continue; auto Zu = [&](double u) { const double c = Mod(t + u + h.Phase, HAMMER_T); return c > HAMMER_ZU - .25 && c < HAMMER_AUF + .5; };
			const double a = FMath::Max(0., q - h.w - 2) / v, b = (q + h.w + 2) / v; if (!Zu(a) && !Zu(b) && !Zu((a + b) / 2)) continue; if (h.Seite != 0) Spur = -h.Seite * p.hw * .55; else if (q > h.w && q < 24) Halt = true;
		}
		A.Halt = Halt;
		for (const FGeschoss& o : G) if (o.Art == 1) { double s, d; FPunkt q; T->Suche(o.x, o.z, o.s, s, d, q); Meide(s, d, 3.2, 26); }
		const double tx = p.x - p.tz * Spur, tz = p.z + p.tx * Spur, Fehler = -Winkel(FMath::Atan2(tx - k.x, tz - k.z) - k.Gier); // rechts positiv
		double Bogen = 0; for (int32 n = 1; n <= 5; n++) Bogen += T->Punkt(k.s + 4 + n * 6).k / 5;
		if (k.Drift) { const double x = Fehler * 3.2 / (W.Drehung * k.Wendig) * k.Drift - DriftBasis(k, *T, W); E.Lenkung = k.Drift * x / (x > 0 ? W.DriftRein : W.DriftRaus); } else E.Lenkung = Fehler * 2.9;
		if (Staerke > 0 || !i || k.Fertig > 0)
		{
			if (k.Drift) { if (Bogen * k.Drift > .009) E.Tasten |= DRIFT; } else if (k.Luft && (k.Vorher & DRIFT) && !k.Trick) E.Tasten |= DRIFT;
			else if (!k.Luft && FMath::Abs(Bogen) > .0165 && k.v > 19 && Vz(Fehler) == Vz(Bogen)) { E.Tasten |= DRIFT; if (FMath::Abs(E.Lenkung) < .4) E.Lenkung = Vz(Bogen) * .4; }
		}
		if (FMath::Abs(Fehler) > .75 && k.v > 16) E.Tasten = (E.Tasten & ~GAS) | BREMSE; if (Halt && k.v > 7) E.Tasten = (E.Tasten & ~(GAS | DRIFT)) | BREMSE; E.Lenkung = Kl(E.Lenkung, -1, 1);
		if (k.Item && !(k.Fertig > 0))
		{
			if ((A.Warte -= DT) < -8) A.Warte = 1 + (i * 7 + (k.Uhr >> 5)) % 4;
			if (A.Warte <= 0 && !(k.Vorher & NUTZEN))
			{
				bool Vorn = false, Hinten = false, Nah = false; for (int32 j = 0; j < K.Num(); j++) { const FKart& o = K[j]; if (j == i || o.Weg0 > 0) continue; const double q = o.Weg - k.Weg; Vorn |= q > 4 && q < 35 && FMath::Abs(o.d - k.d) < 3; Hinten |= q < -3 && q > -25; Nah |= Weit(o.x - k.x, o.z - k.z) < 16; }
				const bool Gerade = FMath::Abs(Bogen) < .008; bool Los = true;
				switch (k.Item) { case I_WURST: Los = Gerade; break; case I_BREZEL: Los = (Vorn && Gerade) || (Hinten && A.Warte < -5); break; case I_FASS: Los = Hinten || A.Warte < -5; break; case I_SCHIRM: Los = Hinten || A.Warte < -4 || Verfolger(i) > 0; break; case I_BLITZER: Los = Nah; break; case I_ZWERG: Los = Vor(i, 120) >= 0; break; case I_KAFFEE: Los = Gerade && !(k.Schub > 0); break; }
				if (Los) { E.Tasten |= NUTZEN; A.Warte = k.Item == I_KAFFEE && k.ItemN > 1 ? .9 : 1.5 + i % 3; if (k.Item == I_BREZEL && !Vorn) E.Tasten |= BREMSE; }
			}
		}
		return E;
	}

	FString Auswerten(const FStrecke& T, const FFahrwerte& W, int32 Zahl)
	{
		FString Aus; static const TCHAR* Name[3] = { TEXT("leicht"), TEXT("mittel"), TEXT("stark") };
		for (int32 St = 0; St < 3; St++)
		{
			double Platz = 0, Zeit = 0, Abstand = 0, Treffer = 0, Wechsel = 0; int32 Siege = 0, Offen = 0, Podest = 0, Los[3][12] = {}, Sieger[KARTS] = {}; double Bau[6][3] = {}, Rei[6][3] = {}; double Zaehl[7] = {}; TMap<int32, int32> Wo; static const uint32 ART[7] = { E_KRAN, E_FLUG, E_PLATT, E_DREHER, E_ZURUECK, E_WAND, E_STUFE };
			for (int32 n = 0; n < Zahl; n++)
			{
				FRennen R; TArray<FStarter> Feld; FRandomStream Zf(77 + n); Auffuellen(Feld, KARTS, Zf); R.Start(T, W, 1000 + n, St, Feld); int32 Erster = -1, m = 0; const int32 Ende = 260 * HZ; for (; m < Ende; m++) { R.Meldungen.Reset(); R.Schritt(FEingabe(), m * DT, true); if (R.Folge[0] != Erster) { Erster = R.Folge[0]; Wechsel += R.K[0].Uhr > 0; } bool Alle = true; for (const FKart& k : R.K) { Alle &= k.Fertig > 0; if (k.Uhr <= 0) continue; for (int32 a = 0; a < 7; a++) Zaehl[a] += (k.Ereignisse & ART[a]) != 0; if (k.Ereignisse & E_ZURUECK) Wo.FindOrAdd(int32(k.Sicher / 25) * 25)++; } if (Alle) break; }
				Offen += m >= Ende; Platz += R.K[0].Platz; Siege += R.K[0].Platz == 1; Podest += R.K[0].Platz <= 3; Zeit += R.Zeit(0); Abstand += R.Zeit(R.Folge.Last()) - R.Zeit(R.Folge[0]); Treffer += R.Treffer / double(KARTS); Sieger[R.Folge[0]]++; for (int32 i = 1; i < KARTS; i++) { static const int32 ART6[24] = { 0, 1, 2, 3, 0, 2, 4, 5, 2, 3, 2, 3, 4, 1, 5, 3, 0, 5, 4, 5, 1, 1, 4, 0 }; for (double* q : { Bau[ART6[Feld[i].Kart]], Rei[Feld[i].Reifen] }) { q[0]++; q[1] += R.K[i].Platz; q[2] += R.K[i].Platz == 1; } } for (int32 a = 0; a < 3; a++) for (int32 b = 0; b < 12; b++) Los[a][b] += R.Vergeben[a][b];
			}
			Aus += FString::Printf(TEXT("GK Gegner %s, %d Rennen: Mensch im Schnitt Platz %.1f, Siege %d, Podest %d, Zeit %.1f s, Erster bis Letzter %.1f s, Treffer je Kart %.1f, Führungswechsel %.1f, nicht beendet %d\n"), Name[St], Zahl, Platz / Zahl, Siege, Podest, Zeit / Zahl, Abstand / Zahl, Treffer / Zahl, Wechsel / Zahl, Offen);
			Aus += TEXT("GK je Kart:"); static const TCHAR* WAS[7] = { TEXT("Kran"), TEXT("Abkürzung"), TEXT("platt"), TEXT("Dreher"), TEXT("zurückgesetzt"), TEXT("Wand"), TEXT("Funkenstufe") }; for (int32 a = 0; a < 7; a++) Aus += FString::Printf(TEXT(" %s %.2f"), WAS[a], Zaehl[a] / Zahl / KARTS); Wo.ValueSort([](int32 a, int32 b) { return a > b; }); int32 q = 0; for (const auto& w : Wo) if (q++ < 4) Aus += FString::Printf(TEXT(" [s=%d: %d]"), w.Key, w.Value); Aus += TEXT("\n");
			if (St == 1) for (int32 a = 0; a < 3; a++) { Aus += a == 0 ? TEXT("GK Items vorn:") : a == 1 ? TEXT("GK Items Mitte:") : TEXT("GK Items hinten:"); for (const FLos& l : LOSE) Aus += FString::Printf(TEXT(" %s %.1f"), ItemName(l.Item), Los[a][l.Item] / double(Zahl)); Aus += TEXT("\n"); }
			static const TCHAR* BAU[6] = { TEXT("rund"), TEXT("schwer"), TEXT("flink"), TEXT("wendig"), TEXT("leicht"), TEXT("genau") }; Aus += TEXT("GK Schnitt je Kartart und Reifen:"); for (int32 b = 0; b < 6; b++) Aus += FString::Printf(TEXT(" %s %.0f %.0f %.0f |"), BAU[b], Bau[b][0], Bau[b][1], Bau[b][2]); for (int32 b = 0; b < 6; b++) Aus += FString::Printf(TEXT(" %s %.0f %.0f %.0f |"), AlleReifen()[b].Name, Rei[b][0], Rei[b][1], Rei[b][2]); Aus += TEXT("\n");
			Aus += TEXT("GK Siege je Startnummer:"); for (int32 v : Sieger) Aus += FString::Printf(TEXT(" %d"), v); Aus += TEXT("\n");
		}
		return Aus;
	}
}
