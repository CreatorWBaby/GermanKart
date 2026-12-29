#pragma once
// Spielablauf, Anzeigen am Bildrand und das Menü mit den Grafikeinstellungen.
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "GameFramework/PlayerController.h"
#include "KartSpiel.generated.h"

class AKartFigur; class UTexture2D;

UCLASS()
class GERMANKART_API AKartSpielModus : public AGameModeBase
{
	GENERATED_BODY()
public:
	AKartSpielModus();
};

UCLASS()
class GERMANKART_API AKartSteuerung : public APlayerController
{
	GENERATED_BODY()
public:
	AKartSteuerung();
	virtual void BeginPlay() override;
	virtual void PlayerTick(float Dt) override;
	enum class ESeite : uint8 { Titel, Werkstatt, Einzeln, Cup, Pause, Einstellungen };
	enum class EPunkt : uint8 { Werkstatt, Fahrer, Kart, Reifen, Lack, Lenkhilfe, Einzeln, Cup, Einstellungen, Beenden, WahlCup, WahlOrt, Gegner, Los, Zurueck, Weiterfahren, Neustart, Titel, Grafik, Fenster, Aufloesung, Schaerfe, Fps, VSync };
	struct FZeile { EPunkt Punkt; FString Name, Wert; };
	bool bMenue = false; int32 Zeile = 0, WahlCup = 0, WahlOrt = 0; ESeite Seite = ESeite::Titel; float Laden = 0; // Laden: gleich wird die Strecke gewechselt
	bool bStand = false; // Cup: Gesamtstand statt Rennergebnis zeigen
	TArray<FZeile> Zeilen() const;
	void Wechsle(const FString& Ort); void Nach(); // Nach: weiter nach dem Zieleinlauf
private:
	void Oeffnen(bool bAuf); void Zeige(ESeite S); void Aendern(int32 Richtung); void Waehlen(); void Zurueck(); void Uebernehmen(); FString Ziel; ESeite Vorige = ESeite::Titel;
	int32 Probe = 0; // nur für Testläufe
};

UCLASS()
class GERMANKART_API AKartAnzeige : public AHUD
{
	GENERATED_BODY()
public:
	AKartAnzeige();
	virtual void BeginPlay() override;
	virtual void DrawHUD() override;
private:
	struct FZeichen { float X = 0, Y = 0, B = 0, Vor = 0; };
	UPROPERTY() TObjectPtr<UTexture2D> Schrift; UPROPERTY() TMap<int32, TObjectPtr<UTexture2D>> Items; UPROPERTY() TMap<FString, TObjectPtr<UTexture2D>> Vorschau; void Bild(const FString& Ort, float X, float Y, float B, float H, bool An); void Stand();
	TMap<int32, FZeichen> Zeichen; float M = 1, BildZeit = 0;
	float Breite(const FString& T, float H) const; void Text(const FString& T, float X, float Y, float H, FLinearColor F = FLinearColor::White, float Lage = 0); void Kasten(float X, float Y, float B, float H, FLinearColor F); void Werkstatt(const AKartSteuerung& S); void Menue(const AKartSteuerung& S); void Karte(const AKartFigur& K); void Tabelle(const AKartFigur& K);
};
