#include "Fuhrpark.h"

namespace GK
{
	const TArray<FFahrer>& AlleFahrer()
	{
		static const TArray<FFahrer> L = {
			{ TEXT("Bruno Brot"), TEXT("Bäcker"), 0xf7b32b }, { TEXT("Ronja Ruß"), TEXT("Schornsteinfegerin"), 0x3b3f4c }, { TEXT("Kalle Kohle"), TEXT("Bergmann"), 0x7a5238 }, { TEXT("Frieda Flut"), TEXT("Fischerin"), 0xffd400 },
			{ TEXT("Florian Funke"), TEXT("Feuerwehrmann"), 0xe22b26 }, { TEXT("Petra Blau"), TEXT("Polizistin"), 0x2166d1 }, { TEXT("Mörtel-Manni"), TEXT("Maurer"), 0xff7a1a }, { TEXT("Helga Hopfen"), TEXT("Brauerin"), 0x2f9e4f },
			{ TEXT("Timo Taste"), TEXT("IT-ler"), 0x7b4fd6 }, { TEXT("Hannes Heu"), TEXT("Bauer"), 0x5d8f2f }, { TEXT("Holger Hobel"), TEXT("Tischler"), 0xc98a4b }, { TEXT("Dr. Pia Puls"), TEXT("Ärztin"), 0x19b5a5 },
			{ TEXT("Paula Paket"), TEXT("Postbotin"), 0x5ac8ff }, { TEXT("Wolle Wurst"), TEXT("Metzger"), 0xff8f9c }, { TEXT("Gerda Gießkanne"), TEXT("Gärtnerin"), 0xa8e03a }, { TEXT("Tonnen-Toni"), TEXT("Müllwerker"), 0x98a3b3 },
			{ TEXT("Lola Locke"), TEXT("Friseurin"), 0xff3fa0 }, { TEXT("Käpt'n Knut"), TEXT("Kapitän"), 0x17307a }, { TEXT("Bea Biene"), TEXT("Imkerin"), 0xffe9a8 }, { TEXT("Fritz Fichte"), TEXT("Förster"), 0x1f5c3a },
			{ TEXT("Stella Stern"), TEXT("Astronautin"), 0xf2f5fa }, { TEXT("Selma Schraube"), TEXT("Mechanikerin"), 0x8c1f3c }, { TEXT("Karo Klecks"), TEXT("Malerin"), 0xc7a0ff }, { TEXT("Lars Lok"), TEXT("Lokführer"), 0x0a7384 } };
		return L;
	}
	// Sechs Arten mit je vier Karts, damit das Aussehen frei wählbar bleibt. Alle Karts sind gleich groß
	#define RUND { 0, 0, 0, 0 }
	#define SCHWER { 3, -1, -1, 2 }
	#define FLINK { -1, 2, 1, -2 }
	#define WENDIG { -1, 1, 2, 0 }
	#define LEICHT { 1, 0, -1, -1 }
	#define ZIELT { 2, -1, 1, 0 }
	const TArray<FBauart>& AlleKarts()
	{
		static const TArray<FBauart> L = {
			{ TEXT("Seifenkiste"), TEXT("Kann alles ein bisschen"), RUND }, { TEXT("Badewanne"), TEXT("Schwer und schnell"), SCHWER }, { TEXT("Bollerwagen"), TEXT("Zieht sofort los"), FLINK }, { TEXT("Rasenmäher"), TEXT("Beißt sich in jede Kurve"), WENDIG },
			{ TEXT("Strandkorb"), TEXT("Urlaub mit vier Rädern"), RUND }, { TEXT("Einkaufswagen"), TEXT("Leicht, laut und sofort weg"), FLINK }, { TEXT("Getränkekiste"), TEXT("Schnell und genau, braucht Anlauf"), ZIELT }, { TEXT("Spreewaldgurke"), TEXT("Flutscht vorne weg, mag weite Kurven"), LEICHT },
			{ TEXT("Pommesschale"), TEXT("Frisch, leicht und spritzig"), FLINK }, { TEXT("Schubkarre"), TEXT("Dreht auf dem Bierdeckel"), WENDIG }, { TEXT("Kinderwagen"), TEXT("Klein in der Kurve, groß am Start"), FLINK }, { TEXT("Wanderstiefel"), TEXT("Findet auf jedem Weg Halt"), WENDIG },
			{ TEXT("Kirschtorte"), TEXT("Schnell und genau, braucht Anlauf"), ZIELT }, { TEXT("Mülltonne"), TEXT("Rollt schwer und lässt sich nicht schubsen"), SCHWER }, { TEXT("Briefkasten"), TEXT("Eilsendung: geradeaus am besten"), LEICHT }, { TEXT("Gießkanne"), TEXT("Gießt sich durch jede Kurve"), WENDIG },
			{ TEXT("Sofa"), TEXT("Bequem und ausgeglichen"), RUND }, { TEXT("Schlitten"), TEXT("Leicht und flott, rutscht weit"), LEICHT }, { TEXT("U-Boot"), TEXT("Läuft ruhig und trifft jede Linie"), ZIELT }, { TEXT("Zeppelin"), TEXT("Leicht wie Luft, schnell auf der Geraden"), LEICHT },
			{ TEXT("Dampflok"), TEXT("Braucht Dampf, ist dann kaum zu halten"), SCHWER }, { TEXT("Konzertflügel"), TEXT("Gewichtig, mit viel Tempo"), SCHWER }, { TEXT("Werkzeugkasten"), TEXT("Präzise mit gutem Endtempo"), ZIELT }, { TEXT("Autoscooter"), TEXT("Rund in allem"), RUND },
			// Fahrzeuge mit eigenem Fahrwerk und eigenen Stärken und Schwächen
			{ TEXT("Mofa"), TEXT("Flitzt los und dreht eng, wird aber leicht geschubst"), { -1, 1, 2, -2 }, -.03 },
			{ TEXT("Motorrad"), TEXT("Das Schnellste auf der Geraden, im Gras verloren"), { 3, 0, -2, -2 }, -.08, 1, -1, -1 },
			{ TEXT("Quad"), TEXT("Pflügt durchs Gras, auf Asphalt etwas langsamer"), { -1, 1, 0, 1 }, .16, 1, 0, 1 },
			{ TEXT("Buggy"), TEXT("Driftet am besten und mag Gelände, auf Eis unruhig"), { 0, 0, 0, -1 }, .08, 1.18, 0, -2 },
			{ TEXT("Schwimmauto"), TEXT("Im Wasser zieht es allen davon, an Land träge"), { 0, 0, -1, 1 }, 0, 1, 3 },
			{ TEXT("Schneepflug"), TEXT("Schwer und auf Eis nicht zu halten, kommt langsam los"), { 1, -1, 1, 3 }, .06, 1, -1, 3 },
			{ TEXT("Trike"), TEXT("Schnell und standfest, braucht aber weite Kurven"), { 2, 0, -2, 1 }, -.02, 1.08, -1, 0 },
			{ TEXT("Kabinenroller"), TEXT("Schlüpft leicht und wendig durch jede Lücke, fliegt beim Rempeln weit"), { 0, 1, 2, -3 }, -.05, 1, -1, 0 },
			{ TEXT("Hochrad"), TEXT("Lenkt am engsten von allen, kommt nur gemächlich los"), { 1, -1, 3, -2 }, .02, 1.1, 1, -1 },
			{ TEXT("Luftkissenboot"), TEXT("Gleitet über Wasser, Gras und Eis, rutscht dafür in Kurven"), { 1, 1, -3, 0 }, .12, 1, 2, 1 },
			{ TEXT("Formelflitzer"), TEXT("Rasend schnell auf Asphalt, überall sonst verloren"), { 3, 0, -1, -1 }, -.14, .9, -3, -3 },
			{ TEXT("Trecker"), TEXT("Wühlt sich durch jede Wiese und schubst alle weg, ist aber langsam"), { -1, 1, 0, 3 }, .22, .95, 1, 0 } };
		return L;
	}
	const TArray<FBauart>& AlleReifen()
	{
		static const TArray<FBauart> L = {
			{ TEXT("Allwetter"), TEXT("Keine Stärke, keine Schwäche"), { 0, 0, 0, 0 } }, { TEXT("Slicks"), TEXT("Schneller, lenkt träger und mag kein Gras"), { 2, -1, -1, 0 }, -.06, 1, -1, -1 }, { TEXT("Stollen"), TEXT("Stark neben der Strecke, etwas langsamer"), { -1, 0, 0, 0 }, .14 },
			{ TEXT("Leichtlauf"), TEXT("Zieht schneller los, ist dafür leicht und etwas langsamer"), { -1, 1, 0, -1 } }, { TEXT("Walzen"), TEXT("Mehr Halt und Gewicht, kommt träger los"), { 0, -1, 2, 1 } }, { TEXT("Weißwand"), TEXT("Drift lädt schneller, kommt träger los"), { 0, -1, 0, 0 }, 0, 1.22 },
			{ TEXT("Regenreifen"), TEXT("Schnell und sicher im Wasser, trocken etwas langsamer"), { -1, 0, 0, 0 }, 0, 1, 2, 1 }, { TEXT("Spikes"), TEXT("Beißen sich ins Eis, auf der Straße träger in der Lenkung"), { 0, 0, -1, 0 }, .02, 1, 0, 3 }, { TEXT("Ballonreifen"), TEXT("Rollen weich durchs Gras und schwimmen gut, lenken träger"), { 0, 0, -1, -1 }, .08, 1, 1 } };
		return L;
	}
	// Teile, die an jedes Fahrzeug passen. Reihenfolge wie MOTOREN, AERO und AUSPUFFE in karts.js. Nr. 0 ist das Serienteil ohne Vor- und Nachteil
	const TArray<FBauart>& AlleMotoren()
	{
		static const TArray<FBauart> L = { { TEXT("Serienmotor"), TEXT("Läuft immer, kann nichts besonders"), RUND }, { TEXT("Achtzylinder"), TEXT("Mehr Endtempo, kommt träger los"), { 1.6, -1, 0, 0 } }, { TEXT("Elektromotor"), TEXT("Zieht sofort los, ist oben herum langsamer"), { -1, 1, 0, 0 } },
			{ TEXT("Boxermotor"), TEXT("Liegt tief und lenkt gut ein, etwas weniger Tempo"), { -.7, 0, 1.3, 0 } }, { TEXT("Turbolader"), TEXT("Drift lädt schneller, kommt träger los"), { .2, -.6, 0, 0 }, 0, 1.18 }, { TEXT("Dampfkessel"), TEXT("Schwer und stark im Wasser, lenkt träger"), { .8, -.3, -1, 1 }, 0, 1, 1 } };
		return L;
	}
	const TArray<FBauart>& AlleFahrwerke()
	{
		static const TArray<FBauart> L = { { TEXT("Serienfahrwerk"), TEXT("Mittlere Höhe für alles"), RUND }, { TEXT("Tieferlegung"), TEXT("Liegt ruhig in der Kurve, setzt im Gras auf"), { 0, 0, 1, 0 }, -.07, 1, 0, 0, -.2 }, { TEXT("Hochbeiner"), TEXT("Stark im Gras und nach Sprüngen, schwankt in Kurven"), { 0, 0, -1, 0 }, .08, 1, 0, 0, .3 },
			{ TEXT("Rennfahrwerk"), TEXT("Hart und schnell, mag weder Gras noch Eis"), { 1, 0, 0, 0 }, -.07, 1, 0, -1 }, { TEXT("Panzerfedern"), TEXT("Schwer zu schubsen, federn Sprünge gut ab, kommen träger los"), { .3, -.6, 0, 2 }, .02, 1, 0, 0, .2 }, { TEXT("Federleicht"), TEXT("Kommt gut los, fliegt beim Rempeln weiter weg"), { -.4, .8, 0, -2 } } };
		return L;
	}
	const TArray<FBauart>& AlleAero()
	{
		static const TArray<FBauart> L = { { TEXT("Ohne Flügel"), TEXT("Kein Vorteil, kein Nachteil"), RUND }, { TEXT("Großer Flügel"), TEXT("Viel Halt in Kurven, weniger Endtempo"), { -1.5, 0, 2.4, 0 } }, { TEXT("Flachheck"), TEXT("Mehr Endtempo, weniger Halt in Kurven"), { 1.5, 0, -2.2, 0 } },
			{ TEXT("Heckflossen"), TEXT("Tragen Sprünge weiter, lenken etwas träger"), { 0, 0, -1, 0 }, 0, 1, 0, 0, .5 }, { TEXT("Doppelflügel"), TEXT("Drückt beim Driften, bremst etwas auf der Geraden"), { -1, 0, 0, 0 }, 0, 1.1 } };
		return L;
	}
	const TArray<FBauart>& AlleAuspuffe()
	{
		static const TArray<FBauart> L = { { TEXT("Serienauspuff"), TEXT("Leise und unauffällig"), RUND }, { TEXT("Sportauspuff"), TEXT("Etwas mehr Tempo, etwas weniger Anzug"), { 1, -.5, 0, 0 } }, { TEXT("Orgelpfeifen"), TEXT("Schwer und würdevoll"), { -.5, 0, 0, 1 } }, { TEXT("Raketenrohr"), TEXT("Drift lädt etwas schneller, lenkt träger"), { 0, 0, -1, 0 }, 0, 1.08 }, { TEXT("Seitenrohre"), TEXT("Etwas mehr Anzug, etwas weniger Tempo"), { -1, .5, 0, 0 } } };
		return L;
	}
	int32 Klasse(int32 k) { return k < 24 || k == 28 || k == 29 ? 0 : k == 24 || k == 25 || k == 32 ? 1 : k == 26 || k == 27 || k == 35 ? 2 : 3; }
	const TCHAR* Klassenname(int32 k) { static const TCHAR* N[] = { TEXT("Karts"), TEXT("Zweiräder"), TEXT("Gelände"), TEXT("Flitzer") }; return N[k]; }
	static const TArray<FBauart>* Liste(ETeil T) { return T <= T_HECK ? &AlleKarts() : T == T_MOTOR ? &AlleMotoren() : T == T_FAHRWERK ? &AlleFahrwerke() : T == T_AERO ? &AlleAero() : T == T_AUSPUFF ? &AlleAuspuffe() : T == T_REIFEN ? &AlleReifen() : nullptr; }
	int32 TeilZahl(ETeil T) { const auto* L = Liste(T); return L ? L->Num() : AlleLacke().Num(); }
	const TCHAR* TeilName(ETeil T, int32 i) { const auto* L = Liste(T); return L ? (*L)[i].Name : AlleLacke()[i]; }
	const TCHAR* TeilInfo(ETeil T, int32 i) { const auto* L = Liste(T); return L ? (*L)[i].Info : TEXT("Reine Optik, alle fahren gleich gut."); }
	int32 TeilPreis(ETeil T, int32 i)
	{
		if (T <= T_HECK) { static const int32 S[12] = { 400, 700, 500, 500, 500, 600, 600, 500, 800, 700, 900, 700 }; return i >= 24 ? S[i - 24] : i < 4 || i == 6 || i == 7 ? 0 : 250; } // von jeder der sechs Kartarten ist eines frei
		if (T == T_LACK) return LackPreis(i); if (T == T_REIFEN) return i < 3 ? 0 : 200; if (T == T_AUSPUFF) return i ? 120 : 0; if (T == T_FAHRWERK) return i ? i < 3 ? 150 : 300 : 0; return i ? i < 3 ? 200 : 350 : 0;
	}
	FString TeilId(ETeil T, int32 i) { static const TCHAR* N[T_ZAHL] = { TEXT("Kart"), TEXT("Kart"), TEXT("Kart"), TEXT("Motor"), TEXT("Fahrwerk"), TEXT("Aero"), TEXT("Auspuff"), TEXT("Reifen"), TEXT("Lack") }; return FString(N[T]) + TEXT(":") + TeilName(T, i); }
	double Fahrhoehe(int32 i) { static const double H[] = { 0, -.06, .12, -.04, .05, .03 }; return H[i]; }
	const TArray<const TCHAR*>& AlleLacke() { static const TArray<const TCHAR*> L = { TEXT("Berufsfarbe"), TEXT("Galaxie"), TEXT("Chrom"), TEXT("Gold"), TEXT("Regenbogen"), TEXT("Lava"), TEXT("Eiskristall"), TEXT("Zielflagge"), TEXT("Neongitter"), TEXT("Polarlicht"), TEXT("Perlmutt"), TEXT("SPX"), TEXT("Polarlicht Rubin"), TEXT("Polarlicht Sturm") }; return L; }
	int32 LackPreis(int32 Lack) { static const int32 P[] = { 0, 800, 0, 0, 0, 0, 200, 400, 700, 1500, 1600, 2500, 2000, 2400 }; return P[FMath::Clamp(Lack, 0, 13)]; }

	const FStand& Stand(int32 Kart)
	{
		static const FStand N, Z[] = { { 0, .98, 1.02, 0, -.8, 1.02, .8, .2 }, { 0, 1.2, 1.2, 0, -.78, 1.32, 1, .36 }, { .7, .8, 1.3, .7, -.74, 1.3, 1.15, .22 }, { .76, .96, 1.05, .8, -.8, 1.38, .95, .2 }, N, N,
			{ .001, 1.25, 1.25, .72, -.74, 1.35, 1.1, .25 }, { .64, .86, .9, .001, -.86, 1.0, .9, .1 }, { 0, .9, 2.1, 0, -.95, .8, .7, .2 }, { .5, .7, .6, .5, -.6, .6, .8, .1 }, { .78, 1.1, 1.05, .78, -.85, 1.3, 1.05, .05 }, { .6, 1.05, .95, .72, -.55, 1.75, .8, .35 } };
		return Kart >= 24 && Kart < 24 + UE_ARRAY_COUNT(Z) ? Z[Kart - 24] : N;
	}

	// Jede Reifenart hat ihre eigene Größe: Slicks flach, Stollen und Ballonreifen hoch. Reine Optik, die Räder stehen immer auf der Straße
	static double Reifengroesse(int32 i) { static const double G[] = { 1, .84, 1.12, .92, .96, 1.04, .98, 1.02, 1.16 }; return G[FMath::Clamp(i, 0, 8)]; }
	void FStarter::Setze(ETeil T, int32 i) { int32* const L[T_ZAHL] = { &Kart, &Front, &Heck, &Motor, &Fahrwerk, &Aero, &Auspuff, &Reifen, &Lack }; *L[T] = (T == T_FRONT || T == T_HECK) && i == Kart ? -1 : i; Richten(); }
	void FStarter::Richten() { for (int32* p : { &Front, &Heck }) if (*p == Kart || *p >= AlleKarts().Num() || (*p >= 0 && Klasse(*p) != Klasse(Kart))) *p = -1; }
	// Karosserie zählt halb, Front und Heck je ein Viertel. So bleibt jede Mischung so ausgeglichen wie die Fahrzeuge selbst
	template <typename F> static double Summe(const FStarter& S, F f) { const auto& K = AlleKarts(); return f(K[S.Kart]) * .5 + f(K[S.Vorn()]) * .25 + f(K[S.Hinten()]) * .25 + f(AlleReifen()[S.Reifen]) + f(AlleMotoren()[S.Motor]) + f(AlleFahrwerke()[S.Fahrwerk]) + f(AlleAero()[S.Aero]) + f(AlleAuspuffe()[S.Auspuff]); }
	double FStarter::Wert(int32 i) const { return 7 * FMath::Tanh(Summe(*this, [i](const FBauart& b) { return b.Werte[i]; }) / 7); } // wer alles auf eine Karte setzt, bekommt immer weniger dazu
	double FStarter::Belag(int32 i) const { return Summe(*this, [i](const FBauart& b) { return i == 0 ? b.Gras * 25 : i == 1 ? (double)b.Nass : (double)b.Eis; }); }
	double FStarter::Lade() const { return FMath::Min(1.45, 1 + Summe(*this, [](const FBauart& b) { return b.Lade - 1; })); }
	double FStarter::Sprung() const { return Summe(*this, [](const FBauart& b) { return b.Sprung; }); }
	FStand FStarter::Raeder() const { const FStand &m = Stand(Kart), &v = Stand(Vorn()), &h = Stand(Hinten()); FStand q = m; q.vx = v.vx; q.vz = v.vz; q.vr = v.vr; q.hx = h.hx; q.hz = h.hz; q.hr = h.hr; const double g = Reifengroesse(Reifen); q.vr *= g; q.hr *= g; return q; }
	void FStarter::Anwenden(FKart& k) const
	{
		k.Endtempo = 1 + 1.5 * Wert(0) * .0042; k.Anzug = FMath::Exp(.195 * Wert(1)); k.Wendig = FMath::Max(.72, 1 + 1.5 * Wert(2) * .05); k.Masse = FMath::Max(.35, 1 + 1.5 * Wert(3) * .12); k.Gras = FMath::Clamp(.5 + .04 * Belag(0), .36, .82); k.Lade = Lade(); k.Nass = Belag(1); k.Eis = Belag(2); k.Sprung = Sprung();
	}
	void Auffuellen(TArray<FStarter>& Wer, int32 Zahl, FRandomStream& Z)
	{
		auto Frei = [&](int32 n, auto Belegt) { TArray<int32> L; for (int32 i = 0; i < n; i++) if (!Belegt(i)) L.Add(i); for (int32 i = L.Num() - 1; i > 0; i--) L.Swap(i, Z.RandRange(0, i)); return L; };
		const TArray<int32> F = Frei(AlleFahrer().Num(), [&](int32 i) { return Wer.ContainsByPredicate([i](const FStarter& s) { return s.Fahrer == i; }); }), K = Frei(AlleKarts().Num(), [&](int32 i) { return Wer.ContainsByPredicate([i](const FStarter& s) { return s.Kart == i; }); });
		for (int32 i = 0; Wer.Num() < Zahl && i < F.Num() && i < K.Num(); i++) 
		{
			// Auch Gegner bauen um: manche tauschen Front oder Heck, die meisten haben eigene Teile
			FStarter S{ F[i], K[i], Z.RandRange(0, AlleReifen().Num() - 1), 0 }; TArray<int32> G; for (int32 j = 0; j < AlleKarts().Num(); j++) if (Klasse(j) == Klasse(S.Kart)) G.Add(j);
			if (Z.FRand() < .35) S.Front = G[Z.RandRange(0, G.Num() - 1)]; if (Z.FRand() < .35) S.Heck = G[Z.RandRange(0, G.Num() - 1)]; S.Motor = Z.RandRange(0, AlleMotoren().Num() - 1); S.Fahrwerk = Z.RandRange(0, AlleFahrwerke().Num() - 1); S.Aero = Z.RandRange(0, AlleAero().Num() - 1); S.Auspuff = Z.RandRange(0, AlleAuspuffe().Num() - 1); S.Richten(); Wer.Add(S);
		}
	}
}
