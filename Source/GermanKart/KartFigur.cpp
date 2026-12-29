#include "KartFigur.h"
#include "Bewegung.h"
#include "Feld.h"
#include "Strecken.h"
#include "Async/ParallelFor.h"
#include "Engine/StaticMesh.h"
#include "UObject/UObjectIterator.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/AudioComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/PostProcessComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Engine.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "HAL/FileManager.h"
#include "InputKeyEventArgs.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Sound/SoundWave.h"
#include "UObject/ConstructorHelpers.h"
#include "UnrealClient.h"
#include "Misc/ConfigCacheIni.h"

using namespace GK;
static FVector U(double x, double y, double z) { return FVector(x * 100, z * 100, y * 100); }              // Spielmaße in Unreal-Maße
static FVector Innen(double x, double y, double z) { return FVector(z * 100, -x * 100, y * 100); }           // Punkt am Kart: x links, y oben, z vorn
static const FLinearColor STUFE[3] = { FLinearColor(.02f, .30f, 1.f), FLinearColor(1.f, .20f, .004f), FLinearColor(1.f, .015f, .42f) };
static float Zufall(double a, double b) { return FMath::FRandRange((float)a, (float)b); }
static float Weich(float Dt, float R) { return 1 - FMath::Exp(-Dt * R); }

AKartFigur::AKartFigur()
{
	PrimaryActorTick.bCanEverTick = true; AutoPossessPlayer = EAutoReceiveInput::Disabled;
	RootComponent = Wurzel = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel"));
	auto Punkt = [&](const TCHAR* N, USceneComponent* An, FVector O) { USceneComponent* c = CreateDefaultSubobject<USceneComponent>(N); c->SetupAttachment(An); c->SetRelativeLocation(O); return c; };
	auto Netz = [&](const TCHAR* N, USceneComponent* An, float Dreh = -90) { UStaticMeshComponent* c = CreateDefaultSubobject<UStaticMeshComponent>(N); c->SetupAttachment(An); c->SetRelativeRotation(FRotator(0, Dreh, 0)); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); Netze.Add(c); return c; };
	Wippe = Punkt(TEXT("Wippe"), Wurzel, FVector::ZeroVector); Mann = Punkt(TEXT("Mann"), Wippe, Innen(0, .02, -.12)); Hals = Punkt(TEXT("Hals"), Mann, Innen(0, 1.3, 0));
	Netz(TEXT("Aufbau"), Wippe); Netz(TEXT("Gepaeck"), Netze[0], 0); Netz(TEXT("Koerper"), Mann); Netz(TEXT("Kopf"), Hals); // die Netze selbst kommen aus der Wahl in der Werkstatt
	const double RX[4] = { -.68, .68, -.7, .7 }, RZ[4] = { .78, .78, -.72, -.72 }; const float RS[4] = { 1, 1, 1.12f, 1.12f };
	for (int32 i = 0; i < 4; i++)
	{
		USceneComponent* L = Punkt(*FString::Printf(TEXT("Lenkachse%d"), i), Wippe, Innen(RX[i], .35 * RS[i], RZ[i])); L->SetRelativeScale3D(FVector(RS[i] / (i > 1 ? 1.12f : 1.f))); USceneComponent* R = Punkt(*FString::Printf(TEXT("Rolle%d"), i), L, FVector::ZeroVector);
		Netz(*FString::Printf(TEXT("Rad%d"), i), R, RX[i] > 0 ? -90 : 90)->SetRelativeScale3D(FVector(RS[i])); Lenkachse.Add(L); Rolle.Add(R);
	}
	Kamera = CreateDefaultSubobject<UCameraComponent>(TEXT("Kamera")); Kamera->SetupAttachment(Wurzel); Kamera->SetUsingAbsoluteLocation(true); Kamera->SetUsingAbsoluteRotation(true); Kamera->bOverrideAspectRatioAxisConstraint = true; Kamera->SetAspectRatioAxisConstraint(EAspectRatioAxisConstraint::AspectRatio_MaintainYFOV); Kamera->bConstrainAspectRatio = false;
	Schein = CreateDefaultSubobject<UPointLightComponent>(TEXT("Schein")); Schein->SetupAttachment(Wurzel); Schein->SetRelativeLocation(Innen(0, .35, -1.9)); Schein->SetIntensityUnits(ELightUnits::Candelas); Schein->SetIntensity(0); Schein->SetAttenuationRadius(900); Schein->SetSourceRadius(20); Schein->SetCastShadows(false);
	Vorne = CreateDefaultSubobject<USpotLightComponent>(TEXT("Vorne")); Vorne->SetupAttachment(Wippe); Vorne->SetRelativeLocation(Innen(0, .75, 1.35)); Vorne->SetRelativeRotation(FRotator(-7, 0, 0)); Vorne->SetIntensityUnits(ELightUnits::Candelas); Vorne->SetIntensity(130); Vorne->SetLightColor(FLinearColor(1, .86f, .66f)); Vorne->SetAttenuationRadius(4200); Vorne->SetInnerConeAngle(14); Vorne->SetOuterConeAngle(38);
	Bild = CreateDefaultSubobject<UPostProcessComponent>(TEXT("Bild")); Bild->SetupAttachment(Wurzel); Bild->bUnbound = true; Bild->Priority = 5;
	auto Menge = [&](const TCHAR* N, const TCHAR* Netzpfad, const TCHAR* Stoff) { UInstancedStaticMeshComponent* c = CreateDefaultSubobject<UInstancedStaticMeshComponent>(N); c->SetupAttachment(Wurzel); c->SetUsingAbsoluteLocation(true); c->SetUsingAbsoluteRotation(true); c->SetUsingAbsoluteScale(true); ConstructorHelpers::FObjectFinder<UStaticMesh> f(Netzpfad); if (f.Succeeded()) c->SetStaticMesh(f.Object); ConstructorHelpers::FObjectFinder<UMaterialInterface> m(Stoff); if (m.Succeeded()) c->SetMaterial(0, m.Object); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->SetCastShadow(false); c->NumCustomDataFloats = 4; c->SetMobility(EComponentMobility::Movable); return c; };
	Funken = Menge(TEXT("Funken"), TEXT("/Engine/BasicShapes/Sphere"), TEXT("/Game/Materialien/M_Funke")); Rauch = Menge(TEXT("Rauch"), TEXT("/Engine/BasicShapes/Sphere"), TEXT("/Game/Materialien/M_Rauch")); Spuren = Menge(TEXT("Spuren"), TEXT("/Engine/BasicShapes/Plane"), TEXT("/Game/Materialien/M_Spur"));
	auto Laut = [&](const TCHAR* N) { UAudioComponent* c = CreateDefaultSubobject<UAudioComponent>(N); c->SetupAttachment(Wurzel); c->bAutoActivate = false; c->bAllowSpatialization = false; return c; };
	for (int32 i = 0; i < 5; i++) Motor.Add(Laut(*FString::Printf(TEXT("Motor%d"), i))); Reifen = Laut(TEXT("Reifen")); Funkeln = Laut(TEXT("Funkeln")); Belag = Laut(TEXT("Belag")); Musik = Laut(TEXT("Musik"));
	for (const TCHAR* n : { TEXT("Motor0a"), TEXT("Motor1a"), TEXT("Motor2a"), TEXT("Motor3a"), TEXT("Motor4a"), TEXT("count"), TEXT("go"), TEXT("hop"), TEXT("boost"), TEXT("lap"), TEXT("splash"), TEXT("rempler"), TEXT("drift"), TEXT("funken1"), TEXT("funken2"), TEXT("funken3"), TEXT("charge1"), TEXT("charge2"), TEXT("charge3"), TEXT("asphalt"), TEXT("gras"), TEXT("wasser"), TEXT("hit"), TEXT("slam"), TEXT("box"), TEXT("use"), TEXT("schluck"), TEXT("schirm"), TEXT("rakete"), TEXT("fass"), TEXT("item"), TEXT("flash"), TEXT("zwerg"), TEXT("up"), TEXT("down") })
	{ ConstructorHelpers::FObjectFinder<USoundBase> f(*(FString(TEXT("/Game/Klang/S_")) + n)); if (f.Succeeded()) Klaenge.Add(n, f.Object); }
	WF.Teile.SetNum(1200); WR.Teile.SetNum(260);
}

void AKartFigur::BeginPlay()
{
	Super::BeginPlay(); Ort = UGameplayStatics::GetCurrentLevelName(this); bBereit = Strecke.Laden(FPaths::ProjectContentDir() / TEXT("Daten") / Ort + TEXT(".json")); if (!bBereit) { UE_LOG(LogTemp, Error, TEXT("GK Streckendaten fehlen")); return; }
	if (int32 n = 0; FParse::Value(FCommandLine::Get(), TEXT("GKAuswertung="), n)) { TArray<FString> Orte; for (const FCup& c : Cups()) for (const FOrt& o : c.Orte) Orte.Add(o.Name); TArray<FString> Texte; Texte.SetNum(Orte.Num()); // alle Strecken gleichzeitig rechnen
		ParallelFor(Orte.Num(), [&](int32 i) { FStrecke S; Texte[i] = TEXT("== ") + Orte[i] + TEXT("\n"); if (S.Laden(FPaths::ProjectContentDir() / TEXT("Daten") / Orte[i] + TEXT(".json"))) Texte[i] += Auswerten(S, Werte, n); }); FFileHelper::SaveStringToFile(FString::Join(Texte, TEXT("\n")), *(FPaths::ProjectSavedDir() / TEXT("auswertung.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM); FPlatformMisc::RequestExit(true); return; }
	bSelbst = FParse::Param(FCommandLine::Get(), TEXT("GKSelbst")); bTasten = FParse::Param(FCommandLine::Get(), TEXT("GKTasten")); bVorfuehrung = Ablauf().bTitel; Vorne->SetIntensity(Strecke.bNacht ? 130 : 0); Buehne = GetWorld()->GetSubsystem<UBewegung>();
	const FString Lied = Ort == TEXT("Dom") ? TEXT("Zollverein") : Ort == TEXT("Drachenfels") ? TEXT("Schloss") : *Ort; // diese beiden haben noch kein eigenes Stück
	if (USoundBase* M = LoadObject<USoundBase>(nullptr, *FString::Printf(TEXT("/Game/Klang/S_Musik_%s"), *Lied))) Klaenge.Add(TEXT("Musik"), M);
	for (auto [C, W] : { TPair<UInstancedStaticMeshComponent*, FWolke*>(Funken, &WF), TPair<UInstancedStaticMeshComponent*, FWolke*>(Rauch, &WR) }) { TArray<FTransform> L; L.Init(FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)), W->Teile.Num()); C->AddInstances(L, false, true); }
	{ TArray<FTransform> L; L.Init(FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)), 900); Spuren->AddInstances(L, false, true); }
	if (UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Tempo"))) { Tempo = UMaterialInstanceDynamic::Create(M, this); Bild->Settings.AddBlendable(Tempo, 1); }
	auto Start = [&](UAudioComponent* C, FName N, float V) { if (TObjectPtr<USoundBase>* k = Klaenge.Find(N)) { if (USoundWave* w = Cast<USoundWave>(k->Get())) w->bLooping = true; C->SetSound(*k); C->SetVolumeMultiplier(V); C->Play(); } };
	for (int32 i = 0; i < 5; i++) Start(Motor[i], *FString::Printf(TEXT("Motor%da"), i), .001f); Start(Reifen, TEXT("drift"), .001f); Start(Funkeln, TEXT("funken1"), .001f); Start(Belag, TEXT("asphalt"), .001f); Start(Musik, TEXT("Musik"), .42f);
	GConfig->GetInt(TEXT("GermanKart"), TEXT("Gegner"), Staerke, GGameUserSettingsIni); Staerke = FMath::Clamp(Staerke, 0, 2);
	Feld = GetWorld()->SpawnActor<AFeld>(); if (Ablauf().Wer.Num() != KARTS) Ablauf().Mischen(); Feld->Aufbauen(Strecke, Ablauf().Wer); Ankleiden(); Neustart();
}
void AKartFigur::Neustart() { Rennen.Start(Strecke, Werte, FMath::Rand(), Staerke, Ablauf().Wer); Rennen.K[0].Hilfe = Ablauf().bHilfe && !bVorfuehrung; Kart = Davor = Rennen.K[0]; Vorher = Rennen.K; ZielZeit = PlatzAnzeige = RufZeit = 0; PlatzAlt = Kart.Platz; Rest = 0; bKamNeu = true; WellenZeit = GetWorld()->GetTimeSeconds(); LosAnzeige = RundenAnzeige = 0; bSpur = false; TastenLenkung = 0; }
void AKartFigur::Ankleiden() { AFeld::Einkleiden(Ablauf().Ich, Netze); SchauNeu = 0; }
void AKartFigur::Werkstatt(bool bAuf)
{
	if (bWerkstatt == bAuf || !bBereit) return; bWerkstatt = bAuf; Feld->SetActorHiddenInGame(bAuf); for (UInstancedStaticMeshComponent* c : { Funken.Get(), Rauch.Get(), Spuren.Get() }) c->SetVisibility(!bAuf); for (UAudioComponent* c : Motor) c->SetVolumeMultiplier(.0001f); for (UAudioComponent* c : { Reifen.Get(), Funkeln.Get(), Belag.Get() }) c->SetVolumeMultiplier(.0001f);
	if (bAuf) { SchauZeit = 0; Schein->SetIntensity(0); Vorne->SetIntensity(0); return; }
	Ablauf().Mischen(); Feld->Besetzen(Ablauf().Wer); Vorne->SetIntensity(Strecke.bNacht ? 130 : 0); Vorne->SetRelativeLocationAndRotation(Innen(0, .75, 1.35), FRotator(-7, 0, 0)); Vorne->SetUsingAbsoluteLocation(false); Vorne->SetUsingAbsoluteRotation(false); Wurzel->SetRelativeScale3D(FVector(1)); Neustart();
}
void AKartFigur::Schaustellen(float Dt)
{
	SchauZeit += Dt; SchauNeu = FMath::Min(1.f, SchauNeu + Dt * 3.5f); const float u = 1 - FMath::Pow(1 - SchauNeu, 3.f); double x, y, z, r; const double s = 14; Strecke.Ort(s, 0, x, y, z, r); const FVector O = U(x, Strecke.Boden(s, 0), z); const float Fahrt = 90 - FMath::RadiansToDegrees(r); const FVector V = FRotator(0, Fahrt, 0).Vector();
	SetActorLocationAndRotation(O, FRotator(0, Fahrt - 28 + SchauZeit * 31, 0)); Wurzel->SetWorldScale3D(FVector(.7f + .3f * u + FMath::Sin(u * PI) * .08f)); Wippe->SetRelativeTransform(FTransform::Identity); Netze[0]->SetRelativeRotation(FRotator(0, -90, 0)); Mann->SetRelativeRotation(FRotator::ZeroRotator); Hals->SetRelativeRotation(FRotator(0, FMath::Sin(SchauZeit * .9f) * 16, 0)); for (USceneComponent* c : Lenkachse) c->SetRelativeRotation(FRotator::ZeroRotator); for (UStaticMeshComponent* c : Netze) c->SetVisibility(true);
	// Die Kamera schaut links am Kart vorbei, damit daneben Platz für die Auswahl ist
	const FVector K = O + V * 640 + FVector(0, 0, 215); const FRotator B = (O + FVector(0, 0, 105) - K).Rotation(); Kamera->SetWorldLocationAndRotation(K, FRotator(B.Pitch, B.Yaw - 17, 0)); Kamera->SetFieldOfView(66); if (Tempo) Tempo->SetScalarParameterValue(TEXT("Staerke"), 0); Bild->Settings.bOverride_SceneColorTint = false;
	Vorne->SetUsingAbsoluteLocation(true); Vorne->SetUsingAbsoluteRotation(true); const FVector L = K + FVector(0, 0, 260); Vorne->SetWorldLocationAndRotation(L, (O + FVector(0, 0, 80) - L).Rotation()); Vorne->SetIntensity(Strecke.bNacht ? 250 : 0);
}

// Test: der Selbstfahrer drückt echte Tasten, damit auch der Weg über die Tastatur geprüft ist
void AKartFigur::Druecken(APlayerController& P)
{
	const FEingabe S = Rennen.Denke(0); const TPair<FKey, bool> L[] = { { EKeys::W, Kart.Uhr > -50 && !(S.Tasten & BREMSE) }, { EKeys::S, (S.Tasten & BREMSE) != 0 }, { EKeys::E, (S.Tasten & NUTZEN) != 0 }, { EKeys::A, S.Lenkung < -.35 }, { EKeys::D, S.Lenkung > .35 }, { EKeys::SpaceBar, (S.Tasten & GK::DRIFT) != 0 } };
	for (const auto& [k, An] : L) if (P.IsInputKeyDown(k) != An) P.InputKey(FInputKeyEventArgs::CreateSimulated(k, An ? IE_Pressed : IE_Released, An ? 1.f : 0.f));
}
FEingabe AKartFigur::Lesen()
{
	if (bVorfuehrung || (bSelbst && !bTasten)) return Rennen.Denke(0);
	FEingabe E; APlayerController* P = Cast<APlayerController>(GetController()); if (!P) return E; if (bTasten) Druecken(*P); auto T = [&](std::initializer_list<FKey> L) { for (const FKey& k : L) if (P->IsInputKeyDown(k)) return true; return false; };
	const float X = P->GetInputAnalogKeyState(EKeys::Gamepad_LeftX), A = FMath::Abs(X); const int32 Soll = (T({ EKeys::D, EKeys::Right, EKeys::Gamepad_DPad_Right }) ? 1 : 0) - (T({ EKeys::A, EKeys::Left, EKeys::Gamepad_DPad_Left }) ? 1 : 0);
	// Tasten lenken weich an, damit sie sich wie ein Stick anfühlen
	if (A > .14f) TastenLenkung = FMath::Sign(X) * FMath::Pow((A - .14f) / .86f, 1.45f); else { const float v = Soll ? .08f : .13f; TastenLenkung += FMath::Clamp(Soll - TastenLenkung, -v, v); if (Soll * TastenLenkung < 0) TastenLenkung *= .55f; }
	E.Lenkung = TastenLenkung;
	if (T({ EKeys::W, EKeys::Up, EKeys::Gamepad_FaceButton_Bottom }) || P->GetInputAnalogKeyState(EKeys::Gamepad_RightTriggerAxis) > .3f) E.Tasten |= GAS;
	if (T({ EKeys::S, EKeys::Down, EKeys::Gamepad_FaceButton_Right }) || P->GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis) > .3f) E.Tasten |= BREMSE;
	if (T({ EKeys::SpaceBar, EKeys::RightMouseButton, EKeys::Gamepad_RightShoulder, EKeys::Gamepad_LeftShoulder })) E.Tasten |= GK::DRIFT; if (T({ EKeys::R, EKeys::Gamepad_Special_Left })) E.Tasten |= ZURUECK; if (T({ EKeys::E, EKeys::LeftShift, EKeys::LeftMouseButton, EKeys::Gamepad_FaceButton_Left })) E.Tasten |= NUTZEN; return E;
}
void AKartFigur::Ton(FName N, float V, float H) { if (bVorfuehrung) return; if (TObjectPtr<USoundBase>* k = Klaenge.Find(N)) UGameplayStatics::PlaySound2D(this, *k, V, H); }
void AKartFigur::Ereignis(uint32 E)
{
	if (E & E_ZAEHL) Ton(TEXT("count"), .5f); if (E & E_START) { Ton(TEXT("go"), .6f); LosAnzeige = 1.2f; } if (E & E_HUEPF) Ton(TEXT("hop"), .45f); if (E & E_SCHUB) { Ton(TEXT("boost"), .75f); Ruck = FMath::Max(Ruck, .35f); }
	if (E & E_REMPLER) { Ton(TEXT("rempler"), .4f); Ruck = FMath::Max(Ruck, .3f); } if (E & E_WAND) { Ton(TEXT("rempler"), .6f); Ruck = FMath::Max(Ruck, .6f); } if (E & E_DREHER) { Ton(TEXT("hit"), .6f); Ruck = 1; } if (E & E_LANDUNG) { Hub = -7; Ruck = FMath::Max(Ruck, .16f); } if (E & E_PLATSCH) Ton(TEXT("splash"), .6f); if (E & E_PLATT) { Ton(TEXT("slam"), .8f); Ruck = 1; Ruf = TEXT("Platt!"); RufZeit = 1.2f; } if (E & E_FLUG) { Ton(TEXT("boost"), .8f); Ruf = TEXT("Abkürzung!"); RufZeit = 1.4f; } if (E & E_KRAN) Ton(TEXT("use"), .6f);
	if ((E & E_RUNDE) && Kart.Runde <= RUNDEN) { Ton(TEXT("lap"), .5f); RundenAnzeige = 3; } if (E & E_STUFE) Ton(*FString::Printf(TEXT("charge%d"), Kart.StufeJetzt(Werte)), .5f);
}

// Was im Rennen gerade passiert ist: Töne, Splitter und Hinweise
void AKartFigur::Meldungen()
{
	for (const FMeldung& m : Rennen.Meldungen)
	{
		const FVector O = U(m.x, m.y, m.z); const float Nah = m.Nr == 0 ? 1.f : FMath::Max(0.f, 1 - (float)FVector::Dist(O, GetActorLocation()) / 4500); if (Nah <= 0) continue; auto Z = [](float a) { return Zufall(-a, a); };
		if (m.Art == M_KISTE) { Ton(TEXT("box"), .55f * Nah); const FLinearColor F[5] = { FLinearColor(1, .06f, .08f), FLinearColor(1, .45f, 0), FLinearColor(.02f, .55f, .1f), FLinearColor(.02f, .35f, 1), FLinearColor(.45f, .08f, 1) }; for (int32 i = 0; i < 18; i++) Teilchen(WF, O + FVector(Z(50), Z(50), 140 + Z(50)), FVector(Z(700), Z(700), Zufall(250, 850)), F[FMath::RandRange(0, 4)] * 3, 7, Zufall(.4f, .8f), 1600); }
		else if (m.Art == M_TREFFER) { if (m.Nr) Ton(TEXT("hit"), .5f * Nah); for (int32 i = 0; i < 22; i++) Teilchen(WF, O + FVector(0, 0, 80), FVector(Z(800), Z(800), Zufall(200, 800)), FLinearColor(1, .7f, .1f) * 4, 6, Zufall(.3f, .6f), 1300); }
		else if (m.Art == M_SCHIRM) { Ton(TEXT("schirm"), .7f * Nah); if (!m.Nr) { Ruf = TEXT("Schirm hat gehalten!"); RufZeit = 1.6f; } }
		else if (m.Art == M_NUTZEN)
		{
			const FName N = m.Wert == I_KAFFEE ? TEXT("schluck") : m.Wert == I_SCHIRM ? TEXT("schirm") : m.Wert == I_RAKETE ? TEXT("rakete") : m.Wert == I_FASS ? TEXT("fass") : m.Wert == I_BLITZER ? TEXT("flash") : m.Wert == I_ZWERG ? TEXT("zwerg") : TEXT("use"); Ton(N, .6f * Nah);
			if (m.Wert == I_BLITZER) for (int32 i = 0; i < 90; i++) { const float w = i * 2 * PI / 90; Teilchen(WF, O + FVector(0, 0, 90), FVector(FMath::Cos(w), FMath::Sin(w), .05f) * 4200, FLinearColor(.7f, .85f, 1) * 7, 14, .55f); }
		}
	}
	Rennen.Meldungen.Reset();
	if (Kart.Item && !Davor.Item) Ton(TEXT("item"), .6f);
	if (Kart.Uhr > 60 && Kart.Platz != PlatzAlt && !(Davor.Fertig > 0)) { if (PlatzAnzeige <= 0) Ton(Kart.Platz < PlatzAlt ? TEXT("up") : TEXT("down"), .35f); PlatzAnzeige = .6f; } PlatzAlt = Kart.Platz;
	if (Kart.Fertig > 0 && !(Davor.Fertig > 0)) { Ton(TEXT("go"), .7f); Ruf = Kart.Platz == 1 ? FString(TEXT("Sieg!")) : FString::Printf(TEXT("%d. Platz"), Kart.Platz); RufZeit = 3; }
	const double Z = Rennen.Verfolger(0); ZwergPiep -= DT; if (Z > 0 && ZwergPiep <= 0) { Ton(TEXT("zwerg"), .5f); ZwergPiep = Z < 25 ? .7f : 1.6f; }
}
void AKartFigur::Gegnereffekte(float Dt)
{
	auto Z = [](float a) { return Zufall(-a, a); };
	for (int32 i = 1; i < Rennen.K.Num(); i++)
	{
		const FKart& k = Rennen.K[i]; const FTransform T = Feld->Lage(i); if (FVector::DistSquared(T.GetLocation(), GetActorLocation()) > 49e6 || k.Weg0 > 0) continue; const int32 St = k.Drift && !k.Luft ? k.StufeJetzt(Werte) : 0; const bool Feuer = k.Schub > 0; if (!St && !Feuer) continue;
		const FVector V = T.GetUnitAxis(EAxis::X), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; GegnerRest[i] += Dt * 90; int32 n = FMath::Min(6, FMath::FloorToInt32(GegnerRest[i])); GegnerRest[i] = FMath::Frac(GegnerRest[i]);
		while (n--) { const float e = FMath::RandBool() ? 1 : -1; if (St) Teilchen(WF, T.TransformPosition(Innen(e * .78, .1, -.88)), Fahrt * .55f - V * 260 + FVector(Z(180), Z(180), Zufall(120, 480)), STUFE[St - 1] * Zufall(2.5, 7), 3, Zufall(.16f, .4f), 1500); else Teilchen(WF, T.TransformPosition(Innen(e * .3, .56, -1.38)), Fahrt * .82f - V * Zufall(300, 900), FLinearColor(1, .24f, .015f) * Zufall(1.5, 5), 22, Zufall(.08f, .2f), 0, -70); }
	}
}

void AKartFigur::Tick(float Dt)
{
	Super::Tick(Dt); if (!bBereit) return; if (bWerkstatt) { Schaustellen(FMath::Min(Dt, .1f)); return; } Dt = FMath::Min(Dt, .1f); Rest += Dt; int32 n = 0;
	while (Rest >= DT && n++ < 8) { Rest -= DT; Vorher = Rennen.K; Davor = Kart; Rennen.Schritt(Lesen(), GetWorld()->GetTimeSeconds() - Rest); Kart = Rennen.K[0]; Meldungen(); if (Kart.Ereignisse) Ereignis(Kart.Ereignisse); ProbeDrift += Kart.Drift ? DT : 0; ProbeRand += Kart.ImGras ? DT : 0; }
	if (n >= 8) Rest = 0;
	LosAnzeige -= Dt; RundenAnzeige -= Dt; PlatzAnzeige -= Dt; RufZeit -= Dt; if (Kart.Fertig > 0) ZielZeit += Dt; Aussehen(Dt, Rest / DT); Feld->Zeige(Rennen, Vorher, Strecke, Rest / DT, Dt); Feld->Zubehoer(0, Kart, GetActorTransform());
	if (Buehne) { TArray<FTransform> L; TArray<bool> H; for (int32 i = 0; i < Rennen.K.Num(); i++) { L.Add(i ? Feld->Lage(i) : GetActorTransform()); H.Add(Rennen.K[i].Kran > 0); } Buehne->Geraete(Strecke, (Kart.Uhr - 1) * DT + Rest, Kart.Finale, L, H); }
	 Gegnereffekte(Dt); Verfolgen(Dt); Effekte(Dt); Klang(Dt); Probe(Dt);
}

void AKartFigur::Aussehen(float Dt, double a)
{
	const FKart &k = Kart, &p = Davor; const bool Sprung = FMath::Square(k.x - p.x) + FMath::Square(k.z - p.z) > 60; if (Sprung) a = 1; const double t = GetWorld()->GetTimeSeconds();
	const double x = FMath::Lerp(p.x, k.x, a), y = FMath::Lerp(p.y, k.y, a), z = FMath::Lerp(p.z, k.z, a), g = p.Gier + FMath::UnwindRadians(k.Gier - p.Gier) * a, q = FMath::Lerp(p.Quer, k.Quer, a);
	const FPunkt S = Strecke.Punkt(k.s); const double Vor = FMath::Cos(g - FMath::Atan2(S.tx, S.tz)), h0 = Strecke.Boden(k.s, k.d) + Strecke.Welle(k.s, k.d, t), h1 = Strecke.Boden(k.s + 1.4, k.d) + Strecke.Welle(k.s + 1.4, k.d, t);
	Neigung = FMath::Lerp(Neigung, k.Luft ? FMath::Clamp((float)k.vy * 1.15f, -17.f, 17.f) : (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor), Weich(Dt, 12));
	LenkWeich = FMath::Lerp(LenkWeich, (float)k.Lenk, Weich(Dt, 14)); DriftWeich = FMath::Lerp(DriftWeich, (float)k.Drift, Weich(Dt, 9)); Hub = FMath::Lerp(Hub, 0.f, Weich(Dt, 9));
	Kreisel = k.Dreher > 0 ? Kreisel + Dt * 716 : FMath::Lerp(FMath::UnwindDegrees(Kreisel), 0.f, Weich(Dt, 9)); Ueberschlag = k.Trick ? FMath::Min(1.f, Ueberschlag + Dt * 2.2f) : 0; const float Dreh = 360 * FMath::SmoothStep(0.f, 1.f, Ueberschlag);
	SetActorLocationAndRotation(U(x, y, z), FRotator(Neigung, 90 - FMath::RadiansToDegrees(g - q), 0)); Wurzel->SetVisibility(true); const bool Da = !(k.Weg0 > 0 && k.Weg0 < .4); for (UStaticMeshComponent* c : Netze) c->SetVisibility(Da);
	const float Beben = FMath::Abs(k.v) > 1 && !k.Luft ? FMath::Abs(FMath::Sin(t * 21)) * 1.6f : FMath::Sin(t * 34) * .6f; Wippe->SetRelativeLocation(FVector(0, 0, Beben + Hub)); Wippe->SetRelativeRotation(FRotator(0, Kreisel + Dreh, 0)); Wippe->SetRelativeScale3D(FVector(1, 1, k.Platt > 0 ? FMath::Clamp(1 - FMath::Min(k.Platt, .25) * 3, .28, 1.) : 1));
	Netze[0]->SetRelativeRotation((FRotator(FMath::Clamp(-Hub * .3f, 0.f, 3.f), 0, LenkWeich * 4 + DriftWeich * 5).Quaternion() * FRotator(0, -90, 0).Quaternion()).Rotator());
	Mann->SetRelativeRotation(FRotator(0, LenkWeich * 10, -LenkWeich * 6 - DriftWeich * 7)); Hals->SetRelativeRotation(FRotator(k.Schub > 0 ? 5 : 0, k.Dreher > 0 ? FMath::Sin(t * 22) * 17 : FMath::Clamp(LenkWeich * 26 + DriftWeich * 17, -40.f, 40.f), LenkWeich * 4 + DriftWeich * 5));
	RadWinkel += FMath::Clamp((float)k.v / .4f, -22.f, 22.f) * Dt; for (int32 i = 0; i < 4; i++) { Rolle[i]->SetRelativeRotation(FQuat(FVector::RightVector, FMath::Fmod(RadWinkel, 2 * PI))); if (i < 2) Lenkachse[i]->SetRelativeRotation(FRotator(0, LenkWeich * 24 - DriftWeich * 22, 0)); }
}

void AKartFigur::Verfolgen(float Dt)
{
	const FKart& k = Kart; const FVector P = GetActorLocation(); const float Ziel = GetActorRotation().Yaw + FMath::RadiansToDegrees(k.Quer) * -.62f; const bool Zurueck = [&] { const APlayerController* C = Cast<APlayerController>(GetController()); return C && (C->IsInputKeyDown(EKeys::Q) || C->IsInputKeyDown(EKeys::Gamepad_FaceButton_Top)); }();
	if (bKamNeu) { KamGier = Ziel; KamHoehe = P.Z; bKamNeu = false; } KamGier += FMath::FindDeltaAngleDegrees(KamGier, Ziel) * Weich(Dt, k.Drift ? 4.4f : 6.5f); KamHoehe = FMath::Lerp(KamHoehe, (float)P.Z, Weich(Dt, 11));
	const bool Schnell = k.Schub > 0; KamWeite = FMath::Lerp(KamWeite, Schnell ? 820.f : 740.f, Weich(Dt, 5)); KamFeld = FMath::Lerp(KamFeld, Schnell ? 106.f : 91.5f, Weich(Dt, Schnell ? 7 : 3.5f)); Ruck = FMath::Max(0.f, Ruck - Dt * 1.8f);
	const FRotator R(0, KamGier + (Zurueck ? 180 : 0), 0); FVector O = FVector(P.X, P.Y, KamHoehe) - R.Vector() * KamWeite + FVector(0, 0, 320);
	// Nicht durch Leitplanke, Boden oder Tunneldecke schauen
	double s, d; FPunkt q; Strecke.Suche(O.X / 100, O.Y / 100, k.s, s, d, q); const double Rand = q.hw + Strecke.Rand - .5; if (FMath::Abs(d) > Rand) { const double w = FMath::Abs(d) - Rand, e = d > 0 ? 1 : -1; O.X += q.tz * e * w * 100; O.Y -= q.tx * e * w * 100; }
	O.Z = FMath::Max(O.Z, (Strecke.Boden(s, d) + .9) * 100); if (const FAbschnitt* T = Strecke.Finde(Strecke.Tunnel, s)) O.Z = FMath::Min(O.Z, (FMath::Min(q.y, P.Z / 100) + T->h - 1.6) * 100);
	const double t = GetWorld()->GetTimeSeconds(); O += FVector(FMath::Sin(t * 71), FMath::Sin(t * 83 + 1), FMath::Sin(t * 97 + 2)) * Ruck * Ruck * 9;
	Kamera->SetWorldLocationAndRotation(O, FRotator(-8.2f, R.Yaw, LenkWeich * .7f + DriftWeich * .9f)); Kamera->SetFieldOfView(KamFeld);
	if (Strecke.Taucht(k.s) && k.y < Strecke.Pegel - 1.5) { O.Z = FMath::Max(FMath::Min(O.Z, (Strecke.Pegel - .45) * 100), (Strecke.Boden(s, d) + .9) * 100); Kamera->SetWorldLocation(O); } // die Kamera taucht mit ab
	// Unter Wasser: Bild wird blaugrün und weicher
	Tauchen = FMath::Lerp(Tauchen, Strecke.Taucht(k.s) && O.Z < Strecke.Pegel * 100 ? 1.f : 0.f, Weich(Dt, 8)); Bild->Settings.bOverride_SceneColorTint = Bild->Settings.bOverride_ColorSaturation = Bild->Settings.bOverride_VignetteIntensity = Tauchen > .01f; Bild->Settings.SceneColorTint = FMath::Lerp(FLinearColor::White, FLinearColor(.30f, .78f, .92f), Tauchen); Bild->Settings.ColorSaturation = FVector4(1, 1, 1, 1 - .15 * Tauchen); Bild->Settings.VignetteIntensity = .28f + .5f * Tauchen;
	if (!Strecke.bNacht) Vorne->SetIntensity(FMath::Lerp(Vorne->Intensity, Strecke.Finde(Strecke.Tunnel, k.s) || Tauchen > .5f ? 60.f : 0.f, Weich(Dt, 4)));
	static const bool bMenschen = FParse::Param(FCommandLine::Get(), TEXT("GKMenschen")); // nur zum Prüfen: Zuschauer von nah
	if (bMenschen) { TArray<FTransform> L; for (TObjectIterator<UInstancedStaticMeshComponent> i; i; ++i) if (i->GetWorld() == GetWorld() && i->GetStaticMesh() && i->GetStaticMesh()->GetName().StartsWith(TEXT("Menschen_"))) for (int32 nr = 0; nr < i->GetInstanceCount(); nr += 12) { FTransform T; i->GetInstanceTransform(nr, T, true); L.Add(T); } if (L.Num()) { const FTransform& T = L[((int32)(GetWorld()->GetTimeSeconds() / 2) * 7) % L.Num()]; const FVector Auge = T.TransformPosition(FVector(90, 330, 165)); Kamera->SetWorldLocationAndRotation(Auge, (T.GetLocation() + FVector(0, 0, 125) - Auge).Rotation()); Kamera->SetFieldOfView(62); } }
	TempoWeich = FMath::Lerp(TempoWeich, Schnell ? 1.f : 0.f, Weich(Dt, Schnell ? 10 : 4)); if (Tempo) Tempo->SetScalarParameterValue(TEXT("Staerke"), TempoWeich);
}

void AKartFigur::Teilchen(FWolke& W, const FVector& O, const FVector& V, FLinearColor F, float G, float D, float S, float Wa) { FTeil& t = W.Teile[W.Naechstes]; W.Naechstes = (W.Naechstes + 1) % W.Teile.Num(); t.Ort = O; t.Tempo = V; t.Farbe = F; t.Groesse = G; t.Rest = t.Dauer = D; t.Schwere = S; t.Wachs = Wa; }
void AKartFigur::Zeichne(FWolke& W, UInstancedStaticMeshComponent* C, float Dt, bool bWeich)
{
	TArray<FTransform> L; L.SetNum(W.Teile.Num()); for (int32 i = 0; i < W.Teile.Num(); i++)
	{
		FTeil& t = W.Teile[i]; if (t.Rest <= 0) { L[i] = FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)); continue; } t.Rest -= Dt; t.Tempo.Z -= t.Schwere * Dt; t.Ort += t.Tempo * Dt; t.Groesse += t.Wachs * Dt; const float u = FMath::Max(0.f, t.Rest / t.Dauer);
		// Funken ziehen sich in Flugrichtung in die Länge
		const float G = FMath::Max(.5f, t.Groesse) / 100; const FVector S = bWeich ? FVector(G) : FVector(G * (1 + t.Tempo.Size() * .0022f), G, G) * (.35f + .65f * u); L[i] = FTransform(bWeich ? FQuat::Identity : t.Tempo.ToOrientationQuat(), t.Ort, S);
		C->SetCustomData(i, { t.Farbe.R, t.Farbe.G, t.Farbe.B, t.Farbe.A * (bWeich ? u : FMath::Min(1.f, u * 2)) }, false);
	}
	C->BatchUpdateInstancesTransforms(0, L, true, true, true);
}
void AKartFigur::Effekte(float Dt)
{
	const FKart& k = Kart; const FTransform T = GetActorTransform(); const FVector V = T.GetUnitAxis(EAxis::X), R = T.GetUnitAxis(EAxis::Y), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; auto Z = [](float a) { return Zufall(-a, a); }; auto Am = [&](double x, double y, double z) { return T.TransformPosition(Innen(x, y, z)); };
	const int32 St = k.Drift && !k.Luft ? k.StufeJetzt(Werte) : 0; const bool Feuer = k.Schub > 0, Rutscht = !k.Luft && (k.Drift || k.Dreher > 0 || (k.Uhr > 0 && k.Uhr < 40)) && !k.ImWasser; auto Zahl = [&](float& Topf, float Rate) { Topf += Rate * Dt; const int32 n = FMath::Min(12, FMath::FloorToInt32(Topf)); Topf -= FMath::FloorToFloat(Topf); return n; };
	if (St) for (int32 i = Zahl(FunkRest, 240 + St * 90); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WF, Am(e * .78, .1, -.88), Fahrt * .55f - V * 260 + R * -e * Zufall(20, 320) + FVector(Z(120), Z(120), Zufall(120, 520)), STUFE[St - 1] * Zufall(2.5, 8), 2.6f + St * .8f, Zufall(.16f, .42f), 1500); }
	if (Rutscht) for (int32 i = Zahl(RauchRest, k.Dreher > 0 ? 80 : 46); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WR, Am(e * .75, .14, -.95), Fahrt * .25f + FVector(Z(110), Z(110), Zufall(40, 150)), FLinearColor(.8f, .82f, .9f, .5f), 26, Zufall(.45f, .85f), -40, 150); }
	if (Feuer) for (int32 i = Zahl(FeuerRest, 190); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WF, Am(e * .3 + Z(.06f), .56, -1.38), Fahrt * .82f - V * Zufall(300, 900) + FVector(Z(60), Z(60), Z(50)), (FMath::RandRange(0, 3) ? FLinearColor(1, .24f, .015f) : FLinearColor(.12f, .3f, 1)) * Zufall(1.5, 5), 22, Zufall(.08f, .2f), 0, -70); }
	if (Strecke.Taucht(k.s) && k.y < Strecke.Pegel - 1.5) for (int32 i = Zahl(FeuerRest, 26); i--; ) Teilchen(WR, Am(Z(.5f), 1.6, -.4), Fahrt * .2f + FVector(Z(60), Z(60), Zufall(180, 320)), FLinearColor(.7f, .95f, 1, .5f), Zufall(4, 11), 1.2f, -120, 6);
	if (k.ImWasser && !k.Luft && k.v > 5) for (int32 i = Zahl(FeuerRest, 90); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WR, Am(e * .95, .1, .6), Fahrt * .4f + R * -e * (200 + k.v * 8) + FVector(Z(80), Z(80), Zufall(180, 420)), FLinearColor(.8f, .93f, 1, .4f), 16, Zufall(.3f, .6f), 1100, 40); }
	if (k.ImGras && !k.Luft && k.v > 6) for (int32 i = Zahl(RauchRest, 34); i--; ) Teilchen(WR, Am(Z(.8f), .1, -.9), Fahrt * .2f + FVector(Z(160), Z(160), Zufall(120, 320)), FLinearColor(.36f, .31f, .28f, .4f), 18, .55f, 500, 80);
	const FLinearColor F = St ? STUFE[St - 1] : FLinearColor(1, .45f, .1f); const float Soll = St ? 3 + St * 1.5f : Feuer ? 8 : 0; Schein->SetLightColor(F); Schein->SetIntensity(FMath::Lerp(Schein->Intensity, Soll * Zufall(.8f, 1.2f), Weich(Dt, 14)));
	Zeichne(WF, Funken, Dt, false); Zeichne(WR, Rauch, Dt, true);
	// Reifenspuren
	if (Rutscht) for (int32 i = 0; i < 2; i++)
	{
		const FVector P = Am(i ? .7 : -.7, .035, -.72); if (!bSpur) { SpurAlt[i] = P; continue; } const FVector D = P - SpurAlt[i]; const float l = D.Size(); if (l < 45) continue; if (l < 400) { Spuren->UpdateInstanceTransform(SpurNr, FTransform(FRotationMatrix::MakeFromXZ(D, FVector::UpVector).ToQuat(), (P + SpurAlt[i]) / 2, FVector(l / 100 * 1.04f, .2f, 1)), true, true, true); SpurNr = (SpurNr + 1) % Spuren->GetInstanceCount(); } SpurAlt[i] = P;
	}
	bSpur = Rutscht;
}
void AKartFigur::Klang(float Dt)
{
	const FKart& k = Kart; const float v = FMath::Abs(k.v), G[4] = { 9, 16.5f, 24.5f, 41 }; int32 g = 0; while (g < 3 && v > G[g] * .96f) g++; const float Unten = g ? G[g - 1] * .52f : 0, Leer = 1500, Voll = 7600; const bool Gas = k.Vorher & GAS;
	float Soll = Leer + (Voll - Leer) * FMath::Clamp((v - Unten) / (G[g] - Unten), 0.f, 1.f); if (k.Uhr <= 0) Soll = Gas ? 5200 + 300 * FMath::Sin(GetWorld()->GetTimeSeconds() * 31) : Leer; if (k.Luft && Gas) Soll *= 1.12f; Drehzahl = FMath::Lerp(Drehzahl < 1 ? Leer : Drehzahl, Soll, Weich(Dt, 9));
	const float Lage = FMath::Loge(Drehzahl / Leer) / FMath::Loge(Voll / Leer) * 4, Laut = Gas || k.Schub > 0 ? .34f : .2f; for (int32 i = 0; i < 5; i++) { const float w = FMath::Clamp(1 - FMath::Abs(Lage - i), 0.f, 1.f); Motor[i]->SetVolumeMultiplier(FMath::Max(.0001f, FMath::Sqrt(w) * Laut)); Motor[i]->SetPitchMultiplier(FMath::Clamp(Drehzahl / (Leer * FMath::Pow(Voll / Leer, i / 4.f)), .5f, 2.f)); }
	const int32 St = k.Drift && !k.Luft ? k.StufeJetzt(Werte) : 0; Reifen->SetVolumeMultiplier(!k.Luft && (k.Drift || k.Dreher > 0) && !k.ImWasser ? .34f : .0001f); if (St != FunkStufe) { FunkStufe = St; if (St) if (TObjectPtr<USoundBase>* q = Klaenge.Find(*FString::Printf(TEXT("funken%d"), St))) { if (USoundWave* w = Cast<USoundWave>(q->Get())) w->bLooping = true; Funkeln->SetSound(*q); Funkeln->Play(); } } Funkeln->SetVolumeMultiplier(St ? .4f : .0001f);
	Belag->SetVolumeMultiplier(k.Luft ? .0001f : FMath::Max(.0001f, .3f * FMath::Min(1.f, v / 30)));
}
// Schreibt Messwerte in Saved/testfahrt.txt, das geht auch im fertigen Spiel
static void Melde(const FString& T) { FFileHelper::SaveStringToFile(TEXT("GK ") + T.Replace(TEXT("GK "), TEXT("")) + LINE_TERMINATOR, *(FPaths::ProjectSavedDir() / TEXT("testfahrt.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM, &IFileManager::Get(), FILEWRITE_Append); }
// Testfahrt ohne Fahrer: macht Bilder, misst die Bildrate und schreibt Rundenzeiten ins Protokoll. Nur mit -GKProbe=Sekunden
void AKartFigur::Probe(float Dt)
{
	static float Ende = -1, Abstand = 6; if (Ende == -1) { Ende = 0; FParse::Value(FCommandLine::Get(), TEXT("GKProbe="), Ende); FParse::Value(FCommandLine::Get(), TEXT("GKBild="), Abstand); } if (Ende <= 0) return; ProbeZeit += Dt; ProbeBilder++;
	if (Kart.Ereignisse & E_RUNDE) Melde(FString::Printf(TEXT("GK Runde %d in %.2f s"), Kart.Runde, Kart.Letzte));
	if (ProbeZeit > ProbeBild * Abstand + 3) { Melde(FString::Printf(TEXT("GK Bild %d: Platz %d, Item %d x%d, s=%.0f d=%.1f v=%.0f km/h Drift=%d Stufe=%d Schub=%.1f Drift gesamt %.1f s, neben der Strecke %.1f s, %.0f Bilder/s"), ProbeBild, Kart.Platz, Kart.Item, Kart.ItemN, Kart.s, Kart.d, Kart.v * 3.6, Kart.Drift, Kart.StufeJetzt(Werte), Kart.Schub, ProbeDrift, ProbeRand, ProbeBilder / ProbeZeit)); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrt%02d.png"), ProbeBild++), true, false); }
	// Je ein Bild, wenn eine Funkenstufe oder der Schub zum ersten Mal läuft
	static uint32 Gesehen = 0; static float Warte = 0; const int32 Art = Kart.Schub > 0 ? 4 : Kart.Drift ? Kart.StufeJetzt(Werte) : 0; static int32 Alt = 0; Warte = Art && Art == Alt ? Warte + Dt : 0; Alt = Art; if (Art && !(Gesehen & 1u << Art) && Warte > .35f) { Gesehen |= 1u << Art; Melde(FString::Printf(TEXT("GK Effektbild %d bei s=%.0f, Kart %.0f Grad quer"), Art, Kart.s, FMath::RadiansToDegrees(Kart.Quer))); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtE%d.png"), Art), true, false); }
	if (Kart.Fertig > 0 && !(Davor.Fertig > 0) && ZielZeit < .1f) { FString L; for (int32 i : Rennen.Folge) L += FString::Printf(TEXT(" %s %.1f,"), Rennen.Name(i), Rennen.Zeit(i)); Melde(FString::Printf(TEXT("GK Ziel: Platz %d in %.2f s, Treffer %d."), Kart.Platz, Kart.Fertig, Rennen.Treffer) + L); }
	if (ProbeZeit > Ende) { Melde(FString::Printf(TEXT("GK Testfahrt fertig: %.1f Runden"), Kart.Weg / Strecke.Laenge)); FPlatformMisc::RequestExit(false); }
}
