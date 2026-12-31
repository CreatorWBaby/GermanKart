#pragma once
// Fahrschule: Fahrlehrerin Petra Blau fährt voraus und zeigt in etwa einer Minute Startschub, Driften, Münzen und Items. Am Ende gibt es den Führerschein.
// Reine Ablauflogik ohne Grafik, das Rennen dazu ist FRennen mit der Regel R_SCHULE.
#include "Rennen.h"

namespace GK
{
	struct FSchule
	{
		enum { START, DRIFT_UEBEN, MUENZEN, ITEM, LEKTIONEN }; static constexpr int32 GENUG = 5, LOHN = 50;
		int32 Lektion = START, Versuch = 0, Zahl = 0, Bestanden = 0, Kann = 0; /* Kann: ein Bit je bestandener Lektion */ float Lob = 0, Zeit = 0, Warte = 0; bool bGut = false, bNochmal = false, bFertig = false, bAn = false, bWurf = false; FString Satz; // Satz: Lob oder Tipp, der gerade zu sehen ist
		void Schritt(const FRennen& R, const FFahrwerte& W, int32 Muenzen); // nach jedem Rechenschritt, solange die Meldungen noch da sind
		FString Titel() const; FString Text(const FKart& k, const FFahrwerte& W, bool bPad) const; float Anteil(const FKart& k, const FFahrwerte& W) const; // Anteil: Balken unter dem Text, -1: keiner
		static int32 Lehrer(int32 Schueler) { return Schueler == 5 ? 23 : 5; } // Petra Blau. Wer selbst als Petra fährt, lernt bei Lars Lok
	private:
		int32 MuenzenVor = -1; void Geschafft(const TCHAR* T, bool Gut = true); void Tipp(const TCHAR* T, float Dauer = 2.4f) { Satz = T; Lob = Dauer; bGut = false; }
	};
}
