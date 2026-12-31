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
		// SPX Coins und was damit gekauft ist: Lacke, Teile und Länder-Cups. Hamburg und die Grundteile sind frei. Anpassen: nur anprobierte Teile wieder abbauen
		int32 Muenzen = 0, Ungesichert = 0; TArray<FString> Lacke, Teile, Laender; bool TeilFrei(ETeil T, int32 i) const { return !TeilPreis(T, i) || (T == T_LACK ? Lacke.Contains(AlleLacke()[i]) : Teile.Contains(TeilId(T, i))); } bool TeilKaufen(ETeil T, int32 i); static constexpr int32 CUPPREIS = 400; bool CupFrei(int32 i) const { return !i || Laender.Contains(Cups()[i].Land); } bool CupKaufen(int32 i); void Anpassen(FStarter& W, const FStarter& Statt) const; void Muenze() { Muenzen++; Ungesichert++; }
		TMap<FString, double> Zahl; TMap<FString, TArray<FString>> Menge; TMap<FString, FString> Frei; TArray<int32> Neu; // Neu: gerade geholt, die Anzeige blendet sie ein
		void Laden(); void Sichern(); void Melden() const; /* Melden: schreibt den Stand für den Launcher */ int32 Ist(const FErfolg& e) const; bool Hat(const FErfolg& e) const { return Frei.Contains(e.Id); }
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
