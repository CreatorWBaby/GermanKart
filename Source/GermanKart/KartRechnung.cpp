#include "KartRechnung.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace GK
{
	static double Mod(double a, double n) { const double r = FMath::Fmod(a, n); return r < 0 ? r + n : r; }
	static double Kl(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
	static double Vz(double v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
	static double Winkel(double a) { return Mod(a + PI, 2 * PI) - PI; }
	constexpr double KartR = 1.15, HebeT = 1.1, HebeH = 4.2;

	double HammerUnten(const FStelle& h, double t) { const double c = Mod(t + h.Phase, HAMMER_T); return c < HAMMER_ZU ? 0 : c < HAMMER_UNTEN ? (c - HAMMER_ZU) / (HAMMER_UNTEN - HAMMER_ZU) : c < HAMMER_AUF ? 1 : 1 - (c - HAMMER_AUF) / (HAMMER_T - HAMMER_AUF); }
	double FelsTakt(const FStelle& f, double t) { return Mod(t + f.Phase, HAMMER_T); }
	double GeysirHoch(const FStelle& f, double t) { const double c = Mod(t + f.Phase, GEYSIR_T); return c < 1.4 ? 0 : c < 2.2 ? .12 * (c - 1.4) / .8 : c < 2.4 ? .12 + .88 * (c - 2.2) / .2 : c < 3.7 ? 1 : (GEYSIR_T - c) / .3; }
	bool HammerWarnt(const FStelle& h, double t) { const double c = Mod(t + h.Phase, HAMMER_T); return c > HAMMER_WARN && c < HAMMER_AUF; }
	double FassQuer(const FStelle& r, double t) { const double c = Mod(t + r.Phase, r.Takt) / r.Takt; return r.Weite * (r.Pendel ? FMath::Sin(c * 2 * PI) : c < .5 ? 4 * c - 1 : 3 - 4 * c); }
	double RolleHoch(const FStelle& r, double t) { return r.Pendel ? PENDEL_HOCH - FMath::Sqrt(FMath::Square(PENDEL_LANG) - FMath::Square(FassQuer(r, t))) : 1.5; }
	double ZugSpitze(const FStelle& z, double t) { return ZUG_VON + (Mod(t + z.Phase, z.v > 0 ? z.Takt : ZUG_T) - ZUG_WARN) * (z.v > 0 ? z.v : ZUG_V); } // eigenes Tempo zum Beispiel für die Schnuckenherde

	const TArray<FAutoart>& Autoarten()
	{
		static const TArray<FAutoart> L = { { TEXT("taxi"), 2.5, 1.2, 2, 11 }, { TEXT("rot"), 2.5, 1.2, 1.9, 12 }, { TEXT("blau"), 2.5, 1.2, 1.9, 11.5 }, { TEXT("mint"), 2.5, 1.2, 1.9, 11 }, { TEXT("kombi"), 2.6, 1.2, 2.1, 11.5 }, { TEXT("gruen"), 2.6, 1.2, 2.1, 11 }, { TEXT("post"), 3, 1.3, 2.7, 10.5 }, { TEXT("baecker"), 3, 1.3, 2.7, 10 },
			{ TEXT("bus"), 5.6, 1.5, 3.4, 9 }, { TEXT("gelbbus"), 5.6, 1.5, 3.4, 9 }, { TEXT("laster"), 4.5, 1.4, 3.3, 9.5 }, { TEXT("laster2"), 4.5, 1.4, 3.3, 9.5 }, { TEXT("fass"), 4.5, 1.4, 2.9, 9 }, { TEXT("streu"), 4.9, 1.7, 3.1, 8.5 }, { TEXT("trecker"), 4.1, 1.35, 3.2, 7.5 }, { TEXT("trecker2"), 4.1, 1.35, 3.2, 7.5 } };
		return L;
	}
	// Verkehr nur dort, wo freie Straße ist: nicht am Start, auf Schanzen, im Wasser, auf Eis, in Sälen, an Zügen und Hämmern
	void FStrecke::VerkehrPlanen(const FString& Name)
	{
		static const TMap<FString, TArray<int32>> Wer = { { TEXT("Hafen"), { 10, 6, 11, 4, 1 } }, { TEXT("Reeperbahn"), { 0, 1, 8, 3, 0, 6 } }, { TEXT("Spree"), { 9, 0, 2, 6, 5 } }, { TEXT("Alex"), { 0, 9, 3, 7, 1 } }, { TEXT("Schloss"), { 14, 8, 4, 3 } }, { TEXT("Volksfest"), { 12, 0, 7, 2, 12 } }, { TEXT("Zugspitze"), { 13, 4, 15, 3 } }, { TEXT("Dom"), { 0, 8, 1, 7, 6 } }, { TEXT("Zollverein"), { 10, 6, 11, 5 } }, { TEXT("Drachenfels"), { 15, 4, 8, 3 } }, { TEXT("Heidelberg"), { 0, 7, 3, 6, 1 } }, { TEXT("Titisee"), { 14, 4, 10, 3 } }, { TEXT("Fernsehturm"), { 0, 8, 1, 7, 2 } }, { TEXT("Skyline"), { 0, 8, 1, 6, 3, 7 } }, { TEXT("Saalburg"), { 15, 4, 14, 2 } }, { TEXT("Wilhelmshoehe"), { 9, 4, 5, 3 } }, { TEXT("Dresden"), { 9, 0, 7, 5, 6 } }, { TEXT("Bastei"), { 15, 14, 4, 3 } }, { TEXT("Denkmal"), { 0, 9, 8, 2 } }, { TEXT("Pilsum"), { 10, 4, 14, 6, 3 } }, { TEXT("Heide"), { 14, 15, 4, 10 } }, { TEXT("Harz"), { 10, 9, 4, 15, 6 } }, { TEXT("Sylt"), { 2, 4, 9, 7, 6 } }, { TEXT("Luebeck"), { 13, 7, 0, 6, 4 } }, { TEXT("Kiel"), { 9, 1, 5, 10, 6 } } };
		Verkehr.Reset(); const TArray<int32>* L = Wer.Find(Name); if (!L) return; int32 Nr = 0;
		for (int32 Seite : { 1, -1 })
		{
			TArray<bool> Zu; Zu.Init(false, N); auto Sperre = [&](double a, double b) { for (double s = a; s <= b; s += Schritt * .5) Zu[FMath::FloorToInt32(Mod(s, Laenge) / Schritt) % N] = true; };
			Sperre(Laenge - 50, Laenge + 75); for (const FAbschnitt& a : Wasser) Sperre(a.s - 12, a.s + a.len + 12); for (const FAbschnitt& a : Eis) Sperre(a.s - 10, a.s + a.len + 10); for (const FAbschnitt& a : Tunnel) Sperre(a.s - 8, a.s + a.len + 8);
			for (const FStelle& o : Haemmer) Sperre(o.s - 20, o.s + 20); for (const FStelle& o : Inseln) Sperre(o.s - o.r - 45, o.s + o.r + 45); for (const FStelle& o : Baender) Sperre(o.s - 10, o.s + o.len + 10); for (const FStelle& o : Rollen) Sperre(o.s - 12, o.s + 12); for (const FStelle& o : Raeder) Sperre(o.s - 12, o.s + 12); for (const FStelle& o : Felsen) Sperre(o.s - 12, o.s + 12); for (const FStelle& o : Geysire) Sperre(o.s - 10, o.s + 25); for (const FStelle& o : Zuege) Sperre(o.s - 25, o.s + 25); for (const FStelle& o : Schanzen) Sperre(o.s - 14, o.s + o.len + 45); if (bKran) Sperre(Kran.s0 - 70, Kran.s1 + 25);
			for (const FAbkuerzung& a : Kurz) { Sperre(a.s0 - 20, a.s0 + 15); Sperre(a.s1 - 15, a.s1 + 20); } for (const FStelle& o : Hindernisse) if (FMath::Abs(o.d - Seite * Punkt(o.s).hw * .5) < 4.2) Sperre(o.s - 12, o.s + 12); for (int32 i = 0; i < N; i++) if (Hw[i] < 9.5 || (Name == TEXT("Hafen") && Y[i] > 1)) Zu[i] = true; // auf den Containern fährt kein Verkehr
			for (int32 i = 0; i < N; )
			{
				if (Zu[i]) { i++; continue; } int32 j = i; while (j < N && !Zu[j]) j++; const double a = i * Schritt, l = (j - i) * Schritt; i = j; if (l < 90) continue; const int32 n = FMath::Max(1, FMath::RoundToInt32(l / 120)); const double v = Seite > 0 ? 10 : 8.5;
				for (int32 m = 0; m < n; m++) { FAuto q; q.Art = (*L)[Nr++ % L->Num()]; const FAutoart& A = Autoarten()[q.Art]; q.s0 = a; q.len = l; q.v = v; q.Seite = Seite; q.Phase = l * m / n + a * .37; q.Halb = A.Halb; q.Breit = A.Breit; q.Hoch = A.Hoch; Verkehr.Add(q); }
			}
		}
	}
	double FStrecke::AutoOrt(const FAuto& a, double t, double* Gross) const { const double u = Mod(t * a.v + a.Phase, a.len); if (Gross) *Gross = FMath::Clamp(FMath::Min(u, a.len - u) / 7, 0., 1.); return Mod(a.s0 + (a.Seite > 0 ? u : a.len - u), Laenge); }
	void FStrecke::Weiten()
	{
		Schritt *= WEIT; Laenge *= WEIT; Rand *= WEIT; if (Fassung < 100) Fassung += 100; // neue Länge, neue Bestzeiten
		for (TArray<double>* a : { &X, &Z, &Hw }) for (double& v : *a) v *= WEIT;
		for (TArray<double>* a : { &K, &Quer }) for (double& v : *a) v /= WEIT;
		for (TArray<FStelle>* a : { &Schanzen, &Schub, &Hindernisse, &Oel, &Kisten, &Rollen, &Haemmer, &Zuege, &Baender, &Raeder, &Felsen, &Geysire, &Inseln, &Grate }) for (FStelle& q : *a) { for (double* v : { &q.s, &q.d, &q.x, &q.z, &q.len, &q.w, &q.r, &q.Weite }) *v *= WEIT; if (q.von > -99) q.von *= WEIT; if (q.bis < 99) q.bis *= WEIT; }
		for (TArray<FAbschnitt>* a : { &Wasser, &Tunnel, &Eis, &Belag }) for (FAbschnitt& q : *a) { q.s *= WEIT; q.len *= WEIT; }
		if (bKran) for (double* v : { &Kran.s0, &Kran.s1, &Kran.Mitte, &Kran.Griff }) *v *= WEIT;
		for (FAbkuerzung& a : Kurz) for (double* v : { &a.s0, &a.s1, &a.d0, &a.d1, &a.x1, &a.z1, &a.Dauer }) *v *= WEIT;
	}

	bool FStrecke::Laden(const FString& Datei)
	{
		FString Text; if (!FFileHelper::LoadFileToString(Text, *Datei)) return false;
		TSharedPtr<FJsonObject> J; if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), J) || !J.IsValid()) return false;
		auto Reihe = [&](const TCHAR* Name, TArray<double>& Ziel) { Ziel.Reset(); for (const TSharedPtr<FJsonValue>& v : J->GetArrayField(Name)) Ziel.Add(v->AsNumber()); };
		N = (int32)J->GetNumberField(TEXT("n")); Schritt = J->GetNumberField(TEXT("step")); Laenge = J->GetNumberField(TEXT("len")); Rand = J->GetNumberField(TEXT("shoulder"));
		Reihe(TEXT("x"), X); Reihe(TEXT("y"), Y); Reihe(TEXT("z"), Z); Reihe(TEXT("hw"), Hw); Reihe(TEXT("tx"), Tx); Reihe(TEXT("tz"), Tz); Reihe(TEXT("k"), K); Quer.Reset(); if (J->HasField(TEXT("q"))) Reihe(TEXT("q"), Quer); if (Quer.Num() != N) Quer.Init(0, N);
		auto Zahl = [](const TSharedPtr<FJsonObject>& o, const TCHAR* n, double Sonst) { double v; return o->TryGetNumberField(n, v) ? v : Sonst; };
		auto Stellen = [&](const TCHAR* Name, TArray<FStelle>& Ziel)
		{
			Ziel.Reset(); const TArray<TSharedPtr<FJsonValue>>* Da; if (!J->TryGetArrayField(Name, Da)) return; for (const TSharedPtr<FJsonValue>& v : *Da) { const TSharedPtr<FJsonObject> o = v->AsObject(); FStelle q; q.v = Zahl(o, TEXT("v"), 0); q.Takt = Zahl(o, TEXT("period"), 1); q.Phase = Zahl(o, TEXT("phase"), 0); q.Seite = Zahl(o, TEXT("side"), 0); q.Weite = Zahl(o, TEXT("amp"), 0); q.s = Zahl(o, TEXT("s"), 0); q.d = Zahl(o, TEXT("d"), 0); q.x = Zahl(o, TEXT("x"), 0); q.y = Zahl(o, TEXT("y"), 0); q.z = Zahl(o, TEXT("z"), 0); q.len = Zahl(o, TEXT("len"), 0); q.w = Zahl(o, TEXT("w"), 0); q.r = Zahl(o, TEXT("r"), 0); q.h = Zahl(o, TEXT("h"), 0); q.von = Zahl(o, TEXT("from"), -99); q.bis = Zahl(o, TEXT("to"), 99); q.Finale = Zahl(o, TEXT("finale"), 0) > 0; q.Pendel = Zahl(o, TEXT("pendel"), 0) > 0; q.Vorher = Zahl(o, TEXT("vorher"), 0) > 0; Ziel.Add(q); }
		};
		auto Strecken = [&](const TCHAR* Name, TArray<FAbschnitt>& Ziel) { Ziel.Reset(); const TArray<TSharedPtr<FJsonValue>>* Da; if (!J->TryGetArrayField(Name, Da)) return; for (const TSharedPtr<FJsonValue>& v : *Da) { const TSharedPtr<FJsonObject> o = v->AsObject(); Ziel.Add({ Zahl(o, TEXT("s"), 0), Zahl(o, TEXT("len"), 0), Zahl(o, TEXT("h"), 0), Zahl(o, TEXT("under"), 0) > 0 }); FString Art; if (o->TryGetStringField(TEXT("art"), Art)) Ziel.Last().Art = Art == TEXT("erde") || Art == TEXT("laub") || Art == TEXT("wiese") || Art == TEXT("deich") ? 1 : Art == TEXT("schotter") || Art == TEXT("kies") || Art == TEXT("kohle") ? 2 : Art == TEXT("schnee") ? 3 : Art == TEXT("sand") || Art == TEXT("strand") ? 4 : 0; } };
		Stellen(TEXT("ramps"), Schanzen); Stellen(TEXT("pads"), Schub); Stellen(TEXT("stacks"), Hindernisse); Stellen(TEXT("oil"), Oel); Stellen(TEXT("boxes"), Kisten); Strecken(TEXT("waters"), Wasser); Strecken(TEXT("tunnels"), Tunnel);
		Stellen(TEXT("rollers"), Rollen); Stellen(TEXT("presses"), Haemmer); Stellen(TEXT("trains"), Zuege); Stellen(TEXT("belts"), Baender); Stellen(TEXT("gears"), Raeder); Stellen(TEXT("felsen"), Felsen); Stellen(TEXT("geysire"), Geysire); Stellen(TEXT("inseln"), Inseln); Stellen(TEXT("grate"), Grate); Strecken(TEXT("eis"), Eis); Strecken(TEXT("belag"), Belag); for (FStelle& h : Haemmer) h.w = 3.2;
		J->TryGetStringField(TEXT("ort"), Titel); J->TryGetStringField(TEXT("land"), Land); J->TryGetStringField(TEXT("tip"), Hinweis); J->TryGetBoolField(TEXT("nacht"), bNacht); J->TryGetBoolField(TEXT("schnee"), bSchnee); Pegel = Zahl(J, TEXT("pegel"), -1e6); Runden = FMath::Clamp((int32)Zahl(J, TEXT("runden"), 3), 1, 9); Fassung = (int32)Zahl(J, TEXT("fassung"), 1); if (Runden > 3) Runden = FMath::Max(3, FMath::RoundToInt(Runden / WEIT)); // längere Runden, dafür eine weniger
		const TSharedPtr<FJsonObject>* L; bKran = J->TryGetObjectField(TEXT("gap"), L); if (bKran) Kran = { Zahl(*L, TEXT("s0"), 0), Zahl(*L, TEXT("s1"), 0), Zahl(*L, TEXT("split"), 0), Zahl(*L, TEXT("grab"), 0) };
		Kurz.Reset(); const TArray<TSharedPtr<FJsonValue>>* Ab; if (J->TryGetArrayField(TEXT("abk"), Ab)) for (const TSharedPtr<FJsonValue>& v : *Ab) { const TSharedPtr<FJsonObject> o = v->AsObject(); FAbkuerzung a; a.s0 = Zahl(o, TEXT("s0"), 0); a.s1 = Zahl(o, TEXT("s1"), 0); a.d0 = Zahl(o, TEXT("d0"), 0); a.d1 = Zahl(o, TEXT("d1"), 0); a.x1 = Zahl(o, TEXT("x1"), 0); a.y1 = Zahl(o, TEXT("y1"), 0); a.z1 = Zahl(o, TEXT("z1"), 0); a.Dauer = Zahl(o, TEXT("dauer"), 1); a.Hoch = Zahl(o, TEXT("hoch"), 4); o->TryGetBoolField(TEXT("finale"), a.Finale); Kurz.Add(a); }
		Weiten();
		// Arena: drei Ringe aus Lebkuchenherzen, gegeneinander versetzt
		Herzen.Reset(); if ((bArena = Datei.Contains(TEXT("Kirmes"))))
		{
			Innen = 22 * WEIT; Aussen = 85 * WEIT; static const double Ring[3] = { 19 * WEIT, 0, -19 * WEIT }; static const int32 Zahlen[3] = { 10, 14, 18 };
			for (int32 j = 0; j < 3; j++) for (int32 i = 0; i < Zahlen[j]; i++) { FStelle q; double r; q.s = (i + .25 + j * .5) / Zahlen[j] * Laenge; q.d = Ring[j]; this->Ort(q.s, q.d, q.x, q.y, q.z, r); Herzen.Add(q); }
		}
		MuenzenLegen(); if (!bArena) VerkehrPlanen(FPaths::GetBaseFilename(Datei));
		return N > 3 && X.Num() == N && Y.Num() == N && Z.Num() == N && Hw.Num() == N && Tx.Num() == N && Tz.Num() == N && K.Num() == N;
	}
	FPunkt FStrecke::Punkt(double s) const
	{
		const double u = Mod(s, Laenge) / Schritt; const int32 i = FMath::FloorToInt32(u) % N, j = (i + 1) % N; const double f = u - FMath::FloorToDouble(u);
		FPunkt p; p.tx = Tx[i] + (Tx[j] - Tx[i]) * f; p.tz = Tz[i] + (Tz[j] - Tz[i]) * f; const double l = FMath::Sqrt(p.tx * p.tx + p.tz * p.tz); p.tx /= l; p.tz /= l;
		p.x = X[i] + (X[j] - X[i]) * f; p.y = Y[i] + (Y[j] - Y[i]) * f; p.z = Z[i] + (Z[j] - Z[i]) * f; p.hw = Hw[i] + (Hw[j] - Hw[i]) * f; p.k = K[i]; p.q = Quer[i] + (Quer[j] - Quer[i]) * f; return p;
	}
	void FStrecke::Ort(double s, double d, double& x, double& y, double& z, double& Richtung) const { const FPunkt p = Punkt(s); x = p.x - p.tz * d; y = p.y + Hang(p, d); z = p.z + p.tx * d; Richtung = FMath::Atan2(p.tx, p.tz); }
	void FStrecke::Suche(double x, double z, double sAlt, double& s, double& d, FPunkt& p) const
	{
		int32 i = FMath::RoundToInt32(Mod(sAlt, Laenge) / Schritt) % N; auto D = [&](int32 j) { return FMath::Square(X[j] - x) + FMath::Square(Z[j] - z); }; double Best = D(i);
		for (int32 c = 0; c < 60; c++) { const int32 a = (i + 1) % N, b = (i + N - 1) % N; const double da = D(a), db = D(b); if (da < Best && da <= db) { Best = da; i = a; } else if (db < Best) { Best = db; i = b; } else break; }
		const double L = (x - X[i]) * Tx[i] + (z - Z[i]) * Tz[i], d0 = (x - X[i]) * -Tz[i] + (z - Z[i]) * Tx[i];
		const double q = i * Schritt + Kl(L / FMath::Max(.3, 1 - K[i] * d0), -Schritt * .75, Schritt * .75); p = Punkt(q); s = Mod(q, Laenge); d = (x - p.x) * -p.tz + (z - p.z) * p.tx;
	}
	// Verteilt die Münzen in Fünfergruppen: gerade Reihe links oder rechts, schräg über die Straße oder im Bogen. Wo Hindernisse, Schanzen oder Löcher sind, bleibt es frei
	void FStrecke::MuenzenLegen()
	{
		Muenzen.Reset(); const double Takt = bArena ? Laenge / 8 : 88; auto Ab = [&](double a, double b) { const double u = Mod(a - b, Laenge); return FMath::Min(u, Laenge - u); };
		for (int32 g = 0; (g + 1) * Takt < Laenge + 1; g++)
		{
			const double s0 = 46 + g * Takt; TArray<FStelle> L; bool Frei = true; for (int32 i = 0; i < 5 && Frei; i++)
			{
				FStelle q; q.s = Mod(s0 + i * 4.6, Laenge); const double hw = Punkt(q.s).hw, u = i / 4.; q.d = hw * (g % 4 == 0 ? .5 : g % 4 == 1 ? -.45 + .9 * u : g % 4 == 2 ? -.5 : -.1 + .6 * FMath::Sin(u * PI)); if (bArena) q.d = -9.5 + 19 * (g % 2);
				Frei = !Luecke(q.s) && !Luecke(Mod(q.s + 12, Laenge)); for (const FStelle& r : Schanzen) Frei &= Mod(q.s - r.s + 6, Laenge) > r.len + 32; for (const FStelle& r : Kisten) Frei &= Ab(q.s, r.s) > 6; { double Hb; if (const FStelle* g2 = Grat(q.s, Hb)) Frei &= FMath::Abs(q.d - g2->d) > Hb + 2.2; } for (const FStelle& r : Inseln) Frei &= FMath::Square(q.s - r.s) + FMath::Square(q.d - r.d) > FMath::Square(r.r + 2.5); for (const TArray<FStelle>* A : { &Hindernisse, &Oel }) for (const FStelle& r : *A) Frei &= Ab(q.s, r.s) > 5 || FMath::Abs(r.d - q.d) > 3.4;
				for (const TArray<FStelle>* A : { &Haemmer, &Zuege, &Raeder, &Geysire }) for (const FStelle& r : *A) Frei &= Ab(q.s, r.s) > 9; double w; Ort(q.s, q.d, q.x, q.y, q.z, w); L.Add(q);
			}
			if (Frei) Muenzen.Append(L);
		}
	}
	double FStrecke::Boden(double s, double d) const { const FPunkt p = Punkt(s); double h = p.y + Hang(p, d); for (const FStelle& r : Schanzen) { const double q = Mod(s - r.s, Laenge); if (q < r.len && d > r.von && d < r.bis) h += r.h * (q / r.len); } return h; }
	const FStelle* FStrecke::Grat(double s, double& Halb) const
	{
		for (const FStelle& g : Grate) { const double u = Mod(s - g.s, Laenge); if (u > g.len) continue; const double n = 1 - Kl(FMath::Min(u, g.len - u) / (9 * WEIT), 0, 1); Halb = g.w * FMath::Sqrt(1 - n * n); return &g; } return nullptr;
	}
	double FStrecke::Gasse(double s, double d, double Platz, double Seite) const { double Hb; const FStelle* g = Grat(s, Hb); if (!g) return d; const bool Rechts = Seite != 0 ? Seite > 0 : d > g->d; return Rechts ? FMath::Max(d, g->d + Hb + Platz) : FMath::Min(d, g->d - Hb - Platz); }
	const FAbschnitt* FStrecke::Finde(const TArray<FAbschnitt>& L, double s) const { for (const FAbschnitt& a : L) if (Mod(s - a.s, Laenge) < a.len) return &a; return nullptr; }
	bool FStrecke::Luecke(double s) const { return bKran && Mod(s - Kran.s0, Laenge) < Kran.s1 - Kran.s0; }
	const FAbschnitt* FStrecke::Schwimmt(double s) const { const FAbschnitt* a = Finde(Wasser, s); return a && !a->Unter ? a : nullptr; }
	const FAbschnitt* FStrecke::Taucht(double s) const { const FAbschnitt* a = Finde(Wasser, s); return a && a->Unter ? a : nullptr; }
	double FStrecke::Welle(double s, double d, double t) const
	{
		const FAbschnitt* a = Schwimmt(s); if (!a) return 0; const double u = Mod(s - a->s, Laenge);
		const double h = .55 * FMath::Sin(u * .27 - t * 2.1 + d * .09) + .22 * FMath::Sin(u * .61 + d * .33 - t * 2.9), r = Kl(FMath::Min(u, a->len - u) / 14, 0, 1);
		return FMath::Lerp(FMath::Max(h, 0.), h, r) * r; // am Ufer keine Wellentäler, sonst steckt das Kart im Asphalt
	}

	void Aufstellen(FKart& k, const FStrecke& T, double Hinten, double Seite)
	{
		k = FKart(); T.Ort(-Hinten, Seite, k.x, k.y, k.z, k.Gier); k.s = Mod(-Hinten, T.Laenge); k.d = Seite; k.Weg = -Hinten; k.Sicher = k.s; k.Uhr = -4 * HZ;
	}
	double Groesse(const FKart& k) { return k.Zettel > 0 && k.Zettel <= ZETTEL_AN ? 1 - .5 * FMath::SmoothStep(0., ZETTEL_DREH, ZETTEL_AN - k.Zettel) * FMath::SmoothStep(0., .5, k.Zettel) : 1; }
	void Schleudern(FKart& k, double Zeit) { if (k.Dreher > 0 || k.Schutz > 0 || k.Fest() || k.Rakete > 0 || k.Schirm > 0) return; k.Dreher = Zeit; k.Schutz = Zeit + .6; k.Drift = 0; k.Ladung = 0; k.Schub = 0; k.v *= .55; k.Ereignisse |= E_DREHER; }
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
		const bool Nass = T.Schwimmt(k.s) != nullptr, Loch = T.Luecke(k.s); if (Nass && !k.ImWasser && !k.Luft) k.Ereignisse |= E_PLATSCH; if (!k.Luft) k.ImWasser = Nass;
		const double g = T.Boden(k.s, k.d) + T.Welle(k.s, k.d, tw);
		if (!k.Luft) { if (Loch) { k.Luft = true; k.vy = Kl(k.vy, 0, 16) * WEIT * WEIT; } else if (g < k.y - .35) { k.Luft = true; k.vy = Kl(k.vy, 0, 16) * WEIT; } else { k.vy = (g - k.y) / DT; k.y = g; } }
		if (k.Luft)
		{
			k.vy -= (T.Taucht(k.s) ? 13 : 27) * DT; k.y += k.vy * DT;
			if (Loch) { if (k.y < p.y - 14) Weg(k, 1.1); }
			else if (k.y < g - 2.5 && T.bKran) Weg(k, 1.1); // gegen die Wand hinter der Lücke
			else if (k.y <= g) { k.y = g; k.Luft = false; k.Ereignisse |= E_LANDUNG; k.vy = 0; if (k.Trick) { k.Schub = FMath::Max(k.Schub, FMath::Max(.5, .8 * (1 + k.Sprung))); k.Trick = false; k.SchubArt = V_TRICK; k.Ereignisse |= E_SCHUB; } }
		}
		else if (FMath::Abs(k.d) < p.hw && !(T.bKran && Mod(k.s - T.Kran.s0 + 30, T.Laenge) < T.Kran.s1 - T.Kran.s0 + 34)) k.Sicher = k.s;
	}
	// Setzt das Kart an eine Stelle der Strecke, der Fortschritt zählt mit
	static void Setzen(FKart& k, const FStrecke& T, double s, double d, double y)
	{
		double ds = Mod(s, T.Laenge) - k.s; if (ds > T.Laenge / 2) ds -= T.Laenge; if (ds < -T.Laenge / 2) ds += T.Laenge; double yy, r; k.Weg += ds; k.s = Mod(s, T.Laenge); k.d = d; T.Ort(s, d, k.x, yy, k.z, r); k.y = y;
		k.Gier += Winkel(r - k.Gier) * .2; k.Quer *= .85; k.Lenk *= .85; k.kx = k.kz = k.Gleit = 0;
	}
	static void Kranfahrt(FKart& k, const FStrecke& T)
	{
		const FKranluecke& g = T.Kran; k.Kran += DT; const double u = FMath::Min(1., k.Kran / KRAN_T), e = u * u * (3 - 2 * u), s = k.KranS + (g.s1 + 7 - Mod(k.KranS - g.s0 + 50, T.Laenge) + 50 - g.s0) * e;
		Setzen(k, T, s, k.KranD, T.Punkt(s).y + FMath::Sin(PI * u) * 7.5); k.v = 9; if (u >= 1) { k.Kran = 0; k.v = 23; k.vy = 0; k.Luft = false; k.Schutz = FMath::Max(k.Schutz, .8); }
	}
	// Flug über eine Abkürzung: ein Bogen von der goldenen Schanze zur anderen Fahrbahn
	static void Abflug(FKart& k, const FStrecke& T)
	{
		const FAbkuerzung& a = T.Kurz[k.FlugNr]; const double alt = FMath::Min(1., k.Flug / a.Dauer); k.Flug += DT; const double u = FMath::Min(1., k.Flug / a.Dauer);
		k.x = k.fx + (a.x1 - k.fx) * u; k.z = k.fz + (a.z1 - k.fz) * u; k.y = k.fy + (a.y1 - k.fy) * u + FMath::Sin(PI * u) * a.Hoch; k.Gier += Winkel(FMath::Atan2(a.x1 - k.fx, a.z1 - k.fz) - k.Gier) * .25;
		k.Weg += Mod(a.s1 - k.FlugS, T.Laenge) * (u - alt); k.Quer *= .85; k.Lenk *= .85; k.kx = k.kz = k.Gleit = 0; k.Luft = true; k.vy = 8 * FMath::Cos(PI * u);
		if (u >= 1) { double x, y, z, r; T.Ort(a.s1, a.d1, x, y, z, r); k.Flug = 0; k.Luft = false; k.vy = 0; k.s = Mod(a.s1, T.Laenge); k.d = a.d1; k.y = a.y1; k.Gier = r; k.v = 26; k.Schub = FMath::Max(k.Schub, .5); k.Schutz = FMath::Max(k.Schutz, .8); k.Ereignisse |= E_LANDUNG; }
	}
	static void Treffer(FKart& k, double Zeit) { if (k.Schutz > 0 || k.Rakete > 0 || k.Fest()) return; if (k.Schirm > 0) return; k.Dreher = Zeit; k.Schutz = Zeit + 1.4; k.Drift = 0; k.Ladung = 0; k.Schub = 0; k.v *= .6; k.Ereignisse |= E_DREHER; }
	// Kran, Abkürzungen, rollende Fässer, Laufbänder, Züge und Hämmer
	static void Geraete(FKart& k, const FStrecke& T, double tw)
	{
		const double t = k.Uhr * DT; auto Ab = [&](double s) { return Mod(k.s - s + T.Laenge / 2, T.Laenge) - T.Laenge / 2; };
		if (T.bKran && !k.Luft && Mod(T.Kran.s0 - k.s, T.Laenge) < T.Kran.Griff && k.d < T.Kran.Mitte) { k.Kran = DT; k.KranS = k.s; k.KranD = k.d; k.Drift = 0; k.Ladung = 0; k.Dreher = 0; k.Schub = 0; k.Ereignisse |= E_KRAN; return; }
		if (!k.Luft) for (int32 i = 0; i < T.Kurz.Num(); i++) { const FAbkuerzung& a = T.Kurz[i]; if (FMath::Abs(Ab(a.s0)) < 3.5 && FMath::Abs(k.d - a.d0) < 3.6 && k.v > 8 && (a.Finale ? k.Finale : k.Schub > 0)) { k.Flug = DT; k.FlugNr = i; k.FlugS = k.s; k.fx = k.x; k.fy = k.y; k.fz = k.z; k.Drift = 0; k.Ladung = 0; k.Dreher = 0; k.Ereignisse |= E_FLUG; return; } }
		for (const FStelle& r : T.Rollen) if (FMath::Abs(Ab(r.s)) < 4 && (!r.Finale || k.Finale)) { double x, y, z, w; T.Ort(r.s, FassQuer(r, t), x, y, z, w); const double H = RolleHoch(r, t); if (k.y - y < H + .9 && k.y - y > H - 3.1 && FMath::Square(k.x - x) + FMath::Square(k.z - z) < FMath::Square(r.r + KartR)) { Stossen(k, x, z, r.r + KartR, 9); Treffer(k, .9); } }
		if (!k.Luft) for (const FStelle& g : T.Raeder) if (FMath::Abs(Ab(g.s)) < g.r + 2) { const double dx = k.x - g.x, dz = k.z - g.z; if (dx * dx + dz * dz < g.r * g.r) { k.x += dz * g.w * DT; k.z -= dx * g.w * DT; k.Gier += g.w * .7 * DT; } }
		if (!k.Luft) for (const FStelle& b : T.Baender) if (b.Da(k.Finale) && Mod(k.s - b.s, T.Laenge) < b.len && FMath::Abs(k.d - b.d) < b.w) { const FPunkt p = T.Punkt(k.s); k.x += p.tx * b.v * DT; k.z += p.tz * b.v * DT; break; }
		// Fontänen werfen das Kart in die Luft, Felsen treffen von oben und liegen danach kurz im Weg
		if (!k.Luft) for (const FStelle& g : T.Geysire) if (g.Da(k.Finale) && GeysirHoch(g, t) > .9 && FMath::Square(k.x - g.x) + FMath::Square(k.z - g.z) < FMath::Square(g.r + .8)) { k.vy = 11; k.Luft = true; k.y += .05; k.Drift = 0; k.Ladung = 0; k.Ereignisse |= E_PLATSCH; }
		for (const FStelle& f : T.Felsen) if (f.Da(k.Finale) && FMath::Abs(Ab(f.s)) < 6 && k.y - f.y < 4.2)
		{
			const double c = FelsTakt(f, t), q = FMath::Square(k.x - f.x) + FMath::Square(k.z - f.z); if (c < FELS_AUF - .05 || c > FELS_WEG - .25 || q >= FMath::Square(f.r + KartR)) continue;
			if (c < FELS_AUF + .1 && !(k.Rakete > 0)) { if (!(k.Platt > 0) && !(k.Schutz > 0)) { if (!(k.Schirm > 0)) { k.Platt = 2.2; k.Schutz = 3.2; k.v *= .15; k.Schub = 0; k.Drift = 0; k.Ladung = 0; k.Ereignisse |= E_PLATT; } } }
			else if (!(k.Platt > 0)) { Stossen(k, f.x, f.z, f.r + KartR, 8); Treffer(k, .7); }
		}
		for (const FStelle& z : T.Zuege)
		{
			const double q = Ab(z.s); if (FMath::Abs(q) >= ZUG_HALB + KartR) continue; const double f = ZugSpitze(z, t); if (k.d > f + 1 || k.d < f - ZUG_LEN - 1 || k.y - T.Punkt(z.s).y > 3.4) continue;
			const double e = q < 0 ? -1 : 1, Raus = ZUG_HALB + KartR - FMath::Abs(q); const FPunkt p = T.Punkt(k.s); Treffer(k, 1.1); k.x += p.tx * e * Raus; k.z += p.tz * e * Raus; k.kx = p.tx * e * 11 - p.tz * 5; k.kz = p.tz * e * 11 + p.tx * 5; if ((FMath::Sin(k.Gier) * p.tx + FMath::Cos(k.Gier) * p.tz) * k.v * e < 0) k.v *= .1;
		}
		// Verkehr: wer auffährt, dreht sich. Springen und Raketenwurst helfen darüber hinweg
		if (!(k.Rakete > 0)) for (const FAuto& a : T.Verkehr)
		{
			double g; const double s = T.AutoOrt(a, t, &g), q = Ab(s); if (g < .7 || FMath::Abs(q) > a.Halb + 3) continue; const double o = Kl(q, -(a.Halb - a.Breit), a.Halb - a.Breit), sq = s + o; double x, y, z, r; T.Ort(sq, T.AutoQuer(a, sq), x, y, z, r); if (k.y - y > a.Hoch * .8) continue;
			if (FMath::Square(k.x - x) + FMath::Square(k.z - z) < FMath::Square(a.Breit + KartR)) { const FPunkt p = T.Punkt(k.s); const bool Hart = FMath::Abs((FMath::Sin(k.Gier) * p.tx + FMath::Cos(k.Gier) * p.tz) * k.v - a.Seite * a.v) > 9 && FMath::Abs(q) > a.Halb * .8; Stossen(k, x, z, a.Breit + KartR, 9); if (Hart) Treffer(k, .9); }
		}
		for (const FStelle& h : T.Haemmer)
		{
			const double q = Ab(h.s); if (FMath::Abs(q) >= h.w + 1.4 || (h.Seite != 0 && k.d * h.Seite <= -.4) || HammerUnten(h, t) < .55) continue; const bool Drin = FMath::Abs(q) < h.w - .2;
			if (Drin && Mod(t + h.Phase, HAMMER_T) < HAMMER_UNTEN + .12) { if (!(k.Platt > 0) && !(k.Schutz > 0)) { if (!(k.Schirm > 0)) { k.Platt = 2.6; k.Schutz = 3.6; k.v *= .15; k.Schub = 0; k.Drift = 0; k.Ladung = 0; k.Ereignisse |= E_PLATT; } } }
			else if (!Drin && !(k.Platt > 0) && !(k.Schutz > 0))
			{
				// Zu: der Hammer ist eine Wand
				const double e = q < 0 ? -1 : 1, Raus = h.w + 1.4 - FMath::Abs(q); FPunkt p = T.Punkt(k.s); k.x += p.tx * e * Raus; k.z += p.tz * e * Raus; if ((FMath::Sin(k.Gier) * p.tx + FMath::Cos(k.Gier) * p.tz) * k.v * e < 0) { if (FMath::Abs(k.v) > 6) k.Ereignisse |= E_WAND; k.v *= -.25; k.Schub = 0; k.Drift = 0; k.Ladung = 0; }
				double s, d; T.Suche(k.x, k.z, k.s, s, d, p); k.Weg += Mod(s - k.s + T.Laenge / 2, T.Laenge) - T.Laenge / 2; k.s = s; k.d = d;
			}
		}
	}
	double DriftBasis(const FKart& k, const FStrecke& T, const FFahrwerte& W) { double c = 0; for (double u : { .05, .25, .45 }) c += T.Punkt(k.s + k.v * u).k / 3; return Kl(c * k.Drift * k.v / (W.Drehung * k.Wendig), W.DriftVon, W.DriftBis); }

	static void Runde(FKart& k, const FStrecke& T) { if (T.bArena) return; const int32 R = FMath::FloorToInt32(k.Weg / T.Laenge); if (R <= k.Hoechste) return; k.Hoechste = R; k.Letzte = k.Uhr * DT - k.RundenStart; k.RundenStart = k.Uhr * DT; if (k.Beste <= 0 || k.Letzte < k.Beste) k.Beste = k.Letzte; k.Runde = R; k.Ereignisse |= E_RUNDE; }
	// Lenkhilfe: Nur wenn das Kart gleich ins Gras fahren würde, lenkt sie sanft zurück, nie stärker, als man es selbst könnte. Schneller macht sie nicht
	static double Lenkhilfe(FKart& k, const FStrecke& T, const FFahrwerte& W, double w, const FPunkt& p)
	{
		const double fx = FMath::Sin(k.Gier + k.Gleit), fz = FMath::Cos(k.Gier + k.Gleit), Vor = fx * p.tx + fz * p.tz; if (Vor < .25) return w; // wer wendet, wird in Ruhe gelassen
		const double t = .6, Quer = k.v * (fz * p.tx - fx * p.tz); double Kr = 0; for (double u : { .1, .35, .6 }) Kr += T.Punkt(k.s + k.v * u * Vor).k / 3; double Rechts = FMath::Min(p.hw, T.Punkt(k.s + k.v * t).hw) - 1.6, Links = -Rechts; { double Hb; const double Vorne = k.s + k.v * t * Vor; if (const FStelle* g = T.Grat(Vorne, Hb)) { if (k.d > g->d) Links = g->d + Hb + 1.6; else Rechts = g->d - Hb - 1.6; } }
		if (T.bKran && !k.Luft && !(k.Schub > 0) && Mod(T.Kran.s0 - k.s, T.Laenge) < 43) Rechts = T.Kran.Mitte - 1.2; // vor der Lücke auf die Seite mit dem Kran
		const double Soll = k.v * Kr, Ziel = k.d + Quer * t + .5 * k.v * (w - Soll) * t * t; if (Ziel <= Rechts && Ziel >= Links) return w; const double Seite = Ziel > Rechts ? Rechts : Links;
		const double a = Kl(FMath::Max(FMath::Abs(Ziel - Seite), (k.d - Seite) * Vz(Seite - (Rechts + Links) / 2) * 2) / 1.8, 0, 1), Grenze = W.Drehung * k.Wendig * 1.3, Noetig = Soll + 2 * (Seite - k.d - Quer * t) / (FMath::Max(12., k.v) * t * t);
		k.Hilft = a; if (FMath::Abs(Noetig) > Grenze * 1.15 && k.v > 16) k.v -= 14 * a * DT; return w + (Kl(Noetig, -Grenze, Grenze) - w) * a;
	}
	double Wanken(const FKart& k) { return k.Gebremst > 0 ? FMath::Sin((1.5 - k.Gebremst) * 11.5) * 14 * FMath::Min(1., k.Gebremst * 1.5) : 0; }
	void Schritt(FKart& k, const FStrecke& T, const FFahrwerte& W, const FEingabe& E, double tw)
	{
		k.Uhr++; k.Ereignisse = 0; double st = Kl(E.Lenkung, -1, 1); uint8 b = E.Tasten; const uint8 Neu = b & ~k.Vorher; k.Vorher = b;
		for (double* f : { &k.Schub, &k.Dreher, &k.Schutz, &k.Gebremst, &k.Schirm, &k.Blitz, &k.Los, &k.Platt, &k.Zug, &k.Langsam, &k.Wirr, &k.KuckuckS, &k.ZettelS }) if (*f > 0) *f = FMath::Max(0., *f - DT);
		if (k.Kuckuck > DT) k.Kuckuck -= DT; // den Knall entscheidet das Rennen
		if (k.Zettel > 0) { const bool Fliegt = k.Zettel > ZETTEL_AN; k.Zettel = k.Rakete > 0 ? 0 : FMath::Max(0., k.Zettel - DT); if (Fliegt && k.Zettel <= ZETTEL_AN) { if (k.Schirm > 0) k.Zettel = 0; else if (k.Zettel > 0) { if (!k.Fest()) k.Dreher = ZETTEL_DREH; k.Schutz = FMath::Max(k.Schutz, 1.8); k.v *= .4; k.Schub = 0; k.Drift = 0; k.Ladung = 0; k.Ereignisse |= E_DREHER; } } }
		if (k.Raus > 0) return;
		if (k.Uhr <= 0)
		{
			// Gas zum richtigen Zeitpunkt gibt einen Startschub
			if ((b & GAS) && k.Uhr > -COUNTDOWN) k.Gehalten += DT; else k.Gehalten = 0; if (k.Uhr > -COUNTDOWN && k.Uhr < 0 && k.Uhr % HZ == 0) k.Ereignisse |= E_ZAEHL;
			if (k.Uhr == 0) { k.Ereignisse |= E_START; if (k.Gehalten > .25 && k.Gehalten < 1.05) { k.Schub = 1.1; k.SchubArt = V_START; k.Ereignisse |= E_SCHUB; } else if (k.Gehalten >= 1.05) { k.Gebremst = 1.5; k.Ereignisse |= E_AB; } /* zu lange Vollgas: der Motor säuft ab und muss neu anspringen */ k.Gehalten = 0; }
			return;
		}
		if (k.Weg0 > 0)
		{
			k.Weg0 -= DT; if (k.Weg0 > 0) return; double ds = k.Sicher - k.s; if (ds > T.Laenge / 2) ds -= T.Laenge; if (ds < -T.Laenge / 2) ds += T.Laenge; k.Weg += ds; k.s = k.Sicher; k.d = T.Gasse(k.s, 0, 3); T.Ort(k.s, k.d, k.x, k.y, k.z, k.Gier);
			k.y += HebeH; k.Heben = HebeT; k.v = k.vy = k.kx = k.kz = k.Quer = k.Lenk = k.Gleit = k.Dreh = 0; k.Luft = true; k.Schutz = 2 + HebeT; return;
		}
		if (k.Heben > 0) { k.Heben = FMath::Max(0., k.Heben - DT); const double u = k.Heben / HebeT; k.y = T.Boden(k.s, k.d) + T.Welle(k.s, k.d, tw) + HebeH * u * u * (3 - 2 * u) + .05; return; }
		if (k.Kran > 0 || k.Flug > 0) { if (k.Kran > 0) Kranfahrt(k, T); else Abflug(k, T); Runde(k, T); return; }
		if (k.Rakete > 0 && T.bArena) { k.Rakete = FMath::Max(0., k.Rakete - DT); k.Schub = .3; k.Dreher = k.Platt = 0; if (k.Rakete <= 0) k.Schutz = 1; } // auf dem Platz lenkt man die Rakete selbst
		else if (k.Rakete > 0)
		{
			// Silvesterrakete: zieht das Kart von allein die Strecke entlang
			k.Rakete -= DT; k.v = FMath::Min(50., k.v + 60 * DT); k.Schub = .3; k.Drift = 0; k.Ladung = 0; k.Dreher = 0; k.Luft = false; k.vy = 0; k.Trick = false; k.kx = k.kz = k.Gleit = 0; k.Quer *= .85; k.Lenk *= .85;
			const FPunkt Vorn = T.Punkt(k.s + 6); k.d += (T.Gasse(k.s + 26, T.Gasse(k.s, Kl(Vorn.k * 60, -3, 3), 3, 0), 3) - k.d) * .03; { double Hb; if (const FStelle* g2 = T.Grat(k.s, Hb)) { const double Ziel = T.Gasse(k.s, k.d, 1.8); k.d += (Ziel - k.d) * .3; } } k.Weg += k.v * DT; k.s = Mod(k.s + k.v * DT, T.Laenge); double g, r; T.Ort(k.s, k.d, k.x, g, k.z, r); g = T.Boden(k.s, k.d); k.y = FMath::Max(g, k.y + (g + 1.2 - k.y) * .15); k.Gier += Winkel(r - k.Gier) * .2;
			if (k.Rakete <= 0 && T.Luecke(k.s)) k.Rakete = DT; if (k.Rakete <= 0) { k.Rakete = 0; k.Schutz = 1; k.Luft = true; k.v = 38; } Runde(k, T); return;
		}
		if (Neu & ZURUECK) { Weg(k, .5); return; }

		const FPunkt Hier = T.Punkt(k.s); const bool Nass = T.Schwimmt(k.s) != nullptr, Glatt = !Nass && T.Finde(T.Eis, k.s) != nullptr, Neben = !k.Luft && !Nass && !T.bArena && FMath::Abs(k.d) > Hier.hw + .4, Aus = k.Dreher > 0; k.ImGras = Neben;
		if (Aus) { st = 0; b &= ~(GAS | DRIFT); }
		if (k.Wirr > 0) st = -st; // Umleitung: links und rechts sind vertauscht
		k.Lenk += Kl(st - k.Lenk, -.09, .09);

		// Driften: Sprungtaste mit Lenkung einrasten lassen, halten lädt auf, loslassen gibt Schub
		if ((Neu & DRIFT) && !Aus && !(k.Platt > 0))
		{
			if (k.Luft) { if (!k.Trick && k.y - T.Boden(k.s, k.d) - T.Welle(k.s, k.d, tw) > .5) k.Trick = true; }
			else { k.vy = 2.9; k.Luft = true; k.y += .02; k.Ereignisse |= E_HUEPF; }
		}
		if (k.Drift)
		{
			const bool Vorbei = k.v < (Neben && !(k.Schub > 0) ? 17 : 11) || Aus || k.Platt > 0; const int32 Alt = k.StufeJetzt(W);
			if (!(b & DRIFT) || Vorbei) { if (!Vorbei && Alt) { k.Schub = FMath::Max(k.Schub, W.Schub[Alt - 1]); k.SchubArt = Alt; k.Ereignisse |= E_SCHUB; } k.Drift = 0; k.Ladung = 0; k.Gier -= k.Quer * .2; k.Quer *= .8; }
			else if (!k.Luft) { k.Ladung += DT * k.Lade * (1 + .45 * k.Lenk * k.Drift); if (k.StufeJetzt(W) > Alt) k.Ereignisse |= E_STUFE; }
		}
		else if ((b & DRIFT) && !k.Luft && FMath::Abs(st) > .25 && k.v > 14 && !Aus && !(k.Platt > 0) && k.Uhr > 6) k.Drift = st > 0 ? 1 : -1;

		// Tempo
		double vmax = W.Tempo * k.Faktor * k.Endtempo, a = W.Beschleunigung * k.Anzug; if (k.Platt > 0) vmax *= .55; if (k.Langsam > 0) vmax *= .78; if (k.Zettel > 0 && k.Zettel <= ZETTEL_AN) vmax *= .6; if (k.Schirm > 0) { vmax *= 1.18; a *= 1.3; } if (k.Kuckuck > 0) vmax *= 1.07; if (k.Zug > 0) { vmax *= 1.25; a *= 1.8; } if (k.Schub > 0) { vmax *= 1.36; a = 62; } else if (Neben) vmax *= k.Gras; if (Nass && !k.Luft) { vmax *= 1 + .02 * k.Nass; a *= 1 + .1 * k.Nass; } else if (!k.Luft && !Neben && T.Grund(k.s)) { vmax *= 1 + .09 * (k.Gras - .55); a *= 1 + .5 * (k.Gras - .55); } /* Geländereifen ziehen auf losem Boden besser */ else if (Glatt) { vmax *= 1 + .012 * k.Eis; a *= 1 + .1 * k.Eis; } if (!k.Drift && FMath::Abs(Hier.q) < .1) vmax *= 1 - .07 * FMath::Abs(k.Lenk); if (!k.Luft) vmax *= 1 + .16 * FMath::Min(.4, FMath::Abs(Hier.q)); // Steilkurven tragen: kein Tempoverlust beim Lenken
		if (k.Gebremst > 0) k.v *= .9;
		else if ((b & GAS) || k.Schub > 0) { if (k.v < vmax) k.v = FMath::Min(vmax, k.v + a * DT * (1 - .75 * FMath::Square(FMath::Max(0., k.v / vmax)))); }
		else if (!(b & BREMSE)) k.v -= Vz(k.v) * FMath::Min(FMath::Abs(k.v), 7 * DT);
		if ((b & BREMSE) && !(k.Schub > 0)) k.v = k.v > .5 ? k.v - 34 * DT : FMath::Max(-9., k.v - 12 * DT);
		if (k.v > vmax) k.v = FMath::Max(vmax, k.v - (Neben ? 45 : 17) * DT); if (Aus) k.v *= .965;

		// Lenken: Die Drehung folgt weich, damit nichts zuckt
		const double Griff = Kl(FMath::Abs(k.v) / 9, 0, 1) * (k.v < 0 ? -1 : 1), x = k.Lenk * k.Drift;
		double w = W.Drehung * k.Wendig * (k.Drift ? k.Drift * (DriftBasis(k, T, W) + x * (x > 0 ? W.DriftRein : W.DriftRaus)) : k.Lenk * (Neben ? .85 : 1));
		k.Hilft = 0; if (k.Hilfe && !T.bArena && !Aus && k.v > 6) w = Lenkhilfe(k, T, W, w, Hier);
		if (!k.Drift) w *= 1 - .09 * Kl((k.v - 18) / 14, 0, 1); if (k.Luft) w *= .55; k.Dreh += (w - k.Dreh) * (Aus ? 1 : k.Drift ? .42 : .26); w = k.Dreh; k.Gier -= w * Griff * DT;
		if (Aus && !T.bArena) { const double da = Winkel(FMath::Atan2(Hier.tx + Hier.tz * k.d * .03, Hier.tz - Hier.tx * k.d * .03) - k.Gier); if (FMath::Abs(da) < 1.3) k.Gier += Kl(da, -1.8 * DT, 1.8 * DT); }
		k.Quer += ((k.Drift ? k.Drift : k.Luft && (b & DRIFT) && FMath::Abs(st) > .25 && !k.Trick ? Vz(st) * .5 : 0) * W.DriftQuer - k.Quer) * .11;
		if (Nass && !k.Luft) { k.Gleit = k.Gleit * (.945 - .008 * k.Nass) + w * Griff * DT * .8; k.v -= (T.Welle(k.s + 1.5, k.d, tw) - T.Welle(k.s, k.d, tw)) / 1.5 * 11 * DT; } else if (Glatt && !k.Luft) k.Gleit = k.Gleit * (.95 - .012 * k.Eis) + w * Griff * DT * .55; else if (!k.Luft && T.Grund(k.s)) k.Gleit = k.Gleit * .9 + w * Griff * DT * .2; else if (k.Gleit != 0) k.Gleit = FMath::Abs(k.Gleit) < .002 ? 0 : k.Gleit * .8;

		const double r = k.Gier + k.Gleit; k.kx *= .92; k.kz *= .92; k.x += (FMath::Sin(r) * k.v + k.kx) * DT; k.z += (FMath::Cos(r) * k.v + k.kz) * DT;
		Nachfuehren(k, T, tw);
		auto Nah = [&](double s, double Weit) { return FMath::Abs(Mod(s - k.s + T.Laenge / 2, T.Laenge) - T.Laenge / 2) < Weit; };
		if (!k.Luft) for (const FStelle& p : T.Schub) if (Nah(p.s, p.len / 2) && FMath::Abs(k.d - p.d) < p.w) { if (k.Schub < .8) { k.SchubArt = V_PAD; k.Ereignisse |= E_SCHUB; } k.Schub = FMath::Max(k.Schub, 1.); }
		for (const FStelle& o : T.Hindernisse) if (Nah(o.s, 4) && k.y - o.y < 2) Stossen(k, o.x, o.z, o.r + KartR, 9);
		// Verkehrsinsel: wie eine Leitplanke, man rutscht außen entlang
		for (const FStelle& o : T.Inseln) if (Nah(o.s, o.r + 6))
		{
			const double dx = k.x - o.x, dz = k.z - o.z, l = FMath::Sqrt(dx * dx + dz * dz), R = o.r + KartR; if (l >= R || l < 1e-6) continue; const double nx = dx / l, nz = dz / l, fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier), Hieb = -(fx * nx + fz * nz) * (k.v < 0 ? -1 : 1);
			k.x += nx * (R - l); k.z += nz * (R - l); if (Hieb <= 0) continue; if (Hieb * FMath::Abs(k.v) > 25) Schleudern(k, .8); k.v *= 1 - Kl(Hieb * .4, .008, .4); double Ziel = FMath::Atan2(-nz, nx); if (FMath::Sin(Ziel) * fx + FMath::Cos(Ziel) * fz < 0) Ziel += PI; k.Gier += Winkel(Ziel - k.Gier) * .12;
			if (Hieb > .35) { k.kx = nx * 6; k.kz = nz * 6; k.Ereignisse |= E_WAND; }
		}
		// Trennwand einer Abzweigung: man rutscht daran entlang, vorn schiebt der runde Prellbock zur Seite
		{
			double Hb; if (const FStelle* g = T.Grat(k.s, Hb))
			{
				const double e = k.d > g->d ? 1 : -1, Raus = Hb + KartR - (k.d - g->d) * e;
				if (Raus > 0)
				{
					const FPunkt p = T.Punkt(k.s); const double nx = -p.tz * e, nz = p.tx * e, fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier), Hieb = -(fx * nx + fz * nz) * (k.v < 0 ? -1 : 1), Weit = FMath::Min(Raus, 14 * DT + FMath::Abs(k.v) * DT); k.x += nx * Weit; k.z += nz * Weit; k.d += e * Weit;
					if (Raus > .9 && k.v > 0) k.v *= .93; // mitten auf den Prellbock
					if (Hieb > 0) { if (Hieb * FMath::Abs(k.v) > 25) Schleudern(k, .8); k.v *= 1 - Kl(Hieb * .4, .008, .4); double Ziel = FMath::Atan2(p.tx, p.tz); if (FMath::Sin(Ziel) * fx + FMath::Cos(Ziel) * fz < 0) Ziel += PI; k.Gier += Winkel(Ziel - k.Gier) * .12; if (Hieb > .35) { k.kx = nx * 6; k.kz = nz * 6; k.Ereignisse |= E_WAND; } }
				}
			}
		}
		if (!k.Luft) for (const FStelle& o : T.Oel) if (Nah(o.s, 4) && FMath::Square(k.x - o.x) + FMath::Square(k.z - o.z) < FMath::Square(o.r + .3)) Schleudern(k, .9);

		Geraete(k, T, tw);

		// Runden: Es zählt nur, wer weiter ist als je zuvor. Hin und her über die Linie bringt nichts
		Runde(k, T);
	}

	FEingabe Selbstfahrer(const FKart& k, const FStrecke& T, const FFahrwerte& W)
	{
		FEingabe E; E.Tasten = GAS; const double Vor = 7 + k.v * .42; double Seite = 0; for (const FStelle& o : T.Inseln) if (Mod(o.s - k.s + o.r, T.Laenge) < 60 + o.r) Seite = o.d + (k.d < o.d ? -1 : 1) * (o.r + 6); for (const FStelle& o : T.Hindernisse) { const double q = Mod(o.s - k.s, T.Laenge); if (q < 45) Seite = o.d > 0 ? -4 : 4; } for (const FStelle& o : T.Oel) { const double q = Mod(o.s - k.s, T.Laenge); if (q < 45) Seite = o.d > 0 ? -4 : 4; }
		// Abzweigung: der Selbstfahrer nimmt links, mit -GKWeg=1 rechts
		{ static int32 Weg = -2; if (Weg == -2) { Weg = -1; FParse::Value(FCommandLine::Get(), TEXT("GKWeg="), Weg); } double Hb; for (const FStelle& g : T.Grate) { const double q = Mod(g.s - k.s, T.Laenge), u = Mod(k.s - g.s, T.Laenge); if (q < 70 || u < g.len) { const double e = u < g.len ? (k.d > g.d ? 1 : -1) : Weg == 1 ? 1 : -1, hw = T.Punkt(k.s + Vor).hw; if (!T.Grat(k.s + Vor, Hb)) Hb = g.w; Seite = e > 0 ? (g.d + Hb + hw) / 2 : (g.d - Hb - hw) / 2; } } }
		double x, y, z, r; T.Ort(k.s + Vor, Seite, x, y, z, r); const double Soll = FMath::Atan2(x - k.x, z - k.z), da = Winkel(Soll - k.Gier - k.Gleit); E.Lenkung = Kl(-da * 2.6, -1, 1);
		double c = 0; for (double u : { .3, .8, 1.3 }) c += T.Punkt(k.s + k.v * u).k / 3; const bool Kurve = FMath::Abs(c) > (k.Drift ? .0065 : .0105) && k.v > 20;
		if (Kurve && (k.Drift == 0 || Vz(c) == k.Drift)) { E.Tasten |= DRIFT; if (!k.Drift) E.Lenkung = Vz(c); else { const double b = DriftBasis(k, T, W), w = -da * 2.2 / (W.Drehung * k.Wendig) * k.Drift - b * .15 + .0; E.Lenkung = k.Drift * Kl((w - b) / .4, -1, 1); } }
		return E;
	}
}
