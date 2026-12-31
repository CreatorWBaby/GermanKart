#pragma once
// Bestzeiten im Zeitrennen und die beste Fahrt je Strecke, die als Geist mitfährt.
#include "Fuhrpark.h"

namespace GK
{
	FString Ablage(); // Ordner für Spielstände. Testläufe bekommen einen eigenen, damit sie nie echte Bestzeiten anfassen
	bool Testlauf();

	struct FFahrt
	{
		static constexpr int32 TAKT = 6; // jeder sechste Rechenschritt wird gemerkt
		double Zeit = 0; FStarter Wer; TArray<float> P; // je Punkt: x, y, z, Gier, Weg
		void Schreibe(const FKart& k) { if (k.Uhr >= 0 && k.Uhr % TAKT == 0 && P.Num() < 5 * 6000) P.Append({ (float)k.x, (float)k.y, (float)k.z, (float)k.Gier, (float)k.Weg }); }
		bool Bei(double Uhr, FKart& k) const; // stellt k dorthin, wo diese Fahrt zur Rennuhr war
		double Abstand(const FKart& k) const; // Sekunden zum Geist an derselben Stelle, unter 0: vor dem Geist
	};
	struct FBestzeiten
	{
		static inline int32 Stand = 0; /* zählt neue Zeiten, damit das Menü sie gleich zeigt */ TArray<double> Zeiten; FFahrt Beste; void Laden(const FString& Ort); int32 Eintragen(const FString& Ort, const FFahrt& F); // gibt den Platz in der Liste zurück, 0: nicht dabei
	};
}
