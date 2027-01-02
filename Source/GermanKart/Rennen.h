#pragma once
// Das ganze Rennen als reine Rechnung: Gegner, Rempler, Item-Kisten, Items, Platzierung und Zieleinlauf.
// Kennt wie KartRechnung keine Grafik, damit später auch ein Server genau dasselbe ausrechnen kann.
#include "Fuhrpark.h"
#include "Math/RandomStream.h"

namespace GK
{
	enum EItem : int32 { I_KEINS = 0, I_WURST = 1, I_BREZEL = 2, I_SEIL = 3, I_FASS = 4, I_SCHIRM = 5, I_BLITZER = 6, I_RAKETE = 7, I_ZWERG = 8, I_SCHILD = 9, I_UHR = 10, I_KAFFEE = 11, I_ZETTEL = 12, I_ZAHL = 13 };
	enum ERegel : int32 { R_RENNEN, R_KO, R_TEAM, R_ARENA, R_ZEIT, R_SCHULE }; // Schule: Fahrschule mit der Fahrlehrerin. K.-o.: der Letzte fliegt. Team: Nord gegen Süd. Arena: Lebkuchenherzen sammeln. Zeit: allein gegen die Uhr
	constexpr int32 KARTS = 12;
	constexpr double KO_START = 24, KO_TAKT = 11, JAGD_T = 150, JAGD_NEU = 7, JAGD_GOLD = 25, HERZ_T = 14, SCHILD_T = 26, SCHILD_FLUG = .8; constexpr int32 JAGD_START = 3, JAGD_WERT = 5;
	constexpr double MUENZ_T = 16; // so lange dauert es, bis eine eingesammelte Münze nachwächst
	int32 PunkteFuer(int32 Platz);
	const TCHAR* ItemName(int32 Item);

	struct FGeschoss { int32 Id = 0, Art = 0, Von = -1, Ziel = -1, Prall = 0; double x = 0, z = 0, s = 0, vx = 0, vz = 0, Leben = 0, Tempo = 0; int32 Wert = 1; }; // Art: 0 Brezel, 1 Fass, 2 Zwerg, 3 Umleitungsschild, 4 Lebkuchenherz (Wert 5: golden)
	enum EMeldung : int32 { M_KISTE, M_NUTZEN, M_TREFFER, M_SCHIRM, M_ZIEL, M_KNALL, M_UHR, M_UMLEITUNG, M_HERZ, M_GOLD, M_RAUS, M_TAT, M_KLAU }; // Tat: Nr hat jemanden mit Geschossart Wert getroffen
	struct FMeldung { int32 Art = 0, Nr = 0, Wert = 0; double x = 0, y = 0, z = 0; };

	struct FRennen
	{
		TArray<FKart> K; TArray<FGeschoss> G; TArray<double> Kisten; TArray<int32> Folge; TArray<FMeldung> Meldungen; TArray<FStarter> Wer;
		int32 Staerke = 1; // Gegner: 0 leicht, 1 mittel, 2 stark
		ERegel Regel = R_RENNEN; int32 Runden = 3, TeamIch = 0, Feldzahl = 0; TArray<uint8> Teams; /* online: Größe des Felds und Team je Kart */ bool bEnde = false, bGast = false; /* Gast: rechnet online nur voraus, Items verteilt der Gastgeber */ TArray<double> HerzT; TArray<bool> Mensch; // Mensch: wird von einem Spieler gefahren, sonst vom Rechner

		void Start(const FStrecke& T, const FFahrwerte& W, int32 Keim, int32 Stufe, const TArray<FStarter>& Feld, ERegel Art = R_RENNEN, const TArray<bool>* Leute = nullptr);
		const TCHAR* Name(int32 Nr) const { return AlleFahrer()[Wer[Nr].Fahrer].Name; }
		// Ein Schritt für alle. Kart 0 ist der Mensch, außer er ist im Ziel oder bKi ist gesetzt
		void Schritt(const FEingabe& Eingabe, double WellenZeit, bool bKi = false) { Schritt(TConstArrayView<FEingabe>(&Eingabe, 1), WellenZeit, bKi); }
		void Schritt(TConstArrayView<FEingabe> Eingaben, double WellenZeit, bool bKi = false); // je Mensch eine Eingabe
		bool Fertig(int32 i) const { return K[i].Fertig > 0 || K[i].Raus > 0 || bEnde; }
		// K.-o.: wie viele noch fahren, wann die Kehrmaschine kommt und wer dann dran ist. Arena: Restzeit. Team: Punkte nach dem Stand gerade
		int32 Aufholziel() const { return FMath::Clamp(Noch() / 2, 1, 6); } // bis zu diesem Platz zieht die Rakete den Letzten
		int32 Noch() const { int32 n = 0; for (const FKart& k : K) n += !(k.Raus > 0); return n; }
		double KoZeit() const { return KO_START + (K.Num() - Noch()) * KO_TAKT - K[0].Uhr * DT; } int32 Letzter() const { for (int32 i = Folge.Num() - 1; i >= 0; i--) if (!(K[Folge[i]].Raus > 0)) return Folge[i]; return 0; }
		double Rest() const { return FMath::Clamp(JAGD_T - K[0].Uhr * DT, 0., JAGD_T); } void TeamPunkte(int32 (&P)[2]) const; int32 TeamSieger() const;
		bool Gegen(int32 a, int32 b) const { return a != b && (Regel != R_TEAM || K[a].Team != K[b].Team); }
		// Zeit eines Karts in Sekunden, bei noch Fahrenden hochgerechnet
		double Zeit(int32 Nr) const;
		// Meter bis zum Gartenzwerg, der dieses Kart jagt, oder -1
		double Verfolger(int32 Nr) const;
		FEingabe Denke(int32 i); // Fahrer für die Gegner, für Tests auch für den Menschen
		int32 Vergeben[3][I_ZAHL] = {}, Treffer = 0; // Zähler für die Auswertung
		const FStrecke* T = nullptr;
	private:
		struct FHirn { int32 Weg = -1; double Spur = 0, Warte = 0, Form = 0; int32 Fest = 0; bool Halt = false; double Denk = 0, Zurueck = 0, Klemmt = 0, Steht = 0, WegAlt = 0, Dreh = 0, Zx = 0, Zz = 0; int32 Opfer = -1; bool Ziel = false; };
		FFahrwerte W; TArray<FHirn> H; FRandomStream Z; int32 Naechste = 1; double Welle = 0;
		void Nutzen(int32 i, bool Hinten); void Geben(int32 i); void Treffen(int32 i, double Dauer = 1.1, int32 Von = -1, int32 Art = -1); void Verliere(int32 i); void Nimm(int32 i, int32 n); void Klau(int32 i, int32 j); void Knall(int32 i); void Jagd(); void Fegen(); FEingabe Jage(int32 i); double Driftlenkung(const FKart& k, double w) const; void Karts(); void Geschosse(); void Reihen(); int32 Vor(int32 i, double Weit) const; double Rel(double s, const FKart& k) const; void Melde(int32 Art, int32 Nr, int32 Wert = 0);
	};
	// Fährt viele Rennen ohne Bild und fasst zusammen, ob das Spiel ausgewogen ist
	FString Auswerten(const FStrecke& T, const FFahrwerte& W, int32 Rennen, ERegel Regel = R_RENNEN);
}
