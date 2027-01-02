#pragma once
// Streckendaten, Fahrphysik und Rundenzählung. Kennt keine Grafik und keine Unreal-Objekte.
// Rechnet in festen Schritten (60 pro Sekunde), damit später auch ein Server genau dasselbe ausrechnen kann.
// Maße in Metern. x/z ist der Boden, y die Höhe. s = Meter entlang der Strecke, d = Meter quer dazu (rechts positiv).
#include "CoreMinimal.h"

namespace GK
{
	constexpr int32 HZ = 60, COUNTDOWN = 4 * HZ, SCHAU = 6 * HZ; // Schau: so lange liegt vor dem Countdown die Streckenübersicht auf dem Bild
	constexpr double DT = 1.0 / HZ;
// Alle Strecken sind in der Fläche um diesen Faktor geweitet: breiter und länger. Die Karten selbst streckt Werkzeug/unreal/weiten.py, die Höhen bleiben
constexpr double WEIT = 1.25;
	constexpr double LEER = -1000;

	struct FPunkt { double x = 0, y = 0, z = 0, hw = 0, tx = 0, tz = 1, k = 0, q = 0; }; // q: Querneigung, rechts höher ist positiv
	struct FStelle { double s = 0, d = 0, x = 0, y = 0, z = 0, len = 0, w = 0, r = 0, h = 0, von = -99, bis = 99, v = 0, Takt = 1, Phase = 0, Seite = 0, Weite = 0; bool Finale = false, Pendel = false, Vorher = false; bool Da(bool bLetzte) const { return bLetzte ? !Vorher : !Finale; } }; // Vorher: nur bis zur letzten Runde da. Finale: erst in der letzten Runde da. Pendel: schwingt über der Straße
	struct FAbschnitt { double s = 0, len = 0, h = 0; bool Unter = false; int32 Art = 0; }; // Unter: Fahrt unter Wasser. Art: Untergrund, siehe Grund
	struct FKranluecke { double s0 = 0, s1 = 0, Mitte = 0, Griff = 0; };
	struct FAbkuerzung { double s0 = 0, s1 = 0, d0 = 0, d1 = 0, x1 = 0, y1 = 0, z1 = 0, Dauer = 1, Hoch = 4; bool Finale = false; }; // Finale: öffnet erst in der letzten Runde
	// Fahrplan von Hämmern und Zügen. Alles hängt nur an der Rennuhr, deshalb ist es für jeden überall gleich
	constexpr double HAMMER_T = 4.6, HAMMER_WARN = 1.9, HAMMER_ZU = 2.5, HAMMER_UNTEN = 2.68, HAMMER_AUF = 3.7, ZUG_T = 9, ZUG_WARN = 2.4, ZUG_V = 24, ZUG_LEN = 17, ZUG_VON = -31, ZUG_HALB = 1.7, KRAN_T = 2.5;
	double HammerUnten(const FStelle& h, double t); bool HammerWarnt(const FStelle& h, double t); double FassQuer(const FStelle& r, double t); constexpr double PENDEL_HOCH = 13, PENDEL_LANG = 11.5; double RolleHoch(const FStelle& r, double t); // Mitte von Fass oder Pendel über der Straße
	 double ZugSpitze(const FStelle& z, double t); inline bool ZugWarnt(const FStelle& z, double t) { return ZugSpitze(z, t) - ZUG_LEN < 13; }

	// Katapultfelsen: ab FELS_AB in der Luft, bei FELS_AUF schlägt er ein, bei FELS_WEG ist er zerbröselt. Fontäne: Höhe 0 bis 1
	constexpr double FELS_AB = 1.3, FELS_AUF = 2.68, FELS_WEG = 3.9, GEYSIR_T = 4; double FelsTakt(const FStelle& f, double t); double GeysirHoch(const FStelle& f, double t);

	// Fahrzeuge auf der Strecke. Auch sie hängen nur an der Rennuhr und sind online für alle am selben Ort
	struct FAuto { int32 Art = 0; double s0 = 0, len = 0, v = 0, Phase = 0, Halb = 2.5, Breit = 1.2, Hoch = 2; int32 Seite = 1; }; // Seite: 1 rechts in Fahrtrichtung, -1 links und entgegen
	struct FAutoart { const TCHAR* Netz; double Halb, Breit, Hoch, v; }; const TArray<FAutoart>& Autoarten();

	struct FStrecke
	{
		int32 N = 0; double Schritt = 1, Laenge = 1, Rand = 4;
		TArray<double> X, Y, Z, Hw, Tx, Tz, K, Quer;
		TArray<FStelle> Schanzen, Schub, Hindernisse, Oel, Kisten, Rollen, Haemmer, Zuege, Baender, Raeder, Felsen, Geysire, Inseln, Grate, Muenzen; /* Muenzen: SPX Coins, jeder sammelt seine eigenen */ // Felsen: Ziele der Katapulte. Geysire: Fontänen in der Fahrbahn. Raeder: liegende Zahnräder, die das Kart mitdrehen
		TArray<FAbschnitt> Wasser, Tunnel, Eis, Belag; TArray<FAbkuerzung> Kurz; bool bKran = false; FKranluecke Kran;
		FString Titel, Land, Hinweis; bool bNacht = false, bSchnee = false, bArena = false; int32 Runden = 3, Fassung = 1; /* kurze Strecken fahren mehr, lange weniger Runden */ double Pegel = -1e6; // Pegel: Höhe des Wassers
		TArray<FAuto> Verkehr; double AutoOrt(const FAuto& a, double t, double* Gross = nullptr) const; double AutoQuer(const FAuto& a, double s) const { return a.Seite * Punkt(s).hw * .5; } void VerkehrPlanen(const FString& Name);
		double Innen = 0, Aussen = 0; TArray<FStelle> Herzen; // Arena: freier Kreis in der Mitte, Rand außen, Plätze der Lebkuchenherzen

		bool Laden(const FString& Datei); void Weiten(); void MuenzenLegen();
		FPunkt Punkt(double s) const;
		void Ort(double s, double d, double& x, double& y, double& z, double& Richtung) const;
		void Suche(double x, double z, double sAlt, double& s, double& d, FPunkt& p) const;
		double Boden(double s, double d) const; double Hang(const FPunkt& p, double d) const { return p.q * FMath::Clamp(d, -p.hw - Rand - 1, p.hw + Rand + 1); } // Inseln: runde Verkehrsinseln, an denen man links oder rechts vorbeifährt
		// Grate: Trennwände, die die Strecke in zwei Wege teilen. Grat nennt die Wand an der Stelle s und ihre halbe Dicke, Gasse schiebt eine Querlage auf ihre Seite der Wand
		const FStelle* Grat(double s, double& Halb) const; double Gasse(double s, double d, double Platz, double Seite = 0) const;
		double Welle(double s, double d, double t) const;
		bool Luecke(double s) const; // Loch in der Strecke, über das der Kran hebt
		const FAbschnitt* Schwimmt(double s) const; const FAbschnitt* Taucht(double s) const;
		const FAbschnitt* Finde(const TArray<FAbschnitt>& L, double s) const; int32 Grund(double s) const { const FAbschnitt* a = Finde(Belag, s); return a ? a->Art : 0; } // 0 fest, 1 Erde, 2 Schotter und Kies, 3 Schnee, 4 Sand
		FString Zeitname(const FString& O) const { return Fassung > 1 ? FString::Printf(TEXT("%s_%d"), *O, Fassung) : O; } // umgebaute Strecken fangen mit neuen Bestzeiten an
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

	enum EVonWo : int32 { V_PAD = 4, V_START, V_TRICK, V_WURST, V_KAFFEE };
	enum EEreignis : uint32 { E_HUEPF = 1, E_SCHUB = 2, E_WAND = 4, E_RUNDE = 8, E_LANDUNG = 16, E_START = 32, E_ZAEHL = 64, E_STUFE = 128, E_DREHER = 256, E_PLATSCH = 512, E_ZURUECK = 1024, E_REMPLER = 2048, E_KRAN = 4096, E_FLUG = 8192, E_PLATT = 16384, E_AB = 32768 };
	struct FKart; double Wanken(const FKart& k); double Groesse(const FKart& k); // .5, solange man nach dem Blitz klein ist // Schräglage in Grad, wenn der Motor beim Start abgesoffen ist
	constexpr double UMLEITUNG_T = 3, UHR_T = 9, ZETTEL_AN = 4.5, ZETTEL_T = 5.9, ZETTEL_DREH = 1.1, ZETTEL_RUHE = 30; // Dauer der Items in Sekunden; beim Blitz (Zettel) zieht erst das Gewitter auf, nach dem Einschlag dreht man sich ZETTEL_DREH Sekunden und schrumpft dabei, am Ende von ZETTEL_AN wächst man zurück

	struct FKart
	{
		int32 Uhr = 0;
		double x = 0, y = 0, z = 0, Gier = 0, v = 0, kx = 0, kz = 0, vy = 0, s = 0, d = 0, Weg = 0;
		double Lenk = 0, Dreh = 0, Quer = 0, Gleit = 0, Ladung = 0, Schub = 0, Dreher = 0, Schutz = 0, Weg0 = 0, Heben = 0, Gehalten = 0, Gebremst = 0, Sicher = 0;
		int32 SchubArt = 0; // woher der letzte Schub kam: 1 bis 3 Driftstufe, sonst EVonWo. Nur für den Klang
		int32 Drift = 0, Runde = 0, Hoechste = 0; bool Luft = false, Trick = false, ImGras = false, ImWasser = false; uint8 Vorher = 0;
		double RundenStart = 0, Letzte = 0, Beste = 0;
		uint32 Ereignisse = 0;
		// Nur im Rennen mit Gegnern: Items, Platz und Zielzeit
		double Schirm = 0, Rakete = 0, Blitz = 0, Los = 0, Fertig = 0, Faktor = 1, Masse = 1, Endtempo = 1, Anzug = 1, Wendig = 1, Gras = .5, Lade = 1, Nass = 0, Eis = 0, Sprung = 0, Hilft = 0, Aufholen = 0; bool Letzter = false; /* hat die Rakete als Letzter bekommen */ bool Hilfe = false; // aus Kart und Reifen, dazu die Lenkhilfe
		 int32 Item = 0, ItemN = 0, Platz = 1; bool Wunsch = false, Finale = false;
		// Kran, Abkürzung und Hammer
		double Kran = 0, KranS = 0, KranD = 0, Flug = 0, FlugS = 0, fx = 0, fy = 0, fz = 0, Platt = 0; int32 FlugNr = 0; bool Fest() const { return Weg0 > 0 || Heben > 0 || Kran > 0 || Flug > 0 || Raus > 0; }
		// Magnet, Umleitung, Kuckucksuhr und Strafzettel. Raus: von der Kehrmaschine geholt (Rennzeit). Herz: Lebkuchenherzen im Arena-Kampf
		double Zug = 0, Langsam = 0, Wirr = 0, Kuckuck = 0, KuckuckS = 0, Zettel = 0, ZettelS = 0, Raus = 0, HerzS = 0; int32 Herz = 0, Team = 0;
		int32 StufeJetzt(const FFahrwerte& W) const { return Ladung >= W.Stufe[2] ? 3 : Ladung >= W.Stufe[1] ? 2 : Ladung >= W.Stufe[0] ? 1 : 0; }
	};

	void Aufstellen(FKart& k, const FStrecke& T, double Hinten, double Seite);
	void Schritt(FKart& k, const FStrecke& T, const FFahrwerte& W, const FEingabe& E, double WellenZeit);
	void Schleudern(FKart& k, double Zeit);
	double DriftBasis(const FKart& k, const FStrecke& T, const FFahrwerte& W);
	// Einfacher Selbstfahrer für Tests
	FEingabe Selbstfahrer(const FKart& k, const FStrecke& T, const FFahrwerte& W);
}
