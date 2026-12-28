#include "KartSpiel.h"
#include "KartFigur.h"
#include "CanvasItem.h"
#include "Dom/JsonObject.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/Texture2D.h"
#include "GameFramework/GameUserSettings.h"
#include "HAL/IConsoleManager.h"
#include "Kismet/GameplayStatics.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "UObject/ConstructorHelpers.h"
#include "InputKeyEventArgs.h"
#include "UnrealClient.h"

static const int32 GRENZEN[] = { 30, 60, 90, 120, 144, 165, 240, 300, 400, 0 };
static const TCHAR* STUFEN[] = { TEXT("Niedrig"), TEXT("Mittel"), TEXT("Hoch"), TEXT("Ultra") };
static const FString TEIL = TEXT("GermanKart");

AKartSpielModus::AKartSpielModus() { DefaultPawnClass = AKartFigur::StaticClass(); HUDClass = AKartAnzeige::StaticClass(); PlayerControllerClass = AKartSteuerung::StaticClass(); }

AKartSteuerung::AKartSteuerung() { bShowMouseCursor = false; bShouldPerformFullTickWhenPaused = true; PrimaryActorTick.bTickEvenWhenPaused = true; }
void AKartSteuerung::BeginPlay()
{
	Super::BeginPlay(); SetInputMode(FInputModeGameOnly()); UGameUserSettings* E = GEngine->GetGameUserSettings(); bool bDa = false; GConfig->GetBool(*TEIL, TEXT("Eingerichtet"), bDa, GGameUserSettingsIni);
	if (!bDa && !FParse::Param(FCommandLine::Get(), TEXT("RenderOffscreen"))) { E->SetFrameRateLimit(400); E->SetVSyncEnabled(false); E->SetFullscreenMode(EWindowMode::WindowedFullscreen); E->SetScreenResolution(E->GetDesktopResolution()); E->SetOverallScalabilityLevel(2); GConfig->SetBool(*TEIL, TEXT("Eingerichtet"), true, GGameUserSettingsIni); Uebernehmen(); }
}
void AKartSteuerung::Uebernehmen() { UGameUserSettings* E = GEngine->GetGameUserSettings(); E->ApplySettings(false); E->SaveSettings(); GConfig->Flush(false, GGameUserSettingsIni); }
TArray<AKartSteuerung::FZeile> AKartSteuerung::Zeilen() const
{
	static const TCHAR* GEGNER[] = { TEXT("Leicht"), TEXT("Mittel"), TEXT("Stark") }; const AKartFigur* Kf = Cast<AKartFigur>(GetPawn());
	const UGameUserSettings* E = GEngine->GetGameUserSettings(); const FIntPoint A = E->GetScreenResolution(); const int32 Q = E->GetOverallScalabilityLevel(), F = FMath::RoundToInt32(E->GetFrameRateLimit()); const EWindowMode::Type W = E->GetFullscreenMode(); const float S = E->GetResolutionScaleNormalized() * 100;
	return { { TEXT("Weiterfahren"), TEXT("") }, { TEXT("Neues Rennen"), TEXT("") }, { TEXT("Gegner"), GEGNER[Kf ? Kf->Staerke : 1] }, { TEXT("Grafik"), Q >= 0 && Q < 4 ? STUFEN[Q] : TEXT("Eigene") }, { TEXT("Fenster"), W == EWindowMode::Fullscreen ? TEXT("Vollbild") : W == EWindowMode::WindowedFullscreen ? TEXT("Randlos") : TEXT("Fenster") }, { TEXT("Auflösung"), FString::Printf(TEXT("%d x %d"), A.X, A.Y) }, { TEXT("Renderschärfe"), S <= 0 ? FString(TEXT("Auto")) : FString::Printf(TEXT("%.0f%%"), S) }, { TEXT("FPS-Limit"), F <= 0 ? FString(TEXT("Aus")) : FString::FromInt(F) }, { TEXT("VSync"), E->IsVSyncEnabled() ? TEXT("An") : TEXT("Aus") }, { TEXT("Spiel beenden"), TEXT("") } };
}
void AKartSteuerung::Oeffnen(bool bAuf) { bMenue = bAuf; Zeile = 0; SetPause(bAuf); }
void AKartSteuerung::Waehlen() { if (Zeile == 0) Oeffnen(false); else if (Zeile == 1) { Oeffnen(false); if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Neustart(); } else if (Zeile == 9) UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); else Aendern(1); }
void AKartSteuerung::Aendern(int32 R)
{
	UGameUserSettings* E = GEngine->GetGameUserSettings();
	if (Zeile == 2) { if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) { K->Staerke = (K->Staerke + R + 3) % 3; K->Rennen.Staerke = K->Staerke; GConfig->SetInt(*TEIL, TEXT("Gegner"), K->Staerke, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); } return; }
	if (Zeile == 3) E->SetOverallScalabilityLevel(((FMath::Clamp(E->GetOverallScalabilityLevel(), 0, 3) + R) % 4 + 4) % 4);
	else if (Zeile == 4) { const EWindowMode::Type L[] = { EWindowMode::Fullscreen, EWindowMode::WindowedFullscreen, EWindowMode::Windowed }; int32 i = 0; while (i < 2 && L[i] != E->GetFullscreenMode()) i++; i = (i + R + 3) % 3; E->SetFullscreenMode(L[i]); if (i == 1) E->SetScreenResolution(E->GetDesktopResolution()); else if (i == 2) E->SetScreenResolution(E->GetDesktopResolution() * 3 / 4); }
	else if (Zeile == 5) { TArray<FIntPoint> L; UKismetSystemLibrary::GetSupportedFullscreenResolutions(L); if (!L.Num()) return; int32 i = L.IndexOfByKey(E->GetScreenResolution()); i = i == INDEX_NONE ? L.Num() - 1 : (i + R + L.Num()) % L.Num(); if (E->GetFullscreenMode() == EWindowMode::WindowedFullscreen) E->SetFullscreenMode(EWindowMode::Fullscreen); E->SetScreenResolution(L[i]); }
	else if (Zeile == 6) { const int32 S = FMath::RoundToInt32(E->GetResolutionScaleNormalized() * 10); E->SetResolutionScaleValueEx(10.f * FMath::Clamp(S + R, 5, 10)); }
	else if (Zeile == 7) { int32 i = 0; const int32 F = FMath::RoundToInt32(E->GetFrameRateLimit()), n = UE_ARRAY_COUNT(GRENZEN); while (i < n - 1 && GRENZEN[i] != F) i++; E->SetFrameRateLimit(GRENZEN[(i + R + n) % n]); }
	else if (Zeile == 8) E->SetVSyncEnabled(!E->IsVSyncEnabled()); else return; Uebernehmen();
}
void AKartSteuerung::PlayerTick(float Dt)
{
	Super::PlayerTick(Dt); if (Probe == 0) { Probe = FParse::Param(FCommandLine::Get(), TEXT("GKMenue")) ? 1 : -1; int32 g; if (FParse::Value(FCommandLine::Get(), TEXT("GKGrafik="), g)) GEngine->GetGameUserSettings()->SetOverallScalabilityLevel(g), GEngine->GetGameUserSettings()->ApplyNonResolutionSettings(); }
	auto Tippe = [&](FKey k) { InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Pressed, 1.f)); InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Released, 0.f)); };
	if (Probe > 0) { Probe++; if (Probe == 200) Tippe(EKeys::Escape); if (Probe >= 205 && Probe <= 217 && Probe % 2) Tippe(EKeys::Down); if (Probe == 220) Tippe(EKeys::Left); }
	if (Probe == 260) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Screenshots/fahrtMenue.png"), true, false); } else if (Probe == 300) FPlatformMisc::RequestExit(false);
	auto N = [&](std::initializer_list<FKey> L) { for (const FKey& k : L) if (WasInputKeyJustPressed(k)) return true; return false; };
	if (N({ EKeys::Escape, EKeys::P, EKeys::Gamepad_Special_Right })) { Oeffnen(!bMenue); return; } if (!bMenue) { if (N({ EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom })) if (AKartFigur* K = Cast<AKartFigur>(GetPawn()); K && K->ZielZeit > 2) K->Neustart(); return; }
	const int32 Z = Zeilen().Num(); if (N({ EKeys::Up, EKeys::W, EKeys::Gamepad_DPad_Up, EKeys::Gamepad_LeftStick_Up })) Zeile = (Zeile + Z - 1) % Z; if (N({ EKeys::Down, EKeys::S, EKeys::Gamepad_DPad_Down, EKeys::Gamepad_LeftStick_Down })) Zeile = (Zeile + 1) % Z;
	if (N({ EKeys::Left, EKeys::A, EKeys::Gamepad_DPad_Left, EKeys::Gamepad_LeftStick_Left })) Aendern(-1); if (N({ EKeys::Right, EKeys::D, EKeys::Gamepad_DPad_Right, EKeys::Gamepad_LeftStick_Right })) Aendern(1); if (N({ EKeys::Enter, EKeys::SpaceBar, EKeys::Gamepad_FaceButton_Bottom })) Waehlen();
}

AKartAnzeige::AKartAnzeige() { static ConstructorHelpers::FObjectFinder<UTexture2D> f(TEXT("/Game/Anzeige/T_Schrift")); Schrift = f.Object; for (int32 i : { 1, 2, 4, 5, 6, 7, 8, 11 }) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Item_%d"), i))) Items.Add(i, t); PrimaryActorTick.bTickEvenWhenPaused = true; }
void AKartAnzeige::BeginPlay()
{
	Super::BeginPlay(); FString T; TSharedPtr<FJsonObject> J; if (!FFileHelper::LoadFileToString(T, *(FPaths::ProjectContentDir() / TEXT("Daten/Schrift.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) return;
	for (const auto& P : J->GetObjectField(TEXT("zeichen"))->Values) { const TArray<TSharedPtr<FJsonValue>>& a = P.Value->AsArray(); Zeichen.Add(FCString::Atoi(*FString(P.Key)), { (float)a[0]->AsNumber(), (float)a[1]->AsNumber(), (float)a[2]->AsNumber(), (float)a[3]->AsNumber() }); }
}
float AKartAnzeige::Breite(const FString& T, float H) const { float b = 0; for (TCHAR c : T) if (const FZeichen* z = Zeichen.Find(c)) b += z->Vor; return b * H / 84; }
void AKartAnzeige::Text(const FString& T, float X, float Y, float H, FLinearColor F, float Lage)
{
	if (!Schrift) return; const float s = H / 84; X -= Breite(T, H) * Lage; for (TCHAR c : T) if (const FZeichen* z = Zeichen.Find(c)) { FCanvasTileItem I(FVector2D(X - 12 * s, Y - 26 * s), Schrift->GetResource(), FVector2D(z->B * s, 128 * s), FVector2D(z->X / 2048, z->Y / 1024), FVector2D((z->X + z->B) / 2048, (z->Y + 128) / 1024), F); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); X += z->Vor * s; }
}
void AKartAnzeige::Kasten(float X, float Y, float B, float H, FLinearColor F) { FCanvasTileItem I(FVector2D(X, Y), FVector2D(B, H), F); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); }
static FString Zeit(double t) { const int32 m = (int32)(t / 60); return FString::Printf(TEXT("%d:%05.2f"), m, t - m * 60); }
void AKartAnzeige::Karte(const AKartFigur& K)
{
	const GK::FStrecke& T = K.Strecke; double x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (int32 i = 0; i < T.N; i++) { x0 = FMath::Min(x0, T.X[i]); x1 = FMath::Max(x1, T.X[i]); z0 = FMath::Min(z0, T.Z[i]); z1 = FMath::Max(z1, T.Z[i]); }
	const double G = 250 * M, s = G / FMath::Max(x1 - x0, z1 - z0); const FVector2D O(Canvas->ClipX - G - 48 * M, Canvas->ClipY - (z1 - z0) * s - 150 * M); auto P = [&](double x, double z) { return O + FVector2D((x - x0) * s, (z - z0) * s); };
	for (int32 n = 0; n < 2; n++) for (int32 i = 0; i < T.N; i += 6) { const int32 j = (i + 6) % T.N; FCanvasLineItem L(P(T.X[i], T.Z[i]), P(T.X[j], T.Z[j])); L.LineThickness = (n ? 6 : 11) * M; L.SetColor(n ? FLinearColor::White : FLinearColor(.01f, .01f, .04f, .9f)); Canvas->DrawItem(L); }
	for (int32 i = K.Rennen.K.Num() - 1; i > 0; i--) { const FVector2D g = P(K.Rennen.K[i].x, K.Rennen.K[i].z); Kasten(g.X - 6 * M, g.Y - 6 * M, 12 * M, 12 * M, FLinearColor(.02f, .01f, .06f)); Kasten(g.X - 4 * M, g.Y - 4 * M, 8 * M, 8 * M, K.Rennen.K[i].Platz == 1 ? FLinearColor(1, .85f, .1f) : FLinearColor(.35f, .75f, 1)); }
	const FVector2D k = P(K.Kart.x, K.Kart.z); Kasten(k.X - 10 * M, k.Y - 10 * M, 20 * M, 20 * M, FLinearColor(.02f, .01f, .06f)); Kasten(k.X - 7 * M, k.Y - 7 * M, 14 * M, 14 * M, FLinearColor(1, .45f, .02f));
}
void AKartAnzeige::Menue(const AKartSteuerung& S)
{
	const float B = Canvas->ClipX, H = Canvas->ClipY; Kasten(0, 0, B, H, FLinearColor(.005f, .003f, .02f, .62f)); Text(TEXT("GermanKart"), B / 2, H * .1f, 84 * M, FLinearColor::White, .5f); const auto L = S.Zeilen(); float Y = H * .24f;
	for (int32 i = 0; i < L.Num(); i++) { const bool An = i == S.Zeile; if (An) Kasten(B / 2 - 470 * M, Y - 12 * M, 940 * M, 64 * M, FLinearColor(1, .32f, .02f, .85f)); if (L[i].Wert.IsEmpty()) Text(L[i].Name, B / 2, Y, 40 * M, FLinearColor::White, .5f); else { Text(L[i].Name, B / 2 - 430 * M, Y, 40 * M); Text(TEXT("< ") + L[i].Wert + TEXT(" >"), B / 2 + 430 * M, Y, 40 * M, FLinearColor::White, 1); } Y += 74 * M; }
	Text(TEXT("Pfeiltasten: auswählen und ändern   Enter: OK   Esc: zurück"), B / 2, H * .92f, 26 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Tabelle(const AKartFigur& K)
{
	const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2 - 430 * M; Kasten(X - 40 * M, H * .07f, 940 * M, H * .86f, FLinearColor(.01f, .006f, .035f, .8f)); Text(K.Kart.Platz == 1 ? FString(TEXT("Sieg!")) : FString::Printf(TEXT("%d. Platz"), K.Kart.Platz), B / 2, H * .1f, 72 * M, FLinearColor(1, .82f, .2f), .5f); float Y = H * .21f;
	for (int32 i = 0; i < K.Rennen.Folge.Num(); i++) { const int32 n = K.Rennen.Folge[i]; if (!n) Kasten(X - 16 * M, Y - 8 * M, 892 * M, 50 * M, FLinearColor(1, .32f, .02f, .85f)); Text(FString::Printf(TEXT("%d."), i + 1), X + 60 * M, Y, 34 * M, FLinearColor::White, 1); Text(GK::FahrerName(n), X + 100 * M, Y, 34 * M); Text(K.Rennen.K[n].Fertig > 0 ? Zeit(K.Rennen.K[n].Fertig) : FString(TEXT("fährt noch")), X + 850 * M, Y, 34 * M, FLinearColor::White, 1); Y += 54 * M; }
	Text(TEXT("Enter: neues Rennen   Esc: Menü"), B / 2, H * .87f, 30 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::DrawHUD()
{
	Super::DrawHUD(); const AKartFigur* K = Cast<AKartFigur>(GetOwningPawn()); if (!Canvas || !K || !K->bBereit) return; M = Canvas->ClipY / 1080; const float B = Canvas->ClipX, H = Canvas->ClipY; const GK::FKart& k = K->Kart; const AKartSteuerung* S = Cast<AKartSteuerung>(GetOwningPlayerController()); if (S && S->bMenue) { Menue(*S); return; }
	if (k.Fertig > 0 && K->ZielZeit > 2.2f) { Tabelle(*K); return; }
	Text(FString::Printf(TEXT("Runde %d/%d"), FMath::Clamp(k.Runde + 1, 1, GK::RUNDEN), GK::RUNDEN), B - 48 * M, 40 * M, 58 * M, FLinearColor::White, 1); Text(Zeit(k.Fertig > 0 ? k.Fertig : K->Rennzeit()), B - 48 * M, 112 * M, 38 * M, FLinearColor::White, 1); if (k.Beste > 0) Text(TEXT("Beste ") + Zeit(k.Beste), B - 48 * M, 162 * M, 28 * M, FLinearColor(1, .8f, .3f), 1);
	Text(FString::Printf(TEXT("%.0f"), FMath::Abs(k.v) * 3.6), B - 158 * M, H - 122 * M, 76 * M, k.Schub > 0 ? FLinearColor(1, .5f, .08f) : FLinearColor::White, 1); Text(TEXT("km/h"), B - 48 * M, H - 88 * M, 36 * M, FLinearColor::White, 1); Karte(*K);
	const FLinearColor PF = k.Platz == 1 ? FLinearColor(1, .8f, .1f) : k.Platz == 2 ? FLinearColor(.8f, .88f, 1) : k.Platz == 3 ? FLinearColor(1, .5f, .2f) : FLinearColor::White; Text(FString::Printf(TEXT("%d."), k.Platz), 48 * M, H - 190 * M, 150 * M * (1 + .25f * FMath::Clamp(K->PlatzAnzeige / .6f, 0.f, 1.f)), PF);
	if (k.Item || k.Los > 0) { static const int32 Da[] = { 1, 2, 4, 5, 6, 7, 8, 11 }; const int32 I = k.Item ? k.Item : Da[(int32)(k.Los * 14) % 8]; const float G = 168 * M, X = 48 * M, Y = 72 * M; Kasten(X - 5 * M, Y - 5 * M, G + 10 * M, G + 10 * M, FLinearColor(1, .45f, .02f, .9f)); Kasten(X, Y, G, G, FLinearColor(.02f, .015f, .07f, .82f)); if (const TObjectPtr<UTexture2D>* t = Items.Find(I)) { FCanvasTileItem T(FVector2D(X + 6 * M, Y + 6 * M), (*t)->GetResource(), FVector2D(G - 12 * M, G - 12 * M), k.Item ? FLinearColor::White : FLinearColor(1, 1, 1, .7f)); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T); } if (k.ItemN > 1) Text(FString::Printf(TEXT("%dx"), k.ItemN), X + G - 8 * M, Y + G - 54 * M, 44 * M, FLinearColor::White, 1); if (k.Item) Text(GK::ItemName(k.Item), X, Y + G + 18 * M, 28 * M); }
	if (K->RufZeit > 0) Text(K->Ruf, B / 2, H * .3f, 90 * M, FLinearColor(1, .85f, .3f, FMath::Min(1.f, K->RufZeit * 3)), .5f); if (const double Zw = K->Rennen.Verfolger(0); Zw > 0) Text(FString::Printf(TEXT("Gartenzwerg hinter dir: %.0f m"), Zw), B / 2, H - 150 * M, 40 * M, Zw < 25 ? FLinearColor(1, .15f, .1f) : FLinearColor(1, .8f, .3f), .5f);
	if (k.Drift) { const FLinearColor F[3] = { FLinearColor(.12f, .62f, 1), FLinearColor(1, .36f, .02f), FLinearColor(1, .06f, .62f) }; const float X = B / 2 - 150 * M, Y = H - 86 * M; Kasten(X - 6 * M, Y - 6 * M, 312 * M, 28 * M, FLinearColor(.01f, .01f, .04f, .7f)); for (int32 i = 0; i < 3; i++) { const double a = i ? K->Werte.Stufe[i - 1] : 0; Kasten(X + i * 101 * M, Y, 98 * M * FMath::Clamp((k.Ladung - a) / (K->Werte.Stufe[i] - a), 0., 1.), 16 * M, F[i]); } }
	if (k.Uhr < 0) { const int32 n = -k.Uhr / GK::HZ + (k.Uhr % GK::HZ ? 1 : 0); if (n <= 3) Text(FString::FromInt(n), B / 2, H * .24f, 190 * M * (1 + .25f * (float)FMath::Frac(-k.Uhr / 60.0)), FLinearColor(1, .8f, .25f), .5f); else { Text(TEXT("Reeperbahn bei Nacht"), B / 2, H * .2f, 72 * M, FLinearColor::White, .5f); Text(TEXT("Hamburg-Cup"), B / 2, H * .2f + 88 * M, 40 * M, FLinearColor(1, .45f, .75f), .5f); } }
	if (K->LosAnzeige > 0) Text(TEXT("Los!"), B / 2, H * .24f, 170 * M, FLinearColor(.45f, 1, .4f, FMath::Min(1.f, K->LosAnzeige * 3)), .5f); if (K->RundenAnzeige > 0) Text(TEXT("Rundenzeit ") + Zeit(k.Letzte), B / 2, H * .22f, 62 * M, FLinearColor(1, .85f, .35f, FMath::Min(1.f, K->RundenAnzeige * 2)), .5f);
	if (K->Rennzeit() < 9 && k.Uhr < 9 * GK::HZ) Text(TEXT("WASD oder Pfeile: fahren   Leertaste halten: driften   E: Item   R: zurück   Esc: Menü"), B / 2, H - 46 * M, 24 * M, FLinearColor(.85f, .87f, 1), .5f);
	BildZeit = FMath::Lerp(BildZeit <= 0 ? GetWorld()->GetDeltaSeconds() : BildZeit, GetWorld()->GetDeltaSeconds(), .05f); Text(FString::Printf(TEXT("%.0f FPS"), 1 / FMath::Max(.0005f, BildZeit)), 32 * M, 28 * M, 24 * M, FLinearColor(.75f, 1, .75f));
}
