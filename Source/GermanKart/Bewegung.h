#pragma once
// Lässt alles, was sich an der Strecke von allein bewegt, auf aufgezeichneten Wegen laufen: Riesenrad, Bahnen, Achterbahn, Fontänen.
// Was an der Rennuhr hängt (Fässer, Hämmer, Züge, Schranken, Kran), stellt Geraete().
#include "CoreMinimal.h"
#include "KartRechnung.h"
#include "Subsystems/WorldSubsystem.h"
#include "Bewegung.generated.h"

class AActor; class USceneComponent; class UInstancedStaticMeshComponent; class UMaterialInstanceDynamic;

UCLASS()
class GERMANKART_API UBewegung : public UTickableWorldSubsystem
{
	GENERATED_BODY()
public:
	virtual void OnWorldBeginPlay(UWorld& Welt) override;
	virtual void Tick(float Dt) override;
	virtual TStatId GetStatId() const override { RETURN_QUICK_DECLARE_CYCLE_STAT(UBewegung, STATGROUP_Tickables); }
	// t: Rennuhr in Sekunden. Karten: Lage aller Karts, Haengt: ob der Kran sie gerade hält
	void Geraete(const GK::FStrecke& T, double t, bool bFinale, const TArray<FTransform>& Karts, const TArray<bool>& Haengt);
	static void Schattenmass(USceneComponent* An, float g); // geschrumpfte Karts werfen kleinere Schatten
	static void Bodenschatten(USceneComponent* An, float Breit, float Lang, const FVector& Ort = FVector::ZeroVector); // halbe Maße in cm, Lang entlang der x-Achse
	FString Pruefen(bool bAnfang); // Selbstprüfung für Testfahrten: Was steht still, welche Modelle fehlen?
private:
	TMap<TWeakObjectPtr<AActor>, FTransform> Vorher;
	struct FGeraet { TWeakObjectPtr<AActor> Akteur; FString Art; int32 Nr = 0; double Lim = 0; FTransform Grund; TWeakObjectPtr<UMaterialInstanceDynamic> Farbe; }; TArray<FGeraet> Teile; TArray<TWeakObjectPtr<AActor>> Greifer;
	struct FWeg { TWeakObjectPtr<AActor> Akteur; double Hz = 10; TArray<FTransform> Punkte; };
	// Viele gleiche Teile mit eigenem Weg: Brunnentropfen, Wasserfall, Sitze im Kettenkarussell. Neu: hier fängt ein Teil von vorn an
	struct FSchwarm { TWeakObjectPtr<UInstancedStaticMeshComponent> Netz; double Hz = 12; int32 Zahl = 0; TArray<FTransform3f> Punkte; TBitArray<> Neu; }; TArray<FSchwarm> Schwaerme;
	TArray<FWeg> Wege; TArray<FVector> Duesen; TWeakObjectPtr<UInstancedStaticMeshComponent> Tropfen; TArray<FTransform> Lage; TArray<TWeakObjectPtr<AActor>> Autos; bool bAutosDa = false;
};
