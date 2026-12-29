#pragma once
// Achievements: Liste, Zählwerk und Fahrtenbuch. Das Fahrtenbuch schaut nur zu und ändert nie etwas am Rennen.
// Der Stand liegt zusätzlich dort, wo ihn der W-BABY-Launcher liest: AppData\Roaming\W-BABY\Achievements\germankart.json
#include "Strecken.h"

namespace GK
{
	struct FErfolg { const TCHAR *Id, *Name, *Text, *Zeichen; int32 Stufe = 2, Ziel = 1; bool Geheim = false; }; // Stufe: 0 Gold, 1 Silber, 2 Bronze
	const TArray<FErfolg>& AlleErfolge();
	struct FErfolge
	{
		TMap<FString, double> Zahl; TMap<FString, TArray<FString>> Menge; TMap<FString, FString> Frei; TArray<int32> Neu; // Neu: gerade geholt, die Anzeige blendet sie ein
		void Laden(); void Sichern(); int32 Ist(const FErfolg& e) const; bool Hat(const FErfolg& e) const { return Frei.Contains(e.Id); }
		void Plus(const TCHAR* Id, double n = 1); void Dazu(const TCHAR* Id, const FString& Was); void Pruefe(const FString& Id);
	};
	FErfolge& Erfolge();

	struct FFahrtenbuch
	{
		int32 Menschen = 1, Treffer = 0, VorLetzte = 0, Runde = 0, NochAlt = 0; double Meter = 0; bool Nass = false, WarLetzter = false, Fertig = false;
		void Meldungen(const TArray<FMeldung>& L); void Schritt(const FRennen& R, const FKart& Davor);
		void Ende(const FRennen& R); void Serie(const FAblauf& A); void Zeit(const FRennen& R, bool Besser);
	private: void Weg(); void Dabei(bool Strecke);
	};
}
