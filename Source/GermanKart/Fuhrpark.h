#pragma once
// Alle Fahrer, Karts, Reifen und Lacke mit ihren Fahrwerten. Kennt keine Grafik.
#include "KartRechnung.h"
#include "Math/RandomStream.h"

namespace GK
{
	struct FFahrer { const TCHAR* Name; const TCHAR* Beruf; uint32 Farbe; };
	struct FBauart { const TCHAR* Name; const TCHAR* Info; int32 Werte[4]; double Gras = 0, Lade = 1; int32 Nass = 0, Eis = 0; }; // Werte: Tempo, Beschleunigung, Lenkung, Gewicht (0 = mittel). Dazu Tempo im Gras (Zuschlag), Driftladung und Punkte auf Wasser und Eis
	const TArray<FFahrer>& AlleFahrer(); const TArray<FBauart>& AlleKarts(); const TArray<FBauart>& AlleReifen(); const TArray<const TCHAR*>& AlleLacke(); int32 LackPreis(int32 Lack); // in SPX Coins, 0 = von Anfang an da

	// Lage und Größe der Räder. Gleiche Zahlen wie STAND in karts.js. Zweirad: beide Räder in der Mitte, es legt sich in die Kurve
	struct FStand { double vx = .69, vz = .78, vr = 1, hx = .7, hz = -.72, hr = 1.12, Breit = 1, Gepaeck = 0; bool Zweirad() const { return vx == 0; } };
	const FStand& Stand(int32 Kart);

	// Wer mit welchem Kart am Start steht
	struct FStarter
	{
		int32 Fahrer = 0, Kart = 0, Reifen = 0, Lack = 0;
		int32 Wert(int32 i) const { return AlleKarts()[Kart].Werte[i] + AlleReifen()[Reifen].Werte[i]; }
		double Belag(int32 i) const { const FBauart &k = AlleKarts()[Kart], &r = AlleReifen()[Reifen]; return i == 0 ? (k.Gras + r.Gras) * 25 : i == 1 ? k.Nass + r.Nass : k.Eis + r.Eis; } // Punkte auf Gras, Wasser und Eis
		void Anwenden(FKart& k) const;
	};
	// Füllt das Feld mit zufälligen Gegnern auf. Kein Fahrer und kein Kart kommt doppelt vor
	void Auffuellen(TArray<FStarter>& Wer, int32 Zahl, FRandomStream& Z);
}
