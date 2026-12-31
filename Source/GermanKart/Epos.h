// Spielen übers Internet ohne Portfreigabe: Epic Online Services. Der Gastgeber meldet seinen Raumcode als Lobby an,
// Gäste suchen den Code und schicken ihre Pakete dann über Epic (direkt oder über deren Zwischenserver). Niemand braucht ein Epic-Konto.
#pragma once
#include "CoreMinimal.h"
#include "Interfaces/IPv4/IPv4Endpoint.h"

namespace Epos
{
	bool Moeglich();                 // Zugangsdaten sind im Spiel
	void Hosten(const FString& Code, const FString& Name); // meldet an und öffnet den Raum
	void Suchen(const FString& Code, const FString& Name); // meldet an und sucht den Raum
	void Takt();                     // Gäste: wiederholt die Suche, bis der Raum da ist
	bool Gefunden(FIPv4Endpoint& Gastgeber); // einmal wahr, sobald die Suche Erfolg hatte
	void Ende();                     // Raum schließen, Verbindungen trennen
	bool Ist(const FIPv4Endpoint& E); // Stellvertreter-Adresse für einen Spieler bei Epic (0.0.0.x)
	void Sende(const uint8* D, int32 n, const FIPv4Endpoint& An);
	bool Empfange(uint8* D, int32 Platz, int32& n, FIPv4Endpoint& Von);
	const TCHAR* Stand();            // Zeile für den Raum
}
