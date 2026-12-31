#pragma once
// Online-Räume: Einer ist Gastgeber und rechnet das Rennen, die anderen schicken nur Lenkung und Tasten.
// Damit es sich trotzdem sofort anfühlt, rechnet jeder Gast sein Bild voraus und gleicht es mit dem Stand des Gastgebers ab.
// Alles wird laufend wiederholt gesendet, deshalb schadet ein verlorenes Paket nicht.
#include "CoreMinimal.h"
#include "Strecken.h"
#include "Interfaces/IPv4/IPv4Endpoint.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Online.generated.h"

class FSocket;

UCLASS()
class GERMANKART_API UOnline : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	enum class ERolle : uint8 { Aus, Suche, Gast, Gastgeber }; enum class EPhase : uint8 { Raum, Rennen };
	struct FSpieler { FString Name; GK::FStarter Wer; bool Hilfe = false, Bereit = false; int32 Geladen = 0; double Zuletzt = 0; uint32 Kennung = 0; int32 Team = 0; FIPv4Endpoint Adresse; int32 Neuester = -1; GK::FEingabe E[256], Letzte; int32 Takt[256]; int32 Stelle = -1; double Budget = 0; };
	virtual void Deinitialize() override { Verlassen(); Super::Deinitialize(); }

	ERolle Rolle = ERolle::Aus; EPhase Phase = EPhase::Raum; FString Code, Fehler; TArray<FSpieler> Spieler; int32 Nummer = 0, Ich = 0, Staerke = 1; bool Bereit = false; // Nummer: das wievielte Rennen in diesem Raum. Spieler[0] ist der Gastgeber
	GK::EArt Art = GK::A_EINZELN; GK::ERegel Regel = GK::R_RENNEN; int32 Cup = 0, Lauf = 0, Groesse = 6; int32 Wechsel = 0; // Einstellungen im Raum. Wechsel: 1 ein neues Rennen beginnt, 2 zurück in den Raum. Holt die Steuerung ab
	bool Aktiv() const { return Rolle == ERolle::Gast || Rolle == ERolle::Gastgeber; } bool Chef() const { return Rolle == ERolle::Gastgeber; } bool Gast() const { return Rolle == ERolle::Gast; }
	bool Teamrennen() const { return Art == GK::A_EINZELN && Regel == GK::R_TEAM; } int32 Plaetze() const { return Teamrennen() ? Groesse * 2 : GK::KARTS; } TArray<uint8> Teamplan() const; void Groessenwahl(int32 R); // Groesse: Spieler je Team, 1 gegen 1 bis 6 gegen 6. Wird nie kleiner, als Leute im Raum sind
	FString Adresse() const; // eigene Adresse im Heimnetz
	bool Oeffnen(); void Beitreten(const FString& RaumCode, const FString& Ziel); void Verlassen(); void Takt(double Jetzt);
	void Starten(); void Weiter(int32 Land = -1); void ZumRaum(); void Gezaehlt(); // nur Gastgeber
	void Angekommen() { Geladen = Nummer; Gestartet = Jetzt; StandTakt = -1; MeldungBis = -1; StandNeu = false; Verlauf.Reset(); for (FSpieler& s : Spieler) { s.Neuester = -1; s.Letzte = GK::FEingabe(); for (int32& t : s.Takt) t = -1; } }

	// Im Rennen. Schritt: gemeinsame Zählung aller Rechenschritte seit dem Start
	bool AlleDa() const; int32 Fehlen() const; GK::FEingabe Eingabe(int32 Kart, int32 Schritt); void Stand(const GK::FRennen& R, int32 Schritt);
	void Sende(int32 Schritt, const GK::FEingabe& E); bool Neu(GK::FRennen& R, int32& Schritt, TArray<GK::FMeldung>& Meldungen); int32 Vorsprung = 3; double Letztes() const { return Jetzt - StandZeit; }
private:
	FSocket* S = nullptr; double Jetzt = 0, NaechsterRuf = 0, Gestartet = 0, StandZeit = 0, SucheBis = 0; FIPv4Endpoint Host, EposHost; FString Zieladresse; uint32 Kennung = 0; int32 Geladen = 0, Port = 0; uint16 PaketNr = 0;
	struct FTeile { uint16 Nr = 0; TArray<TArray<uint8>> T; int32 Da = 0; } Puzzle; TArray<uint8> StandDaten; bool StandNeu = false; int32 StandTakt = -1, MeldungBis = -1; GK::FEingabe Gesendet[16];
	struct FAlt { int32 Takt; GK::FMeldung M; }; TArray<FAlt> Verlauf; // Meldungen der letzten Schritte, werden mehrfach mitgeschickt
	struct FSpaeter { double Wann; TArray<uint8> D; FIPv4Endpoint An; }; TArray<FSpaeter> Spaeter; int32 Verzug = -1; // nur für Tests: schlechte Leitung nachstellen
	void Raus(const TArray<uint8>& D, const FIPv4Endpoint& An); void Empfangen(const uint8* D, int32 n, const FIPv4Endpoint& Von); void Raum(); void Hallo(); void Suchen(); bool Offen(int32 P); void Feld(); int32 Tausche(int32 i) const { return Rolle != ERolle::Gast ? i : i == Ich ? 0 : i == 0 ? Ich : i; }
};
