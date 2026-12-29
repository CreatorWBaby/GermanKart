#pragma once
// Alle Fahrer, Karts, Reifen und Lacke mit ihren Fahrwerten. Kennt keine Grafik.
#include "KartRechnung.h"
#include "Math/RandomStream.h"

namespace GK
{
	struct FFahrer { const TCHAR* Name; const TCHAR* Beruf; uint32 Farbe; };
	struct FBauart { const TCHAR* Name; const TCHAR* Info; int32 Werte[4]; double Gras = .5, Lade = 1; }; // Werte: Tempo, Beschleunigung, Lenkung, Gewicht (0 = mittel)
	const TArray<FFahrer>& AlleFahrer(); const TArray<FBauart>& AlleKarts(); const TArray<FBauart>& AlleReifen(); const TArray<const TCHAR*>& AlleLacke();

	// Wer mit welchem Kart am Start steht
	struct FStarter
	{
		int32 Fahrer = 0, Kart = 0, Reifen = 0, Lack = 0;
		int32 Wert(int32 i) const { return AlleKarts()[Kart].Werte[i] + AlleReifen()[Reifen].Werte[i]; }
		void Anwenden(FKart& k) const;
	};
	// Füllt das Feld mit zufälligen Gegnern auf. Kein Fahrer und kein Kart kommt doppelt vor
	void Auffuellen(TArray<FStarter>& Wer, int32 Zahl, FRandomStream& Z);
}
