#pragma once
// Zeigt alles, was außer dem eigenen Kart im Rennen ist: Gegner, Item-Kisten, Brezeln, Fässer und Gartenzwerge.
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Geist.h"
#include "Rennen.h"
#include "Feld.generated.h"

class UStaticMeshComponent; class UInstancedStaticMeshComponent; class UStaticMesh;

UCLASS()
class GERMANKART_API AFeld : public AActor
{
	GENERATED_BODY()
public:
	AFeld();
	void Aufbauen(const GK::FStrecke& T, const TArray<GK::FStarter>& Wer, int32 Zahl);
	void Besetzen(const TArray<GK::FStarter>& Wer);
	// Setzt die Netze eines Karts: Aufbau, Gepäck, Körper, Kopf, vier Räder. Farbe und Lack hängen am Netz
	static void Einkleiden(const GK::FStarter& S, TConstArrayView<TObjectPtr<UStaticMeshComponent>> Netze, bool Eigenes = false);
	// a: Anteil zwischen dem vorigen und dem jetzigen Rechenschritt. Versatz: online weich ausgeglichene Abweichung je Kart (x, y, z, Gier)
	void Zeige(const GK::FRennen& R, const TArray<GK::FKart>& Davor, const GK::FStrecke& T, double a, float Dt, const TArray<FVector4>& Versatz);
	FTransform Lage(int32 Nr) const { return Lagen[Nr]; }
	// Alles, was gerade am Kart hängt, auch am eigenen: Schirm, Rakete, Uhr, Schild, Strafzettel, Fahne, Magnet und Käfer
	void Zubehoer(int32 Nr, const GK::FRennen& R, const FTransform& X, float Dt);
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Eigenkopf; // Kopf des eigenen Fahrers, darauf sitzt der Glanzhelm
	void ZeigeGeist(const GK::FFahrt& F, double Uhr, float Dt, const GK::FStrecke& T);
	// Siegerehrung: die ersten drei stehen auf dem Podest. Gibt die Lage für das eigene Kart zurück, falls es dabei ist
	bool Ehrung(const TArray<int32>& Folge, const FTransform& Buehne, FTransform& Ich);
	void Muenzen(const GK::FStrecke& T, const TArray<double>& Weg, double Uhr); void Startkaefer(int32 Uhr, const FTransform& X); // der Marienkäfer hält vor dem eigenen Kart das Startlicht // Weg: wann die Münze eingesammelt wurde
	void Verstecke(int32 Nr, bool b); FVector Kehrer() const { return KehrOrt; }
private:
	struct FBild { float Neigung = 0, Kippen = 0, Schraeg = 0, Lenk = 0, Drift = 0, Kreisel = 0, Ueber = 0, Rad = 0, Tief = 0, Heck = 0; };
	UPROPERTY() TObjectPtr<USceneComponent> Wurzel; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Halter; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Wippe; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Mann; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Hals; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Rolle;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Schirme; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Raketen;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Glas; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Fragen; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Leuchten; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Ampel; UPROPERTY() TObjectPtr<UStaticMeshComponent> StartTier; UPROPERTY() TObjectPtr<UStaticMeshComponent> StartKasten; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> StartLampen; int32 AmpelStand = -1; void Startampel(const GK::FStrecke& T, int32 Uhr); UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Muenze; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> MuenzSchein; UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> Lampen; UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> Flug;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Teile;
	enum EDing { D_SCHILD, D_UHR, D_ZETTEL, D_KAEFER, D_SEIL, D_FLAGGE, D_BLITZ, D_MAGNET, D_ZAHL };
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Dinge; UStaticMeshComponent* Ding(int32 i, EDing Art, int32 Team = 0); void Weg(int32 i, EDing Art); TArray<float> KaeferZeit; TArray<FTransform> Lagen;
	UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> Herzen; UPROPERTY() TObjectPtr<UStaticMeshComponent> Krone; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Kehr; UPROPERTY() TObjectPtr<UStaticMeshComponent> Podest; UPROPERTY() TObjectPtr<UStaticMeshComponent> Pokal;
	struct FFlugherz { float t = 0; double x = 0, z = 0; bool Da = false; }; TMap<int32, FFlugherz> Fliegt; TArray<float> HerzGross; void ZeigeHerzen(const GK::FRennen& R, float Dt); int32 Koenig = -1; float KroneZeit = 0;
	void Fege(const GK::FRennen& R, const GK::FStrecke& T, float Dt); double KehrS = -1, KehrD = 0; int32 KehrHolt = -1; float KehrZeit = 0; uint32 Gefegt = 0; FVector KehrOrt = FVector::ZeroVector; bool bGeistNah = false, bGeist = false; double GeistWeg = 0;
	// Zu jedem Kopf der passende ohne Mütze, und alles, was erst mitten im Rennen erscheint: schon beim Start geladen, damit nichts hakt
	UPROPERTY() TMap<TObjectPtr<UStaticMesh>, TObjectPtr<UStaticMesh>> HelmAuf; UPROPERTY() TMap<TObjectPtr<UStaticMesh>, TObjectPtr<UStaticMesh>> HelmAb; UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Vorrat; static FString Dingpfad(EDing Art, int32 Team);
	TArray<FBild> Bilder; TArray<float> Groesse;
	USceneComponent* Punkt(USceneComponent* An, FVector O); UStaticMeshComponent* Netz(USceneComponent* An, const FString& Pfad, float Dreh = -90); UInstancedStaticMeshComponent* Menge(const TCHAR* Pfad, int32 Zahl);
};
