#pragma once
// Streckendaten, Fahrphysik und Rundenzählung. Kennt keine Grafik und keine Unreal-Objekte.
// Rechnet in festen Schritten (60 pro Sekunde), damit später auch ein Server genau dasselbe ausrechnen kann.
// Maße in Metern. x/z ist der Boden, y die Höhe. s = Meter entlang der Strecke, d = Meter quer dazu (rechts positiv).
#include "CoreMinimal.h"

namespace GK
{
	constexpr int32 HZ = 60;
	constexpr double DT = 1.0 / HZ;
	constexpr double LEER = -1000;

	struct FPunkt { double x = 0, y = 0, z = 0, hw = 0, tx = 0, tz = 1, k = 0; };
	struct FStelle { double s = 0, d = 0, x = 0, y = 0, z = 0, len = 0, w = 0, r = 0, h = 0, von = -99, bis = 99; };
	struct FAbschnitt { double s = 0, len = 0, h = 0; };

	struct FStrecke
	{
		int32 N = 0; double Schritt = 1, Laenge = 1, Rand = 4;
		TArray<double> X, Y, Z, Hw, Tx, Tz, K;
		TArray<FStelle> Schanzen, Schub, Hindernisse, Oel, Kisten;
		TArray<FAbschnitt> Wasser, Tunnel;

		bool Laden(const FString& Datei);
		FPunkt Punkt(double s) const;
		void Ort(double s, double d, double& x, double& y, double& z, double& Richtung) const;
		void Suche(double x, double z, double sAlt, double& s, double& d, FPunkt& p) const;
		double Boden(double s, double d) const;
		double Welle(double s, double d, double t) const;
		const FAbschnitt* Finde(const TArray<FAbschnitt>& L, double s) const;
	};

	enum ETaste : uint8 { GAS = 1, BREMSE = 2, DRIFT = 4, ZURUECK = 8, NUTZEN = 16 };
	struct FEingabe { double Lenkung = 0; uint8 Tasten = 0; };

	// Alle Werte, an denen das Fahrgefühl hängt
	struct FFahrwerte
	{
		double Tempo = 29.7, Beschleunigung = 17, Drehung = 1.5;
		double DriftVon = .3, DriftBis = .95, DriftRein = .4, DriftRaus = .36, DriftQuer = .33;
		double Stufe[3] = { 1.4, 2.7, 5.0 }, Schub[3] = { .7, 1.2, 1.9 };
	};

	enum EEreignis : uint32 { E_HUEPF = 1, E_SCHUB = 2, E_WAND = 4, E_RUNDE = 8, E_LANDUNG = 16, E_START = 32, E_ZAEHL = 64, E_STUFE = 128, E_DREHER = 256, E_PLATSCH = 512, E_ZURUECK = 1024, E_REMPLER = 2048 };

	struct FKart
	{
		int32 Uhr = 0;
		double x = 0, y = 0, z = 0, Gier = 0, v = 0, kx = 0, kz = 0, vy = 0, s = 0, d = 0, Weg = 0;
		double Lenk = 0, Dreh = 0, Quer = 0, Gleit = 0, Ladung = 0, Schub = 0, Dreher = 0, Schutz = 0, Weg0 = 0, Heben = 0, Gehalten = 0, Gebremst = 0, Sicher = 0;
		int32 Drift = 0, Runde = 0, Hoechste = 0; bool Luft = false, Trick = false, ImGras = false, ImWasser = false; uint8 Vorher = 0;
		double RundenStart = 0, Letzte = 0, Beste = 0;
		uint32 Ereignisse = 0;
		// Nur im Rennen mit Gegnern: Items, Platz und Zielzeit
		double Schirm = 0, Rakete = 0, Blitz = 0, Los = 0, Fertig = 0, Faktor = 1, Masse = 1; int32 Item = 0, ItemN = 0, Platz = 1; bool Wunsch = false;
		int32 StufeJetzt(const FFahrwerte& W) const { return Ladung >= W.Stufe[2] ? 3 : Ladung >= W.Stufe[1] ? 2 : Ladung >= W.Stufe[0] ? 1 : 0; }
	};

	void Aufstellen(FKart& k, const FStrecke& T, double Hinten, double Seite);
	void Schritt(FKart& k, const FStrecke& T, const FFahrwerte& W, const FEingabe& E, double WellenZeit);
	void Schleudern(FKart& k, double Zeit);
	double DriftBasis(const FKart& k, const FStrecke& T, const FFahrwerte& W);
	// Einfacher Selbstfahrer für Tests
	FEingabe Selbstfahrer(const FKart& k, const FStrecke& T, const FFahrwerte& W);
}
