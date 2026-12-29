#pragma once
// Alle Cups mit ihren Strecken und der Spielablauf über mehrere Rennen hinweg: Einzelrennen, Cup, Punkte.
#include "CoreMinimal.h"
#include "Rennen.h"

namespace GK
{
	struct FOrt { const TCHAR* Name; const TCHAR* Titel; }; // Name: Karte, Daten und Musik heißen so
	struct FCup { const TCHAR* Land; TArray<FOrt> Orte; };
	const TArray<FCup>& Cups();
	inline FString Kartenpfad(const FString& Name) { return FString::Printf(TEXT("/Game/Strecken/%s/%s"), *Name, *Name); }

	// Bleibt beim Wechsel der Strecke erhalten
	struct FAblauf
	{
		bool bTitel = true, bCup = false; int32 Cup = 0, Lauf = 0; TArray<int32> Punkte; bool bGezaehlt = false;
		FStarter Ich; TArray<FStarter> Wer; bool bHilfe = false; // eigene Wahl und das ganze Feld, im Cup bleibt es gleich
		void Lesen(); void Merken() const; void Mischen(); // Mischen: neue Gegner suchen
		void Einzeln(int32 C, int32 Ort) { bTitel = bCup = false; Cup = C; Lauf = Ort; bGezaehlt = false; Wer.Reset(); }
		void CupStart(int32 C) { bTitel = false; bCup = true; Cup = C; Lauf = 0; Punkte.Init(0, KARTS); bGezaehlt = false; Wer.Reset(); }
		void Zaehlen(const TArray<int32>& Folge);
		bool Weiter() const { return bCup && Lauf + 1 < Cups()[Cup].Orte.Num(); }
		TArray<int32> Stand() const; // Fahrer nach Punkten, der Beste zuerst
	};
	FAblauf& Ablauf();
	int32 PunkteFuer(int32 Platz);
}
