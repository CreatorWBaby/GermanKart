#include "KartFigur.h"
#include "Performance/LatencyMarkerModule.h"
#include "Bewegung.h"
#include "Feld.h"
#include "Konto.h"
#include "Online.h"
#include "Strecken.h"
#include "KartSpiel.h"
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
#include "AudioMixerBlueprintLibrary.h"
#include "Sound/SoundWave.h"
#include "Sound/SoundAttenuation.h"
#include "UObject/ConstructorHelpers.h"
#include "UnrealClient.h"
#include "Misc/ConfigCacheIni.h"

using namespace GK;
static FVector U(double x, double y, double z) { return FVector(x * 100, z * 100, y * 100); }              // Spielmaße in Unreal-Maße
static FVector Innen(double x, double y, double z) { return FVector(z * 100, -x * 100, y * 100); }           // Punkt am Kart: x links, y oben, z vorn
static const FLinearColor STUFE[3] = { FLinearColor(.015f, .85f, .6f), FLinearColor(1, .34f, .012f), FLinearColor(.5f, .05f, 1) }, STUFE2[3] = { FLinearColor(.05f, .35f, 1), FLinearColor(1, .72f, .08f), FLinearColor(1, .12f, .75f) }; // je Driftstufe zwei Farben, zwischen denen die Funken schimmern
constexpr float NACHTLICHT = 2.4f; // Scheinwerfer ohne quadratischen Abfall, sonst überstrahlt er jeden Gegner direkt davor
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
	for (const TCHAR* n : { TEXT("Front"), TEXT("Heck"), TEXT("Motorblock"), TEXT("Aero"), TEXT("Auspuff") }) Netz(n, Netze[0], 0);
	GestenBauen();
	Kamera = CreateDefaultSubobject<UCameraComponent>(TEXT("Kamera")); Kamera->SetupAttachment(Wurzel); Kamera->SetUsingAbsoluteLocation(true); Kamera->SetUsingAbsoluteRotation(true); Kamera->bOverrideAspectRatioAxisConstraint = true; Kamera->SetAspectRatioAxisConstraint(EAspectRatioAxisConstraint::AspectRatio_MaintainYFOV); Kamera->bConstrainAspectRatio = false;
	Schein = CreateDefaultSubobject<UPointLightComponent>(TEXT("Schein")); Schein->SetupAttachment(Wurzel); Schein->SetRelativeLocation(Innen(0, .35, -1.9)); Schein->SetIntensityUnits(ELightUnits::Candelas); Schein->SetIntensity(0); Schein->SetAttenuationRadius(900); Schein->SetSourceRadius(20); Schein->SetCastShadows(false);
	Vorne = CreateDefaultSubobject<USpotLightComponent>(TEXT("Vorne")); Vorne->SetupAttachment(Wippe); Vorne->SetRelativeLocation(Innen(0, 1.7, 1.5)); Vorne->SetRelativeRotation(FRotator(-8, 0, 0)); Vorne->SetIntensityUnits(ELightUnits::Unitless); Vorne->bUseInverseSquaredFalloff = false; Vorne->LightFalloffExponent = 3; Vorne->SetIntensity(NACHTLICHT); Vorne->SetLightColor(FLinearColor(1, .86f, .66f)); Vorne->SetAttenuationRadius(6500); Vorne->SetInnerConeAngle(12); Vorne->SetOuterConeAngle(46); Vorne->SetVolumetricScatteringIntensity(1.2f);
	Bild = CreateDefaultSubobject<UPostProcessComponent>(TEXT("Bild")); Bild->SetupAttachment(Wurzel); Bild->bUnbound = true; Bild->Priority = 5; Bild->Settings.bOverride_MotionBlurAmount = Bild->Settings.bOverride_MotionBlurMax = true; Bild->Settings.MotionBlurAmount = Bild->Settings.MotionBlurMax = 0;
	auto Menge = [&](const TCHAR* N, const TCHAR* Netzpfad, const TCHAR* Stoff) { UInstancedStaticMeshComponent* c = CreateDefaultSubobject<UInstancedStaticMeshComponent>(N); c->SetupAttachment(Wurzel); c->SetUsingAbsoluteLocation(true); c->SetUsingAbsoluteRotation(true); c->SetUsingAbsoluteScale(true); ConstructorHelpers::FObjectFinder<UStaticMesh> f(Netzpfad); if (f.Succeeded()) c->SetStaticMesh(f.Object); ConstructorHelpers::FObjectFinder<UMaterialInterface> m(Stoff); if (m.Succeeded()) c->SetMaterial(0, m.Object); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->SetCastShadow(false); c->NumCustomDataFloats = 4; c->SetMobility(EComponentMobility::Movable); return c; };
	Funken = Menge(TEXT("Funken"), TEXT("/Engine/BasicShapes/Sphere"), TEXT("/Game/Materialien/M_Funke")); Rauch = Menge(TEXT("Rauch"), TEXT("/Engine/BasicShapes/Sphere"), TEXT("/Game/Materialien/M_Rauch")); Konfetti = Menge(TEXT("Konfetti"), TEXT("/Engine/BasicShapes/Plane"), TEXT("/Game/Materialien/M_Konfetti")); Gischt = Menge(TEXT("Gischt"), TEXT("/Engine/BasicShapes/Sphere"), TEXT("/Game/Materialien/M_Gischt")); Glut = Menge(TEXT("Glut"), TEXT("/Engine/BasicShapes/Plane"), TEXT("/Game/Materialien/M_Glut")); Glut->NumCustomDataFloats = 6; Schaum = Menge(TEXT("Schaum"), TEXT("/Engine/BasicShapes/Plane"), TEXT("/Game/Materialien/M_Schaum")); Spuren = Menge(TEXT("Spuren"), TEXT("/Engine/BasicShapes/Plane"), TEXT("/Game/Materialien/M_Spur"));
	auto Laut = [&](const TCHAR* N) { UAudioComponent* c = CreateDefaultSubobject<UAudioComponent>(N); c->SetupAttachment(Wurzel); c->bAutoActivate = false; c->bAllowSpatialization = false; return c; };
	for (int32 i = 0; i < 5; i++) Motor.Add(Laut(*FString::Printf(TEXT("Motor%d"), i))); Reifen = Laut(TEXT("Reifen")); ReifenLeicht = Laut(TEXT("ReifenLeicht")); Gummi = Laut(TEXT("Gummi")); Funkeln = Laut(TEXT("Funkeln")); Belag = Laut(TEXT("Belag")); Musik = Laut(TEXT("Musik")); Musik->bIsUISound = true; Umgebung = Laut(TEXT("Umgebung")); Helmklang = Laut(TEXT("Helmklang"));
	for (int32 i = 0; i < 4; i++) { Fremd.Add(Laut(*FString::Printf(TEXT("Fremd%d"), i))); Fremdreifen.Add(Laut(*FString::Printf(TEXT("Fremdreifen%d"), i))); }
	for (const TCHAR* n : { TEXT("Motor0a"), TEXT("Motor1a"), TEXT("Motor2a"), TEXT("Motor3a"), TEXT("Motor4a"), TEXT("count"), TEXT("go"), TEXT("hop"), TEXT("boost"), TEXT("schub_drift1"), TEXT("schub_drift2"), TEXT("schub_drift3"), TEXT("schub_pad"), TEXT("schub_start"), TEXT("schub_trick"), TEXT("schub_wurst"), TEXT("schub_nitro"), TEXT("schub_flug"), TEXT("lap"), TEXT("splash"), TEXT("rempler"), TEXT("drift"), TEXT("drift_leicht"), TEXT("drift_gummi"), TEXT("drift_lose"), TEXT("drift_an"), TEXT("funken1"), TEXT("funken2"), TEXT("funken3"), TEXT("charge1"), TEXT("charge2"), TEXT("charge3"), TEXT("asphalt"), TEXT("gras"), TEXT("wasser"), TEXT("hit"), TEXT("slam"), TEXT("box"), TEXT("use"), TEXT("nitro"), TEXT("schirm"), TEXT("helm"), TEXT("rakete"), TEXT("fass"), TEXT("item"), TEXT("flash"), TEXT("zwerg"), TEXT("up"), TEXT("down"), TEXT("magnet"), TEXT("bug"), TEXT("knall"), TEXT("gib"), TEXT("tick"), TEXT("tack"), TEXT("wirr"), TEXT("grollen"), TEXT("donner"), TEXT("erfolg"), TEXT("kehr"), TEXT("piep"), TEXT("herz"), TEXT("herzweg"), TEXT("gold"), TEXT("goldda"), TEXT("move"), TEXT("ok"), TEXT("back"), TEXT("win"), TEXT("end"), TEXT("ehrung"), TEXT("last"), TEXT("schritt0"), TEXT("roul0"), TEXT("roul1"), TEXT("roul2"), TEXT("roul3"), TEXT("roul4"), TEXT("muenze0"), TEXT("muenze1"), TEXT("muenze2"), TEXT("muenze3"), TEXT("muenze4"), TEXT("absauf"), TEXT("glanz") })
	{ ConstructorHelpers::FObjectFinder<USoundBase> f(*(FString(TEXT("/Game/Klang/S_")) + n)); if (f.Succeeded()) Klaenge.Add(n, f.Object); }
	WF.Teile.SetNum(2000); Glueh.SetNum(4200); WR.Teile.SetNum(1100); WG.Teile.SetNum(5000); WS.Teile.SetNum(700); Schnipsel.SetNum(3200);
}

void AKartFigur::BeginPlay()
{
	Super::BeginPlay(); Ort = UGameplayStatics::GetCurrentLevelName(this); bBereit = Strecke.Laden(FPaths::ProjectContentDir() / TEXT("Daten") / Ort + TEXT(".json")); if (!bBereit) { UE_LOG(LogTemp, Error, TEXT("GK Streckendaten fehlen")); return; }
	if (int32 n = 0; FParse::Value(FCommandLine::Get(), TEXT("GKAuswertung="), n)) { TArray<FString> Orte; for (const FCup& c : Cups()) for (const FOrt& o : c.Orte) Orte.Add(o.Name); Orte.Add(TEXT("Kirmes")); if (FString Nur; FParse::Value(FCommandLine::Get(), TEXT("GKNur="), Nur)) Orte = { Nur }; TArray<FString> Texte; Texte.SetNum(Orte.Num()); // alle Strecken gleichzeitig rechnen
		ParallelFor(Orte.Num(), [&](int32 i) { FStrecke S; Texte[i] = TEXT("== ") + Orte[i] + TEXT("\n"); if (S.Laden(FPaths::ProjectContentDir() / TEXT("Daten") / Orte[i] + TEXT(".json"))) { Texte[i] += Auswerten(S, Werte, n, S.bArena ? R_ARENA : R_RENNEN); if (i % 4 == 0 && !S.bArena) Texte[i] += TEXT("-- K.-o.\n") + Auswerten(S, Werte, n, R_KO) + TEXT("-- Team\n") + Auswerten(S, Werte, n, R_TEAM); } }); FFileHelper::SaveStringToFile(FString::Join(Texte, TEXT("\n")), *(FPaths::ProjectSavedDir() / TEXT("auswertung.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM); FPlatformMisc::RequestExit(true); return; }
	if (float t = 1; FParse::Value(FCommandLine::Get(), TEXT("GKTempo="), t)) UGameplayStatics::SetGlobalTimeDilation(this, t); // Testläufe im Zeitraffer
	bSelbst = FParse::Param(FCommandLine::Get(), TEXT("GKSelbst")); bTasten = FParse::Param(FCommandLine::Get(), TEXT("GKTasten")); bVorfuehrung = Ablauf().bTitel; Vorne->SetIntensity(Strecke.bNacht ? NACHTLICHT : 0); Buehne = GetWorld()->GetSubsystem<UBewegung>();
	const FString Lied = Ablauf().bTitel ? TEXT("Menue") : *Ort;
	if (USoundBase* M = LoadObject<USoundBase>(nullptr, *FString::Printf(TEXT("/Game/Klang/S_Musik_%s"), *Lied))) Klaenge.Add(TEXT("Musik"), M);
	for (auto [C, W] : { TPair<UInstancedStaticMeshComponent*, FWolke*>(Funken, &WF), TPair<UInstancedStaticMeshComponent*, FWolke*>(Rauch, &WR), TPair<UInstancedStaticMeshComponent*, FWolke*>(Gischt, &WG), TPair<UInstancedStaticMeshComponent*, FWolke*>(Schaum, &WS) }) { TArray<FTransform> L; L.Init(FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)), W->Teile.Num()); C->AddInstances(L, false, true); }
	{ TArray<FTransform> L; L.Init(FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)), 900); Spuren->AddInstances(L, false, true); L.Init(L[0], Schnipsel.Num()); Konfetti->AddInstances(L, false, true); }
	if (UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Tempo"))) { Tempo = UMaterialInstanceDynamic::Create(M, this); Bild->Settings.AddBlendable(Tempo, 1); }
	auto Start = [&](UAudioComponent* C, FName N, float V) { if (TObjectPtr<USoundBase>* k = Klaenge.Find(N)) { if (USoundWave* w = Cast<USoundWave>(k->Get())) w->bLooping = true; C->SetSound(*k); C->SetVolumeMultiplier(C == Musik ? Musiklaut(V) : Effekt(V)); C->Play(); } };
	for (int32 i = 0; i < 5; i++) Start(Motor[i], *FString::Printf(TEXT("Motor%da"), i), .001f); Start(Reifen, TEXT("drift"), .001f); Start(ReifenLeicht, TEXT("drift_leicht"), .001f); Start(Gummi, TEXT("drift_gummi"), .001f); Start(Funkeln, TEXT("funken1"), .001f); Start(Belag, TEXT("asphalt"), .001f); Start(Musik, TEXT("Musik"), .42f);
	{ static const TMap<FString, const TCHAR*> L = { { TEXT("Hafen"), TEXT("hafen") }, { TEXT("Landungsbruecken"), TEXT("hafen") }, { TEXT("Reeperbahn"), TEXT("nacht") }, { TEXT("Spree"), TEXT("stadt") }, { TEXT("Alex"), TEXT("platz") }, { TEXT("Olympia"), TEXT("platz") }, { TEXT("Schloss"), TEXT("berge") }, { TEXT("Volksfest"), TEXT("platz") }, { TEXT("Zugspitze"), TEXT("berge") }, { TEXT("Dom"), TEXT("stadt") }, { TEXT("Zollverein"), TEXT("zeche") }, { TEXT("Drachenfels"), TEXT("wald") }, { TEXT("Kirmes"), TEXT("kirmes") }, { TEXT("Heidelberg"), TEXT("stadt") }, { TEXT("Titisee"), TEXT("wald") }, { TEXT("Fernsehturm"), TEXT("stadt") }, { TEXT("Skyline"), TEXT("stadt") }, { TEXT("Saalburg"), TEXT("wald") }, { TEXT("Wilhelmshoehe"), TEXT("berge") }, { TEXT("Dresden"), TEXT("stadt") }, { TEXT("Bastei"), TEXT("berge") }, { TEXT("Denkmal"), TEXT("nacht") }, { TEXT("Pilsum"), TEXT("hafen") }, { TEXT("Heide"), TEXT("wald") }, { TEXT("Harz"), TEXT("wald") }, { TEXT("Sylt"), TEXT("hafen") }, { TEXT("Luebeck"), TEXT("stadt") }, { TEXT("Kiel"), TEXT("hafen") } }; if (const TCHAR* const* n = L.Find(Ort)) if (USoundBase* s = LoadObject<USoundBase>(nullptr, *FString::Printf(TEXT("/Game/Klang/S_%s"), *n))) { Klaenge.Add(TEXT("Umgebung"), s); if (!bVorfuehrung) Start(Umgebung, TEXT("Umgebung"), .22f); } }
	Staerke = FMath::Clamp(Konten().Wert(TEXT("Gegner"), 1), 0, 2);
	Feld = GetWorld()->SpawnActor<AFeld>(); const bool bSchule = !bVorfuehrung && Ablauf().Regel == R_SCHULE; if (bSchule) { FStarter L; L.Fahrer = FSchule::Lehrer(Ablauf().Ich.Fahrer); L.Lack = 0; Ablauf().Wer = { Ablauf().Ich, L }; } else if (Ablauf().Wer.Num() != KARTS) Ablauf().Mischen();
	UOnline* const O = Online(); bNetz = O && O->Aktiv() && O->Phase == UOnline::EPhase::Rennen && !bVorfuehrung; if (bNetz) { O->Angekommen(); Staerke = O->Staerke; } Feld->Aufbauen(Strecke, Ablauf().Wer, !bVorfuehrung && Ablauf().Regel == R_ZEIT ? 1 : bSchule ? 2 : bNetz && Ablauf().Feldzahl ? Ablauf().Feldzahl : KARTS); Ankleiden(); Neustart();
	for (UStaticMeshComponent* c : Netze) c->SetReceivesDecals(false); UBewegung::Bodenschatten(Wurzel, 138, 200);
}
UOnline* AKartFigur::Online() const { const UGameInstance* G = GetGameInstance(); return G ? G->GetSubsystem<UOnline>() : nullptr; }
void AKartFigur::Ruetteln(float K, float D) { if (bVorfuehrung) return; if (K >= Stoss[0] * FMath::Min(1.f, StossRest * 8)) { Stoss[0] = K; Stoss[1] = K * .8f; StossRest = D; } }
// Was die Hände am Controller spüren: der große Motor brummt tief (Schub, Wand, Gras), der kleine summt fein (Reifen, Funken, Schotter)
void AKartFigur::Vibrieren(float Dt)
{
	static const bool bPadTest = FParse::Param(FCommandLine::Get(), TEXT("GKPad")); if (bPadTest) bPad = true; const FKart& k = Kart; const float t = GetWorld()->GetTimeSeconds(), v = FMath::Clamp((float)FMath::Abs(k.v) / 30, 0.f, 1.f); float G = 0, F = 0; const bool Weg = bVorfuehrung || bWartet || bWerkstatt || bEhrung || Zu();
	if (!Weg)
	{
		if (k.Uhr < 0 && k.Gehalten > .08) { const float g = FMath::Min(1.2f, (float)k.Gehalten); F = .15f + .4f * g; G = g > 1.02f ? .55f + .35f * FMath::Sin(t * 40) : .3f * g; } // Burnout: wird stärker, kurz vor dem Absaufen stottert es
		if (k.Gebremst > .05) { G = FMath::Max(G, .55f * FMath::Square(FMath::Max(0.f, FMath::Sin(t * 11))) * FMath::Min(1.f, (float)k.Gebremst)); F *= .3f; } // abgesoffen: der Motor hustet
		if (!k.Luft && k.Uhr > 0)
		{
			if (k.Drift) F = FMath::Max(F, .14f + .13f * k.StufeJetzt(Werte)); if (k.Dreher > 0) { G = FMath::Max(G, .45f); F = FMath::Max(F, .5f); }
			if (k.ImGras) G = FMath::Max(G, .3f * v * (.6f + .4f * FMath::Sin(t * 27))); else if (const int32 B = k.ImWasser ? 0 : Strecke.Grund(k.s)) F = FMath::Max(F, (B == 2 ? .22f : .12f) * v);
		}
		if (k.Schub > 0) G = FMath::Max(G, .22f + .2f * FMath::Min(1.f, (float)k.Schub));
		if (StossRest > 0) { StossRest -= Dt; const float w = FMath::Min(1.f, StossRest * 8); G = FMath::Max(G, Stoss[0] * w); F = FMath::Max(F, Stoss[1] * w); }
	}
	else StossRest = 0; Fuehlen[0] = FMath::Clamp(G, 0.f, 1.f); Fuehlen[1] = FMath::Clamp(F, 0.f, 1.f);
}
// SPX Coins: jeder sammelt für sich, das Rennen selbst merkt davon nichts
void AKartFigur::Sammle()
{
	if (bVorfuehrung || Kart.Uhr <= 0 || Kart.Fertig > 0 || Kart.Raus > 0) return; const double Jetzt = Kart.Uhr * DT;
	for (int32 i = 0; i < MuenzWeg.Num(); i++)
	{
		const FStelle& o = Strecke.Muenzen[i]; if (FMath::Abs(Kart.x - o.x) > 1.7 || FMath::Abs(Kart.z - o.z) > 1.7 || FMath::Abs(Kart.y - o.y) > 2.6 || Jetzt - MuenzWeg[i] < MUENZ_T) continue;
		MuenzWeg[i] = Jetzt; MuenzFolge = Jetzt - MuenzUhr < 1.2 ? FMath::Min(MuenzFolge + 1, 4) : 0; MuenzUhr = Jetzt; MuenzenHier++; MuenzAnzeige = .35f; Erfolge().Muenze(); Ton(*FString::Printf(TEXT("muenze%d"), MuenzFolge), .62f);
		for (int32 k = 0; k < 12; k++) Teilchen(WF, U(o.x, o.y + 1.2, o.z), FVector(Zufall(-420, 420), Zufall(-420, 420), Zufall(150, 620)), (k % 3 ? FLinearColor(1, .62f, .06f) : FLinearColor(1, .95f, .7f)) * 4, 5, Zufall(.3f, .6f), 1300);
	}
}
void AKartFigur::EndPlay(const EEndPlayReason::Type Grund) { if (Erfolge().Ungesichert) Erfolge().Sichern(); Super::EndPlay(Grund); }
void AKartFigur::Neustart()
{
	const bool Ueben = Schule.bNochmal; Schule.bNochmal = false; if (!Ueben) Schule = FSchule(); if (Erfolge().Ungesichert) Erfolge().Sichern(); MuenzWeg.Init(-99, Strecke.Muenzen.Num()); MuenzenHier = MuenzFolge = 0; MuenzUhr = -9;
	const FAblauf& A = Ablauf(); const ERegel Regel = bVorfuehrung ? R_RENNEN : A.Regel; Rennen.TeamIch = bNetz && !Online()->Chef() ? Online()->Ich % 2 : bNetz ? 0 : A.Team; Rennen.bGast = bNetz && !Online()->Chef(); Rennen.Teams = bNetz ? A.Teams : TArray<uint8>(); Rennen.Feldzahl = bNetz ? A.Feldzahl : 0; Rennen.Start(Strecke, Werte, FMath::Rand(), Staerke, A.Wer, Regel, bNetz ? &A.Leute : nullptr);
	if (bNetz && Online()->Chef()) for (const UOnline::FSpieler& s : Online()->Spieler) if (s.Stelle > 0) Rennen.K[s.Stelle].Hilfe = s.Hilfe; if (Rennen.bGast) Rennen.Mensch.Init(true, Rennen.K.Num());
	Buch = FFahrtenbuch(); for (bool b : A.Leute) Buch.Menschen += bNetz && b; if (bNetz) Buch.Menschen--; Versatz.Init(FVector4(0, 0, 0, 0), KARTS); Schrittzahl = 0; bWartet = bNetz; Piep = 0; Nachlauf = 0; FMemory::Memzero(TickAlt); if (Regel == R_ZEIT) { Bestzeiten.Laden(Strecke.Zeitname(Ort)); Aufnahme = FFahrt(); Aufnahme.Wer = A.Ich; ZeitPlatz = 0; } if (Musik->GetSound() && bEnde) Musik->SetVolumeMultiplier(Musiklaut(.42f)), Musik->FadeIn(.2f, 1); Musik->SetPitchMultiplier(1); bFinale = bEnde = bEhrung = false;
	{ static const bool bTestlauf = bSelbst && !FParse::Param(FCommandLine::Get(), TEXT("GKSchau")); if (!bVorfuehrung && !bGeschaut && !bTestlauf && Regel != R_SCHULE && Regel != R_ARENA) for (FKart& k : Rennen.K) k.Uhr -= SCHAU; if (!bVorfuehrung) bGeschaut = true; } // beim ersten Start auf der Strecke zuerst die Übersicht
	Rennen.K[0].Hilfe = Ablauf().bHilfe && !bVorfuehrung; Kart = Davor = Letzt = Rennen.K[0]; Vorher = Rennen.K; ZielZeit = PlatzAnzeige = RufZeit = 0; PlatzAlt = Kart.Platz; Rest = 0; bKamNeu = true; WellenZeit = GetWorld()->GetTimeSeconds(); LosAnzeige = RundenAnzeige = 0; bSpur = bFleck = false; TastenLenkung = 0; }
static const TCHAR* KLANGNAME[] = { TEXT("Motor"), TEXT("boxer"), TEXT("trecker"), TEXT("acht"), TEXT("strom") };
static int32 Klangart(const FStarter& S)
{
	static const TMap<FString, int32> L = { { TEXT("Badewanne"), 3 }, { TEXT("Rasenmäher"), 1 }, { TEXT("Strandkorb"), 1 }, { TEXT("Einkaufswagen"), 4 }, { TEXT("Getränkekiste"), 1 }, { TEXT("Schubkarre"), 2 }, { TEXT("Kinderwagen"), 4 }, { TEXT("Wanderstiefel"), 1 }, { TEXT("Kirschtorte"), 3 }, { TEXT("Mülltonne"), 2 }, { TEXT("Briefkasten"), 4 }, { TEXT("Gießkanne"), 1 }, { TEXT("Sofa"), 3 }, { TEXT("U-Boot"), 2 }, { TEXT("Zeppelin"), 4 }, { TEXT("Dampflok"), 2 }, { TEXT("Konzertflügel"), 3 }, { TEXT("Werkzeugkasten"), 1 }, { TEXT("Autoscooter"), 4 }, { TEXT("Motorrad"), 3 }, { TEXT("Quad"), 1 }, { TEXT("Buggy"), 1 }, { TEXT("Schneepflug"), 2 }, { TEXT("Trike"), 3 }, { TEXT("Kabinenroller"), 1 }, { TEXT("Hochrad"), 1 }, { TEXT("Luftkissenboot"), 4 }, { TEXT("Formelflitzer"), 3 }, { TEXT("Trecker"), 2 } };
	static const int32 KLANG[] = { 0, 3, 4, 1, 0, 2 }; return S.Motor ? KLANG[S.Motor] : L.FindRef(AlleKarts()[S.Kart].Name);
}
void AKartFigur::Losgehts() { if (bNetz || !Ueberblick()) return; for (FKart& k : Rennen.K) k.Uhr = -COUNTDOWN; for (FKart& k : Vorher) k.Uhr = -COUNTDOWN; Kart.Uhr = Davor.Uhr = Letzt.Uhr = -COUNTDOWN; Rest = 0; Ton(TEXT("ok")); }
void AKartFigur::Ankleiden()
{
	AFeld::Einkleiden(Ablauf().Ich, Netze, true); GestenKleiden(); bZweirad = Ablauf().Ich.Raeder().Zweirad(); SchauNeu = 0; // Motorklang passend zum Kart: 0 knatternd, 1 Boxer, 2 Trecker, 3 Achtzylinder, 4 Strom
	const int32 Neu = Klangart(Ablauf().Ich); if (Neu == MotorArt) return; MotorArt = Neu; const TCHAR* const* N = KLANGNAME; for (int32 i = 0; i < 5; i++) if (USoundWave* w = LoadObject<USoundWave>(nullptr, *FString::Printf(TEXT("/Game/Klang/S_%s%da"), N[Neu], i))) { w->bLooping = true; Motor[i]->SetSound(w); Motor[i]->Play(); }
}
void AKartFigur::Werkstatt(bool bAuf)
{
	if (bWerkstatt == bAuf || !bBereit) return; bWerkstatt = bAuf; Feld->SetActorHiddenInGame(bAuf); for (UInstancedStaticMeshComponent* c : { Funken.Get(), Rauch.Get(), Spuren.Get(), Glut.Get() }) c->SetVisibility(!bAuf); for (UAudioComponent* c : Motor) c->SetVolumeMultiplier(.0001f); for (UAudioComponent* c : { Reifen.Get(), Funkeln.Get(), Belag.Get() }) c->SetVolumeMultiplier(.0001f); Lautstaerke();
	if (bAuf) { SchauZeit = 0; SchauDreh = -28; GestenZeit = 0; GestenKleiden(); Schein->SetIntensity(0); Vorne->SetIntensity(0); return; }
	GestenAus(); Ablauf().Mischen(); Feld->Besetzen(Ablauf().Wer); Vorne->SetIntensity(Strecke.bNacht ? NACHTLICHT : 0); Vorne->SetRelativeLocationAndRotation(Innen(0, 1.7, 1.5), FRotator(-8, 0, 0)); Vorne->SetUsingAbsoluteLocation(false); Vorne->SetUsingAbsoluteRotation(false); Wurzel->SetRelativeScale3D(FVector(1)); Neustart();
}
void AKartFigur::Schaustellen(float Dt)
{
	// Während der Geste schaut das Kart zur Kamera, danach dreht es sich weiter
	SchauZeit += Dt; GestenZeit += Dt; if (FMath::Fmod(GestenZeit, GESTEN_RUNDE) < 4.6f) SchauDreh += FMath::FindDeltaAngleDegrees(SchauDreh, 6.f) * FMath::Min(1.f, Dt * 6); else SchauDreh += 31 * Dt;
	SchauNeu = FMath::Min(1.f, SchauNeu + Dt * 3.5f); const float u = 1 - FMath::Pow(1 - SchauNeu, 3.f); double x, y, z, r; const double s = 14; Strecke.Ort(s, 0, x, y, z, r); const FVector O = U(x, Strecke.Boden(s, 0), z); const float Fahrt = 90 - FMath::RadiansToDegrees(r); const FVector V = FRotator(0, Fahrt, 0).Vector();
	SetActorLocationAndRotation(O, FRotator(0, Fahrt + SchauDreh, 0)); Wurzel->SetWorldScale3D(FVector(.7f + .3f * u + FMath::Sin(u * PI) * .08f)); Wippe->SetRelativeTransform(FTransform::Identity); Netze[0]->SetRelativeRotation(FRotator(0, -90, 0)); Mann->SetRelativeRotation(FRotator::ZeroRotator); Hals->SetRelativeRotation(FRotator(0, FMath::Sin(SchauZeit * .9f) * 16, 0)); for (USceneComponent* c : Lenkachse) c->SetRelativeRotation(FRotator::ZeroRotator); for (UStaticMeshComponent* c : Netze) c->SetVisibility(true);
	// -GKGesten: jeder Fahrer beim Winken und zweimal in seinem Move, als Bild zum Prüfen (Screenshots/fahrtG*.png)
	static const bool bGesten = FParse::Param(FCommandLine::Get(), TEXT("GKGesten")); static float GT = 0; static int32 GN = 0; static bool bGF = false; if (bGesten) { static const float WANN[3] = { 1.1f, 2.75f, 3.6f }; if (GT == 0) { if (GN >= 72) { FPlatformMisc::RequestExit(false); return; } if (GN % 3 == 0) { Ablauf().Ich = FStarter(); Ablauf().Ich.Fahrer = GN / 3; Ankleiden(); } bGF = false; } GT += Dt; GestenZeit = WANN[GN % 3]; SchauDreh = 6; SchauNeu = 1; SchauNah = 1; if (GT > .7f && !bGF) { bGF = true; FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtG%02d.png"), GN), false, false); } if (GT > 1.f) { GT = 0; GN++; } }
	GestenZeigen();
	// Die Kamera schaut links am Kart vorbei, damit daneben Platz für die Auswahl ist
	const bool bNah = FMath::Fmod(GestenZeit, GESTEN_RUNDE) < 4.5f; SchauNah = FMath::FInterpTo(SchauNah, bNah ? 1.f : 0.f, Dt, 4.f); const FVector K = O + V * (640 - 165 * SchauNah) + FVector(0, 0, 215 + 5 * SchauNah); const FRotator B = (O + FVector(0, 0, 105 + 20 * SchauNah) - K).Rotation(); /* bei der Geste rückt die Kamera näher */ Kamera->SetWorldLocationAndRotation(K, FRotator(B.Pitch, B.Yaw - 17, 0)); Kamera->SetFieldOfView(66); if (Tempo) Tempo->SetScalarParameterValue(TEXT("Staerke"), 0); Bild->Settings.bOverride_SceneColorTint = false;
	Vorne->SetUsingAbsoluteLocation(true); Vorne->SetUsingAbsoluteRotation(true); const FVector L = K + FVector(0, 0, 260); Vorne->SetWorldLocationAndRotation(L, (O + FVector(0, 0, 80) - L).Rotation()); Vorne->SetIntensity(Strecke.bNacht ? 2.2f : 0);
	// -GKPassbild: Porträts aller Fahrer hoch über der Strecke vor blauem Himmel, für die Kontenseiten. Danach Werkzeug/unreal/passbild.ps1
	static const bool bPass = FParse::Param(FCommandLine::Get(), TEXT("GKPassbild")); if (!bPass) return; static float t = 0; static int32 n = -1; static bool bFoto = false; t += Dt; if (n < 0 || t > 1.2f) { if (++n >= AlleFahrer().Num()) { FPlatformMisc::RequestExit(false); return; } t = 0; bFoto = false; Ablauf().Ich = FStarter(); Ablauf().Ich.Fahrer = n; Ankleiden(); }
	SetActorLocationAndRotation(O + FVector(0, 0, 40000), FRotator(0, 24, 0)); Wurzel->SetWorldScale3D(FVector(1)); Hals->SetRelativeRotation(FRotator(0, -10, 0)); const FVector Kopf = Hals->GetComponentLocation() + FVector(0, -4, 40), Von = Kopf + FVector(392, 0, 14); Kamera->SetWorldLocationAndRotation(Von, (Kopf - Von).Rotation()); Kamera->SetFieldOfView(42); if (t > .8f && !bFoto) { bFoto = true; FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtP%02d.png"), n), true, false); }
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
// Nach einer Änderung in den Einstellungen. Motor, Reifen und Belag stellen sich beim Fahren selbst ein
void AKartFigur::Stumm(bool An) { for (UAudioComponent* k : { Musik.Get(), Umgebung.Get() }) if (k && k->bIsPaused != An) k->SetPaused(An); }
// Test: -GKAufnahme schreibt den fertigen Ton als Datei, -GKSolo lässt dabei nur Motor und Reifen übrig
static bool Solo() { static const bool b = FParse::Param(FCommandLine::Get(), TEXT("GKSolo")); return b; }
void AKartFigur::Lautstaerke() { if (Solo()) { Musik->SetVolumeMultiplier(.0001f); Umgebung->SetVolumeMultiplier(.0001f); return; } if (!bEnde) Musik->SetVolumeMultiplier(Musiklaut(.42f * Ducken)); Umgebung->SetVolumeMultiplier(bWerkstatt || bVorfuehrung ? .0001f : Effekt(.22f)); }
void AKartFigur::Ton(FName N, float V, float H) { if (bVorfuehrung || Solo()) return; if (TObjectPtr<USoundBase>* k = Klaenge.Find(N)) { Toene.FindOrAdd(N)++; UGameplayStatics::PlaySound2D(this, *k, Effekt(V), H); } else if (USoundBase* s = LoadObject<USoundBase>(nullptr, *(TEXT("/Game/Klang/S_") + N.ToString()))) { Klaenge.Add(N, s); Ton(N, V, H); } else Toene.FindOrAdd(FName(*(TEXT("FEHLT_") + N.ToString())))++; }
void AKartFigur::Ereignis(uint32 E)
{
	if (E & E_ZAEHL) Ton(TEXT("count"), .5f); if (E & E_START) { Ton(TEXT("go"), .6f); LosAnzeige = 1.7f; } if (E & E_AB) { Ton(TEXT("absauf"), .8f); Hub = -5; LosAnzeige = 0; Ruck = FMath::Max(Ruck, .5f); Rufe(TEXT("Abgesoffen! Gib erst bei der 1 Gas."), 2.6f); Ruetteln(.5f, .5f); } if (E & E_HUEPF) Ton(TEXT("hop"), .45f); if (E & E_SCHUB) { Ruetteln(.6f, .22f); if (Kart.SchubArt == GK::V_START) { const FTransform T = GetActorTransform(); for (int32 i = 0; i < 90; i++) { const float e = i % 2 ? 1 : -1; Teilchen(WF, T.TransformPosition(Innen(e * .3, .56, -1.45)), -T.GetUnitAxis(EAxis::X) * Zufall(150, 1100) + FVector(Zufall(-170, 170), Zufall(-170, 170), Zufall(-40, 260)), (i % 4 ? FLinearColor(1, .3f, .02f) : FLinearColor(1, .8f, .2f)) * Zufall(2, 7), Zufall(30, 60), Zufall(.2f, .55f), 0, -40); } } static const TCHAR* N[] = { TEXT("boost"), TEXT("schub_drift1"), TEXT("schub_drift2"), TEXT("schub_drift3"), TEXT("schub_pad"), TEXT("schub_start"), TEXT("schub_trick"), TEXT("schub_wurst"), TEXT("schub_nitro") }; Ton(N[FMath::Clamp(Kart.SchubArt, 0, 8)], .75f); Ruck = FMath::Max(Ruck, .35f); }
	if (E & E_REMPLER) { Ton(TEXT("rempler"), .4f); Ruck = FMath::Max(Ruck, .3f); Ruetteln(.45f, .15f); } if (E & E_WAND) { Ton(TEXT("rempler"), .6f); Ruck = FMath::Max(Ruck, .6f); Ruetteln(.7f, .2f); } if (E & E_DREHER) { Ton(TEXT("hit"), .6f); Ruck = 1; HitZeit = .6f; Ruetteln(1, .35f); } if (E & E_LANDUNG) { Hub = -7; Ruck = FMath::Max(Ruck, .16f); Ruetteln(.5f, .14f); } if (E & E_PLATSCH) Ton(TEXT("splash"), .6f); if (E & E_PLATT) { Ton(TEXT("slam"), .8f); Ruck = 1; Rufe(TEXT("Platt!"), 1.2f); Ruetteln(1, .5f); } if (E & E_FLUG) { Ton(TEXT("schub_flug"), .8f); Rufe(TEXT("Abkürzung!")); } if (E & E_KRAN) Ton(TEXT("use"), .6f);
	if ((E & E_RUNDE) && Kart.Runde <= Rennen.Runden && Rennen.Regel != R_SCHULE) { RundenAnzeige = 3; if (Kart.Runde == Rennen.Runden - 1) { Ton(TEXT("last"), .55f); Rufe(TEXT("Letzte Runde!"), 2); Musik->SetPitchMultiplier(1.0595f); } else Ton(TEXT("lap"), .5f); } if (E & E_STUFE) { Ton(*FString::Printf(TEXT("charge%d"), Kart.StufeJetzt(Werte)), .5f); Ruetteln(.35f, .12f); }
}

// Was im Rennen gerade passiert ist: Töne, Splitter und Hinweise
void AKartFigur::Meldungen()
{
	for (const FMeldung& m : Rennen.Meldungen)
	{
		const FVector O = U(m.x, m.y, m.z); const float Nah = m.Nr == 0 ? 1.f : FMath::Max(0.f, 1 - (float)FVector::Dist(O, GetActorLocation()) / 4500); if (Nah <= 0) continue; auto Z = [](float a) { return Zufall(-a, a); };
		if (m.Art == M_KISTE) { Ton(TEXT("box"), .55f * Nah); const FLinearColor F[5] = { FLinearColor(1, .06f, .08f), FLinearColor(1, .45f, 0), FLinearColor(.02f, .55f, .1f), FLinearColor(.02f, .35f, 1), FLinearColor(.45f, .08f, 1) }; for (int32 i = 0; i < 18; i++) Teilchen(WF, O + FVector(Z(50), Z(50), 140 + Z(50)), FVector(Z(700), Z(700), Zufall(250, 850)), F[FMath::RandRange(0, 4)] * 3, 7, Zufall(.4f, .8f), 1600); }
		else if (m.Art == M_TREFFER) { if (m.Nr || HitZeit <= 0) Ton(TEXT("hit"), .5f * Nah); for (int32 i = 0; i < 22; i++) Teilchen(WF, O + FVector(0, 0, 80), FVector(Z(800), Z(800), Zufall(200, 800)), FLinearColor(1, .7f, .1f) * 4, 6, Zufall(.3f, .6f), 1300); }
		else if (m.Art == M_SCHIRM) { Ton(TEXT("schirm"), .7f * Nah); if (!m.Nr) Rufe(TEXT("Helm hat gehalten!"), 1.6f); }
		else if (m.Art == M_NUTZEN)
		{
			const FName N = m.Wert == I_KAFFEE ? TEXT("nitro") : m.Wert == I_SCHIRM ? TEXT("schirm") : m.Wert == I_RAKETE ? TEXT("rakete") : m.Wert == I_FASS ? TEXT("fass") : m.Wert == I_BLITZER ? TEXT("flash") : m.Wert == I_ZWERG ? TEXT("zwerg") : m.Wert == I_SEIL ? TEXT("magnet") : TEXT("use"); if (m.Nr || m.Wert != I_SCHIRM) Ton(N, .6f * Nah); if (m.Wert == I_KAFFEE) { if (!m.Nr) Blau = .75f; const FTransform T = m.Nr ? Feld->Lage(m.Nr) : GetActorTransform(); for (int32 i = 0; i < 110; i++) { const float e = i % 2 ? 1 : -1; const FVector Q = -T.GetUnitAxis(EAxis::X) * Zufall(200, 1500) + FVector(Z(150), Z(150), Zufall(-30, 220)); if (i % 5) Teilchen(WF, T.TransformPosition(Innen(e * .3, .56, -1.45)), Q, (i % 3 ? FLinearColor(.03f, .22f, 1) : FLinearColor(.45f, .9f, 1)) * Zufall(2, 8), Zufall(24, 56), Zufall(.2f, .6f), 0, -40); else Teilchen(WR, T.TransformPosition(Innen(e * .35, .7, -1.2)), Q * .35f, FLinearColor(.75f, .9f, 1, .45f), 45, Zufall(.4f, .8f), -60, 200); } } // blaue Stichflamme und kalter Dampf
			if (m.Wert == I_BLITZER) for (int32 i = 0; i < 90; i++) { const float w = i * 2 * PI / 90; Teilchen(WF, O + FVector(0, 0, 90), FVector(FMath::Cos(w), FMath::Sin(w), .05f) * 4200, FLinearColor(.7f, .85f, 1) * 7, 14, .55f); }
		}
		else if (m.Art == M_KNALL) { Ton(TEXT("knall"), .9f * Nah); if (!m.Nr) { Rufe(TEXT("Kuckuck!")); Ruetteln(1, .6f); } for (int32 i = 0; i < 50; i++) Teilchen(WF, O + FVector(0, 0, 150), FVector(Z(1500), Z(1500), Zufall(-200, 1500)), (FMath::RandBool() ? FLinearColor(1, .35f, .04f) : FLinearColor(1, .8f, .2f)) * Zufall(2, 6), 16, Zufall(.4f, .8f), 900); for (int32 i = 0; i < 14; i++) Teilchen(WR, O + FVector(Z(80), Z(80), 120), FVector(Z(300), Z(300), Zufall(100, 400)), FLinearColor(.25f, .24f, .26f, .6f), 60, Zufall(.6f, 1.1f), -40, 220); }
		else if (m.Art == M_UHR) { Ton(TEXT("gib"), .6f * Nah); if (!m.Nr) Rufe(TEXT("Remple jemanden an!")); }
		else if (m.Art == M_UMLEITUNG) { Ton(TEXT("wirr"), .6f * Nah); if (!m.Nr) { Rufe(TEXT("Umleitung!")); Ruetteln(.6f, .25f); } }
		else if (m.Art == M_HERZ) { if (!m.Nr) { if (m.Wert >= JAGD_WERT) { Ton(TEXT("gold"), .7f); Rufe(FString::Printf(TEXT("%d Herzen!"), m.Wert)); Ruetteln(.6f, .3f); } else Ton(m.Wert > 0 ? TEXT("herz") : TEXT("herzweg"), m.Wert > 0 ? .42f : .6f); } for (int32 i = 0; i < 12; i++) Teilchen(WF, O + FVector(0, 0, 130), FVector(Z(500), Z(500), Zufall(200, 700)), (m.Wert >= JAGD_WERT ? FLinearColor(1, .7f, .1f) : FLinearColor(1, .15f, .4f)) * 3, 6, Zufall(.4f, .7f), 1200); }
		else if (m.Art == M_RAUS) { Ton(TEXT("kehr"), .9f * Nah); if (!m.Nr) { Rufe(TEXT("Rausgefegt!"), 3); Ruetteln(1, .7f); } for (int32 i = 0; i < 26; i++) Teilchen(WR, O + FVector(Z(120), Z(120), 40), FVector(Z(500), Z(500), Zufall(80, 380)), FLinearColor(.72f, .67f, .56f, .6f), 40, Zufall(.5f, 1), 0, 180); }
	}
	for (const FMeldung& m : Rennen.Meldungen) if (m.Art == M_GOLD) { Ton(TEXT("goldda"), .6f); Rufe(TEXT("Goldenes Herz!")); } else if (m.Art == M_RAUS && m.Nr && !(Kart.Raus > 0)) Ton(TEXT("lap"), .3f);
	if (Rennen.Regel != R_SCHULE) Buch.Meldungen(Rennen.Meldungen); Rennen.Meldungen.Reset(); HitZeit -= (float)DT; const FKart Davor2 = Letzt; Letzt = Kart; // Vergleich mit dem zuletzt gezeigten Stand, denn online springt der Rechenstand auch einmal
	const FKart& D = Davor2; const FVector Hier = GetActorLocation(); auto Nahe = [&](int32 i, float Weit) { return i ? FMath::Max(0.f, 1 - (float)FVector::Dist(Feld->Lage(i).GetLocation(), Hier) / Weit) : 1.f; };
	if (Kart.Langsam > D.Langsam + .2) { Rufe(TEXT("Ein Magnet zieht an dir!")); Ton(TEXT("magnet"), .6f); } if (Kart.Zettel > D.Zettel + .2) Ton(TEXT("grollen"), .7f); if (Kart.Zettel > 0 && Kart.Zettel <= ZETTEL_AN && D.Zettel > ZETTEL_AN) { Rufe(TEXT("Blitzschlag!")); Ton(TEXT("donner"), .9f); Ruetteln(.9f, .4f); }
	for (int32 i = 0; i < Rennen.K.Num() && i < Vorher.Num(); i++) if (Rennen.K[i].Zettel > 0 && Rennen.K[i].Zettel <= ZETTEL_AN && Vorher[i].Zettel > ZETTEL_AN) // Einschlag: Funkenkranz und Rauch
	{
		const FVector O = i ? Feld->Lage(i).GetLocation() : Hier; if (i) if (const float v = Nahe(i, 5000); v > 0) Ton(TEXT("donner"), .45f * v);
		for (int32 n = 0; n < 40; n++) { const float w = n * 2 * PI / 40, q = Zufall(700, 1700); Teilchen(WF, O + FVector(0, 0, 25), FVector(FMath::Cos(w) * q, FMath::Sin(w) * q, Zufall(60, 700)), (n % 3 ? FLinearColor(.55f, .4f, 1) : FLinearColor(.8f, .95f, 1)) * Zufall(4, 9), Zufall(5, 12), Zufall(.25f, .6f), 1500); } for (int32 n = 0; n < 8; n++) Teilchen(WR, O + FVector(Zufall(-60, 60), Zufall(-60, 60), 30), FVector(Zufall(-200, 200), Zufall(-200, 200), Zufall(80, 260)), FLinearColor(.2f, .19f, .26f, .5f), 45, Zufall(.5f, .9f), -30, 160);
	}
	// Nach dem Blitz qualmt das Kart, solange es sich dreht und schrumpft, dünner auch danach; beim Zurückwachsen pufft es einmal
	for (int32 i = 0; i < Rennen.K.Num() && i < Vorher.Num(); i++)
	{
		const FKart& k = Rennen.K[i]; if (!(k.Zettel > 0 && k.Zettel <= ZETTEL_AN) || Nahe(i, 9000) <= 0) continue;
		const FVector O = i ? Feld->Lage(i).GetLocation() : Hier; const float g = (float)Groesse(k), e = (float)(ZETTEL_AN - k.Zettel); const bool bDreht = e < ZETTEL_DREH + .15, bWaechst = k.Zettel <= .5 && Vorher[i].Zettel > .5;
		const int32 n = bWaechst ? 12 : FMath::FRand() < (float)DT * (bDreht ? 115 : 22) ? 1 : 0;
		for (int32 j = 0; j < n; j++) { const float w = Zufall(0, 2 * PI), r = Zufall(20, 75) * g; const float h = bWaechst ? .85f : Zufall(.1f, .34f); Teilchen(WR, O + FVector(FMath::Cos(w) * r, FMath::Sin(w) * r, Zufall(35, 110) * g), FVector(FMath::Cos(w) * (bWaechst ? 260 : 90), FMath::Sin(w) * (bWaechst ? 260 : 90), Zufall(130, 300)), FLinearColor(h, h * .98f, h * 1.06f, bDreht ? .62f : .45f), (bDreht ? 48 : 26) * (.5f + .5f * g), Zufall(.6f, 1.15f), -60, bDreht ? 190 : 110); }
		if (bDreht && FMath::FRand() < (float)DT * 30) Teilchen(WF, O + FVector(Zufall(-60, 60) * g, Zufall(-60, 60) * g, Zufall(40, 120) * g), FVector(Zufall(-420, 420), Zufall(-420, 420), Zufall(150, 520)), FLinearColor(.6f, .75f, 1) * Zufall(4, 8), Zufall(3, 7), Zufall(.2f, .45f), 1300);
	}
	if (Kart.Heben > 0 && !(D.Heben > 0)) Ton(TEXT("bug"), .6f); if (Kart.Los > 0 && Kart.Uhr % 5 == 0) Ton(*FString::Printf(TEXT("roul%d"), FMath::RandRange(0, 4)), .3f);
	for (int32 i = 0; i < Rennen.K.Num(); i++) { const FKart& k = Rennen.K[i]; if (!(k.Kuckuck > 0)) { TickAlt[i] = 0; continue; } const double e = UHR_T - k.Kuckuck; const int32 n = FMath::FloorToInt32((e * 1.6 + e * e * .16) * 2); if (n != TickAlt[i]) { TickAlt[i] = n; if (const float v = Nahe(i, 4000); v > 0) Ton(n % 2 ? TEXT("tack") : TEXT("tick"), .45f * v * (k.Kuckuck < 2.2 ? 1.5f : 1)); } }
	if (Rennen.Regel == R_KO && Kart.Uhr > 0) { const int32 n = !(Kart.Raus > 0) && Rennen.Noch() > 1 && Rennen.Letzter() == 0 ? FMath::CeilToInt32(Rennen.KoZeit()) : 9; if (n < 6 && n > 0 && n != Piep) Ton(TEXT("piep"), n < 3 ? .5f : .35f); Piep = n; }
	if (Rennen.Regel == R_ARENA && Kart.Uhr > 0) { const int32 n = FMath::CeilToInt32(Rennen.Rest()); if (n <= 30 && !bFinale) { bFinale = true; Rufe(TEXT("Noch 30 Sekunden!"), 2); Ton(TEXT("last"), .55f); Musik->SetPitchMultiplier(1.0595f); } if (n < 11 && n > 0 && n != Piep) Ton(TEXT("piep"), n < 4 ? .5f : .35f); Piep = n; if (Kart.Platz == 1 && D.Platz > 1 && !bEnde && RufZeit <= 0) Rufe(TEXT("Du führst!")); }
	if (Kart.Item && !D.Item) Ton(TEXT("item"), .6f);
	if (Kart.Uhr > 60 && Kart.Platz != PlatzAlt && !bEnde && Rennen.K.Num() > 2) { if (PlatzAnzeige <= 0) Ton(Kart.Platz < PlatzAlt ? TEXT("up") : TEXT("down"), .35f); PlatzAnzeige = .6f; } PlatzAlt = Kart.Platz;
	if (Zu() && !bEnde && !bVorfuehrung && Rennen.Regel == R_SCHULE) // bestanden: Führerschein, Konfetti und beim ersten Mal ein Startgeld
	{
		bEnde = true; Musik->FadeOut(.6f, 0); Ton(TEXT("win"), .7f); Rufe(TEXT("Bestanden!"), 3); Feiern(true); bErstmals = !Konten().Wert(TEXT("Fahrschule")); if (bErstmals) { Konten().Setze(TEXT("Fahrschule"), 1); MuenzenHier += FSchule::LOHN; Erfolge().Muenzen += FSchule::LOHN; } Erfolge().Sichern();
	}
	else if (Zu() && !bEnde && !bVorfuehrung)
	{
		bEnde = true; Musik->FadeOut(.6f, 0); Ton(Kart.Platz <= 3 && !(Kart.Raus > 0) ? TEXT("win") : TEXT("end"), .7f);
		if (Rennen.Regel == R_ZEIT) { Aufnahme.Zeit = Kart.Fertig; ZeitVorher = Bestzeiten.Zeiten.Num() ? Bestzeiten.Zeiten[0] : 0; ZeitPlatz = Bestzeiten.Eintragen(Strecke.Zeitname(Ort), Aufnahme); Rufe(ZeitPlatz == 1 ? TEXT("Bestzeit!") : TEXT("Im Ziel!"), 3); if (!bVorfuehrung) Buch.Zeit(Rennen, ZeitPlatz == 1 && ZeitVorher > 0); }
		else { if (!(Kart.Raus > 0)) Rufe(Kart.Platz == 1 ? FString(TEXT("Sieg!")) : FString::Printf(TEXT("%d. Platz"), Kart.Platz), 3); Nachlauf = .5f; }
	}
	// Achievements erst kurz nach dem Zieleinlauf werten, damit beim Fotofinish auch der Zweite im Ziel ist. Teams zählen, wenn alle da sind
	if (Nachlauf > 0 && (Rennen.Regel != R_TEAM || Rennen.bEnde)) if ((Nachlauf -= (float)DT) <= 0 && !bVorfuehrung) { Buch.Ende(Rennen); static const int32 LOHN[] = { 30, 24, 20, 16, 14, 12 }; const int32 n = Kart.Raus > 0 ? 5 : Kart.Platz < 7 ? LOHN[FMath::Max(1, Kart.Platz) - 1] : 10; MuenzenHier += n; Erfolge().Muenzen += n; Erfolge().Sichern(); MuenzAnzeige = .35f; } // Preisgeld für den Platz
	const double Z = Rennen.Verfolger(0); ZwergPiep -= (float)DT; if (Z > 0 && ZwergPiep <= 0) { Ton(TEXT("zwerg"), .5f); ZwergPiep = Z < 25 ? .7f : 1.6f; }
}
// Funkenflug beim Driften: Jeder Funke fliegt mit Schwerkraft und Luftwiderstand, prallt von der Straße ab, zerspringt manchmal und kühlt vom weißen Kern zur Stufenfarbe ab
void AKartFigur::Spruehe(const FVector& O, const FVector& V, int32 Stufe, float Breit, float Dauer, const FVector& Hoch, double Hoehe, bool bGross)
{
	FGlut& g = Glueh[GluehNr]; GluehNr = (GluehNr + 1) % Glueh.Num(); g.Ort = O; g.Tempo = V; g.Hoch = Hoch; g.Hoehe = Hoehe; g.Breit = Breit; g.Rest = g.Dauer = Dauer; g.Phase = Zufall(0, 6.28f); g.bGross = bGross; g.Stufe = (int8)Stufe;
	g.Farbe = Stufe ? FMath::Lerp(STUFE[Stufe - 1], STUFE2[Stufe - 1], Zufall(0, 1)) : FLinearColor(1, .42f, .08f);
}
void AKartFigur::Gluehen(float Dt)
{
	const int32 MAX = 5400; if (Glut->GetInstanceCount() < MAX) { TArray<FTransform> L; L.Init(FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)), MAX); Glut->ClearInstances(); Glut->AddInstances(L, false, true); GlutAlt = 0; }
	const FVector Auge = Kamera->GetComponentLocation(); const float t = GetWorld()->GetTimeSeconds(); const FVector KamTempo = bGlutKam && Dt > 0 ? ((Auge - GlutKam) / Dt).GetClampedToMaxSize(6000) : FVector::ZeroVector; GlutKam = Auge; bGlutKam = true;
	TArray<FTransform> L; TArray<float> F; L.Reserve(MAX); F.Reserve(MAX * 6);
	// Art 0: Strich mit Schweif, 1: Lichtfleck auf der Straße, 2: Schein am Reifen
	auto Flaeche = [&](const FVector& Ort, const FVector& X, const FVector& Zu, float Lang, float Breit, const FLinearColor& f, float A, float Heiss, float Art) { if (L.Num() >= MAX) return; L.Add(FTransform(FRotationMatrix::MakeFromXZ(X, Zu).ToQuat(), Ort, FVector(Lang / 100, Breit / 100, 1))); F.Append({ f.R, f.G, f.B, A, Heiss, Art }); };
	auto Quelle = [&](const FKart& k, const FTransform& T, const FStarter& W, int32 Nr)
	{
		static const bool bSchau = FParse::Param(FCommandLine::Get(), TEXT("GKGlut")); // nur zum Prüfen: alle Stufen nacheinander ohne Drift
		const bool bAn = (bSchau ? k.Uhr > 0 : k.Drift != 0) && !k.Luft && k.Weg0 <= 0 && k.Raus <= 0 && !k.ImWasser; const int32 St = !bAn ? 0 : bSchau ? (int32)(t / 1.5f) % 4 : k.StufeJetzt(Werte); const bool bNeu = St > GlutStufe[Nr]; GlutStufe[Nr] = St; if (!bAn) { GlutRest[Nr] = 0; return; }
		const FStand Q = W.Raeder(); const FVector V = T.GetUnitAxis(EAxis::X), R = T.GetUnitAxis(EAxis::Y), Hoch = T.GetUnitAxis(EAxis::Z), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; const double Hoehe = FVector::DotProduct(T.GetLocation(), Hoch) + 2.5;
		const float Ferne = Nr ? .45f : 1; GlutRest[Nr] += Dt * Ferne * (St ? 420 + St * 330 : 150); int32 n = FMath::Min(60, FMath::FloorToInt32(GlutRest[Nr])); GlutRest[Nr] -= FMath::FloorToFloat(GlutRest[Nr]); const int32 Schwall = bNeu ? (Nr ? 70 : 220) : 0;
		for (int32 i = 0; i < n + Schwall; i++)
		{
			const bool bS = i >= n; const float e = i % 2 ? 1 : -1, Kraft = FMath::Pow(Zufall(0, 1), 1.6f); // wenige fliegen weit, die meisten bleiben nah am Reifen
			const FVector O = T.TransformPosition(Innen(-e * (Q.hx + Zufall(-.09, .09)), .06, Q.hz - .1 - Zufall(0, .16))) + Fahrt * Zufall(-Dt, 0); // über das Bild verteilt, damit kein Takt sichtbar wird
			const FVector v = bS ? Fahrt * .85f + (R * e * Zufall(.1, 1) + V * Zufall(-1, .35)).GetSafeNormal() * Zufall(220, 900) + Hoch * Zufall(160, 760)
				: Fahrt * Zufall(.7, .97) - V * (60 + 260 * Kraft) + R * (-e * Zufall(-80, 240 + (380 + St * 110) * Kraft)) + Hoch * (70 + (190 + St * 60) * Zufall(.05, 1) + 330 * Kraft);
			const bool bGross = FMath::FRand() < (St ? .16f : .05f); Spruehe(O, v, St, (bGross ? Zufall(2.2, 3.4) : Zufall(.8, 1.7)) * (1 + St * .1f), Zufall(.28, .6) + Kraft * .55f, Hoch, Hoehe, bGross);
		}
		// Glühender Reifenaufstand mit Lichtschein, dazu farbiges Licht auf dem Asphalt
		const FLinearColor Farbe = St ? FMath::Lerp(STUFE[St - 1], STUFE2[St - 1], .5f + .5f * FMath::Sin(t * 9 + Nr)) : FLinearColor(1, .42f, .08f); const float Kr = St ? .7f + St * .2f : .3f;
		for (int32 e = -1; e < 2; e += 2) { const float z = Zufall(.7, 1.15); const FVector O = T.TransformPosition(Innen(e * Q.hx, .09, Q.hz - .16)); Flaeche(O, Kamera->GetRightVector(), Auge - O, 120 * Kr * z, 120 * Kr * z, Farbe, 1.1f * z, .5f, 2); Flaeche(T.TransformPosition(Innen(e * (Q.hx + .15), .035, Q.hz - .5)), V, Hoch, 420 * Kr, 300 * Kr, Farbe, .5f * z, 0, 1);
			if (!St) continue; // Funkenblitz: ein heller Kern mit zuckenden Strahlen und Lichtschein
			const FVector M = T.TransformPosition(Innen(e * (Q.hx + .12), .2, Q.hz - .28)); const float Puls = .75f + .25f * FMath::Sin(t * 31 + e * 2) + Zufall(-.1, .1), Gr = (1 + .22f * St) * Puls * (Nr ? .7f : 1);
			Flaeche(M, Kamera->GetRightVector(), Auge - M, 95 * Gr, 95 * Gr, Farbe, 1.6f, 1, 2);
			for (int32 s = 0; s < 6; s++) { const float w = s * PI / 3 + t * 7 * e + Zufall(-.2, .2), Lang = (s % 2 ? 70 : 125) * Gr; const FVector X = (Kamera->GetRightVector() * FMath::Cos(w) + Kamera->GetUpVector() * FMath::Sin(w)).GetSafeNormal(); Flaeche(M + X * Lang * .45f, X, Auge - M, Lang, 9 * Gr, Farbe, 1.5f, .7f, 0); } }
	};
	if (!bVorfuehrung || Rennen.Wer.Num()) Quelle(Kart, GetActorTransform(), Rennen.Wer.Num() ? Rennen.Wer[0] : Ablauf().Ich, 0);
	for (int32 i = 1; i < Rennen.K.Num() && Rennen.Wer.IsValidIndex(i); i++) { const FTransform T = Feld->Lage(i); if (FVector::DistSquared(T.GetLocation(), Auge) < 16e6) Quelle(Rennen.K[i], T, Rennen.Wer[i], i); }
	const float Brems = FMath::Exp(-1.5f * Dt); for (int32 i = 0; i < Glueh.Num(); i++)
	{
		FGlut& g = Glueh[i]; if (g.Rest <= 0) continue; g.Rest -= Dt; if (g.Rest <= 0) continue;
		g.Tempo *= Brems; g.Tempo.Z -= 1150 * Dt; g.Ort += g.Tempo * Dt; const double Tief = FVector::DotProduct(g.Ort, g.Hoch) - g.Hoehe, Fall = FVector::DotProduct(g.Tempo, g.Hoch);
		if (Tief < 0 && Tief > -120 && Fall < 0) { g.Ort -= g.Hoch * Tief; g.Tempo = (g.Tempo - g.Hoch * Fall) * .72f + g.Hoch * -Fall * Zufall(.38, .62) + FVector(Zufall(-45, 45), Zufall(-45, 45), 0); if (g.bGross && Fall < -140) for (int32 j = 0; j < 3; j++) Spruehe(g.Ort, g.Tempo * Zufall(.6, 1) + FVector(Zufall(-150, 150), Zufall(-150, 150), Zufall(60, 260)), g.Stufe, .8f, Zufall(.12, .28), g.Hoch, g.Hoehe, false); }
		const float u = g.Rest / g.Dauer; if (g.bGross && u < .3f) { g.bGross = false; for (int32 j = 0; j < 5; j++) Spruehe(g.Ort, g.Tempo * .7f + FVector(Zufall(-230, 230), Zufall(-230, 230), Zufall(-120, 260)), g.Stufe, .9f, Zufall(.14, .3), g.Hoch, g.Hoehe, false); }
		const FVector Zu = Auge - g.Ort; const double Weit = Zu.Size(); if (Weit < 60) continue;
		const FVector Zug = g.Tempo - KamTempo * .8; const float Lang = FMath::Clamp((float)Zug.Size() * .042f, 9.f, 130.f) * (.45f + .55f * u); const FVector X = Zug.GetSafeNormal(UE_SMALL_NUMBER, FVector::ForwardVector);
		const float Duenn = FMath::Max(g.Breit, (float)Weit * .0011f), Flimmer = u < .45f ? .62f + .38f * FMath::Sin(t * 46 + g.Phase * 7) : 1; // in der Ferne nie schmaler als etwa ein Bildpunkt
		Flaeche(g.Ort - X * Lang * .35, X, Zu, Lang + Duenn * 5, Duenn * 6, g.Farbe, FMath::Min(1.f, u * 2.2f) * Flimmer * FMath::Min(1.f, (float)(Weit - 60) / 120) * (g.bGross ? 1.5f : 1) * g.Breit / Duenn, FMath::Clamp((u - .35f) * 1.7f, 0.f, 1.f), 0);
		if (g.bGross && Tief < 45) Flaeche(g.Ort - g.Hoch * (Tief - 1.5), FVector::ForwardVector, g.Hoch, 85, 85, g.Farbe, .3f * u * (1 - FMath::Max(0.f, (float)Tief) / 45), 0, 1);
	}
	const int32 n = L.Num(), Alle = FMath::Max(n, GlutAlt); GlutAlt = n; if (!Alle) return; for (int32 i = n; i < Alle; i++) { L.Add(FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001))); F.Append({ 0, 0, 0, 0, 0, 0 }); }
	for (int32 i = 0; i < Alle; i++) Glut->SetCustomData(i, MakeArrayView(&F[i * 6], 6)); Glut->BatchUpdateInstancesTransforms(0, L, true, true, true);
}
void AKartFigur::Gegnereffekte(float Dt)
{
	for (int32 i = 1; i < Rennen.K.Num(); i++)
	{
		const FKart& k = Rennen.K[i]; const FTransform T = Feld->Lage(i); if (FVector::DistSquared(T.GetLocation(), GetActorLocation()) > 49e6 || k.Weg0 > 0 || k.Raus > 0) continue; if (k.Drift && !k.Luft && !k.ImWasser) { static float Qualm[GK::KARTS] = {}; Qualm[i] += Dt * 45; int32 q = FMath::Min(4, FMath::FloorToInt32(Qualm[i])); Qualm[i] = FMath::Frac(Qualm[i]); const FVector Ff = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; while (q--) Teilchen(WR, T.TransformPosition(Innen((FMath::RandBool() ? .75 : -.75), .14, -1.05)), Ff * .25f + FVector(Zufall(-120, 120), Zufall(-120, 120), Zufall(40, 170)), FLinearColor(.95f, .96f, 1, .6f), 36, Zufall(.45f, .9f), -50, 220); }
		if (k.Schub <= 0) continue; // die Driftfunken aller Karts macht Gluehen
		const FVector V = T.GetUnitAxis(EAxis::X), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; GegnerRest[i] += Dt * 90; int32 n = FMath::Min(6, FMath::FloorToInt32(GegnerRest[i])); GegnerRest[i] = FMath::Frac(GegnerRest[i]);
		while (n--) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WF, T.TransformPosition(Innen(e * .3, .56, -1.38)), Fahrt * .82f - V * Zufall(300, 900), FLinearColor(1, .24f, .015f) * Zufall(1.5, 5), 22, Zufall(.08f, .2f), 0, -70); }
	}
}

void AKartFigur::Tick(float Dt)
{
	bNetz = bNetz && Online() && Online()->Aktiv(); // bricht die Verbindung ab, fährt der Rechner die anderen weiter
	Super::Tick(Dt); if (!bBereit) return;
	// -GKItemschau: Glanzhelm, Rakete und Felsen nacheinander am eigenen und am nächsten Kart, mit Bildern (Screenshots/fahrtI*.png)
	static const bool bSchau = FParse::Param(FCommandLine::Get(), TEXT("GKItemschau")); if (bSchau) { static float T = 0; static int32 N = 0; static const float WANN[14] = { 6.5f, 7.f, 10.5f, 11.f, 12.f, 15.4f, 15.95f, 16.25f, 16.55f, 16.85f, 17.8f, 20.15f, 21.2f, 22.2f }; const float Ab = T; T += Dt; auto Bei = [&](float z) { return Ab < z && T >= z; }; for (int32 i = 0; i < 2; i++) { GK::FKart& k = Rennen.K[i]; if (Bei(5.5f)) k.Schirm = 3; if (Bei(9.8f)) k.Rakete = 3; if (Bei(14.5f)) { k.Zettel = GK::ZETTEL_T; k.Schirm = 0; k.Rakete = 0; k.Schutz = 0; } } if (N < 14 && T >= WANN[N] && (N != 6 || (Rennen.K[0].Zettel > 0 && Rennen.K[0].Zettel < GK::ZETTEL_AN - .03))) FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtI%d.png"), N++), false, false); } static const bool bGestenTest = FParse::Param(FCommandLine::Get(), TEXT("GKGesten")); if (bGestenTest && !bWerkstatt) Werkstatt(true); static const bool bNurEhrung = FParse::Param(FCommandLine::Get(), TEXT("GKEhrung")); if (bNurEhrung && !bEhrung && Kart.Uhr > 0) Ehrung(); if (bEhrung) { EhrungZeigen(FMath::Min(Dt, .1f)); return; } if (bWerkstatt) { Schaustellen(FMath::Min(Dt, .1f)); return; } Dt = FMath::Min(Dt, .1f); Rest += Dt; int32 n = 0;
	while (Rest >= DT && n++ < (bNetz ? 30 : 8)) { Rest -= DT; if (bWartet) { if (Online()->Chef() && Online()->AlleDa()) bWartet = false; else continue; } { static int32 Test = -1; if (Test < 0) { Test = 0; FParse::Value(FCommandLine::Get(), TEXT("GKItem="), Test); } if (Test > 0 && Test < I_ZAHL) for (int32 i = 0; i < 4 && i < Rennen.K.Num(); i++) if (FKart& q = Rennen.K[i]; q.Uhr > 0 && (int32)q.Uhr % 420 == 100 + i * 5) { q.Item = Test; q.ItemN = 1; q.Letzter = Test == I_RAKETE; } static const bool bKraft = FParse::Param(FCommandLine::Get(), TEXT("GKKraft")); if (bKraft && Kart.Uhr > 0) { FKart& a = Rennen.K[0]; const int32 W = (int32)a.Uhr; /* Probe: fällt zurück, holt mit der Rakete auf, dann der Magnet */ a.Faktor = W < 720 ? .45 : 1; if (W == 720) { a.Rakete = 3.6; a.Aufholen = 20; } if (W > 900 && W % 300 == 0 && !(a.Rakete > 0)) { a.Zug = 2.6; for (FKart& q : Rennen.K) if (q.Platz == a.Platz - 1) q.Langsam = 2.6; } } } Vorher = Rennen.K; Davor = Kart; Rechne(); Kart = Rennen.K[0]; if (!bVorfuehrung) { Sammle(); if (Rennen.Regel != R_SCHULE) Buch.Schritt(Rennen, Davor); else { const int32 Vorher2 = Schule.Bestanden; Schule.Schritt(Rennen, Werte, MuenzenHier); if (Schule.Bestanden > Vorher2) Ton(TEXT("gold"), .55f); if (Schule.bNochmal) { Neustart(); return; } if (Schule.bFertig) Rennen.bEnde = true; } if (Rennen.Regel == R_ZEIT && !Zu()) Aufnahme.Schreibe(Kart); } Meldungen(); if (Kart.Ereignisse) Ereignis(Kart.Ereignisse); ProbeDrift += Kart.Drift ? DT : 0; ProbeRand += Kart.ImGras ? DT : 0; }
	if (n >= (bNetz ? 30 : 8)) Rest = 0; if (bNetz) { if (Rennen.bGast) NetzStand(); const float w = Weich(Dt, 9); for (FVector4& v : Versatz) v = v * (1 - w); }
	LosAnzeige -= Dt; RundenAnzeige -= Dt; PlatzAnzeige -= Dt; MuenzAnzeige -= Dt; RufZeit -= Dt; if (Zu()) ZielZeit += Dt; Aussehen(Dt, Rest / DT); Feld->Zeige(Rennen, Vorher, Strecke, Rest / DT, Dt, Versatz); Feld->Muenzen(Strecke, MuenzWeg, (Kart.Uhr - 1) * DT + Rest); Feld->Eigenkopf = Netze[3]; Feld->Zubehoer(0, Rennen, GetActorTransform(), Dt); if (!bVorfuehrung) Feld->Startkaefer(Kart.Uhr, GetActorTransform()); if (Rennen.Regel == R_ZEIT && !bVorfuehrung) Feld->ZeigeGeist(Bestzeiten.Beste, ZeitPlatz == 1 ? -1 : Kart.Uhr - 1 + Rest / DT, Dt, Strecke);
	if (Buehne) { TArray<FTransform> L; TArray<bool> H; for (int32 i = 0; i < Rennen.K.Num(); i++) { L.Add(i ? Feld->Lage(i) : GetActorTransform()); H.Add(Rennen.K[i].Kran > 0); } Buehne->Geraete(Strecke, (Kart.Uhr - 1) * DT + Rest, Kart.Finale, L, H); }
	 Gegnereffekte(Dt); Verfolgen(Dt); ImWasser(Dt); Burnout(Dt); Fest(Dt); Effekte(Dt); Klang(Dt); Gegnerklang(Dt); Helmmusik(Dt); Vibrieren(Dt); Probe(Dt);
}

// Ein Rechenschritt. Online rechnet der Gastgeber für alle, die Gäste rechnen ihr Bild voraus
void AKartFigur::Rechne()
{
	const double Wellen = GetWorld()->GetTimeSeconds() - Rest; const FEingabe E = Lesen(); if (!bNetz) { Rennen.Schritt(E, Wellen); return; } UOnline* O = Online(); TArray<FEingabe> L; L.SetNum(Rennen.K.Num()); L[0] = E;
	if (!Rennen.bGast) { for (int32 i = 1; i < L.Num(); i++) if (Rennen.Mensch[i]) { if (!Ablauf().Leute[i]) Rennen.Mensch[i] = false; else L[i] = O->Eingabe(i, Schrittzahl); } Rennen.Schritt(L, Wellen); O->Stand(Rennen, Schrittzahl); Schrittzahl++; return; }
	Ring[Schrittzahl & 255] = E; O->Sende(Schrittzahl, E); for (int32 i = 1; i < L.Num(); i++) L[i] = { Rennen.K[i].Lenk, Rennen.K[i].Vorher }; Rennen.Schritt(L, Wellen); Rennen.Meldungen.Reset(); Schrittzahl++;
}
// Gast: neuer Stand vom Gastgeber. Von dort aus alle eigenen Eingaben noch einmal rechnen, die er noch nicht kannte. Kleine Abweichungen gleitet das Bild weich aus
void AKartFigur::NetzStand()
{
	UOnline* O = Online(); int32 t = 0; const TArray<FKart> Alt = Rennen.K; if (!O->Neu(Rennen, t, Rennen.Meldungen)) return; const TArray<FMeldung> M = Rennen.Meldungen; const bool Erstes = bWartet; bWartet = false; int32 Bis = Schrittzahl; if (Erstes || Bis - t > 60 || Bis <= t) { Bis = t + 5; for (FEingabe& e : Ring) e = FEingabe(); }
	const double Wellen = GetWorld()->GetTimeSeconds(); TArray<FEingabe> L; L.SetNum(Rennen.K.Num()); for (int32 s = t + 1; s < Bis; s++) { if (s == Bis - 1) Vorher = Rennen.K; L[0] = Ring[s & 255]; for (int32 i = 1; i < L.Num(); i++) L[i] = { Rennen.K[i].Lenk, Rennen.K[i].Vorher }; Rennen.Schritt(L, Wellen - (Bis - 1 - s) * DT); } if (Bis - t < 2) Vorher = Rennen.K; Schrittzahl = Bis; Rennen.K[0].Ereignisse = 0;
	for (int32 i = 0; i < Alt.Num(); i++) { const FKart &a = Alt[i], &k = Rennen.K[i]; const FVector4 D(a.x - k.x, a.y - k.y, a.z - k.z, FMath::UnwindRadians(a.Gier - k.Gier)); if (Erstes || FMath::Abs(D.X) + FMath::Abs(D.Y) + FMath::Abs(D.Z) > 9) Versatz[i] = FVector4(0, 0, 0, 0); else Versatz[i] = Versatz[i] + D; if (!Erstes) NetzRuck = FMath::Lerp(NetzRuck, FMath::Sqrt(D.X * D.X + D.Y * D.Y + D.Z * D.Z), .01); }
	Kart = Rennen.K[0]; Davor = Vorher[0]; Rennen.Meldungen = M; Meldungen();
	// Eingaben sollen knapp vor ihrem Rechenschritt beim Gastgeber sein: etwas schneller oder langsamer laufen
	if (O->Vorsprung < 2) Rest += DT * (O->Vorsprung < -4 ? 1 : .25); else if (O->Vorsprung > 6) Rest -= DT * .25;
}
// Siegerehrung nach einer Serie: Podest auf der Strecke, die Kamera schaut von vorn
void AKartFigur::Ehrung()
{
	bEhrung = true; EhrungZeit = 0; for (UAudioComponent* c : Motor) c->SetVolumeMultiplier(.0001f); for (UAudioComponent* c : { Reifen.Get(), Gummi.Get(), Funkeln.Get(), Belag.Get() }) c->SetVolumeMultiplier(.0001f); for (UInstancedStaticMeshComponent* c : { Rauch.Get(), Spuren.Get(), Glut.Get() }) c->SetVisibility(false); Musik->Stop(); Ton(TEXT("ehrung"), .8f); Schein->SetIntensity(0);
	double x, y, z, r; Strecke.Ort(24, 0, x, y, z, r); Buehnenplatz = FTransform(FRotator(0, 90 - FMath::RadiansToDegrees(r) + 180, 0), U(x, Strecke.Boden(24, 0), z));
}
void AKartFigur::EhrungZeigen(float Dt)
{
	EhrungZeit += Dt; FTransform Ich; const bool Dabei = Feld->Ehrung(Ablauf().Stand(), Buehnenplatz, Ich); if (Dabei) SetActorTransform(Ich); for (UStaticMeshComponent* c : Netze) c->SetVisibility(Dabei); Wippe->SetRelativeTransform(FTransform::Identity); Netze[0]->SetRelativeRotation(FRotator(0, -90, 0)); Mann->SetRelativeRotation(FRotator(0, 0, FMath::Sin(EhrungZeit * 5) * 5)); Hals->SetRelativeRotation(FRotator(FMath::Sin(EhrungZeit * 5) * 8, 0, 0));
	const float w = FMath::Sin(EhrungZeit * .25f) * 22; const FVector K = Buehnenplatz.TransformPosition(FRotator(0, w, 0).RotateVector(FVector(1500, 0, 0)) + FVector(0, 0, 430)), Z = Buehnenplatz.TransformPosition(FVector(0, 0, 250)); Kamera->SetWorldLocationAndRotation(K, (Z - K).Rotation()); Kamera->SetFieldOfView(62); if (Tempo) Tempo->SetScalarParameterValue(TEXT("Staerke"), 0);
	FeuerRest += Dt * 70; while (FeuerRest > 1) { FeuerRest--; const FLinearColor F[4] = { FLinearColor(1, .1f, .1f), FLinearColor(1, .75f, .05f), FLinearColor(.1f, .5f, 1), FLinearColor(.9f, .9f, .9f) }; Teilchen(WF, Buehnenplatz.TransformPosition(FVector(Zufall(-300, 700), Zufall(-900, 900), 1000)), FVector(Zufall(-90, 90), Zufall(-90, 90), Zufall(-260, -120)), F[FMath::RandRange(0, 3)] * 2, 8, 4, 0); } Zeichne(WF, Funken, Dt, false);
	if (Strecke.bNacht) { Vorne->SetUsingAbsoluteLocation(true); Vorne->SetUsingAbsoluteRotation(true); Vorne->SetWorldLocationAndRotation(K + FVector(0, 0, 300), (Z - K).Rotation()); Vorne->SetIntensity(2.6f); } Probe(Dt);
}

void AKartFigur::Aussehen(float Dt, double a)
{
	const FKart &k = Kart, &p = Davor; const bool Sprung = FMath::Square(k.x - p.x) + FMath::Square(k.z - p.z) > 60; if (Sprung) a = 1; const double t = GetWorld()->GetTimeSeconds();
	const FVector4& V = Versatz[0]; const double x = FMath::Lerp(p.x, k.x, a) + V.X, y = FMath::Lerp(p.y, k.y, a) + V.Y, z = FMath::Lerp(p.z, k.z, a) + V.Z, g = p.Gier + FMath::UnwindRadians(k.Gier - p.Gier) * a + V.W, q = FMath::Lerp(p.Quer, k.Quer, a);
	const FPunkt S = Strecke.Punkt(k.s); const double Vor = FMath::Cos(g - FMath::Atan2(S.tx, S.tz)), h0 = Strecke.Boden(k.s, k.d) + Strecke.Welle(k.s, k.d, t), h1 = Strecke.Boden(k.s + 1.4, k.d) + Strecke.Welle(k.s + 1.4, k.d, t);
	Neigung = FMath::Lerp(Neigung, k.Luft ? FMath::Clamp((float)k.vy * 1.15f, -17.f, 17.f) : (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor + FMath::Atan(S.q) * FMath::Sin(FMath::Atan2(S.tx, S.tz) - g)), Weich(Dt, 12)); Kippen = FMath::Lerp(Kippen, (float)FMath::RadiansToDegrees(-FMath::Atan(S.q) * Vor), Weich(Dt, 10));
	LenkWeich = FMath::Lerp(LenkWeich, (float)k.Lenk, Weich(Dt, 14)); DriftWeich = FMath::Lerp(DriftWeich, (float)k.Drift, Weich(Dt, 9)); Hub = FMath::Lerp(Hub, 0.f, Weich(Dt, 9));
	Kreisel = k.Dreher > 0 ? Kreisel + Dt * 716 : FMath::Lerp(FMath::UnwindDegrees(Kreisel), 0.f, Weich(Dt, 9)); Ueberschlag = k.Trick ? FMath::Min(1.f, Ueberschlag + Dt * 2.2f) : 0; const float Dreh = 360 * FMath::SmoothStep(0.f, 1.f, Ueberschlag);
	SetActorLocationAndRotation(U(x, y, z), FRotator(Neigung, 90 - FMath::RadiansToDegrees(g - q), Kippen)); Wurzel->SetVisibility(true); const bool Da = !(k.Weg0 > 0 && k.Weg0 < .4) && !(k.Raus > 0 && k.Uhr * DT - k.Raus > 1.1); for (UStaticMeshComponent* c : Netze) c->SetVisibility(Da);
	const float Beben = FMath::Abs(k.v) > 1 && !k.Luft ? FMath::Abs(FMath::Sin(t * 21)) * 1.6f : k.Uhr <= 0 && k.Gehalten > 0 ? FMath::Sin(t * 47) * (.8f + FMath::Min(1.6f, (float)k.Gehalten)) : k.Gebremst > 0 ? FMath::Sin(t * 13) * 2.4f * (float)k.Gebremst : FMath::Sin(t * 34) * .6f; Wippe->SetRelativeLocation(FVector(0, 0, Beben + Hub - Tiefgang)); Wippe->SetRelativeRotation(FRotator(0, Kreisel + Dreh + Wanken(k) * .35 + DriftWeich * 23, (bZweirad ? LenkWeich * 17 + DriftWeich * 11 : 0) + Wanken(k))); UBewegung::Schattenmass(Wurzel, GK::Groesse(k)); Wippe->SetRelativeScale3D(GK::Groesse(k) * FVector(1, 1, k.Platt > 0 ? FMath::Clamp(1 - FMath::Min(k.Platt, .25) * 3, .28, 1.) : 1)); for (UStaticMeshComponent* c : Netze) c->SetHiddenInGame(k.Rakete > 0);
	Netze[0]->SetRelativeRotation((FRotator(FMath::Clamp(-Hub * .3f, 0.f, 3.f), 0, LenkWeich * 4 + DriftWeich * 5).Quaternion() * FRotator(0, -90, 0).Quaternion()).Rotator());
	Mann->SetRelativeRotation(FRotator(0, LenkWeich * 10, -LenkWeich * 6 - DriftWeich * 7 + Wanken(k) * .8)); Hals->SetRelativeRotation(FRotator(k.Schub > 0 ? 5 : 0, k.Dreher > 0 ? FMath::Sin(t * 22) * 17 : FMath::Clamp(LenkWeich * 26 + DriftWeich * 17, -40.f, 40.f), LenkWeich * 4 + DriftWeich * 5));
	GestenRennen(Dt);
	RadWinkel += FMath::Clamp((float)k.v / .4f, -22.f, 22.f) * Dt; if (k.Uhr <= 0 && k.Gehalten > 0) HeckWinkel += 34 * Dt; for (int32 i = 0; i < 4; i++) { Rolle[i]->SetRelativeRotation(FQuat(FVector::RightVector, FMath::Fmod(RadWinkel + (i > 1 ? HeckWinkel : 0), 2 * PI))); if (i < 2) Lenkachse[i]->SetRelativeRotation(FRotator(0, LenkWeich * 24 - DriftWeich * 22, 0)); }
}

void AKartFigur::Verfolgen(float Dt)
{
	const FKart& k = Kart; const FVector P = GetActorLocation(); const float Ziel = GetActorRotation().Yaw + FMath::RadiansToDegrees(k.Quer) * -.62f; const bool Zurueck = [&] { const APlayerController* C = Cast<APlayerController>(GetController()); return C && (C->IsInputKeyDown(EKeys::Q) || C->IsInputKeyDown(EKeys::MiddleMouseButton) || C->IsInputKeyDown(EKeys::Gamepad_FaceButton_Top)); }();
	if (bKamNeu) { KamGier = Ziel; KamHoehe = P.Z; bKamNeu = false; } KamGier += FMath::FindDeltaAngleDegrees(KamGier, Ziel) * Weich(Dt, k.Drift ? 4.4f : 6.5f); KamHoehe = FMath::Lerp(KamHoehe, (float)P.Z, Weich(Dt, 11));
	const bool Schnell = k.Schub > 0; KamWeite = FMath::Lerp(KamWeite, Schnell ? 820.f : 740.f, Weich(Dt, 5)); KamFeld = FMath::Lerp(KamFeld, Schnell ? 106.f : 91.5f, Weich(Dt, Schnell ? 7 : 3.5f)); Ruck = FMath::Max(0.f, Ruck - Dt * 1.8f);
	const FRotator R(0, KamGier + (Zurueck ? 180 : 0), 0); FVector O = FVector(P.X, P.Y, KamHoehe) - R.Vector() * KamWeite + FVector(0, 0, 320);
	// Nicht durch Leitplanke, Boden oder Tunneldecke schauen
	double s, d; FPunkt q; Strecke.Suche(O.X / 100, O.Y / 100, k.s, s, d, q); const double Rand = q.hw + Strecke.Rand - .5; if (FMath::Abs(d) > Rand) { const double w = FMath::Abs(d) - Rand, e = d > 0 ? 1 : -1; O.X += q.tz * e * w * 100; O.Y -= q.tx * e * w * 100; d = e * Rand; }
	{ double Hb; if (const FStelle* g = Strecke.Grat(s, Hb)) { const double nd = Strecke.Gasse(s, d, 1.3, k.d > g->d ? 1 : -1), w = nd - d; O.X -= q.tz * w * 100; O.Y += q.tx * w * 100; d = nd; } } // an einer Abzweigung auf der Seite des Karts bleiben
	// Über eine Kuppe steigt die Kamera mit und schaut steiler hinunter, damit das Kart nicht hinter der Straße verschwindet
	{
		const double Kopf = P.Z / 100 + 1.1; double Noetig = 0; if (!Strecke.bArena) for (int32 i = 1; i < 6; i++) { const double f = i / 6.; Noetig = FMath::Max(Noetig, Kopf + (Strecke.Boden(k.s + FMath::UnwindDegrees((s - k.s) * 360 / Strecke.Laenge) * Strecke.Laenge / 360 * f, FMath::Lerp(k.d, d, f)) + .45 - Kopf) / f - O.Z / 100); }
		KamHub = FMath::Lerp(KamHub, (float)FMath::Min(Noetig, 5.), Weich(Dt, Noetig > KamHub ? 12 : 4)); O.Z += KamHub * 100;
	}
	O.Z = FMath::Max(O.Z, (Strecke.Boden(s, d) + .9) * 100); if (const FAbschnitt* T = Strecke.Finde(Strecke.Tunnel, s)) O.Z = FMath::Min(O.Z, (FMath::Min(q.y, P.Z / 100) + T->h - 1.6) * 100);
	const double t = GetWorld()->GetTimeSeconds(); O += FVector(FMath::Sin(t * 71), FMath::Sin(t * 83 + 1), FMath::Sin(t * 97 + 2)) * Ruck * Ruck * 9;
	Kamera->SetWorldLocationAndRotation(O, FRotator(-8.2f - FMath::RadiansToDegrees(FMath::Atan(KamHub / 7.4f)) * .8f, R.Yaw, LenkWeich * .7f + DriftWeich * .9f)); Kamera->SetFieldOfView(KamFeld);
	if (Strecke.Taucht(k.s) && k.y < Strecke.Pegel - 1.5) { O.Z = FMath::Max(FMath::Min(O.Z, (Strecke.Pegel - .45) * 100), (Strecke.Boden(s, d) + .9) * 100); Kamera->SetWorldLocation(O); } // die Kamera taucht mit ab
	// Unter Wasser: Bild wird blaugrün und weicher
	Tauchen = FMath::Lerp(Tauchen, Strecke.Taucht(k.s) && O.Z < Strecke.Pegel * 100 ? 1.f : 0.f, Weich(Dt, 8)); Bild->Settings.bOverride_SceneColorTint = Bild->Settings.bOverride_ColorSaturation = Bild->Settings.bOverride_VignetteIntensity = Tauchen > .01f; Bild->Settings.SceneColorTint = FMath::Lerp(FLinearColor::White, FLinearColor(.30f, .78f, .92f), Tauchen); Bild->Settings.ColorSaturation = FVector4(1, 1, 1, 1 - .15 * Tauchen); Bild->Settings.VignetteIntensity = .28f + .5f * Tauchen;
	if (!Strecke.bNacht) Vorne->SetIntensity(FMath::Lerp(Vorne->Intensity, Strecke.Finde(Strecke.Tunnel, k.s) || Tauchen > .5f ? 1.f : 0.f, Weich(Dt, 4)));
	// Hauptmenü: der eigene Fahrer von vorn, die Kamera schwebt langsam hin und her
	if (const AKartSteuerung* C = Cast<AKartSteuerung>(GetController()); C && C->bMenue && Ablauf().bTitel && C->Seite != AKartSteuerung::ESeite::Werkstatt) { const double w = FPlatformTime::Seconds() * .22; const FTransform T(FRotator(0, GetActorRotation().Yaw, 0), P); const FVector Auge = T.TransformPosition(FVector(330 + 60 * FMath::Sin(w), -300 + 50 * FMath::Cos(w * .7), 165 + 25 * FMath::Sin(w * .5))); Kamera->SetWorldLocationAndRotation(Auge, (T.TransformPosition(FVector(50, 185, 100)) - Auge).Rotation()); Kamera->SetFieldOfView(74); bKamNeu = true; }
	static const bool bUfer = FParse::Param(FCommandLine::Get(), TEXT("GKUfer")); // nur zum Prüfen: jede Kante zwischen Straße und Wasser, von hinten, von der Seite und zurück
	if (bUfer && Strecke.Wasser.Num()) { const int32 n = (int32)(ProbeZeit / 2) % (Strecke.Wasser.Num() * 6); const FAbschnitt& a = Strecke.Wasser[n / 6]; const double us = a.s + (n / 3 % 2 ? a.len : 0), uq = n % 3 == 1 ? 0 : n % 3 ? 15 : -15; double x, y, z, r; Strecke.Ort(us + uq, n % 3 == 1 ? 9 : 0, x, y, z, r); const FVector Auge(x * 100, z * 100, y * 100 + 380); Strecke.Ort(us, n % 3 == 1 ? -3 : 0, x, y, z, r); Kamera->SetWorldLocationAndRotation(Auge, (FVector(x, z, y) * 100 - Auge).Rotation()); Kamera->SetFieldOfView(80); }
	static const bool bMenschen = FParse::Param(FCommandLine::Get(), TEXT("GKMenschen")); // nur zum Prüfen: Zuschauer von nah
	if (bMenschen) { TArray<FTransform> L; for (TObjectIterator<UInstancedStaticMeshComponent> i; i; ++i) if (i->GetWorld() == GetWorld() && i->GetStaticMesh() && i->GetStaticMesh()->GetName().StartsWith(TEXT("Menschen_"))) for (int32 nr = 0; nr < i->GetInstanceCount(); nr += 12) { FTransform T; i->GetInstanceTransform(nr, T, true); L.Add(T); } if (L.Num()) { const FTransform& T = L[((int32)(GetWorld()->GetTimeSeconds() / 2) * 7) % L.Num()]; const FVector Auge = T.TransformPosition(FVector(90, 330, 165)); Kamera->SetWorldLocationAndRotation(Auge, (T.GetLocation() + FVector(0, 0, 125) - Auge).Rotation()); Kamera->SetFieldOfView(62); } }
	TempoWeich = FMath::Lerp(TempoWeich, Schnell ? 1.f : 0.f, Weich(Dt, Schnell ? 10 : 4)); if (Tempo) Tempo->SetScalarParameterValue(TEXT("Staerke"), TempoWeich);
	// Endspurt: auf den letzten Metern vor der Linie bunte Streifen am Bildrand, in der letzten Runde stärker
	const double BisZiel = Strecke.Laenge - FMath::Fmod(k.Weg + Strecke.Laenge * 8, Strecke.Laenge); const bool Lauf = FMath::Abs(k.v) > 10 && !Strecke.bArena && !bVorfuehrung && !Zu() && k.Uhr > 300; Jubel = FMath::Max(0.f, Jubel - Dt); BuntWeich = FMath::Lerp(BuntWeich, Jubel > 0 ? 1.f : Lauf && BisZiel < 95 ? (k.Runde >= Rennen.Runden - 1 ? .95f : .6f) : 0.f, Weich(Dt, 4)); if (Tempo) Tempo->SetScalarParameterValue(TEXT("Bunt"), BuntWeich);
}

void AKartFigur::Teilchen(FWolke& W, const FVector& O, const FVector& V, FLinearColor F, float G, float D, float S, float Wa) { FTeil& t = W.Teile[W.Naechstes]; W.Naechstes = (W.Naechstes + 1) % W.Teile.Num(); t.Ort = O; t.Tempo = V; t.Farbe = F; t.Groesse = G; t.Rest = t.Dauer = D; t.Schwere = S; t.Wachs = Wa; }
void AKartFigur::Zeichne(FWolke& W, UInstancedStaticMeshComponent* C, float Dt, bool bWeich)
{
	TArray<FTransform> L; L.SetNum(W.Teile.Num()); for (int32 i = 0; i < W.Teile.Num(); i++)
	{
		FTeil& t = W.Teile[i]; if (t.Rest <= 0) { L[i] = FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)); continue; } t.Rest -= Dt; t.Tempo.Z -= t.Schwere * Dt; t.Ort += t.Tempo * Dt; t.Groesse += t.Wachs * Dt; const float u = FMath::Max(0.f, t.Rest / t.Dauer);
		// Funken ziehen sich in Flugrichtung in die Länge
		const float G = FMath::Max(.5f, t.Groesse) / 100; const bool bTropfen = &W == &WG; const FVector S = bTropfen ? FVector(G * .62f * FMath::Min(4.5f, 1 + t.Tempo.Size() * .0032f), G * .55f, G * .55f) : bWeich ? FVector(G) : FVector(G * (1 + t.Tempo.Size() * .0022f), G, G) * (.35f + .65f * u); L[i] = FTransform(bWeich && !bTropfen ? FQuat::Identity : t.Tempo.ToOrientationQuat(), t.Ort, S);
		C->SetCustomData(i, { t.Farbe.R, t.Farbe.G, t.Farbe.B, t.Farbe.A * (bWeich ? u : FMath::Min(1.f, u * 2)) }, false);
	}
	C->BatchUpdateInstancesTransforms(0, L, true, true, true);
}
static const FLinearColor BUNT[8] = { FLinearColor(1, .03f, .05f), FLinearColor(1, .55f, .01f), FLinearColor(.02f, .3f, 1), FLinearColor(.02f, .75f, .12f), FLinearColor(1, .08f, .5f), FLinearColor(.95f, .95f, 1), FLinearColor(.4f, .06f, .9f), FLinearColor(1, .78f, .2f) };
void AKartFigur::Werfe(const FVector& O, const FVector& V, float Ab, bool bBand)
{
	FSchnipsel& s = Schnipsel[SchnipselNr]; SchnipselNr = (SchnipselNr + 1) % Schnipsel.Num(); s.Ort = O; s.Tempo = V; s.Achse = FVector(Zufall(-1, 1), Zufall(-1, 1), Zufall(-.4f, .4f)).GetSafeNormal(); s.Farbe = BUNT[FMath::RandRange(0, 7)]; s.Breit = bBand ? Zufall(.05f, .08f) : Zufall(.09f, .17f); s.Lang = bBand ? Zufall(1.1f, 2.2f) : s.Breit * Zufall(1, 1.9f); s.Winkel = Zufall(0, 6.28f); s.Dreh = Zufall(5, 15) * (FMath::RandBool() ? 1 : -1) * (bBand ? .4f : 1); s.Rest = Zufall(5, 8); s.Ab = Ab; s.Phase = Zufall(0, 6.28f);
}
void AKartFigur::Feiern(bool bZiel)
{
	double x, y, z, r; const double Wo = Rennen.Regel == R_SCHULE ? Kart.s + 10 : 0; Strecke.Ort(Wo, 0, x, y, z, r); const FPunkt P = Strecke.Punkt(Wo); const FVector M(x * 100, z * 100, y * 100), Vor(P.tx, P.tz, 0), Quer(-P.tz, P.tx, 0); const float w = P.hw * 100; const FVector Mit = FVector(FMath::Sin(Kart.Gier), FMath::Cos(Kart.Gier), 0) * Kart.v * 100;
	// Vier Kanonen neben der Straße, versetzt gezündet, schießen in Fahrtrichtung hoch über das Feld
	for (int32 i = 0, n = bZiel ? 1050 : 460; i < n; i++) { const int32 k = i % 4; const float e = k % 2 ? 1 : -1, Kraft = Zufall(.45f, 1); Werfe(M + Quer * e * (w + 90) + Vor * (k < 2 ? 500.f : 2300.f) + FVector(0, 0, 160), Mit * Zufall(.55f, .95f) - Quer * e * Zufall(150, 1050) * Kraft + Vor * Zufall(100, 900) + FVector(Zufall(-180, 180), Zufall(-180, 180), Zufall(900, 2300) * Kraft), (k < 2 ? 0 : .22f) + Zufall(0, .16f), i % 9 == 0); }
	Regen = bZiel ? 5.5f : .9f; if (bZiel) { Raketen = 14; RaketeIn = .5f; }
}
void AKartFigur::Fest(float Dt)
{
	static bool bProbe = FParse::Param(FCommandLine::Get(), TEXT("GKFest")); if (bProbe && Kart.Uhr > 60) { bProbe = false; Feiern(true); } // nur zum Prüfen
	const float t = GetWorld()->GetTimeSeconds(); const FVector Hier = Kamera->GetComponentLocation(), Vor = Kamera->GetForwardVector().GetSafeNormal2D(), Quer(-Vor.Y, Vor.X, 0);
	const FVector Mit = FVector(FMath::Sin(Kart.Gier), FMath::Cos(Kart.Gier), 0) * Kart.v * 100;
	if (Regen > 0) { Regen -= Dt; RegenRest += Dt * 420; while (RegenRest > 1) { RegenRest -= 1; Werfe(Hier + Vor * Zufall(400, 3400) + Quer * Zufall(-1700, 1700) + FVector(0, 0, Zufall(350, 1000)), Mit * 1.4f + FVector(Zufall(-120, 120), Zufall(-120, 120), Zufall(-200, 0)), 0, FMath::RandRange(0, 11) == 0); } }
	// Feuerwerk über der Strecke: Kugeln aus Funken, jede in zwei Farben
	if (Raketen > 0 && (RaketeIn -= Dt) < 0) { Raketen--; RaketeIn = Zufall(.18f, .5f); const FVector O = Hier + Vor * Zufall(4200, 7500) + Quer * Zufall(-3800, 3800) + FVector(0, 0, Zufall(1500, 3100)); const FLinearColor A = BUNT[FMath::RandRange(0, 7)], B = BUNT[FMath::RandRange(0, 7)]; const float g = Zufall(900, 1500); for (int32 i = 0; i < 90; i++) { const FVector D = FMath::VRand(); Teilchen(WF, O, D * g * (i % 3 ? 1 : .55f), (i % 3 ? A : B) * Zufall(2, 5), Zufall(26, 44), Zufall(1, 1.7f), 420); } Ton(TEXT("knall"), .22f); }
	bool bDa = false; TArray<FTransform> L; L.SetNum(Schnipsel.Num());
	for (int32 i = 0; i < Schnipsel.Num(); i++)
	{
		FSchnipsel& s = Schnipsel[i]; if (s.Rest <= 0 || (s.Ab -= Dt) > 0) { L[i] = FTransform(FQuat::Identity, FVector(0, 0, -99999), FVector(.001)); bDa |= s.Rest > 0; continue; }
		// Papier wird schnell gebremst und taumelt dann mit seitlichem Schaukeln nach unten
		bDa = true; s.Rest -= Dt; s.Tempo *= FMath::Exp(-1.5f * Dt); s.Tempo.Z -= 420 * Dt; s.Tempo.Z = FMath::Max(s.Tempo.Z, -260.0); s.Winkel += s.Dreh * Dt; const float c = FMath::Sin(t * 3.1f + s.Phase); s.Ort += (s.Tempo + Quer * c * 90 + Vor * FMath::Cos(t * 2.3f + s.Phase) * 60) * Dt; const float u = FMath::Min(1.f, s.Rest * 1.5f);
		L[i] = FTransform(FQuat(s.Achse, s.Winkel) * FQuat(FVector::UpVector, s.Phase + c * .8f), s.Ort, FVector(s.Lang * u, s.Breit * u, 1)); Konfetti->SetCustomData(i, { s.Farbe.R, s.Farbe.G, s.Farbe.B, 1 }, false);
	}
	if (bDa || Konfetti->IsVisible()) Konfetti->BatchUpdateInstancesTransforms(0, L, true, true, true); Konfetti->SetVisibility(bDa);
}
void AKartFigur::ImWasser(float Dt)
{
	const FRennen& R = Rennen; const double t = GetWorld()->GetTimeSeconds(); auto Z = [](float a) { return Zufall(-a, a); }; const FLinearColor Weiss(.93f, .98f, 1, .95f);
	for (int32 i = 0; i < R.K.Num() && i < KARTS; i++)
	{
		const FKart& k = i ? R.K[i] : Kart; FNass& N = Nass[i]; const FTransform T = i ? Feld->Lage(i) : GetActorTransform(); const bool Drin = k.ImWasser && !k.Luft && !k.Fest() && Strecke.Schwimmt(k.s); if (i && FVector::DistSquared(T.GetLocation(), GetActorLocation()) > FMath::Square(9000.)) { N.War = Drin; continue; }
		const FVector V = T.GetUnitAxis(EAxis::X), Q = T.GetUnitAxis(EAxis::Y), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; const double Grund = (Strecke.Boden(k.s, k.d) + Strecke.Welle(k.s, k.d, t)) * 100; auto Am = [&](double x, double y, double z) { FVector O = T.TransformPosition(Innen(x, 0, z)); O.Z = Grund + y * 100; return O; };
		// Beim Eintauchen spritzt ein Kranz aus Wasser hoch
		if (Drin && !N.War) for (int32 j = 0; j < 180; j++) { const float a = j * .0349f, w = Zufall(180, 520); Teilchen(WG, Am(0, .1, .4) + FVector(FMath::Cos(a), FMath::Sin(a), 0) * 70, Fahrt * .35f + FVector(FMath::Cos(a) * w, FMath::Sin(a) * w, Zufall(300, 860)), Weiss, FMath::Square(Zufall(2, 5.5f)), Zufall(.5f, 1), 1500, 20); }
		// Auf losem Boden wirbeln die Räder Staub, Kiesel oder Schnee auf
		if (const int32 Lose = !Drin && !k.Luft && !k.ImGras && k.v > 7 ? Strecke.Grund(k.s) : 0)
		{
			static const FLinearColor F[5] = { FLinearColor::White, FLinearColor(.46f, .29f, .16f, .5f), FLinearColor(.62f, .54f, .42f, .42f), FLinearColor(.92f, .96f, 1, .6f), FLinearColor(.80f, .66f, .42f, .48f) }; const float Schnell = FMath::Min(1.3f, (float)k.v / 30) * (k.Drift ? 1.7f : 1);
			N.Staub += Dt * (i ? 26 : 46) * Schnell; for (int32 n = FMath::Min(6, (int32)N.Staub); n > 0; n--) { N.Staub -= 1; const float e = FMath::RandBool() ? 1 : -1; if (FMath::RandRange(0, 2)) Teilchen(WR, Am(e * .8, .16, -1), Fahrt * .3f + FVector(Z(90), Z(90), Zufall(50, 170)), F[Lose], 24, Zufall(.6f, 1.2f), -20, 190); else Teilchen(WG, Am(e * .8, .1, -.95), Fahrt * .35f - V * 120 + Q * -e * Zufall(0, 150) + FVector(Z(80), Z(80), Zufall(140, 420)), F[Lose] * .8f + FLinearColor(0, 0, 0, .6f), Zufall(2.5f, 6), Zufall(.3f, .6f), 1300, 0); }
		}
		N.War = Drin; if (!Drin || FMath::Abs(k.v) < 3) continue; const float Flott = FMath::Clamp(FMath::Abs((float)k.v) / 30, .2f, 1.4f), Viel = i ? .45f : 1;
		// Bugwelle vorn, Fontänen an den Rädern
		N.Spritz += Dt * 1150 * Flott * Viel; for (int32 n = FMath::Min(48, (int32)N.Spritz); n > 0; n--) { N.Spritz -= 1; const float e = FMath::RandBool() ? 1 : -1; const bool Bug = FMath::RandRange(0, 2) == 0; if (Bug) Teilchen(WG, Am(e * Zufall(.1f, .75f), .1, 1.35), Fahrt * .75f + Q * -e * Zufall(120, 380) + FVector(Z(60), Z(60), Zufall(120, 300) * Flott), Weiss, FMath::RandRange(0, 3) ? Zufall(2, 6) : Zufall(8, 17), Zufall(.25f, .5f), 1100, 30); else Teilchen(WG, Am(e * .95, .08, FMath::RandBool() ? .7 : -.8), Fahrt * .42f + Q * -e * (150 + 330 * Flott) + FVector(Z(90), Z(90), Zufall(260, 640) * Flott), Weiss, FMath::RandRange(0, 9) ? FMath::Square(Zufall(1.1f, 2.7f)) : Zufall(10, 20), Zufall(.4f, .8f), 1350, 8); }
		// Kielspur: Schaumflecken auf dem Wasser, die langsam auseinanderlaufen
		N.Kiel += Dt * 46 * FMath::Min(1.f, Flott) * (i ? .6f : 1); for (int32 n = FMath::Min(8, (int32)N.Kiel); n > 0; n--) { N.Kiel -= 1; const float e = FMath::RandBool() ? 1 : -1; Teilchen(WS, Am(e * Zufall(.2f, .95f), .12, -1.0 + Z(.5f)), Q * -e * Zufall(60, 190), FLinearColor(.95f, 1, 1, 1), Zufall(130, 210), Zufall(1.5f, 2.6f), 0, Zufall(110, 200)); }
	}
	Tiefgang = FMath::Lerp(Tiefgang, Nass[0].War ? 26 + 4 * FMath::Sin(t * 3.1) : 0, Weich(Dt, 7)); // das Kart liegt im Wasser, nicht obenauf
}
// Rennstart: Gas im Countdown lässt die Hinterräder durchdrehen, der Qualm wird immer dichter. Zu lange Vollgas würgt den Motor ab, dann hustet der Auspuff
void AKartFigur::Burnout(float Dt)
{
	const FRennen& Re = Rennen; auto Z = [](float a) { return Zufall(-a, a); };
	for (int32 i = 0; i < Re.K.Num() && i < KARTS; i++)
	{
		const FKart& k = i ? Re.K[i] : Kart; FNass& N = Nass[i]; const bool Los = k.Uhr > 0 && k.Uhr < 24 && !(k.Gebremst > 0) && (k.Vorher & GAS), Gas = (k.Uhr <= 0 && k.Gehalten > 0) || Los; if (!Gas && !(k.Gebremst > 0)) { N.Qualm = N.Husten = 0; continue; }
		const FTransform T = i ? Feld->Lage(i) : GetActorTransform(); if (i && FVector::DistSquared(T.GetLocation(), GetActorLocation()) > FMath::Square(7000.)) continue;
		const FVector V = T.GetUnitAxis(EAxis::X), Q = T.GetUnitAxis(EAxis::Y); const float Heiss = Los ? 1 : FMath::Clamp((float)k.Gehalten / .5f, 0.f, 1.f); auto Am = [&](double x, double y, double z) { return T.TransformPosition(Innen(x, y, z)); };
		if (Gas && k.ImWasser) { N.Qualm += Dt * (i ? 60 : 160); for (int32 n = FMath::Min(10, (int32)N.Qualm); n > 0; n--) { N.Qualm -= 1; const float e = FMath::RandBool() ? 1 : -1; Teilchen(WG, Am(e * .8, .1, -1), -V * Zufall(200, 620) + Q * e * Zufall(0, 160) + FVector(Z(70), Z(70), Zufall(200, 560)), FLinearColor(.93f, .98f, 1, .95f), FMath::Square(Zufall(1.4f, 3.4f)), Zufall(.4f, .8f), 1300, 10); } continue; }
		if (Gas)
		{
			// Reifenqualm: unten dicht und schnell nach hinten, dann steigt er in Schwaden auf
			N.Qualm += Dt * (i ? 40 : 125) * (.55f + .45f * Heiss); for (int32 n = FMath::Min(14, (int32)N.Qualm); n > 0; n--) { N.Qualm -= 1; const float e = FMath::RandBool() ? 1 : -1, h = Zufall(.8f, .97f); const bool Schwade = FMath::RandRange(0, 2) == 0; Teilchen(WR, Am(e * Zufall(.66f, .9f), .14, -1.02), -V * Zufall(40, 190) + Q * e * Zufall(Schwade ? 150 : 90, Schwade ? 330 : 260) + FVector(Z(45), Z(45), Schwade ? Zufall(50, 130) : Zufall(5, 40)), FLinearColor(h, h, h * 1.02f, .34f + .2f * Heiss), Zufall(16, 30), Zufall(.5f, .8f) + .25f * Heiss, -18, 135 + 45 * Heiss); }
			// Gummikrümel und ein paar heiße Funken am Radaufstand
			N.Husten += Dt * (i ? 10 : 46) * Heiss; for (int32 n = FMath::Min(5, (int32)N.Husten); n > 0; n--) { N.Husten -= 1; const float e = FMath::RandBool() ? 1 : -1; if (FMath::RandRange(0, 2)) Teilchen(WG, Am(e * .78, .06, -1.05), -V * Zufall(180, 520) + FVector(Z(80), Z(80), Zufall(60, 260)), FLinearColor(.03f, .03f, .035f, 1), Zufall(1.5f, 3.4f), Zufall(.3f, .6f), 1200, 0); else Teilchen(WF, Am(e * .78, .06, -1.05), -V * Zufall(260, 700) + FVector(Z(70), Z(70), Zufall(40, 240)), FLinearColor(1, .4f, .06f) * Zufall(2, 5), Zufall(2.5f, 5), Zufall(.15f, .35f), 900, 0); }
			// Zu lange Gas: schwarzer Rauch aus dem Auspuff warnt vor dem Absaufen
			if (k.Uhr <= 0 && k.Gehalten > 1.05 && FMath::FRand() < Dt * (i ? 14 : 34)) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WR, Am(e * .3, .56, -1.4), -V * Zufall(120, 260) + FVector(Z(30), Z(30), Zufall(60, 150)), FLinearColor(.07f, .065f, .06f, .75f), Zufall(12, 20), Zufall(.5f, .9f), -90, 110); }
			// Schwarzer Gummifleck unter den Hinterrädern
			if (!i && !bFleck && k.Gehalten > .22 && Spuren->GetInstanceCount()) { bFleck = true; for (const float e : { -.72f, .72f }) { Spuren->UpdateInstanceTransform(SpurNr, FTransform(FRotationMatrix::MakeFromXZ(V, T.GetUnitAxis(EAxis::Z)).ToQuat(), Am(e, .035, -.95), FVector(.95f, .27f, 1)), true, true, true); SpurNr = (SpurNr + 1) % Spuren->GetInstanceCount(); } }
			continue;
		}
		// Abgesoffen: der Auspuff hustet dunkle Wolken in Stößen, unter der Haube zischt weißer Dampf
		const float Takt = FMath::Max(0.f, FMath::Sin((float)k.Gebremst * 19)); N.Husten += Dt * (i ? 34 : 105) * (.3f + .7f * Takt); for (int32 n = FMath::Min(12, (int32)N.Husten); n > 0; n--) { N.Husten -= 1; const float e = FMath::RandBool() ? 1 : -1, h = Zufall(.05f, .16f); Teilchen(WR, Am(e * .3, .58, -1.42), -V * Zufall(20, 120) + Q * e * Zufall(20, 170) + FVector(Z(50), Z(50), Zufall(130, 300)), FLinearColor(h, h * .95f, h * .9f, .8f), Zufall(22, 38), Zufall(1.1f, 1.8f), -60, 95); }
		N.Qualm += Dt * (i ? 12 : 42); for (int32 n = FMath::Min(4, (int32)N.Qualm); n > 0; n--) { N.Qualm -= 1; Teilchen(WR, Am(Z(.4f), .85, 1.1), Q * Z(90) + V * Z(40) + FVector(0, 0, Zufall(120, 240)), FLinearColor(.95f, .97f, 1, .65f), Zufall(12, 22), Zufall(.8f, 1.4f), -80, 85); }
	}
}
void AKartFigur::Effekte(float Dt)
{
	const FKart& k = Kart; const FTransform T = GetActorTransform(); const FVector V = T.GetUnitAxis(EAxis::X), R = T.GetUnitAxis(EAxis::Y), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; auto Z = [](float a) { return Zufall(-a, a); }; auto Am = [&](double x, double y, double z) { return T.TransformPosition(Innen(x, y, z)); };
	const int32 St = k.Drift && !k.Luft ? k.StufeJetzt(Werte) : 0; const bool Feuer = k.Schub > 0, Rutscht = !k.Luft && (k.Drift || k.Dreher > 0 || (k.Uhr > 0 && k.Uhr < 40)) && !k.ImWasser; auto Zahl = [&](float& Topf, float Rate) { Topf += Rate * Dt; const int32 n = FMath::Min(12, FMath::FloorToInt32(Topf)); Topf -= FMath::FloorToFloat(Topf); return n; };
	if (Rutscht) for (int32 i = Zahl(RauchRest, k.Dreher > 0 ? 80 : k.Drift ? 120 : 46); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WR, Am(e * .75 + Z(.15f), .14, -1.05), Fahrt * .25f + FVector(Z(140), Z(140), Zufall(40, 190)), FLinearColor(.95f, .96f, 1, k.Drift ? .72f : .6f), k.Drift ? 40 : 28, Zufall(.55f, 1.1f), -50, k.Drift ? 240 : 170); }
	if (Feuer) for (int32 i = Zahl(FeuerRest, 190); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WF, Am(e * .3 + Z(.06f), .56, -1.38), Fahrt * .82f - V * Zufall(300, 900) + FVector(Z(60), Z(60), Z(50)), (Blau > 0 ? (FMath::RandRange(0, 2) ? FLinearColor(.02f, .2f, 1) : FLinearColor(.4f, .9f, 1)) * 1.5f : FMath::RandRange(0, 3) ? FLinearColor(1, .24f, .015f) : FLinearColor(.12f, .3f, 1)) * Zufall(1.5, 5), Blau > 0 ? 30 : 22, Zufall(.08f, .2f), 0, -70); }
	if (Strecke.Taucht(k.s) && k.y < Strecke.Pegel - 1.5) for (int32 i = Zahl(FeuerRest, 26); i--; ) Teilchen(WR, Am(Z(.5f), 1.6, -.4), Fahrt * .2f + FVector(Z(60), Z(60), Zufall(180, 320)), FLinearColor(.7f, .95f, 1, .5f), Zufall(4, 11), 1.2f, -120, 6);
	if (k.ImGras && !k.Luft && k.v > 6) for (int32 i = Zahl(RauchRest, 34); i--; ) Teilchen(WR, Am(Z(.8f), .1, -.9), Fahrt * .2f + FVector(Z(160), Z(160), Zufall(120, 320)), FLinearColor(.36f, .31f, .28f, .4f), 18, .55f, 500, 80);
	const FLinearColor F = St ? STUFE[St - 1] : Blau > 0 ? FLinearColor(.08f, .4f, 1) : FLinearColor(1, .45f, .1f); Blau = FMath::Max(0.f, Blau - Dt); const float Soll = St ? (9 + St * 4.f) * (.85f + .15f * FMath::Sin(GetWorld()->GetTimeSeconds() * 31)) : Feuer ? 26 : 0; Schein->SetLightColor(F); Schein->SetIntensity(FMath::Lerp(Schein->Intensity, Soll * Zufall(.8f, 1.2f), Weich(Dt, 14)));
	if (St > SchwallStufe) Schein->SetIntensity(46); SchwallStufe = St; Gluehen(Dt); // neue Stufe: heller Schein, der Schwall selbst kommt aus Gluehen
	Zeichne(WF, Funken, Dt, false); Zeichne(WR, Rauch, Dt, true); Zeichne(WG, Gischt, Dt, true); Zeichne(WS, Schaum, Dt, true);
	// Konfetti beim Überfahren der Linie
	if ((k.Ereignisse & E_RUNDE) && k.Uhr != JubelUhr && !Strecke.bArena && !bVorfuehrung) { JubelUhr = k.Uhr; Jubel = Zu() ? 2.4f : 1.f;
		Feiern(Zu()); }
	// Reifenspuren
	if (Rutscht) for (int32 i = 0; i < 2; i++)
	{
		const FVector P = Am(i ? .7 : -.7, .035, -.72); if (!bSpur) { SpurAlt[i] = P; continue; } const FVector D = P - SpurAlt[i]; const float l = D.Size(); if (l < 45) continue; if (l < 400) { Spuren->UpdateInstanceTransform(SpurNr, FTransform(FRotationMatrix::MakeFromXZ(D, FVector::UpVector).ToQuat(), (P + SpurAlt[i]) / 2, FVector(l / 100 * 1.04f, .2f, 1)), true, true, true); SpurNr = (SpurNr + 1) % Spuren->GetInstanceCount(); } SpurAlt[i] = P;
	}
	bSpur = Rutscht;
}
void AKartFigur::Klang(float Dt)
{
	if (bVorfuehrung) { for (UAudioComponent* c : Motor) c->SetVolumeMultiplier(.0001f); for (UAudioComponent* c : { Reifen.Get(), ReifenLeicht.Get(), Gummi.Get(), Funkeln.Get(), Belag.Get() }) c->SetVolumeMultiplier(.0001f); return; } // die Hintergrundszene im Startmenü bleibt still
	static const float LO[] = { 1500, 900, 620, 800, 300 }, HI[] = { 7600, 5200, 2900, 5600, 9000 }; const FKart& k = Kart; const float v = FMath::Abs(k.v), G[4] = { 9, 16.5f, 24.5f, 41 }; int32 g = 0; while (g < 3 && v > G[g] * .96f) g++; const float Unten = g ? G[g - 1] * .52f : 0, Leer = LO[MotorArt], Voll = HI[MotorArt]; const bool Gas = k.Vorher & GAS;
	float Soll = Leer + (Voll - Leer) * FMath::Clamp((v - Unten) / (G[g] - Unten), 0.f, 1.f); if (MotorArt == 4) Soll = Leer + (Voll - Leer) * FMath::Min(1.f, v / 38); if (k.Uhr <= 0) Soll = Gas ? Leer + (Voll - Leer) * .6f + (Voll - Leer) * .05f * FMath::Sin(GetWorld()->GetTimeSeconds() * 31) : Leer; if (k.Uhr <= 0 && Gas) Soll *= 1 + .35f * FMath::Min(1.f, (float)k.Gehalten); if (k.Gebremst > .3) Soll = Leer * .55f; if (k.Luft && Gas) Soll *= 1.12f; Drehzahl = FMath::Lerp(Drehzahl < 1 ? Leer : Drehzahl, Soll, Weich(Dt, 9));
	const float Lage = FMath::Loge(Drehzahl / Leer) / FMath::Loge(Voll / Leer) * 4, Laut = k.Gebremst > .3 ? .04f : Gas || k.Schub > 0 ? .6f : .38f; const bool bBurn = k.Uhr <= 0 && k.Gehalten > .08 && !k.ImWasser; for (int32 i = 0; i < 5; i++) { const float w = FMath::Clamp(1 - FMath::Abs(Lage - i), 0.f, 1.f); Motor[i]->SetVolumeMultiplier(Effekt(FMath::Sqrt(w) * Laut)); Motor[i]->SetPitchMultiplier(FMath::Clamp(Drehzahl / (Leer * FMath::Pow(Voll / Leer, i / 4.f)), .5f, 2.f)); }
	const int32 St = k.Drift && !k.Luft ? k.StufeJetzt(Werte) : 0; // Drift in Schichten: Quietschen und schrubbendes Gummi auf festem Boden, auf Schnee, Sand, Kies und Eis knirscht es stattdessen. Mit Tempo und Funkenstufe wird es höher und voller
	const FStrecke& Bahn = Strecke; const bool bRutscht = !k.Luft && !k.ImWasser && (k.Drift || k.Dreher > 0), bLose = k.ImGras || Bahn.Grund(k.s) > 0 || Bahn.Finde(Bahn.Eis, k.s); const float Tempoanteil = FMath::Clamp((v - 4) / 28, 0.f, 1.f), Halt = bBurn ? FMath::Min(1.f, (float)k.Gehalten) : 0;
	if (bLose != bLoserKlang) if (TObjectPtr<USoundBase>* q = Klaenge.Find(bLose ? TEXT("drift_lose") : TEXT("drift_gummi"))) { bLoserKlang = bLose; if (USoundWave* w = Cast<USoundWave>(q->Get())) w->bLooping = true; Gummi->SetSound(*q); Gummi->Play(); }
	if (bRutscht && !bDriftKlang && !bLose && v > 9) Ton(TEXT("drift_an"), .2f + .16f * Tempoanteil); bDriftKlang = bRutscht;
	auto Gleite = [&](float& Wert, float Ziel) { Wert = FMath::Lerp(Wert, Ziel, Weich(Dt, Ziel > Wert ? 20 : 9)); return FMath::Max(.0001f, Effekt(Wert)); };
	// Je schneller und länger der Drift, desto härter reißt das Gummi ab: vom leichten zum starken Quietschen wird weich übergeblendet
	Haerte = FMath::Lerp(Haerte, bBurn ? .35f + .6f * Halt : FMath::Clamp(.12f + .46f * Tempoanteil + .14f * St, 0.f, 1.f), Weich(Dt, 5)); const float Hart = FMath::SmoothStep(.35f, .85f, Haerte), Quietsch = Gleite(QuietschLaut, bLose ? 0 : bBurn || (bRutscht && v > 4) ? .05f + .25f * Haerte : 0), Schwank = .02f * FMath::Sin(GetWorld()->GetTimeSeconds() * 2.3f);
	Reifen->SetVolumeMultiplier(FMath::Max(.0001f, Quietsch * FMath::Sqrt(Hart))); ReifenLeicht->SetVolumeMultiplier(FMath::Max(.0001f, Quietsch * FMath::Sqrt(1 - Hart))); const float Hoehe = bBurn ? 1 + .1f * Halt : .93f + .09f * Tempoanteil + .018f * St + Schwank; Reifen->SetPitchMultiplier(Hoehe); ReifenLeicht->SetPitchMultiplier(Hoehe);
	Gummi->SetVolumeMultiplier(Gleite(GummiLaut, bBurn ? .12f + .22f * Halt : bRutscht ? (bLose ? .2f + .26f * Tempoanteil : .09f + .27f * Haerte) : 0)); Gummi->SetPitchMultiplier(.86f + .22f * Tempoanteil);
	 if (St != FunkStufe) { FunkStufe = St; if (St) if (TObjectPtr<USoundBase>* q = Klaenge.Find(*FString::Printf(TEXT("funken%d"), St))) { if (USoundWave* w = Cast<USoundWave>(q->Get())) w->bLooping = true; Funkeln->SetSound(*q); Funkeln->Play(); } } Funkeln->SetVolumeMultiplier(St ? Effekt(.4f) : .0001f);
	Belag->SetVolumeMultiplier(k.Luft ? .0001f : Effekt(.3f * FMath::Min(1.f, v / 30)));
}
// Regenbogen-Helm: Der Klang dauert so lange, wie der Helm wirkt, die Streckenmusik tritt dabei zurück. Endet der Helm früher, blendet er aus
void AKartFigur::Helmmusik(float Dt)
{
	const bool Darf = !bVorfuehrung && !bEhrung && !bWerkstatt; const float Rest7 = Darf ? (float)Kart.Schirm : 0; HelmLief += Dt;
	if (Rest7 > 0 && (HelmRest <= 0 || Rest7 > HelmRest + .5f)) { if (TObjectPtr<USoundBase>* k = Klaenge.Find(TEXT("helm"))) { Helmklang->Stop(); Helmklang->SetSound(*k); Helmklang->SetVolumeMultiplier(Effekt(.62f)); Helmklang->Play(); HelmLief = 0; UE_LOG(LogTemp, Display, TEXT("GK Helmklang an, Rest %.1f s"), Rest7); } }
	else if (Rest7 <= 0 && HelmRest > 0) { const bool bGanz = HelmLief > 6.6f && Darf; if (!bGanz) Helmklang->FadeOut(.35f, 0); UE_LOG(LogTemp, Display, TEXT("GK Helmklang aus nach %.2f s, %s, spielt %d, Musik %.2f"), HelmLief, bGanz ? TEXT("klingt aus") : TEXT("ausgeblendet"), Helmklang->IsPlaying() ? 1 : 0, Ducken); }
	HelmRest = Rest7; if (Rest7 > 0) Helmklang->SetVolumeMultiplier(Effekt(.62f));
	const float Ziel = Rest7 > .3f ? .2f : 1; if (FMath::Abs(Ducken - Ziel) > .001f) { Ducken = FMath::Lerp(Ducken, Ziel, Weich(Dt, Ziel < 1 ? 9 : 3)); if (FMath::Abs(Ducken - Ziel) < .004f) Ducken = Ziel; if (!bEnde) Musik->SetVolumeMultiplier(Musiklaut(.42f * Ducken)); }
}
// Die Karts in der Nähe hört man: Motor passend zum Fahrzeug, im Drift leises Quietschen. Lautstärke nach Entfernung, Richtung über die Lautsprecher, beim Vorbeifahren ändert sich die Tonhöhe. Immer deutlich leiser als das eigene Kart
void AKartFigur::Gegnerklang(float Dt)
{
	constexpr float WEIT_MOTOR = 42, WEIT_REIFEN = 26, MOTOR = .15f, REIFEN = .075f; const bool Ruhe = bVorfuehrung || bEhrung || bWerkstatt || Ueberblick();
	if (!Fremdklang.Num())
	{
		for (const TCHAR* n : KLANGNAME) for (int32 i : { 0, 2, 4 }) { USoundWave* w = LoadObject<USoundWave>(nullptr, *FString::Printf(TEXT("/Game/Klang/S_%s%da"), n, i)); if (w) w->bLooping = true; Fremdklang.Add(w); }
		USoundAttenuation* A = NewObject<USoundAttenuation>(this); A->Attenuation.bAttenuate = false; A->Attenuation.bSpatialize = true; A->Attenuation.StereoSpread = 120; A->Attenuation.NonSpatializedRadiusStart = 500; A->Attenuation.NonSpatializedRadiusEnd = 200;
		for (UAudioComponent* c : Fremd) { c->AttenuationSettings = A; c->bAllowSpatialization = true; c->SetUsingAbsoluteLocation(true); } for (UAudioComponent* c : Fremdreifen) { c->AttenuationSettings = A; c->bAllowSpatialization = true; c->SetUsingAbsoluteLocation(true); }
	}
	const FVector Ich = GetActorLocation(), Auge = Kamera->GetComponentLocation(); const int32 Zahl = Rennen.K.Num(); TArray<TPair<float, int32>> Nah; if (!Ruhe) for (int32 i = 1; i < Zahl; i++) if (!(Rennen.K[i].Raus > 0)) { const float w = FVector::Dist(Feld->Lage(i).GetLocation(), Ich) / 100; if (w < WEIT_MOTOR) Nah.Add({ w, i }); } Nah.Sort([](const TPair<float, int32>& a, const TPair<float, int32>& b) { return a.Key < b.Key; }); if (Nah.Num() > 4) Nah.SetNum(4);
	for (FNachbar& n : Nachbarn) n.bDa = Nah.ContainsByPredicate([&](const TPair<float, int32>& p) { return p.Value == n.Nr; });
	for (const TPair<float, int32>& p : Nah) if (![&] { for (const FNachbar& n : Nachbarn) if (n.Nr == p.Value) return true; return false; }()) for (FNachbar& n : Nachbarn) if (!n.bDa && n.Laut < .004f) { n = FNachbar(); n.Nr = p.Value; n.bDa = true; n.Weg = p.Key; break; } // erst ausblenden, dann den Platz neu vergeben
	static const bool bMessen = FParse::Param(FCommandLine::Get(), TEXT("GKNachbarn")); static float Takt = 0; FString Zeile; const bool bJetzt = bMessen && (Takt += Dt) > 1; if (bJetzt) Takt = 0;
	for (int32 j = 0; j < 4; j++)
	{
		FNachbar& n = Nachbarn[j]; UAudioComponent *m = Fremd[j], *r = Fremdreifen[j]; if (n.Nr < 1 || n.Nr >= Zahl) { n = FNachbar(); if (m->IsPlaying()) m->Stop(); if (r->IsPlaying()) r->Stop(); continue; }
		const FKart& k = Rennen.K[n.Nr]; const FVector O = Feld->Lage(n.Nr).GetLocation(); const float w = FVector::Dist(O, Ich) / 100, v = FMath::Abs(k.v), Rein = FMath::Clamp(1 - w / WEIT_MOTOR, 0.f, 1.f), Nahe = FMath::Clamp(1 - w / WEIT_REIFEN, 0.f, 1.f);
		const int32 Art = Ablauf().Wer.IsValidIndex(n.Nr) ? Klangart(Ablauf().Wer[n.Nr]) : 0, Stufe = v < 7 ? 0 : v < 20 ? 1 : 2, Neu = Art * 3 + Stufe; if (Neu != n.Art && Fremdklang.IsValidIndex(Neu) && Fremdklang[Neu]) { n.Art = Neu; m->SetSound(Fremdklang[Neu]); m->Play(FMath::FRand() * .5f); }
		if (!r->IsPlaying()) if (TObjectPtr<USoundBase>* q = Klaenge.Find(TEXT("drift_leicht"))) { r->SetSound(*q); r->SetVolumeMultiplier(.0001f); r->Play(j * .37f); }
		const float Annaeherung = Dt > 0 ? FMath::Clamp((n.Weg - w) / Dt, -40.f, 40.f) : 0; n.Weg = w; const float Gang[3] = { 2, 13, 29 }, Dreh = FMath::Clamp(.82f + .2f * v / Gang[Stufe], .8f, 1.25f) * (1 + Annaeherung / 260) * (1 + .012f * (n.Nr % 5 - 2)); n.Dreh = FMath::Lerp(n.Dreh, Dreh, Weich(Dt, 7));
		n.Laut = FMath::Lerp(n.Laut, n.bDa ? MOTOR * Rein * Rein * (k.Schub > 0 ? 1.25f : 1) / (1 + .45f * FMath::Max(0, Nah.IndexOfByPredicate([&](const TPair<float, int32>& p) { return p.Value == n.Nr; }))) : 0.f, Weich(Dt, 6)); n.Schrill = FMath::Lerp(n.Schrill, n.bDa && k.Drift && !k.Luft && v > 8 ? REIFEN * Nahe * Nahe : 0.f, Weich(Dt, 9)); if (!n.bDa && n.Laut < .002f) { n.Nr = -1; }
		m->SetWorldLocation(O); r->SetWorldLocation(O); m->SetVolumeMultiplier(FMath::Max(.0001f, Effekt(n.Laut))); m->SetPitchMultiplier(n.Dreh); r->SetVolumeMultiplier(FMath::Max(.0001f, Effekt(n.Schrill))); r->SetPitchMultiplier(.96f + .02f * j); if (bJetzt) Zeile += FString::Printf(TEXT(" | Kart %d %.0f m laut %.3f reifen %.3f hoch %.2f klang %d"), n.Nr, w, n.Laut, n.Schrill, n.Dreh, n.Art);
	}
	if (bJetzt) UE_LOG(LogTemp, Display, TEXT("GK Nachbarn%s"), *Zeile);
}
// Schreibt Messwerte in Saved/testfahrt.txt, das geht auch im fertigen Spiel
static void Melde(const FString& T) { FFileHelper::SaveStringToFile(TEXT("GK ") + T.Replace(TEXT("GK "), TEXT("")) + LINE_TERMINATOR, *(FPaths::ProjectSavedDir() / TEXT("testfahrt.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM, &IFileManager::Get(), FILEWRITE_Append); }
// Testfahrt ohne Fahrer: macht Bilder, misst die Bildrate und schreibt Rundenzeiten ins Protokoll. Nur mit -GKProbe=Sekunden
FVector AKartFigur::Kartort(int32 i) const { return i && Feld ? Feld->Lage(i).GetLocation() : GetActorLocation(); }
void AKartFigur::Probe(float Dt)
{
	static float Ende = -1, Abstand = 6; if (Ende == -1) { Ende = 0; FParse::Value(FCommandLine::Get(), TEXT("GKProbe="), Ende); FParse::Value(FCommandLine::Get(), TEXT("GKBild="), Abstand); } if (Ende <= 0) return; ProbeZeit += Dt; ProbeBilder++;
	// -GKZeiten: jede Bildzeit einzeln festhalten, am Ende Mittel, langsamste Bilder und Ruckler melden
	static const bool bZeiten = FParse::Param(FCommandLine::Get(), TEXT("GKZeiten")); static TArray<FVector4f> Zeiten; static double Uhr = 0, Latenz[3] = {}; if (bZeiten) { for (ILatencyMarkerModule* m : IModularFeatures::Get().GetModularFeatureImplementations<ILatencyMarkerModule>(ILatencyMarkerModule::GetModularFeatureName())) if (ProbeZeit > 5 && m && m->GetTotalLatencyInMs() > 0) { Latenz[0]++; Latenz[1] += m->GetTotalLatencyInMs(); Latenz[2] += m->GetOSRenderQueueLatencyInMs(); } const double J = FPlatformTime::Seconds(); if (Uhr > 0 && ProbeZeit > 5) Zeiten.Add(FVector4f(ProbeZeit, (J - Uhr) * 1000, Kart.s, Rennen.G.Num())); Uhr = J; }
#if !UE_BUILD_SHIPPING
#endif
	if (bZeiten && ProbeZeit > Ende && Zeiten.Num() > 100) { TArray<FVector4f> S = Zeiten; S.Sort([](const FVector4f& a, const FVector4f& b) { return a.Y > b.Y; }); double Su = 0, Sp = 0; int32 n25 = 0, n50 = 0; for (int32 i = 0; i < Zeiten.Num(); i++) { Su += Zeiten[i].Y; n25 += Zeiten[i].Y > 25; n50 += Zeiten[i].Y > 50; if (i) Sp += FMath::Abs(Zeiten[i].Y - Zeiten[i - 1].Y); } FString T = FString::Printf(TEXT("GK Bildzeiten: %d Bilder, Mittel %.2f ms, 1 Prozent langsamer als %.1f, 1 Promille %.1f, Wechsel %.2f, ueber 25 ms %d, ueber 50 ms %d, laengste:"), Zeiten.Num(), Su / Zeiten.Num(), S[S.Num() / 100].Y, S[S.Num() / 1000].Y, Sp / Zeiten.Num(), n25, n50); for (int32 i = 0; i < 24; i++) T += FString::Printf(TEXT(" %.0f@%.1f"), S[i].Y, S[i].X); Melde(T); Melde(FString::Printf(TEXT("GK Latenz: %.2f ms, davon Warteschlange %.2f ms, aus %.0f Bildern"), Latenz[1] / FMath::Max(1., Latenz[0]), Latenz[2] / FMath::Max(1., Latenz[0]), Latenz[0])); T = TEXT("GK Hakstellen (Sekunde, Dauer, Ort, Geschosse):"); for (const FVector4f& z : Zeiten) if (z.Y > 25) T += FString::Printf(TEXT(" %.1f:%.0fms/s%.0f/g%.0f"), z.X, z.Y, z.Z, z.W); Melde(T); Zeiten.Reset(); }
	if (Kart.Ereignisse & E_RUNDE) Melde(FString::Printf(TEXT("GK Runde %d in %.2f s"), Kart.Runde, Kart.Letzte));
	if (ProbeZeit > ProbeBild * Abstand + 3) { Melde(FString::Printf(TEXT("GK Bild %d: Platz %d, Item %d x%d, s=%.0f d=%.1f v=%.0f km/h Drift=%d Stufe=%d Schub=%.1f Drift gesamt %.1f s, neben der Strecke %.1f s, %.0f Bilder/s, Reifen leicht %.2f stark %.2f Gummi %.2f"), ProbeBild, Kart.Platz, Kart.Item, Kart.ItemN, Kart.s, Kart.d, Kart.v * 3.6, Kart.Drift, Kart.StufeJetzt(Werte), Kart.Schub, ProbeDrift, ProbeRand, ProbeBilder / ProbeZeit, ReifenLeicht->VolumeMultiplier, Reifen->VolumeMultiplier, Gummi->VolumeMultiplier)); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrt%02d.png"), ProbeBild++), true, false); }
	// Je ein Bild, wenn eine Funkenstufe oder der Schub zum ersten Mal läuft
	static uint32 Gesehen = 0; static float Warte = 0; const int32 Art = Kart.Schub > 0 ? 4 : Kart.Drift ? Kart.StufeJetzt(Werte) : 0; static int32 Alt = 0; Warte = Art && Art == Alt ? Warte + Dt : 0; Alt = Art; if (Art && !(Gesehen & 1u << Art) && Warte > .35f) { Gesehen |= 1u << Art; Melde(FString::Printf(TEXT("GK Effektbild %d bei s=%.0f, Kart %.0f Grad quer"), Art, Kart.s, FMath::RadiansToDegrees(Kart.Quer))); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtE%d.png"), Art), true, false); }
	static bool bGemeldet = false; if (!Zu()) bGemeldet = false; else if (!bGemeldet) { bGemeldet = true; FString L; for (int32 i : Rennen.Folge) L += FString::Printf(TEXT(" %s %.1f,"), Rennen.Name(i), Rennen.Zeit(i)); Melde(FString::Printf(TEXT("GK Ziel: Platz %d in %.2f s, Treffer %d."), Kart.Platz, Kart.Fertig, Rennen.Treffer) + L); }
	UBewegung* Bw = GetWorld()->GetSubsystem<UBewegung>(); static bool bAnfang = false; if (!bAnfang && Bw && ProbeZeit > 2) { bAnfang = true; Bw->Pruefen(true); }
	static const bool bAufnahme = FParse::Param(FCommandLine::Get(), TEXT("GKAufnahme")); static int32 Band = 0; if (bAufnahme && !Band && ProbeZeit > .1f) { Band = 1; UAudioMixerBlueprintLibrary::StartRecordingOutput(this, Ende); if (Solo()) Lautstaerke(); }
	if (bAufnahme) { static float Takt = 0; if ((Takt += Dt) > .5f) { Takt = 0; FString Z; for (const UAudioComponent* c : Motor) Z += FString::Printf(TEXT(" %d/%.3f/%.2f"), c->IsPlaying() ? 1 : 0, c->VolumeMultiplier, c->PitchMultiplier); Melde(FString::Printf(TEXT("GK Motorklang %.1f s, Art %d, %.0f km/h, %.0f U/min:%s"), ProbeZeit, MotorArt, FMath::Abs(Kart.v) * 3.6, Drehzahl, *Z)); } if (ProbeZeit > Ende) { if (Band == 1) { Band = 2; UAudioMixerBlueprintLibrary::StopRecordingOutput(this, EAudioRecordingExportType::WavFile, TEXT("aufnahme"), TEXT("")); } if (ProbeZeit < Ende + 2) return; } }
	if (ProbeZeit > Ende) { if (Bw) Melde(Bw->Pruefen(false)); FString Tl; for (const auto& t : Toene) Tl += FString::Printf(TEXT(" %s=%d"), *t.Key.ToString(), t.Value); Melde(FString::Printf(TEXT("GK Coins %d, Toene:%s"), MuenzenHier, *Tl)); Melde(FString::Printf(TEXT("GK Vibration: grosser Motor %.2f s, hoechstens %.2f, kleiner %.2f s, hoechstens %.2f"), Gespuert[0], Gespuert[2], Gespuert[1], Gespuert[3])); Melde(FString::Printf(TEXT("GK Testfahrt fertig: %.1f Runden"), Kart.Weg / Strecke.Laenge)); FPlatformMisc::RequestExit(false); }
}
