#include "Rennen.h"

namespace GK
{
	static double Mod(double a, double n) { const double r = FMath::Fmod(a, n); return r < 0 ? r + n : r; }
	static double Kl(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
	static double Vz(double v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
	static double Winkel(double a) { return Mod(a + PI, 2 * PI) - PI; }
	static double Weit(double x, double z) { return FMath::Sqrt(x * x + z * z); }
	constexpr double R_KART = 1.15, ZWERG_V = 42, ZWERG_T = 9;
	const TCHAR* ItemName(int32 I) { switch (I) { case I_WURST: return TEXT("Energy Drink"); case I_BREZEL: return TEXT("Wurfhelm"); case I_SEIL: return TEXT("Magnet"); case I_SCHILD: return TEXT("Umleitungsschild"); case I_UHR: return TEXT("Kuckucksuhr"); case I_ZETTEL: return TEXT("Gewitterblitz"); case I_FASS: return TEXT("Ölfass"); case I_SCHIRM: return TEXT("Glanzhelm"); case I_BLITZER: return TEXT("Blitzer"); case I_RAKETE: return TEXT("Metallrakete"); case I_ZWERG: return TEXT("Suchhelm"); case I_KAFFEE: return TEXT("Nitro"); } return TEXT(""); }

	// Gewichte je Item: ganz vorn, Mitte, ganz hinten. Vorn gibt es Schutz, hinten gibt es Tempo
	struct FLos { int32 Item; double Vorn, Mitte, Hinten; };
	static const FLos LOSE[] = { { I_WURST, 1, 6, 10 }, { I_BREZEL, 5, 4, 1 }, { I_FASS, 7, 2, 0 }, { I_SCHIRM, 6, 3, 1 }, { I_BLITZER, 0, 1, 1.5 }, { I_RAKETE, 0, 0, 6 }, { I_ZWERG, 0, 3, 2 }, { I_KAFFEE, 4, 5, 3 }, { I_SEIL, 0, 4, 4 }, { I_SCHILD, 3, 2, 0 }, { I_UHR, 0, 1, 1.5 }, { I_ZETTEL, 0, .07, .35 } };

	double FRennen::Rel(double s, const FKart& k) const { return Mod(s - k.s + T->Laenge / 2, T->Laenge) - T->Laenge / 2; }
	void FRennen::Melde(int32 Art, int32 Nr, int32 Wert) { const FKart& k = K[Nr]; Meldungen.Add({ Art, Nr, Wert, k.x, k.y, k.z }); }

	void FRennen::Start(const FStrecke& Bahn, const FFahrwerte& Werte, int32 Keim, int32 Stufe, const TArray<FStarter>& Feld, ERegel Art, const TArray<bool>* Leute)
	{
		T = &Bahn; W = Werte; Wer = Feld; Staerke = Stufe; Regel = Bahn.bArena ? R_ARENA : Art == R_ARENA ? R_RENNEN : Art; Runden = Regel == R_KO || Regel == R_ARENA || Regel == R_SCHULE ? 99 : Bahn.Runden; bEnde = false; Z.Initialize(Keim); const int32 n = Regel == R_ZEIT ? 1 : Regel == R_SCHULE ? 2 : Feldzahl > 1 && Feldzahl < KARTS ? Feldzahl : KARTS; K.SetNum(n); Mensch.Init(false, n); Mensch[0] = true; if (Leute) for (int32 i = 0; i < n; i++) Mensch[i] = (*Leute)[i]; HerzT.Init(0, Bahn.Herzen.Num()); H.Init(FHirn(), KARTS); G.Reset(); Kisten.Init(Regel == R_ZEIT ? 1e9 : 0, Bahn.Kisten.Num()); Naechste = 1; Meldungen.Reset(); Treffer = 0; FMemory::Memzero(Vergeben);
		// Der Mensch steht in der dritten Reihe, die Gegner jedes Mal anders gemischt
		const bool Klein = n > 1 && n < KARTS && Regel != R_SCHULE; const int32 Mein = Klein ? Z.RandRange(0, n - 1) : 8; TArray<int32> Platz; for (int32 i = 0; i < (Klein ? n : KARTS); i++) if (i != Mein) Platz.Add(i); // kleines Feld: alle stehen vorn, ausgelost for (int32 i = Platz.Num() - 1; i > 0; i--) Platz.Swap(i, Z.RandRange(0, i));
		static const double Quer[4] = { -7.2, -2.4, 2.4, 7.2 };
		for (int32 i = 0; i < n; i++)
		{
			const int32 p = n == 1 ? 0 : Regel == R_SCHULE ? (i ? 1 : 6) : i ? Platz[i - 1] : Mein; Aufstellen(K[i], Bahn, 6 + (p / 4) * 6.4 + (p % 4) * 1.3, n == 1 ? 0 : Quer[p % 4]);
			if (T->bArena) { FKart& k = K[i]; double r; k.s = (p + .5) / n * T->Laenge; k.d = -23; T->Ort(k.s, k.d, k.x, k.y, k.z, r); k.Gier = FMath::Atan2(-k.x, -k.z); k.Weg = 0; k.Sicher = k.s; k.Herz = JAGD_START; } // rundherum am Rand, alle schauen zur Mitte
			if (Regel == R_ZEIT) { K[i].Item = I_WURST; K[i].ItemN = 3; } K[i].Team = Teams.IsValidIndex(i) ? Teams[i] & 1 : (i + TeamIch) % 2; Wer[i].Anwenden(K[i]); H[i].Spur = i ? ((p * 37) % 11 - 5) * 1.35 : 0; H[i].Form = Z.FRand() * .018;
		}
		Reihen();
	}
	double FRennen::Zeit(int32 i) const { const FKart& k = K[i]; if (k.Fertig > 0) return k.Fertig; return k.Weg > T->Laenge * .5 ? k.Uhr * DT * Runden * T->Laenge / k.Weg : 0; }
	double FRennen::Verfolger(int32 i) const { double d = 1e9; for (const FGeschoss& g : G) if (g.Art == 2 && g.Ziel == i) { const double q = T->bArena ? Weit(g.x - K[i].x, g.z - K[i].z) : -Rel(g.s, K[i]); if (q > 0 && q < d) d = q; } return d < 90 ? d : -1; }
	void FRennen::TeamPunkte(int32 (&P)[2]) const { P[0] = P[1] = 0; for (int32 i = 0; i < Folge.Num(); i++) P[K[Folge[i]].Team] += PunkteFuer(i + 1); }
	int32 FRennen::TeamSieger() const { int32 P[2]; TeamPunkte(P); return P[0] == P[1] ? K[Folge[0]].Team : P[1] > P[0]; }
	int32 FRennen::Vor(int32 i, double Max) const
	{
		int32 b = -1; double g = Max; if (T->bArena) { const double fx = FMath::Sin(K[i].Gier), fz = FMath::Cos(K[i].Gier); for (int32 j = 0; j < K.Num(); j++) { const double dx = K[j].x - K[i].x, dz = K[j].z - K[i].z, l = Weit(dx, dz); if (Gegen(i, j) && l < g && dx * fx + dz * fz > l * .82) { g = l; b = j; } } return b; }
		for (int32 j = 0; j < K.Num(); j++) { const double q = K[j].Weg - K[i].Weg; if (Gegen(i, j) && !(K[j].Fertig > 0) && !(K[j].Weg0 > 0) && !(K[j].Raus > 0) && q > 2 && q < g) { g = q; b = j; } } return b;
	}

	void FRennen::Treffen(int32 i, double Dauer, int32 Von, int32 Art)
	{
		FKart& k = K[i]; if (k.Schutz > 0 || k.Rakete > 0 || k.Fest()) return; if (k.Schirm > 0) { k.Schutz = .6; Melde(M_SCHIRM, i); return; }
		if (T->bArena) Verliere(i); k.Zug = 0; if (Von >= 0 && Von != i) Meldungen.Add({ M_TAT, Von, Art, k.x, k.y, k.z });
		k.Dreher = Dauer; k.Schutz = Dauer + 1.4; k.Drift = 0; k.Ladung = 0; k.Schub = 0; k.v *= .6; k.Ereignisse |= E_DREHER; Treffer++; Melde(M_TREFFER, i);
	}
	// Arena: Wer getroffen wird, verliert ein Drittel seiner Herzen. Sie liegen dann für alle herum
	void FRennen::Verliere(int32 i)
	{
		FKart& k = K[i]; if (bEnde || k.Herz <= 0) return; const int32 n = FMath::Min(k.Herz, FMath::Clamp(FMath::RoundToInt32(k.Herz / 3.), 1, 6)); k.Herz -= n; k.HerzS = k.Uhr; Melde(M_HERZ, i, -n);
		for (int32 q = 0; q < n; q++) { const double a = Z.FRand() * 2 * PI, r = 3.5 + Z.FRand() * 4.5; double s, d, y, w; FPunkt p; T->Suche(k.x + FMath::Sin(a) * r, k.z + FMath::Cos(a) * r, k.s, s, d, p); FGeschoss g; g.Id = Naechste++; g.Art = 4; g.Von = i; g.s = s; g.Leben = HERZ_T; T->Ort(s, Kl(d, 5 - p.hw, p.hw - 5), g.x, y, g.z, w); G.Add(g); }
		int32 Da = 0; for (int32 q = G.Num() - 1; q >= 0; q--) if (G[q].Art == 4 && G[q].Wert == 1 && ++Da > 72) G[q].Leben = 0; // die ältesten verschwinden zuerst
	}
	void FRennen::Nimm(int32 i, int32 n) { K[i].Herz += n; K[i].HerzS = K[i].Uhr; Melde(M_HERZ, i, n); }
	// Mit Schub rammen oder der Magnet: ein Herz wechselt den Besitzer
	void FRennen::Klau(int32 i, int32 j) { FKart& o = K[j]; if (o.Schutz > 0 || o.Rakete > 0 || o.Fest() || bEnde) return; o.Schutz = 1; if (o.Schirm > 0) Melde(M_SCHIRM, j); else if (o.Herz > 0) { o.Herz--; o.HerzS = o.Uhr; Melde(M_HERZ, j, -1); Nimm(i, 1); Melde(M_KLAU, i, j); } }
	void FRennen::Knall(int32 i) { FKart& k = K[i]; k.Kuckuck = 0; Melde(M_KNALL, i); for (int32 j = 0; j < K.Num(); j++) if (Gegen(i, j) && Weit(K[j].x - k.x, K[j].z - k.z) < 5 && FMath::Abs(K[j].y - k.y) < 3) Treffen(j, .8); Treffen(i, 1.4); }
	void FRennen::Jagd()
	{
		if (K[0].Uhr <= 0) return; auto Kann = [](const FKart& k) { return !k.Fest() && !(k.Dreher > 0); };
		for (int32 h = 0; h < HerzT.Num(); h++) { if (HerzT[h] > 0) { HerzT[h] = FMath::Max(0., HerzT[h] - DT); continue; } const FStelle& b = T->Herzen[h]; for (int32 i = 0; i < K.Num(); i++) if (!K[i].Luft && Kann(K[i]) && Weit(K[i].x - b.x, K[i].z - b.z) < 2) { Nimm(i, 1); HerzT[h] = JAGD_NEU; break; } }
		for (FGeschoss& o : G) if (o.Art == 4 && o.Leben > 0 && (o.Wert > 1 || o.Leben < HERZ_T - .7)) for (int32 i = 0; i < K.Num(); i++) if (Kann(K[i]) && Weit(K[i].x - o.x, K[i].z - o.z) < (o.Wert > 1 ? 2.6 : 2)) { Nimm(i, o.Wert); o.Leben = 0; break; }
		if (K[0].Uhr % int32(JAGD_GOLD * HZ) == 0 && Rest() > 8) { FGeschoss g; double y, r; g.Id = Naechste++; g.Art = 4; g.Wert = JAGD_WERT; g.s = Z.FRand() * T->Laenge; T->Ort(g.s, (Z.FRand() * 2 - 1) * 16, g.x, y, g.z, r); g.Leben = JAGD_GOLD - 3; G.Add(g); Meldungen.Add({ M_GOLD, -1, 0, g.x, y, g.z }); }
		if (Rest() <= 0) { bEnde = true; for (FKart& k : K) k.Fertig = k.Uhr * DT; }
	}
	// K.-o.: Alle paar Sekunden holt die Kehrmaschine den Letzten
	void FRennen::Fegen()
	{
		if (Noch() > 1 && KoZeit() <= 0) { const int32 i = Letzter(); FKart& k = K[i]; k.Raus = FMath::Max(1, k.Uhr) * DT; k.v = k.kx = k.kz = 0; for (double* f : { &k.Schub, &k.Dreher, &k.Platt, &k.Rakete, &k.Kran, &k.Flug, &k.Heben, &k.Weg0, &k.Los, &k.Kuckuck, &k.Zettel, &k.Schirm, &k.Zug, &k.Langsam, &k.Ladung, &k.Wirr }) *f = 0; k.Item = k.ItemN = k.Drift = 0; k.Wunsch = false; Melde(M_RAUS, i); Reihen(); }
		if (Noch() == 1 && !bEnde) { bEnde = true; FKart& k = K[Folge[0]]; k.Fertig = k.Uhr * DT; Melde(M_ZIEL, Folge[0]); }
	}
	void FRennen::Geben(int32 i)
	{
		if (bGast) return; if (Regel == R_SCHULE) { K[i].Item = I_BREZEL; K[i].ItemN = 1; return; }
		FKart& k = K[i]; const double u = K.Num() > 1 ? (k.Platz - 1) / double(K.Num() - 1) : .5; double Summe = 0; TArray<double, TInlineAllocator<12>> w;
		int32 Zwerge = 0; for (const FKart& o : K) Zwerge += o.Item == I_ZWERG; for (const FGeschoss& g : G) Zwerge += g.Art == 2; int32 Uhren = 0, Zettel = 0; for (const FKart& o : K) { Uhren += (o.Item == I_UHR) + (o.Kuckuck > 0); Zettel += o.Item == I_ZETTEL; } if (K[Folge[0]].ZettelS > 6) Zettel++;
		for (const FLos& l : LOSE) { const double v = (l.Item == I_ZWERG && Zwerge > 2) || (l.Item == I_UHR && Uhren > 1) || (l.Item == I_ZETTEL && Zettel > 0) ? 0 : u < .5 ? FMath::Lerp(l.Vorn, l.Mitte, u * 2) : FMath::Lerp(l.Mitte, l.Hinten, u * 2 - 1); w.Add(v); Summe += v; }
		double r = Z.FRand() * Summe; int32 n = 0; while (n < w.Num() - 1 && (r -= w[n]) > 0) n++;
		k.Item = LOSE[n].Item; k.Letzter = k.Item == I_RAKETE && !T->bArena && K.Num() > 2 && k.Platz == Noch(); k.ItemN = k.Item == I_KAFFEE || (k.Item == I_WURST && u > .6) ? 3 : 1; Vergeben[FMath::Min(2, (k.Platz - 1) * 3 / K.Num())][k.Item]++;
	}
	void FRennen::Nutzen(int32 i, bool Hinten)
	{
		FKart& k = K[i]; if (!k.Item || k.Dreher > 0 || k.Platt > 0 || k.Fest() || k.Rakete > 0) return; const int32 it = k.Item; if (--k.ItemN <= 0) k.Item = k.ItemN = 0; Melde(M_NUTZEN, i, it);
		const double fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier); FGeschoss g; g.Von = i; g.s = k.s; auto Neu = [&] { g.Id = Naechste++; G.Add(g); };
		switch (it)
		{
		case I_WURST: k.Schub = FMath::Max(k.Schub, 1.35); k.SchubArt = V_WURST; k.Ereignisse |= E_SCHUB; break;
		case I_KAFFEE: k.Schub = FMath::Max(k.Schub, .62); k.SchubArt = V_KAFFEE; k.Ereignisse |= E_SCHUB; break;
		case I_SCHIRM: k.Schirm = 7; break;
		case I_RAKETE: k.Rakete = 3.6; k.Aufholen = k.Letzter ? 20 : 0; k.Letzter = false; k.Drift = 0; k.Ladung = 0; break;
		case I_BLITZER: k.Blitz = .7; for (int32 j = 0; j < K.Num(); j++) if (Gegen(i, j) && Weit(K[j].x - k.x, K[j].z - k.z) < 24) Treffen(j); break;
		case I_UHR: k.Kuckuck = UHR_T; k.KuckuckS = .5; Melde(M_UHR, i); break;
		case I_SEIL: { k.Zug = 2.6; const int32 o = Vor(i, 90); if (o < 0) break; FKart& q = K[o]; if (q.Schirm > 0) Melde(M_SCHIRM, o); else if (!(q.Schutz > 0) && !(q.Rakete > 0)) { q.Langsam = 2.6; if (T->bArena) Klau(i, o); } break; }
		case I_ZETTEL: for (int32 o : Folge) if (Gegen(i, o) && !(K[o].Fertig > 0) && !(K[o].Raus > 0) && !(K[o].ZettelS > 0)) { K[o].Zettel = ZETTEL_T; K[o].ZettelS = ZETTEL_RUHE; } break; // über jedem Gegner zieht ein Gewitter auf
		case I_SCHILD: g.Art = 3; g.x = k.x + fx * (Hinten ? -3.4 : 2); g.z = k.z + fz * (Hinten ? -3.4 : 2); g.Leben = SCHILD_T + (Hinten ? 0 : SCHILD_FLUG); g.Tempo = k.v + 40; if (T->bArena && !Hinten) { g.vx = fx * (k.v + 24); g.vz = fz * (k.v + 24); } Neu(); break;
		case I_BREZEL: { const double r = Hinten ? -1 : 1, v = Hinten ? 34 : FMath::Max(50., k.v + 18); g.Art = 0; g.x = k.x + fx * r * 2.6; g.z = k.z + fz * r * 2.6; g.vx = fx * r * v; g.vz = fz * r * v; g.Leben = 4.5; Neu(); break; }
		case I_ZWERG: g.Art = 2; g.x = k.x + fx * 2.8; g.z = k.z + fz * 2.8; g.vx = fx * ZWERG_V; g.vz = fz * ZWERG_V; g.Leben = T->bArena ? 5 : ZWERG_T; g.Ziel = Vor(i, T->bArena ? 60 : 160); Neu(); break;
		case I_FASS:
		{
			// Fässer stauen sich nicht: auf 45 Metern höchstens zwei, in Kurven nur eins
			if (T->bArena) { g.Art = 1; g.x = k.x - fx * 3.4; g.z = k.z - fz * 3.4; g.Leben = 40; Neu(); break; }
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
			if ((a.Rakete > 0 || a.Schirm > 0) != (b.Rakete > 0 || b.Schirm > 0)) { if (Gegen(i, j)) Treffen(a.Rakete > 0 || a.Schirm > 0 ? j : i); if (a.Rakete > 0 || b.Rakete > 0) continue; } // Rakete und Glanzhelm fahren alles um
			if (T->bArena && (a.Schub > 0) != (b.Schub > 0)) { const bool A = a.Schub > 0; const FKart& r = A ? a : b; if ((FMath::Sin(r.Gier) * dx + FMath::Cos(r.Gier) * dz) * (A ? 1 : -1) > .5 && r.v > 18) Klau(A ? i : j, A ? j : i); }
			if ((a.Kuckuck > 0) != (b.Kuckuck > 0) && Gegen(i, j)) { FKart &u = a.Kuckuck > 0 ? a : b, &o = a.Kuckuck > 0 ? b : a; if (!(u.KuckuckS > 0) && !(o.KuckuckS > 0) && !(o.Fertig > 0) && !(o.Rakete > 0)) { o.Kuckuck = FMath::Max(u.Kuckuck, 1.5); u.Kuckuck = 0; u.KuckuckS = o.KuckuckS = .9; Melde(M_UHR, &o == &a ? i : j); } }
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
			o.Leben -= DT; if (o.Art == 1 || o.Art == 4) continue;
			if (o.Art == 3)
			{
				// Das Schild fliegt der Strecke nach und bleibt dann stehen
				if (o.Leben <= SCHILD_T) continue; double y, r; if (T->bArena) { T->Suche(o.x + o.vx * DT, o.z + o.vz * DT, o.s, s, d, p); T->Ort(s, Kl(d, -p.hw, p.hw), o.x, y, o.z, r); o.s = s; continue; }
				T->Suche(o.x, o.z, o.s, s, d, p); o.s = Mod(s + o.Tempo * DT, T->Laenge); T->Ort(o.s, T->Gasse(o.s, Kl(d, 1.5 - p.hw, p.hw - 1.5), 1.2), o.x, y, o.z, r); if (o.Leben - DT <= SCHILD_T && T->Luecke(o.s)) o.Leben = 0; continue;
			}
			if (o.Art == 2 && T->bArena) { if (o.Ziel >= 0) { const FKart& t = K[o.Ziel]; if (!t.Fest()) { const double dx = t.x - o.x, dz = t.z - o.z, l = FMath::Max(.01, Weit(dx, dz)); o.vx += (dx / l * ZWERG_V - o.vx) * .07; o.vz += (dz / l * ZWERG_V - o.vz) * .07; } } }
			else if (o.Art == 2)
			{
				// Der Zwerg läuft der Strecke nach und nimmt erst auf den letzten Metern sein Ziel aufs Korn
				const FKart* t = o.Ziel >= 0 ? &K[o.Ziel] : nullptr; const double q = t ? Mod(t->s - o.s + T->Laenge / 2, T->Laenge) - T->Laenge / 2 : 1e3; if (t && q < -9) { o.Leben = 0; continue; }
				double x, y, z, r; { double Hb; const double Zd = Kl(t ? t->d : 0, -6, 6); const FStelle* gr = T->Grat(o.s, Hb); /* in der Abzweigung auf der eigenen Seite bleiben */ double os, od; FPunkt op; if (gr) T->Suche(o.x, o.z, o.s, os, od, op); T->Ort(o.s + 11, gr ? T->Gasse(o.s + 11, od > gr->d ? FMath::Max(Zd, gr->d + .01) : FMath::Min(Zd, gr->d - .01), 1.8) : T->Gasse(o.s + 11, Zd, 1.8), x, y, z, r); } if (t && q < 24 && !(t->Weg0 > 0)) { x = t->x; z = t->z; } const double l = FMath::Max(.01, Weit(x - o.x, z - o.z)); o.vx += ((x - o.x) / l * ZWERG_V - o.vx) * .16; o.vz += ((z - o.z) / l * ZWERG_V - o.vz) * .16;
			}
			o.x += o.vx * DT; o.z += o.vz * DT; T->Suche(o.x, o.z, o.s, s, d, p); o.s = s; if (T->Luecke(s)) o.Leben = 0; const double Rand = p.hw + T->Rand - .5;
			if (FMath::Abs(d) > Rand) { const double e = Vz(d), nx = -p.tz * e, nz = p.tx * e, vn = o.vx * nx + o.vz * nz; if (vn > 0) { o.vx -= 2 * vn * nx; o.vz -= 2 * vn * nz; if (o.Art == 0 && ++o.Prall > 5) o.Leben = 0; } o.x -= nx * (FMath::Abs(d) - Rand); o.z -= nz * (FMath::Abs(d) - Rand); }
		}
		const double Eigen[4] = { 4.1, T->bArena ? 39.4 : 24.4, 0, SCHILD_T - .6 }; // so lange ist der Werfer vor dem eigenen Geschoss sicher
		for (int32 n = 0, Alt = G.Num(); n < Alt; n++)
		{
			if (G[n].Art == 4 || (G[n].Art == 3 && G[n].Leben > SCHILD_T)) continue; const FGeschoss o = G[n]; const double y = T->Punkt(o.s).y; // Kopie: im Arena-Kampf legt ein Treffer neue Herzen in die Liste
			for (int32 i = 0; i < K.Num(); i++)
			{
				FKart& k = K[i]; if (G[n].Leben <= 0 || k.Fest() || (o.Von != i && o.Von >= 0 && !Gegen(o.Von, i)) || (o.Von == i && (o.Art == 2 || o.Leben > Eigen[o.Art]))) continue; if (Weit(o.x - k.x, o.z - k.z) < 1.9 && FMath::Abs(k.y - y) < 2.2)
				{
					G[n].Leben = 0; if (o.Art != 3) { Treffen(i, 1.1, o.Von, o.Art); continue; } if (k.Schutz > 0 || k.Rakete > 0) continue;
					if (k.Schirm > 0) Melde(M_SCHIRM, i); else { k.Wirr = UMLEITUNG_T; Melde(M_UMLEITUNG, i); if (o.Von >= 0 && o.Von != i) Meldungen.Add({ M_TAT, o.Von, 3, k.x, k.y, k.z }); }
				}
			}
		}
		for (FGeschoss& o : G) if (o.Art == 2) for (FGeschoss& q : G) if (&q != &o && q.Art < 3 && q.Leben > 0 && o.Leben > 0 && q.Von != o.Von && Weit(o.x - q.x, o.z - q.z) < 1.6) o.Leben = q.Leben = 0;
		G.RemoveAll([](const FGeschoss& o) { return o.Leben <= 0; });
	}
	void FRennen::Reihen()
	{
		Folge.SetNum(K.Num()); for (int32 i = 0; i < K.Num(); i++) Folge[i] = i;
		if (Regel == R_ARENA) Folge.Sort([this](int32 a, int32 b) { return K[a].Herz != K[b].Herz ? K[a].Herz > K[b].Herz : K[a].HerzS != K[b].HerzS ? K[a].HerzS < K[b].HerzS : a < b; });
		else Folge.Sort([this](int32 a, int32 b) { const double ra = K[a].Raus > 0 ? K[a].Raus : 1e9, rb = K[b].Raus > 0 ? K[b].Raus : 1e9; if (ra != rb) return ra > rb; const double fa = K[a].Fertig > 0 ? K[a].Fertig : 1e9, fb = K[b].Fertig > 0 ? K[b].Fertig : 1e9; return fa != fb ? fa < fb : K[a].Weg != K[b].Weg ? K[a].Weg > K[b].Weg : a < b; }); for (int32 i = 0; i < Folge.Num(); i++) K[Folge[i]].Platz = i + 1;
	}

	void FRennen::Schritt(TConstArrayView<FEingabe> Eingaben, double WellenZeit, bool bKi)
	{
		Welle = WellenZeit; const bool Los = K[0].Uhr >= 0; bool Finale = false; if (Regel != R_ARENA && Regel != R_KO) for (const FKart& k : K) Finale |= k.Weg >= (Runden - 1) * T->Laenge; for (FKart& k : K) k.Finale = Finale;
		for (int32 i = 0; i < K.Num(); i++)
		{
			const FEingabe E = !Mensch[i] || bKi || K[i].Fertig > 0 ? Denke(i) : Eingaben.IsValidIndex(i) ? Eingaben[i] : FEingabe(); const bool Neu = (E.Tasten & NUTZEN) && !(K[i].Vorher & NUTZEN); GK::Schritt(K[i], *T, W, E, WellenZeit);
			if (Neu && K[i].Uhr > 0 && !(K[i].Fertig > 0)) Nutzen(i, (E.Tasten & BREMSE) != 0);
		}
		if (Los) Karts(); Geschosse(); for (int32 i = 0; i < K.Num(); i++) if (K[i].Kuckuck > 0) { if (K[i].Fertig > 0) K[i].Kuckuck = 0; else if (K[i].Kuckuck <= DT) Knall(i); }
		if (Regel == R_ARENA && !bEnde) Jagd();
		for (int32 b = 0; b < Kisten.Num(); b++)
		{
			if (Kisten[b] > 0) { Kisten[b] = FMath::Max(0., Kisten[b] - DT); continue; } const FStelle& o = T->Kisten[b];
			for (int32 i = 0; i < (Regel == R_SCHULE ? 1 : K.Num()); i++) { FKart& k = K[i]; if (k.Fest() || FMath::Abs(k.x - o.x) >= 1.9 || FMath::Abs(k.z - o.z) >= 1.9 || FMath::Abs(k.y - o.y) >= 3) continue; Kisten[b] = 2.2; Meldungen.Add({ M_KISTE, i, b, o.x, o.y, o.z }); if (!k.Item && !(k.Los > 0) && !(k.Fertig > 0)) { k.Los = 1.1; k.Wunsch = true; } break; }
		}
		const double Ziel = Runden * T->Laenge;
		for (int32 i = 0; i < K.Num(); i++) { FKart& k = K[i]; if (k.Wunsch && !(k.Los > 0)) { k.Wunsch = false; Geben(i); } if (!(k.Fertig > 0) && k.Weg >= Ziel && Regel != R_ARENA) { k.Fertig = k.Uhr * DT - (k.Weg - Ziel) / FMath::Max(5., k.v); k.Item = k.ItemN = 0; k.Wunsch = false; Melde(M_ZIEL, i); } }
		// Gegner bleiben in Reichweite: Wer dem Menschen enteilt, fährt etwas langsamer, wer zurückliegt, etwas schneller
		static const double Kraft[3] = { .885, .935, .975 }, Band[3] = { .06, .06, .035 }; if (K[0].Uhr % 15 == 0)
		{
			double Vorn = -1e9; for (int32 i = 0; i < K.Num(); i++) if (Mensch[i] && !(K[i].Raus > 0)) Vorn = FMath::Max(Vorn, K[i].Weg); if (Vorn < -1e8) for (const FKart& k : K) if (!(k.Raus > 0)) Vorn = FMath::Max(Vorn, k.Weg);
			static const double Platzkraft[3] = { .84, .90, .955 }; for (int32 i = 0; i < K.Num(); i++) if (!Mensch[i]) K[i].Faktor = T->bArena ? Platzkraft[Staerke] + H[i].Form : Kraft[Staerke] * (1 - Kl((K[i].Weg - Vorn) / 90, -1, 1) * Band[Staerke]) + H[i].Form;
		}
		// Die Fahrlehrerin bleibt ein Stück voraus. Mit der Brezel in der Hand hat der Schüler sie genau vor sich
		if (Regel == R_SCHULE && Los) { const bool Wurf = K[0].Item || G.Num(); const double Weg = K[1].Weg - K[0].Weg; K[1].Faktor = Kl(1 + ((Wurf ? 16 : 25) - Weg) / 40, .3, Weg < 5 ? 1.6 : 1.3); if (Wurf) H[1].Spur += Kl(K[0].d - H[1].Spur, -.12, .12); }
		Reihen(); if (Regel == R_KO && Los) Fegen();
		// Rakete für den Letzten: Sie fliegt weiter, bis drei Karts dicht voraus sind (Anschluss) oder der Zielplatz erreicht ist, höchstens 20 Sekunden
		if (!bGast) for (FKart& k : K) if (k.Aufholen > 0)
		{
			int32 Nah = 0; for (const FKart& o : K) Nah += &o != &k && !(o.Raus > 0) && !(o.Fertig > 0) && o.Weg > k.Weg && o.Weg - k.Weg < 25;
			if (!(k.Rakete > 0) || k.Fertig > 0 || k.Platz <= Aufholziel() || Nah >= FMath::Min(3, k.Platz - 1)) k.Aufholen = 0; else { k.Aufholen = FMath::Max(0., k.Aufholen - DT); k.Rakete = FMath::Max(k.Rakete, .5); }
		}
		if (!bEnde && Regel != R_KO && Regel != R_ARENA) { bool Alle = true; for (const FKart& k : K) Alle &= k.Fertig > 0; bEnde = Alle; }
	}

	double FRennen::Driftlenkung(const FKart& k, double w) const { const double x = w / (W.Drehung * k.Wendig) * k.Drift - DriftBasis(k, *T, W); return k.Drift * x / (x > 0 ? W.DriftRein : W.DriftRaus); }
	// Fahrer in der Arena: sucht sich das lohnendste Herz, eine Kiste oder ein Opfer und fährt um die Mitte herum dorthin
	FEingabe FRennen::Jage(int32 i)
	{
		FKart& k = K[i]; FHirn& A = H[i]; FEingabe E; E.Tasten = GAS; const double fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier), v = FMath::Max(4., k.v); const int32 It = k.Fertig > 0 ? 0 : k.Item;
		if (A.Zurueck > 0) { A.Zurueck -= DT; E.Lenkung = A.Dreh; E.Tasten = BREMSE; return E; }
		if (!A.Ziel || (A.Denk -= DT) < 0)
		{
			const bool Waffe = It == I_WURST || It == I_BREZEL || It == I_SEIL || It == I_ZWERG || It == I_KAFFEE || It == I_BLITZER || It == I_RAKETE || k.Kuckuck > 0; static const double Ueberlegt[3] = { .9, .55, .35 }; double Beste = 0; A.Denk = Ueberlegt[Staerke] + (i % 5) * .04;
			auto Streu = [&](double x, double z) { const double q = FMath::Sin((i * 31 + FMath::RoundToDouble(x * 7 + z * 13)) * 12.9898) * 43758.5453; return .85 + (q - FMath::FloorToDouble(q)) * .3; };
			auto Pruefe = [&](double x, double z, double Wert, int32 o) { const double dx = x - k.x, dz = z - k.z, l = FMath::Max(.01, Weit(dx, dz)), n = Wert / (9 + l + (1 - (dx * fx + dz * fz) / l) * 13) * Streu(x, z); if (n > Beste) { Beste = n; A.Zx = x; A.Zz = z; A.Opfer = o; } };
			if (!(k.Kuckuck > 0)) { for (int32 h = 0; h < HerzT.Num(); h++) if (!(HerzT[h] > 0)) Pruefe(T->Herzen[h].x, T->Herzen[h].z, 1, -1); for (const FGeschoss& o : G) if (o.Art == 4 && o.Leben > 1) Pruefe(o.x, o.z, o.Wert > 1 ? 4 : 1.1, -1); if (!k.Item && !(k.Los > 0)) for (int32 b = 0; b < Kisten.Num(); b++) if (!(Kisten[b] > 0)) Pruefe(T->Kisten[b].x, T->Kisten[b].z, 1.5, -1); }
			if (Waffe) for (int32 j = 0; j < K.Num(); j++) { const FKart& o = K[j]; if (Gegen(i, j) && !o.Fest() && !(o.Schutz > 0) && (o.Herz > 0 || k.Kuckuck > 0)) Pruefe(o.x, o.z, k.Kuckuck > 0 ? 4 : 1 + FMath::Min(o.Herz, 12) * .12, j); }
			A.Ziel = true; if (Beste <= 0) { A.Zx = -k.z; A.Zz = k.x; A.Opfer = -1; }
		}
		double zx = A.Zx, zz = A.Zz; if (A.Opfer >= 0) { const FKart& o = K[A.Opfer]; zx = o.x + FMath::Sin(o.Gier) * o.v * .3; zz = o.z + FMath::Cos(o.Gier) * o.v * .3; } double l = Weit(zx - k.x, zz - k.z); if (l < 2.4) A.Denk = 0;
		// Liegt die Mitte im Weg, geht es außen herum
		{ const double dx = zx - k.x, dz = zz - k.z, u = Kl(-(k.x * dx + k.z * dz) / FMath::Max(1e-6, l * l), 0, 1), nx = k.x + dx * u, nz = k.z + dz * u, r = Weit(nx, nz), Frei = T->Innen + 5; if (r < Frei && u > .02 && u < 1) { const double s = r > .5 ? 1 / r : 0; zx = s > 0 ? nx * s * (Frei + 6) : -k.z * .7; zz = s > 0 ? nz * s * (Frei + 6) : k.x * .7; l = Weit(zx - k.x, zz - k.z); } }
		double Fehler = -Winkel(FMath::Atan2(zx - k.x, zz - k.z) - k.Gier); // rechts positiv
		// Vor der Bande rechtzeitig einlenken, am Rand entlang und etwas nach innen
		const double Vorn = 4 + v * .62, vx = k.x + fx * Vorn, vz = k.z + fz * Vorn; bool Eng = false; if (Weit(vx, vz) > T->Aussen - 1.5 && !(k.Dreher > 0)) { const double m = vz * fx - vx * fz > 0 ? 1 : -1; Fehler = -Winkel(FMath::Atan2(vz * m - vx * .35, -vx * m - vz * .35) - k.Gier); Eng = FMath::Abs(Fehler) > .75; }
		auto Meide = [&](double x, double z, double R, double Bis) { const double ax = x - k.x, az = z - k.z, f = ax * fx + az * fz, q = az * fx - ax * fz; if (f > 0 && f < Bis && FMath::Abs(q) < R) Fehler += (q > 0 ? -1 : 1) * (1 - f / Bis) * 1.5; };
		for (const FStelle& o : T->Hindernisse) Meide(o.x, o.z, 3.4, 9 + v * .45); for (const FStelle& o : T->Oel) Meide(o.x, o.z, 3.2, 9 + v * .45); for (const FGeschoss& o : G) if (o.Art == 1 || o.Art == 3) Meide(o.x, o.z, 2.8, 8 + v * .4); for (int32 j = 0; j < K.Num(); j++) if (j != i && K[j].Kuckuck > 0) Meide(K[j].x, K[j].z, 3.5, 16);
		double st = k.Drift ? Driftlenkung(k, Fehler * 3.2) : Fehler * 2.9; if (k.Wirr > 0 && k.Wirr < UMLEITUNG_T - .7) st = -st;
		// Liegt das Ziel innerhalb des Wendekreises: vom Gas. Bei weiten Bögen lohnt sich ein Drift
		const double Kreis = 2 * v / (W.Drehung * k.Wendig) * FMath::Abs(FMath::Sin(Kl(Fehler, -1.57, 1.57))); if (FMath::Abs(Fehler) > .5 && l < Kreis && k.v > 11) E.Tasten = k.v > 17 ? BREMSE : 0; if (Eng && k.v > 15) E.Tasten = BREMSE;
		if (Staerke > 0) { if (k.Drift) { if (Fehler * k.Drift > .06) E.Tasten |= DRIFT; } else if (k.Luft && (k.Vorher & DRIFT) && !k.Trick) E.Tasten |= DRIFT; else if (!k.Luft && FMath::Abs(Fehler) > .55 && l > Kreis * .8 && k.v > 19 && (E.Tasten & GAS)) { E.Tasten |= DRIFT; if (FMath::Abs(st) < .4) st = Vz(Fehler) * .4; } }
		if (k.v < 3 && !(k.Dreher > 0) && !(k.Platt > 0)) A.Klemmt += DT; else A.Klemmt = FMath::Max(0., A.Klemmt - DT * .5); if (A.Klemmt > .7) { A.Klemmt = 0; A.Zurueck = .7 + (i % 3) * .15; A.Dreh = Fehler > 0 ? -.9 : .9; A.Denk = 0; }
		E.Lenkung = Kl(st, -1, 1); if (!It) return E; if ((A.Warte -= DT) < -8) A.Warte = .6 + (i * 7 + (k.Uhr >> 5)) % 3; if (A.Warte > 0 || (k.Vorher & NUTZEN)) return E;
		auto Sicht = [&](double Bis, double Genau, double Rueck = 1) { for (int32 j = 0; j < K.Num(); j++) { const FKart& o = K[j]; if (!Gegen(i, j) || o.Fest() || o.Schutz > 0) continue; const double ax = o.x - k.x, az = o.z - k.z, d = Weit(ax, az), t = Rueck > 0 ? d / 60 : 0, bx = ax + FMath::Sin(o.Gier) * o.v * t, bz = az + FMath::Cos(o.Gier) * o.v * t; if (d > 3 && d < Bis && (bx * fx + bz * fz) * Rueck > Weit(bx, bz) * Genau) return true; } return false; };
		const bool Vor2 = Sicht(38, .995), Hinter = Sicht(20, .9, -1), Ramme = Sicht(24, .97); bool Nah = false, Los = true; for (int32 j = 0; j < K.Num(); j++) Nah |= Gegen(i, j) && !K[j].Fest() && !(K[j].Schutz > 0) && Weit(K[j].x - k.x, K[j].z - k.z) < 15; const double w = A.Warte;
		switch (It) { case I_WURST: Los = Ramme || w < -5; break; case I_BREZEL: Los = Vor2 || w < -6; break; case I_SEIL: Los = Sicht(50, .82); break; case I_FASS: Los = Hinter || w < -4; break; case I_SCHIRM: Los = k.Herz > 3 || w < -3; break; case I_BLITZER: case I_UHR: Los = Nah; break; case I_ZWERG: Los = Sicht(50, .85); break; case I_SCHILD: Los = Sicht(40, .97) || Hinter; break; case I_KAFFEE: Los = Ramme || w < -4; break; case I_ZETTEL: Los = k.Platz > 1; break; }
		if (Los) { E.Tasten |= NUTZEN; A.Warte = It == I_KAFFEE && k.ItemN > 1 ? .8 : 1 + (i % 3) * .5; if ((It == I_BREZEL && !Vor2 && Hinter) || (It == I_SCHILD && Hinter)) E.Tasten |= BREMSE; }
		return E;
	}

	FEingabe FRennen::Denke(int32 i)
	{
		FKart& k = K[i]; FHirn& A = H[i]; FEingabe E; E.Tasten = GAS; if (k.Uhr < 0) { int32 Halten = 30 + (i * 13) % 50; if (Halten > 58) Halten = 12; /* verpasst den Startschub, säuft aber nicht ab */ if (!i) { static int32 Test = -1; if (Test < 0) { Test = 0; FParse::Value(FCommandLine::Get(), TEXT("GKStartgas="), Test); } if (Test > 0) Halten = Test; } if (k.Uhr <= -Halten) E.Tasten = 0; return E; } if (k.Fest()) return E; if (T->bArena) return Jage(i); if (k.Rakete > 0) return E;
		// Wer 6 Sekunden lang keine 20 Meter vorankommt (schleift oder pendelt an der Wand), wird wie nach einem Sturz auf die Strecke gesetzt
		if (k.Weg - A.WegAlt > 20 || k.Fertig > 0 || A.Halt) { A.WegAlt = k.Weg; A.Steht = 0; } else if ((A.Steht += DT) > 6) { A.Steht = 0; A.WegAlt = k.Weg; E.Tasten = ZURUECK; return E; }
		if ((A.Fest = k.v < 5 && !A.Halt && !(k.Dreher > 0) ? A.Fest + 1 : 0) > 2.5 * HZ) { A.Fest = 0; E.Tasten = ZURUECK; return E; }
		const double v = FMath::Max(6., k.v), Blick = 7 + v * .42; const FPunkt p = T->Punkt(k.s + Blick), Fern = T->Punkt(k.s + Blick + 14); const double Max = p.hw - 1.2; double Spur = Kl(A.Spur + Kl((p.k + Fern.k) * 55, -4, 4), -Max, Max); bool Halt = false; const double t = k.Uhr * DT;
		if (T->bKran) { const double q = Rel(T->Kran.s0, k); if (q > -5 && q < 70) Spur = -4; }
		if (!k.Item && !(k.Los > 0)) for (int32 b = 0; b < T->Kisten.Num(); b++) { const FStelle& o = T->Kisten[b]; const double q = Rel(o.s, k); if (q > 6 && q < 40 && !(Kisten[b] > 0) && FMath::Abs(o.d - A.Spur) < 2) Spur = o.d; }
		auto Meide = [&](double s, double d, double r, double w) { const double q = Rel(s, k); if (q > -1 && q < w && FMath::Abs(Spur - d) < r) Spur = d + (Spur >= d ? 1 : -1) * r; if (FMath::Abs(Spur) > p.hw + 1) Spur = d - Vz(Spur) * r; };
		for (const FStelle& o : T->Hindernisse) Meide(o.s, o.d, 4.2, 38); for (const FStelle& o : T->Inseln) { const double q = Rel(o.s, k); if (q > -o.r - 2 && q < o.r + 60) { const double e = (q < o.r + 25 ? k.d : A.Spur + (i % 2 ? .1 : -.1)) < o.d ? -1 : 1; Spur = e > 0 ? FMath::Max(Spur, o.d + o.r + 3.2) : FMath::Min(Spur, o.d - o.r - 3.2); } } for (const FStelle& o : T->Oel) Meide(o.s, o.d, 3.8, 34);
		for (const FStelle& r : T->Rollen) { const double q = Rel(r.s, k); if (q > 0 && q < 40 && (!r.Finale || k.Finale) && RolleHoch(r, t + q / v) < 4.5) Meide(r.s, FassQuer(r, t + q / v), 4.6, 40); }
		if (Staerke > 0) for (const FStelle& o : T->Raeder) Meide(o.s, o.d, o.r + 1.2, 34);
		// Verkehr: ausweichen, wo man sich treffen wird
		for (const FAuto& a : T->Verkehr) { const double q = Rel(T->AutoOrt(a, t), k); if (q < -a.Halb - 2 || q > 75) continue; const double va = a.Seite * a.v, dv = v - va; if (dv < 2 || q > dv * 1.7 + a.Halb + 3) continue; const double sa = T->AutoOrt(a, t + FMath::Max(0., q) / dv), da = T->AutoQuer(a, sa), R = a.Breit + 2.3; if (FMath::Abs(Spur - da) < R) { Spur = da + (k.d * a.Seite > da * a.Seite ? 1 : -1) * a.Seite * R; if (FMath::Abs(Spur) > p.hw - .6) Spur = da - a.Seite * R; } }
		if (Staerke > 0 || k.Fertig > 0) for (const FAbkuerzung& a : T->Kurz) { const double q = Rel(a.s0, k); if (q > 0 && q < 34 && FMath::Abs(k.d - a.d0) < 2 + q * .25 && (a.Finale ? k.Finale : k.Schub > q / v)) Spur = a.d0; }
		for (const FStelle& f : T->Felsen) { const double q = Rel(f.s, k); if (q < 0 || q > 45 || !f.Da(k.Finale)) continue; const double c = FelsTakt(f, t + q / v); if (c > FELS_AUF - .5 && c < FELS_WEG + .1) Meide(f.s, f.d, 4.8, 45); }
		for (const FStelle& b : T->Baender) { const double q = Rel(b.s, k); if (b.v > 0 && b.w < 5 && b.Da(k.Finale) && q < 26 && q > -b.len + 4) Spur = b.d; }
		for (const FStelle& z : T->Zuege) { const double q = Rel(z.s, k); if (q < 3 || q > 44) continue; auto Zu = [&](double u) { const double f = ZugSpitze(z, t + u); return f > -p.hw - 5 && f - ZUG_LEN < p.hw + 5; }; const double a = (q - 3) / v, b = (q + 5) / v; if (q < 30 && (Zu(a) || Zu(b) || Zu((a + b) / 2))) Halt = true; }
		double Hoechst = 1e9; for (const FStelle& h : T->Haemmer)
		{
			const double q = Rel(h.s, k); if (q < -h.w || q > 42) continue; double Hb; const FStelle* gr = T->Grat(h.s, Hb); const double Knapp = gr ? .05 : .25; /* im engen Weg zählt jede Zehntelsekunde */ auto Zu = [&](double u) { const double c = Mod(t + u + h.Phase, HAMMER_T); return c > HAMMER_ZU - Knapp && c < HAMMER_AUF + .5; };
			const double a = FMath::Max(0., q - h.w - 2) / v, b = (q + h.w + 2) / v; if (!Zu(a) && !Zu(b) && !Zu((a + b) / 2)) continue; if (gr) { const double Hier = Rel(gr->s, k) > 12 ? A.Weg : k.d > gr->d ? 1 : -1; if (Hier * h.Seite > 0 && q > h.w + 2) { const double c = Mod(t + a + h.Phase, HAMMER_T), Bis = a + Mod(HAMMER_AUF + .55 - c, HAMMER_T); Hoechst = FMath::Min(Hoechst, FMath::Max(6., (q - h.w - 2) / Bis)); } continue; } /* in der Abzweigung kann man nicht ausweichen, nur so viel Tempo wegnehmen, dass man beim Aufgehen ankommt */ if (h.Seite != 0) Spur = -h.Seite * p.hw * .55; else if (q > h.w && q < 24) Halt = true;
		}
		if (Regel == R_SCHULE && i && k.Weg - K[0].Weg > 55) Halt = true; // die Fahrlehrerin wartet
		A.Halt = Halt;
		for (const FGeschoss& o : G) if (o.Art == 1 || (o.Art == 3 && o.Leben < SCHILD_T)) { double s, d; FPunkt q; T->Suche(o.x, o.z, o.s, s, d, q); Meide(s, d, 3.2, 26); }
		// Mit der Kuckucksuhr an Bord wird der Nächste gerammt, alle anderen halten Abstand
		if (k.Kuckuck > 0) { double g = 22; for (int32 j = 0; j < K.Num(); j++) if (Gegen(i, j) && !(K[j].Fertig > 0) && !K[j].Fest()) { const double q = FMath::Abs(Rel(K[j].s, k) - 4); if (q < g) { g = q; Spur = Kl(K[j].d, -Max, Max); } } } else for (int32 j = 0; j < K.Num(); j++) if (j != i && K[j].Kuckuck > 0) Meide(K[j].s, K[j].d, 3.4, 12);
		for (const FStelle& g : T->Grate)
		{
			const double q = Rel(g.s, k); if (q > 95 || q < -g.len) continue; double Hb; if (!T->Grat(k.s + Blick, Hb)) Hb = q > 0 ? g.w : 0; if (q > 45)
			{
				// Die Hälfte schaut nach dem kurzen Weg und nimmt ihn nur, wenn der erste Hammer bei der Ankunft offen steht
				static int32 Test = -2; if (Test == -2) { Test = 0; FParse::Value(FCommandLine::Get(), TEXT("GKWeg="), Test); } bool Frei = (i * 7 + FMath::Max(0, k.Runde) * 5 + 2) % 2 == 0;
				for (const FStelle& h : T->Haemmer) if (const double w = Rel(h.s, k); Frei && w > q && w < q + g.len) { const double c = Mod(t + w / FMath::Max(v, 20.) + h.Phase, HAMMER_T); Frei = c > HAMMER_AUF + .6 || c < HAMMER_ZU - .5; }
				A.Weg = !i && Test ? Test : Frei ? 1 : -1;
			}
			const double e = q > 12 ? A.Weg : k.d > g.d ? 1 : -1, Rand = g.d + e * (Hb + 2.6); Spur = e > 0 ? FMath::Clamp(Spur, Rand, FMath::Max(Rand, p.hw - 1.2)) : FMath::Clamp(Spur, FMath::Min(Rand, 1.2 - p.hw), Rand);
		}
		const double tx = p.x - p.tz * Spur, tz = p.z + p.tx * Spur, Fehler = -Winkel(FMath::Atan2(tx - k.x, tz - k.z) - k.Gier); // rechts positiv
		double Bogen = 0; for (int32 n = 1; n <= 5; n++) Bogen += T->Punkt(k.s + 4 + n * 6).k / 5;
		E.Lenkung = k.Drift ? Driftlenkung(k, Fehler * 3.2) : Fehler * 2.9;
		if (Staerke > 0 || !i || k.Fertig > 0)
		{
			if (k.Drift) { if (Bogen * k.Drift > .009) E.Tasten |= DRIFT; } else if (k.Luft && (k.Vorher & DRIFT) && !k.Trick) E.Tasten |= DRIFT;
			else if (!k.Luft && FMath::Abs(Bogen) > .0165 && k.v > 19 && Vz(Fehler) == Vz(Bogen)) { E.Tasten |= DRIFT; if (FMath::Abs(E.Lenkung) < .4) E.Lenkung = Vz(Bogen) * .4; }
		}
		if (FMath::Abs(Fehler) > .75 && k.v > 16) E.Tasten = (E.Tasten & ~GAS) | BREMSE; if ((Halt && k.v > 7) || k.v > Hoechst + 1) E.Tasten = (E.Tasten & ~(GAS | DRIFT)) | BREMSE; if (k.Wirr > 0 && k.Wirr < UMLEITUNG_T - .7) E.Lenkung = -E.Lenkung; E.Lenkung = Kl(E.Lenkung, -1, 1); // kurz verwirrt, dann begriffen
		if (k.Item && !(k.Fertig > 0))
		{
			if ((A.Warte -= DT) < -8) A.Warte = 1 + (i * 7 + (k.Uhr >> 5)) % 4;
			if (A.Warte <= 0 && !(k.Vorher & NUTZEN))
			{
				bool Vorn = false, Hinten = false, Nah = false; for (int32 j = 0; j < K.Num(); j++) { const FKart& o = K[j]; if (!Gegen(i, j) || o.Fest()) continue; const double q = o.Weg - k.Weg; Vorn |= q > 4 && q < 35 && FMath::Abs(o.d - k.d) < 3; Hinten |= q < -3 && q > -25; Nah |= Weit(o.x - k.x, o.z - k.z) < 16; }
				const bool Gerade = FMath::Abs(Bogen) < .008; bool Los = true;
				switch (k.Item) { case I_WURST: Los = Gerade; break; case I_BREZEL: Los = (Vorn && Gerade) || (Hinten && A.Warte < -5); break; case I_FASS: Los = Hinten || A.Warte < -5; break; case I_SCHIRM: Los = Hinten || A.Warte < -4 || Verfolger(i) > 0; break; case I_BLITZER: Los = Nah; break; case I_ZWERG: Los = Vor(i, 120) >= 0; break; case I_KAFFEE: Los = Gerade && !(k.Schub > 0); break; case I_SEIL: Los = k.Platz > 1; break; case I_SCHILD: Los = Hinten || Vor(i, 45) >= 0; break; case I_UHR: Los = Nah; break; }
				if (Los) { E.Tasten |= NUTZEN; A.Warte = k.Item == I_KAFFEE && k.ItemN > 1 ? .9 : 1.5 + i % 3; if ((k.Item == I_BREZEL && !Vorn) || (k.Item == I_SCHILD && Hinten)) E.Tasten |= BREMSE; }
			}
		}
		return E;
	}

	FString Auswerten(const FStrecke& T, const FFahrwerte& W, int32 Zahl, ERegel Regel)
	{
		FString Aus; static const TCHAR* Name[3] = { TEXT("leicht"), TEXT("mittel"), TEXT("stark") };
		for (int32 St = 0; St < 3; St++)
		{
			double Platz = 0, Zeit = 0, Abstand = 0, Treffer = 0, Wechsel = 0; int32 Siege = 0, Offen = 0, Podest = 0, Los[3][I_ZAHL] = {}, Sieger[KARTS] = {}; double Bau[18][3] = {}, Rei[9][3] = {}, Tei[4][6][3] = {}, Herzen[3] = {}; int32 Nord = 0; double Zaehl[7] = {}, Auf[5] = {}; double WegZeit[2] = {}, WegZahl[2] = {}, WegHieb[2] = {}; TMap<int32, int32> Wo; static const uint32 ART[7] = { E_KRAN, E_FLUG, E_PLATT, E_DREHER, E_ZURUECK, E_WAND, E_STUFE };
			for (int32 n = 0; n < Zahl; n++)
			{
				FRennen R; TArray<FStarter> Feld; FRandomStream Zf(77 + n + St * 1000 + (int32)T.Laenge * 7919 + (int32)Regel * 313); Auffuellen(Feld, KARTS, Zf); R.Start(T, W, 1000 + n, St, Feld, Regel); double Rein[KARTS] = {}, Seite[KARTS] = {}, Hieb[KARTS] = {}, AufT[KARTS] = {}; int32 AufP[KARTS] = {}; int32 Erster = -1, m = 0; const int32 Ende = 480 * HZ; for (; m < Ende; m++) { R.Meldungen.Reset(); R.Schritt(FEingabe(), m * DT, true); for (int32 i = 0; i < KARTS; i++) { const FKart& k = R.K[i]; if (k.Rakete > 0 && k.Aufholen > 0 && !(AufT[i] > 0)) { AufP[i] = k.Platz; AufT[i] = DT; } else if (AufT[i] > 0) { if (k.Rakete > 0) AufT[i] += DT; else { Auf[0]++; Auf[1] += AufT[i]; Auf[2] += AufP[i]; Auf[3] += k.Platz; Auf[4] = FMath::Max(Auf[4], AufT[i]); AufT[i] = 0; } } } if (R.Folge[0] != Erster) { Erster = R.Folge[0]; Wechsel += R.K[0].Uhr > 0; } if (T.Grate.Num()) for (int32 i = 0; i < KARTS; i++)
				{ // Abzweigung: Zeit und Treffer auf jedem der beiden Wege
					const FKart& k = R.K[i]; const FStelle& g = T.Grate[0]; const double u = Mod(g.s - k.s + T.Laenge / 2, T.Laenge) - T.Laenge / 2; if (u > 40 && u < 60 && k.Fertig <= 0) { Rein[i] = m; Seite[i] = Hieb[i] = 0; } if (Rein[i] > 0) { Hieb[i] += (k.Ereignisse & E_PLATT) != 0; if (u < -20 && u > -g.len + 20) Seite[i] = k.d > g.d ? 1 : -1; if (u < -g.len - 20) { if (Seite[i] != 0) { const int32 a = Seite[i] > 0; WegZeit[a] += (m - Rein[i]) * DT; WegZahl[a]++; WegHieb[a] += Hieb[i]; } Rein[i] = 0; } }
				}
				bool Alle = true; for (const FKart& k : R.K) { Alle &= k.Fertig > 0; if (k.Uhr <= 0) continue; for (int32 a = 0; a < 7; a++) Zaehl[a] += (k.Ereignisse & ART[a]) != 0; if (k.Ereignisse & E_ZURUECK) Wo.FindOrAdd(int32(k.Sicher / 25) * 25)++; } if (Alle || R.bEnde) break; } Herzen[0] += R.K[0].Herz; Herzen[1] += R.K[R.Folge[0]].Herz; Herzen[2] += R.K[R.Folge.Last()].Herz; if (Regel == R_TEAM) Nord += R.TeamSieger() == 0;
				if (m >= Ende) for (int32 i = 0; i < KARTS; i++) if (const FKart& k = R.K[i]; !(k.Fertig > 0)) Aus += FString::Printf(TEXT("GK HAENGT Kart %d bei s=%.0f d=%.1f v=%.1f Runde %d Weg0 %.1f Fahrzeug %d\n"), i, k.s, k.d, k.v, k.Runde, k.Weg0, Feld[i].Kart); Offen += m >= Ende; Platz += R.K[0].Platz; Siege += R.K[0].Platz == 1; Podest += R.K[0].Platz <= 3; Zeit += R.Zeit(0); Abstand += R.Zeit(R.Folge.Last()) - R.Zeit(R.Folge[0]); Treffer += R.Treffer / double(KARTS); Sieger[R.Folge[0]]++; for (int32 i = 1; i < KARTS; i++) { static const int32 ART6[36] = { 0, 1, 2, 3, 0, 2, 4, 5, 2, 3, 2, 3, 4, 1, 5, 3, 0, 5, 4, 5, 1, 1, 4, 0, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17 }; for (double* q : { Bau[ART6[Feld[i].Kart]], Rei[Feld[i].Reifen] }) { q[0]++; q[1] += R.K[i].Platz; q[2] += R.K[i].Platz == 1; } for (int32 a = 0; a < 4; a++) { double* q = Tei[a][Feld[i].Teil(ETeil(T_MOTOR + a))]; q[0]++; q[1] += R.K[i].Platz; q[2] += R.K[i].Platz == 1; } } for (int32 a = 0; a < 3; a++) for (int32 b = 0; b < I_ZAHL; b++) Los[a][b] += R.Vergeben[a][b];
			}
			Aus += FString::Printf(TEXT("GK Gegner %s, %d Rennen: Mensch im Schnitt Platz %.1f, Siege %d, Podest %d, Zeit %.1f s, Erster bis Letzter %.1f s, Treffer je Kart %.1f, Führungswechsel %.1f, nicht beendet %d\n"), Name[St], Zahl, Platz / Zahl, Siege, Podest, Zeit / Zahl, Abstand / Zahl, Treffer / Zahl, Wechsel / Zahl, Offen);
			if (WegZahl[0] + WegZahl[1] > 0) Aus += FString::Printf(TEXT("GK Wege: links %.0f mal, im Schnitt %.2f s, platt %.2f, rechts %.0f mal, %.2f s, platt %.2f\n"), WegZahl[0], WegZeit[0] / FMath::Max(1., WegZahl[0]), WegHieb[0] / FMath::Max(1., WegZahl[0]), WegZahl[1], WegZeit[1] / FMath::Max(1., WegZahl[1]), WegHieb[1] / FMath::Max(1., WegZahl[1]));
			if (Auf[0] > 0) Aus += FString::Printf(TEXT("GK Aufholjagd: %.2f je Rennen, %.1f s, längste %.1f s, Platz %.1f auf %.1f\n"), Auf[0] / Zahl, Auf[1] / Auf[0], Auf[4], Auf[2] / Auf[0], Auf[3] / Auf[0]);
			if (T.bArena) Aus += FString::Printf(TEXT("GK Herzen: Mensch %.1f, Erster %.1f, Letzter %.1f\n"), Herzen[0] / Zahl, Herzen[1] / Zahl, Herzen[2] / Zahl); if (Regel == R_TEAM) Aus += FString::Printf(TEXT("GK Team Nord gewinnt %d von %d\n"), Nord, Zahl);
			Aus += TEXT("GK je Kart:"); static const TCHAR* WAS[7] = { TEXT("Kran"), TEXT("Abkürzung"), TEXT("platt"), TEXT("Dreher"), TEXT("zurückgesetzt"), TEXT("Wand"), TEXT("Funkenstufe") }; for (int32 a = 0; a < 7; a++) Aus += FString::Printf(TEXT(" %s %.2f"), WAS[a], Zaehl[a] / Zahl / KARTS); Wo.ValueSort([](int32 a, int32 b) { return a > b; }); int32 q = 0; for (const auto& w : Wo) if (q++ < 4) Aus += FString::Printf(TEXT(" [s=%d: %d]"), w.Key, w.Value); Aus += TEXT("\n");
			if (St == 1) for (int32 a = 0; a < 3; a++) { Aus += a == 0 ? TEXT("GK Items vorn:") : a == 1 ? TEXT("GK Items Mitte:") : TEXT("GK Items hinten:"); for (const FLos& l : LOSE) Aus += FString::Printf(TEXT(" %s %.1f"), ItemName(l.Item), Los[a][l.Item] / double(Zahl)); Aus += TEXT("\n"); }
			static const TCHAR* BAU[18] = { TEXT("rund"), TEXT("schwer"), TEXT("flink"), TEXT("wendig"), TEXT("genau"), TEXT("leicht"), TEXT("Mofa"), TEXT("Motorrad"), TEXT("Quad"), TEXT("Buggy"), TEXT("Schwimmauto"), TEXT("Schneepflug"), TEXT("Trike"), TEXT("Kabinenroller"), TEXT("Hochrad"), TEXT("Luftkissenboot"), TEXT("Formelflitzer"), TEXT("Trecker") }; Aus += TEXT("GK Schnitt je Kartart und Reifen:"); for (int32 b = 0; b < 18; b++) Aus += FString::Printf(TEXT(" %s %.0f %.2f %.0f |"), BAU[b], Bau[b][0], Bau[b][1], Bau[b][2]); for (int32 b = 0; b < 9; b++) Aus += FString::Printf(TEXT(" %s %.0f %.2f %.0f |"), AlleReifen()[b].Name, Rei[b][0], Rei[b][1], Rei[b][2]); for (int32 a = 0; a < 4; a++) for (int32 b = 0; b < TeilZahl(ETeil(T_MOTOR + a)); b++) Aus += FString::Printf(TEXT(" %s %.0f %.2f %.0f |"), *FString(TeilName(ETeil(T_MOTOR + a), b)).Replace(TEXT(" "), TEXT("-")), Tei[a][b][0], Tei[a][b][1], Tei[a][b][2]); Aus += TEXT("\n");
			Aus += TEXT("GK Siege je Startnummer:"); for (int32 v : Sieger) Aus += FString::Printf(TEXT(" %d"), v); Aus += TEXT("\n");
		}
		return Aus;
	}
}
