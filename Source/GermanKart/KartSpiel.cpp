#include "KartSpiel.h"
#include "KartFigur.h"
#include "Strecken.h"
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
	// Tests: -GKStrecke=Name springt direkt auf eine Strecke, -GKCup=0 fährt einen ganzen Cup
	static bool bErst = true; const FString Hier = UGameplayStatics::GetCurrentLevelName(this);
	if (bErst)
	{
		bErst = false; FString O; int32 c = 0; const TCHAR* Z = FCommandLine::Get();
		if (FParse::Value(Z, TEXT("GKCup="), c)) { GK::Ablauf().CupStart(c); O = GK::Cups()[c].Orte[0].Name; } else if (FParse::Value(Z, TEXT("GKStrecke="), O) || FCString::Strifind(Z, TEXT("GKProbe")) || FCString::Strifind(Z, TEXT("GKAuswertung"))) GK::Ablauf().bTitel = false;
		for (int32 i = 0; i < GK::Cups().Num(); i++) for (int32 j = 0; j < GK::Cups()[i].Orte.Num(); j++) if (O == GK::Cups()[i].Orte[j].Name) { GK::Ablauf().Cup = i; GK::Ablauf().Lauf = j; }
		if (!O.IsEmpty() && O != Hier) { UGameplayStatics::OpenLevel(this, FName(*GK::Kartenpfad(O))); return; }
	}
	WahlCup = GK::Ablauf().Cup; WahlOrt = GK::Ablauf().bCup ? 0 : GK::Ablauf().Lauf; if (GK::Ablauf().bTitel) { bMenue = true; Zeige(ESeite::Titel); }
}
void AKartSteuerung::Uebernehmen() { UGameUserSettings* E = GEngine->GetGameUserSettings(); E->ApplySettings(false); E->SaveSettings(); GConfig->Flush(false, GGameUserSettingsIni); }
void AKartSteuerung::Zeige(ESeite S) { if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Werkstatt(S == ESeite::Werkstatt); Seite = S; Zeile = 0; }
TArray<AKartSteuerung::FZeile> AKartSteuerung::Zeilen() const
{
	static const TCHAR* GEGNER[] = { TEXT("Leicht"), TEXT("Mittel"), TEXT("Stark") }; const AKartFigur* Kf = Cast<AKartFigur>(GetPawn()); const FZeile Geg{ EPunkt::Gegner, TEXT("Gegner"), GEGNER[Kf ? Kf->Staerke : 1] }, Land{ EPunkt::WahlCup, TEXT("Cup"), GK::Cups()[WahlCup].Land };
	switch (Seite)
	{
	case ESeite::Titel: return { { EPunkt::Cup, TEXT("Cup fahren") }, { EPunkt::Einzeln, TEXT("Einzelrennen") }, { EPunkt::Werkstatt, TEXT("Werkstatt") }, { EPunkt::Einstellungen, TEXT("Einstellungen") }, { EPunkt::Beenden, TEXT("Spiel beenden") } };
	case ESeite::Werkstatt: { const GK::FStarter& I = GK::Ablauf().Ich; return { { EPunkt::Fahrer, TEXT("Fahrer"), GK::AlleFahrer()[I.Fahrer].Name }, { EPunkt::Kart, TEXT("Kart"), GK::AlleKarts()[I.Kart].Name }, { EPunkt::Reifen, TEXT("Reifen"), GK::AlleReifen()[I.Reifen].Name }, { EPunkt::Lack, TEXT("Lack"), GK::AlleLacke()[I.Lack] }, { EPunkt::Zurueck, TEXT("Fertig") } }; }
	case ESeite::Einzeln: return { Land, { EPunkt::WahlOrt, TEXT("Strecke"), GK::Cups()[WahlCup].Orte[WahlOrt].Titel }, Geg, { EPunkt::Los, TEXT("Losfahren") }, { EPunkt::Zurueck, TEXT("Zurück") } };
	case ESeite::Cup: return { Land, Geg, { EPunkt::Los, TEXT("Cup starten") }, { EPunkt::Zurueck, TEXT("Zurück") } };
	case ESeite::Pause: return { { EPunkt::Weiterfahren, TEXT("Weiterfahren") }, { EPunkt::Neustart, TEXT("Rennen neu starten") }, Geg, { EPunkt::Einstellungen, TEXT("Einstellungen") }, { EPunkt::Titel, TEXT("Zum Hauptmenü") }, { EPunkt::Beenden, TEXT("Spiel beenden") } };
	default: break;
	}
	const UGameUserSettings* E = GEngine->GetGameUserSettings(); const FIntPoint A = E->GetScreenResolution(); const int32 Q = E->GetOverallScalabilityLevel(), F = FMath::RoundToInt32(E->GetFrameRateLimit()); const EWindowMode::Type W = E->GetFullscreenMode(); const float S = E->GetResolutionScaleNormalized() * 100;
	return { { EPunkt::Grafik, TEXT("Grafik"), Q >= 0 && Q < 4 ? STUFEN[Q] : TEXT("Eigene") }, { EPunkt::Fenster, TEXT("Fenster"), W == EWindowMode::Fullscreen ? TEXT("Vollbild") : W == EWindowMode::WindowedFullscreen ? TEXT("Randlos") : TEXT("Fenster") }, { EPunkt::Aufloesung, TEXT("Auflösung"), FString::Printf(TEXT("%d x %d"), A.X, A.Y) }, { EPunkt::Schaerfe, TEXT("Renderschärfe"), S <= 0 ? FString(TEXT("Auto")) : FString::Printf(TEXT("%.0f%%"), S) }, { EPunkt::Fps, TEXT("FPS-Limit"), F <= 0 ? FString(TEXT("Aus")) : FString::FromInt(F) }, { EPunkt::VSync, TEXT("VSync"), E->IsVSyncEnabled() ? TEXT("An") : TEXT("Aus") }, { EPunkt::Lenkhilfe, TEXT("Lenkhilfe"), GK::Ablauf().bHilfe ? TEXT("An") : TEXT("Aus") }, { EPunkt::Zurueck, TEXT("Zurück") } };
}
void AKartSteuerung::Oeffnen(bool bAuf) { bMenue = bAuf; Zeige(ESeite::Pause); SetPause(bAuf); }
void AKartSteuerung::Zurueck() { if (Seite == ESeite::Einstellungen) Zeige(Vorige); else if (Seite == ESeite::Pause) Oeffnen(false); else Zeige(ESeite::Titel); }
// Erst "Lädt" zeichnen, dann wechseln
void AKartSteuerung::Wechsle(const FString& Ort) { Ziel = Ort; Laden = .12f; bMenue = false; SetPause(false); }
void AKartSteuerung::Nach()
{
	GK::FAblauf& A = GK::Ablauf(); AKartFigur* K = Cast<AKartFigur>(GetPawn()); if (!K) return; if (!A.bCup) { K->Neustart(); return; }
	if (!bStand) { A.Zaehlen(K->Rennen.Folge); bStand = true; if (!A.Weiter()) { const int32 P = A.Stand().Find(0) + 1; int32 Alt = 0; const FString S = FString::Printf(TEXT("Pokal_%s_%d"), GK::Cups()[A.Cup].Land, K->Staerke); GConfig->GetInt(*TEIL, *S, Alt, GGameUserSettingsIni); if (!Alt || P < Alt) { GConfig->SetInt(*TEIL, *S, P, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); } } return; }
	bStand = false; if (A.Weiter()) { A.Lauf++; A.bGezaehlt = false; Wechsle(GK::Cups()[A.Cup].Orte[A.Lauf].Name); } else { A.bTitel = true; A.bCup = false; Wechsle(GK::Cups()[A.Cup].Orte[A.Lauf].Name); }
}
void AKartSteuerung::Waehlen()
{
	const auto L = Zeilen(); if (!L.IsValidIndex(Zeile)) return; AKartFigur* K = Cast<AKartFigur>(GetPawn()); GK::FAblauf& A = GK::Ablauf();
	switch (L[Zeile].Punkt)
	{
	case EPunkt::Einzeln: Zeige(ESeite::Einzeln); break; case EPunkt::Cup: Zeige(ESeite::Cup); break; case EPunkt::Werkstatt: Zeige(ESeite::Werkstatt); break; case EPunkt::Einstellungen: Vorige = Seite; Zeige(ESeite::Einstellungen); break;
	case EPunkt::Beenden: UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); break; case EPunkt::Zurueck: Zurueck(); break; case EPunkt::Weiterfahren: Oeffnen(false); break;
	case EPunkt::Neustart: Oeffnen(false); if (K) K->Neustart(); break; case EPunkt::Titel: A.bTitel = true; A.bCup = false; Wechsle(K ? K->Ort : FString(TEXT("Reeperbahn"))); break;
	case EPunkt::Los: if (Seite == ESeite::Cup) A.CupStart(WahlCup); else A.Einzeln(WahlCup, WahlOrt); Wechsle(GK::Cups()[A.Cup].Orte[A.Lauf].Name); break;
	default: Aendern(1);
	}
}
void AKartSteuerung::Aendern(int32 R)
{
	UGameUserSettings* E = GEngine->GetGameUserSettings(); const auto Alle = Zeilen(); if (!Alle.IsValidIndex(Zeile)) return; const int32 C = GK::Cups().Num();
	switch (Alle[Zeile].Punkt)
	{
	case EPunkt::WahlCup: WahlCup = (WahlCup + R + C) % C; WahlOrt = 0; return; case EPunkt::WahlOrt: { const int32 n = GK::Cups()[WahlCup].Orte.Num(); WahlOrt = (WahlOrt + R + n) % n; return; }
	case EPunkt::Gegner: if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) { K->Staerke = (K->Staerke + R + 3) % 3; K->Rennen.Staerke = K->Staerke; GConfig->SetInt(*TEIL, TEXT("Gegner"), K->Staerke, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); } return;
	case EPunkt::Fahrer: case EPunkt::Kart: case EPunkt::Reifen: case EPunkt::Lack:
	{
		GK::FStarter& I = GK::Ablauf().Ich; const EPunkt P = Alle[Zeile].Punkt; int32& w = P == EPunkt::Fahrer ? I.Fahrer : P == EPunkt::Kart ? I.Kart : P == EPunkt::Reifen ? I.Reifen : I.Lack; const int32 n = P == EPunkt::Fahrer ? GK::AlleFahrer().Num() : P == EPunkt::Kart ? GK::AlleKarts().Num() : P == EPunkt::Reifen ? GK::AlleReifen().Num() : GK::AlleLacke().Num();
		w = (w + R + n) % n; GK::Ablauf().Merken(); if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Ankleiden(); return;
	}
	case EPunkt::Lenkhilfe: GK::Ablauf().bHilfe = !GK::Ablauf().bHilfe; GK::Ablauf().Merken(); if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Rennen.K[0].Hilfe = GK::Ablauf().bHilfe && !K->bVorfuehrung; return;
	case EPunkt::Grafik: E->SetOverallScalabilityLevel(((FMath::Clamp(E->GetOverallScalabilityLevel(), 0, 3) + R) % 4 + 4) % 4); break;
	case EPunkt::Fenster: { const EWindowMode::Type L[] = { EWindowMode::Fullscreen, EWindowMode::WindowedFullscreen, EWindowMode::Windowed }; int32 i = 0; while (i < 2 && L[i] != E->GetFullscreenMode()) i++; i = (i + R + 3) % 3; E->SetFullscreenMode(L[i]); if (i == 1) E->SetScreenResolution(E->GetDesktopResolution()); else if (i == 2) E->SetScreenResolution(E->GetDesktopResolution() * 3 / 4); break; }
	case EPunkt::Aufloesung: { TArray<FIntPoint> L; UKismetSystemLibrary::GetSupportedFullscreenResolutions(L); if (!L.Num()) return; int32 i = L.IndexOfByKey(E->GetScreenResolution()); i = i == INDEX_NONE ? L.Num() - 1 : (i + R + L.Num()) % L.Num(); if (E->GetFullscreenMode() == EWindowMode::WindowedFullscreen) E->SetFullscreenMode(EWindowMode::Fullscreen); E->SetScreenResolution(L[i]); break; }
	case EPunkt::Schaerfe: { const int32 S = FMath::RoundToInt32(E->GetResolutionScaleNormalized() * 10); E->SetResolutionScaleValueEx(10.f * FMath::Clamp(S + R, 5, 10)); break; }
	case EPunkt::Fps: { int32 i = 0; const int32 F = FMath::RoundToInt32(E->GetFrameRateLimit()), n = UE_ARRAY_COUNT(GRENZEN); while (i < n - 1 && GRENZEN[i] != F) i++; E->SetFrameRateLimit(GRENZEN[(i + R + n) % n]); break; }
	case EPunkt::VSync: E->SetVSyncEnabled(!E->IsVSyncEnabled()); break; default: return;
	}
	Uebernehmen();
}
void AKartSteuerung::PlayerTick(float Dt)
{
	Super::PlayerTick(Dt); if (Laden > 0) { Laden -= FMath::Min(Dt, .04f); if (Laden <= 0) { Laden = -1; UGameplayStatics::OpenLevel(this, FName(*GK::Kartenpfad(Ziel))); } return; } if (Laden < 0) return;
	if (Probe == 0) { Probe = FParse::Param(FCommandLine::Get(), TEXT("GKMenue")) ? 1 : -1; int32 g; if (FParse::Value(FCommandLine::Get(), TEXT("GKGrafik="), g)) GEngine->GetGameUserSettings()->SetOverallScalabilityLevel(g), GEngine->GetGameUserSettings()->ApplyNonResolutionSettings(); }
	auto Tippe = [&](FKey k) { InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Pressed, 1.f)); InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Released, 0.f)); }; auto Foto = [](const TCHAR* N) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrt%s.png"), N), true, false); };
	// Test: klickt sich mit echten Tasten durch alle Seiten und startet zuletzt ein Rennen auf einer anderen Strecke
	static int32 Schon = 0; if (Probe > 0)
	{
		Probe++; const int32 p = Probe; if (Schon) { if (p == 300) Foto(TEXT("M6")); if (p == 330) Tippe(EKeys::Escape); if (p == 360) Foto(TEXT("M7")); if (p == 400) FPlatformMisc::RequestExit(false); }
		else { if (p == 100 || p == 106) Tippe(EKeys::Down); if (p == 112) Tippe(EKeys::Enter); if (p == 120 || p == 134 || p == 140) Tippe(EKeys::Right); if (p == 127) Tippe(EKeys::Down); if (p == 180) Foto(TEXT("M0")); if (p == 190) Tippe(EKeys::Escape); if (p == 200) Foto(TEXT("M1")); if (p == 230) Tippe(EKeys::Enter); if (p == 240) Tippe(EKeys::Right); if (p == 270) Foto(TEXT("M2")); if (p == 300) Tippe(EKeys::Escape); if (p == 306 || p == 310 || p == 316) Tippe(EKeys::Down); if (p == 320) Tippe(EKeys::Enter); if (p == 350) Foto(TEXT("M3")); if (p == 380) Tippe(EKeys::Escape); if (p == 390) Tippe(EKeys::Down); if (p == 400) Tippe(EKeys::Enter); if (p == 410) Tippe(EKeys::Right); if (p == 416) Tippe(EKeys::Down); if (p == 422) Tippe(EKeys::Right); if (p == 450) Foto(TEXT("M4")); if (p == 480 || p == 486) Tippe(EKeys::Down); if (p == 500) { Schon = 1; Tippe(EKeys::Enter); } }
		static const bool bWerk = FParse::Param(FCommandLine::Get(), TEXT("GKWerkstatt")); if (bWerk && p < 2000) { Probe = p < 1000 ? 1000 : Probe; const int32 q = Probe - 1000, w = q / 100; if (q == 150) { bMenue = true; Zeige(ESeite::Werkstatt); } if (w >= 2 && w < 10 && q % 100 == 0) { GK::FStarter& I = GK::Ablauf().Ich; const int32 v = w - 2; I = { (v * 5 + 1) % 24, (v * 7 + 2) % 24, v % 6, v % 6 }; Zeile = v % 4; if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Ankleiden(); } if (w >= 2 && w < 10 && q % 100 == 80) Foto(*FString::Printf(TEXT("W%d"), w - 2)); if (q > 990) FPlatformMisc::RequestExit(false); return; }
	}
	auto N = [&](std::initializer_list<FKey> L) { for (const FKey& k : L) if (WasInputKeyJustPressed(k)) return true; return false; };
	if (!bMenue)
	{
		if (N({ EKeys::Escape, EKeys::P, EKeys::Gamepad_Special_Right })) { Oeffnen(true); return; } AKartFigur* K = Cast<AKartFigur>(GetPawn()); static const bool bAuto = FCString::Strifind(FCommandLine::Get(), TEXT("GKCup=")) != nullptr; static float Warte = 0;
		if (K && K->ZielZeit > 2 && bAuto && (Warte += Dt) > 5) { Warte = 0; Foto(*FString::Printf(TEXT("C%d%d"), GK::Ablauf().Lauf, bStand)); Nach(); } else if (N({ EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom }) && K && K->ZielZeit > 2) Nach(); return;
	}
	if (N({ EKeys::Escape, EKeys::Gamepad_FaceButton_Right }) || (Seite == ESeite::Pause && N({ EKeys::P, EKeys::Gamepad_Special_Right }))) { Zurueck(); return; }
	const int32 Z = Zeilen().Num(); if (N({ EKeys::Up, EKeys::W, EKeys::Gamepad_DPad_Up, EKeys::Gamepad_LeftStick_Up })) Zeile = (Zeile + Z - 1) % Z; if (N({ EKeys::Down, EKeys::S, EKeys::Gamepad_DPad_Down, EKeys::Gamepad_LeftStick_Down })) Zeile = (Zeile + 1) % Z;
	if (N({ EKeys::Left, EKeys::A, EKeys::Gamepad_DPad_Left, EKeys::Gamepad_LeftStick_Left })) Aendern(-1); if (N({ EKeys::Right, EKeys::D, EKeys::Gamepad_DPad_Right, EKeys::Gamepad_LeftStick_Right })) Aendern(1); if (N({ EKeys::Enter, EKeys::SpaceBar, EKeys::Gamepad_FaceButton_Bottom })) Waehlen();
}

AKartAnzeige::AKartAnzeige() { static ConstructorHelpers::FObjectFinder<UTexture2D> f(TEXT("/Game/Anzeige/T_Schrift")); Schrift = f.Object; for (int32 i : { 1, 2, 4, 5, 6, 7, 8, 11 }) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Item_%d"), i))) Items.Add(i, t); for (const GK::FCup& c : GK::Cups()) for (const GK::FOrt& o : c.Orte) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Vorschau_%s"), o.Name), nullptr, LOAD_NoWarn | LOAD_Quiet)) Vorschau.Add(o.Name, t); PrimaryActorTick.bTickEvenWhenPaused = true; }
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
void AKartAnzeige::Bild(const FString& Ort, float X, float Y, float B, float H, bool An)
{
	Kasten(X - 5 * M, Y - 5 * M, B + 10 * M, H + 10 * M, An ? FLinearColor(1, .45f, .02f, .95f) : FLinearColor(.01f, .01f, .04f, .8f)); if (const TObjectPtr<UTexture2D>* t = Vorschau.Find(Ort)) { FCanvasTileItem T(FVector2D(X, Y), (*t)->GetResource(), FVector2D(B, H), FLinearColor::White); T.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(T); } else Kasten(X, Y, B, H, FLinearColor(.03f, .03f, .1f));
}
void AKartAnzeige::Menue(const AKartSteuerung& S)
{
	using ES = AKartSteuerung::ESeite; if (S.Seite == ES::Werkstatt) { Werkstatt(S); return; } const float B = Canvas->ClipX, H = Canvas->ClipY; const bool Wahl = S.Seite == ES::Einzeln || S.Seite == ES::Cup; Kasten(0, 0, B, H, FLinearColor(.005f, .003f, .02f, S.Seite == ES::Titel ? .30f : .62f)); Text(TEXT("GermanKart"), B / 2, H * (Wahl ? .045f : .1f), (S.Seite == ES::Titel ? 120 : 84) * M, FLinearColor::White, .5f); const auto L = S.Zeilen(); float Y = H * (S.Seite == ES::Titel ? .34f : .24f);
	if (Wahl)
	{
		const GK::FCup& C = GK::Cups()[S.WahlCup]; const float b = 520 * M, h = b * 9 / 16, X0 = B / 2 - 1.5f * b - 40 * M; Y = H * .17f;
		for (int32 i = 0; i < C.Orte.Num(); i++) { const float X = X0 + i * (b + 40 * M); Bild(C.Orte[i].Name, X, Y, b, h, S.Seite == ES::Cup || i == S.WahlOrt); Text(C.Orte[i].Titel, X + b / 2, Y + h + 16 * M, 27 * M, S.Seite == ES::Cup || i == S.WahlOrt ? FLinearColor::White : FLinearColor(.6f, .62f, .75f), .5f); }
		Y += h + 90 * M; if (S.Seite == ES::Cup) { int32 P = 0; const AKartFigur* K = Cast<AKartFigur>(S.GetPawn()); GConfig->GetInt(*TEIL, *FString::Printf(TEXT("Pokal_%s_%d"), C.Land, K ? K->Staerke : 1), P, GGameUserSettingsIni); Text(P ? FString::Printf(TEXT("Dein bester Platz: %d."), P) : FString(TEXT("Noch nicht gefahren")), B / 2, Y, 30 * M, P == 1 ? FLinearColor(1, .82f, .2f) : FLinearColor(.8f, .82f, 1), .5f); Y += 62 * M; }
	}
	for (int32 i = 0; i < L.Num(); i++) { const bool An = i == S.Zeile; if (An) Kasten(B / 2 - 560 * M, Y - 12 * M, 1120 * M, 64 * M, FLinearColor(1, .32f, .02f, .85f)); if (L[i].Wert.IsEmpty()) Text(L[i].Name, B / 2, Y, 40 * M, FLinearColor::White, .5f); else { Text(L[i].Name, B / 2 - 520 * M, Y, 40 * M); Text(TEXT("< ") + L[i].Wert + TEXT(" >"), B / 2 + 520 * M, Y, 40 * M, FLinearColor::White, 1); } Y += 72 * M; }
	Text(TEXT("Pfeiltasten: auswählen und ändern   Enter: OK   Esc: zurück"), B / 2, H * .945f, 26 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Werkstatt(const AKartSteuerung& S)
{
	const float H = Canvas->ClipY, X = 70 * M, W = 860 * M; const GK::FStarter& I = GK::Ablauf().Ich; const auto L = S.Zeilen(); Kasten(0, 0, W + 2 * X, H, FLinearColor(.005f, .003f, .02f, .66f)); Text(TEXT("Werkstatt"), X, H * .08f, 84 * M); float Y = H * .24f;
	for (int32 i = 0; i < L.Num(); i++) { if (i == S.Zeile) Kasten(X - 20 * M, Y - 12 * M, W + 40 * M, 64 * M, FLinearColor(1, .32f, .02f, .85f)); if (L[i].Wert.IsEmpty()) Text(L[i].Name, X, Y, 40 * M); else { Text(L[i].Name, X, Y, 40 * M); Text(TEXT("< ") + L[i].Wert + TEXT(" >"), X + W, Y, 40 * M, FLinearColor::White, 1); } Y += 72 * M; }
	const FString Info[4] = { FString(GK::AlleFahrer()[I.Fahrer].Beruf) + TEXT(". Alle Fahrer sind gleich gut."), GK::AlleKarts()[I.Kart].Info, GK::AlleReifen()[I.Reifen].Info, TEXT("Reine Optik, alle fahren gleich gut.") }; Y += 14 * M; Text(S.Zeile < 4 ? Info[S.Zeile] : FString(TEXT("Zurück zum Hauptmenü")), X, Y, 30 * M, FLinearColor(1, .85f, .4f)); Y += 78 * M;
	static const TCHAR* WERT[4] = { TEXT("Tempo"), TEXT("Beschleunigung"), TEXT("Lenkung"), TEXT("Gewicht") }; for (int32 i = 0; i < 4; i++) { const float BX = X + 330 * M, BW = W - 330 * M; Text(WERT[i], X, Y, 30 * M, FLinearColor(.85f, .87f, 1)); Kasten(BX, Y + 6 * M, BW, 22 * M, FLinearColor(.05f, .05f, .14f, .9f)); Kasten(BX, Y + 6 * M, BW * FMath::Clamp(.5f + I.Wert(i) * .16f, .02f, 1.f), 22 * M, FLinearColor(1, .5f, .04f)); Kasten(BX + BW / 2 - M, Y + 2 * M, 2 * M, 30 * M, FLinearColor(1, 1, 1, .5f)); Y += 52 * M; }
	Text(TEXT("Pfeiltasten: auswählen und ändern   Esc: fertig"), X, H * .945f, 26 * M, FLinearColor(.8f, .82f, 1));
}
void AKartAnzeige::Stand()
{
	const GK::FAblauf& A = GK::Ablauf(); const TArray<int32> L = A.Stand(); const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2 - 430 * M; const int32 P = L.Find(0) + 1; Kasten(X - 40 * M, H * .05f, 940 * M, H * .9f, FLinearColor(.01f, .006f, .035f, .84f));
	Text(FString::Printf(TEXT("%s-Cup"), GK::Cups()[A.Cup].Land), B / 2, H * .075f, 52 * M, FLinearColor(1, .45f, .75f), .5f); Text(A.Weiter() ? FString::Printf(TEXT("Stand nach Rennen %d von 3"), A.Lauf + 1) : P == 1 ? FString(TEXT("Cup gewonnen!")) : FString::Printf(TEXT("Cup beendet: %d. Platz"), P), B / 2, H * .14f, 40 * M, FLinearColor(1, .82f, .2f), .5f); float Y = H * .215f;
	for (int32 i = 0; i < L.Num(); i++) { if (!L[i]) Kasten(X - 16 * M, Y - 8 * M, 892 * M, 50 * M, FLinearColor(1, .32f, .02f, .85f)); Text(FString::Printf(TEXT("%d."), i + 1), X + 60 * M, Y, 34 * M, FLinearColor::White, 1); Text(GK::AlleFahrer()[A.Wer[L[i]].Fahrer].Name, X + 100 * M, Y, 34 * M); Text(FString::Printf(TEXT("%d Punkte"), A.Punkte[L[i]]), X + 850 * M, Y, 34 * M, FLinearColor::White, 1); Y += 54 * M; }
	Text(A.Weiter() ? FString::Printf(TEXT("Enter: weiter zu %s"), GK::Cups()[A.Cup].Orte[A.Lauf + 1].Titel) : FString(TEXT("Enter: zum Hauptmenü")), B / 2, H * .89f, 30 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Tabelle(const AKartFigur& K)
{
	const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2 - 430 * M; Kasten(X - 40 * M, H * .07f, 940 * M, H * .86f, FLinearColor(.01f, .006f, .035f, .8f)); Text(K.Kart.Platz == 1 ? FString(TEXT("Sieg!")) : FString::Printf(TEXT("%d. Platz"), K.Kart.Platz), B / 2, H * .1f, 72 * M, FLinearColor(1, .82f, .2f), .5f); float Y = H * .21f;
	for (int32 i = 0; i < K.Rennen.Folge.Num(); i++) { const int32 n = K.Rennen.Folge[i]; if (!n) Kasten(X - 16 * M, Y - 8 * M, 892 * M, 50 * M, FLinearColor(1, .32f, .02f, .85f)); Text(FString::Printf(TEXT("%d."), i + 1), X + 60 * M, Y, 34 * M, FLinearColor::White, 1); Text(K.Rennen.Name(n), X + 100 * M, Y, 34 * M); Text(K.Rennen.K[n].Fertig > 0 ? Zeit(K.Rennen.K[n].Fertig) : FString(TEXT("fährt noch")), X + (GK::Ablauf().bCup ? 740 : 850) * M, Y, 34 * M, FLinearColor::White, 1); if (GK::Ablauf().bCup) Text(FString::Printf(TEXT("+%d"), GK::PunkteFuer(i + 1)), X + 850 * M, Y, 34 * M, FLinearColor(1, .82f, .2f), 1); Y += 54 * M; }
	Text(GK::Ablauf().bCup ? TEXT("Enter: Gesamtstand   Esc: Menü") : TEXT("Enter: nochmal fahren   Esc: Menü"), B / 2, H * .87f, 30 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::DrawHUD()
{
	Super::DrawHUD(); const AKartFigur* K = Cast<AKartFigur>(GetOwningPawn()); if (!Canvas || !K || !K->bBereit) return; M = Canvas->ClipY / 1080; const float B = Canvas->ClipX, H = Canvas->ClipY; const GK::FKart& k = K->Kart; const AKartSteuerung* S = Cast<AKartSteuerung>(GetOwningPlayerController()); static const bool bOhne = FParse::Param(FCommandLine::Get(), TEXT("GKOhneAnzeige")); if (bOhne) return; // für die Vorschaubilder
	if (S && S->Laden != 0) { Kasten(0, 0, B, H, FLinearColor(.01f, .006f, .035f)); Text(TEXT("Lädt ..."), B / 2, H * .46f, 64 * M, FLinearColor::White, .5f); return; }
	if (S && S->bMenue) { Menue(*S); return; } if (K->bVorfuehrung) return;
	if (k.Fertig > 0 && K->ZielZeit > 2.2f) { if (S && S->bStand) Stand(); else Tabelle(*K); return; }
	Text(FString::Printf(TEXT("Runde %d/%d"), FMath::Clamp(k.Runde + 1, 1, GK::RUNDEN), GK::RUNDEN), B - 48 * M, 40 * M, 58 * M, FLinearColor::White, 1); Text(Zeit(k.Fertig > 0 ? k.Fertig : K->Rennzeit()), B - 48 * M, 112 * M, 38 * M, FLinearColor::White, 1); if (k.Beste > 0) Text(TEXT("Beste ") + Zeit(k.Beste), B - 48 * M, 162 * M, 28 * M, FLinearColor(1, .8f, .3f), 1);
	Text(FString::Printf(TEXT("%.0f"), FMath::Abs(k.v) * 3.6), B - 158 * M, H - 122 * M, 76 * M, k.Schub > 0 ? FLinearColor(1, .5f, .08f) : FLinearColor::White, 1); Text(TEXT("km/h"), B - 48 * M, H - 88 * M, 36 * M, FLinearColor::White, 1); Karte(*K);
	const FLinearColor PF = k.Platz == 1 ? FLinearColor(1, .8f, .1f) : k.Platz == 2 ? FLinearColor(.8f, .88f, 1) : k.Platz == 3 ? FLinearColor(1, .5f, .2f) : FLinearColor::White; Text(FString::Printf(TEXT("%d."), k.Platz), 48 * M, H - 190 * M, 150 * M * (1 + .25f * FMath::Clamp(K->PlatzAnzeige / .6f, 0.f, 1.f)), PF);
	if (k.Item || k.Los > 0) { static const int32 Da[] = { 1, 2, 4, 5, 6, 7, 8, 11 }; const int32 I = k.Item ? k.Item : Da[(int32)(k.Los * 14) % 8]; const float G = 168 * M, X = 48 * M, Y = 72 * M; Kasten(X - 5 * M, Y - 5 * M, G + 10 * M, G + 10 * M, FLinearColor(1, .45f, .02f, .9f)); Kasten(X, Y, G, G, FLinearColor(.02f, .015f, .07f, .82f)); if (const TObjectPtr<UTexture2D>* t = Items.Find(I)) { FCanvasTileItem T(FVector2D(X + 6 * M, Y + 6 * M), (*t)->GetResource(), FVector2D(G - 12 * M, G - 12 * M), k.Item ? FLinearColor::White : FLinearColor(1, 1, 1, .7f)); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T); } if (k.ItemN > 1) Text(FString::Printf(TEXT("%dx"), k.ItemN), X + G - 8 * M, Y + G - 54 * M, 44 * M, FLinearColor::White, 1); if (k.Item) Text(GK::ItemName(k.Item), X, Y + G + 18 * M, 28 * M); }
	if (K->RufZeit > 0) Text(K->Ruf, B / 2, H * .3f, 90 * M, FLinearColor(1, .85f, .3f, FMath::Min(1.f, K->RufZeit * 3)), .5f); if (const double Zw = K->Rennen.Verfolger(0); Zw > 0) Text(FString::Printf(TEXT("Gartenzwerg hinter dir: %.0f m"), Zw), B / 2, H - 150 * M, 40 * M, Zw < 25 ? FLinearColor(1, .15f, .1f) : FLinearColor(1, .8f, .3f), .5f);
	if (k.Drift) { const FLinearColor F[3] = { FLinearColor(.12f, .62f, 1), FLinearColor(1, .36f, .02f), FLinearColor(1, .06f, .62f) }; const float X = B / 2 - 150 * M, Y = H - 86 * M; Kasten(X - 6 * M, Y - 6 * M, 312 * M, 28 * M, FLinearColor(.01f, .01f, .04f, .7f)); for (int32 i = 0; i < 3; i++) { const double a = i ? K->Werte.Stufe[i - 1] : 0; Kasten(X + i * 101 * M, Y, 98 * M * FMath::Clamp((k.Ladung - a) / (K->Werte.Stufe[i] - a), 0., 1.), 16 * M, F[i]); } }
	if (k.Uhr < 0) { const int32 n = -k.Uhr / GK::HZ + (k.Uhr % GK::HZ ? 1 : 0); if (n <= 3) Text(FString::FromInt(n), B / 2, H * .24f, 190 * M * (1 + .25f * (float)FMath::Frac(-k.Uhr / 60.0)), FLinearColor(1, .8f, .25f), .5f); else { Text(K->Strecke.Titel, B / 2, H * .2f, 72 * M, FLinearColor::White, .5f); Text(GK::Ablauf().bCup ? FString::Printf(TEXT("%s-Cup, Rennen %d von 3"), *K->Strecke.Land, GK::Ablauf().Lauf + 1) : K->Strecke.Land, B / 2, H * .2f + 88 * M, 40 * M, FLinearColor(1, .45f, .75f), .5f); } }
	if (K->LosAnzeige > 0) Text(TEXT("Los!"), B / 2, H * .24f, 170 * M, FLinearColor(.45f, 1, .4f, FMath::Min(1.f, K->LosAnzeige * 3)), .5f); if (K->RundenAnzeige > 0) Text(TEXT("Rundenzeit ") + Zeit(k.Letzte), B / 2, H * .22f, 62 * M, FLinearColor(1, .85f, .35f, FMath::Min(1.f, K->RundenAnzeige * 2)), .5f);
	if (k.Uhr < 0 && !K->Strecke.Hinweis.IsEmpty()) Text(K->Strecke.Hinweis, B / 2, H - 88 * M, 23 * M, FLinearColor(1, .88f, .5f), .5f); if (K->Rennzeit() < 9 && k.Uhr < 9 * GK::HZ) Text(TEXT("WASD oder Pfeile: fahren   Leertaste halten: driften   E: Item   R: zurück   Esc: Menü"), B / 2, H - 46 * M, 24 * M, FLinearColor(.85f, .87f, 1), .5f);
	BildZeit = FMath::Lerp(BildZeit <= 0 ? GetWorld()->GetDeltaSeconds() : BildZeit, GetWorld()->GetDeltaSeconds(), .05f); Text(FString::Printf(TEXT("%.0f FPS"), 1 / FMath::Max(.0005f, BildZeit)), 32 * M, 28 * M, 24 * M, FLinearColor(.75f, 1, .75f));
}
