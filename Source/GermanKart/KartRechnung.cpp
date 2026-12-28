#include "KartRechnung.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace GK
{
	static double Mod(double a, double n) { const double r = FMath::Fmod(a, n); return r < 0 ? r + n : r; }
	static double Kl(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
	static double Vz(double v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
	static double Winkel(double a) { return Mod(a + PI, 2 * PI) - PI; }
	constexpr double KartR = 1.15, HebeT = 1.1, HebeH = 4.2;

	bool FStrecke::Laden(const FString& Datei)
	{
		FString Text; if (!FFileHelper::LoadFileToString(Text, *Datei)) return false;
		TSharedPtr<FJsonObject> J; if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), J) || !J.IsValid()) return false;
		auto Reihe = [&](const TCHAR* Name, TArray<double>& Ziel) { Ziel.Reset(); for (const TSharedPtr<FJsonValue>& v : J->GetArrayField(Name)) Ziel.Add(v->AsNumber()); };
		N = (int32)J->GetNumberField(TEXT("n")); Schritt = J->GetNumberField(TEXT("step")); Laenge = J->GetNumberField(TEXT("len")); Rand = J->GetNumberField(TEXT("shoulder"));
		Reihe(TEXT("x"), X); Reihe(TEXT("y"), Y); Reihe(TEXT("z"), Z); Reihe(TEXT("hw"), Hw); Reihe(TEXT("tx"), Tx); Reihe(TEXT("tz"), Tz); Reihe(TEXT("k"), K);
		auto Zahl = [](const TSharedPtr<FJsonObject>& o, const TCHAR* n, double Sonst) { double v; return o->TryGetNumberField(n, v) ? v : Sonst; };
		auto Stellen = [&](const TCHAR* Name, TArray<FStelle>& Ziel)
		{
			Ziel.Reset(); for (const TSharedPtr<FJsonValue>& v : J->GetArrayField(Name)) { const TSharedPtr<FJsonObject> o = v->AsObject(); FStelle q; q.s = Zahl(o, TEXT("s"), 0); q.d = Zahl(o, TEXT("d"), 0); q.x = Zahl(o, TEXT("x"), 0); q.y = Zahl(o, TEXT("y"), 0); q.z = Zahl(o, TEXT("z"), 0); q.len = Zahl(o, TEXT("len"), 0); q.w = Zahl(o, TEXT("w"), 0); q.r = Zahl(o, TEXT("r"), 0); q.h = Zahl(o, TEXT("h"), 0); q.von = Zahl(o, TEXT("from"), -99); q.bis = Zahl(o, TEXT("to"), 99); Ziel.Add(q); }
		};
		auto Strecken = [&](const TCHAR* Name, TArray<FAbschnitt>& Ziel) { Ziel.Reset(); for (const TSharedPtr<FJsonValue>& v : J->GetArrayField(Name)) { const TSharedPtr<FJsonObject> o = v->AsObject(); Ziel.Add({ Zahl(o, TEXT("s"), 0), Zahl(o, TEXT("len"), 0), Zahl(o, TEXT("h"), 0) }); } };
		Stellen(TEXT("ramps"), Schanzen); Stellen(TEXT("pads"), Schub); Stellen(TEXT("stacks"), Hindernisse); Stellen(TEXT("oil"), Oel); if (J->HasField(TEXT("boxes"))) Stellen(TEXT("boxes"), Kisten); Strecken(TEXT("waters"), Wasser); Strecken(TEXT("tunnels"), Tunnel);
		return N > 3 && X.Num() == N && Y.Num() == N && Z.Num() == N && Hw.Num() == N && Tx.Num() == N && Tz.Num() == N && K.Num() == N;
	}
	FPunkt FStrecke::Punkt(double s) const
	{
		const double u = Mod(s, Laenge) / Schritt; const int32 i = FMath::FloorToInt32(u) % N, j = (i + 1) % N; const double f = u - FMath::FloorToDouble(u);
		FPunkt p; p.tx = Tx[i] + (Tx[j] - Tx[i]) * f; p.tz = Tz[i] + (Tz[j] - Tz[i]) * f; const double l = FMath::Sqrt(p.tx * p.tx + p.tz * p.tz); p.tx /= l; p.tz /= l;
		p.x = X[i] + (X[j] - X[i]) * f; p.y = Y[i] + (Y[j] - Y[i]) * f; p.z = Z[i] + (Z[j] - Z[i]) * f; p.hw = Hw[i] + (Hw[j] - Hw[i]) * f; p.k = K[i]; return p;
	}
	void FStrecke::Ort(double s, double d, double& x, double& y, double& z, double& Richtung) const { const FPunkt p = Punkt(s); x = p.x - p.tz * d; y = p.y; z = p.z + p.tx * d; Richtung = FMath::Atan2(p.tx, p.tz); }
	void FStrecke::Suche(double x, double z, double sAlt, double& s, double& d, FPunkt& p) const
	{
		int32 i = FMath::RoundToInt32(Mod(sAlt, Laenge) / Schritt) % N; auto D = [&](int32 j) { return FMath::Square(X[j] - x) + FMath::Square(Z[j] - z); }; double Best = D(i);
		for (int32 c = 0; c < 60; c++) { const int32 a = (i + 1) % N, b = (i + N - 1) % N; const double da = D(a), db = D(b); if (da < Best && da <= db) { Best = da; i = a; } else if (db < Best) { Best = db; i = b; } else break; }
		const double L = (x - X[i]) * Tx[i] + (z - Z[i]) * Tz[i], d0 = (x - X[i]) * -Tz[i] + (z - Z[i]) * Tx[i];
		const double q = i * Schritt + Kl(L / FMath::Max(.3, 1 - K[i] * d0), -Schritt * .75, Schritt * .75); p = Punkt(q); s = Mod(q, Laenge); d = (x - p.x) * -p.tz + (z - p.z) * p.tx;
	}
	double FStrecke::Boden(double s, double d) const { double h = Punkt(s).y; for (const FStelle& r : Schanzen) { const double q = Mod(s - r.s, Laenge); if (q < r.len && d > r.von && d < r.bis) h += r.h * (q / r.len); } return h; }
	const FAbschnitt* FStrecke::Finde(const TArray<FAbschnitt>& L, double s) const { for (const FAbschnitt& a : L) if (Mod(s - a.s, Laenge) < a.len) return &a; return nullptr; }
	double FStrecke::Welle(double s, double d, double t) const
	{
		const FAbschnitt* a = Finde(Wasser, s); if (!a) return 0; const double u = Mod(s - a->s, Laenge);
		return (.55 * FMath::Sin(u * .27 - t * 2.1 + d * .09) + .22 * FMath::Sin(u * .61 + d * .33 - t * 2.9)) * Kl(FMath::Min(u, a->len - u) / 14, 0, 1);
	}

	void Aufstellen(FKart& k, const FStrecke& T, double Hinten, double Seite)
	{
		k = FKart(); T.Ort(-Hinten, Seite, k.x, k.y, k.z, k.Gier); k.s = Mod(-Hinten, T.Laenge); k.d = Seite; k.Weg = -Hinten; k.Sicher = k.s; k.Uhr = -4 * HZ;
	}
	void Schleudern(FKart& k, double Zeit) { if (k.Dreher > 0 || k.Schutz > 0 || k.Weg0 > 0 || k.Rakete > 0 || k.Schirm > 0) return; k.Dreher = Zeit; k.Schutz = Zeit + .6; k.Drift = 0; k.Ladung = 0; k.Schub = 0; k.v *= .55; k.Ereignisse |= E_DREHER; }
	static void Weg(FKart& k, double Zeit) { k.Weg0 = Zeit; k.v = 0; k.Schub = 0; k.Drift = 0; k.Ladung = 0; k.Dreher = 0; k.Trick = false; k.Ereignisse |= E_ZURUECK; }
	static void Stossen(FKart& k, double x, double z, double r, double Kraft)
	{
		const double dx = k.x - x, dz = k.z - z, l = FMath::Sqrt(dx * dx + dz * dz); if (l >= r || l < 1e-6) return; const double nx = dx / l, nz = dz / l, rein = -(FMath::Sin(k.Gier) * nx + FMath::Cos(k.Gier) * nz) * (k.v < 0 ? -1 : 1);
		k.x += nx * (r - l); k.z += nz * (r - l); k.kx = nx * Kraft; k.kz = nz * Kraft; k.Ereignisse |= E_WAND; if (rein > 0) { if (rein * FMath::Abs(k.v) > 23) Schleudern(k, .8); k.v *= 1 - .6 * rein; }
	}
	// Stelle auf der Strecke nachführen, Leitplanken, Höhe, Sprünge
	static void Nachfuehren(FKart& k, const FStrecke& T, double tw)
	{
		FPunkt p; double s, d; T.Suche(k.x, k.z, k.s, s, d, p); double ds = s - k.s; if (ds > T.Laenge / 2) ds -= T.Laenge; if (ds < -T.Laenge / 2) ds += T.Laenge; k.Weg += ds; k.s = s; k.d = d;
		const double Grenze = p.hw + T.Rand - KartR;
		if (FMath::Abs(k.d) > Grenze)
		{
			const double Seite = Vz(k.d), Zuviel = FMath::Abs(k.d) - Grenze, nx = -p.tz * Seite, nz = p.tx * Seite; k.x -= nx * Zuviel; k.z -= nz * Zuviel; k.d = Seite * Grenze;
			const double fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier), Hieb = (fx * nx + fz * nz) * (k.v < 0 ? -1 : 1);
			if (Hieb > 0)
			{
				if (Hieb * FMath::Abs(k.v) > 23) Schleudern(k, .8); k.v *= 1 - Kl(Hieb * .5, .008, .45);
				k.Gier += Winkel(FMath::Atan2(p.tx, p.tz) + (fx * p.tx + fz * p.tz < 0 ? PI : 0) - k.Gier) * .09;
				if (Hieb > .35) { k.kx = -nx * 7; k.kz = -nz * 7; k.Ereignisse |= E_WAND; if (Hieb > .6) { k.Drift = 0; k.Ladung = 0; } }
			}
		}
		const bool Nass = T.Finde(T.Wasser, k.s) != nullptr; if (Nass && !k.ImWasser && !k.Luft) k.Ereignisse |= E_PLATSCH; if (!k.Luft) k.ImWasser = Nass;
		const double g = T.Boden(k.s, k.d) + T.Welle(k.s, k.d, tw);
		if (!k.Luft) { if (g < k.y - .35) { k.Luft = true; k.vy = Kl(k.vy, 0, 16); } else { k.vy = (g - k.y) / DT; k.y = g; } }
		if (k.Luft)
		{
			k.vy -= 27 * DT; k.y += k.vy * DT;
			if (k.y <= g) { k.y = g; k.Luft = false; k.Ereignisse |= E_LANDUNG; k.vy = 0; if (k.Trick) { k.Schub = FMath::Max(k.Schub, .8); k.Trick = false; k.Ereignisse |= E_SCHUB; } }
		}
		else if (FMath::Abs(k.d) < p.hw) k.Sicher = k.s;
	}
	double DriftBasis(const FKart& k, const FStrecke& T, const FFahrwerte& W) { double c = 0; for (double u : { .05, .25, .45 }) c += T.Punkt(k.s + k.v * u).k / 3; return Kl(c * k.Drift * k.v / W.Drehung, W.DriftVon, W.DriftBis); }

	void Schritt(FKart& k, const FStrecke& T, const FFahrwerte& W, const FEingabe& E, double tw)
	{
		k.Uhr++; k.Ereignisse = 0; double st = Kl(E.Lenkung, -1, 1); uint8 b = E.Tasten; const uint8 Neu = b & ~k.Vorher; k.Vorher = b;
		for (double* f : { &k.Schub, &k.Dreher, &k.Schutz, &k.Gebremst, &k.Schirm, &k.Blitz, &k.Los }) if (*f > 0) *f = FMath::Max(0., *f - DT);
		if (k.Uhr <= 0)
		{
			// Gas zum richtigen Zeitpunkt gibt einen Startschub
			if (b & GAS) k.Gehalten += DT; else k.Gehalten = 0; if (k.Uhr > -4 * HZ && k.Uhr < 0 && k.Uhr % HZ == 0) k.Ereignisse |= E_ZAEHL;
			if (k.Uhr == 0) { k.Ereignisse |= E_START; if (k.Gehalten > .25 && k.Gehalten < 1.05) { k.Schub = 1.1; k.Ereignisse |= E_SCHUB; } else if (k.Gehalten > 2.1) k.Gebremst = .8; k.Gehalten = 0; }
			return;
		}
		if (k.Weg0 > 0)
		{
			k.Weg0 -= DT; if (k.Weg0 > 0) return; double ds = k.Sicher - k.s; if (ds > T.Laenge / 2) ds -= T.Laenge; if (ds < -T.Laenge / 2) ds += T.Laenge; k.Weg += ds; k.s = k.Sicher; k.d = 0; T.Ort(k.s, 0, k.x, k.y, k.z, k.Gier);
			k.y += HebeH; k.Heben = HebeT; k.v = k.vy = k.kx = k.kz = k.Quer = k.Lenk = k.Gleit = k.Dreh = 0; k.Luft = true; k.Schutz = 2 + HebeT; return;
		}
		if (k.Heben > 0) { k.Heben = FMath::Max(0., k.Heben - DT); const double u = k.Heben / HebeT; k.y = T.Boden(k.s, 0) + T.Welle(k.s, 0, tw) + HebeH * u * u * (3 - 2 * u) + .05; return; }
		if (k.Rakete > 0)
		{
			// Silvesterrakete: zieht das Kart von allein die Strecke entlang
			k.Rakete -= DT; k.v = FMath::Min(50., k.v + 60 * DT); k.Schub = .3; k.Drift = 0; k.Ladung = 0; k.Dreher = 0; k.Luft = false; k.vy = 0; k.Trick = false; k.kx = k.kz = k.Gleit = 0; k.Quer *= .85; k.Lenk *= .85;
			const FPunkt Vorn = T.Punkt(k.s + 6); k.d += (Kl(Vorn.k * 60, -3, 3) - k.d) * .03; k.Weg += k.v * DT; k.s = Mod(k.s + k.v * DT, T.Laenge); double g, r; T.Ort(k.s, k.d, k.x, g, k.z, r); g = T.Boden(k.s, k.d); k.y = FMath::Max(g, k.y + (g + 1.2 - k.y) * .15); k.Gier += Winkel(r - k.Gier) * .2;
			if (k.Rakete <= 0) { k.Rakete = 0; k.Schutz = 1; k.Luft = true; k.v = 38; } const int32 R = FMath::FloorToInt32(k.Weg / T.Laenge); if (R > k.Hoechste) { k.Hoechste = R; k.Letzte = k.Uhr * DT - k.RundenStart; k.RundenStart = k.Uhr * DT; if (k.Beste <= 0 || k.Letzte < k.Beste) k.Beste = k.Letzte; k.Runde = R; k.Ereignisse |= E_RUNDE; } return;
		}
		if (Neu & ZURUECK) { Weg(k, .5); return; }

		const FPunkt Hier = T.Punkt(k.s); const bool Nass = T.Finde(T.Wasser, k.s) != nullptr, Neben = !k.Luft && !Nass && FMath::Abs(k.d) > Hier.hw + .4, Aus = k.Dreher > 0; k.ImGras = Neben;
		if (Aus) { st = 0; b &= ~(GAS | DRIFT); }
		k.Lenk += Kl(st - k.Lenk, -.09, .09);

		// Driften: Sprungtaste mit Lenkung einrasten lassen, halten lädt auf, loslassen gibt Schub
		if ((Neu & DRIFT) && !Aus)
		{
			if (k.Luft) { if (!k.Trick && k.y - T.Boden(k.s, k.d) - T.Welle(k.s, k.d, tw) > .5) k.Trick = true; }
			else { k.vy = 2.9; k.Luft = true; k.y += .02; k.Ereignisse |= E_HUEPF; }
		}
		if (k.Drift)
		{
			const bool Vorbei = k.v < (Neben && !(k.Schub > 0) ? 17 : 11) || Aus; const int32 Alt = k.StufeJetzt(W);
			if (!(b & DRIFT) || Vorbei) { if (!Vorbei && Alt) { k.Schub = FMath::Max(k.Schub, W.Schub[Alt - 1]); k.Ereignisse |= E_SCHUB; } k.Drift = 0; k.Ladung = 0; k.Gier -= k.Quer * .2; k.Quer *= .8; }
			else if (!k.Luft) { k.Ladung += DT * (1 + .45 * k.Lenk * k.Drift); if (k.StufeJetzt(W) > Alt) k.Ereignisse |= E_STUFE; }
		}
		else if ((b & DRIFT) && !k.Luft && FMath::Abs(st) > .25 && k.v > 14 && !Aus && k.Uhr > 6) k.Drift = st > 0 ? 1 : -1;

		// Tempo
		double vmax = W.Tempo * k.Faktor, a = W.Beschleunigung; if (k.Schub > 0) { vmax *= 1.36; a = 62; } else if (Neben) vmax *= .5; if (!k.Drift) vmax *= 1 - .07 * FMath::Abs(k.Lenk);
		if (k.Gebremst > 0) k.v *= .97;
		else if ((b & GAS) || k.Schub > 0) { if (k.v < vmax) k.v = FMath::Min(vmax, k.v + a * DT * (1 - .75 * FMath::Square(FMath::Max(0., k.v / vmax)))); }
		else if (!(b & BREMSE)) k.v -= Vz(k.v) * FMath::Min(FMath::Abs(k.v), 7 * DT);
		if ((b & BREMSE) && !(k.Schub > 0)) k.v = k.v > .5 ? k.v - 34 * DT : FMath::Max(-9., k.v - 12 * DT);
		if (k.v > vmax) k.v = FMath::Max(vmax, k.v - (Neben ? 45 : 17) * DT); if (Aus) k.v *= .965;

		// Lenken: Die Drehung folgt weich, damit nichts zuckt
		const double Griff = Kl(FMath::Abs(k.v) / 9, 0, 1) * (k.v < 0 ? -1 : 1), x = k.Lenk * k.Drift;
		double w = W.Drehung * (k.Drift ? k.Drift * (DriftBasis(k, T, W) + x * (x > 0 ? W.DriftRein : W.DriftRaus)) : k.Lenk * (Neben ? .85 : 1));
		if (!k.Drift) w *= 1 - .09 * Kl((k.v - 18) / 14, 0, 1); if (k.Luft) w *= .55; k.Dreh += (w - k.Dreh) * (Aus ? 1 : k.Drift ? .42 : .26); w = k.Dreh; k.Gier -= w * Griff * DT;
		if (Aus) { const double da = Winkel(FMath::Atan2(Hier.tx + Hier.tz * k.d * .03, Hier.tz - Hier.tx * k.d * .03) - k.Gier); if (FMath::Abs(da) < 1.3) k.Gier += Kl(da, -1.8 * DT, 1.8 * DT); }
		k.Quer += ((k.Drift ? k.Drift : k.Luft && (b & DRIFT) && FMath::Abs(st) > .25 && !k.Trick ? Vz(st) * .5 : 0) * W.DriftQuer - k.Quer) * .11;
		if (Nass && !k.Luft) { k.Gleit = k.Gleit * .945 + w * Griff * DT * .8; k.v -= (T.Welle(k.s + 1.5, k.d, tw) - T.Welle(k.s, k.d, tw)) / 1.5 * 11 * DT; } else if (k.Gleit != 0) k.Gleit = FMath::Abs(k.Gleit) < .002 ? 0 : k.Gleit * .8;

		const double r = k.Gier + k.Gleit; k.kx *= .92; k.kz *= .92; k.x += (FMath::Sin(r) * k.v + k.kx) * DT; k.z += (FMath::Cos(r) * k.v + k.kz) * DT;
		Nachfuehren(k, T, tw);
		auto Nah = [&](double s, double Weit) { return FMath::Abs(Mod(s - k.s + T.Laenge / 2, T.Laenge) - T.Laenge / 2) < Weit; };
		if (!k.Luft) for (const FStelle& p : T.Schub) if (Nah(p.s, p.len / 2) && FMath::Abs(k.d - p.d) < p.w) { if (k.Schub < .8) k.Ereignisse |= E_SCHUB; k.Schub = FMath::Max(k.Schub, 1.); }
		for (const FStelle& o : T.Hindernisse) if (Nah(o.s, 4) && k.y - o.y < 2) Stossen(k, o.x, o.z, o.r + KartR, 9);
		if (!k.Luft) for (const FStelle& o : T.Oel) if (Nah(o.s, 4) && FMath::Square(k.x - o.x) + FMath::Square(k.z - o.z) < FMath::Square(o.r + .3)) Schleudern(k, .9);

		// Runden: Es zählt nur, wer weiter ist als je zuvor. Hin und her über die Linie bringt nichts
		const int32 R = FMath::FloorToInt32(k.Weg / T.Laenge); if (R > k.Hoechste) { k.Hoechste = R; k.Letzte = k.Uhr * DT - k.RundenStart; k.RundenStart = k.Uhr * DT; if (k.Beste <= 0 || k.Letzte < k.Beste) k.Beste = k.Letzte; k.Runde = R; k.Ereignisse |= E_RUNDE; }
	}

	FEingabe Selbstfahrer(const FKart& k, const FStrecke& T, const FFahrwerte& W)
	{
		FEingabe E; E.Tasten = GAS; const double Vor = 7 + k.v * .42; double Seite = 0; for (const FStelle& o : T.Hindernisse) { const double q = Mod(o.s - k.s, T.Laenge); if (q < 45) Seite = o.d > 0 ? -4 : 4; } for (const FStelle& o : T.Oel) { const double q = Mod(o.s - k.s, T.Laenge); if (q < 45) Seite = o.d > 0 ? -4 : 4; }
		double x, y, z, r; T.Ort(k.s + Vor, Seite, x, y, z, r); const double Soll = FMath::Atan2(x - k.x, z - k.z), da = Winkel(Soll - k.Gier - k.Gleit); E.Lenkung = Kl(-da * 2.6, -1, 1);
		double c = 0; for (double u : { .3, .8, 1.3 }) c += T.Punkt(k.s + k.v * u).k / 3; const bool Kurve = FMath::Abs(c) > (k.Drift ? .0065 : .0105) && k.v > 20;
		if (Kurve && (k.Drift == 0 || Vz(c) == k.Drift)) { E.Tasten |= DRIFT; if (!k.Drift) E.Lenkung = Vz(c); else { const double b = DriftBasis(k, T, W), w = -da * 2.2 / W.Drehung * k.Drift - b * .15 + .0; E.Lenkung = k.Drift * Kl((w - b) / .4, -1, 1); } }
		return E;
	}
}
