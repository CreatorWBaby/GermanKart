#pragma once
// Das Kart im Spiel: liest die Eingaben, lässt rechnen, zeigt Kart, Kamera, Funken und Spuren und spielt die Geräusche.
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "Erfolge.h"
#include "Geist.h"
#include "Schule.h"
#include "Strecken.h"
#include "KartFigur.generated.h"

class UStaticMeshComponent; class UCameraComponent; class UInstancedStaticMeshComponent; class UPointLightComponent; class USpotLightComponent; class AFeld; class UBewegung; class UAudioComponent; class USoundBase; class UMaterialInstanceDynamic; class UPostProcessComponent; class UOnline;

UCLASS()
class GERMANKART_API AKartFigur : public APawn
{
	GENERATED_BODY()
public:
	AKartFigur();
	virtual void BeginPlay() override;
	virtual void Tick(float Dt) override;

	GK::FRennen Rennen; TArray<GK::FKart> Vorher; int32 Staerke = 1; float PlatzAnzeige = 0, ZielZeit = 0; int32 PlatzAlt = 0, MuenzenHier = 0; float MuenzAnzeige = 0; FString Ruf; float RufZeit = 0;
	GK::FStrecke Strecke; GK::FKart Kart, Davor; GK::FFahrwerte Werte;
	bool bBereit = false, bSelbst = false, bTasten = false, bLenkhilfe = false; double Rennzeit() const { return FMath::Max(0., Kart.Uhr * GK::DT); }
	FVector Kartort(int32 i) const; // Lage eines Karts im Bild, für die Namensschilder
	GK::FBestzeiten Bestzeiten; GK::FFahrt Aufnahme; int32 ZeitPlatz = 0; double ZeitVorher = 0; bool bNetz = false, bWartet = false, bEhrung = false; double NetzRuck = 0; void Ehrung(); // Zeitrennen, Online-Rennen, Siegerehrung
	UOnline* Online() const; bool Zu() const { return bBereit && Rennen.Fertig(0); } // Zu: für mich ist das Rennen vorbei
	float LosAnzeige = 0, RundenAnzeige = 0;
	GK::FSchule Schule; bool bPad = false, bErstmals = false; float Gespuert[4] = {}, /* Testwerte */ Ruettelprobe = 0, Fuehlen[2] = {}, Stoss[2] = {}, StossRest = 0; void Vibrieren(float Dt); /* Fuehlen: großer und kleiner Motor im Controller. bPad: zuletzt mit dem Controller gespielt. bErstmals: gerade zum ersten Mal bestanden */
	bool Ueberblick() const { return bBereit && !bVorfuehrung && Kart.Uhr < -GK::COUNTDOWN; } void Losgehts(); // Ueberblick: die Streckenübersicht liegt auf dem Bild, Losgehts überspringt sie
	void Neustart(); void Lautstaerke(); void Stumm(bool An); // Stumm: Musik und Umgebung ruhen während der Startanimation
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
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Funken; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Glut; int32 GlutAlt = 0, SchwallStufe = 0, GluehNr = 0, GlutStufe[GK::KARTS] = {}; float GlutRest[GK::KARTS] = {}; FVector GlutKam = FVector::ZeroVector; bool bGlutKam = false; struct FGlut { FVector Ort = FVector::ZeroVector, Tempo = FVector::ZeroVector, Hoch = FVector::UpVector; double Hoehe = 0; FLinearColor Farbe; float Breit = 1, Rest = 0, Dauer = 1, Phase = 0; int8 Stufe = 0; bool bGross = false; }; TArray<FGlut> Glueh; void Spruehe(const FVector& O, const FVector& V, int32 Stufe, float Breit, float Dauer, const FVector& Hoch, double Hoehe, bool bGross); UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Rauch; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Spuren;
	UPROPERTY() TArray<TObjectPtr<UAudioComponent>> Motor; UPROPERTY() TObjectPtr<UAudioComponent> Reifen; UPROPERTY() TObjectPtr<UAudioComponent> ReifenLeicht; float Haerte = 0; UPROPERTY() TObjectPtr<UAudioComponent> Gummi; float QuietschLaut = 0, GummiLaut = 0; bool bLoserKlang = false, bDriftKlang = false; UPROPERTY() TObjectPtr<UAudioComponent> Funkeln; UPROPERTY() TObjectPtr<UAudioComponent> Belag; UPROPERTY() TObjectPtr<UAudioComponent> Musik;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> Tempo; UPROPERTY() TMap<FName, TObjectPtr<USoundBase>> Klaenge; TMap<FName, int32> Toene; // gespielte Klänge, steht nach Testfahrten im Protokoll

	UPROPERTY() TObjectPtr<AFeld> Feld; UPROPERTY() TObjectPtr<UBewegung> Buehne; float Tauchen = 0; void Meldungen(); void Gegnereffekte(float Dt); void Gluehen(float Dt); float GegnerRest[GK::KARTS] = {}; float GlanzUhr = 0, ZwergPiep = 0, BuntWeich = 0, Jubel = 0; int32 JubelUhr = -1;
	UPROPERTY() TObjectPtr<UAudioComponent> Umgebung; GK::FKart Letzt; TArray<double> MuenzWeg; int32 MuenzFolge = 0; double MuenzUhr = -9; void Sammle(); virtual void EndPlay(const EEndPlayReason::Type Grund) override; GK::FFahrtenbuch Buch; TArray<FVector4> Versatz; GK::FEingabe Ring[256]; int32 Schrittzahl = 0; float Nachlauf = 0; void Rechne(); void NetzStand(); void Rufe(const FString& T, float Dauer = 1.5f) { Ruf = T; RufZeit = Dauer; } void Ruetteln(float Kraft, float Dauer); void Anzeigen(); int32 MotorArt = 0, Piep = 0, TickAlt[GK::KARTS] = {}; bool bFinale = false, bEnde = false; float HitZeit = 0, EhrungZeit = 0; void EhrungZeigen(float Dt); FTransform Buehnenplatz;
	struct FSchnipsel { FVector Ort = FVector::ZeroVector, Tempo = FVector::ZeroVector, Achse = FVector::UpVector; FLinearColor Farbe; float Breit = 0, Lang = 0, Winkel = 0, Dreh = 0, Rest = 0, Ab = 0, Phase = 0; }; TArray<FSchnipsel> Schnipsel; int32 SchnipselNr = 0; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Konfetti; float Regen = 0, RegenRest = 0; int32 Raketen = 0; float RaketeIn = 0, Blau = 0; /* Blau: so lange brennt das Nitro blau */ void Feiern(bool bZiel); void Fest(float Dt); void Werfe(const FVector& O, const FVector& V, float Ab, bool bBand); // Konfetti: Kanonen am Zielbogen, Regen, Luftschlangen und Feuerwerk
	FWolke WF, WR, WG, WS; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Gischt; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Schaum; void ImWasser(float Dt); void Burnout(float Dt); float HeckWinkel = 0; bool bFleck = false; struct FNass { float Staub = 0, Spritz = 0, Kiel = 0, Qualm = 0, Husten = 0; bool War = false; }; FNass Nass[GK::KARTS]; float Tiefgang = 0; // Bugwelle, Spritzer und Kielspur aller Karts
	 double Rest = 0, WellenZeit = 0; bool bZweirad = false; float LenkWeich = 0, DriftWeich = 0, Neigung = 0, Kippen = 0, RadWinkel = 0, Kreisel = 0, Ueberschlag = 0, KamGier = 0, KamHoehe = 0, KamWeite = 740, KamHub = 0, KamFeld = 91.5f, Ruck = 0, Hub = 0, SpurRest = 0, Drehzahl = 0, TempoWeich = 0, FunkRest = 0, RauchRest = 0, FeuerRest = 0; bool bKamNeu = true, bSpur = false; FVector SpurAlt[2]; int32 SpurNr = 0, FunkStufe = 0; float TastenLenkung = 0;

	void Druecken(APlayerController& P); GK::FEingabe Lesen(); void Ereignis(uint32 E); void Aussehen(float Dt, double a); void Verfolgen(float Dt); void Effekte(float Dt); void Klang(float Dt); void Gegnerklang(float Dt); void Helmmusik(float Dt); UPROPERTY() TObjectPtr<UAudioComponent> Helmklang; float HelmRest = 0, HelmLief = 0, Ducken = 1; /* Ducken: so viel bleibt von der Musik, während der Helm wirkt */ bool bGeschaut = false; struct FNachbar { int32 Nr = -1, Art = -1; float Laut = 0, Dreh = 1, Schrill = 0, Weg = 0; bool bDa = false; }; FNachbar Nachbarn[4]; UPROPERTY() TArray<TObjectPtr<UAudioComponent>> Fremd; UPROPERTY() TArray<TObjectPtr<UAudioComponent>> Fremdreifen; UPROPERTY() TArray<TObjectPtr<USoundBase>> Fremdklang; void Ton(FName N, float Laut = .6f, float Hoehe = 1);
	void Teilchen(FWolke& W, const FVector& Ort, const FVector& Tempo, FLinearColor F, float Groesse, float Dauer, float Schwere = 0, float Wachs = 0); void Zeichne(FWolke& W, UInstancedStaticMeshComponent* C, float Dt, bool bWeich);
	void Schaustellen(float Dt); float SchauZeit = 0, SchauNeu = 1, SchauDreh = -28;
	// Gesten.cpp: Winken und eigener Move in der Werkstatt
	static constexpr float GESTEN_RUNDE = 10.f; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Gesten; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Schultern; UPROPERTY() TArray<TObjectPtr<USceneComponent>> Ellbogen; int32 GestenFahrer = -1; float GestenZeit = 0, SchauNah = 0;
	void GestenBauen(); void GestenKleiden(); void GestenZeigen(); void GestenAus(); void GestenStellen(const struct FGestenHaltung& h, float g, float Auf); void GestenRennen(float Dt); void Reagiere(int32 Art); int32 Reakt = 0, RPlatz = 0, RItem = 0; float ReaktT = 0, ReaktDauer = 0, RPlatzZeit = 0; bool bGetroffen = false, bImZiel = false;
	void Probe(float Dt); float ProbeZeit = 0; int32 ProbeBild = 0; double ProbeDrift = 0, ProbeRand = 0; int32 ProbeBilder = 0;
};
