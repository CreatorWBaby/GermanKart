#pragma once
// Lässt alles, was sich an der Strecke von allein bewegt, auf aufgezeichneten Wegen laufen: Riesenrad, Bahnen, Achterbahn, Fontänen.
#include "CoreMinimal.h"
#include "Subsystems/WorldSubsystem.h"
#include "Bewegung.generated.h"

class AActor; class UInstancedStaticMeshComponent;

UCLASS()
class GERMANKART_API UBewegung : public UTickableWorldSubsystem
{
	GENERATED_BODY()
public:
	virtual void OnWorldBeginPlay(UWorld& Welt) override;
	virtual void Tick(float Dt) override;
	virtual TStatId GetStatId() const override { RETURN_QUICK_DECLARE_CYCLE_STAT(UBewegung, STATGROUP_Tickables); }
private:
	struct FWeg { TWeakObjectPtr<AActor> Akteur; double Hz = 10; TArray<FTransform> Punkte; };
	TArray<FWeg> Wege; TArray<FVector> Duesen; TWeakObjectPtr<UInstancedStaticMeshComponent> Tropfen; TArray<FTransform> Lage;
};
