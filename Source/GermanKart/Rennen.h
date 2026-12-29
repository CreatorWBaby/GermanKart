#pragma once
// Das ganze Rennen als reine Rechnung: Gegner, Rempler, Item-Kisten, Items, Platzierung und Zieleinlauf.
// Kennt wie KartRechnung keine Grafik, damit später auch ein Server genau dasselbe ausrechnen kann.
#include "Fuhrpark.h"
#include "Math/RandomStream.h"

namespace GK
{
	enum EItem : int32 { I_KEINS = 0, I_WURST = 1, I_BREZEL = 2, I_FASS = 4, I_SCHIRM = 5, I_BLITZER = 6, I_RAKETE = 7, I_ZWERG = 8, I_KAFFEE = 11 };
	constexpr int32 KARTS = 12, RUNDEN = 3;
	const TCHAR* ItemName(int32 Item);

	struct FGeschoss { int32 Id = 0, Art = 0, Von = -1, Ziel = -1, Prall = 0; double x = 0, z = 0, s = 0, vx = 0, vz = 0, Leben = 0; }; // Art: 0 Brezel, 1 Fass, 2 Zwerg
	enum EMeldung : int32 { M_KISTE, M_NUTZEN, M_TREFFER, M_SCHIRM, M_ZIEL };
	struct FMeldung { int32 Art = 0, Nr = 0, Wert = 0; double x = 0, y = 0, z = 0; };

	struct FRennen
	{
		TArray<FKart> K; TArray<FGeschoss> G; TArray<double> Kisten; TArray<int32> Folge; TArray<FMeldung> Meldungen; TArray<FStarter> Wer;
		int32 Staerke = 1; // Gegner: 0 leicht, 1 mittel, 2 stark

		void Start(const FStrecke& T, const FFahrwerte& W, int32 Keim, int32 Stufe, const TArray<FStarter>& Feld);
		const TCHAR* Name(int32 Nr) const { return AlleFahrer()[Wer[Nr].Fahrer].Name; }
		// Ein Schritt für alle. Kart 0 ist der Mensch, außer er ist im Ziel oder bKi ist gesetzt
		void Schritt(const FEingabe& Mensch, double WellenZeit, bool bKi = false);
		// Zeit eines Karts in Sekunden, bei noch Fahrenden hochgerechnet
		double Zeit(int32 Nr) const;
		// Meter bis zum Gartenzwerg, der dieses Kart jagt, oder -1
		double Verfolger(int32 Nr) const;
		FEingabe Denke(int32 i); // Fahrer für die Gegner, für Tests auch für den Menschen
		int32 Vergeben[3][12] = {}, Treffer = 0; // Zähler für die Auswertung
	private:
		struct FHirn { double Spur = 0, Warte = 0, Form = 0; int32 Fest = 0; bool Halt = false; };
		const FStrecke* T = nullptr; FFahrwerte W; TArray<FHirn> H; FRandomStream Z; int32 Naechste = 1; double Welle = 0;
		void Nutzen(int32 i, bool Hinten); void Geben(int32 i); void Treffen(int32 i, double Dauer = 1.1); void Karts(); void Geschosse(); void Reihen(); int32 Vor(int32 i, double Weit) const; double Rel(double s, const FKart& k) const; void Melde(int32 Art, int32 Nr, int32 Wert = 0);
	};
	// Fährt viele Rennen ohne Bild und fasst zusammen, ob das Spiel ausgewogen ist
	FString Auswerten(const FStrecke& T, const FFahrwerte& W, int32 Rennen);
}
