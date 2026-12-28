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
	bool bMenue = false; int32 Zeile = 0;
	struct FZeile { FString Name, Wert; };
	TArray<FZeile> Zeilen() const;
private:
	void Oeffnen(bool bAuf); void Aendern(int32 Richtung); void Waehlen(); void Uebernehmen();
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
	UPROPERTY() TObjectPtr<UTexture2D> Schrift; UPROPERTY() TMap<int32, TObjectPtr<UTexture2D>> Items;
	TMap<int32, FZeichen> Zeichen; float M = 1, BildZeit = 0;
	float Breite(const FString& T, float H) const; void Text(const FString& T, float X, float Y, float H, FLinearColor F = FLinearColor::White, float Lage = 0); void Kasten(float X, float Y, float B, float H, FLinearColor F); void Menue(const AKartSteuerung& S); void Karte(const AKartFigur& K); void Tabelle(const AKartFigur& K);
};
