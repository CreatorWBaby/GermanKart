#pragma once
// Das Kart im Spiel: liest die Eingaben, lässt rechnen, zeigt Kart, Kamera, Funken und Spuren und spielt die Geräusche.
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "Strecken.h"
#include "KartFigur.generated.h"

class UStaticMeshComponent; class UCameraComponent; class UInstancedStaticMeshComponent; class UPointLightComponent; class USpotLightComponent; class AFeld; class UBewegung; class UAudioComponent; class USoundBase; class UMaterialInstanceDynamic; class UPostProcessComponent;

UCLASS()
class GERMANKART_API AKartFigur : public APawn
{
	GENERATED_BODY()
public:
	AKartFigur();
	virtual void BeginPlay() override;
	virtual void Tick(float Dt) override;

	GK::FRennen Rennen; TArray<GK::FKart> Vorher; int32 Staerke = 1; float PlatzAnzeige = 0, ZielZeit = 0; int32 PlatzAlt = 0; FString Ruf; float RufZeit = 0;
	GK::FStrecke Strecke; GK::FKart Kart, Davor; GK::FFahrwerte Werte;
	bool bBereit = false, bSelbst = false, bTasten = false, bLenkhilfe = false; double Rennzeit() const { return FMath::Max(0., Kart.Uhr * GK::DT); }
	float LosAnzeige = 0, RundenAnzeige = 0;
	void Neustart();
	void Werkstatt(bool bAuf); void Ankleiden(); // Werkstatt: das eigene Kart dreht sich auf der Strecke vor der Kamera
	bool bWerkstatt = false;
	bool bVorfuehrung = false; FString Ort; // Vorführung: im Titelmenü fährt das Kart von allein
private:
	struct FTeil { FVector Ort = FVector::ZeroVector, Tempo = FVector::ZeroVector; FLinearColor Farbe; float Groesse = 0, Wachs = 0, Rest = 0, Dauer = 1, Schwere = 0; };
	struct FWolke { TArray<FTeil> Teile; int32 Naechstes = 0; };

	UPROPERTY() TObjectPtr<USceneComponent> Wurzel; UPROPERTY() TObjectPtr<USceneComponent> Wippe; UPROPERTY() TObjectPtr<USceneComponent> Mann; UPROPERTY() TObjectPtr<USceneComponent> Hals;
	UPROPERTY() TArray<TObjectPtr<USceneComponent>> Lenkachse; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Rolle;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Netze;
	UPROPERTY() TObjectPtr<UCameraComponent> Kamera; UPROPERTY() TObjectPtr<UPointLightComponent> Schein; UPROPERTY() TObjectPtr<USpotLightComponent> Vorne; UPROPERTY() TObjectPtr<UPostProcessComponent> Bild;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Funken; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Rauch; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Spuren;
	UPROPERTY() TArray<TObjectPtr<UAudioComponent>> Motor; UPROPERTY() TObjectPtr<UAudioComponent> Reifen; UPROPERTY() TObjectPtr<UAudioComponent> Funkeln; UPROPERTY() TObjectPtr<UAudioComponent> Belag; UPROPERTY() TObjectPtr<UAudioComponent> Musik;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> Tempo; UPROPERTY() TMap<FName, TObjectPtr<USoundBase>> Klaenge;
	UPROPERTY() TObjectPtr<AFeld> Feld; UPROPERTY() TObjectPtr<UBewegung> Buehne; float Tauchen = 0; void Meldungen(); void Gegnereffekte(float Dt); float GegnerRest[GK::KARTS] = {}; float ZwergPiep = 0;
	FWolke WF, WR; double Rest = 0, WellenZeit = 0; float LenkWeich = 0, DriftWeich = 0, Neigung = 0, RadWinkel = 0, Kreisel = 0, Ueberschlag = 0, KamGier = 0, KamHoehe = 0, KamWeite = 740, KamFeld = 91.5f, Ruck = 0, Hub = 0, SpurRest = 0, Drehzahl = 0, TempoWeich = 0, FunkRest = 0, RauchRest = 0, FeuerRest = 0; bool bKamNeu = true, bSpur = false; FVector SpurAlt[2]; int32 SpurNr = 0, FunkStufe = 0; float TastenLenkung = 0;

	void Druecken(APlayerController& P); GK::FEingabe Lesen(); void Ereignis(uint32 E); void Aussehen(float Dt, double a); void Verfolgen(float Dt); void Effekte(float Dt); void Klang(float Dt); void Ton(FName N, float Laut = .6f, float Hoehe = 1);
	void Teilchen(FWolke& W, const FVector& Ort, const FVector& Tempo, FLinearColor F, float Groesse, float Dauer, float Schwere = 0, float Wachs = 0); void Zeichne(FWolke& W, UInstancedStaticMeshComponent* C, float Dt, bool bWeich);
	void Schaustellen(float Dt); float SchauZeit = 0, SchauNeu = 1;
	void Probe(float Dt); float ProbeZeit = 0; int32 ProbeBild = 0; double ProbeDrift = 0, ProbeRand = 0; int32 ProbeBilder = 0;
};
