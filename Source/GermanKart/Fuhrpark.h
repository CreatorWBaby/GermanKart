#pragma once
// Alle Fahrer, Karts, Reifen und Lacke mit ihren Fahrwerten. Kennt keine Grafik.
#include "KartRechnung.h"
#include "Math/RandomStream.h"

namespace GK
{
	struct FFahrer { const TCHAR* Name; const TCHAR* Beruf; uint32 Farbe; };
	struct FBauart { const TCHAR* Name; const TCHAR* Info; double Werte[4]; double Gras = 0, Lade = 1; int32 Nass = 0, Eis = 0; double Sprung = 0; }; // Werte: Tempo, Beschleunigung, Lenkung, Gewicht (0 = mittel). Dazu Tempo im Gras (Zuschlag), Driftladung, Punkte auf Wasser und Eis und längerer Schub nach Sprüngen
	const TArray<FFahrer>& AlleFahrer(); const TArray<FBauart>& AlleKarts(); const TArray<FBauart>& AlleReifen(); const TArray<const TCHAR*>& AlleLacke(); int32 LackPreis(int32 Lack); // in SPX Coins, 0 = von Anfang an da
	const TArray<FBauart>& AlleMotoren(); const TArray<FBauart>& AlleFahrwerke(); const TArray<FBauart>& AlleAero(); const TArray<FBauart>& AlleAuspuffe();

	// Baukasten: jedes Fahrzeug besteht aus Karosserie, Front und Heck, die innerhalb einer Klasse frei getauscht werden. Der Rest passt überall
	enum ETeil : int32 { T_KART, T_FRONT, T_HECK, T_MOTOR, T_FAHRWERK, T_AERO, T_AUSPUFF, T_REIFEN, T_LACK, T_ZAHL };
	int32 Klasse(int32 Kart); const TCHAR* Klassenname(int32 Klasse); int32 TeilZahl(ETeil T); const TCHAR* TeilName(ETeil T, int32 i); const TCHAR* TeilInfo(ETeil T, int32 i); int32 TeilPreis(ETeil T, int32 i); FString TeilId(ETeil T, int32 i); // Preis in SPX Coins. Wer ein Fahrzeug kauft, hat Karosserie, Front und Heck davon
	double Fahrhoehe(int32 Fahrwerk); // in Metern über normal

	// Lage und Größe der Räder. Gleiche Zahlen wie STAND in karts.js. Zweirad: beide Räder in der Mitte, es legt sich in die Kurve
	struct FStand { double vx = .69, vz = .78, vr = 1, hx = .7, hz = -.72, hr = 1.12, Breit = 1, Gepaeck = 0; bool Zweirad() const { return vx == 0; } };
	const FStand& Stand(int32 Kart);

	// Wer mit welchem Kart am Start steht
	struct FStarter
	{
		int32 Fahrer = 0, Kart = 0, Reifen = 0, Lack = 0, Front = -1, Heck = -1, Motor = 0, Fahrwerk = 0, Aero = 0, Auspuff = 0; // Front und Heck: -1 = passend zur Karosserie
		int32 Vorn() const { return Front < 0 ? Kart : Front; } int32 Hinten() const { return Heck < 0 ? Kart : Heck; }
		int32 Teil(ETeil T) const { const int32 L[T_ZAHL] = { Kart, Vorn(), Hinten(), Motor, Fahrwerk, Aero, Auspuff, Reifen, Lack }; return L[T]; } void Setze(ETeil T, int32 i); void Richten(); // Richten: Teile aus einer fremden Klasse fallen weg
		double Wert(int32 i) const; double Belag(int32 i) const; double Lade() const; double Sprung() const; FStand Raeder() const; // Belag: Punkte auf Gras, Wasser und Eis
		void Anwenden(FKart& k) const;
	};
	// Füllt das Feld mit zufälligen Gegnern auf. Kein Fahrer und kein Kart kommt doppelt vor
	void Auffuellen(TArray<FStarter>& Wer, int32 Zahl, FRandomStream& Z);
}
