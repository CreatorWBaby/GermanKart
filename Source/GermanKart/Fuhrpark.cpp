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
	#define SCHWER { 2, -1, -1, 2 }
	#define FLINK { -1, 2, 1, -2 }
	#define WENDIG { -1, 0, 2, 0 }
	#define LEICHT { 1, 1, -1, -1 }
	#define ZIELT { 1, -1, 1, 0 }
	const TArray<FBauart>& AlleKarts()
	{
		static const TArray<FBauart> L = {
			{ TEXT("Seifenkiste"), TEXT("Kann alles ein bisschen"), RUND }, { TEXT("Badewanne"), TEXT("Schwer und schnell"), SCHWER }, { TEXT("Bollerwagen"), TEXT("Zieht sofort los"), FLINK }, { TEXT("Rasenmäher"), TEXT("Beißt sich in jede Kurve"), WENDIG },
			{ TEXT("Strandkorb"), TEXT("Urlaub mit vier Rädern"), RUND }, { TEXT("Einkaufswagen"), TEXT("Leicht, laut und sofort weg"), FLINK }, { TEXT("Getränkekiste"), TEXT("Schnell und genau, braucht Anlauf"), ZIELT }, { TEXT("Spreewaldgurke"), TEXT("Flutscht vorne weg, mag weite Kurven"), LEICHT },
			{ TEXT("Pommesschale"), TEXT("Frisch, leicht und spritzig"), FLINK }, { TEXT("Schubkarre"), TEXT("Dreht auf dem Bierdeckel"), WENDIG }, { TEXT("Kinderwagen"), TEXT("Klein in der Kurve, groß am Start"), FLINK }, { TEXT("Wanderstiefel"), TEXT("Findet auf jedem Weg Halt"), WENDIG },
			{ TEXT("Kirschtorte"), TEXT("Schnell und genau, braucht Anlauf"), ZIELT }, { TEXT("Mülltonne"), TEXT("Rollt schwer und lässt sich nicht schubsen"), SCHWER }, { TEXT("Briefkasten"), TEXT("Eilsendung: geradeaus am besten"), LEICHT }, { TEXT("Gießkanne"), TEXT("Gießt sich durch jede Kurve"), WENDIG },
			{ TEXT("Sofa"), TEXT("Bequem und ausgeglichen"), RUND }, { TEXT("Schlitten"), TEXT("Leicht und flott, rutscht weit"), LEICHT }, { TEXT("U-Boot"), TEXT("Läuft ruhig und trifft jede Linie"), ZIELT }, { TEXT("Zeppelin"), TEXT("Leicht wie Luft, schnell auf der Geraden"), LEICHT },
			{ TEXT("Dampflok"), TEXT("Braucht Dampf, ist dann kaum zu halten"), SCHWER }, { TEXT("Konzertflügel"), TEXT("Gewichtig, mit viel Tempo"), SCHWER }, { TEXT("Werkzeugkasten"), TEXT("Präzise mit gutem Endtempo"), ZIELT }, { TEXT("Autoscooter"), TEXT("Rund in allem"), RUND } };
		return L;
	}
	const TArray<FBauart>& AlleReifen()
	{
		static const TArray<FBauart> L = {
			{ TEXT("Allwetter"), TEXT("Keine Stärke, keine Schwäche"), { 0, 0, 0, 0 } }, { TEXT("Slicks"), TEXT("Schneller, lenkt träger und mag kein Gras"), { 1, 0, -1, 0 }, .44 }, { TEXT("Stollen"), TEXT("Stark neben der Strecke, etwas langsamer"), { -1, 0, 0, 0 }, .66 },
			{ TEXT("Leichtlauf"), TEXT("Zieht schneller los, lässt sich leichter schubsen"), { 0, 1, 0, -1 } }, { TEXT("Walzen"), TEXT("Mehr Halt und Gewicht, kommt träger los"), { 0, -1, 1, 1 } }, { TEXT("Weißwand"), TEXT("Drift lädt schneller, kommt träger los"), { 0, -1, 0, 0 }, .5, 1.22 } };
		return L;
	}
	const TArray<const TCHAR*>& AlleLacke() { static const TArray<const TCHAR*> L = { TEXT("Berufsfarbe"), TEXT("Galaxie"), TEXT("Chrom"), TEXT("Gold"), TEXT("Regenbogen"), TEXT("Lava") }; return L; }

	void FStarter::Anwenden(FKart& k) const
	{
		k.Endtempo = 1 + 1.5 * Wert(0) * .0034; k.Anzug = 1 + 1.5 * Wert(1) * .1; k.Wendig = 1 + 1.5 * Wert(2) * .042; k.Masse = 1 + 1.5 * Wert(3) * .12; k.Gras = AlleReifen()[Reifen].Gras; k.Lade = AlleReifen()[Reifen].Lade;
	}
	void Auffuellen(TArray<FStarter>& Wer, int32 Zahl, FRandomStream& Z)
	{
		auto Frei = [&](int32 n, auto Belegt) { TArray<int32> L; for (int32 i = 0; i < n; i++) if (!Belegt(i)) L.Add(i); for (int32 i = L.Num() - 1; i > 0; i--) L.Swap(i, Z.RandRange(0, i)); return L; };
		const TArray<int32> F = Frei(AlleFahrer().Num(), [&](int32 i) { return Wer.ContainsByPredicate([i](const FStarter& s) { return s.Fahrer == i; }); }), K = Frei(AlleKarts().Num(), [&](int32 i) { return Wer.ContainsByPredicate([i](const FStarter& s) { return s.Kart == i; }); });
		for (int32 i = 0; Wer.Num() < Zahl && i < F.Num() && i < K.Num(); i++) Wer.Add({ F[i], K[i], Z.RandRange(0, AlleReifen().Num() - 1), 0 });
	}
}
