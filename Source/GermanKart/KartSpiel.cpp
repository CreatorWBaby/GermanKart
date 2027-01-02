#include "KartSpiel.h"
#include "Scalability.h"
#include "GeneralProjectSettings.h"
#include "Erfolge.h"
#include "KartFigur.h"
#include "Konto.h"
#include "Online.h"
#include "Epos.h"
#include "HAL/PlatformTime.h"
#include "Sound/SoundBase.h"
#include "Sprache.h"
#include "RenderUtils.h"
#include "Strecken.h"
#include "CanvasItem.h"
#include "Dom/JsonObject.h"
#include "Engine/Canvas.h"
#include "Framework/Application/SlateApplication.h"
#include "Engine/Engine.h"
#include "Engine/Texture2D.h"
#include "GameFramework/GameUserSettings.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "Kismet/KismetRenderingLibrary.h"
#include "Engine/TextureRenderTarget2D.h"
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
#include "ContentStreaming.h"
#if GK_DLSS // nur mit den Erweiterungen von NVIDIA und AMD im Ordner Plugins, siehe GermanKart.Build.cs
#include "DLSSLibrary.h"
#include "StreamlineLibraryDLSSG.h"
#endif
#include "AudioMixerBlueprintLibrary.h"
#include "PipelineStateCache.h"
#include "Performance/LatencyMarkerModule.h"
#include "Performance/MaxTickRateHandlerModule.h"

// Steuerung in einer Zeile, beim Rennstart und im Pausenmenü
static const TCHAR* Steuerhilfe(bool bPad) { return bPad ? TEXT("RT: Gas   LT: Bremse   RB halten: driften   X: Item   Y halten: nach hinten schauen   Menütaste: Pause") : TEXT("WASD oder Pfeile: fahren   Leertaste halten: driften   E: Item   Q halten: nach hinten schauen   R: zurück   Esc: Menü"); }

static const int32 GRENZEN[] = { 60, 90, 120, 144, 165, 200, 240, 400 };
static const TCHAR* STUFEN[] = { TEXT("Niedrig"), TEXT("Mittel"), TEXT("Hoch"), TEXT("Ultra") };
static const FString TEIL = TEXT("GermanKart"); // Abschnitt der Spielstände, bleibt auch bei einem neuen Spielnamen
static const TCHAR* REGEL[] = { TEXT("Rennen"), TEXT("K.-o.-Rennen"), TEXT("Team-Rennen"), TEXT("Arena-Kampf"), TEXT("Zeitrennen") }; static const TCHAR* SERIE[] = { TEXT("Länder-Cup"), TEXT("Deutschland-Tour"), TEXT("Grand-World-Cup") }; static const TCHAR* GEGEN[] = { TEXT("1 gegen 1"), TEXT("2 gegen 2"), TEXT("3 gegen 3"), TEXT("4 gegen 4"), TEXT("5 gegen 5"), TEXT("6 gegen 6") }; static const TCHAR* TEAMS[] = { TEXT("Nord"), TEXT("Süd") };
static const FLinearColor TEAMFARBE[] = { FLinearColor(.05f, .35f, 1), FLinearColor(1, .32f, .03f) };
static FString Herzen(int32 n) { return n == 1 ? FString(TEXT("1 Herz")) : FString::Printf(TEXT("%d Herzen"), n); }

AKartSpielModus::AKartSpielModus() { DefaultPawnClass = AKartFigur::StaticClass(); HUDClass = AKartAnzeige::StaticClass(); PlayerControllerClass = AKartSteuerung::StaticClass(); }

// Niedrige Latenz (NVIDIA Reflex): Das Spiel wartet vor dem Abfragen der Eingabe statt danach, so liegen keine fertigen Bilder auf Halde. Nur auf NVIDIA-Karten
static IMaxTickRateHandlerModule* Reflex() { TArray<IMaxTickRateHandlerModule*> L = IModularFeatures::Get().GetModularFeatureImplementations<IMaxTickRateHandlerModule>(IMaxTickRateHandlerModule::GetModularFeatureName()); for (IMaxTickRateHandlerModule* m : L) if (m && m->GetAvailable()) return m; return nullptr; }
static int32 Wahlwert(const TCHAR* N, int32 w) { FParse::Value(FCommandLine::Get(), N, w); return w; } // Test: -GKHoch= -GKStufe= -GKZwischen=
#if GK_DLSS
static bool DlssDa() { static bool b = false; if (!b) b = UDLSSLibrary::IsDLSSSupported(); return b; } // nur ein Ja merken: beim ersten Aufruf ist die Erweiterung noch nicht geladen
static bool BilderDa() { static bool b = false; if (!b) b = UStreamlineLibraryDLSSG::IsDLSSGSupported(); return b; } // nur ein Ja merken: beim ersten Aufruf ist die Erweiterung noch nicht geladen
static void BilderSetzen(bool An) { const EStreamlineDLSSGMode m = An ? EStreamlineDLSSGMode::On2X : EStreamlineDLSSGMode::Off; if (BilderDa() && UStreamlineLibraryDLSSG::GetDLSSGMode() != m) UStreamlineLibraryDLSSG::SetDLSSGMode(m); }
#else
static bool DlssDa() { return false; } static bool BilderDa() { return false; } static void BilderSetzen(bool) {}
#endif
static IConsoleVariable* Regler(const TCHAR* n) { return IConsoleManager::Get().FindConsoleVariable(n); }
static bool FsrFenster() { static const bool b = Regler(TEXT("r.FidelityFX.FI.OverrideSwapChainDX12")) && Regler(TEXT("r.FidelityFX.FI.OverrideSwapChainDX12"))->GetInt() != 0; return b; } // wird nur beim Start festgelegt
static int32 Hochart() { const int32 n = Wahlwert(TEXT("GKHoch="), GK::Ablauf().Hoch); return n == 1 && !DlssDa() || n == 2 && !GK_HOCH ? 0 : n; }
static int32 Bildart() { const int32 n = GK_HOCH ? Wahlwert(TEXT("GKZwischen="), GK::Ablauf().Zwischen) : 0; return n == 1 && !GK_DLSS ? 0 : n; }
// Hochskalierung und Zwischenbilder anwenden. FSR-Zwischenbilder brauchen ein eigenes Fenster, deshalb gilt der Wechsel dorthin und zurück erst nach einem Neustart
static void Hochskalieren()
{
	if (!GK_HOCH) { float P = GK::Ablauf().Aufloesung3D; FParse::Value(FCommandLine::Get(), TEXT("GKSchaerfe="), P); if (IConsoleVariable* c = Regler(TEXT("r.ScreenPercentage")); c && c->GetFloat() != P) c->Set(P, ECVF_SetByCode); return; }
	static const bool bFrei = [] { GConfig->Detach(GEngineIni); return true; }(); // sonst löscht die Engine die Startdatei aus FensterMerken beim Beenden
	auto Setz = [](const TCHAR* n, float v) { if (IConsoleVariable* c = Regler(n); c && c->GetFloat() != v) c->Set(v, ECVF_SetByCode); }; const int32 h = Hochart(), s = FMath::Clamp(Wahlwert(TEXT("GKStufe="), GK::Ablauf().HochStufe), 0, 2), z = Bildart(); static const float PROZENT[] = { 66.7f, 58.8f, 50 };
	Setz(TEXT("r.NGX.DLSS.Enable"), h == 1); Setz(TEXT("r.FidelityFX.FSR.Enabled"), h == 2); Setz(TEXT("r.NIS.Enable"), 0); Setz(TEXT("r.FidelityFX.FSR.QualityMode"), s + 1); float P = GK::Ablauf().Aufloesung3D; FParse::Value(FCommandLine::Get(), TEXT("GKSchaerfe="), P); Setz(TEXT("r.ScreenPercentage"), h ? PROZENT[s] : P);
	Setz(TEXT("r.FidelityFX.FI.Enabled"), z == 2 && FsrFenster()); BilderSetzen(z == 1 && !FsrFenster());
}
// Das fertige Programm sichert fremde Startwerte nicht selbst, deshalb als eigene kleine Datei. Fremde Dateien bleiben unangetastet
static void FensterMerken() { const FString Ort = FPaths::ConvertRelativePathToFull(FPaths::GeneratedConfigDir() / TEXT("Windows/Engine.ini")); static const TCHAR* Kopf = TEXT("; SpazzerX Zwischenbilder"); FString Alt; if (FFileHelper::LoadFileToString(Alt, *Ort) && !Alt.StartsWith(Kopf)) return; if (GK::Ablauf().Zwischen == 2) FFileHelper::SaveStringToFile(FString(Kopf) + TEXT("\r\n[SystemSettings]\r\nr.FidelityFX.FI.OverrideSwapChainDX12=1\r\nr.Streamline.InitializePlugin=0\r\n"), *Ort); else IFileManager::Get().Delete(*Ort, false, true, true); }
static void Latenzmodus()
{
	if (IConsoleVariable* c = Regler(TEXT("t.Streamline.Reflex.HandleMaxTickRate")); c && c->GetBool()) c->Set(false, ECVF_SetByCode); // die Erweiterung von NVIDIA hält das FPS-Limit nur ungefähr ein, die Engine genau
	int32 n = GK::Ablauf().Latenz; FParse::Value(FCommandLine::Get(), TEXT("GKLatenz="), n); if (Bildart() == 1) n = FMath::Max(n, 1); // Zwischenbilder von NVIDIA brauchen die niedrige Latenz
	if (IMaxTickRateHandlerModule* m = Reflex()) { m->SetFlags(n >= 2 ? 3 : n); m->SetEnabled(n > 0); }
	for (ILatencyMarkerModule* m : IModularFeatures::Get().GetModularFeatureImplementations<ILatencyMarkerModule>(ILatencyMarkerModule::GetModularFeatureName())) if (m && m->GetAvailable()) m->SetEnabled(true);
}
// Schärfe: Ultra rechnet bis 1440p mit 85 %, den Rest ergänzt die Kantenglättung; 4K wird stärker hochgerechnet. Volle Größe kostet viele Bilder und ist kaum zu sehen
static void Schaerfen()
{
	const int32 Q = Scalability::GetQualityLevels().AntiAliasingQuality; const float H = FMath::Max(480, GSystemResolution.ResY); auto Setz = [](const TCHAR* n, float v) { if (IConsoleVariable* c = IConsoleManager::Get().FindConsoleVariable(n)) c->Set(v, ECVF_SetByGameOverride); };
	Hochskalieren();
	Setz(TEXT("r.ScreenPercentage.Default"), Q >= 3 ? FMath::Clamp(144000 / H, 67.f, 85.f) : Q == 2 ? FMath::Clamp(108000 / H, 67.f, 85.f) : Q == 1 ? FMath::Clamp(84000 / H, 50.f, 78.f) : FMath::Clamp(68000 / H, 50.f, 63.f));
	Setz(TEXT("r.Tonemapper.Sharpen"), Q >= 3 ? .55f : .8f); Setz(TEXT("r.ViewTextureMipBias.Offset"), Q >= 2 ? -.6f : -.3f); Setz(TEXT("r.MotionBlurQuality"), 0);
}
FString UKartFenster::Getippt;
bool AKartSteuerung::InputKey(const FInputKeyEventArgs& P) { if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) if (const bool Pad = P.Key.IsGamepadKey(); Pad ? FMath::Abs(P.AmountDepressed) > .3f : !P.Key.IsAxis1D() && !P.Key.IsAxis2D()) K->bPad = Pad; return Super::InputKey(P); }
void AKartSteuerung::UpdateForceFeedback(IInputInterface* I, const int32 Nr)
{
	if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) { const bool An = GK::Ablauf().bVibration && K->bPad && !IsPaused(); float G = An && !bMenue ? K->Fuehlen[0] : 0, F = An && !bMenue ? K->Fuehlen[1] : 0; if (K->Ruettelprobe > 0) { K->Ruettelprobe -= FApp::GetDeltaTime(); G = F = GK::Ablauf().bVibration && K->bPad ? .6f : 0; } /* kurze Probe beim Einschalten */ ForceFeedbackValues.LeftLarge = ForceFeedbackValues.RightLarge = G; ForceFeedbackValues.LeftSmall = ForceFeedbackValues.RightSmall = F; K->Gespuert[0] += G * FApp::GetDeltaTime(); K->Gespuert[1] += F * FApp::GetDeltaTime(); K->Gespuert[2] = FMath::Max(K->Gespuert[2], G); K->Gespuert[3] = FMath::Max(K->Gespuert[3], F); }
	Super::UpdateForceFeedback(I, Nr);
}
AKartSteuerung::AKartSteuerung() { bShowMouseCursor = false; bShouldPerformFullTickWhenPaused = true; PrimaryActorTick.bTickEvenWhenPaused = true; }
void AKartSteuerung::BeginPlay()
{
	Super::BeginPlay(); SetInputMode(FInputModeGameOnly()); UGameUserSettings* E = GEngine->GetGameUserSettings(); bool bDa = false; GConfig->GetBool(*TEIL, TEXT("Eingerichtet"), bDa, GGameUserSettingsIni);
	if (!bDa && !FParse::Param(FCommandLine::Get(), TEXT("RenderOffscreen"))) { E->SetFrameRateLimit(400); E->SetVSyncEnabled(false); E->SetFullscreenMode(EWindowMode::WindowedFullscreen); E->SetScreenResolution(E->GetDesktopResolution()); E->SetOverallScalabilityLevel(2); GConfig->SetBool(*TEIL, TEXT("Eingerichtet"), true, GGameUserSettingsIni); Uebernehmen(); } Schaerfen(); Latenzmodus();
	// Tests: -GKStrecke=Name springt direkt auf eine Strecke, -GKCup=0 fährt einen ganzen Cup
	static bool bErst = true; const FString Hier = UGameplayStatics::GetCurrentLevelName(this);
	if (bErst)
	{
		bErst = false; FString O; int32 c = 0; const TCHAR* Z = FCommandLine::Get();
		if (int32 Fz = -1; FParse::Value(Z, TEXT("GKFahrzeug="), Fz)) { GK::FStarter& Ich = GK::Ablauf().Ich; Ich.Kart = FMath::Clamp(Fz, 0, GK::AlleKarts().Num() - 1); Ich.Reifen = Fz % 9; Ich.Fahrer = Fz * 5 % 24; Ich.Front = Ich.Heck = -1; if (int32 Te = 0; FParse::Value(Z, TEXT("GKTeile="), Te)) { Ich.Motor = Te / 1000 % 6; Ich.Fahrwerk = Te / 100 % 10 % 6; Ich.Aero = Te / 10 % 10 % 5; Ich.Auspuff = Te % 10 % 5; } } { GK::FStarter& Ich = GK::Ablauf().Ich; if (int32 v = -1; FParse::Value(Z, TEXT("GKReifen="), v)) Ich.Reifen = FMath::Clamp(v, 0, 8); if (int32 v = -1; FParse::Value(Z, TEXT("GKLack="), v)) Ich.Lack = FMath::Clamp(v, 0, GK::AlleLacke().Num() - 1); } // Test: eigenes Fahrzeug vorgeben
		if (FParse::Value(Z, TEXT("GKCup="), c)) { int32 a = 1; FParse::Value(Z, TEXT("GKSerie="), a); GK::Ablauf().Starten((GK::EArt)a, c); O = GK::Ablauf().Karte(); } else if (FParse::Value(Z, TEXT("GKStrecke="), O) || FCString::Strifind(Z, TEXT("GKProbe")) || FCString::Strifind(Z, TEXT("GKAuswertung"))) { GK::Ablauf().bTitel = false; for (int32 i = 0; i < GK::Cups().Num(); i++) for (int32 j = 0; j < GK::Cups()[i].Orte.Num(); j++) if (O == GK::Cups()[i].Orte[j].Name) { GK::Ablauf().Cup = i; GK::Ablauf().Lauf = j; } }
			int32 r = 0; if (FParse::Value(Z, TEXT("GKRegel="), r)) { GK::Ablauf().Regel = (GK::ERegel)r; if (r == GK::R_ARENA) O = TEXT("Kirmes"); }
		for (int32 i = 0; i < GK::Cups().Num(); i++) for (int32 j = 0; j < GK::Cups()[i].Orte.Num(); j++) if (O == GK::Cups()[i].Orte[j].Name) { GK::Ablauf().Cup = i; GK::Ablauf().Lauf = j; }
		if (!O.IsEmpty() && O != Hier) { UGameplayStatics::OpenLevel(this, FName(*GK::Kartenpfad(O))); return; }
	}
	WahlCup = GK::Ablauf().Cup; WahlOrt = GK::Ablauf().Serie() ? 0 : GK::Ablauf().Lauf; WahlRegel = GK::Ablauf().bOnline || GK::Ablauf().Regel == GK::R_SCHULE ? 0 : GK::Ablauf().Regel; if (UOnline* N = Online()) { Rolle = N->Aktiv(); Code = N->Code; if (GK::Ablauf().bTitel) { bMenue = true; Zeige(N->Aktiv() ? ESeite::Raum : !N->Fehler.IsEmpty() ? ESeite::Freunde : GK::Konten().Da() ? ESeite::Titel : GK::Konten().Liste.Num() ? ESeite::Konten : ESeite::KontoNeu); } }
}
UOnline* AKartSteuerung::Online() const { const UGameInstance* G = GetGameInstance(); return G ? G->GetSubsystem<UOnline>() : nullptr; }
void AKartSteuerung::Ton(const TCHAR* N, float V) const { if (USoundBase* s = LoadObject<USoundBase>(nullptr, *FString::Printf(TEXT("/Game/Klang/S_%s"), N))) UGameplayStatics::PlaySound2D(this, s, GK::Effekt(V)); }
void AKartSteuerung::Uebernehmen() { UGameUserSettings* E = GEngine->GetGameUserSettings(); E->ApplySettings(false); Schaerfen(); E->SaveSettings(); GConfig->Flush(false, GGameUserSettingsIni); }
static bool Kontoseite(AKartSteuerung::ESeite S) { return S == AKartSteuerung::ESeite::Konten || S == AKartSteuerung::ESeite::KontoNeu || S == AKartSteuerung::ESeite::Schule; }
void AKartSteuerung::Umziehen(const GK::FStarter& W) { GK::Ablauf().Ich = W; if (AKartFigur* K = Cast<AKartFigur>(GetPawn()); K && K->bBereit) K->Ankleiden(); }
void AKartSteuerung::Zeige(ESeite S)
{
	AKartFigur* K = Cast<AKartFigur>(GetPawn()); GK::FStarter& I = GK::Ablauf().Ich; const bool War = Kontoseite(Seite), Wird = Kontoseite(S); if (Wird && !War) Echt = I; if (War && !Wird) Umziehen(Echt); if (K) K->Werkstatt(S == ESeite::Werkstatt || Wird);
	if (S == ESeite::Werkstatt) { Passt = I; Zuletzt = 0; } else if (Seite == ESeite::Werkstatt && Angebot()) { GK::Erfolge().Anpassen(I, Passt); GK::Ablauf().Merken(); if (K) K->Ankleiden(); } Seite = S; Zeile = 0; GezeigtesKonto = -1; UKartFenster::Getippt.Reset(); GK::FKonten& Ko = GK::Konten();
	if (S == ESeite::Konten) { Ko.Lies(); Zeile = FMath::Max(0, Ko.Liste.IndexOfByPredicate([&](const GK::FKontoInfo& k) { return k.Id == Ko.Id; })); } if (S == ESeite::KontoNeu) { const bool Erst = !Ko.Liste.Num(); Neuname = Erst ? Ko.Name : FString(); Umziehen(Erst ? Echt : GK::FStarter()); } else if (S == ESeite::Titel && War) Ko.Hinweis.Reset();
}
// Nach dem Anmelden: Fahrzeug und Gegnerstärke des neuen Kontos übernehmen, dann ins Hauptmenü
void AKartSteuerung::Kontowechsel(bool bNeu) { const FString H = GK::Konten().Hinweis; Echt = GK::Ablauf().Ich; if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) { K->Staerke = FMath::Clamp(GK::Konten().Wert(TEXT("Gegner"), 1), 0, 2); K->Lautstaerke(); } Ton(TEXT("gold"), .5f); Zeige(bNeu ? ESeite::Schule : ESeite::Titel); GK::Konten().Hinweis = H; }
FString AKartSteuerung::FAngebot::Name() const { return Cup >= 0 ? FString::Printf(TEXT("%s freischalten: %d SPX Coins"), GK::Cups()[Cup].Land, Preis) : FString::Printf(TEXT("%s kaufen: %d SPX Coins"), GK::TeilName((GK::ETeil)Teil, Nr), Preis); }
AKartSteuerung::FAngebot AKartSteuerung::Angebot() const
{
	const GK::FErfolge& E = GK::Erfolge(); FAngebot X; auto Cup = [&](int32 c) { if (!E.CupFrei(c)) { X.Cup = c; X.Preis = GK::FErfolge::CUPPREIS; } return X; };
	if (Seite == ESeite::Werkstatt) { for (int32 i = -1; i < GK::T_ZAHL; i++) { const GK::ETeil T = (GK::ETeil)(i < 0 ? Zuletzt : i); const int32 n = GK::Ablauf().Ich.Teil(T); if (!E.TeilFrei(T, n)) { X.Teil = T; X.Nr = n; X.Preis = GK::TeilPreis(T, n); return X; } } return X; }
	if (Seite == ESeite::Einzeln && WahlRegel != GK::R_ARENA) return Cup(WahlCup); if (Seite == ESeite::Cup && WahlArt != GK::A_WELT) return Cup(WahlCup);
	if (Seite == ESeite::Raum) if (const UOnline* N = Online(); N && N->Chef() && N->Art != GK::A_WELT && (N->Art != GK::A_EINZELN || N->Regel != GK::R_ARENA)) return Cup(N->Cup); return X;
}
static bool Alles() { for (int32 i = 0; i < GK::Cups().Num(); i++) if (!GK::Erfolge().CupFrei(i)) return false; return true; }
TArray<AKartSteuerung::FZeile> AKartSteuerung::Zeilen() const
{
	const FAngebot Kauf = Angebot(); auto Start = [&](const TCHAR* T, bool Welt) { return Kauf ? FZeile{ EPunkt::Kaufen, Kauf.Name() } : Welt && !Alles() ? FZeile{ EPunkt::Gesperrt, TEXT("Dafür brauchst du alle Länder") } : FZeile{ EPunkt::Los, T }; };
	static const TCHAR* GEGNER[] = { TEXT("Leicht"), TEXT("Mittel"), TEXT("Stark") }; const AKartFigur* Kf = Cast<AKartFigur>(GetPawn()); const FZeile Geg{ EPunkt::Gegner, TEXT("Gegner"), GEGNER[Kf ? Kf->Staerke : 1] }, Land{ EPunkt::WahlCup, TEXT("Land"), GK::Cups()[WahlCup].Land }, Platz{ EPunkt::WahlOrt, TEXT("Strecke"), GK::Cups()[WahlCup].Orte[WahlOrt].Titel }, Weg{ EPunkt::Zurueck, TEXT("Zurück") }; TArray<FZeile> L; const GK::FAblauf& A = GK::Ablauf(); const UOnline* N = Online();
	switch (Seite)
	{
	case ESeite::Titel: return { { EPunkt::Cup, TEXT("Cup und Deutschland-Tour") }, { EPunkt::Einzeln, TEXT("Einzelrennen und Arena") }, { EPunkt::Freunde, TEXT("Mit Freunden") }, { EPunkt::Werkstatt, TEXT("Werkstatt") }, { EPunkt::Erfolge, TEXT("Achievements") }, { EPunkt::Schule, TEXT("Fahrschule") }, { EPunkt::Konto, FString::Printf(TEXT("Konto: %s"), *GK::Konten().Name) }, { EPunkt::Einstellungen, TEXT("Einstellungen") }, { EPunkt::Beenden, TEXT("Spiel beenden") } };
	case ESeite::Werkstatt: { const GK::FStarter& I = A.Ich; L = { { EPunkt::Fahrer, TEXT("Fahrer"), GK::AlleFahrer()[I.Fahrer].Name }, { EPunkt::Kart, TEXT("Karosserie"), GK::AlleKarts()[I.Kart].Name }, { EPunkt::Front, TEXT("Front"), GK::AlleKarts()[I.Vorn()].Name }, { EPunkt::Heck, TEXT("Heck"), GK::AlleKarts()[I.Hinten()].Name }, { EPunkt::Motor, TEXT("Motor"), GK::AlleMotoren()[I.Motor].Name }, { EPunkt::Fahrwerk, TEXT("Fahrwerk"), GK::AlleFahrwerke()[I.Fahrwerk].Name }, { EPunkt::Aero, TEXT("Aerodynamik"), GK::AlleAero()[I.Aero].Name }, { EPunkt::Auspuff, TEXT("Auspuff"), GK::AlleAuspuffe()[I.Auspuff].Name }, { EPunkt::Reifen, TEXT("Reifen"), GK::AlleReifen()[I.Reifen].Name }, { EPunkt::Lack, TEXT("Lack"), GK::AlleLacke()[I.Lack] }, { EPunkt::Zurueck, TEXT("Fertig") } }; if (Kauf) L.Insert({ EPunkt::Kaufen, Kauf.Name() }, L.Num() - 1); return L; }
	case ESeite::Einzeln: L.Add({ EPunkt::Rennart, TEXT("Rennart"), REGEL[WahlRegel] }); if (WahlRegel != GK::R_ARENA) L.Append({ Land, Platz }); if (WahlRegel == GK::R_TEAM) L.Add({ EPunkt::Team, TEXT("Dein Team"), TEAMS[A.Team] }); if (WahlRegel != GK::R_ZEIT) L.Add(Geg); L.Append({ Start(TEXT("Losfahren"), false), Weg }); return L;
	case ESeite::Cup: L.Add({ EPunkt::Serie, TEXT("Serie"), SERIE[WahlArt - 1] }); if (WahlArt == GK::A_CUP) L.Add(Land); else if (WahlArt == GK::A_TOUR) { L.Add(Land); L.Last().Name = TEXT("Erstes Land"); } L.Append({ Geg, Start(TEXT("Starten"), WahlArt == GK::A_WELT), Weg }); return L;
	case ESeite::Wahl: return { Land, { EPunkt::Los, TEXT("Weiterfahren") } };
	case ESeite::Freunde: return { { EPunkt::Name, TEXT("Dein Name"), A.Spieler }, { EPunkt::Oeffnen, TEXT("Raum öffnen") }, { EPunkt::Code, TEXT("Code vom Gastgeber"), Code }, { EPunkt::Adresse, Epos::Moeglich() ? TEXT("Adresse (darf leer bleiben)") : TEXT("Adresse (nur übers Internet)"), Adresse }, { EPunkt::Beitreten, TEXT("Raum betreten") }, Weg };
	case ESeite::Raum: if (!N || !N->Chef()) { L.Add({ EPunkt::Bereit, N && N->Bereit ? TEXT("Doch noch warten") : TEXT("Ich bin bereit") }); if (N && N->Teamrennen()) L.Add({ EPunkt::Team, TEXT("Wunschteam"), TEAMS[A.Team] }); L.Add({ EPunkt::Verlassen, TEXT("Raum verlassen") }); return L; } { const bool Se = N->Art != GK::A_EINZELN; L.Add({ EPunkt::Rennart, TEXT("Rennart"), Se ? SERIE[N->Art - 1] : REGEL[N->Regel] }); if (N->Teamrennen()) L.Append({ { EPunkt::Teamgroesse, TEXT("Teamgröße"), GEGEN[FMath::Clamp(N->Groesse, 1, 6) - 1] }, { EPunkt::Team, TEXT("Wunschteam"), TEAMS[A.Team] } }); if (N->Art != GK::A_WELT && (Se || N->Regel != GK::R_ARENA)) L.Add({ EPunkt::WahlCup, TEXT("Land"), GK::Cups()[N->Cup].Land }); if (!Se && N->Regel != GK::R_ARENA) L.Add({ EPunkt::WahlOrt, TEXT("Strecke"), GK::Cups()[N->Cup].Orte[N->Lauf].Titel }); L.Append({ { EPunkt::Gegner, TEXT("Gegner"), GEGNER[N->Staerke] }, Start(TEXT("Rennen starten"), N->Art == GK::A_WELT), { EPunkt::Verlassen, TEXT("Raum schließen") } }); return L; }
	case ESeite::Erfolge: case ESeite::Abspann: return { { EPunkt::Zurueck, TEXT("Zurück") } };
	case ESeite::Schule: return { { EPunkt::Schule, TEXT("Fahrschule starten") }, { EPunkt::Zurueck, TEXT("Später") } };
	case ESeite::Konten: { const GK::FKonten& Ko = GK::Konten(); for (const GK::FKontoInfo& k : Ko.Liste) L.Add({ EPunkt::KontoWahl, k.Name }); if (Ko.Liste.Num() < GK::FKonten::HOECHSTENS) L.Add({ EPunkt::KontoNeu, TEXT("Neues Konto") }); if (Ko.Da()) L.Add(Weg); else L.Add({ EPunkt::Beenden, TEXT("Spiel beenden") }); return L; }
	case ESeite::KontoNeu: return { { EPunkt::Name, TEXT("Dein Name"), Neuname }, { EPunkt::Fahrer, TEXT("Dein Fahrer"), GK::AlleFahrer()[A.Ich.Fahrer].Name }, { EPunkt::Anlegen, TEXT("Konto anlegen") }, GK::Konten().Liste.Num() ? Weg : FZeile{ EPunkt::Beenden, TEXT("Spiel beenden") } };
	case ESeite::Pause: L.Add({ EPunkt::Weiterfahren, TEXT("Weiterfahren") }); if (!A.bOnline) { const bool Le = A.Regel == GK::R_SCHULE; L.Add({ EPunkt::Neustart, Le ? TEXT("Von vorn anfangen") : TEXT("Rennen neu starten") }); if (A.Regel != GK::R_ZEIT && !Le) L.Add(Geg); } L.Append({ { EPunkt::Einstellungen, TEXT("Einstellungen") }, { EPunkt::Titel, A.bOnline ? TEXT("Raum verlassen") : TEXT("Zum Hauptmenü") }, { EPunkt::Beenden, TEXT("Spiel beenden") } }); return L;
	default: break;
	}
	const UGameUserSettings* E = GEngine->GetGameUserSettings(); const FIntPoint G = E->GetScreenResolution(); const int32 Q = E->GetOverallScalabilityLevel(), F = FMath::RoundToInt32(E->GetFrameRateLimit()); const EWindowMode::Type W = E->GetFullscreenMode(); const int32 S3 = GK::Ablauf().Aufloesung3D;
	auto Laut = [](int32 i) { const int32 n = GK::Ablauf().Laut[i]; return n ? FString::Printf(TEXT("%d%%"), n * 10) : FString(TEXT("Aus")); };
	L = { { EPunkt::Gesamt, TEXT("Gesamtlautstärke"), Laut(0) }, { EPunkt::Musik, TEXT("Musik"), Laut(1) }, { EPunkt::Effekte, TEXT("Soundeffekte"), Laut(2) }, { EPunkt::Grafik, TEXT("Grafik"), Q >= 0 && Q < 4 ? STUFEN[Q] : TEXT("Eigene") }, { EPunkt::Fenster, TEXT("Fenster"), W == EWindowMode::Fullscreen ? TEXT("Vollbild") : W == EWindowMode::WindowedFullscreen ? TEXT("Randlos") : TEXT("Fenster") }, { EPunkt::Aufloesung, TEXT("Auflösung"), FString::Printf(TEXT("%d x %d"), G.X, G.Y) }, { EPunkt::Hoch, TEXT("Hochskalierung"), Hochart() == 1 ? TEXT("DLSS") : Hochart() == 2 ? TEXT("FSR") : TEXT("Standard") }, { EPunkt::HochStufe, TEXT("Qualität der Hochskalierung"), !Hochart() ? TEXT("Aus") : GK::Ablauf().HochStufe == 0 ? TEXT("Qualität") : GK::Ablauf().HochStufe == 1 ? TEXT("Ausgewogen") : TEXT("Leistung") }, { EPunkt::Zwischen, TEXT("Zwischenbilder"), FString(Bildart() == 1 ? TEXT("DLSS") : Bildart() == 2 ? TEXT("FSR") : TEXT("Aus")) + ((Bildart() == 2) != FsrFenster() ? TEXT(" (nach Neustart)") : TEXT("")) }, { EPunkt::Schaerfe, TEXT("3D-Auflösung"), Hochart() ? FString::Printf(TEXT("%s (%.0f%%)"), Hochart() == 1 ? TEXT("DLSS") : TEXT("FSR"), Regler(TEXT("r.ScreenPercentage"))->GetFloat()) : S3 ? FString::Printf(TEXT("%d%%"), S3) : FString::Printf(TEXT("Auto (%.0f%%)"), IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage.Default"))->GetFloat()) }, { EPunkt::Fps, TEXT("FPS-Limit"), F <= 0 ? FString(TEXT("Aus")) : FString::FromInt(F) }, { EPunkt::VSync, TEXT("VSync"), E->IsVSyncEnabled() ? TEXT("An") : TEXT("Aus") }, { EPunkt::Latenz, TEXT("Niedrige Latenz"), !Reflex() ? TEXT("Nur mit NVIDIA-Karte") : GK::Ablauf().Latenz == 0 ? TEXT("Aus") : GK::Ablauf().Latenz == 1 ? TEXT("An") : TEXT("An + Boost") }, { EPunkt::Lenkhilfe, TEXT("Lenkhilfe"), GK::Ablauf().bHilfe ? TEXT("An") : TEXT("Aus") }, { EPunkt::Vibration, TEXT("Controller-Vibration"), GK::Ablauf().bVibration ? TEXT("An") : TEXT("Aus") }, { EPunkt::Sprache, TEXT("Sprache"), GK::Sprachname() }, { EPunkt::Abspann, TEXT("Mitwirkende") }, { EPunkt::Zurueck, TEXT("Zurück") } };
	if (!GK_HOCH) L.RemoveAll([](const FZeile& z) { return z.Punkt == EPunkt::Hoch || z.Punkt == EPunkt::HochStufe || z.Punkt == EPunkt::Zwischen; }); return L;
}
void AKartSteuerung::Oeffnen(bool bAuf) { bMenue = bAuf; Zeige(ESeite::Pause); SetPause(bAuf && !GK::Ablauf().bOnline); }
void AKartSteuerung::Zurueck() { if (Seite == ESeite::Abspann) Zeige(ESeite::Einstellungen); else if (Seite == ESeite::Einstellungen) Zeige(Vorige); else if (Seite == ESeite::Pause) Oeffnen(false); else if (Seite == ESeite::Freunde) { if (Online()->Rolle == UOnline::ERolle::Suche) Online()->Verlassen(); Online()->Fehler.Reset(); GK::Ablauf().Merken(); Zeige(ESeite::Titel); } else if (Seite == ESeite::KontoNeu) { if (GK::Konten().Liste.Num()) Zeige(ESeite::Konten); } else if (Seite == ESeite::Konten) { if (GK::Konten().Da()) Zeige(ESeite::Titel); } else if (Seite != ESeite::Wahl && Seite != ESeite::Raum) Zeige(ESeite::Titel); }
// Erst "Lädt" zeichnen, dann wechseln
void AKartSteuerung::Wechsle(const FString& Ort) { Ziel = Ort; Laden = .12f; bMenue = false; SetPause(false); }
void AKartSteuerung::ZumTitel() { UE_LOG(LogTemp, Display, TEXT("GK zum Hauptmenü")); GK::FAblauf& A = GK::Ablauf(); const AKartFigur* K = Cast<AKartFigur>(GetPawn()); bStand = false; A.bTitel = true; A.Art = GK::A_EINZELN; A.Regel = GK::R_RENNEN; Wechsle(K && K->Ort != TEXT("Kirmes") ? K->Ort : FString(TEXT("Reeperbahn"))); }
void AKartSteuerung::Nach()
{
	GK::FAblauf& A = GK::Ablauf(); AKartFigur* K = Cast<AKartFigur>(GetPawn()); UOnline* N = Online(); if (!K) return; const bool Gast = N->Gast(), Chef = N->Chef(); Ton(TEXT("ok"));
	if (A.Regel == GK::R_SCHULE) { ZumTitel(); return; }
	if (!A.Serie()) { if (Chef) N->ZumRaum(); else if (!Gast) { if (A.bOnline) ZumTitel(); else K->Neustart(); } return; }
	if (!bStand)
	{
		if (Gast && !A.bGezaehlt) return; if (!Gast) A.Zaehlen(K->Rennen.Folge); if (Chef) N->Gezaehlt(); bStand = true; Knopf = 0; if (A.Danach() != GK::W_ENDE) return; GK::FFahrtenbuch().Serie(A);
		const int32 P = A.Stand().Find(0) + 1; int32 Alt = 0; const FString S = FString::Printf(TEXT("Pokal_%s_%d"), A.Art == GK::A_CUP ? GK::Cups()[A.Cup].Land : A.Art == GK::A_TOUR ? TEXT("Tour") : TEXT("Welt"), K->Staerke); Alt = GK::Konten().Wert(S); if (!Alt || P < Alt) { GK::Konten().Setze(S, P); GK::Konten().Sichern(); } return;
	}
	switch (A.Danach())
	{
	case GK::W_RENNEN: if (Gast) return; bStand = false; if (Chef) N->Weiter(); else { A.Weiter(); Wechsle(A.Karte()); } break;
	case GK::W_WAHL: if (Gast) return; WahlCup = A.Offen()[0]; WahlOrt = 0; bMenue = true; Zeige(ESeite::Wahl); break;
	default: if (!K->bEhrung) K->Ehrung(); else if (Chef) N->ZumRaum(); else if (!Gast) ZumTitel();
	}
}
// Ergebnis zu sehen und selbst zu entscheiden, wie es weitergeht. Gäste warten auf den Gastgeber
bool AKartSteuerung::Ergebnis() const { const AKartFigur* K = Cast<AKartFigur>(GetPawn()); return K && !bMenue && Laden == 0 && K->Zu() && !K->bEhrung && !K->bVorfuehrung && K->Rennen.Regel != GK::R_SCHULE && !Online()->Gast() && K->ZielZeit > (K->Kart.Raus > 0 ? 3.6f : 2.2f); }
// Zwei Pfeile: zuerst der nach rechts, dann der zurück ins Hauptmenü. Ein Gastgeber hat nur den ersten, damit er den Raum nicht aus Versehen schließt
TArray<AKartSteuerung::FKnopf> AKartSteuerung::Knoepfe() const
{
	const GK::FAblauf& A = GK::Ablauf(); const bool Chef = Online()->Chef(); TArray<FKnopf> L; const TCHAR* W = TEXT("Weiter spielen");
	if (A.Serie())
	{
		const GK::EWeiter w = A.Danach(); if (w == GK::W_RENNEN) { GK::FAblauf N = A; N.Weiter(); L.Add({ EZiel::Weiter, W, N.Titel() }); } else if (w == GK::W_WAHL) L.Add({ EZiel::Weiter, W, TEXT("nächstes Land wählen") }); else if (bStand) L.Add({ EZiel::Ehrung, W, TEXT("zur Siegerehrung") }); else L.Add({ EZiel::Gesamt, W, TEXT("zum Gesamtstand") });
	}
	else if (Chef) L.Add({ EZiel::Raum, W, TEXT("zurück in den Raum") });
	else if (!A.bOnline)
	{
		// Einzelrennen: weiter zur nächsten Strecke im selben Bundesland, bis alle gefahren sind
		const auto& O = GK::Cups()[A.Cup].Orte; if (A.Regel != GK::R_ARENA && A.Lauf + 1 < O.Num()) L.Add({ EZiel::Weiter, W, O[A.Lauf + 1].Titel }); else L.Add({ EZiel::Nochmal, TEXT("Nochmal fahren"), A.Titel() });
	}
	if (!Chef) L.Add({ EZiel::Menue, TEXT("Zurück"), TEXT("zum Hauptmenü") }); return L;
}
void AKartSteuerung::Druecke(EZiel Z)
{
	GK::FAblauf& A = GK::Ablauf(); Knopf = 0; if (Z == EZiel::Menue) { Ton(TEXT("back")); Online()->Verlassen(); ZumTitel(); return; }
	if (Z == EZiel::Weiter && !A.Serie()) { Ton(TEXT("ok")); A.Einzeln(A.Cup, A.Lauf + 1, A.Regel); Wechsle(A.Karte()); return; }
	if (Z == EZiel::Weiter && !bStand) Nach(); // erst die Punkte zählen
	Nach();
}
void AKartSteuerung::Knopfwahl(float Dt)
{
	const TArray<FKnopf> L = Knoepfe(); const int32 n = L.Num(); if (!n) return; Knopf = FMath::Clamp(Knopf, 0, n - 1); const int32 Vorher = Knopf; auto N = [&](std::initializer_list<FKey> T) { for (const FKey& k : T) if (WasInputKeyJustPressed(k)) return true; return false; };
	// Test: -GKRunden drückt immer den ersten Knopf und hört auf, wenn es keine nächste Runde mehr gibt
	static const bool bTest = FParse::Param(FCommandLine::Get(), TEXT("GKRunden")); static float Warte = 0; static int32 Nr = 0; if (bTest) { const float a = Warte; Warte += Dt; if (a < 2 && Warte >= 2) { UE_LOG(LogTemp, Display, TEXT("GK Knopf: %s, %s, %d Pfeile, %s"), *L[0].Name, *L[0].Dazu, n, *GK::Ablauf().Titel()); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtK%02d.png"), Nr++), true, false); } if (Warte > 4) { Warte = 0; if (L[0].Ziel != EZiel::Weiter && L[0].Ziel != EZiel::Gesamt) { FPlatformMisc::RequestExit(false); return; } Druecke(L[0].Ziel); } return; }
	// Test: -GKZurueck drückt die linke Pfeiltaste, dann die rechte und klickt zuletzt mit der Maus auf den linken Pfeil
	static const bool bZurueck = FParse::Param(FCommandLine::Get(), TEXT("GKZurueck")); if (bZurueck) { static float u = 0; const float a = u; u += Dt; auto Da = [&](float z) { return a < z && u >= z; }; auto T = [&](FKey k) { InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Pressed, 1.f)); InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Released, 0.f)); }; if (Da(1)) T(EKeys::Left); if (Da(2) || Da(3)) UE_LOG(LogTemp, Display, TEXT("GK gewählt: %s"), *L[Knopf].Name); if (Da(2.1f)) T(EKeys::Right); if (Da(4) && Felder.Num()) { MausTest = Felder[0].Kasten.GetCenter(); bTestKlick = true; UE_LOG(LogTemp, Display, TEXT("GK Klick auf Feld %d"), Felder[0].Nr); } }
	float x = 0, y = 0; if (MausTest.X >= 0 || GetMousePosition(x, y)) { const FVector2D P = MausTest.X >= 0 ? MausTest : FVector2D(x, y); const bool Bewegt = FVector2D::DistSquared(P, MausOrt) > 1, Klick = WasInputKeyJustPressed(EKeys::LeftMouseButton) || bTestKlick; bTestKlick = false; MausTest = FVector2D(-1, -1); MausOrt = P; for (const FFeld& f : Felder) if (f.Art == 6 && f.Nr < n && f.Kasten.IsInside(P)) { if (Bewegt || Klick) Knopf = f.Nr; if (Klick) { Druecke(L[Knopf].Ziel); return; } } }
	if (N({ EKeys::Left, EKeys::A, EKeys::Up, EKeys::W, EKeys::Gamepad_DPad_Left, EKeys::Gamepad_LeftStick_Left })) Knopf = n - 1; if (N({ EKeys::Right, EKeys::D, EKeys::Down, EKeys::S, EKeys::Gamepad_DPad_Right, EKeys::Gamepad_LeftStick_Right })) Knopf = 0; if (Knopf != Vorher) Ton(TEXT("move"), .3f);
	if (N({ EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom })) Druecke(L[Knopf].Ziel);
}
// Rennart im Raum: erst die einzelnen Rennen, dann die Serien
void AKartSteuerung::Raumwahl(int32 R) { UOnline* N = Online(); int32 i = N->Art == GK::A_EINZELN ? (int32)N->Regel : 3 + N->Art; i = (i + R + 7) % 7; N->Art = i < 4 ? GK::A_EINZELN : (GK::EArt)(i - 3); N->Regel = i < 4 ? (GK::ERegel)i : GK::R_RENNEN; if (N->Teamrennen()) N->Groessenwahl(0); }
void AKartSteuerung::Netz()
{
	UOnline* N = Online(); if (!N) return; N->Takt(FPlatformTime::Seconds()); if (N->Wechsel && Laden == 0) { const int32 w = N->Wechsel; N->Wechsel = 0; if (w == 1) { bStand = false; Wechsle(GK::Ablauf().Karte()); } else if (GK::Ablauf().bTitel) Zeige(N->Aktiv() ? ESeite::Raum : ESeite::Freunde); else ZumTitel(); }
	if (N->Aktiv() && !Rolle && bMenue && Laden == 0) { Code = N->Code; Zeige(ESeite::Raum); } if (!N->Aktiv() && Rolle && Seite == ESeite::Raum) Zeige(ESeite::Freunde); Rolle = N->Aktiv();
	if (N->Gast() && GK::Ablauf().Serie() && GK::Ablauf().bGezaehlt && !bStand) if (const AKartFigur* K = Cast<AKartFigur>(GetPawn()); K && K->ZielZeit > 2) Nach(); // der Gastgeber hat zusammengezählt
}
// Name, Code und Adresse werden direkt in der gewählten Zeile getippt
// Zeiger nur in Menüs und Ergebnissen, im Rennen ist er weg
void AKartSteuerung::Zeiger()
{
	const AKartFigur* K = Cast<AKartFigur>(GetPawn()); const bool An = Laden == 0 && (bMenue || GK::Ablauf().bTitel || (K && K->ZielZeit > 2)); if (An == bZeiger) return; bZeiger = An; bShowMouseCursor = An;
	if (An) { FInputModeGameAndUI E; E.SetHideCursorDuringCapture(false); E.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock); SetInputMode(E); } else SetInputMode(FInputModeGameOnly());
}
// true, wenn die Maus in diesem Bild schon etwas ausgelöst hat
bool AKartSteuerung::Maus()
{
	FVector2D P; if (MausTest.X >= 0) P = MausTest; else { float x = 0, y = 0; if (!GetMousePosition(x, y)) return false; P = FVector2D(x, y); } const bool Bewegt = FVector2D::DistSquared(P, MausOrt) > 1; MausOrt = P;
	const bool Klick = WasInputKeyJustPressed(EKeys::LeftMouseButton) || bTestKlick, Haelt = IsInputKeyDown(EKeys::LeftMouseButton) || bTestKlick; bTestKlick = false; const int32 Rad = (WasInputKeyJustPressed(EKeys::MouseScrollUp) ? 1 : 0) - (WasInputKeyJustPressed(EKeys::MouseScrollDown) ? 1 : 0);
	if (WasInputKeyJustPressed(EKeys::RightMouseButton) && Seite != ESeite::Titel) { Zurueck(); return true; }
	if (Seite == ESeite::Erfolge && Rad) { WahlErfolg = FMath::Clamp(WahlErfolg - Rad, 0, GK::AlleErfolge().Num() - 1); return true; }
	const auto L = Zeilen(); if (!Haelt) { if (Zieht >= 0) { Zieht = -1; GK::Ablauf().Merken(); } }
	for (const FFeld& f : Felder) // Regler zuerst, sie liegen auf ihrer Zeile
	{
		if (f.Art == 1 && (Zieht == f.Nr || (Klick && f.Kasten.ExpandBy(14).IsInside(P))) && L.IsValidIndex(f.Nr))
		{
			Zieht = Zeile = f.Nr; int32& n = GK::Ablauf().Laut[(int32)L[f.Nr].Punkt - (int32)EPunkt::Gesamt]; const int32 w = FMath::Clamp(FMath::RoundToInt32((P.X - f.Kasten.Min.X) / f.Kasten.GetSize().X * 10), 0, 10); if (w != n) { n = w; if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Lautstaerke(); Ton(TEXT("move"), .3f); } return true;
		}
	}
	for (const FFeld& f : Felder)
	{
		if (!f.Kasten.IsInside(P) || Zieht >= 0 || f.Art == 1) continue;
		if (f.Art == 4) { if (Klick) { Ton(TEXT("back")); Zurueck(); return true; } }
		else if (f.Art == 3) { if (Klick) { WahlErfolg = f.Nr; Ton(TEXT("move"), .3f); return true; } }
		else if (f.Art == 5) { if (Klick) { GK::FStarter W = GK::Ablauf().Ich; W.Fahrer = f.Nr; Umziehen(W); Zeile = 1; Ton(TEXT("move"), .3f); return true; } }
		else if (f.Art == 2) { if (Klick) { WahlOrt = f.Nr; Ton(TEXT("move"), .3f); return true; } }
		else if (L.IsValidIndex(f.Nr))
		{
			if ((Bewegt || Klick) && Zeile != f.Nr) { Zeile = f.Nr; Ton(TEXT("move"), .3f); } const EPunkt p = L[f.Nr].Punkt; const bool Feld = p == EPunkt::Name || p == EPunkt::Code || p == EPunkt::Adresse, Regler = p >= EPunkt::Gesamt && p <= EPunkt::Effekte;
			if (Klick) { if (Feld || Regler) return true; if (f.Mitte >= 0) Aendern(P.X < f.Mitte && P.X > f.Kasten.GetCenter().X ? -1 : 1); else Waehlen(); return true; }
			if (Rad && f.Mitte >= 0 && Zeile == f.Nr && Seite != ESeite::Einstellungen) { Aendern(-Rad); return true; }
		}
	}
	return Zieht >= 0;
}
void AKartSteuerung::Tippen()
{
	const EPunkt P = Zeilen()[Zeile].Punkt; FString& T = P == EPunkt::Name ? Seite == ESeite::KontoNeu ? Neuname : GK::Ablauf().Spieler : P == EPunkt::Code ? Code : Adresse;
	if (P == EPunkt::Name) // Namen kommen als fertige Zeichen vom Fenster
	{
		for (TCHAR c : UKartFenster::Getippt) { if (c == 8) { T.LeftChopInline(1); continue; } if (!T.Len() && c == ' ') continue; if (!T.Len() || T.EndsWith(TEXT(" ")) || T.EndsWith(TEXT("-"))) c = c == L'ä' ? L'Ä' : c == L'ö' ? L'Ö' : c == L'ü' ? L'Ü' : FChar::ToUpper(c); if (T.Len() < GK::FKonten::LAENGE && (c == ' ' || !GK::FKonten::Sauber(FString::Chr(c)).IsEmpty())) T += c; }
		UKartFenster::Getippt.Reset(); return;
	}
	if (WasInputKeyJustPressed(EKeys::BackSpace)) T.LeftChopInline(1); const int32 Max = P == EPunkt::Name ? 14 : P == EPunkt::Code ? 4 : 15; const bool Gross = P == EPunkt::Code || !T.Len() || T.EndsWith(TEXT(" ")) || IsInputKeyDown(EKeys::LeftShift) || IsInputKeyDown(EKeys::RightShift);
	auto Dazu = [&](TCHAR c) { if (T.Len() < Max) T += c; }; if (P != EPunkt::Adresse) for (TCHAR c = 'A'; c <= 'Z'; c++) if (WasInputKeyJustPressed(FKey(*FString::Chr(c)))) Dazu(Gross ? c : FChar::ToLower(c)); if (P == EPunkt::Code) return;
	static const TPair<FKey, TCHAR> Z[] = { { EKeys::Zero, '0' }, { EKeys::One, '1' }, { EKeys::Two, '2' }, { EKeys::Three, '3' }, { EKeys::Four, '4' }, { EKeys::Five, '5' }, { EKeys::Six, '6' }, { EKeys::Seven, '7' }, { EKeys::Eight, '8' }, { EKeys::Nine, '9' }, { EKeys::NumPadZero, '0' }, { EKeys::NumPadOne, '1' }, { EKeys::NumPadTwo, '2' }, { EKeys::NumPadThree, '3' }, { EKeys::NumPadFour, '4' }, { EKeys::NumPadFive, '5' }, { EKeys::NumPadSix, '6' }, { EKeys::NumPadSeven, '7' }, { EKeys::NumPadEight, '8' }, { EKeys::NumPadNine, '9' } }; for (const auto& [k, c] : Z) if (WasInputKeyJustPressed(k)) Dazu(c);
	if (P == EPunkt::Adresse ? WasInputKeyJustPressed(EKeys::Period) || WasInputKeyJustPressed(EKeys::Comma) || WasInputKeyJustPressed(EKeys::Decimal) : WasInputKeyJustPressed(EKeys::SpaceBar) && T.Len()) Dazu(P == EPunkt::Adresse ? '.' : ' ');
}
void AKartSteuerung::Waehlen()
{
	const auto L = Zeilen(); if (!L.IsValidIndex(Zeile)) return; AKartFigur* K = Cast<AKartFigur>(GetPawn()); GK::FAblauf& A = GK::Ablauf(); UOnline* N = Online(); Ton(L[Zeile].Punkt == EPunkt::Zurueck ? TEXT("back") : TEXT("ok"));
	switch (L[Zeile].Punkt)
	{
	case EPunkt::Freunde: N->Fehler.Reset(); Zeige(ESeite::Freunde); break; case EPunkt::Erfolge: Zeige(ESeite::Erfolge); break; case EPunkt::Abspann: Zeige(ESeite::Abspann); break; case EPunkt::Konto: Zeige(ESeite::Konten); break; case EPunkt::Schule: if (Kontoseite(Seite)) Umziehen(Echt); A.Einzeln(0, 0, GK::R_SCHULE); Wechsle(A.Karte()); break; case EPunkt::KontoNeu: Zeige(ESeite::KontoNeu); break;
	case EPunkt::Fahrer: if (Seite == ESeite::KontoNeu) Zeile++; else Aendern(1); break; case EPunkt::Anlegen: if (GK::Konten().Anlegen(Neuname, A.Ich.Fahrer)) Kontowechsel(true); else Ton(TEXT("back")); break;
	case EPunkt::KontoWahl: { const GK::FKontoInfo k = GK::Konten().Liste[Zeile]; if (k.Id == GK::Konten().Id) Zeige(ESeite::Titel); else if (GK::Konten().Waehle(k.Id)) Kontowechsel(); else Ton(TEXT("back")); break; }
	 case EPunkt::Name: case EPunkt::Code: case EPunkt::Adresse: Zeile++; break;
	case EPunkt::Oeffnen: A.Merken(); N->Oeffnen(); break; case EPunkt::Beitreten: A.Merken(); N->Beitreten(Code, Adresse); break; case EPunkt::Bereit: N->Bereit = !N->Bereit; break; case EPunkt::Verlassen: N->Verlassen(); break;
	case EPunkt::Einzeln: Zeige(ESeite::Einzeln); break; case EPunkt::Cup: Zeige(ESeite::Cup); break; case EPunkt::Werkstatt: Zeige(ESeite::Werkstatt); break; case EPunkt::Einstellungen: Vorige = Seite; Zeige(ESeite::Einstellungen); break;
	case EPunkt::Beenden: UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); break; case EPunkt::Zurueck: Zurueck(); break; case EPunkt::Weiterfahren: Oeffnen(false); break;
	case EPunkt::Neustart: Oeffnen(false); if (K) K->Neustart(); break; case EPunkt::Titel: N->Verlassen(); ZumTitel(); break;
	case EPunkt::Los: if (Seite == ESeite::Raum) { N->Starten(); break; } if (Seite == ESeite::Wahl) { bStand = false; if (N->Chef()) { bMenue = false; N->Weiter(WahlCup); break; } A.Weiter(WahlCup); } else if (Seite == ESeite::Cup) A.Starten((GK::EArt)WahlArt, WahlCup); else A.Einzeln(WahlCup, WahlOrt, (GK::ERegel)WahlRegel); Wechsle(A.Karte()); break;
	case EPunkt::Kaufen: if (const FAngebot X = Angebot(); X && (X.Cup >= 0 ? GK::Erfolge().CupKaufen(X.Cup) : GK::Erfolge().TeilKaufen((GK::ETeil)X.Teil, X.Nr))) { Ton(TEXT("gold"), .6f); if (X.Teil >= 0) { Passt.Setze((GK::ETeil)X.Teil, X.Nr); A.Merken(); Zeile = X.Teil + 1; } } else Ton(TEXT("back")); break;
	case EPunkt::Gesperrt: Ton(TEXT("back")); break;
	default: Aendern(1);
	}
}
void AKartSteuerung::Aendern(int32 R)
{
	UGameUserSettings* E = GEngine->GetGameUserSettings(); const auto Alle = Zeilen(); if (!Alle.IsValidIndex(Zeile)) return; const int32 C = GK::Cups().Num(); UOnline* N = Online(); Ton(TEXT("move"), .3f);
	if (Seite == ESeite::Raum) { switch (Alle[Zeile].Punkt) { case EPunkt::Rennart: Raumwahl(R); break; case EPunkt::Teamgroesse: N->Groessenwahl(R); break; case EPunkt::Team: GK::Ablauf().Team ^= 1; GK::Ablauf().Merken(); break; case EPunkt::WahlCup: N->Cup = (N->Cup + R + C) % C; N->Lauf = 0; break; case EPunkt::WahlOrt: { const int32 n = GK::Cups()[N->Cup].Orte.Num(); N->Lauf = (N->Lauf + R + n) % n; break; } case EPunkt::Gegner: N->Staerke = (N->Staerke + R + 3) % 3; break; default: break; } return; }
	if (Seite == ESeite::Wahl && Alle[Zeile].Punkt == EPunkt::WahlCup) { const TArray<int32> O = GK::Ablauf().Offen(); WahlCup = O[(O.Find(WahlCup) + R + O.Num()) % O.Num()]; return; }
	switch (Alle[Zeile].Punkt)
	{
	case EPunkt::Rennart: WahlRegel = (WahlRegel + R + 5) % 5; return; case EPunkt::Serie: WahlArt = (WahlArt - 1 + R + 3) % 3 + 1; return; case EPunkt::Team: GK::Ablauf().Team ^= 1; GK::Ablauf().Merken(); return;
	case EPunkt::WahlCup: WahlCup = (WahlCup + R + C) % C; WahlOrt = 0; return; case EPunkt::WahlOrt: { const int32 n = GK::Cups()[WahlCup].Orte.Num(); WahlOrt = (WahlOrt + R + n) % n; return; }
	case EPunkt::Gegner: if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) { K->Staerke = (K->Staerke + R + 3) % 3; K->Rennen.Staerke = K->Staerke; GK::Konten().Setze(TEXT("Gegner"), K->Staerke); GK::Konten().Sichern(); } return;
	case EPunkt::Fahrer: case EPunkt::Kart: case EPunkt::Front: case EPunkt::Heck: case EPunkt::Motor: case EPunkt::Fahrwerk: case EPunkt::Aero: case EPunkt::Auspuff: case EPunkt::Reifen: case EPunkt::Lack:
	{
		GK::FStarter& I = GK::Ablauf().Ich; if (Seite == ESeite::KontoNeu) { GK::FStarter W = I; const int32 n = GK::AlleFahrer().Num(); W.Fahrer = (I.Fahrer + R + n) % n; Umziehen(W); return; } if (Alle[Zeile].Punkt == EPunkt::Fahrer) { const int32 n = GK::AlleFahrer().Num(); I.Fahrer = (I.Fahrer + R + n) % n; Passt.Fahrer = I.Fahrer; }
		else { const GK::ETeil T = (GK::ETeil)((int32)Alle[Zeile].Punkt - (int32)EPunkt::Kart); const int32 n = GK::TeilZahl(T); int32 w = I.Teil(T); do w = (w + R + n) % n; while ((T == GK::T_FRONT || T == GK::T_HECK) && GK::Klasse(w) != GK::Klasse(I.Kart)); I.Setze(T, w); Zuletzt = T; if (GK::Erfolge().TeilFrei(T, w)) Passt.Setze(T, w); }
		GK::Ablauf().Merken(); if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Ankleiden(); return;
	}
	case EPunkt::Hoch: { int32& n = GK::Ablauf().Hoch; do n = (n + R + 3) % 3; while (n == 1 && !DlssDa()); if (n != 1 && GK::Ablauf().Zwischen == 1) GK::Ablauf().Zwischen = 0; GK::Ablauf().Merken(); Schaerfen(); return; } // die Zwischenbilder von DLSS gibt es nur zusammen mit DLSS
	case EPunkt::HochStufe: if (!Hochart()) return; GK::Ablauf().HochStufe = (GK::Ablauf().HochStufe + R + 3) % 3; GK::Ablauf().Merken(); Schaerfen(); return;
	case EPunkt::Zwischen: { int32& n = GK::Ablauf().Zwischen; do n = (n + R + 3) % 3; while (n == 1 && (!GK_DLSS || !BilderDa() && !FsrFenster())); if (n == 1 && DlssDa()) GK::Ablauf().Hoch = 1; GK::Ablauf().Merken(); FensterMerken(); Schaerfen(); Latenzmodus(); return; }
	case EPunkt::Schaerfe: if (Hochart()) return; { int32& S = GK::Ablauf().Aufloesung3D; const int32 i = ((S ? (S - 45) / 5 : 0) + R + 12) % 12; S = i ? 45 + i * 5 : 0; GK::Ablauf().Merken(); Schaerfen(); return; }
	case EPunkt::Latenz: GK::Ablauf().Latenz = (GK::Ablauf().Latenz + R + 3) % 3; GK::Ablauf().Merken(); Latenzmodus(); return;
	case EPunkt::Vibration: GK::Ablauf().bVibration = !GK::Ablauf().bVibration; GK::Ablauf().Merken(); if (AKartFigur* K = Cast<AKartFigur>(GetPawn()); K && GK::Ablauf().bVibration) K->Ruettelprobe = .35f; return;
	case EPunkt::Lenkhilfe: GK::Ablauf().bHilfe = !GK::Ablauf().bHilfe; GK::Ablauf().Merken(); if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Rennen.K[0].Hilfe = GK::Ablauf().bHilfe && !K->bVorfuehrung; return;
	case EPunkt::Gesamt: case EPunkt::Musik: case EPunkt::Effekte: { int32& n = GK::Ablauf().Laut[(int32)Alle[Zeile].Punkt - (int32)EPunkt::Gesamt]; n = FMath::Clamp(n + R, 0, 10); GK::Ablauf().Merken(); if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Lautstaerke(); return; }
	case EPunkt::Sprache: GK::SpracheWeiter(R); return;
	case EPunkt::Grafik: E->SetOverallScalabilityLevel(((FMath::Clamp(E->GetOverallScalabilityLevel(), 0, 3) + R) % 4 + 4) % 4); break;
	case EPunkt::Fenster: { const EWindowMode::Type L[] = { EWindowMode::Fullscreen, EWindowMode::WindowedFullscreen, EWindowMode::Windowed }; int32 i = 0; while (i < 2 && L[i] != E->GetFullscreenMode()) i++; i = (i + R + 3) % 3; E->SetFullscreenMode(L[i]); if (i == 1) E->SetScreenResolution(E->GetDesktopResolution()); else if (i == 2) E->SetScreenResolution(E->GetDesktopResolution() * 3 / 4); break; }
	case EPunkt::Aufloesung: { TArray<FIntPoint> L; UKismetSystemLibrary::GetSupportedFullscreenResolutions(L); if (!L.Num()) return; int32 i = L.IndexOfByKey(E->GetScreenResolution()); i = i == INDEX_NONE ? L.Num() - 1 : (i + R + L.Num()) % L.Num(); if (E->GetFullscreenMode() == EWindowMode::WindowedFullscreen) E->SetFullscreenMode(EWindowMode::Fullscreen); E->SetScreenResolution(L[i]); break; }
	case EPunkt::Fps: { int32 i = 0; const int32 F = FMath::RoundToInt32(E->GetFrameRateLimit()), n = UE_ARRAY_COUNT(GRENZEN); while (i < n - 1 && GRENZEN[i] != F) i++; E->SetFrameRateLimit(GRENZEN[(i + R + n) % n]); break; }
	case EPunkt::VSync: E->SetVSyncEnabled(!E->IsVSyncEnabled()); break; default: return;
	}
	Uebernehmen();
}
// Zeiten der Startanimation in Sekunden: die Landung von S, P und X, der Lack, der Glanz, der Flug an den Platz im Ladebild
static constexpr float MARKE_TROPFEN = .87f, MARKE_WEG = 4.5f, MARKE_ENDE = 5.0f; // das Logo von NVIDIA fällt von vorn nach hinten ins Wasser, aus den Wellen wird DLSS, dann wird es schwarz
static constexpr float V_LANDUNG[3] = { 1.15f, 1.75f, 2.40f }, V_LACK = 2.80f, V_GLANZ = 3.80f, V_WEG = 4.70f, V_ENDE = 5.20f, V_FAHRT = .95f, V_SPRUNG = .70f; // Fahrt: so lange fährt jeder Buchstabe heran, ab dem Sprung hebt er von der Straße ab
// Startanimation: einmal je Programmstart, jede Taste überspringt sie. Die 3D-Szene ruht so lange, damit sie auch beim allerersten Start flüssig läuft
bool AKartSteuerung::Vorspannen(float Dt)
{
	static bool bWar = false; static const bool bTest = FParse::Param(FCommandLine::Get(), TEXT("GKVorspann")), bOhne = !bTest && (FApp::IsUnattended() || FCString::Strifind(FCommandLine::Get(), TEXT("-GK")) != nullptr); UGameViewportClient* F = GetWorld()->GetGameViewport(); AKartFigur* K = Cast<AKartFigur>(GetPawn());
	if (!bWar && GK::Ablauf().bTitel && !bOhne && F) { bWar = true; Vorspann = 0; F->bDisableWorldRendering = true; } if (Vorspann < 0) return false; bWar = true;
	// Die Lizenz von DLSS verlangt Logo und Nennung beim Start. Das Logo fällt als Ganzes, unverzerrt, in der Fassung für schwarzen Grund und ohne Effekte. Frühestens nach gut einer Sekunde überspringbar
	if (GK_DLSS && Marke >= 0)
	{
		const float Vor = Marke; Marke += FMath::Min(Dt, 1 / 30.f); if (K) K->Stumm(true); if (Vor < MARKE_TROPFEN - .85f && Marke >= MARKE_TROPFEN - .85f) Ton(TEXT("tropfen"), 1); if (bTest) { static int32 Nr = 0; if (Marke > Nr * .1f) FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtN%02d.png"), Nr++), true, false); }
		if (Marke >= MARKE_ENDE) Marke = -1; else if (Marke > .8f && Marke < MARKE_WEG && (WasInputKeyJustPressed(EKeys::AnyKey) || WasInputKeyJustPressed(EKeys::LeftMouseButton))) Marke = MARKE_WEG - .001f; return true;
	}
	const float Alt = Vorspann; Vorspann += FMath::Min(Dt, 1 / 30.f); if (K) K->Stumm(true); auto Bei = [&](float z) { return Alt < z && Vorspann >= z; };
	for (int32 i = 0; i < 3; i++) { if (Bei(V_LANDUNG[i] - V_FAHRT)) Ton(*FString::Printf(TEXT("anfahrt%d"), i), i == 2 ? .9f : .7f); if (Bei(V_LANDUNG[i])) { Ton(TEXT("slam"), i == 2 ? .9f : .65f); if (i == 2) Ton(TEXT("knall"), .4f); } } if (Bei(V_LACK)) Ton(TEXT("splash"), .6f); if (Bei(V_GLANZ)) Ton(TEXT("glanz"), .7f);
	if (bTest) { static int32 Nr = 0; if (Vorspann > Nr * .15f) FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtV%02d.png"), Nr++), true, false); }
	static const bool bWeg = FParse::Param(FCommandLine::Get(), TEXT("GKWeg")); if (bWeg && Bei(1)) InputKey(FInputKeyEventArgs::CreateSimulated(EKeys::SpaceBar, IE_Pressed, 1.f)), InputKey(FInputKeyEventArgs::CreateSimulated(EKeys::SpaceBar, IE_Released, 0.f)); // Test: überspringen
	const bool Weg = Vorspann > .3f && (WasInputKeyJustPressed(EKeys::AnyKey) || WasInputKeyJustPressed(EKeys::LeftMouseButton)); if (Vorspann < V_ENDE && !Weg) return true;
	Vorspann = -1; F->bDisableWorldRendering = false; if (K) K->Stumm(false); return true;
}
// Das Menü erscheint erst, wenn die Grafikkarte alle Oberflächen der Szene vorbereitet hat und die Texturen scharf sind. Höchstens 25 Sekunden, damit nie etwas hängen bleibt
void AKartSteuerung::Szene(float Dt)
{
	if (!GK::Ablauf().bTitel) return; if (bSzeneDa) { Schleier = FMath::Max(0.f, Schleier - FMath::Min(Dt, .05f) * 1.15f); return; }
	const double Jetzt = FPlatformTime::Seconds(); if (SzeneAb == 0) SzeneAb = Jetzt; const float t = Jetzt - SzeneAb; const AKartFigur* K = Cast<AKartFigur>(GetPawn());
	const int32 Offen = PipelineStateCache::NumActivePrecacheRequests(), Matsch = IStreamingManager::Get().GetTextureStreamingManager().GetNumWantingResources(); const int32 Neu = PipelineStateCache::GetPSORuntimeCreationStats().TotalPSOCreations;
	// Ruhe heißt: nichts in der Warteschlange, im letzten Bild kam keine Oberfläche dazu, und das Bild hat nicht gestockt
	if (!K || !K->bBereit || Offen > 0 || Neu != Gebaut || FApp::GetDeltaTime() > .1) RuhigAb = Jetzt; const int32 Dazu = Gebaut < 0 ? 0 : Neu - Gebaut; Gebaut = Neu; const float Ruhe = Jetzt - RuhigAb;
	Fortschritt = FMath::Max(Fortschritt, .55f * (1 - FMath::Exp(-t / 1.5f)) + .42f * FMath::Min(1.f, Ruhe / .6f)); bSzeneDa = (Ruhe > .6f && t > 1 && (Matsch == 0 || t > 6)) || t > 25;
	static const bool bTest = FParse::Param(FCommandLine::Get(), TEXT("GKSchleier")); static int32 Nr = 0; if (bTest && (bSzeneDa || t > Nr * .4f)) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtS%02d.png"), Nr++), true, false); FFileHelper::SaveStringToFile(FString::Printf(TEXT("GK Szene: %.2f s, offen %d, neu %d, gesamt %d, Ruhe %.2f, unscharf %d, fertig %d\n"), t, Offen, Dazu, Neu, Ruhe, Matsch, (int32)bSzeneDa), *(FPaths::ProjectSavedDir() / TEXT("testfahrt.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM, &IFileManager::Get(), Nr > 1 ? FILEWRITE_Append : 0); }
}
// In allen Menüs reichen 120 Bilder in der Sekunde. Beim Fahren gilt das eingestellte FPS-Limit, ein niedrigeres gilt auch im Menü
static void Bildgrenze(bool bMenue)
{
	const float F = GEngine->GetGameUserSettings()->GetFrameRateLimit(), Soll = !bMenue ? F : F > 0 ? FMath::Min(F, 120.f) : 120.f; if (GEngine->GetMaxFPS() != Soll) GEngine->SetMaxFPS(Soll);
	static const bool bTest = FParse::Param(FCommandLine::Get(), TEXT("GKBildgrenze")); if (!bTest) return; static double Ab = 0; static int32 n = 0; const double J = FPlatformTime::Seconds(); if (!Ab) Ab = J; n++; if (J - Ab >= 1) { const FString Z = FString::Printf(TEXT("GK Bildgrenze: %s, Grenze %.0f, gemessen %.0f"), bMenue ? TEXT("Menü") : TEXT("Rennen"), Soll, n / (J - Ab)); UE_LOG(LogTemp, Display, TEXT("%s"), *Z); FFileHelper::SaveStringToFile(Z + LINE_TERMINATOR, *(FPaths::ProjectSavedDir() / TEXT("testfahrt.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM, &IFileManager::Get(), FILEWRITE_Append); Ab = J; n = 0; }
}
void AKartSteuerung::PlayerTick(float Dt)
{
	static const bool bHinten = FParse::Param(FCommandLine::Get(), TEXT("GKHinten")); if (bHinten && !bMenue) { static bool bDruck = false; const bool Soll = FMath::Fmod(GetWorld()->GetTimeSeconds(), 4.) > 2; if (Soll != bDruck) { bDruck = Soll; InputKey(FInputKeyEventArgs::CreateSimulated(EKeys::Q, Soll ? IE_Pressed : IE_Released, Soll ? 1.f : 0.f)); } } /* Test: hält alle vier Sekunden zwei Sekunden lang Q */
	static const bool bEnter = FParse::Param(FCommandLine::Get(), TEXT("GKEnter")); if (static float u = 0; bEnter && !bMenue) { const float v = u; u += FMath::Min(Dt, .05f); if (v < 2 && u >= 2) InputKey(FInputKeyEventArgs::CreateSimulated(EKeys::Enter, IE_Pressed, 1.f)); if (v < 2.2f && u >= 2.2f) InputKey(FInputKeyEventArgs::CreateSimulated(EKeys::Enter, IE_Released, 0.f)); } /* Test: Übersicht überspringen */
	static const bool bPauseTest = FParse::Param(FCommandLine::Get(), TEXT("GKPause")); if (bPauseTest && GetPawn() && Laden == 0) { static float u = 0; const float v = u; u += FMath::Min(Dt, .05f); if (v < 9 && u >= 9) Oeffnen(true); if (v < 11 && u >= 11) FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Screenshots/fahrtP.png"), true, false); if (u > 12) FPlatformMisc::RequestExit(false); } /* Test: Bild vom Pausenmenü */
	Super::PlayerTick(Dt); Bildgrenze(bMenue); Netz(); Zeiger(); if (Popup > 0) Popup -= Dt; else if (TArray<int32>& E = GK::Erfolge().Neu; E.Num() && Laden == 0) { PopupNr = E[0]; E.RemoveAt(0); Popup = 4.5f; Ton(TEXT("erfolg"), .6f); }
	static const bool bReihe = FCString::Strifind(FCommandLine::Get(), TEXT("GKSerie=")) != nullptr; static float Denk = 0; if (bReihe && bMenue && Laden == 0 && Seite == ESeite::Wahl) { const float a = Denk; Denk += Dt; if (a < 3 && Denk >= 3) FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrtW%d.png"), GK::Ablauf().Nummer), true, false); if (Denk > 6) { Denk = 0; Zeile = 1; Waehlen(); return; } }
	if (!Text()) UKartFenster::Getippt.Reset(); if (Kontoseite(Seite) && bMenue && Laden == 0) if (AKartFigur* K = Cast<AKartFigur>(GetPawn()); K && K->bBereit)
	{
		if (!K->bWerkstatt) K->Werkstatt(true); const auto& Li = GK::Konten().Liste; if (Seite == ESeite::Konten && Zeile != GezeigtesKonto) { GezeigtesKonto = Zeile; if (Li.IsValidIndex(Zeile) && Li[Zeile].Heil) Umziehen(Li[Zeile].Id == GK::Konten().Id ? Echt : Li[Zeile].Wer); }
	}
	Tests(Dt); if (Laden > 0) { Laden -= FMath::Min(Dt, .04f); if (Laden <= 0) { Laden = -1; UGameplayStatics::OpenLevel(this, FName(*GK::Kartenpfad(Ziel))); } return; } if (Laden < 0) return;
	static double HochUhr = 0; if (FPlatformTime::Seconds() > HochUhr) { HochUhr = FPlatformTime::Seconds() + 1; Hochskalieren(); }
	static float Bandende = -1; if (Bandende == -1) { Bandende = 0; if (FParse::Value(FCommandLine::Get(), TEXT("GKAufnahmeMenue="), Bandende)) { UAudioMixerBlueprintLibrary::StartRecordingOutput(this, Bandende); if (AKartFigur* f = Cast<AKartFigur>(GetPawn())) f->Lautstaerke(); } } if (Bandende > 0 && (Bandende -= Dt) <= 0) { Bandende = 0; UAudioMixerBlueprintLibrary::StopRecordingOutput(this, EAudioRecordingExportType::WavFile, TEXT("aufnahme"), TEXT("")); }
	if (Vorspannen(Dt)) return;
	Szene(Dt); if (GK::Ablauf().bTitel && !bSzeneDa) return;
	if (Probe == 0) { Probe = FParse::Param(FCommandLine::Get(), TEXT("GKMenue")) ? 1 : -1; int32 g; if (FParse::Value(FCommandLine::Get(), TEXT("GKGrafik="), g)) GEngine->GetGameUserSettings()->SetOverallScalabilityLevel(g), GEngine->GetGameUserSettings()->ApplyNonResolutionSettings(); }
	auto Tippe = [&](FKey k) { InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Pressed, 1.f)); InputKey(FInputKeyEventArgs::CreateSimulated(k, IE_Released, 0.f)); }; auto Foto = [](const TCHAR* N) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Screenshots/fahrt%s.png"), N), true, false); };
	// Test: klickt sich mit echten Tasten durch alle Seiten und startet zuletzt ein Rennen auf einer anderen Strecke
	if (Probe > 0)
	{
		// d runter, u hoch, r rechts, l links, e Enter, x Esc, F Bild, W warten, Großbuchstaben nach # werden getippt
		static const FString Folge = [] { FString F; return FParse::Value(FCommandLine::Get(), TEXT("GKFolge="), F) ? F : FString(TEXT("WFeFrFrFxdeFrrFrFrFxdde#t#o#mFeeWFrrFueWFxddddeFdddddddddddFxm7Fs3Fs9rFxm3FxdeddrdeWWFxFm2Fs5FxF")); }(); static int32 Stelle = 0, Halt = 0, Nr = 0; const int32 p = ++Probe;
		if (!FParse::Param(FCommandLine::Get(), TEXT("GKWerkstatt")) && --Halt < 0) { Halt = 7; if (Stelle >= Folge.Len()) { FPlatformMisc::RequestExit(false); return; } const TCHAR z = Folge[Stelle++]; if (z == 'd') Tippe(EKeys::Down); if (z == 'u') Tippe(EKeys::Up); if (z == 'r') Tippe(EKeys::Right); if (z == 'l') Tippe(EKeys::Left); if (z == 'e') Tippe(EKeys::Enter); if (z == 'x') Tippe(EKeys::Escape); if (z == '#') { const TCHAR c = Folge[Stelle++]; Tippe(FKey(*FString::Chr(FChar::ToUpper(c)))); if (FSlateApplication::IsInitialized()) FSlateApplication::Get().ProcessKeyCharEvent(FCharacterEvent(c == '_' ? ' ' : c == '<' ? 8 : c, FModifierKeysState(), 0, false)); } if (z == 'm' || z == 's') { const int32 q = Folge[Stelle++] - '0'; for (const FFeld& f : Felder) if (z == 'm' ? f.Art == 0 && f.Nr == q : f.Art == 1 && f.Nr == 1) { MausTest = z == 'm' ? f.Kasten.GetCenter() : FVector2D(FMath::Lerp(f.Kasten.Min.X, f.Kasten.Max.X, q / 10.), f.Kasten.GetCenter().Y); bTestKlick = true; } } else MausTest = FVector2D(-1, -1); if (z == 'W') Halt = 160; if (z == 'F') { Halt = 40; Foto(*FString::Printf(TEXT("M%02d"), Nr++)); } }
		static const bool bWerk = FParse::Param(FCommandLine::Get(), TEXT("GKWerkstatt")); if (bWerk && p < 2000) { Probe = p < 1000 ? 1000 : Probe; const int32 q = Probe - 1000, w = q / 100; if (q == 150) { bMenue = true; Zeige(ESeite::Werkstatt); } if (w >= 2 && w < 10 && q % 100 == 0) { GK::FStarter& I = GK::Ablauf().Ich; const int32 v = w - 2; static const int32 BUNT[24][3] = { { 0, 20, 12 }, { 1, 6, 19 }, { 16, 2, 13 }, { 21, 11, 8 }, { 24, 25, 32 }, { 25, 24, 25 }, { 26, 27, 35 }, { 35, 26, 27 }, { 30, 34, 31 }, { 34, 31, 33 }, { 33, 34, 34 }, { 31, 30, 34 }, { 28, 29, 12 }, { 29, 7, 28 }, { 32, 24, 25 }, { 27, 35, 35 }, { 24, 24, 24 }, { 25, 25, 25 }, { 26, 26, 26 }, { 30, 30, 30 }, { 31, 31, 31 }, { 32, 32, 32 }, { 33, 33, 33 }, { 35, 35, 35 } }; int32 Ab = 0; FParse::Value(FCommandLine::Get(), TEXT("GKAb="), Ab); const int32* q3 = BUNT[(Ab + v) % 24]; I = { (v * 5 + 1) % 24, q3[0], (v + 6) % 9, v % 6, q3[1], q3[2], (v + 1) % 6, v % 6, (v + 1) % 5, (v + 1) % 5 }; I.Richten(); Zeile = v % 11; if (AKartFigur* K = Cast<AKartFigur>(GetPawn())) K->Ankleiden(); } if (w >= 2 && w < 10 && q % 100 == 80) Foto(*FString::Printf(TEXT("W%d"), w - 2)); if (q > 990) FPlatformMisc::RequestExit(false); return; }
	}
	auto N = [&](std::initializer_list<FKey> L) { for (const FKey& k : L) if (WasInputKeyJustPressed(k)) return true; return false; };
	if (!bMenue)
	{
		if (N({ EKeys::Escape, EKeys::P, EKeys::Gamepad_Special_Right })) { Oeffnen(true); return; } AKartFigur* K = Cast<AKartFigur>(GetPawn()); if (K && K->Ueberblick()) { if (N({ EKeys::Enter, EKeys::SpaceBar, EKeys::Gamepad_FaceButton_Bottom, EKeys::LeftMouseButton })) K->Losgehts(); return; } static const bool bAuto = FCString::Strifind(FCommandLine::Get(), TEXT("GKCup=")) != nullptr || FCString::Strifind(FCommandLine::Get(), TEXT("GKNochmal")) != nullptr; static float Warte = 0;
		if (K && K->ZielZeit > 2 && bAuto && !FParse::Param(FCommandLine::Get(), TEXT("GKRunden")) && (Warte += Dt) > 5) { Warte = 0; static int32 Fotos = 0; Foto(*FString::Printf(TEXT("C%02d"), Fotos++)); Nach(); } else if (bAuto && !FParse::Param(FCommandLine::Get(), TEXT("GKRunden"))) return; else if (Ergebnis()) Knopfwahl(Dt); else if (K && (K->bEhrung || Online()->Gast() || K->Rennen.Regel == GK::R_SCHULE) && N({ EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom, EKeys::LeftMouseButton }) && K->ZielZeit > 2) Nach(); return;
	}
	if (Maus()) return;
	if (N({ EKeys::Escape, EKeys::Gamepad_FaceButton_Right }) || (Seite == ESeite::Pause && N({ EKeys::P, EKeys::Gamepad_Special_Right }))) { Zurueck(); return; }
	if (Text()) { Tippen(); const int32 z = Zeilen().Num(); if (N({ EKeys::Up, EKeys::Gamepad_DPad_Up })) Zeile = (Zeile + z - 1) % z; else if (N({ EKeys::Down, EKeys::Tab, EKeys::Enter, EKeys::Gamepad_DPad_Down })) Zeile = (Zeile + 1) % z; return; }
	if (Seite == ESeite::Erfolge) { const int32 z = GK::AlleErfolge().Num(); if (N({ EKeys::Up, EKeys::W, EKeys::Gamepad_DPad_Up })) WahlErfolg = (WahlErfolg + z - 1) % z; if (N({ EKeys::Down, EKeys::S, EKeys::Gamepad_DPad_Down })) WahlErfolg = (WahlErfolg + 1) % z; if (N({ EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom })) Zurueck(); return; }
	const int32 Z = Zeilen().Num(), Vorher = Zeile; if (N({ EKeys::Up, EKeys::W, EKeys::Gamepad_DPad_Up, EKeys::Gamepad_LeftStick_Up })) Zeile = (Zeile + Z - 1) % Z; if (N({ EKeys::Down, EKeys::S, EKeys::Gamepad_DPad_Down, EKeys::Gamepad_LeftStick_Down })) Zeile = (Zeile + 1) % Z; if (Zeile != Vorher) Ton(TEXT("move"), .3f);
	if (N({ EKeys::Left, EKeys::A, EKeys::Gamepad_DPad_Left, EKeys::Gamepad_LeftStick_Left })) Aendern(-1); if (N({ EKeys::Right, EKeys::D, EKeys::Gamepad_DPad_Right, EKeys::Gamepad_LeftStick_Right })) Aendern(1); if (N({ EKeys::Enter, EKeys::SpaceBar, EKeys::Gamepad_FaceButton_Bottom })) Waehlen();
}

// Nur für Testläufe: -GKHost öffnet einen Raum und startet, sobald genug da sind. -GKGast tritt über das eigene Netzwerk bei. Der Code steht dann in Saved/raum.txt
void AKartSteuerung::Tests(float Dt)
{
	static int32 Art = -1, Zahl = 1; static float t = 0; static bool Gestartet = false; const TCHAR* C = FCommandLine::Get(); if (Art < 0) { Art = FCString::Strifind(C, TEXT("GKHost")) ? 1 : FCString::Strifind(C, TEXT("GKGast")) ? 2 : 0; FParse::Value(C, TEXT("GKHost="), Zahl); } if (!Art) return; UOnline* N = Online(); t += Dt; const FString Datei = FPaths::ProjectSavedDir() / TEXT("raum.txt"); auto Foto = [](const FString& n) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Screenshots") / n + TEXT(".png"), true, false); };
	if (Art == 1) { if (N->Rolle == UOnline::ERolle::Aus && t > 1 && !Gestartet) { GK::Ablauf().Spieler = TEXT("Anna"); N->Oeffnen(); int32 r = 0; FParse::Value(C, TEXT("GKRaumart="), r); for (int32 i = 0; i < r; i++) Raumwahl(1); if (int32 o = 0; FParse::Value(C, TEXT("GKRaumort="), o)) { N->Cup = o / 3; N->Lauf = o % 3; } FParse::Value(C, TEXT("GKTeams="), N->Groesse); N->Groesse = FMath::Clamp(N->Groesse, 1, 6); FFileHelper::SaveStringToFile(N->Code, *Datei); t = 0; } if (N->Chef() && !Gestartet && t > 6 && N->Spieler.Num() > Zahl) { Gestartet = true; Foto(TEXT("raum1")); N->Starten(); } }
	else if (N->Rolle == UOnline::ERolle::Aus && t > 2 && !Gestartet) { t = 0; if (FFileHelper::LoadFileToString(Code, *Datei)) { GK::Ablauf().Spieler = TEXT("Jörg"); N->Beitreten(Code, TEXT("")); } } else if (N->Gast() && !Gestartet) { Gestartet = true; N->Bereit = true; }
	static float Bild = 0; if ((Bild += Dt) > 10) { Bild = 0; static int32 n = 0; Foto(FString::Printf(TEXT("netz%d_%02d"), Art, n++)); const AKartFigur* K = Cast<AKartFigur>(GetPawn()); FString Z = FString::Printf(TEXT("Rolle %d Phase %d Spieler %d Vorsprung %d"), (int32)N->Rolle, (int32)N->Phase, N->Spieler.Num(), N->Vorsprung) + (N->Fehler.IsEmpty() ? TEXT("") : TEXT(" Fehler ") + N->Fehler); if (K && K->bNetz) { Z += FString::Printf(TEXT(" Uhr %d"), K->Kart.Uhr); for (int32 i = 0; i < 4 && i < K->Rennen.K.Num(); i++) { const int32 q = Art == 2 && i < 2 ? 1 - i : i; Z += FString::Printf(TEXT(" | %s P%d x%.1f z%.1f Weg%.0f"), *GK::Ablauf().Fahrername(q), K->Rennen.K[q].Platz, K->Rennen.K[q].x, K->Rennen.K[q].z, K->Rennen.K[q].Weg); } Z += FString::Printf(TEXT(" Ruck %.2f Art %d"), K->NetzRuck, (int32)GK::Ablauf().Regel); } FFileHelper::SaveStringToFile(Z + LINE_TERMINATOR, *(FPaths::ProjectSavedDir() / FString::Printf(TEXT("netz%d.txt"), Art)), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM, &IFileManager::Get(), FILEWRITE_Append); }
	static const bool bZu = FCString::Strifind(C, TEXT("GKEnde=")) != nullptr; static float Ende = 0, Alles = 0; if (bZu) { if (!Ende) FParse::Value(C, TEXT("GKEnde="), Ende); if ((Alles += Dt) > Ende) FPlatformMisc::RequestExit(false); }
}

AKartAnzeige::AKartAnzeige() { if (GK_DLSS) { static ConstructorHelpers::FObjectFinder<UTexture2D> nv(TEXT("/Game/Anzeige/T_Nvidia")); Vorschau.Add(TEXT("Nvidia"), nv.Object); } static ConstructorHelpers::FObjectFinder<UTexture2D> f(TEXT("/Game/Anzeige/T_Schrift")); Schrift = f.Object; static ConstructorHelpers::FObjectFinder<UTexture2D> gl(TEXT("/Game/Anzeige/T_SchriftGlatt")); Glatt = gl.Object; for (int32 i = 1; i < GK::I_ZAHL; i++) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Item_%d"), i))) Items.Add(i, t); for (const GK::FCup& c : GK::Cups()) for (const GK::FOrt& o : c.Orte) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Vorschau_%s"), o.Name), nullptr, LOAD_NoWarn | LOAD_Quiet)) Vorschau.Add(o.Name, t); for (const TCHAR* n : { TEXT("Zeichen_Herz"), TEXT("Zeichen_Gold"), TEXT("Zeichen_Muenze"), TEXT("Logo"), TEXT("Vorschau_Kirmes") }) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_%s"), n), nullptr, LOAD_NoWarn | LOAD_Quiet)) Vorschau.Add(FString(n).Replace(TEXT("Vorschau_"), TEXT("")), t); for (int32 i = 0; i < GK::AlleFahrer().Num(); i++) if (UTexture2D* t = LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Fahrer_%d"), i), nullptr, LOAD_NoWarn | LOAD_Quiet)) Vorschau.Add(FString::Printf(TEXT("Fahrer_%d"), i), t); for (const TCHAR* b : { TEXT("S"), TEXT("P"), TEXT("X") }) for (const TCHAR* l : { TEXT("Roh"), TEXT("Bunt"), TEXT("Maske") }) Lettern.Add(LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Start_%s_%s"), b, l), nullptr, LOAD_NoWarn | LOAD_Quiet)); Helm = LoadObject<UTexture2D>(nullptr, TEXT("/Game/Anzeige/T_Helmfolge"), nullptr, LOAD_NoWarn | LOAD_Quiet); for (int32 i = 1; i < 4; i++) for (const TCHAR* e : { TEXT(""), TEXT("_Maske") }) Metall.Add(LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Platz_%d%s"), i, e), nullptr, LOAD_NoWarn | LOAD_Quiet)); for (const TCHAR* e : { TEXT("An"), TEXT("Aus"), TEXT("Maske"), TEXT("Winkel") }) Pfeil.Add(LoadObject<UTexture2D>(nullptr, *FString::Printf(TEXT("/Game/Anzeige/T_Pfeil_%s"), e), nullptr, LOAD_NoWarn | LOAD_Quiet)); PrimaryActorTick.bTickEvenWhenPaused = true; }
void AKartAnzeige::BeginPlay()
{
	Super::BeginPlay(); FString T; TSharedPtr<FJsonObject> J; if (!FFileHelper::LoadFileToString(T, *(FPaths::ProjectContentDir() / TEXT("Daten/Schrift.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) return;
	for (const auto& P : J->GetObjectField(TEXT("zeichen"))->Values) { const TArray<TSharedPtr<FJsonValue>>& a = P.Value->AsArray(); Zeichen.Add(FCString::Atoi(*FString(P.Key)), { (float)a[0]->AsNumber(), (float)a[1]->AsNumber(), (float)a[2]->AsNumber(), (float)a[3]->AsNumber() }); }
}
float AKartAnzeige::Breite(const FString& T, float H) const { float b = 0; for (TCHAR c : GK::Tr(T)) if (const FZeichen* z = Zeichen.Find(c)) b += z->Vor; return b * H / 84 * Dehnung; }
void AKartAnzeige::Text(const FString& T, float X, float Y, float H, FLinearColor F, float Lage)
{
	if (!Schrift) return; const float s = H / 84; X -= Breite(T, H) * Lage; for (TCHAR c : GK::Tr(T)) if (const FZeichen* z = Zeichen.Find(c)) { FCanvasTileItem I(FVector2D(X - 12 * s * Dehnung, Y - 26 * s), (bTinte && Glatt ? Glatt : Schrift)->GetResource(), FVector2D(z->B * s * Dehnung, 128 * s), FVector2D(z->X / 2048, z->Y / 512), FVector2D((z->X + z->B) / 2048, (z->Y + 128) / 512), F); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); X += z->Vor * s * Dehnung; }
}
void AKartAnzeige::Kasten(float X, float Y, float B, float H, FLinearColor F) { FCanvasTileItem I(FVector2D(X, Y), FVector2D(B, H), F); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); }
static FString Zeit(double t) { const int32 m = (int32)(t / 60); return FString::Printf(TEXT("%d:%05.2f"), m, t - m * 60); }
void AKartAnzeige::Karte(const AKartFigur& K)
{
	const GK::FStrecke& T = K.Strecke; double x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (int32 i = 0; i < T.N; i++) { x0 = FMath::Min(x0, T.X[i]); x1 = FMath::Max(x1, T.X[i]); z0 = FMath::Min(z0, T.Z[i]); z1 = FMath::Max(z1, T.Z[i]); }
	if (T.bArena) { x0 = z0 = -T.Aussen; x1 = z1 = T.Aussen; } const double G = 350 * M, s = G / FMath::Max(x1 - x0, z1 - z0); const FVector2D O(Canvas->ClipX - (x1 - x0) * s - 60 * M, Canvas->ClipY - (z1 - z0) * s - 165 * M); auto P = [&](double x, double z) { return O + FVector2D((x - x0) * s, (z - z0) * s); };
	auto Punkt = [&](const FVector2D& Ort, float R, FLinearColor F) { FCanvasNGonItem N(Ort, FVector2D(R), 24, F); N.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(N); };
	if (T.bArena)
	{
		for (int32 n = 0; n < 2; n++) { FCanvasNGonItem R(P(0, 0), FVector2D((T.Aussen * s + (n ? 0 : 6 * M))), 48, n ? FLinearColor(.75f, .72f, .68f, .85f) : FLinearColor(.01f, .01f, .04f, .9f)); R.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(R); }
		for (int32 i = 0; i < T.Herzen.Num(); i++) if (!(K.Rennen.HerzT[i] > 0)) { const FVector2D h = P(T.Herzen[i].x, T.Herzen[i].z); Kasten(h.X - 2.5f * M, h.Y - 2.5f * M, 5 * M, 5 * M, FLinearColor(.8f, .05f, .3f)); }
		for (const GK::FGeschoss& g : K.Rennen.G) if (g.Art == 4) { const FVector2D h = P(g.x, g.z); const float b = g.Wert > 1 ? 20 * M : 6 * M; Kasten(h.X - b / 2, h.Y - b / 2, b, b, g.Wert > 1 ? FLinearColor(1, .6f, 0) : FLinearColor(.8f, .05f, .3f)); }
	}
	else
	{
		// Helle Strecke direkt über dem Bild: Schatten, dunkler Rand, weiße Fahrbahn und die karierte Startlinie
		// Alle Dreiecke gehen in einem Rutsch an die Grafikkarte. Einzelne Linien und Punkte wären über tausend Zeichenaufrufe je Bild. Die Form ändert sich nur mit Strecke und Auflösung
		static TArray<FCanvasUVTri> Netz; static TArray<double> Stempel; const TArray<double> Neu = { (double)T.N, T.X[0], T.Z[0], T.X[T.N / 2], T.Z[T.N / 2], O.X, O.Y, s, (double)M };
		if (Neu != Stempel)
		{
			Stempel = Neu; Netz.Reset(); auto Dreieck = [&](const FVector2D& a, const FVector2D& b, const FVector2D& c, const FLinearColor& F) { FCanvasUVTri t; t.V0_Pos = a; t.V1_Pos = b; t.V2_Pos = c; t.V0_UV = t.V1_UV = t.V2_UV = FVector2D::ZeroVector; t.V0_Color = t.V1_Color = t.V2_Color = F; Netz.Add(t); };
			// An einer Abzweigung laufen zwei Linien nebeneinander, an den Enden fließen sie zusammen
			auto Lage = [&](int32 i, double e) { double d = 0; for (const GK::FStelle& g : T.Grate) { double u = FMath::Fmod(i * T.Schritt - g.s + T.Laenge, T.Laenge); if (u > g.len) continue; const double v = FMath::Clamp(FMath::Min(u, g.len - u) / 26, 0., 1.); d = v * v * (3 - 2 * v) * (g.d + e * (g.w + T.Hw[i]) * .52); } return P(T.X[i] - T.Tz[i] * d, T.Z[i] + T.Tx[i] * d); };
			for (int32 n = 0; n < 3; n++) for (int32 i = 0; i < T.N; i += 3) for (int32 e = -1; e < 2; e += 2)
			{
				double Hb; if (e > 0 && !T.Grat(i * T.Schritt, Hb) && !T.Grat((i + 3) * T.Schritt, Hb)) continue;
				const int32 j = (i + 3) % T.N; const FVector2D Ab(n == 0 ? 5 * M : 0, n == 0 ? 7 * M : 0), A0 = Lage(i, e) + Ab, B0 = Lage(j, e) + Ab; const double R = (n == 2 ? 8 : 15) * M / 2, x = B0.X >= A0.X ? R : -R, y = B0.Y >= A0.Y ? R : -R; const FLinearColor F = n == 2 ? FLinearColor(.93f, .95f, 1) : n == 1 ? FLinearColor(.015f, .012f, .06f) : FLinearColor(0, 0, 0, .35f);
				// Dieselbe Form wie die dicken Linien der Engine: zwei Quadrate an den Enden und alles dazwischen, runde Gelenke lägen ganz darin
				const FVector2D s0 = A0 + FVector2D(x, -y), s2 = A0 - FVector2D(x, y), s3 = A0 + FVector2D(-x, y), e0 = B0 + FVector2D(x, -y), e1 = B0 + FVector2D(x, y), e3 = B0 + FVector2D(-x, y); Dreieck(s2, s0, e0, F); Dreieck(s2, e1, e0, F); Dreieck(s2, e3, e1, F); Dreieck(s2, s3, e3, F);
			}
		}
		if (Netz.Num()) { FCanvasTriangleItem L(FVector2D::ZeroVector, FVector2D::ZeroVector, FVector2D::ZeroVector, GWhiteTexture); L.TriangleList = Netz; L.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(L); }
		const FVector2D S0 = P(T.X[0], T.Z[0]), Laengs = (P(T.X[4 % T.N], T.Z[4 % T.N]) - S0).GetSafeNormal(), Quer(-Laengs.Y, Laengs.X);
		for (int32 i = -2; i < 2; i++) for (int32 j = 0; j < 2; j++) { const FVector2D c = S0 + Quer * ((i + .5f) * 6 * M) + Laengs * ((j - .5f) * 6 * M); Kasten(c.X - 3 * M, c.Y - 3 * M, 6 * M, 6 * M, (i + j) & 1 ? FLinearColor(.01f, .01f, .01f) : FLinearColor::White); }
	}
	// Jeder Fahrer als runder Kopf mit farbigem Rand, der eigene oben und größer
	const GK::FAblauf& A = GK::Ablauf();
	auto Kopfbild = [&](int32 i, const FVector2D& Ort, float R, FLinearColor Rand)
	{
		Punkt(Ort + FVector2D(2, 3) * M, R + 5 * M, FLinearColor(0, 0, 0, .4f)); Punkt(Ort, R + 4 * M, Rand); const int32 F = !i ? A.Ich.Fahrer : A.Wer.IsValidIndex(i) ? A.Wer[i].Fahrer : -1;
		if (const TObjectPtr<UTexture2D>* t = Vorschau.Find(FString::Printf(TEXT("Fahrer_%d"), F))) for (int32 n = 0; n < 24; n++) { const float a = n / 24.f * 2 * PI, c = (n + 1) / 24.f * 2 * PI; const FVector2D A1(FMath::Cos(a), FMath::Sin(a)), C1(FMath::Cos(c), FMath::Sin(c)), Mitte(.5f, .48f); FCanvasTriangleItem D(Ort, Ort + A1 * R, Ort + C1 * R, Mitte, Mitte + A1 * .32f, Mitte + C1 * .32f, (*t)->GetResource()); D.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(D); } // der Kopf rund ausgeschnitten
	};
	for (int32 i = K.Rennen.K.Num() - 1; i > 0; i--) { if (K.Rennen.K[i].Raus > 0) continue; Kopfbild(i, P(K.Rennen.K[i].x, K.Rennen.K[i].z), 15 * M, K.Rennen.Regel == GK::R_TEAM ? TEAMFARBE[K.Rennen.K[i].Team] : K.Rennen.K[i].Platz == 1 ? FLinearColor(1, .85f, .1f) : FLinearColor(.35f, .75f, 1)); }
	Kopfbild(0, P(K.Kart.x, K.Kart.z), 24 * M, FLinearColor(1, .45f, .02f));
}
void AKartAnzeige::Bild(const FString& Ort, float X, float Y, float B, float H, bool An)
{
	Kasten(X - 5 * M, Y - 5 * M, B + 10 * M, H + 10 * M, An ? FLinearColor(1, .45f, .02f, .95f) : FLinearColor(.01f, .01f, .04f, .8f)); if (const TObjectPtr<UTexture2D>* t = Vorschau.Find(Ort)) { FCanvasTileItem T(FVector2D(X, Y), (*t)->GetResource(), FVector2D(B, H), FLinearColor::White); T.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(T); } else Kasten(X, Y, B, H, FLinearColor(.03f, .03f, .1f));
}
// Name mit „Early Access“-Schild. Am Startbildschirm dazu der Stand der Cups und der Urheberrechtshinweis
void AKartAnzeige::Kopf(float Y, float G, bool Start)
{
	static constexpr float BREIT = 1.2f, FLACH = .9f; // der Name steht breit und gedrungen da
	const float X = Canvas->ClipX / 2, H = Canvas->ClipY, g = Start ? 38 * M : 26 * M; const FString N = GetDefault<UGeneralProjectSettings>()->ProjectDisplayedTitle.ToString(), V = GetDefault<UGeneralProjectSettings>()->ProjectVersion, E = TEXT("EARLY ACCESS") + (Start ? TEXT(" ") + V.Left(V.Find(TEXT("."), ESearchCase::CaseSensitive, ESearchDir::FromEnd)) : FString()), A = TEXT("World Edition"); const float a = Start ? Breite(A, 46 * M) + 44 * M : 0, e = Breite(E, g), n = Breite(N, G * FLACH) * BREIT; const TObjectPtr<UTexture2D>* Lo = Start ? Vorschau.Find(TEXT("Logo")) : nullptr;
	if (Lo && bOhneLogo) {} else if (Lo) { const float LH = 172 * M * FLACH, LB = 172 * M * BREIT * (*Lo)->GetSizeX() / (*Lo)->GetSizeY(); FCanvasTileItem I(FVector2D(X - LB / 2, Y + G * 1.12f - 14 * M - LH), (*Lo)->GetResource(), FVector2D(LB, LH), FLinearColor::White); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); } else { Dehnung = BREIT; Text(N, X, Y + G * (1 - FLACH) / 2, G * FLACH, FLinearColor::White, .5f); Dehnung = 1; }
	if (Start) Text(A, X - (a + e) / 2, Y + G * 1.12f - 5 * M, 46 * M, FLinearColor(.45f, .82f, 1)); const float SX = Start ? X - (a + e) / 2 + a : X + n / 2 + 40 * M, SY = Start ? Y + G * 1.12f : Y + G * .5f - g * .5f; Kasten(SX - 22 * M, SY - 10 * M, e + 44 * M, g + 22 * M, FLinearColor(.02f, .01f, .06f, .95f)); Kasten(SX - 18 * M, SY - 6 * M, e + 36 * M, g + 14 * M, FLinearColor(1, .45f, .02f)); Text(E, SX, SY, g); if (!Start) return;
	Text(FString::Printf(TEXT("Das Spiel wächst noch: %d von 16 Cups sind fertig, die anderen kommen mit Updates."), GK::Cups().Num()), X, SY + g + 34 * M, 28 * M, FLinearColor(1, .9f, .6f), .5f);
	Text(TEXT("Copyright 2026 W-BABY. Alle Rechte vorbehalten. Entwickelt mit der Unreal Engine von Epic Games."), X, H * .977f, 17 * M, FLinearColor(.62f, .65f, .82f), .5f);
}
void AKartAnzeige::Menue(const AKartSteuerung& S)
{
	using ES = AKartSteuerung::ESeite; using EP = AKartSteuerung::EPunkt; S.Felder.Reset(); if (S.Seite == ES::Werkstatt) { Werkstatt(S); return; } if (S.Seite == ES::Erfolge) { Erfolge(S); return; } if (S.Seite == ES::Abspann) { Abspann(S); return; } if (Kontoseite(S.Seite)) { Konten(S); return; } const float B = Canvas->ClipX, H = Canvas->ClipY; const bool Wahl = S.Seite == ES::Einzeln || S.Seite == ES::Cup || S.Seite == ES::Wahl, Arena = S.Seite == ES::Einzeln && S.WahlRegel == GK::R_ARENA, Welt = S.Seite == ES::Cup && S.WahlArt == GK::A_WELT, Ganz = S.Seite != ES::Einzeln; Kasten(0, 0, B, H, FLinearColor(.005f, .003f, .02f, S.Seite == ES::Titel ? .30f : .62f)); Kopf(H * (Wahl ? .045f : S.Seite == ES::Titel ? .075f : .1f), (S.Seite == ES::Titel ? 120 : 84) * M, S.Seite == ES::Titel); const auto L = S.Zeilen(); float Y = H * (S.Seite == ES::Titel ? .32f : S.Seite == ES::Einstellungen ? .2f : .24f);
	if (S.Seite == ES::Pause) if (const AKartFigur* F = Cast<AKartFigur>(S.GetPawn())) Text(Steuerhilfe(F->bPad), B / 2, H - 104 * M, 24 * M, FLinearColor(.85f, .87f, 1), .5f);
	if (S.Seite == ES::Raum) { Raum(S); Y = H * .585f; } if (S.Angebot()) Coins(GK::Erfolge().Muenzen, B - 60 * M, 44 * M, 50 * M);
	if (S.Seite == ES::Freunde) { const UOnline* N = S.Online(); const bool Sucht = N->Rolle == UOnline::ERolle::Suche; Text(Sucht ? FString::Printf(TEXT("Suche Raum %s ..."), *N->Code) : N->Fehler, B / 2, H * .72f, 36 * M, Sucht ? FLinearColor(1, .82f, .2f) : FLinearColor(1, .35f, .25f), .5f); const bool Ep = Epos::Moeglich(); Text(Ep ? TEXT("Die vier Buchstaben reichen, zu Hause und übers Internet. Niemand muss am Router etwas einstellen.") : TEXT("Im selben Heimnetz reichen die vier Buchstaben. Übers Internet braucht ihr zusätzlich die Adresse des Gastgebers."), B / 2, H * .82f, 26 * M, FLinearColor(.8f, .82f, 1), .5f); Text(Ep ? TEXT("Die Verbindung läuft über die Epic-Dienste. Ein Epic-Konto braucht ihr dafür nicht.") : TEXT("Der Gastgeber muss dafür in seinem Router den UDP-Port 7787 auf seinen PC weiterleiten."), B / 2, H * .855f, 26 * M, FLinearColor(.8f, .82f, 1), .5f); }
	if (Wahl)
	{
		const GK::FCup& C = GK::Cups()[S.WahlCup]; const float b = 520 * M, h = b * 9 / 16, X0 = B / 2 - 1.5f * b - 40 * M; Y = H * .17f;
		if (Arena) { Bild(TEXT("Kirmes"), B / 2 - b / 2, Y, b, h, true); Text(TEXT("Kirmesplatz"), B / 2, Y + h + 16 * M, 27 * M, FLinearColor::White, .5f); }
		else if (Welt) { const int32 n = GK::Cups().Num(); const float w = (B - 160 * M) / n - 20 * M; for (int32 i = 0; i < n; i++) { const float X = 80 * M + i * (w + 20 * M); Bild(GK::Cups()[i].Orte[0].Name, X, Y, w, w * 9 / 16, true); const float g = 27 * M * FMath::Min(1.f, (w + 14 * M) / FMath::Max(1.f, Breite(GK::Cups()[i].Land, 27 * M))); Text(GK::Cups()[i].Land, X + w / 2, Y + w * 9 / 16 + 16 * M, g, FLinearColor::White, .5f); } }
		else for (int32 i = 0; i < C.Orte.Num(); i++) { const float X = X0 + i * (b + 40 * M); Bild(C.Orte[i].Name, X, Y, b, h, Ganz || i == S.WahlOrt); if (!Ganz) S.Felder.Add({ FBox2D(FVector2D(X, Y), FVector2D(X + b, Y + h)), 2, i }); Text(C.Orte[i].Titel, X + b / 2, Y + h + 16 * M, 27 * M, Ganz || i == S.WahlOrt ? FLinearColor::White : FLinearColor(.6f, .62f, .75f), .5f); }
		Y += h + 90 * M; if (S.Seite == ES::Cup) { int32 P = 0; const AKartFigur* K = Cast<AKartFigur>(S.GetPawn()); P = GK::Konten().Wert(FString::Printf(TEXT("Pokal_%s_%d"), S.WahlArt == GK::A_CUP ? C.Land : S.WahlArt == GK::A_TOUR ? TEXT("Tour") : TEXT("Welt"), K ? K->Staerke : 1)); Text(P ? FString::Printf(TEXT("Dein bester Platz: %d."), P) : FString(TEXT("Noch nicht gefahren")), B / 2, Y, 30 * M, P == 1 ? FLinearColor(1, .82f, .2f) : FLinearColor(.8f, .82f, 1), .5f); Y += 62 * M; }
		static const TCHAR* INFO[] = { TEXT("Bis ins Ziel gegen elf Gegner"), TEXT("Alle paar Sekunden holt die Kehrmaschine den Letzten. Wer übrig bleibt, gewinnt"), TEXT("Nord gegen Süd. Jeder Platz bringt Punkte, Mitspieler treffen sich nicht"), TEXT("Zweieinhalb Minuten Lebkuchenherzen sammeln und anderen abjagen. Ein Treffer kostet ein Drittel"), TEXT("Allein gegen die Uhr mit drei Energy Drinks. Deine beste Fahrt fährt als Geist mit") }; if (S.Seite == ES::Einzeln) { Text(INFO[S.WahlRegel], B / 2, Y - 14 * M, 28 * M, FLinearColor(1, .85f, .4f), .5f); Y += 44 * M; }
		if (S.Seite == ES::Wahl) { Text(TEXT("Wohin geht die Tour als Nächstes?"), B / 2, Y - 14 * M, 36 * M, FLinearColor(1, .85f, .4f), .5f); Y += 56 * M; }
		if (S.Seite == ES::Einzeln && S.WahlRegel == GK::R_ZEIT) { static FString Ort; static GK::FBestzeiten Z; const FString O = C.Orte[S.WahlOrt].Name; if (const FString Ob = GK::Konten().Id + O + FString::FromInt(GK::FBestzeiten::Stand); Ob != Ort) { Ort = Ob; Z.Laden(O); } FString T = Z.Zeiten.Num() ? TEXT("Deine Zeiten: ") : TEXT("Noch keine Zeit gefahren"); for (int32 i = 0; i < Z.Zeiten.Num(); i++) T += (i ? TEXT("   ") : TEXT("")) + Zeit(Z.Zeiten[i]); Text(T, B / 2, Y - 14 * M, 28 * M, FLinearColor(.8f, .9f, 1), .5f); Y += 44 * M; }
	}
	const float Schritt = S.Seite == ES::Raum ? (L.Num() > 7 ? 47 : 58) : L.Num() > 14 ? 43 : L.Num() > 13 ? 52 : L.Num() > 9 ? 56 : S.Seite != ES::Einzeln ? 68 : L.Num() > 6 ? 54 : 62; for (int32 i = 0; i < L.Num(); i++) { const bool An = i == S.Zeile, Feld = L[i].Punkt == EP::Name || L[i].Punkt == EP::Code || L[i].Punkt == EP::Adresse; const bool Regler = L[i].Punkt >= EP::Gesamt && L[i].Punkt <= EP::Effekte; if (An) Kasten(B / 2 - 560 * M, Y - (Schritt < 45 ? 3 : 12) * M, 1120 * M, (Schritt < 45 ? 46 : 64) * M, FLinearColor(1, .32f, .02f, .85f)); const FString Wt = TEXT("< ") + L[i].Wert + TEXT(" >"); S.Felder.Add({ FBox2D(FVector2D(B / 2 - 560 * M, Y - 12 * M), FVector2D(B / 2 + 560 * M, Y - 12 * M + FMath::Min(64.f, Schritt) * M)), 0, i, L[i].Wert.IsEmpty() || Feld ? -1.f : B / 2 + 520 * M - Breite(Wt, 40 * M) / 2 }); if (Feld) { Text(L[i].Name, B / 2 - 520 * M, Y, 40 * M); Kasten(B / 2 + 130 * M, Y - 4 * M, 400 * M, 48 * M, FLinearColor(.01f, .01f, .05f, .75f)); Text(L[i].Wert + (An && FMath::Fmod(FPlatformTime::Seconds(), 1.) < .5 ? TEXT("-") : TEXT("")), B / 2 + 148 * M, Y, 40 * M); } else if (L[i].Wert.IsEmpty()) Text(L[i].Name, B / 2, Y, 40 * M, FLinearColor::White, .5f); else if (Regler) { const float RX = B / 2 + 20 * M, RB = 360 * M, w = GK::Ablauf().Laut[(int32)L[i].Punkt - (int32)EP::Gesamt] / 10.f; Text(L[i].Name, B / 2 - 520 * M, Y, 40 * M); Kasten(RX, Y + 13 * M, RB, 14 * M, FLinearColor(.01f, .01f, .05f, .85f)); Kasten(RX, Y + 13 * M, RB * w, 14 * M, FLinearColor(1, .75f, .1f)); Kasten(RX + RB * w - 9 * M, Y + 2 * M, 18 * M, 36 * M, FLinearColor::White); Text(L[i].Wert, B / 2 + 520 * M, Y, 40 * M, FLinearColor::White, 1); S.Felder.Add({ FBox2D(FVector2D(RX, Y), FVector2D(RX + RB, Y + 40 * M)), 1, i }); } else { Text(L[i].Name, B / 2 - 520 * M, Y, 40 * M); Text(Wt, B / 2 + 520 * M, Y, 40 * M, FLinearColor::White, 1); } Y += Schritt * M; }
	if (S.Seite == ES::Titel && !GK::Konten().Hinweis.IsEmpty()) Text(GK::Konten().Hinweis, B / 2, H * .9f, 30 * M, FLinearColor(1, .5f, .35f), .5f);
	Text(S.Text() ? TEXT("Einfach tippen   Enter: weiter   Esc: zurück") : TEXT("Maus oder Pfeiltasten: auswählen und ändern   Enter: OK   Esc: zurück"), B / 2, H * .945f, 26 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Passend(const FString& T, float X, float Y, float G, float Platz, FLinearColor F, float Mitte) { Text(T, X, Y, G * FMath::Min(1.f, Platz / FMath::Max(1.f, Breite(T, G))), F, Mitte); }
void AKartAnzeige::Foto(int32 F, float x, float y, float G, FLinearColor Rand)
{
	const float r = FMath::Max(2.f, G * .035f); Kasten(x - r, y - r, G + 2 * r, G + 2 * r, Rand); if (const TObjectPtr<UTexture2D>* t = Vorschau.Find(FString::Printf(TEXT("Fahrer_%d"), F))) { FCanvasTileItem I(FVector2D(x, y), (*t)->GetResource(), FVector2D(G, G), FLinearColor::White); I.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(I); } else Kasten(x, y, G, G, FLinearColor(.06f, .08f, .2f));
}
// Sprechkarte der Fahrlehrerin: Lektion, Anweisung und darunter der Balken
void AKartAnzeige::Unterricht(const AKartFigur& K)
{
	const GK::FSchule& U = K.Schule; const GK::FKart& k = K.Kart; if (U.bFertig) return; const float W = 980 * M, HH = 168 * M, X = Canvas->ClipX / 2 - W / 2, Y = Canvas->ClipY - HH - 34 * M, T = X + 176 * M, TW = W - 200 * M; const bool Lob = !U.Satz.IsEmpty(); const int32 L = GK::FSchule::Lehrer(GK::Ablauf().Ich.Fahrer);
	Kasten(X, Y, W, HH, Lob && U.bGut ? FLinearColor(.01f, .14f, .05f, .88f) : FLinearColor(.01f, .008f, .05f, .84f)); Kasten(X, Y, 8 * M, HH, Lob && U.bGut ? FLinearColor(.2f, 1, .35f) : FLinearColor(1, .45f, .02f)); Foto(L, X + 26 * M, Y + 18 * M, 132 * M, Lob && U.bGut ? FLinearColor(.3f, 1, .4f) : FLinearColor(1, .55f, .04f));
	Text(U.Titel(), T, Y + 16 * M, 30 * M, FLinearColor(1, .82f, .3f)); for (int32 i = 0; i < GK::FSchule::LEKTIONEN; i++) { FCanvasNGonItem P(FVector2D(X + W - (30 + (GK::FSchule::LEKTIONEN - 1 - i) * 34) * M, Y + 30 * M), FVector2D(11 * M), 24, U.Kann >> i & 1 ? FLinearColor(.2f, 1, .35f) : i == U.Lektion ? FLinearColor(1, .6f, .06f) : FLinearColor(.35f, .37f, .5f)); Canvas->DrawItem(P); }
	const float An = U.Anteil(k, K.Werte); const bool Start = U.Lektion == GK::FSchule::START && !Lob && k.Uhr < 0; Passend(U.Text(k, K.Werte, K.bPad), T, Y + (An >= 0 || Start ? 58 : 74) * M, 42 * M, TW);
	const float BY = Y + 122 * M, BH = 22 * M; if (An >= 0) { Kasten(T, BY, TW, BH, FLinearColor(.1f, .11f, .2f, .9f)); Kasten(T, BY, TW * An, BH, U.Lektion == GK::FSchule::DRIFT_UEBEN ? An < 1 ? FLinearColor(1, .42f, .08f) : FLinearColor(.03f, .6f, 1) : FLinearColor(1, .7f, .1f)); if (U.Lektion == GK::FSchule::MUENZEN) for (int32 i = 1; i < GK::FSchule::GENUG; i++) Kasten(T + TW * i / GK::FSchule::GENUG - 2 * M, BY, 4 * M, BH, FLinearColor(.01f, .008f, .05f)); }
	if (Start) { auto Bei = [&](float u) { return T + TW * FMath::Clamp((u + 180) / 180, 0.f, 1.f); }; Kasten(T, BY, TW, BH, FLinearColor(.45f, .04f, .03f, .9f)); Kasten(Bei(-62), BY, Bei(-16) - Bei(-62), BH, FLinearColor(.08f, .8f, .2f)); if (k.Vorher & GK::GAS) Kasten(Bei(k.Uhr - (float)k.Gehalten * 60), BY + 7 * M, Bei(k.Uhr) - Bei(k.Uhr - (float)k.Gehalten * 60), 8 * M, FLinearColor::White); Kasten(Bei(k.Uhr) - 4 * M, BY - 7 * M, 8 * M, BH + 14 * M, FLinearColor::White); } // grün: hier Gas geben
}
// Der Führerschein am Ende der Fahrschule: Foto, Name, Nummer des Kontos und je bestandener Lektion eine Klasse
void AKartAnzeige::Schein(const AKartFigur& K)
{
	const GK::FSchule& U = K.Schule; const GK::FStarter& Ich = GK::Ablauf().Ich; const float B = Canvas->ClipX, H = Canvas->ClipY, W = 1080 * M, HH = 620 * M, X = B / 2 - W / 2, Y = H * .13f; const FLinearColor Tinte(.02f, .03f, .12f), Klein(.28f, .2f, .32f), Blau(.02f, .06f, .3f);
	Kasten(X + 12 * M, Y + 14 * M, W, HH, FLinearColor(0, 0, 0, .45f)); Kasten(X, Y, W, HH, FLinearColor(.93f, .74f, .78f)); Kasten(X + 10 * M, Y + 10 * M, W - 20 * M, HH - 20 * M, FLinearColor(.97f, .85f, .87f));
	for (int32 l = 0; l < 14; l++) { FVector2D Alt; for (int32 i = 0; i <= 60; i++) { const float u = i / 60.f; const FVector2D P(X + 14 * M + u * (W - 28 * M), Y + HH * .56f + FMath::Sin(u * 13 + l * .45f) * (30 + l * 12) * M); if (i) { FCanvasLineItem Z(Alt, P); Z.SetColor(FLinearColor(.75f, .3f, .5f, .28f)); Z.LineThickness = 1.6f * M; Canvas->DrawItem(Z); } Alt = P; } } // feines Linienmuster wie auf echten Ausweisen
	Kasten(X + 10 * M, Y + 10 * M, W - 20 * M, 96 * M, Blau); Kasten(X + 10 * M, Y + 106 * M, W - 20 * M, 6 * M, FLinearColor(1, .55f, .04f)); Text(TEXT("SPX-Führerschein"), X + 40 * M, Y + 28 * M, 60 * M); static const FLinearColor F[3] = { FLinearColor(.01f, .01f, .01f), FLinearColor(.8f, .01f, .01f), FLinearColor(1, .65f, 0) }; for (int32 i = 0; i < 3; i++) Kasten(X + W - 150 * M, Y + (28 + i * 20) * M, 100 * M, 20 * M, F[i]);
	Foto(Ich.Fahrer, X + 44 * M, Y + 146 * M, 270 * M, Tinte); const float T = X + 360 * M; bTinte = true; auto Zeile = [&](const FString& N, const FString& w, float y, float G) { Text(N, T, Y + y * M, 22 * M, Klein); Passend(w, T, Y + (y + 26) * M, G * M, 550 * M, Tinte); }; const FVector2D St(X + W - 92 * M, Y + 196 * M); const FLinearColor Rot(.72f, .03f, .07f), Papier(.97f, .85f, .87f); for (int32 i = 0; i < 4; i++) { static const float r[4] = { 68, 62, 58, 55 }; FCanvasNGonItem N(St, FVector2D(r[i] * M), 48, i % 2 ? Papier : Rot); Canvas->DrawItem(N); } // Stempel
	Text(TEXT("SPX"), St.X, St.Y - 32 * M, 44 * M, Rot, .5f); Passend(TEXT("bestanden"), St.X, St.Y + 14 * M, 20 * M, 98 * M, Rot, .5f); Zeile(TEXT("Name"), GK::Konten().Name, 140, 62); Zeile(TEXT("Beruf"), GK::AlleFahrer()[Ich.Fahrer].Beruf, 244, 38); Text(TEXT("Ausgestellt am"), T + 350 * M, Y + 244 * M, 22 * M, Klein); Text(FDateTime::Now().ToString(TEXT("%d.%m.%Y")), T + 350 * M, Y + 270 * M, 38 * M, Tinte); Zeile(TEXT("Fahrschule"), GK::AlleFahrer()[GK::FSchule::Lehrer(Ich.Fahrer)].Name, 330, 38); Text(TEXT("Nummer"), T + 350 * M, Y + 330 * M, 22 * M, Klein); Text(TEXT("SPX-") + GK::Konten().Id.Left(6), T + 350 * M, Y + 356 * M, 38 * M, Tinte);
	bTinte = false; static const TCHAR* L[] = { TEXT("Startschub"), TEXT("Driften"), TEXT("Münzen"), TEXT("Items") }; for (int32 i = 0; i < 4; i++) { const bool Da = U.Kann >> i & 1; const float KX = X + (44 + i * 250) * M, KY = Y + 456 * M; Kasten(KX, KY, 236 * M, 118 * M, Da ? FLinearColor(.05f, .42f, .14f) : FLinearColor(.5f, .4f, .45f)); Text(FString::Printf(TEXT("Klasse %d"), i + 1), KX + 18 * M, KY + 16 * M, 24 * M, FLinearColor(.85f, 1, .85f)); Passend(L[i], KX + 18 * M, KY + 50 * M, 38 * M, 200 * M); if (!Da) Text(TEXT("noch üben"), KX + 218 * M, KY + 16 * M, 22 * M, FLinearColor::White, 1); }
	if (K.bErstmals) Text(FString::Printf(TEXT("Startgeld: +%d SPX Coins"), GK::FSchule::LOHN), B / 2, Y + HH + 34 * M, 46 * M, FLinearColor(1, .82f, .2f), .5f); Text(TEXT("Enter: zum Hauptmenü"), B / 2, Y + HH + (K.bErstmals ? 96 : 40) * M, 32 * M, FLinearColor(.85f, .87f, 1), .5f);
}
// Kontenliste und neues Konto. Rechts daneben dreht sich der Fahrer mit seinem Fahrzeug
void AKartAnzeige::Konten(const AKartSteuerung& S)
{
	using EP = AKartSteuerung::EPunkt; const GK::FKonten& Ko = GK::Konten(); const bool Neu = S.Seite == AKartSteuerung::ESeite::KontoNeu, Erst = Neu && !Ko.Liste.Num(); const float H = Canvas->ClipY, X = 70 * M, W = 860 * M; const auto L = S.Zeilen(); const FLinearColor Gelb(1, .85f, .4f), Blass(.8f, .82f, 1), Orange(1, .32f, .02f, .85f);
	const FLinearColor RahmenAn(1, .55f, .04f), RahmenAus(.75f, .78f, .9f, .55f); Kasten(0, 0, W + 2 * X, H, FLinearColor(.005f, .003f, .02f, .7f));
	if (S.Seite == AKartSteuerung::ESeite::Schule) // direkt nach dem Anlegen: Einladung in die Fahrschule
	{
		const int32 P = GK::FSchule::Lehrer(GK::Ablauf().Ich.Fahrer); Passend(FString::Printf(TEXT("Hallo %s!"), *Ko.Name), X, H * .05f, 84 * M, W); Passend(TEXT("Dein Konto ist fertig. Lust auf eine Runde Fahrschule?"), X, H * .14f, 34 * M, W, Gelb); Foto(P, X, H * .22f, 250 * M, RahmenAn);
		Passend(GK::AlleFahrer()[P].Name, X + 290 * M, H * .22f, 44 * M, W - 290 * M); static const TCHAR* Z[] = { TEXT("Startschub zur richtigen Zeit"), TEXT("Driften mit Funkenflug"), TEXT("Münzen sammeln und Items werfen") }; for (int32 i = 0; i < 3; i++) { FCanvasNGonItem N(FVector2D(X + 302 * M, H * .22f + (92 + i * 48) * M), FVector2D(8 * M), 20, RahmenAn); Canvas->DrawItem(N); Passend(Z[i], X + 326 * M, H * .22f + (76 + i * 48) * M, 32 * M, W - 326 * M, Blass); }
		Passend(FString::Printf(TEXT("Dauert gut eine Minute. Zum Führerschein gibt es %d SPX Coins."), GK::FSchule::LOHN), X, H * .22f + 286 * M, 30 * M, W, FLinearColor(.45f, 1, .5f)); float y = H * .56f; for (int32 i = 0; i < L.Num(); i++) { S.Felder.Add({ FBox2D(FVector2D(X - 20 * M, y), FVector2D(X + W + 20 * M, y + 64 * M)), 0, i }); if (i == S.Zeile) Kasten(X - 20 * M, y, W + 40 * M, 64 * M, Orange); Text(L[i].Name, X, y + 11 * M, 42 * M); y += 72 * M; }
		Passend(TEXT("Du findest die Fahrschule später auch im Hauptmenü."), X, y + 16 * M, 26 * M, W, Blass); if (!Ko.Hinweis.IsEmpty()) Passend(Ko.Hinweis, X, H * .905f, 28 * M, W, FLinearColor(1, .45f, .3f)); Text(TEXT("Maus oder Pfeiltasten: auswählen   Enter: OK"), X, H * .945f, 26 * M, Blass); return;
	}
	 Passend(Erst ? TEXT("Willkommen bei SpazzerX!") : Neu ? TEXT("Neues Konto") : TEXT("Wer fährt?"), X, H * .05f, 84 * M, W, FLinearColor::White);
	Passend(Erst ? TEXT("Leg zuerst dein Konto an. Darin speichert das Spiel alles, was du erreichst.") : TEXT("Jedes Konto hat eigene Coins, Teile, Cups, Bestzeiten und Achievements."), X, H * .14f, 30 * M, W, Gelb); float Y = H * .205f;
	auto Knopf = [&](int32 i, float h) { const bool An = i == S.Zeile; S.Felder.Add({ FBox2D(FVector2D(X - 20 * M, Y), FVector2D(X + W + 20 * M, Y + h)), 0, i, L[i].Punkt == EP::Fahrer ? X + W - Breite(TEXT("< ") + L[i].Wert + TEXT(" >"), 38 * M) / 2 : -1.f }); if (An) Kasten(X - 20 * M, Y, W + 40 * M, h, Orange); return An; };
	const float Karte = Ko.Liste.Num() > 4 ? 96 * M : 120 * M;
	for (int32 i = 0; i < L.Num(); i++)
	{
		const EP P = L[i].Punkt;
		if (P == EP::KontoWahl)
		{
			const GK::FKontoInfo& k = Ko.Liste[i]; const float h = Karte - 10 * M, F = h - 20 * M; Kasten(X - 20 * M, Y, W + 40 * M, h, FLinearColor(.05f, .06f, .16f, .75f)); Knopf(i, h); if (k.Heil) Foto(k.Wer.Fahrer, X, Y + 10 * M, F, k.Id == Ko.Id ? RahmenAn : RahmenAus); else { Kasten(X, Y + 10 * M, F, F, FLinearColor(.3f, .03f, .02f)); Text(TEXT("!"), X + F / 2, Y + 10 * M + F * .14f, F * .72f, FLinearColor(1, .6f, .5f), .5f); } const float TX = X + F + 30 * M;
			Text(k.Name, TX, Y + h * .5f - 40 * M, 44 * M, k.Heil || i == S.Zeile ? FLinearColor::White : FLinearColor(1, .5f, .4f)); Passend(k.Heil ? FString::Printf(TEXT("%d SPX Coins   %d von 16 Ländern   %d Achievements"), k.Muenzen, k.Cups, k.Erfolge) : FString(TEXT("Lässt sich nicht öffnen. Die Dateien bleiben liegen.")), TX, Y + h * .5f + 10 * M, 26 * M, X + W - TX, Blass);
			if (k.Id == Ko.Id) { const FString A = TEXT("angemeldet"); const float b = Breite(A, 24 * M); Kasten(X + W - b - 28 * M, Y + h * .5f - 36 * M, b + 28 * M, 36 * M, FLinearColor(.05f, .5f, .14f, .95f)); Text(A, X + W - 14 * M, Y + h * .5f - 31 * M, 24 * M, FLinearColor::White, 1); } Y += Karte; continue;
		}
		if (P == EP::Name) { const bool An = Knopf(i, 64 * M); Text(L[i].Name, X, Y + 12 * M, 38 * M); const float FX = X + W - 470 * M; Kasten(FX, Y + 7 * M, 470 * M, 50 * M, FLinearColor(.01f, .01f, .05f, .85f)); const bool Leer = L[i].Wert.IsEmpty(), Strich = An && FMath::Fmod(FPlatformTime::Seconds(), 1.) < .5; if (Leer && !An) Text(FString::Printf(TEXT("Spieler %d"), Ko.Liste.Num() + 1), FX + 16 * M, Y + 12 * M, 38 * M, FLinearColor(.5f, .52f, .65f)); else Text(L[i].Wert + (Strich ? TEXT("-") : TEXT("")), FX + 16 * M, Y + 12 * M, 38 * M); Y += 70 * M; continue; }
		if (P == EP::Fahrer)
		{
			const int32 F = GK::Ablauf().Ich.Fahrer; Knopf(i, 64 * M); Text(L[i].Name, X, Y + 12 * M, 38 * M); Text(TEXT("< ") + L[i].Wert + TEXT(" >"), X + W, Y + 12 * M, 38 * M, FLinearColor::White, 1); Y += 84 * M; const int32 n = GK::AlleFahrer().Num(), Sp = 8; const float Sch = (W + 12 * M) / Sp, G = Sch - 12 * M;
			for (int32 f = 0; f < n; f++) { const float x = X + f % Sp * Sch, y = Y + f / Sp * Sch; Foto(f, x, y, G, f == F ? RahmenAn : RahmenAus); S.Felder.Add({ FBox2D(FVector2D(x, y), FVector2D(x + G, y + G)), 5, f }); } Y += (n + Sp - 1) / Sp * Sch + 4 * M; Passend(FString(GK::AlleFahrer()[F].Beruf) + TEXT(". Alle Fahrer sind gleich gut."), X, Y, 28 * M, W, Gelb); Y += 50 * M; continue;
		}
		Knopf(i, 58 * M); Text(L[i].Name, X, Y + 9 * M, 38 * M); Y += 62 * M;
	}
	if (Neu) { Y += 14 * M; Passend(TEXT("Alles bleibt auf diesem PC. Du brauchst kein Passwort und keine E-Mail."), X, Y, 26 * M, W, Blass); Y += 38 * M; if (Ko.bAlt && (GK::Erfolge().Muenzen || GK::Erfolge().Frei.Num())) Passend(FString::Printf(TEXT("Dein bisheriger Spielstand kommt mit: %d SPX Coins und %d Achievements."), GK::Erfolge().Muenzen, GK::Erfolge().Frei.Num()), X, Y, 26 * M, W, FLinearColor(.45f, 1, .5f)); }
	if (!Ko.Hinweis.IsEmpty()) Passend(Ko.Hinweis, X, H * .905f, 28 * M, W, FLinearColor(1, .45f, .3f)); Text(S.Text() ? Erst ? TEXT("Einfach tippen   Enter: weiter") : TEXT("Einfach tippen   Enter: weiter   Esc: zurück") : Erst || !Ko.Da() ? TEXT("Maus oder Pfeiltasten: auswählen   Enter: OK") : TEXT("Maus oder Pfeiltasten: auswählen   Enter: OK   Esc: zurück"), X, H * .945f, 26 * M, Blass);
}
void AKartAnzeige::Werkstatt(const AKartSteuerung& S)
{
	const float H = Canvas->ClipY, X = 70 * M, W = 860 * M; const GK::FStarter& I = GK::Ablauf().Ich; const auto L = S.Zeilen(); Kasten(0, 0, W + 2 * X, H, FLinearColor(.005f, .003f, .02f, .66f)); Text(TEXT("Werkstatt"), X, H * .055f, 84 * M); Coins(GK::Erfolge().Muenzen, X + W, H * .088f, 50 * M); float Y;
	Y = H * .175f; const float Z = 50 * M, G = 34 * M;
	for (int32 i = 0; i < L.Num(); i++)
	{
		const bool An = i == S.Zeile; const int32 T = (int32)L[i].Punkt - (int32)AKartSteuerung::EPunkt::Kart; const bool Teil = T >= 0 && T < GK::T_ZAHL, Frei = !Teil || GK::Erfolge().TeilFrei((GK::ETeil)T, I.Teil((GK::ETeil)T)); const FString Wt = TEXT("< ") + L[i].Wert + TEXT(" >");
		S.Felder.Add({ FBox2D(FVector2D(X - 20 * M, Y - 8 * M), FVector2D(X + W + 20 * M, Y + 41 * M)), 0, i, L[i].Wert.IsEmpty() ? -1.f : X + W - Breite(Wt, G) / 2 }); if (An) Kasten(X - 20 * M, Y - 8 * M, W + 40 * M, 49 * M, FLinearColor(1, .32f, .02f, .85f));
		const FLinearColor Gelb(1, .82f, .2f); Text(L[i].Name, X, Y, G, L[i].Punkt == AKartSteuerung::EPunkt::Kaufen && !An ? Gelb : FLinearColor::White); if (!L[i].Wert.IsEmpty()) { Text(Wt, X + W, Y, G, Frei ? FLinearColor::White : An ? FLinearColor(1, .95f, .6f) : Gelb, 1); if (!Frei) Zeichen_(TEXT("Zeichen_Muenze"), X + W - Breite(Wt, G) - 44 * M, Y - 2 * M, 36 * M); } Y += Z;
	}
	{
		const AKartSteuerung::EPunkt P = L[FMath::Clamp(S.Zeile, 0, L.Num() - 1)].Punkt; const int32 T = (int32)P - (int32)AKartSteuerung::EPunkt::Kart; FString Zl = TEXT("Zurück zum Hauptmenü"); if (P == AKartSteuerung::EPunkt::Fahrer) Zl = FString(GK::AlleFahrer()[I.Fahrer].Beruf) + TEXT(". Alle Fahrer sind gleich gut."); else if (T >= 0 && T < GK::T_ZAHL) Zl = GK::TeilInfo((GK::ETeil)T, I.Teil((GK::ETeil)T));
		if (P == AKartSteuerung::EPunkt::Kaufen) { const auto K = S.Angebot(); const int32 Fehlt = K.Preis - GK::Erfolge().Muenzen; Zl = Fehlt > 0 ? FString::Printf(TEXT("Dir fehlen noch %d SPX Coins. Du findest sie auf allen Strecken."), Fehlt) : K.Teil <= GK::T_HECK ? FString(TEXT("Du bekommst Karosserie, Front und Heck davon.")) : FString(TEXT("Gehört dann für immer dir.")); }
		Y += 6 * M; Text(Zl, X, Y, 28 * M * FMath::Min(1.f, W / FMath::Max(1.f, Breite(Zl, 28 * M))), FLinearColor(1, .85f, .4f)); Y += 50 * M;
	}
	static const TCHAR* WERT[8] = { TEXT("Tempo"), TEXT("Beschleunigung"), TEXT("Lenkung"), TEXT("Gewicht"), TEXT("Im Gras"), TEXT("Im Wasser"), TEXT("Auf Eis"), TEXT("Driftschub") };
	for (int32 i = 0; i < 8; i++)
	{
		const double Wt = i < 4 ? I.Wert(i) * .09 : i < 7 ? I.Belag(i - 4) * .1 : (I.Lade() - 1) * 1.1; const FLinearColor Fb = Wt > .01 ? FLinearColor(.12f, .75f, .2f) : FLinearColor(1, .3f, .06f); const float SX = X + (i / 4) * (W / 2 + 35 * M), SY = Y + (i % 4) * 36 * M, Tx = i < 4 ? 225 * M : 165 * M, BX = SX + Tx, BW = W / 2 + (i < 4 ? 20 : -35) * M - Tx;
		Text(WERT[i], SX, SY, 26 * M, FLinearColor(.85f, .87f, 1)); Kasten(BX, SY + 6 * M, BW, 18 * M, FLinearColor(.05f, .05f, .14f, .9f)); const float e = BW * FMath::Clamp((float)Wt, -.5f, .5f); if (FMath::Abs(e) > 1) Kasten(BX + BW / 2 + FMath::Min(0.f, e), SY + 6 * M, FMath::Abs(e), 18 * M, Fb); Kasten(BX + BW / 2 - M, SY + 2 * M, 2 * M, 26 * M, FLinearColor(1, 1, 1, .5f));
	}
	Text(TEXT("Maus oder Pfeiltasten: auswählen und ändern   Esc: fertig"), X, H * .945f, 26 * M, FLinearColor(.8f, .82f, 1));
}
// Der Regenbogenhelm hat eine Bildfolge aus dem echten Modell: 48 Bilder in 8 x 6 Feldern, im selben Takt wie der Helm auf dem Kopf
bool AKartAnzeige::Helmfolge(int32 I, FVector2D Ort, float G, float D)
{
	if (I != GK::I_SCHIRM || !Helm) return false; const int32 b = (int32)(FMath::Frac(FMath::Fmod(FPlatformTime::Seconds(), 1000.) * .9) * 48) % 48; const FVector2D F(1 / 8., 1 / 6.), A = FVector2D(b % 8, b / 8) * F, R(.5 / 2048, .5 / 1536);
	FCanvasTileItem T(Ort, Helm->GetResource(), FVector2D(G, G), A + R, A + F - R, FLinearColor(1, 1, 1, D)); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T); return true;
}
// 1., 2. und 3. Platz aus Gold, Silber und Bronze. Alle paar Sekunden läuft ein Licht über das Metall, dazu blitzt ein Stern
void AKartAnzeige::Platzziffer(int32 Platz, float X, float Y, float H)
{
	const int32 k = (Platz - 1) * 2; if (!Metall.IsValidIndex(k + 1) || !Metall[k] || !Metall[k + 1]) return; static constexpr float BREIT[3] = { 368, 420, 420 }; const float s = H / 84, t = FMath::Fmod(GetWorld()->GetTimeSeconds(), 2.8f); const FVector2D O(X - 12 * s, Y - 26 * s), G(BREIT[Platz - 1] / 4 * s, 128 * s);
	FCanvasTileItem I(O, Metall[k]->GetResource(), G, FVector2D(0, 0), FVector2D(1, 1), FLinearColor::White); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); if (t > 1.1f) return;
	const float L = FMath::Lerp(-.35f, 1.35f, FMath::SmoothStep(0.f, .9f, t)); TArray<FCanvasUVTri> D; static constexpr float KANTE[7][2] = { { -.24f, 0 }, { -.10f, .07f }, { .02f, .30f }, { .13f, 0 }, { .17f, 0 }, { .20f, .16f }, { .23f, 0 } };
	for (int32 i = 0; i < 6; i++) { auto P = [&](int32 n, float v) { return FVector2D(L + KANTE[n][0] + (.5f - v) * .55f, v); }; const FVector2D p[4] = { P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1) }; auto F = [&](int32 n) { const float f = KANTE[n][1]; return FLinearColor(f, f * .96f, f * .82f, 1); }; const FLinearColor f[4] = { F(i), F(i + 1), F(i + 1), F(i) }; for (int32 j = 1; j < 3; j++) { FCanvasUVTri x; x.V0_UV = p[0]; x.V1_UV = p[j]; x.V2_UV = p[j + 1]; x.V0_Pos = O + G * p[0]; x.V1_Pos = O + G * p[j]; x.V2_Pos = O + G * p[j + 1]; x.V0_Color = f[0]; x.V1_Color = f[j]; x.V2_Color = f[j + 1]; D.Add(x); } }
	FCanvasTriangleItem Li(D, Metall[k + 1]->GetResource()); Li.BlendMode = SE_BLEND_Additive; Canvas->DrawItem(Li);
	if (const float a = (t - .45f) / .6f; a > 0 && a < 1) { D.Reset(); const float h = FMath::Sin(a * UE_PI), g = 26 * s * h; const FVector2D C = O + G * FVector2D(.57f, .28f); auto Ecke = [&](FVector2D p, FVector2D q, FVector2D r, float f, float e) { FCanvasUVTri x; x.V0_Pos = p; x.V1_Pos = q; x.V2_Pos = r; x.V0_Color = FLinearColor(f, f, f * .9f, 1); x.V1_Color = x.V2_Color = FLinearColor(e, e, e * .9f, 1); D.Add(x); }; for (int32 i = 0; i < 8; i++) { const float w = a * 1.2f + i * UE_PI / 4; const FVector2D u(FMath::Cos(w), FMath::Sin(w)), m(-u.Y, u.X); const float l = g * (i % 2 ? .4f : 1); Ecke(C + u * l, C + m * g * .06f, C - m * g * .06f, 0, h); } FCanvasTriangleItem S(D, GWhiteTexture); S.BlendMode = SE_BLEND_Additive; Canvas->DrawItem(S); }
}
void AKartAnzeige::ItemBild(int32 I, float X, float Y, float G, float D) { if (Helmfolge(I, FVector2D(X, Y), G, D)) return; if (const TObjectPtr<UTexture2D>* t = Items.Find(I)) { FCanvasTileItem T(FVector2D(X, Y), (*t)->GetResource(), FVector2D(G, G), FLinearColor(1, 1, 1, D)); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T); } }
// Münzbild mit Zahl, rechtsbündig
void AKartAnzeige::Coins(int32 n, float X, float Y, float G) { const FString T = FString::FromInt(n); Text(T, X, Y, G, FLinearColor(1, .82f, .2f), 1); Zeichen_(TEXT("Zeichen_Muenze"), X - Breite(T, G) - G * 1.28f, Y - G * .06f, G * 1.12f); }
void AKartAnzeige::Zeichen_(const TCHAR* N, float X, float Y, float G) { if (const TObjectPtr<UTexture2D>* t = Vorschau.Find(N)) { FCanvasTileItem T(FVector2D(X, Y), (*t)->GetResource(), FVector2D(G, G), FLinearColor::White); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T); } }
static const FLinearColor MEDAILLE[3] = { FLinearColor(1, .62f, .06f), FLinearColor(.62f, .7f, .8f), FLinearColor(.72f, .32f, .1f) };
// Logo von NVIDIA, unverändert und immer auf ruhigem Weiß mit dem vorgeschriebenen Abstand, der Rand gehört schon zum Bild
void AKartAnzeige::Marke(float X, float Y, float Breit, float Deck) { if (const TObjectPtr<UTexture2D>* t = Vorschau.Find(TEXT("Nvidia")); t && *t) { FCanvasTileItem I(FVector2D(X - Breit / 2, Y - Breit / 8), (*t)->GetResource(), FVector2D(Breit, Breit / 4), FLinearColor(1, 1, 1, Deck)); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); } }
// Mitwirkende und die Nennungen, die die Lizenzen verlangen
void AKartAnzeige::Abspann(const AKartSteuerung& S)
{
	const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2; Kasten(0, 0, B, H, FLinearColor(.005f, .003f, .02f, .78f)); Text(TEXT("Mitwirkende"), X, H * .05f, 72 * M, FLinearColor::White, .5f); float Y = H * .17f;
	auto Zeile = [&](const TCHAR* T, float G, FLinearColor F, float Ab) { Text(T, X, Y, G * M, F, .5f); Y += Ab * M; }; const FLinearColor Gelb(1, .82f, .2f), Hell(.8f, .82f, 1);
	Zeile(TEXT("SpazzerX, World Edition"), 44, Gelb, 62); Zeile(TEXT("Copyright 2026 W-BABY. Alle Rechte vorbehalten."), 30, FLinearColor::White, 44); Zeile(TEXT("Fahrer, Karts, Strecken, Items und Musik sind eigene Ideen."), 26, Hell, 78);
	Zeile(TEXT("Technik"), 44, Gelb, 62); Zeile(TEXT("Entwickelt mit der Unreal Engine von Epic Games. Online-Räume laufen über die Epic Online Services."), 26, FLinearColor::White, 40);
	if (GK_HOCH) Zeile(TEXT("Hochskalierung und Zwischenbilder: AMD FidelityFX Super Resolution (FSR)"), 26, FLinearColor::White, 40); Zeile(TEXT("Schrift: Titan One von Rodrigo Fuenzalida. Instrumente: MuseScore General."), 26, FLinearColor::White, 64);
	if (GK_DLSS) { Y += 84 * M; Kasten(X - 380 * M, Y - 95 * M, 760 * M, 190 * M, FLinearColor::Black); Marke(X, Y, 760 * M); Y += 124 * M; Zeile(TEXT("Dieses Spiel nutzt NVIDIA DLSS und NVIDIA Reflex."), 28, FLinearColor::White, 40); Zeile(TEXT("NVIDIA, das NVIDIA-Logo und DLSS sind Marken der NVIDIA Corporation."), 22, Hell, 40); }
	Text(TEXT("Alle Lizenztexte liegen im Ordner „Lizenzen“ neben dem Spiel."), X, H * .895f, 24 * M, Hell, .5f);
	S.Felder.Add({ FBox2D(FVector2D(X - 420 * M, H * .93f), FVector2D(X + 420 * M, H * .985f)), 4, 0 }); Text(TEXT("Esc: zurück"), X, H * .945f, 26 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Erfolge(const AKartSteuerung& S)
{
	const TArray<GK::FErfolg>& A = GK::AlleErfolge(); const GK::FErfolge& E = GK::Erfolge(); const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2 - 720 * M; Kasten(0, 0, B, H, FLinearColor(.005f, .003f, .02f, .72f)); int32 n = 0; for (const GK::FErfolg& e : A) n += E.Hat(e); Text(TEXT("Achievements"), X, H * .05f, 72 * M); Text(FString::Printf(TEXT("%d von %d"), n, A.Num()), X + 1440 * M, H * .07f, 44 * M, FLinearColor(1, .82f, .2f), 1);
	const int32 Da = 9, Ab = FMath::Clamp(S.WahlErfolg - Da / 2, 0, A.Num() - Da); float Y = H * .16f; for (int32 i = Ab; i < Ab + Da; i++)
	{
		const GK::FErfolg& e = A[i]; const bool Hat = E.Hat(e), Geheim = e.Geheim && !Hat; const float h = 82 * M; S.Felder.Add({ FBox2D(FVector2D(X, Y), FVector2D(X + 1440 * M, Y + h)), 3, i }); Kasten(X, Y, 1440 * M, h, i == S.WahlErfolg ? FLinearColor(1, .32f, .02f, .5f) : FLinearColor(.02f, .02f, .07f, .75f)); FLinearColor F = MEDAILLE[e.Stufe]; if (!Hat) F = FLinearColor(.12f, .13f, .2f); FCanvasNGonItem R(FVector2D(X + 48 * M, Y + h / 2), FVector2D(26 * M), 28, F); Canvas->DrawItem(R); if (Hat) Text(TEXT("OK"), X + 48 * M, Y + h / 2 - 12 * M, 24 * M, FLinearColor(.02f, .02f, .05f), .5f);
		Text(Geheim ? TEXT("Geheim") : e.Name, X + 100 * M, Y + 10 * M, 34 * M, Hat ? FLinearColor::White : FLinearColor(.7f, .72f, .82f)); Text(Geheim ? TEXT("Finde heraus, wofür es das gibt") : e.Text, X + 100 * M, Y + 47 * M, 25 * M, FLinearColor(.65f, .7f, .9f));
		if (e.Ziel > 1) { const int32 v = E.Ist(e); Kasten(X + 1130 * M, Y + 50 * M, 280 * M, 14 * M, FLinearColor(.05f, .05f, .14f)); Kasten(X + 1130 * M, Y + 50 * M, 280 * M * v / e.Ziel, 14 * M, FLinearColor(1, .5f, .04f)); Text(FString::Printf(TEXT("%d/%d"), v, e.Ziel), X + 1410 * M, Y + 14 * M, 26 * M, FLinearColor::White, 1); } Y += h + 8 * M;
	}
	S.Felder.Add({ FBox2D(FVector2D(B / 2 - 420 * M, H * .93f), FVector2D(B / 2 + 420 * M, H * .985f)), 4, 0 }); Text(TEXT("Pfeiltasten oder Mausrad: blättern   Esc: zurück"), B / 2, H * .945f, 26 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Raum(const AKartSteuerung& S)
{
	const UOnline* N = S.Online(); const float B = Canvas->ClipX, H = Canvas->ClipY; if (!N) return; Text(FString::Printf(TEXT("Raum %s"), *N->Code), B / 2, H * .2f, 64 * M, FLinearColor(1, .82f, .2f), .5f); if (N->Chef()) Text(Epos::Moeglich() ? FString(Epos::Stand()) : FString::Printf(TEXT("Deine Adresse im Heimnetz: %s"), *N->Adresse()), B / 2, H * .27f, 26 * M, FLinearColor(.8f, .82f, 1), .5f);
	else { static const TCHAR* G[] = { TEXT("leichte"), TEXT("mittlere"), TEXT("starke") }; const bool Se = N->Art != GK::A_EINZELN; Text((Se ? FString(SERIE[N->Art - 1]) : FString(REGEL[N->Regel])) + (N->Teamrennen() ? TEXT(" ") + GK::Tr(GEGEN[FMath::Clamp(N->Groesse, 1, 6) - 1]) : FString()) + (N->Art == GK::A_WELT || (!Se && N->Regel == GK::R_ARENA) ? FString() : Se ? TEXT(", ") + FString(GK::Cups()[N->Cup].Land) : TEXT(", ") + FString(GK::Cups()[N->Cup].Orte[N->Lauf].Titel)) + FString::Printf(TEXT(", %s Gegner. Der Gastgeber startet."), G[N->Staerke]), B / 2, H * .27f, 28 * M, FLinearColor(.8f, .82f, 1), .5f); }
	for (int32 i = 0; i < N->Spieler.Num(); i++) { const UOnline::FSpieler& s = N->Spieler[i]; const float X = B / 2 - 620 * M + (i % 3) * 420 * M, Y = H * .325f + (i / 3) * 62 * M; Kasten(X, Y, 400 * M, 54 * M, FLinearColor(.02f, .02f, .08f, .8f)); Kasten(X, Y, 8 * M, 54 * M, !i ? FLinearColor(1, .6f, .05f) : s.Bereit ? FLinearColor(.1f, .8f, .2f) : FLinearColor(.3f, .32f, .4f)); Text(s.Name, X + 22 * M, Y + 5 * M, 30 * M); Text(!i ? TEXT("Gastgeber") : s.Bereit ? TEXT("bereit") : TEXT("wartet noch"), X + 22 * M, Y + 33 * M, 18 * M, FLinearColor(.7f, .74f, .95f)); if (N->Teamrennen()) { const int32 t = N->Teamplan()[FMath::Min(i, GK::KARTS - 1)] & 1; Kasten(X + 296 * M, Y + 9 * M, 92 * M, 36 * M, TEAMFARBE[t]); Text(TEAMS[t], X + 342 * M, Y + 13 * M, 26 * M, FLinearColor::White, .5f); } }
}
// Unten zwei Pfeile: rechts weiter spielen, links zurück zum Hauptmenü. Sie fliegen herein, der gewählte wippt in seine Richtung und glänzt
void AKartAnzeige::Pfeile(const AKartSteuerung& S)
{
	S.Felder.Reset(); const auto L = S.Knoepfe(); const int32 n = L.Num(); if (!n || !S.Ergebnis() || Pfeil.Num() < 4 || !Pfeil[0] || !Pfeil[1] || !Pfeil[2] || !Pfeil[3]) return; const double Jetzt = FPlatformTime::Seconds(); if (Jetzt - PfeilBild > .3) PfeilAb = Jetzt; PfeilBild = Jetzt;
	const float t = Jetzt - PfeilAb, B = Canvas->ClipX, H = Canvas->ClipY; const int32 Wahl = FMath::Clamp(S.Knopf, 0, n - 1);
	for (int32 i = n - 1; i >= 0; i--)
	{
		const bool Links = L[i].Ziel == AKartSteuerung::EZiel::Menue, An = i == Wahl; const float r = Links ? -1 : 1, a = FMath::Clamp((t - i * .1f) / .5f, 0.f, 1.f) - 1, Ein = 1 + 2.4f * a * a * a + 1.4f * a * a; // schießt leicht über und federt zurück
		const float Puls = .5f + .5f * FMath::Sin(t * 5.2f), G = 500 * M * (An ? 1.07f + .02f * Puls : .93f), h = G / 3; const FVector2D Mi(B / 2 + r * (FMath::Min(690 * M, B / 2 - 262 * M) + (1 - Ein) * 760 * M + (An ? 14 * M * Puls : 0)), H * .915f), O(Mi.X - G / 2, Mi.Y - h / 2); S.Felder.Add({ FBox2D(O + FVector2D(G * .05f, h * .15f), O + FVector2D(G * .95f, h * .85f)), 6, i });
		auto Bild_ = [&](UTexture2D* T, FVector2D P, FVector2D Gr, FLinearColor F) { FCanvasTileItem I(P, T->GetResource(), Gr, FVector2D(Links ? 1 : 0, 0), FVector2D(Links ? 0 : 1, 1), F); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); }; Bild_(Pfeil[An ? 0 : 1], O, FVector2D(G, h), FLinearColor::White);
		if (const float u = FMath::Fmod(t, 2.4f); An && t > .6f && u < 1) // Lichtschein läuft in Pfeilrichtung über den Lack
		{
			const float X = FMath::Lerp(-.2f, 1.25f, FMath::SmoothStep(0.f, 1.f, u)); static constexpr float K[6][2] = { { -.14f, 0 }, { -.05f, .10f }, { 0, .34f }, { .05f, .05f }, { .07f, .18f }, { .09f, 0 } }; TArray<FCanvasUVTri> D;
			for (int32 j = 0; j < 5; j++) { auto P = [&](int32 m, float v) { return FVector2D(X + K[m][0] + (.5f - v) * .12f, v); }; auto F = [&](int32 m) { const float f = K[m][1]; return FLinearColor(f, f * .95f, f * .75f, 1); }; const FVector2D q[4] = { P(j, 0), P(j + 1, 0), P(j + 1, 1), P(j, 1) }; const FLinearColor f[4] = { F(j), F(j + 1), F(j + 1), F(j) }; auto Z = [&](const FVector2D& w) { return O + FVector2D(Links ? 1 - w.X : w.X, w.Y) * FVector2D(G, h); }; for (int32 m = 1; m < 3; m++) { FCanvasUVTri x; x.V0_UV = q[0]; x.V1_UV = q[m]; x.V2_UV = q[m + 1]; x.V0_Pos = Z(q[0]); x.V1_Pos = Z(q[m]); x.V2_Pos = Z(q[m + 1]); x.V0_Color = f[0]; x.V1_Color = f[m]; x.V2_Color = f[m + 1]; D.Add(x); } }
			FCanvasTriangleItem Li(D, Pfeil[2]->GetResource()); Li.BlendMode = SE_BLEND_Additive; Canvas->DrawItem(Li);
		}
		for (int32 j = 0; j < 3; j++) { const float u = FMath::Frac(t * (An ? 1.1f : .45f) - j * .22f), v = FMath::Max(0.f, 1 - FMath::Abs(u - .25f) * 3.2f), g = h * (.30f + .05f * v); const FVector2D C(Mi.X + r * G * (.235f + j * .055f + .008f * v), Mi.Y); Bild_(Pfeil[3], C - FVector2D(g * .39f, g * .5f), FVector2D(g * .78f, g), FLinearColor(1, 1, 1, An ? .28f + .72f * v : .22f + .4f * v)); } // laufende Winkel vor der Spitze
		const bool Zwei = !L[i].Dazu.IsEmpty(); const float X = Mi.X - r * G * .082f, W = G * .49f, s = G / (500 * M) * M; Passend(L[i].Name, X, Mi.Y - (Zwei ? 31 : 19) * s, 38 * s, W, FLinearColor::White, .5f); if (Zwei) Passend(L[i].Dazu, X, Mi.Y + 10 * s, 23 * s, W, An ? FLinearColor(1, .95f, .78f) : FLinearColor(.78f, .82f, 1), .5f);
	}
}
void AKartAnzeige::Stand()
{
	const GK::FAblauf& A = GK::Ablauf(); const TArray<int32> L = A.Stand(); const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2 - 430 * M; const int32 P = L.Find(0) + 1; const GK::EWeiter W = A.Danach(); Kasten(X - 40 * M, H * .05f, 940 * M, H * .9f, FLinearColor(.01f, .006f, .035f, .84f));
	Text(A.Name(), B / 2, H * .075f, 52 * M, FLinearColor(1, .45f, .75f), .5f); Text(W != GK::W_ENDE ? FString::Printf(TEXT("Stand nach Rennen %d von %d"), A.Nummer, A.Rennen()) : P == 1 ? FString(TEXT("Gewonnen!")) : FString::Printf(TEXT("Am Ende: %d. Platz"), P), B / 2, H * .14f, 40 * M, FLinearColor(1, .82f, .2f), .5f); float Y = H * .215f;
	for (int32 i = 0; i < L.Num(); i++) { if (!L[i]) Kasten(X - 16 * M, Y - 8 * M, 892 * M, 50 * M, FLinearColor(1, .32f, .02f, .85f)); Text(FString::Printf(TEXT("%d."), i + 1), X + 60 * M, Y, 34 * M, FLinearColor::White, 1); Text(A.Fahrername(L[i]), X + 100 * M, Y, 34 * M, A.Leute.IsValidIndex(L[i]) && A.Leute[L[i]] ? FLinearColor(1, .9f, .5f) : FLinearColor::White); Text(FString::Printf(TEXT("%d Punkte"), A.Punkte[L[i]]), X + 850 * M, Y, 34 * M, FLinearColor::White, 1); Y += 54 * M; }
	const AKartSteuerung* S = Cast<AKartSteuerung>(GetOwningPlayerController()); if (S && !S->Online()->Gast()) { Pfeile(*S); return; } Text(W != GK::W_ENDE ? TEXT("Der Gastgeber fährt gleich weiter") : TEXT("Enter: Siegerehrung"), B / 2, H * .89f, 30 * M, FLinearColor(.8f, .82f, 1), .5f);
}
void AKartAnzeige::Tabelle(const AKartFigur& K)
{
	const GK::FRennen& R = K.Rennen; const GK::FAblauf& A = GK::Ablauf(); const float B = Canvas->ClipX, H = Canvas->ClipY, X = B / 2 - 430 * M; Kasten(X - 40 * M, H * .07f, 940 * M, H * .86f, FLinearColor(.01f, .006f, .035f, .8f)); float Y = H * .21f; if (K.MuenzenHier) Text(FString::Printf(TEXT("+%d SPX Coins"), K.MuenzenHier), B / 2, H * .825f, 38 * M, FLinearColor(1, .82f, .2f), .5f); const FLinearColor Gold(1, .82f, .2f), Blass(.8f, .82f, 1); const AKartSteuerung* S = Cast<AKartSteuerung>(GetOwningPlayerController()); const bool Gast = S && S->Online()->Gast();
	if (R.Regel == GK::R_ZEIT)
	{
		Text(Zeit(K.Kart.Fertig), B / 2, H * .1f, 72 * M, Gold, .5f); const FString Satz = K.ZeitPlatz == 1 ? K.ZeitVorher > 0 ? FString::Printf(TEXT("Neue Bestzeit, %.2f Sekunden schneller"), K.ZeitVorher - K.Kart.Fertig) : FString(TEXT("Deine erste Zeit hier. Beim nächsten Mal fährt dein Geist mit")) : FString::Printf(TEXT("%.2f Sekunden hinter deiner Bestzeit"), K.Kart.Fertig - K.ZeitVorher); Text(Satz, B / 2, H * .185f, 32 * M * FMath::Min(1.f, 890 * M / FMath::Max(1.f, Breite(Satz, 32 * M))), FLinearColor::White, .5f); Y = H * .3f;
		for (int32 i = 0; i < K.Bestzeiten.Zeiten.Num(); i++) { if (i + 1 == K.ZeitPlatz) Kasten(X - 16 * M, Y - 8 * M, 892 * M, 58 * M, FLinearColor(1, .32f, .02f, .85f)); Text(FString::Printf(TEXT("%d."), i + 1), X + 90 * M, Y, 42 * M, FLinearColor::White, 1); Text(Zeit(K.Bestzeiten.Zeiten[i]), X + 850 * M, Y, 42 * M, FLinearColor::White, 1); Y += 68 * M; } if (S) Pfeile(*S); return;
	}
	FString T = K.Kart.Raus > 0 ? FString::Printf(TEXT("Raus auf Platz %d"), K.Kart.Platz) : K.Kart.Platz == 1 ? FString(TEXT("Sieg!")) : FString::Printf(TEXT("%d. Platz"), K.Kart.Platz); if (R.Regel == GK::R_TEAM) { int32 P[2]; R.TeamPunkte(P); T = R.bEnde ? FString::Printf(TEXT("Team %s gewinnt %d zu %d"), TEAMS[R.TeamSieger()], FMath::Max(P[0], P[1]), FMath::Min(P[0], P[1])) : FString::Printf(TEXT("Nord %d, Süd %d"), P[0], P[1]); } Text(T, B / 2, H * .1f, (R.Regel == GK::R_TEAM ? 54 : 72) * M, Gold, .5f);
	for (int32 i = 0; i < R.Folge.Num(); i++)
	{
		const int32 n = R.Folge[i]; const GK::FKart& k = R.K[n]; if (!n) Kasten(X - 16 * M, Y - 8 * M, 892 * M, 50 * M, FLinearColor(1, .32f, .02f, .85f)); if (R.Regel == GK::R_TEAM) Kasten(X - 30 * M, Y - 4 * M, 10 * M, 42 * M, TEAMFARBE[k.Team]); Text(FString::Printf(TEXT("%d."), i + 1), X + 60 * M, Y, 34 * M, FLinearColor::White, 1); Passend(A.Fahrername(n), X + 100 * M, Y, 34 * M, (A.Serie() ? 266 : 440) * M, A.Leute.IsValidIndex(n) && A.Leute[n] ? FLinearColor(1, .9f, .5f) : FLinearColor::White);
		const bool Se = A.Serie() && A.Punkte.IsValidIndex(n), P = Se || R.Regel == GK::R_TEAM; const FString W = R.Regel == GK::R_ARENA ? Herzen(k.Herz) : R.Regel == GK::R_KO ? k.Raus > 0 ? TEXT("raus nach ") + Zeit(k.Raus) : R.bEnde ? FString(TEXT("übrig geblieben")) : FString(TEXT("noch dabei")) : k.Fertig > 0 ? Zeit(k.Fertig) : FString(TEXT("fährt noch")); Text(W, X + (Se ? 575 : P ? 740 : 850) * M, Y, 34 * M, FLinearColor::White, 1); if (P) Text(FString::Printf(TEXT("+%d"), GK::PunkteFuer(i + 1)), X + (Se ? 665 : 850) * M, Y, 34 * M, Gold, 1); if (const int32 Su = Se ? A.Punkte[n] + (A.bGezaehlt ? 0 : GK::PunkteFuer(i + 1)) : 0; Se) Text(Su == 1 ? FString(TEXT("1 Punkt")) : FString::Printf(TEXT("%d Punkte"), Su), X + 850 * M, Y, 30 * M, Blass, 1); Y += 54 * M;
	}
	if (S && !Gast) Pfeile(*S); else Text(A.Serie() ? TEXT("Der Gastgeber zählt gleich zusammen") : TEXT("Der Gastgeber macht gleich weiter"), B / 2, H * .87f, 30 * M, Blass, .5f);
}
// Oben in der Mitte: Kehrmaschine mit Countdown, Punktestand der Teams oder Restzeit im Arena-Kampf
void AKartAnzeige::Regeln(const AKartFigur& K)
{
	const GK::FRennen& R = K.Rennen; const GK::FKart& k = K.Kart; const float B = Canvas->ClipX, Y = 34 * M; if (k.Uhr < 0) return; const bool Blink = FMath::Fmod(GetWorld()->GetTimeSeconds(), .5f) < .3f; auto Feld = [&](const FString& T, const FString& W, FLinearColor F, FLinearColor H) { const float b = FMath::Max(Breite(T, 34 * M) + 60 * M, 260 * M); Kasten(B / 2 - b / 2, Y, b, (W.IsEmpty() ? 58 : 130) * M, H); Text(T, B / 2, Y + 12 * M, 34 * M, FLinearColor::White, .5f); if (!W.IsEmpty()) Text(W, B / 2, Y + 52 * M, 66 * M, F, .5f); }; const FLinearColor Dunkel(.01f, .008f, .05f, .72f), Rot(.7f, .02f, .01f, .8f);
	if (R.Regel == GK::R_KO) { const int32 n = R.Noch(); const double t = FMath::Max(0., R.KoZeit()); const bool Ich = !(k.Raus > 0) && n > 1 && R.Letzter() == 0; Feld(k.Raus > 0 ? FString(TEXT("Du bist raus")) : Ich ? FString(TEXT("Du bist Letzter, gib Gas!")) : n > 1 ? FString::Printf(TEXT("Noch %d im Rennen"), n) : FString(TEXT("Alle anderen sind raus")), n > 1 ? FString::FromInt(FMath::CeilToInt32(t)) : FString(), Ich && t < 4 && Blink ? FLinearColor(1, .8f, .1f) : FLinearColor::White, Ich ? Rot : Dunkel); }
	else if (R.Regel == GK::R_ARENA) { const int32 t = FMath::CeilToInt32(R.Rest()), e = R.Folge[0]; Feld(!e ? FString(TEXT("Du führst, halte sie fest!")) : FString::Printf(TEXT("%s führt mit %s"), *GK::Ablauf().Fahrername(e), *Herzen(R.K[e].Herz)), FString::Printf(TEXT("%d:%02d"), t / 60, t % 60), t <= 10 && Blink ? FLinearColor(1, .3f, .1f) : FLinearColor::White, Dunkel); }
	else if (R.Regel == GK::R_TEAM) { int32 P[2]; R.TeamPunkte(P); for (int32 i = 0; i < 2; i++) { const float X = B / 2 + (i ? 6 : -246) * M; FLinearColor F = TEAMFARBE[i]; F.A = P[i] >= P[1 - i] ? .85f : .5f; Kasten(X, Y, 240 * M, 62 * M, F); Text(i ? FString::Printf(TEXT("%d  Süd"), P[1]) : FString::Printf(TEXT("Nord  %d"), P[0]), X + 120 * M, Y + 12 * M, 38 * M, FLinearColor::White, .5f); if (k.Team == i) Kasten(X, Y + 62 * M, 240 * M, 6 * M, FLinearColor::White); } }
	else if (R.Regel == GK::R_ZEIT && K.Bestzeiten.Beste.P.Num() && k.Uhr > 60 && !(k.Fertig > 0)) { const double d = K.Bestzeiten.Beste.Abstand(k); Text(FString::Printf(TEXT("%s%.2f"), d > 0 ? TEXT("+") : TEXT("-"), FMath::Abs(d)), B / 2, Y, 56 * M, d > 0 ? FLinearColor(1, .35f, .25f) : FLinearColor(.4f, 1, .45f), .5f); }
}
// Hinweis, wenn etwas auf einen zukommt oder am Kart hängt
void AKartAnzeige::Gefahr(const AKartFigur& K)
{
	const GK::FKart& k = K.Kart; if (K.Zu()) return; int32 I = 0; FString T, W; bool Eilig = false; const double Zw = K.Rennen.Verfolger(0);
	if (k.Rakete > 0 && k.Aufholen > 0) { I = GK::I_RAKETE; T = K.Rennen.Aufholziel() == 6 ? TEXT("Aufholjagd bis Platz 6") : TEXT("Aufholjagd, bis du Anschluss hast"); W = FString::Printf(TEXT("%d."), k.Platz); } else if (k.Kuckuck > 0) { I = GK::I_UHR; T = TEXT("Remple jemanden an!"); W = FString::FromInt(FMath::CeilToInt32(k.Kuckuck)); Eilig = k.Kuckuck < 3; } else if (k.Zettel > GK::ZETTEL_AN) { I = GK::I_ZETTEL; T = TEXT("Gewitter über dir"); Eilig = true; } else if (Zw > 0) { I = GK::I_ZWERG; T = TEXT("Suchhelm hinter dir"); W = FString::Printf(TEXT("%.0f m"), Zw); Eilig = Zw < 25; } else if (k.Wirr > 0) { I = GK::I_SCHILD; T = TEXT("Links ist rechts, rechts ist links"); } else if (k.Zettel > 0) { I = GK::I_ZETTEL; T = TEXT("Geschrumpft, du fährst langsamer"); } if (!I) return;
	const float B = Canvas->ClipX, Y = Canvas->ClipY - 190 * M, w = Breite(T, 34 * M) + (W.IsEmpty() ? 0 : Breite(W, 46 * M) + 30 * M) + 120 * M, X = B / 2 - w / 2; Kasten(X, Y, w, 76 * M, Eilig ? FLinearColor(.7f, .02f, .01f, .85f) : FLinearColor(.01f, .008f, .05f, .75f)); ItemBild(I, X + 8 * M, Y + 4 * M, 68 * M); Text(T, X + 90 * M, Y + 22 * M, 34 * M); if (!W.IsEmpty()) Text(W, X + w - 22 * M, Y + 15 * M, 46 * M, FLinearColor(1, .85f, .3f), 1);
}
// Gerade geholte Achievements liegen über allem anderen
// Das Feld fürs Geschenk oben links: eine glänzende Kugelfassung, in der das Item schwebt. Beim Losen läuft ein Regenbogen um den Rand
void AKartAnzeige::Itemfeld(int32 I, bool Da, int32 Zahl)
{
	const float t = GetWorld()->GetTimeSeconds(), R = 96 * M; const FVector2D C(152 * M, 168 * M);
	auto Rund = [&](const FVector2D& Ort, float Rx, float Ry, FLinearColor F) { /* mit weichem Saum, sonst hat der Rand Treppen */ TArray<FCanvasUVTri> D; D.Reserve(216); FLinearColor L = F; L.A = 0; const FVector2D In(FMath::Max(0.f, Rx - .75f), FMath::Max(0.f, Ry - .75f)), Au(Rx + .75f, Ry + .75f); auto Ecke = [&](FVector2D a, FVector2D b, FVector2D c, FLinearColor fa, FLinearColor fb, FLinearColor fc) { FCanvasUVTri x; x.V0_Pos = a; x.V1_Pos = b; x.V2_Pos = c; x.V0_Color = fa; x.V1_Color = fb; x.V2_Color = fc; D.Add(x); }; for (int32 i = 0; i < 72; i++) { const float w0 = i * UE_TWO_PI / 72, w1 = (i + 1) * UE_TWO_PI / 72; const FVector2D u(FMath::Cos(w0), FMath::Sin(w0)), v(FMath::Cos(w1), FMath::Sin(w1)); Ecke(Ort, Ort + u * In, Ort + v * In, F, F, F); Ecke(Ort + u * In, Ort + u * Au, Ort + v * Au, F, L, L); Ecke(Ort + u * In, Ort + v * Au, Ort + v * In, F, L, F); } FCanvasTriangleItem N(D, GWhiteTexture); N.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(N); };
	Rund(C + FVector2D(6, 10) * M, R + 10 * M, R + 10 * M, FLinearColor(0, 0, 0, .35f));
	Rund(C, R + 10 * M, R + 10 * M, FLinearColor(.02f, .012f, .07f)); Rund(C, R + 6 * M, R + 6 * M, FLinearColor(.82f, .86f, .95f)); Rund(C + FVector2D(0, 3) * M, R, R, FLinearColor(1, .45f, .02f));
	if (!Da) for (int32 n = 0; n < 16; n++) { const float w = n / 16.f * 2 * PI + t * 9; Rund(C + FVector2D(FMath::Cos(w), FMath::Sin(w)) * (R - 4 * M), 11 * M, 11 * M, FLinearColor::MakeFromHSV8((uint8)(n * 16), 220, 255)); }
	Rund(C, R - 11 * M, R - 11 * M, FLinearColor(.03f, .02f, .11f, .93f)); Rund(C + FVector2D(0, 16) * M, R - 30 * M, R - 34 * M, FLinearColor(.12f, .1f, .4f, .55f));
	if (const TObjectPtr<UTexture2D>* b = Items.Find(I))
	{
		const float G = 160 * M * (Da ? 1 + .025f * FMath::Sin(t * 4.5f) : .9f); const FVector2D Ort = C - FVector2D(G, G) / 2 + FVector2D(0, Da ? FMath::Sin(t * 2.6f) * 4 : FMath::Sin(t * 45) * 8) * M;
		if (!Helmfolge(I, Ort, G, Da ? 1 : .75f)) { FCanvasTileItem T(Ort, (*b)->GetResource(), FVector2D(G, G), FLinearColor(1, 1, 1, Da ? 1 : .75f)); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T); }
	}
	Rund(C + FVector2D(-10, -52) * M, 60 * M, 24 * M, FLinearColor(1, 1, 1, .13f)); Rund(C + FVector2D(-44, -58) * M, 15 * M, 9 * M, FLinearColor(1, 1, 1, .6f));
	if (Zahl > 1) { const FVector2D Z = C + FVector2D(70, 68) * M; Rund(Z, 36 * M, 36 * M, FLinearColor(.02f, .012f, .07f)); Rund(Z, 31 * M, 31 * M, FLinearColor(1, .45f, .02f)); Text(FString::Printf(TEXT("%dx"), Zahl), Z.X, Z.Y - 22 * M, 38 * M, FLinearColor::White, .5f); }
	if (Da) Text(GK::ItemName(I), C.X, C.Y + R + 24 * M, 30 * M, FLinearColor::White, .5f);
}
// Online: jeder Mitspieler trägt seinen Namen über dem Kart. Karts vom Rechner haben kein Schild
void AKartAnzeige::Namensschilder(const AKartFigur& K)
{
	struct FSchild { FVector P; float Weit; int32 i; }; TArray<FSchild> L; const FVector Auge = PlayerOwner && PlayerOwner->PlayerCameraManager ? PlayerOwner->PlayerCameraManager->GetCameraLocation() : FVector::ZeroVector;
	for (int32 i = 1; i < K.Rennen.K.Num(); i++)
	{
		const GK::FKart& k = K.Rennen.K[i]; if (const TArray<bool>& Leute = GK::Ablauf().Leute; !Leute.IsValidIndex(i) || !Leute[i] || k.Raus > 0) continue; const FVector O = K.Kartort(i) + FVector(0, 0, (k.Schirm > 0 || k.Rakete > 0 ? 285 : 255) * GK::Groesse(k)), P = Canvas->Project(O); const float Weit = FVector::Dist(O, Auge) / 100;
		if (P.Z > 0 && Weit < 160 && P.X > 0 && P.X < Canvas->ClipX && P.Y > 0 && P.Y < Canvas->ClipY) L.Add({ P, Weit, i });
	}
	L.Sort([](const FSchild& a, const FSchild& b) { return a.Weit > b.Weit; }); // nahe Schilder liegen vorn
	for (const FSchild& s : L)
	{
		const FString N = GK::Ablauf().Fahrername(s.i); const float G = FMath::Clamp(330 / FMath::Max(s.Weit, 1.f), 20.f, 34.f) * M, Da = FMath::Clamp((160 - s.Weit) / 40, 0.f, 1.f), b = Breite(N, G), h = G * 1.35f, Y = s.P.Y - h; const FLinearColor F = K.Rennen.Regel == GK::R_TEAM ? TEAMFARBE[K.Rennen.K[s.i].Team] : FLinearColor(.1f, .75f, 1);
		Kasten(s.P.X - b / 2 - G * .4f, Y, b + G * .8f, h, FLinearColor(.01f, .008f, .05f, .62f * Da)); Kasten(s.P.X - b / 2 - G * .4f, Y + h, b + G * .8f, FMath::Max(2.f, G * .1f), F.CopyWithNewOpacity(.95f * Da)); Text(N, s.P.X, Y + h * .5f - G * .47f, G, FLinearColor(1, 1, 1, Da), .5f);
		FCanvasTriangleItem D(FVector2D(s.P.X - G * .26f, Y + h * 1.07f), FVector2D(s.P.X + G * .26f, Y + h * 1.07f), FVector2D(s.P.X, Y + h * 1.07f + G * .3f), GWhiteTexture); D.SetColor(F.CopyWithNewOpacity(.95f * Da)); D.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(D);
	}
}
void AKartAnzeige::DrawHUD()
{
	Super::DrawHUD(); Zeichne(); const AKartSteuerung* S = Cast<AKartSteuerung>(GetOwningPlayerController()); if (!Canvas) return; const float B = Canvas->ClipX; if (S && GK::Ablauf().bTitel && S->bSzeneDa && S->Schleier > 0 && S->Laden == 0) Ladebild(*S);
	if (S && S->Popup > 0 && S->PopupNr >= 0 && S->Laden == 0) { const GK::FErfolg& e = GK::AlleErfolge()[S->PopupNr]; const float u = FMath::Min3(1.f, S->Popup * 4, (4.5f - S->Popup) * 4), b = FMath::Max(Breite(e.Name, 34 * M), Breite(e.Text, 24 * M)) + 130 * M, X = B - (b + 30 * M) * u, Y = Canvas->ClipY - 330 * M; Kasten(X, Y, b, 96 * M, FLinearColor(.01f, .008f, .05f, .9f)); Kasten(X, Y, 8 * M, 96 * M, MEDAILLE[e.Stufe]); FCanvasNGonItem R(FVector2D(X + 56 * M, Y + 48 * M), FVector2D(28 * M), 28, MEDAILLE[e.Stufe]); Canvas->DrawItem(R); Text(e.Name, X + 104 * M, Y + 14 * M, 34 * M, FLinearColor(1, .85f, .3f)); Text(e.Text, X + 104 * M, Y + 56 * M, 24 * M); }
}
void AKartAnzeige::Fein(const AKartSteuerung& S)
{
	auto Malen = [&] { if (S.Vorspann >= 0) Vorspann(S); else Ladebild(S); }; const int32 B = Canvas->ClipX, H = Canvas->ClipY; if (B < 16 || H < 16 || B > 4096) { Malen(); return; }
	if (!Leinwand || Leinwand->SizeX != B * 2 || Leinwand->SizeY != H * 2) { Leinwand = NewObject<UTextureRenderTarget2D>(this); Leinwand->RenderTargetFormat = RTF_RGBA8_SRGB; Leinwand->ClearColor = FLinearColor::Black; Leinwand->Filter = TF_Bilinear; Leinwand->InitAutoFormat(B * 2, H * 2); Leinwand->UpdateResourceImmediate(true); }
	UCanvas* Gross = nullptr; FVector2D G; FDrawToRenderTargetContext Z; UKismetRenderingLibrary::BeginDrawCanvasToRenderTarget(this, Leinwand, Gross, G, Z); if (!Gross) { Malen(); return; }
	UCanvas* Echt = Canvas; const float m = M; Canvas = Gross; M = m * 2; bLinear = true; Malen(); bLinear = false; Canvas = Echt; M = m; UKismetRenderingLibrary::EndDrawCanvasToRenderTarget(this, Z);
	FCanvasTileItem I(FVector2D(0, 0), Leinwand->GetResource(), FVector2D(B, H), FLinearColor::White); I.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(I);
}
// Pflichthinweis von NVIDIA: Das Logo steht gut lesbar vor echtem Wasser, fällt als Ganzes von vorn nach hinten hinein, und aus den Wellen formt sich DLSS. Danach wird es schwarz
void AKartAnzeige::Auftakt(float t)
{
	const float B = Canvas->ClipX, H = Canvas->ClipY, a = t - MARKE_TROPFEN; Kasten(0, 0, B, H, FLinearColor::Black);
	if (!Wasserbild) if (UMaterialInterface* W = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Vorspannwasser"))) Wasserbild = UMaterialInstanceDynamic::Create(W, this);
	if (Wasserbild) { Wasserbild->SetScalarParameterValue(TEXT("Zeit"), t + 20); Wasserbild->SetScalarParameterValue(TEXT("Alter"), a); Wasserbild->SetScalarParameterValue(TEXT("Form"), FMath::SmoothStep(.95f, 2.1f, a)); Wasserbild->SetScalarParameterValue(TEXT("Breite"), B / H); Wasserbild->SetScalarParameterValue(TEXT("Ruhig"), 1 - FMath::SmoothStep(-.1f, .15f, a)); FCanvasTileItem I(FVector2D(0, 0), Wasserbild->GetRenderProxy(), FVector2D(B, H)); I.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(I); }
	// erst kurz vor der Kamera, dann fällt es immer schneller weg. Nur die Größe ändert sich, sonst nichts
	const float p = FMath::Clamp((t - .28f) / (MARKE_TROPFEN - .28f), 0.f, 1.f), Breit = 1 / FMath::Lerp(1 / (1500.f - 90 * FMath::Min(t, .28f)), 1 / 300.f, p * p) * M; if (a < .16f) Marke(B / 2, H * FMath::Lerp(.47f, .517f, p * p), a > 0 ? Breit / (1 + a * .9f) : Breit, 1 - FMath::SmoothStep(.02f, .16f, a)); // taucht ein und verschwindet in der Tiefe
	// Einzelne scharfe Tropfen aus der Flüssigkeitsrechnung (Daten/Spritzer.bin: Abflugzeit, Ort, Tempo), mit derselben Kamera gesehen wie das Wasser
	if (Tropfen.IsEmpty()) { TArray<uint8> Roh; FFileHelper::LoadFileToArray(Roh, *(FPaths::ProjectContentDir() / TEXT("Daten/Spritzer.bin"))); static_assert(sizeof(FTropfen) == 28); Tropfen.SetNumZeroed(FMath::Max(1, Roh.Num() / 28)); if (Roh.Num() >= 28) FMemory::Memcpy(Tropfen.GetData(), Roh.GetData(), Tropfen.Num() * 28); }
	if (a > 0 && a < 2.4f)
	{
		TArray<FCanvasUVTri> D; D.Reserve(20000); FRandomStream R(19); const FVector3f A0(0, 3.7f, -2.75f), Au = A0 + FVector3f(.07f * FMath::Sin(t * .8f), -.035f * t, .02f * t), Fw = (FVector3f(0, .1f, .05f) - A0).GetSafeNormal(), Ob = FVector3f::CrossProduct(Fw, FVector3f(1, 0, 0)); const float G = 13, Zug = .5f;
		auto Sicht = [&](const FVector3f& P, float& z) { const FVector3f d = P - Au; z = FMath::Max(.3f, FVector3f::DotProduct(d, Fw)); return FVector2D(B / 2 + d.X / z * 1.55f * H / 2, H / 2 - FVector3f::DotProduct(d, Ob) / z * 1.55f * H / 2); };
		for (const FTropfen& T0 : Tropfen)
		{
			const float gr0 = FMath::Pow(R.FRand(), 4.f), Hell = R.FRandRange(.35f, .9f), u = a - T0.T; if (u <= 0 || u > 1.3f) continue;
			auto Ort = [&](float s) { const float e = (1 - FMath::Exp(-Zug * s)) / Zug; return FVector3f(T0.X.X + T0.V.X * e, T0.X.Y + (T0.V.Y + G / Zug) * e - G / Zug * s, T0.X.Z + T0.V.Z * e); };
			const FVector3f P = Ort(u); if (P.Y < -.02f) continue; float z0, z1; const FVector2D p0 = Sicht(Ort(FMath::Max(0.f, u - .007f)), z0), p1 = Sicht(Ort(u + .007f), z1), Mi = (p0 + p1) / 2; if (z1 < 1.2f) continue; FVector2D q = p1 - p0; const float Lg = q.Size() / 2; q = Lg > .01f ? q / (2 * Lg) : FVector2D(1, 0); const FVector2D m(-q.Y, q.X);
			const float g = (.0035f + .010f * gr0) * 1.55f * H / 2 / z1, l = g + Lg, f = FMath::Min(1.f, g / (1.1f * M)) * Hell * FMath::Sqrt(g / l) * FMath::Min(1.f, u * 20), gr = FMath::Max(g, 1.1f * M); const FLinearColor K(.84f, .92f, .97f, f), N0(.70f, .84f, .92f, 0); auto Rd = [&](int32 e) { const float y = e * UE_TWO_PI / 6; return Mi + q * FMath::Cos(y) * FMath::Max(l, gr) * 1.25f + m * FMath::Sin(y) * gr * 1.25f; };
			for (int32 e = 0; e < 6; e++) { FCanvasUVTri T; T.V0_Pos = Mi; T.V1_Pos = Rd(e); T.V2_Pos = Rd(e + 1); T.V0_Color = K; T.V1_Color = T.V2_Color = N0; D.Add(T); D.Add(T); }
		}
		if (D.Num()) { FCanvasTriangleItem I(D, GWhiteTexture); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); }
	}
	if (const float f = FMath::SmoothStep(1.3f, 1.8f, a); f > 0) Text(TEXT("Dieses Spiel nutzt NVIDIA DLSS."), B / 2, H * .87f, 34 * M, FLinearColor(1, 1, 1, f), .5f);
	if (const float f = FMath::Max(1 - FMath::SmoothStep(0.f, .2f, t), FMath::SmoothStep(MARKE_WEG, MARKE_ENDE - .05f, t)); f > 0) Kasten(0, 0, B, H, FLinearColor(0, 0, 0, f));
}
// Startanimation: S, P und X fahren als genietete Stahlbuchstaben auf Reifen von hinten heran, springen von der Straße an ihren Platz, schlagen auf, werden lackiert, bekommen einen Glanz und rutschen an ihren Platz im Ladebild
void AKartAnzeige::Vorspann(const AKartSteuerung& S)
{
	if (GK_DLSS && S.Marke >= 0) { Auftakt(S.Marke); return; }
	static constexpr float ORT[3][4] = { { .0181f, .0055f, .3525f, .9932f }, { .3149f, .0055f, .6667f, .9828f }, { .6157f, .0172f, .9941f, .9828f } }; // Ausschnitte im Logo, von vorspann.ps1 ausgegeben
	const float t = S.Vorspann, B = Canvas->ClipX, H = Canvas->ClipY, q = 0; auto Weich = [](float a, float b, float x) { return FMath::SmoothStep(a, b, x); };
	TArray<FCanvasUVTri> D; auto Ecke = [&](FVector2D a, FVector2D b, FVector2D c, FLinearColor fa, FLinearColor fb, FLinearColor fc) { FCanvasUVTri x; x.V0_Pos = a; x.V1_Pos = b; x.V2_Pos = c; x.V0_Color = fa; x.V1_Color = fb; x.V2_Color = fc; D.Add(x); };
	auto Viereck = [&](FVector2D a, FVector2D b, FVector2D c, FVector2D d, FLinearColor fa, FLinearColor fb, FLinearColor fc, FLinearColor fd) { Ecke(a, b, c, fa, fb, fc); Ecke(a, c, d, fa, fc, fd); };
	auto Malen = [&](ESimpleElementBlendMode W) { if (D.Num()) { if (W == SE_BLEND_Additive) for (FCanvasUVTri& x : D) for (FLinearColor* f : { &x.V0_Color, &x.V1_Color, &x.V2_Color }) *f = FLinearColor(f->R * f->A, f->G * f->A, f->B * f->A, 1); /* diese Mischung kennt keine Deckkraft */ FCanvasTriangleItem I(D, GWhiteTexture); I.BlendMode = W; Canvas->DrawItem(I); D.Reset(); } }; auto Mit = [](FLinearColor F, float a) { F.A = a; return F; };
	if (q > 0) { bOhneLogo = true; Ladebild(S); bOhneLogo = false; }
	// Aufschläge: Wackeln, Lichtblitz und Abstand seit der Landung
	float Wackel = 0, Blitz = 0; for (int32 i = 0; i < 3; i++) if (const float a = t - V_LANDUNG[i]; a > 0) { Wackel += (i == 2 ? 26 : 13) * M * FMath::Exp(-8 * a); Blitz += (i == 2 ? .55f : .28f) * FMath::Exp(-9 * a); }
	const FVector2D Ruck(FMath::Sin(t * 91) * Wackel, FMath::Cos(t * 77) * Wackel), Mi = FVector2D(B / 2, H * .44f); const float Da = 1 - q, An = Weich(0, .35f, t);
	// Nacht, Lichtkegel, vorbeiziehende Lichtstreifen und eine Zielflaggen-Fahrbahn, die unter dem Logo durchrollt
	const FLinearColor Oben(.004f, .002f, .018f, Da), Unten(.035f + Blitz * .12f, .014f + Blitz * .05f, .11f + Blitz * .2f, Da); Viereck(FVector2D(0, 0), FVector2D(B, 0), FVector2D(B, H), FVector2D(0, H), Oben, Oben, Unten, Unten);
	const float Ho = H * .74f; for (int32 r = 0; r < 15; r++) { auto Tief = [&](float n) { const float z = FMath::Max(0.f, n); return 1 / (1 + z * .55f); }; const float f = FMath::Frac(t * 2.4f), z0 = r - f, z1 = r + 1 - f, y0 = Ho + (H - Ho) * 1.25f * Tief(z0) - (H - Ho) * .06f, y1 = Ho + (H - Ho) * 1.25f * Tief(z1) - (H - Ho) * .06f; const int32 Reihe = r + (int32)(t * 2.4f); for (int32 c = -14; c < 14; c++) { const bool W = ((Reihe + c) & 1) != 0; const float s0 = Tief(z0) * B * .17f, s1 = Tief(z1) * B * .17f, l = (1 - r / 15.f) * An * Da, Licht = FMath::Exp(-FMath::Square((c + .5f) / 5.f)); const FLinearColor F = W ? FLinearColor(.34f + .5f * Blitz, .30f + .4f * Blitz, .55f + .3f * Blitz) : FLinearColor(.02f, .012f, .06f); Viereck(FVector2D(Mi.X + c * s0, y0) + Ruck * .5f, FVector2D(Mi.X + (c + 1) * s0, y0) + Ruck * .5f, FVector2D(Mi.X + (c + 1) * s1, y1) + Ruck * .5f, FVector2D(Mi.X + c * s1, y1) + Ruck * .5f, Mit(F, l * (W ? .15f + .6f * Licht : .8f)), Mit(F, l * (W ? .15f + .6f * Licht : .8f)), Mit(F, l * (W ? .1f + .45f * Licht : .6f)), Mit(F, l * (W ? .1f + .45f * Licht : .6f))); } }
	FRandomStream Z(7); for (int32 i = 0; i < 64; i++) { const float a = Z.FRandRange(0, UE_TWO_PI), v = Z.FRandRange(.5f, 1.3f), r = FMath::Frac(Z.FRand() + t * v) * B * .75f, l = (40 + r * .22f) * v, b = (1.2f + r * .0035f) * M, f = Weich(B * .10f, B * .32f, r) * An * Da * .42f; const FVector2D u(FMath::Cos(a), FMath::Sin(a) * .7f), n(-u.Y, u.X); const FLinearColor F = i % 3 == 0 ? FLinearColor(1, .45f, .06f) : i % 3 == 1 ? FLinearColor(.25f, .55f, 1) : FLinearColor(.75f, .35f, 1); Viereck(Mi + u * r - n * b, Mi + u * r + n * b, Mi + u * (r + l) + n * b * 1.6f, Mi + u * (r + l) - n * b * 1.6f, Mit(F, 0), Mit(F, 0), Mit(F, f), Mit(F, f)); }
	const float Glut = (.16f * An + Blitz * .6f + .12f * Weich(V_LACK, V_GLANZ, t) + .18f * FMath::Exp(-FMath::Square((t - V_GLANZ - .4f) * 4))) * Da; for (int32 i = 0; i < 48; i++) { const float a = i * UE_TWO_PI / 48, b = (i + 1) * UE_TWO_PI / 48; const FVector2D R(B * .42f, H * .46f); const FLinearColor F = FMath::Lerp(FLinearColor(.28f, .30f, 1), FLinearColor(1, .42f, .12f), Weich(V_LACK, V_GLANZ, t) * .6f); const FVector2D u = FVector2D(FMath::Cos(a), FMath::Sin(a)) * R * 1.25f, w = FVector2D(FMath::Cos(b), FMath::Sin(b)) * R * 1.25f; for (int32 k = 0; k < 12; k++) { auto f = [&](int32 n) { return Mit(F, Glut * .6f * FMath::Square(1 - FMath::Square(n / 12.f))); }; Viereck(Mi + u * (k / 12.f), Mi + w * (k / 12.f), Mi + w * ((k + 1) / 12.f), Mi + u * ((k + 1) / 12.f), f(k), f(k), f(k + 1), f(k + 1)); } }
	Malen(SE_BLEND_Translucent);
	// Platz des Logos: erst groß in der Mitte, zuletzt genau dort, wo es im Ladebild steht
	const float LB = FMath::Lerp(1240.f, 520.6f, q) * M, LH = FMath::Lerp(369.f, 154.8f, q) * M; const FVector2D LM = FMath::Lerp(Mi, FVector2D(B / 2, H * .2f + 76.6f * M), q) + Ruck, LO = LM - FVector2D(LB, LH) / 2;
	auto Blatt = [&](int32 i, int32 Lage, FVector2D Mitte, FVector2D G, FBox2D U, float Dreh, FLinearColor F, ESimpleElementBlendMode W) { if (!Lettern.IsValidIndex(i * 3 + Lage) || !Lettern[i * 3 + Lage]) return; if (W == SE_BLEND_Additive) F = FLinearColor(F.R * F.A, F.G * F.A, F.B * F.A, 1); FCanvasTileItem I(Mitte - G / 2 + G * U.Min, Lettern[i * 3 + Lage]->GetResource(), G * (U.Max - U.Min), U.Min, U.Max, F); I.BlendMode = W; if (Dreh != 0) { I.PivotPoint = FVector2D(.5f, .5f); I.Rotation = FRotator(0, Dreh, 0); } Canvas->DrawItem(I); };
	const FBox2D GANZ(FVector2D(0, 0), FVector2D(1, 1)); static const FLinearColor FUNKEN[3] = { FLinearColor(.35f, .75f, 1), FLinearColor(.80f, .45f, 1), FLinearColor(1, .50f, .05f) };
	FVector2D Mitten[3], Groessen[3]; for (int32 i = 0; i < 3; i++) { Groessen[i] = FVector2D((ORT[i][2] - ORT[i][0]) * LB, (ORT[i][3] - ORT[i][1]) * LH); Mitten[i] = LO + FVector2D((ORT[i][0] + ORT[i][2]) / 2 * LB, (ORT[i][1] + ORT[i][3]) / 2 * LH); }
	for (int32 i = 0; i < 3; i++)
	{
		const float a = t - V_LANDUNG[i]; const FVector2D Z0 = Mitten[i], G = Groessen[i]; if (a < -V_FAHRT) continue;
		if (a < 0)
		{
			// p läuft von 0 bis 1. Auf der Straße gilt echte Perspektive: gleichmäßiges Tempo, also winzig am Horizont und am Ende ganz schnell groß
			static constexpr float SPUR[3] = { -.34f, .10f, .40f }; const float SB = B * .93f, Vorn = H * .93f, Ho2 = H * .745f;
			auto Fahrt = [&](float p, FVector2D& O, float& Gr, float& Dr) { const float q1 = FMath::Min(1.f, p / V_SPRUNG), s = .92f / (1 + 15 * (1 - q1)), Kurve = FMath::Sin(q1 * UE_PI * (i == 1 ? 3.f : 2.f) + i * 2.1f) * (1 - q1 * q1) * .34f; O = FVector2D(Mi.X + (SPUR[i] + Kurve) * SB * s, FMath::Lerp(Ho2, Vorn, s) - G.Y * s * .5f); Gr = s; Dr = Kurve * -34 + FMath::Sin(p * 75) * 1.3f * q1;
				if (p > V_SPRUNG) { const float j = (p - V_SPRUNG) / (1 - V_SPRUNG), e = j * j * (3 - 2 * j); O = FMath::Lerp(O, Z0, e) - FVector2D(0, FMath::Sin(j * UE_PI) * H * .10f); Gr = .92f + .08f * j + .17f * FMath::Sin(j * UE_PI); Dr = FMath::Sin(j * UE_PI) * (i == 1 ? 9.f : i ? -13.f : 13.f); } };
			const float P1 = 1 + a / V_FAHRT; FVector2D O; float Gr, Dr; Fahrt(P1, O, Gr, Dr); const float Da2 = Weich(0, .12f, P1), Luft = FMath::Clamp((P1 - V_SPRUNG) / .12f, 0.f, 1.f);
			auto Rund = [&](FVector2D C, FVector2D R, FLinearColor In, FLinearColor Aus, int32 n = 28) { for (int32 k = 0; k < n; k++) { const float w = k * UE_TWO_PI / n, x = (k + 1) * UE_TWO_PI / n; Ecke(C, C + FVector2D(FMath::Cos(w), FMath::Sin(w)) * R, C + FVector2D(FMath::Cos(x), FMath::Sin(x)) * R, In, Aus, Aus); } };
			// Reifenspur, Staub und Rauch hinter dem Buchstaben, dazu Bremsspuren auf der Straße
			for (int32 g = 1; g < 26; g++) { FVector2D V, U; float s0, s1, x0; Fahrt(FMath::Min(P1, V_SPRUNG) - g * .016f, V, s0, x0); Fahrt(FMath::Min(P1, V_SPRUNG) - (g - 1) * .016f, U, s1, x0); if (P1 - g * .016f <= .02f) break; const float f = (1 - g / 26.f) * Da2; for (int32 k = -1; k < 2; k += 2) { const FVector2D p(V.X + k * G.X * s0 * .33f, V.Y + G.Y * s0 * .52f), q2(U.X + k * G.X * s1 * .33f, U.Y + G.Y * s1 * .52f); const float d0 = 15 * M * s0, d1 = 15 * M * s1; Viereck(p - FVector2D(d0, 0), p + FVector2D(d0, 0), q2 + FVector2D(d1, 0), q2 - FVector2D(d1, 0), FLinearColor(0, 0, 0, f * .55f), FLinearColor(0, 0, 0, f * .55f), FLinearColor(0, 0, 0, f * .55f), FLinearColor(0, 0, 0, f * .55f)); const float Alt = g / 26.f, r = (30 + 150 * Alt) * M * FMath::Max(.08f, s0); Rund(p - FVector2D(k * -Alt * 60 * M * s0, r * .55f), FVector2D(r, r * .8f), FLinearColor(.50f, .47f, .66f, f * .17f), FLinearColor(.30f, .28f, .50f, 0), 18); } }
			Malen(SE_BLEND_Translucent);
			for (int32 g = 20; g > 0; g--) { FVector2D V; float s, d; const float p = P1 - g * .006f; if (p <= .02f) continue; Fahrt(p, V, s, d); Blatt(i, 2, V, G * s, GANZ, d, Mit(FUNKEN[i], .09f * Da2 * (1 - g / 21.f)), SE_BLEND_Additive); }
			// Zwei Reifen von vorn mit Profil, sie fallen nach dem Absprung ab. Der Buchstabe sitzt davor
			const float c0 = FMath::Cos(FMath::DegreesToRadians(Dr)), s0 = FMath::Sin(FMath::DegreesToRadians(Dr)); auto Ort = [&](float x, float y) { return O + FVector2D(x * c0 - y * s0, x * s0 + y * c0); }; const float RB = 50 * M * Gr, RH = 74 * M * Gr, Fall = Luft * Luft * 260 * M; const float Rf = Da2 * (1 - Luft);
			for (int32 k = -1; k < 2; k += 2) { const FVector2D C = Ort(k * G.X * Gr * .33f, G.Y * Gr * .47f) + FVector2D(k * Luft * 90 * M, Fall); auto E = [&](float x, float y) { return C + FVector2D(x * RB, y * RH); }; const FLinearColor Gu(.012f, .011f, .018f, Rf), Ka(.07f, .065f, .10f, Rf); Viereck(E(-1, -.82f), E(1, -.82f), E(1, .82f), E(-1, .82f), Ka, Ka, Gu, Gu); Viereck(E(-.8f, -1), E(.8f, -1), E(1, -.82f), E(-1, -.82f), Ka, Ka, Ka, Ka); Viereck(E(-1, .82f), E(1, .82f), E(.8f, 1), E(-.8f, 1), Gu, Gu, Gu, Gu); for (int32 n = 0; n < 7; n++) { const float y = FMath::Frac(n / 7.f + t * 6) * 1.8f - .9f, f = .22f * FMath::Cos(y * 1.4f) * Rf; for (int32 m = -1; m < 2; m += 2) Viereck(E(m * .12f, y), E(m * .86f, y + .10f), E(m * .86f, y + .19f), E(m * .12f, y + .09f), FLinearColor(.30f, .28f, .40f, f), FLinearColor(.30f, .28f, .40f, f), FLinearColor(.30f, .28f, .40f, f), FLinearColor(.30f, .28f, .40f, f)); } }
			Malen(SE_BLEND_Translucent); Blatt(i, 0, O, G * Gr, GANZ, Dr, Mit(FLinearColor::White, Da2), SE_BLEND_Translucent);
			// Scheinwerfer: am Horizont sieht man zuerst nur sie, auf der Straße liegt ihr Licht
			const float Sf = Da2 * (1 - .8f * Luft); for (int32 k = -1; k < 2; k += 2) { const FVector2D C = Ort(k * G.X * Gr * .30f, G.Y * Gr * .30f); const float r = (26 + 120 * Gr) * M; Rund(C, FVector2D(r, r), FLinearColor(1, .80f, .45f, Sf * .55f), FLinearColor(1, .55f, .18f, 0)); Rund(C, FVector2D(r, r) * .26f, FLinearColor(1, 1, .92f, Sf), FLinearColor(1, .9f, .6f, Sf * .25f)); Viereck(C + FVector2D(-r * 1.1f, r * .03f), C + FVector2D(r * 1.1f, r * .03f), C + FVector2D(0, r * .09f), C + FVector2D(0, r * .09f), FLinearColor(1, .7f, .3f, 0), FLinearColor(1, .7f, .3f, 0), FLinearColor(1, .95f, .8f, Sf), FLinearColor(1, .95f, .8f, Sf)); const float by = C.Y + G.Y * Gr * .24f; Viereck(FVector2D(C.X - 18 * M * Gr, by), FVector2D(C.X + 18 * M * Gr, by), FVector2D(C.X + 120 * M * Gr, by + 170 * M * Gr), FVector2D(C.X - 120 * M * Gr, by + 170 * M * Gr), FLinearColor(1, .75f, .4f, Sf * .28f), FLinearColor(1, .75f, .4f, Sf * .28f), FLinearColor(1, .6f, .2f, 0), FLinearColor(1, .6f, .2f, 0)); }
			Malen(SE_BLEND_Additive); continue;
		}
		// Aufschlag: Der Buchstabe staucht sich, federt nach und die Nachbarn hüpfen mit
		float Stauch = .30f * FMath::Exp(-7.5f * a) * FMath::Cos(a * 24), Hopp = 0; for (int32 j = i + 1; j < 3; j++) if (const float b = t - V_LANDUNG[j]; b > 0) Hopp += FMath::Exp(-6 * b) * FMath::Abs(FMath::Sin(b * 13)) * (j - i == 1 ? 34 : 20) * M; const FVector2D Gs(G.X * (1 + Stauch), G.Y * (1 - Stauch)), O = Z0 + FVector2D(0, G.Y * Stauch * .5f - Hopp);
		const float L = (t - V_LACK - i * .16f) / .62f; if (L < 1.15f) Blatt(i, 0, O, Gs, GANZ, 0, FLinearColor::White, SE_BLEND_Translucent);
		if (L > 0) { if (L >= 1.15f) Blatt(i, 1, O, Gs, GANZ, 0, FLinearColor::White, SE_BLEND_Translucent); else
		{	// der Lack steigt als Welle im Buchstaben hoch, davor drei bunte Farbbänder. Außerhalb des Buchstabens ist die Textur leer, deshalb darf die Fläche überstehen
			static const FLinearColor BAND[3] = { FLinearColor(1, .36f, .02f), FLinearColor(1, .06f, .42f), FLinearColor(.02f, .62f, 1) }; TArray<FCanvasUVTri> Lack, Farbe; const FVector2D E = O - Gs / 2;
			auto Flaeche = [&](TArray<FCanvasUVTri>& T, float u, float w, float y0, float z0, float y1, float z1, FLinearColor F) { const FVector2D p[4] = { { u, y0 }, { w, z0 }, { w, z1 }, { u, y1 } }; for (int32 k = 1; k < 3; k++) { FCanvasUVTri x; x.V0_UV = p[0]; x.V1_UV = p[k]; x.V2_UV = p[k + 1]; x.V0_Pos = E + Gs * x.V0_UV; x.V1_Pos = E + Gs * x.V1_UV; x.V2_Pos = E + Gs * x.V2_UV; x.V0_Color = x.V1_Color = x.V2_Color = F; T.Add(x); } };
			auto Hoehe = [&](float u) { return 1.08f - 1.25f * L + .055f * FMath::Sin(u * 11 + t * 9) + .03f * FMath::Sin(u * 27 - t * 13); }; auto Dicke = [&](float u, int32 b) { return b * (.05f + .018f * FMath::Sin(u * 17 + b * 2 + t * 7)); };
			for (int32 c = 0; c < 96; c++) { const float u = c / 96.f, w = (c + 1) / 96.f, a0 = FMath::Min(Hoehe(u), 1.1f), a1 = FMath::Min(Hoehe(w), 1.1f); Flaeche(Lack, u, w, a0, a1, 1.1f, 1.1f, FLinearColor::White); for (int32 b = 2; b >= 0; b--) Flaeche(Farbe, u, w, Hoehe(u) - Dicke(u, b + 1), Hoehe(w) - Dicke(w, b + 1), Hoehe(u) - Dicke(u, b) + .002f, Hoehe(w) - Dicke(w, b) + .002f, BAND[(b + i) % 3]); }
			for (int32 k = 0; k < 2; k++) if (const int32 T = i * 3 + 1 + k; Lettern.IsValidIndex(T) && Lettern[T]) { FCanvasTriangleItem I(k ? Farbe : Lack, Lettern[T]->GetResource()); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); }
		} }
	}
	// Funken, Staubring und Lacktropfen
	for (int32 i = 0; i < 3; i++)
	{
		const float a = t - V_LANDUNG[i]; const FVector2D F0 = Mitten[i] + FVector2D(0, Groessen[i].Y * .46f); if (a > 0 && a < 1.1f) { FRandomStream R(31 + i); const int32 n = i == 2 ? 120 : 70; for (int32 k = 0; k < n; k++) { const float w = R.FRandRange(-UE_PI, 0), v = R.FRandRange(500, i == 2 ? 2100 : 1500) * M, Le = R.FRandRange(.45f, 1.05f), Gr = R.FRandRange(2.5f, 6.f) * M, Sei = R.FRandRange(-.46f, .46f) * Groessen[i].X; if (a > Le) continue; const FVector2D V(FMath::Cos(w) * v, FMath::Sin(w) * v * .8f), P = F0 + FVector2D(Sei, 0) + V * a + FVector2D(0, 1500 * M * a * a), J = (V + FVector2D(0, 3000 * M * a)); const FVector2D u = J.GetSafeNormal(), m(-u.Y, u.X); const float f = (1 - a / Le) * Da, l = FMath::Min(190 * M, J.Size() * .11f); const FLinearColor C = k % 4 == 0 ? FUNKEN[i] : FMath::Lerp(FLinearColor(1, .30f, .02f), FLinearColor(1, .93f, .6f), 1 - a / Le); Ecke(P + m * Gr, P - m * Gr, P - u * l, Mit(C, f), Mit(C, f), Mit(C, 0)); Ecke(P + m * Gr, P - m * Gr, P + u * Gr * 2, Mit(C, f), Mit(C, f), Mit(FLinearColor::White, f)); }
			const float r = (1 - FMath::Exp(-4 * a)) * (i == 2 ? 900 : 560) * M, d = 46 * M * (1 - a * .8f), f = FMath::Max(0.f, 1 - a * 1.7f) * .8f * Da; for (int32 k = 0; k < 56; k++) { const FVector2D u(FMath::Cos(k * UE_TWO_PI / 56), FMath::Sin(k * UE_TWO_PI / 56) * .26f), w(FMath::Cos((k + 1) * UE_TWO_PI / 56), FMath::Sin((k + 1) * UE_TWO_PI / 56) * .26f); Viereck(F0 + u * (r - d), F0 + w * (r - d), F0 + w * r, F0 + u * r, Mit(FUNKEN[i], 0), Mit(FUNKEN[i], 0), Mit(FLinearColor::White, f), Mit(FLinearColor::White, f)); } }
		Malen(SE_BLEND_Additive);
		if (const float b = t - V_LACK - i * .16f; b > 0 && b < .95f) { FRandomStream R(77 + i); static const FLinearColor FARBE[4] = { FLinearColor(1, .36f, .02f), FLinearColor(1, .06f, .42f), FLinearColor(.02f, .62f, 1), FLinearColor(1, .85f, .10f) }; for (int32 k = 0; k < 30; k++) { const float v = R.FRandRange(600, 1500) * M, w = R.FRandRange(-2.5f, -.64f), ab = R.FRandRange(0, .3f), g = R.FRandRange(4, 15) * M, c = b - ab; if (c < 0) continue; const FVector2D P = Mitten[i] + FVector2D(R.FRandRange(-.4f, .4f) * Groessen[i].X, .3f * Groessen[i].Y) + FVector2D(FMath::Cos(w), FMath::Sin(w)) * v * c + FVector2D(0, 1900 * M * c * c), J = FVector2D(FMath::Cos(w), FMath::Sin(w)) * v + FVector2D(0, 3800 * M * c); const FVector2D u = J.GetSafeNormal(), m(-u.Y, u.X); const float f = FMath::Clamp((.62f - c) * 5, 0.f, 1.f) * Da; const FLinearColor C = FARBE[k % 4]; for (int32 e = 0; e < 14; e++) { auto Kr = [&](int32 n) { const float x = n * UE_TWO_PI / 14, s = FMath::Cos(x); return P + u * s * g * (s < 0 ? 2.1f : 1) + m * FMath::Sin(x) * g * (s < 0 ? 1 + s * .55f : 1); }; Ecke(P, Kr(e), Kr(e + 1), Mit(C, f), Mit(C, f), Mit(C, f)); } Ecke(P + u * g * .4f - m * g * .1f, P + u * g * .1f - m * g * .6f, P + u * g * .6f - m * g * .4f, Mit(FLinearColor::White, f * .8f), Mit(FLinearColor::White, f * .8f), Mit(FLinearColor::White, f * .8f)); } } Malen(SE_BLEND_Translucent);
	}
	Malen(SE_BLEND_Translucent);
	// Glanz: ein schräger Lichtstreifen läuft einmal über alle drei Buchstaben, am Ende blitzt ein Stern
	if (const float g = (t - V_GLANZ) / .72f; g > 0 && g < 1) for (int32 i = 0; i < 3; i++) if (Lettern.IsValidIndex(i * 3 + 2) && Lettern[i * 3 + 2])
	{
		// weiche Kanten: jeder Streifen wird zur Mitte hin hell und läuft nach außen aus
		const float X = FMath::Lerp(-.25f, 1.25f, FMath::SmoothStep(0.f, 1.f, g)), BR = ORT[i][2] - ORT[i][0]; const FVector2D E = Mitten[i] - Groessen[i] / 2; TArray<FCanvasUVTri> T; static constexpr float KANTE[7][2] = { { -.10f, 0 }, { -.035f, .75f }, { .035f, .95f }, { .085f, 0 }, { .110f, 0 }, { .122f, .65f }, { .134f, 0 } };
		for (int32 k = 0; k < 6; k++) { auto P = [&](int32 n, float v) { return FVector2D((X + KANTE[n][0] + (.5f - v) * .15f - ORT[i][0]) / BR, v); }; auto Hell = [&](int32 n) { const float f = KANTE[n][1]; return FLinearColor(f, f * .97f, f * .86f, 1); }; const FVector2D p[4] = { P(k, 0), P(k + 1, 0), P(k + 1, 1), P(k, 1) }; const FLinearColor F[4] = { Hell(k), Hell(k + 1), Hell(k + 1), Hell(k) }; for (int32 j = 1; j < 3; j++) { FCanvasUVTri x; x.V0_UV = p[0]; x.V1_UV = p[j]; x.V2_UV = p[j + 1]; x.V0_Pos = E + Groessen[i] * p[0]; x.V1_Pos = E + Groessen[i] * p[j]; x.V2_Pos = E + Groessen[i] * p[j + 1]; x.V0_Color = F[0]; x.V1_Color = F[j]; x.V2_Color = F[j + 1]; T.Add(x); } }
		FCanvasTriangleItem I(T, Lettern[i * 3 + 2]->GetResource()); I.BlendMode = SE_BLEND_Additive; Canvas->DrawItem(I);
	}
	auto Stern = [&](FVector2D O, float G, float W, float f) { if (f <= 0) return; for (int32 k = 0; k < 8; k++) { const float a = W + k * UE_PI / 4, l = (k % 2 ? .38f : 1) * G; const FVector2D u(FMath::Cos(a), FMath::Sin(a)), m(-u.Y, u.X); Ecke(O + m * G * .07f, O - m * G * .07f, O + u * l, Mit(FLinearColor::White, f), Mit(FLinearColor::White, f), Mit(FLinearColor(1, .8f, .4f), 0)); } for (int32 k = 0; k < 24; k++) { const float a = k * UE_TWO_PI / 24, b = (k + 1) * UE_TWO_PI / 24; Ecke(O, O + FVector2D(FMath::Cos(a), FMath::Sin(a)) * G * .42f, O + FVector2D(FMath::Cos(b), FMath::Sin(b)) * G * .42f, Mit(FLinearColor(1, .9f, .7f), f * .55f), Mit(FLinearColor(1, .7f, .3f), 0), Mit(FLinearColor(1, .7f, .3f), 0)); } };
	for (int32 k = 0; k < 4; k++) { static constexpr float STELLE[4][4] = { { .30f, .10f, .22f, 90 }, { .62f, .22f, .42f, 80 }, { .70f, .86f, .50f, 70 }, { .955f, .09f, .62f, 210 } }; const float a = (t - V_GLANZ - STELLE[k][2]) / .45f; if (a > 0 && a < 1) Stern(LO + FVector2D(STELLE[k][0] * LB, STELLE[k][1] * LH), STELLE[k][3] * M * FMath::Sin(a * UE_PI), a * 1.6f, FMath::Sin(a * UE_PI)); }
	if (Blitz > .02f) Viereck(FVector2D(0, 0), FVector2D(B, 0), FVector2D(B, H), FVector2D(0, H), Mit(FLinearColor(.72f, .50f, 1), Blitz * .45f), Mit(FLinearColor(.72f, .50f, 1), Blitz * .45f), Mit(FLinearColor(.72f, .50f, 1), Blitz * .45f), Mit(FLinearColor(.72f, .50f, 1), Blitz * .45f)); Malen(SE_BLEND_Additive);
	if (const TObjectPtr<UTexture2D>* Lo = Vorschau.Find(TEXT("Logo")); Lo && q > .35f) { FCanvasTileItem I(LO, (*Lo)->GetResource(), FVector2D(LB, LH), FLinearColor(1, 1, 1, Weich(.35f, 1, q))); I.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(I); }
	if (const float f = FMath::Max(1 - Weich(0, .4f, t), Weich(V_WEG, V_ENDE - .06f, t)); f > 0) Kasten(0, 0, B, H, FLinearColor(0, 0, 0, f)); // aus dem Schwarz und am Ende wieder ins Schwarz
}
// Ladebild: Logo, ein rollender Reifen auf einer Zielflaggen-Bahn und ein Tipp
void AKartAnzeige::Ladebild(const AKartSteuerung& S)
{
	// Erst wird das Ladebild schwarz, dann kommt das Spiel aus dem Schwarz
	if (S.Schleier < .5f) { Kasten(0, 0, Canvas->ClipX, Canvas->ClipY, FLinearColor(0, 0, 0, FMath::SmoothStep(0.f, .5f, S.Schleier))); return; }
	const float D = 1, B = Canvas->ClipX, H = Canvas->ClipY, X0 = B / 2 - 480 * M, L = 960 * M, Y = H * .69f, R = 74 * M; const double t = FPlatformTime::Seconds(); Kasten(0, 0, B, H, FLinearColor(.012f, .007f, .045f, D));
	for (int32 i = -2; i < 16; i++) { const float x = (i + FMath::Frac(t * .12)) * B / 14, s = H * .28f; FCanvasTriangleItem a(FVector2D(x + s, 0), FVector2D(x + s + 60 * M, 0), FVector2D(x - s, H), GWhiteTexture), b(FVector2D(x + s + 60 * M, 0), FVector2D(x - s, H), FVector2D(x - s + 60 * M, H), GWhiteTexture); for (FCanvasTriangleItem* q : { &a, &b }) { q->SetColor(FLinearColor(.16f, .07f, .34f, (bLinear ? .087f : .16f) * D)); q->BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(*q); } }
	if (D < .98f) return; Kopf(H * .2f, 150 * M, true); const float g = 15 * M, P = FMath::Clamp(S.Fortschritt, 0.f, 1.f), xr = X0 + L * P;
	Kasten(X0 - 8 * M, Y - 8 * M, L + 16 * M, 2 * g + 16 * M, FLinearColor(.02f, .015f, .06f, 1)); for (int32 i = 0; i < 64; i++) for (int32 j = 0; j < 2; j++) { const bool An = i * g < L * P, W = (i + j) % 2 == 0; Kasten(X0 + i * g, Y + j * g, g + .5f, g + .5f, An ? W ? FLinearColor(1, .50f, .04f) : FLinearColor(1, .78f, .16f) : W ? FLinearColor(.20f, .18f, .32f) : FLinearColor(.07f, .06f, .14f)); }
	const FVector2D Mi(xr, Y - R + 2 * M); const float w = FMath::Fmod(L * P / R + t * 2.2, (double)UE_TWO_PI); auto Kreis = [&](float r, FLinearColor F) { FCanvasNGonItem N(Mi, FVector2D(r), 48, F); Canvas->DrawItem(N); };
	auto Strebe = [&](float a, float r0, float r1, float b0, float b1, FLinearColor F) { const FVector2D u(FMath::Cos(a), FMath::Sin(a)), q(-u.Y, u.X); const FVector2D p[4] = { Mi + u * r0 - q * b0, Mi + u * r0 + q * b0, Mi + u * r1 + q * b1, Mi + u * r1 - q * b1 }; FCanvasTriangleItem x(p[0], p[1], p[2], GWhiteTexture), y(p[0], p[2], p[3], GWhiteTexture); for (FCanvasTriangleItem* k : { &x, &y }) { k->SetColor(F); Canvas->DrawItem(*k); } };
	for (int32 i = 0; i < 22; i++) Strebe(w + i * UE_TWO_PI / 22, R * .9f, R * 1.06f, R * .1f, R * .075f, FLinearColor(.018f, .018f, .024f)); Kreis(R, FLinearColor(.03f, .03f, .038f)); Kreis(R * .93f, FLinearColor(.012f, .012f, .017f)); // Profil und Flanke
	for (int32 i = 0; i < 4; i++) for (int32 j = -2; j <= 2; j++) Strebe(w + i * UE_HALF_PI + j * .13f, R * .77f, R * .86f, R * .035f, R * .035f, FLinearColor(.85f, .87f, .95f)); // heller Schriftzug
	Kreis(R * .68f, FLinearColor(.95f, .09f, .05f)); Kreis(R * .63f, FLinearColor(.05f, .05f, .075f)); for (int32 i = 0; i < 6; i++) { Strebe(w + i * UE_TWO_PI / 6, R * .1f, R * .61f, R * .11f, R * .065f, FLinearColor(.38f, .42f, .52f)); Strebe(w + i * UE_TWO_PI / 6 - .03f, R * .1f, R * .6f, R * .05f, R * .025f, FLinearColor(.82f, .86f, .95f)); }
	Kreis(R * .21f, FLinearColor(.3f, .33f, .42f)); Kreis(R * .16f, FLinearColor(1, .45f, .03f)); for (int32 i = 0; i < 5; i++) Strebe(w + i * UE_TWO_PI / 5, R * .08f, R * .12f, R * .02f, R * .02f, FLinearColor(.25f, .08f, .01f));
	Text(TEXT("Lädt ..."), B / 2, Y + 62 * M, 44 * M, FLinearColor::White, .5f); static const TCHAR* TIPP[] = { TEXT("Tipp: Lange driften bringt beim Loslassen einen stärkeren Schub."), TEXT("Tipp: Mit SPX Coins kaufst du neue Teile und weitere Cups."), TEXT("Tipp: In der Werkstatt kannst du Teile zwischen Fahrzeugen tauschen.") };
	static const int32 n = FMath::Rand() % UE_ARRAY_COUNT(TIPP); Text(TIPP[n], B / 2, Y + 132 * M, 30 * M, FLinearColor(1, .88f, .55f), .5f);
	if (const float f = FMath::Max(1 - FMath::SmoothStep(.5f, 1.f, S.Schleier), S.SzeneAb > 0 ? 1 - FMath::SmoothStep(.05f, .45f, float(FPlatformTime::Seconds() - S.SzeneAb)) : 1); f > 0) Kasten(0, 0, B, H, FLinearColor(0, 0, 0, f));
}
// Vor dem Countdown: die ganze Strecke als Karte, grob gezeichnet mit Belag, Abzweigungen und Abkürzungen. Ein Punkt fährt die Runde vor
void AKartAnzeige::Uebersicht(const AKartFigur& K)
{
	using namespace GK; const FStrecke& T = K.Strecke; const FAblauf& A = Ablauf(); const float B = Canvas->ClipX, H = Canvas->ClipY, t = (SCHAU + COUNTDOWN + K.Kart.Uhr) / (float)HZ, KB = 1010 * M, KH = 850 * M, X0 = B / 2 - 840 * M, Y0 = H / 2 - KH / 2 - 14 * M, IX = X0 + KB + 50 * M, IB = 620 * M;
	Kasten(0, 0, B, H, FLinearColor(.005f, .003f, .02f, .66f)); Kasten(X0 + 9 * M, Y0 + 12 * M, KB, KH, FLinearColor(0, 0, 0, .4f)); Kasten(X0 - 5 * M, Y0 - 5 * M, KB + 10 * M, KH + 10 * M, FLinearColor(1, .45f, .02f)); Kasten(X0, Y0, KB, KH, FLinearColor(.018f, .03f, .085f));
	for (int32 i = 1; i < 20; i++) Kasten(X0 + KB * i / 20, Y0, 1.5f * M, KH, FLinearColor(.2f, .4f, .8f, i % 5 ? .07f : .16f)); for (int32 i = 1; i < 17; i++) Kasten(X0, Y0 + KH * i / 17, KB, 1.5f * M, FLinearColor(.2f, .4f, .8f, i % 5 ? .07f : .16f));
	double x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (int32 i = 0; i < T.N; i++) { x0 = FMath::Min(x0, T.X[i]); x1 = FMath::Max(x1, T.X[i]); z0 = FMath::Min(z0, T.Z[i]); z1 = FMath::Max(z1, T.Z[i]); }
	const double s = FMath::Min((KB - 130 * M) / FMath::Max(1., x1 - x0), (KH - 130 * M) / FMath::Max(1., z1 - z0)); const FVector2D O(X0 + KB / 2 - (x0 + x1) / 2 * s, Y0 + KH / 2 - (z0 + z1) / 2 * s); auto P = [&](double x, double z) { return O + FVector2D(x, z) * s; };
	auto Punkt = [&](const FVector2D& Wo, float R, FLinearColor F) { FCanvasNGonItem N(Wo, FVector2D(R), 24, F); N.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(N); };
	// Wo sich die Fahrbahn teilt: Trennwände und Verkehrsinseln. Auf der Karte übertrieben, damit man beide Wege sieht
	struct FGabel { double s, len; }; TArray<FGabel> Gabeln; for (const FStelle& g : T.Grate) Gabeln.Add({ g.s, g.len }); if (T.bKran) { const double l = FMath::Max(T.Kran.s1 - T.Kran.s0, 90 * M / s); Gabeln.Add({ FMath::Fmod((T.Kran.s0 + T.Kran.s1) / 2 - l / 2 + T.Laenge, T.Laenge), l }); } /* links hebt der Kran, rechts springt man */ for (const FStelle& g : T.Inseln) if (FMath::Abs(g.d) < 9) { const double l = FMath::Max(g.r * 2 + 16, 74 * M / s); Gabeln.Add({ FMath::Fmod(g.s - l / 2 + T.Laenge, T.Laenge), l }); }
	auto Auf = [&](int32 i, double e) { double d = 0; for (const FGabel& g : Gabeln) { const double u = FMath::Fmod(i * T.Schritt - g.s + 2 * T.Laenge, T.Laenge); if (u < g.len) { const double v = FMath::Clamp(FMath::Min(u, g.len - u) / (g.len * .3), 0., 1.); d = FMath::Max(d, v * v * (3 - 2 * v)); } } return FVector2D(P(T.X[i], T.Z[i]) + FVector2D(-T.Tz[i], T.Tx[i]) * d * e * 15 * M); };
	enum { ASPHALT, WASSER, EIS, TUNNEL, ERDE, KIES, SCHNEE, SAND, ARTEN }; static const FLinearColor FARBE[ARTEN] = { FLinearColor(.93f, .95f, 1), FLinearColor(.06f, .42f, 1), FLinearColor(.35f, .9f, 1), FLinearColor(.28f, .26f, .48f), FLinearColor(.5f, .22f, .07f), FLinearColor(.45f, .42f, .36f), FLinearColor(1, 1, 1), FLinearColor(.95f, .66f, .2f) };
	static const TCHAR* NAME[ARTEN] = { TEXT("Fahrbahn"), TEXT("Wasser"), TEXT("Eis"), TEXT("Tunnel"), TEXT("Feldweg"), TEXT("Schotter"), TEXT("Schnee"), TEXT("Sand") }; auto Art = [&](double w) { return T.Finde(T.Wasser, w) ? (int32)WASSER : T.Finde(T.Tunnel, w) ? (int32)TUNNEL : T.Finde(T.Eis, w) ? (int32)EIS : T.Grund(w) ? FMath::Clamp(ERDE + T.Grund(w) - 1, (int32)ERDE, (int32)SAND) : (int32)ASPHALT; };
	static TArray<FCanvasUVTri> Netz; static TArray<double> Stempel; static int32 Gibt = 0; const TArray<double> Neu = { (double)T.N, T.X[0], T.Z[0], T.X[T.N / 2], T.Z[T.N / 2], O.X, O.Y, s };
	if (Neu != Stempel)
	{
		Stempel = Neu; Netz.Reset(); Gibt = 0; TArray<int32> L = { 0 }; for (int32 i = 1; i < T.N; i++) if (FVector2D::Distance(P(T.X[i], T.Z[i]), P(T.X[L.Last()], T.Z[L.Last()])) > 5 * M) L.Add(i);
		auto Dreieck = [&](const FVector2D& a, const FVector2D& b, const FVector2D& c, const FLinearColor& F) { FCanvasUVTri q; q.V0_Pos = a; q.V1_Pos = b; q.V2_Pos = c; q.V0_UV = q.V1_UV = q.V2_UV = FVector2D::ZeroVector; q.V0_Color = q.V1_Color = q.V2_Color = F; Netz.Add(q); };
		auto Zug = [&](const FVector2D& a, const FVector2D& b, double R, const FLinearColor& F) { const FVector2D n = FVector2D(-(b - a).Y, (b - a).X).GetSafeNormal() * R; Dreieck(a + n, b + n, b - n, F); Dreieck(a + n, b - n, a - n, F); for (int32 i = 0; i < 12; i++) { const double u = i * UE_TWO_PI / 12, w = u + UE_TWO_PI / 12; Dreieck(b, b + FVector2D(FMath::Cos(u), FMath::Sin(u)) * R, b + FVector2D(FMath::Cos(w), FMath::Sin(w)) * R, F); } };
		for (int32 n = 0; n < 4; n++) for (int32 i = 0; i < L.Num(); i++) { const int32 a = L[i], b = L[(i + 1) % L.Num()]; const int32 w = Art(a * T.Schritt); Gibt |= 1 << w; const FVector2D Tief = n ? FVector2D::ZeroVector : FVector2D(7, 10) * M; const double R = (n == 0 ? 15 : n == 1 ? 15 : n == 2 ? 10 : 3) * M; const FLinearColor F = n == 0 ? FLinearColor(0, 0, .01f) : n == 1 ? FLinearColor(.004f, .004f, .02f) : n == 2 ? FARBE[w] : FARBE[w] * .72f; for (int32 e = -1; e < 2; e += 2) { const FVector2D q = Auf(a, e), r = Auf(b, e); if (e > 0 && FVector2D::Distance(q, Auf(a, -1)) < .5 && FVector2D::Distance(r, Auf(b, -1)) < .5) continue; if (n < 3 || i % 4 < 2) Zug(q + Tief, r + Tief, R, F); } }
		// Abkürzungen: gestrichelter Bogen mit Pfeil von der Rampe bis zur Landung
		for (const FAbkuerzung& k : T.Kurz)
		{
			double x, y, z, r; T.Ort(k.s0, k.d0, x, y, z, r); const FVector2D a = P(x, z), c = P(k.x1, k.z1), q = c - a; const double l = q.Size(); if (l < 1) continue; const FVector2D m = (a + c) / 2 + FVector2D(-q.Y, q.X) * .22; const FLinearColor F = k.Finale ? FLinearColor(1, .08f, .35f) : FLinearColor(1, .5f, .02f); auto Ort = [&](double u) { return a * (1 - u) * (1 - u) + m * 2 * u * (1 - u) + c * u * u; }; const int32 Teile = FMath::Max(3, (int32)(l * 1.1 / (17 * M)));
			for (int32 n = 0; n < 2; n++) { for (int32 i = 0; i < Teile; i++) for (int32 j = 0; j < 3; j++) Zug(Ort((i + j * .19) / Teile), Ort((i + (j + 1) * .19) / Teile), (n ? 4 : 7.5) * M, n ? F : FLinearColor(.004f, .004f, .02f)); const FVector2D D = (c - Ort(.9)).GetSafeNormal(), Q(-D.Y, D.X); const double g = n ? 0 : 5 * M; Dreieck(c + D * (9 * M + g * 1.6), c - D * (17 * M + g) + Q * (14 * M + g * 1.5), c - D * (17 * M + g) - Q * (14 * M + g * 1.5), n ? F : FLinearColor(.004f, .004f, .02f)); }
		}
	}
	if (Netz.Num()) { FCanvasTriangleItem L(FVector2D::ZeroVector, FVector2D::ZeroVector, FVector2D::ZeroVector, GWhiteTexture); L.TriangleList = Netz; L.BlendMode = SE_BLEND_Opaque; Canvas->DrawItem(L); }
	{ double Zuletzt = -99; for (const FStelle& o : T.Kisten) if (FMath::Abs(o.s - Zuletzt) > 12) { Zuletzt = o.s; double x, y, z, r; T.Ort(o.s, 0, x, y, z, r); const FVector2D c = P(x, z); const float g = 8 * M * (1 + .12f * FMath::Sin(t * 5 + o.s)); Punkt(c, g + 3 * M, FLinearColor(.01f, .01f, .04f)); Punkt(c, g, FLinearColor(.75f, .2f, 1)); Punkt(c - FVector2D(g, g) * .3f, g * .35f, FLinearColor(1, .85f, 1)); } }
	{ const FVector2D S0 = P(T.X[0], T.Z[0]), Laengs = (P(T.X[4 % T.N], T.Z[4 % T.N]) - S0).GetSafeNormal(), Quer(-Laengs.Y, Laengs.X); for (int32 i = -3; i < 3; i++) for (int32 j = 0; j < 2; j++) Punkt(S0 + Quer * ((i + .5f) * 7 * M) + Laengs * ((j - .5f) * 7 * M), 4.6f * M, (i + j) & 1 ? FLinearColor(.01f, .01f, .01f) : FLinearColor::White); const FVector2D F = S0 + Quer * (S0.X + Quer.X * 60 * M > X0 + 60 * M && S0.Y + Quer.Y * 60 * M > Y0 + 50 * M && S0.X + Quer.X * 60 * M < X0 + KB - 60 * M && S0.Y + Quer.Y * 60 * M < Y0 + KH - 40 * M ? 52 : -52) * M; Text(TEXT("Start"), F.X, F.Y - 14 * M, 28 * M, FLinearColor::White, .5f); }
	// Ein Punkt fährt die Runde vor, so sieht man auch die Richtung
	for (int32 i = 16; i >= 0; i--) { const double u = FMath::Frac(FMath::Max(0.f, t - .3f) / 5.2 + 1 - i * .0032); const int32 n = FMath::Min(T.N - 1, (int32)(u * T.N)); const float f = 1 - i / 17.f; Punkt(Auf(n, -1), (i ? 7 * f : 13) * M, i ? FLinearColor(1, .5f, .02f, f * .8f) : FLinearColor(.01f, .01f, .04f)); if (!i) { Punkt(Auf(n, -1), 10 * M, FLinearColor(1, .45f, .02f)); Punkt(Auf(n, -1), 4 * M, FLinearColor::White); } }
	// Rechts: Name, Bild, Länge und was die Farben heißen
	float Y = Y0; const FString Titel = A.Titel(), Land = Cups()[A.Cup].Land; Text(Titel, IX, Y, 62 * M * FMath::Min(1.f, IB / FMath::Max(1.f, Breite(Titel, 62 * M))), FLinearColor(1, .85f, .3f)); Y += 78 * M; Text(Land, IX, Y, 34 * M, FLinearColor(.85f, .87f, 1)); Y += 62 * M; const float b = 430 * M; Bild(A.Karte(), IX + 5 * M, Y, b, b * 9 / 16, true); Y += b * 9 / 16 + 30 * M;
	Text(FString::Printf(TEXT("%d Runden"), K.Rennen.Runden), IX, Y, 34 * M, FLinearColor::White); Text(FString::Printf(TEXT("%d m je Runde"), (int32)FMath::RoundToInt(T.Laenge / 10) * 10), IX + 240 * M, Y, 34 * M, FLinearColor::White); Y += 62 * M;
	auto Zeile = [&](const FString& W, TFunctionRef<void(FVector2D)> Zeichen) { Zeichen(FVector2D(IX + 28 * M, Y + 15 * M)); Text(W, IX + 76 * M, Y, 27 * M * FMath::Min(1.f, (IB - 76 * M) / FMath::Max(1.f, Breite(W, 27 * M))), FLinearColor(.93f, .94f, 1)); Y += 41 * M; };
	auto Strich = [&](const FVector2D& c, const FLinearColor& F) { Kasten(c.X - 26 * M, c.Y - 11 * M, 52 * M, 22 * M, FLinearColor(.004f, .004f, .02f)); Kasten(c.X - 22 * M, c.Y - 7 * M, 44 * M, 14 * M, F); };
	bool bNormal = false, bFinal = false; for (const FAbkuerzung& k : T.Kurz) (k.Finale ? bFinal : bNormal) = true; auto Bogen = [&](const FLinearColor& F) { return [&, F](FVector2D c) { for (int32 i = -1; i < 2; i++) Kasten(c.X + (i * 18 - 7) * M, c.Y - 4 * M, 13 * M, 8 * M, F); }; };
	if (bNormal) Zeile(TEXT("Abkürzung: mit Schub über die Rampe"), Bogen(FLinearColor(1, .5f, .02f))); if (bFinal) Zeile(TEXT("Abkürzung: öffnet in der letzten Runde"), Bogen(FLinearColor(1, .08f, .35f))); if (Gabeln.Num()) Zeile(TEXT("Abzweigung: links oder rechts vorbei"), [&](FVector2D c) { Strich(c - FVector2D(0, 8 * M), FARBE[0]); Strich(c + FVector2D(0, 8 * M), FARBE[0]); Kasten(c.X - 22 * M, c.Y - 3 * M, 44 * M, 6 * M, FLinearColor(.004f, .004f, .02f)); });
	Zeile(TEXT("Geschenkboxen"), [&](FVector2D c) { Punkt(c, 11 * M, FLinearColor(.01f, .01f, .04f)); Punkt(c, 8 * M, FLinearColor(.75f, .2f, 1)); }); for (int32 i = 1; i < ARTEN; i++) if ((Gibt & 1 << i) && Y < Y0 + KH - 30 * M) Zeile(NAME[i], [&](FVector2D c) { Strich(c, FARBE[i]); });
	if (!T.Hinweis.IsEmpty()) Text(T.Hinweis, B / 2, Y0 + KH + 22 * M, 25 * M * FMath::Min(1.f, 1660 * M / FMath::Max(1.f, Breite(T.Hinweis, 25 * M))), FLinearColor(1, .88f, .5f), .5f); Text(K.bNetz ? TEXT("Gleich geht es los") : K.bPad ? TEXT("A: Rennen starten") : TEXT("Enter: Rennen starten"), B / 2, H - 42 * M, 27 * M, FLinearColor(.85f, .87f, 1), .5f);
	if (const float f = FMath::Max(1 - t / .3f, 1 + (-K.Kart.Uhr - COUNTDOWN) / -15.f); f > 0) Kasten(0, 0, B, H, FLinearColor(0, 0, 0, FMath::Min(1.f, f)));
}
void AKartAnzeige::Zeichne()
{
	if (const AKartSteuerung* L = Cast<AKartSteuerung>(GetOwningPlayerController()); Canvas && L && GK::Ablauf().bTitel && L->Laden == 0 && !L->bSzeneDa) { M = Canvas->ClipY / 1080; Fein(*L); return; } Leinwand = nullptr;
	 const AKartFigur* K = Cast<AKartFigur>(GetOwningPawn()); if (!Canvas || !K || !K->bBereit) return; M = Canvas->ClipY / 1080; const float B = Canvas->ClipX, H = Canvas->ClipY; const GK::FKart& k = K->Kart; const AKartSteuerung* S = Cast<AKartSteuerung>(GetOwningPlayerController()); static const bool bOhne = FParse::Param(FCommandLine::Get(), TEXT("GKOhneAnzeige")); if (bOhne) return; // für die Vorschaubilder
	if (S && S->Laden != 0) { Kasten(0, 0, B, H, FLinearColor(.01f, .006f, .035f)); Text(TEXT("Lädt ..."), B / 2, H * .46f, 64 * M, FLinearColor::White, .5f); return; }
	if (S && S->bMenue) { Menue(*S); return; } if (K->bVorfuehrung) return; const GK::FAblauf& A = GK::Ablauf(); const bool Arena = K->Rennen.Regel == GK::R_ARENA;
	if (K->bEhrung) { const TArray<int32> L = A.Stand(); const int32 P = L.Find(0) + 1; Text(P == 1 ? FString::Printf(TEXT("%s gewonnen!"), *A.Name()) : FString::Printf(TEXT("%s: %d. Platz"), *A.Name(), P), B / 2, H * .06f, 72 * M, FLinearColor(1, .82f, .2f), .5f); for (int32 i = 0; i < 3 && i < L.Num(); i++) Text(FString::Printf(TEXT("%d. %s"), i + 1, *A.Fahrername(L[i])), B / 2, H * (.80f + i * .042f), 36 * M, FLinearColor::White, .5f); Text(S && S->Online()->Gast() ? TEXT("Der Gastgeber macht gleich weiter") : TEXT("Enter: weiter"), B / 2, H * .945f, 28 * M, FLinearColor(.8f, .82f, 1), .5f); return; }
	if (K->bWartet) { Kasten(0, H * .4f, B, H * .2f, FLinearColor(.01f, .006f, .035f, .8f)); Text(TEXT("Warte auf die anderen ..."), B / 2, H * .47f, 56 * M, FLinearColor::White, .5f); return; }
	if (K->Ueberblick()) { Uebersicht(*K); return; }
	const bool Lernt = K->Rennen.Regel == GK::R_SCHULE; if (K->Zu() && K->ZielZeit > (k.Raus > 0 ? 3.6f : 2.2f)) { if (Lernt) { Schein(*K); return; } if (S && S->bStand) Stand(); else Tabelle(*K); return; }
	if (A.bOnline) Namensschilder(*K); Regeln(*K); if (Arena) { Zeichen_(k.Platz == 1 ? TEXT("Zeichen_Gold") : TEXT("Zeichen_Herz"), B - 210 * M, 34 * M, 76 * M); Text(FString::FromInt(k.Herz), B - 48 * M, 40 * M, 66 * M, FLinearColor::White, 1); }
	else if (Lernt) Text(TEXT("Fahrschule"), B - 48 * M, 40 * M, 58 * M, FLinearColor::White, 1); else { Text(K->Rennen.Regel == GK::R_KO ? FString::Printf(TEXT("Runde %d"), k.Runde + 1) : FString::Printf(TEXT("Runde %d/%d"), FMath::Clamp(k.Runde + 1, 1, K->Rennen.Runden), K->Rennen.Runden), B - 48 * M, 40 * M, 58 * M, FLinearColor::White, 1); Text(Zeit(k.Raus > 0 ? k.Raus : k.Fertig > 0 ? k.Fertig : K->Rennzeit()), B - 48 * M, 112 * M, 38 * M, FLinearColor::White, 1); } if (k.Beste > 0 && !Lernt) Text(TEXT("Beste ") + Zeit(k.Beste), B - 48 * M, 162 * M, 28 * M, FLinearColor(1, .8f, .3f), 1); Coins(K->MuenzenHier, B - 48 * M, (Arena ? 126 : 204) * M, 44 * M * (1 + .35f * FMath::Clamp(K->MuenzAnzeige / .35f, 0.f, 1.f)));
	Text(FString::Printf(TEXT("%.0f"), FMath::Abs(k.v) * 3.6), B - 158 * M, H - 122 * M, 76 * M, k.Schub > 0 ? FLinearColor(1, .5f, .08f) : FLinearColor::White, 1); Text(TEXT("km/h"), B - 48 * M, H - 88 * M, 36 * M, FLinearColor::White, 1); Karte(*K);
	if (Lernt) Unterricht(*K); else if (K->Rennen.K.Num() > 1) { static const int32 Test = [] { int32 n = 0; FParse::Value(FCommandLine::Get(), TEXT("GKPlatzbild="), n); return n; }(); const int32 Pl = Test ? Test : k.Platz; const float G = 150 * M * (1 + .25f * FMath::Clamp(K->PlatzAnzeige / .6f, 0.f, 1.f)); if (Pl <= 3 && Metall.Num() == 6 && Metall[0]) Platzziffer(Pl, 48 * M, H - 190 * M, G); else Text(FString::Printf(TEXT("%d."), Pl), 48 * M, H - 190 * M, G); }
	static const int32 Zeig = [] { int32 n = 0; FParse::Value(FCommandLine::Get(), TEXT("GKItembild="), n); return n; }(); if (Zeig) Itemfeld(Zeig, true, 1); else if (k.Item || k.Los > 0) Itemfeld(k.Item ? k.Item : 1 + (int32)(k.Los * 14) % 12, k.Item != 0, k.ItemN);
	if (K->RufZeit > 0) Text(K->Ruf, B / 2, H * .3f, 90 * M, FLinearColor(1, .85f, .3f, FMath::Min(1.f, K->RufZeit * 3)), .5f); Gefahr(*K);
	if (k.Uhr < 0) { const int32 n = -k.Uhr / GK::HZ + (k.Uhr % GK::HZ ? 1 : 0); if (n <= 3) Text(FString::FromInt(n), B / 2, H * .24f, 190 * M * (1 + .25f * (float)FMath::Frac(-k.Uhr / 60.0)), FLinearColor(1, .8f, .25f), .5f); else { Text(A.Titel(), B / 2, H * .2f, 72 * M, FLinearColor::White, .5f); Text(A.Serie() ? FString::Printf(TEXT("%s, Rennen %d von %d"), *A.Name(), A.Nummer, A.Rennen()) : A.Regel == GK::R_ARENA ? A.Name() : A.Name() + TEXT(", ") + GK::Cups()[A.Cup].Land, B / 2, H * .2f + 88 * M, 40 * M, FLinearColor(1, .45f, .75f), .5f); } }
	if (K->LosAnzeige > 0)
	{ // großes LOS!: Lichtstrahlen, fliegende Funken und Buchstaben, die nacheinander federnd aufspringen
		const float t = 1.7f - K->LosAnzeige, Deck = FMath::Min(1.f, K->LosAnzeige * 3); const FVector2D Mitte(B / 2, H * .3f);
		auto Dreieck = [&](const FVector2D& A1, const FVector2D& A2, const FVector2D& A3, const FLinearColor& F) { FCanvasTriangleItem D(A1, A2, A3, GWhiteTexture); D.SetColor(F); D.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(D); };
		const float Auf = FMath::Min(1.f, t * 5);
		for (int32 i = 0; i < 18; i++) { const float w = i * 2 * PI / 18 + t * .5f, l = (i % 2 ? 380 : 560) * M * Auf; const FVector2D R(FMath::Cos(w), FMath::Sin(w) * .62f), Q(-R.Y, R.X); Dreieck(Mitte, Mitte + R * l + Q * 30 * M, Mitte + R * l - Q * 30 * M, FLinearColor(1, i % 3 ? .82f : .5f, .15f, .4f * Deck)); }
		for (int32 i = 0; i < 46; i++) { const float w = i * 2.39996f, v = (340 + (i * 97) % 420) * M; const FVector2D R(FMath::Cos(w), FMath::Sin(w) * .6f), Q(-R.Y, R.X), O = Mitte + R * (90 * M + v * t) + FVector2D(0, 260 * M * t * t); const float g = (5 + i % 4 * 2) * M; const FLinearColor F = i % 3 ? FLinearColor(1, .9f, .3f, Deck) : FLinearColor(.4f, .85f, 1, Deck); Dreieck(O + R * g * 3, O + Q * g, O - R * g * 4, F); Dreieck(O + R * g * 3, O - Q * g, O - R * g * 4, F); }
		const FString Wort = GK::Tr(TEXT("Los!")).ToUpper(); const float Gr = 230 * M; float Ganz = 0; for (int32 i = 0; i < Wort.Len(); i++) Ganz += Breite(Wort.Mid(i, 1), Gr);
		float X = B / 2 - Ganz / 2; static const FLinearColor Farbe[4] = { FLinearColor(.15f, .75f, .1f), FLinearColor(1, .62f, 0), FLinearColor(.05f, .45f, 1), FLinearColor(1, .1f, .12f) };
		for (int32 i = 0; i < Wort.Len(); i++)
		{
			const FString Z = Wort.Mid(i, 1); const float Br = Breite(Z, Gr), u = FMath::Clamp((t - i * .07f) * 4.5f, 0.f, 1.f), g = Gr * (u + FMath::Sin(u * PI) * .35f), x = X + Br / 2, y = Mitte.Y - g / 2 + FMath::Sin(t * 9 + i) * 6 * M; X += Br; if (u <= 0) continue;
			auto Rand = [&](float r, const FLinearColor& F) { for (int32 a = 0; a < 16; a++) Text(Z, x + FMath::Cos(a * PI / 8) * r, y + FMath::Sin(a * PI / 8) * r, g, F, .5f); };
			Rand(17 * M, FLinearColor(.02f, .02f, .09f, Deck)); Rand(10 * M, FLinearColor(1, 1, 1, Deck)); Text(Z, x, y + 3 * M, g, FLinearColor(Farbe[i % 4].R * .45f, Farbe[i % 4].G * .45f, Farbe[i % 4].B * .45f, Deck), .5f); Text(Z, x, y - 4 * M, g, FLinearColor(Farbe[i % 4].R, Farbe[i % 4].G, Farbe[i % 4].B, Deck), .5f);
		}
	} if (K->RundenAnzeige > 0) Text(TEXT("Rundenzeit ") + Zeit(k.Letzte), B / 2, H * .22f, 62 * M, FLinearColor(1, .85f, .35f, FMath::Min(1.f, K->RundenAnzeige * 2)), .5f);
	if (k.Uhr < 0 && !Lernt && !K->Strecke.Hinweis.IsEmpty()) Text(K->Strecke.Hinweis, B / 2, H - 88 * M, 23 * M * FMath::Min(1.f, B * .66f / FMath::Max(1.f, Breite(K->Strecke.Hinweis, 23 * M))), FLinearColor(1, .88f, .5f), .5f); if (!Lernt && K->Rennzeit() < 9 && k.Uhr < 9 * GK::HZ) Text(Steuerhilfe(K->bPad), B / 2, H - 46 * M, 24 * M, FLinearColor(.85f, .87f, 1), .5f);
	BildZeit = FMath::Lerp(BildZeit <= 0 ? GetWorld()->GetDeltaSeconds() : BildZeit, GetWorld()->GetDeltaSeconds(), .05f); Text(FString::Printf(TEXT("%.0f FPS"), 1 / FMath::Max(.0005f, BildZeit)), 32 * M, 28 * M, 24 * M, FLinearColor(.75f, 1, .75f));
}
