#pragma once
// Zeigt alles, was außer dem eigenen Kart im Rennen ist: Gegner, Item-Kisten, Brezeln, Fässer und Gartenzwerge.
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Rennen.h"
#include "Feld.generated.h"

class UStaticMeshComponent; class UInstancedStaticMeshComponent; class UStaticMesh;

UCLASS()
class GERMANKART_API AFeld : public AActor
{
	GENERATED_BODY()
public:
	AFeld();
	void Aufbauen(const GK::FStrecke& T, const TArray<GK::FStarter>& Wer);
	void Besetzen(const TArray<GK::FStarter>& Wer);
	// Setzt die Netze eines Karts: Aufbau, Gepäck, Körper, Kopf, vier Räder. Farbe und Lack hängen am Netz
	static void Einkleiden(const GK::FStarter& S, TConstArrayView<TObjectPtr<UStaticMeshComponent>> Netze);
	// a: Anteil zwischen dem vorigen und dem jetzigen Rechenschritt
	void Zeige(const GK::FRennen& R, const TArray<GK::FKart>& Davor, const GK::FStrecke& T, double a, float Dt);
	FTransform Lage(int32 Nr) const;
	// Regenschirm und Rakete am Kart, auch für das eigene
	void Zubehoer(int32 Nr, const GK::FKart& k, const FTransform& X);
private:
	struct FBild { float Neigung = 0, Lenk = 0, Drift = 0, Kreisel = 0, Ueber = 0, Rad = 0; };
	UPROPERTY() TObjectPtr<USceneComponent> Wurzel; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Halter; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Wippe; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Mann; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Hals; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Rolle;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Schirme; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Raketen;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Glas; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Fragen; UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> Flug;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Teile;
	TArray<FBild> Bilder; TArray<float> Groesse;
	USceneComponent* Punkt(USceneComponent* An, FVector O); UStaticMeshComponent* Netz(USceneComponent* An, const FString& Pfad, float Dreh = -90); UInstancedStaticMeshComponent* Menge(const TCHAR* Pfad, int32 Zahl);
};
