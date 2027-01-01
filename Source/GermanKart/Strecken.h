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

	enum EArt : int32 { A_EINZELN, A_CUP, A_TOUR, A_WELT }; // Einzelrennen, Länder-Cup, Deutschland-Tour (das nächste Land wird gewählt), Grand-World-Cup (alle Strecken)
	enum EWeiter : int32 { W_ENDE, W_WAHL, W_RENNEN };

	// Bleibt beim Wechsel der Strecke erhalten
	struct FAblauf
	{
		bool bTitel = true, bOnline = false, bGezaehlt = false; EArt Art = A_EINZELN; ERegel Regel = R_RENNEN; int32 Cup = 0, Lauf = 0, Nummer = 1, Team = 0; TArray<int32> Punkte, Laender; uint32 Besitz = ~0u; // Besitz: Länder, die mitfahren dürfen, online die des Gastgebers. Nummer: das wievielte Rennen der Serie
		FStarter Ich; TArray<FStarter> Wer; TArray<FString> Namen; TArray<bool> Leute; TArray<uint8> Teams; int32 Feldzahl = 0; /* Online-Teamrennen: Team je Kart und wie viele Karts fahren, 0 = alle */ bool bHilfe = false, bVibration = true; int32 Latenz = 1; /* NVIDIA Reflex: 0 aus, 1 an, 2 mit Boost */ int32 Hoch = 0, HochStufe = 0, Zwischen = 0; /* 0 Standard oder aus, 1 DLSS, 2 FSR */ int32 Aufloesung3D = 0; /* Prozent, 0 = passend zur Grafikstufe */ int32 Laut[3] = { 10, 10, 10 }; FString Spieler; // eigene Wahl und das ganze Feld, in einer Serie bleibt es gleich. Namen und Leute nur online
		void Lesen(); void Merken() const; void Mischen(); // Mischen: neue Gegner suchen
		void Einzeln(int32 C, int32 Ort, ERegel R = R_RENNEN) { bTitel = false; Art = A_EINZELN; Regel = R; Cup = C; Lauf = Ort; Nummer = 1; bGezaehlt = false; if (!bOnline) Wer.Reset(); }
		void Starten(EArt A, int32 C);
		bool Serie() const { return Art != A_EINZELN; } int32 Rennen() const; // wie viele Rennen die Serie hat
		FString Karte() const { return Regel == R_ARENA ? TEXT("Kirmes") : Cups()[Cup].Orte[Lauf].Name; } FString Titel() const; FString Name() const;
		void Zaehlen(const TArray<int32>& Folge);
		EWeiter Danach() const; TArray<int32> Offen() const; void Weiter(int32 Land = -1);
		TArray<int32> Stand() const; // Fahrer nach Punkten, der Beste zuerst
		FString Fahrername(int32 i) const { return Namen.IsValidIndex(i) && !Namen[i].IsEmpty() ? Namen[i] : Wer.IsValidIndex(i) ? FString(AlleFahrer()[Wer[i].Fahrer].Name) : FString(); }
	};
	FAblauf& Ablauf();
	// Lautstärke aus den Einstellungen, 0 bis 1. Laut: Gesamt, Musik, Soundeffekte
	inline float Regler(int32 i) { return FMath::Pow(Ablauf().Laut[i] / 10.f, 1.5f); }
	inline float Effekt(float V) { return FMath::Max(.0001f, V * Regler(0) * Regler(2)); }
	inline float Musiklaut(float V) { return FMath::Max(.0001f, V * Regler(0) * Regler(1)); }
}
