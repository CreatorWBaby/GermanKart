#pragma once
// Spielablauf, Anzeigen am Bildrand und das Menü mit den Grafikeinstellungen.
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Fuhrpark.h"
#include "GameFramework/PlayerController.h"
#include "Engine/GameViewportClient.h"
#include "KartSpiel.generated.h"

class AKartFigur; class UTexture2D; class UOnline;

// Fängt getippte Zeichen ab, so gehen auch Umlaute und jede Tastaturbelegung
UCLASS()
class GERMANKART_API UKartFenster : public UGameViewportClient
{
	GENERATED_BODY()
public:
	static FString Getippt; virtual bool InputChar(FViewport* V, int32 Nr, TCHAR C) override { if (Super::InputChar(V, Nr, C)) return true; if (Getippt.Len() < 64) Getippt += C; return false; }
};

UCLASS()
class GERMANKART_API AKartSpielModus : public AGameModeBase
{
	GENERATED_BODY()
public:
	AKartSpielModus();
};

UCLASS()
class GERMANKART_API AKartSteuerung : public APlayerController
{
	GENERATED_BODY()
public:
	AKartSteuerung();
	virtual void BeginPlay() override;
	virtual void PlayerTick(float Dt) override; using APlayerController::InputKey; virtual bool InputKey(const FInputKeyEventArgs& P) override; virtual void UpdateForceFeedback(IInputInterface* I, const int32 Nr) override;
	enum class ESeite : uint8 { Titel, Werkstatt, Einzeln, Cup, Pause, Einstellungen, Freunde, Raum, Wahl, Erfolge, Konten, KontoNeu, Schule, Abspann };
	enum class EPunkt : uint8 { Werkstatt, Fahrer, Kart, Front, Heck, Motor, Fahrwerk, Aero, Auspuff, Reifen, Lack, Kaufen, Gesperrt, Lenkhilfe, Einzeln, Cup, Einstellungen, Beenden, WahlCup, WahlOrt, Gegner, Los, Zurueck, Weiterfahren, Neustart, Titel, Grafik, Fenster, Aufloesung, Schaerfe, Fps, VSync, Sprache, Gesamt, Musik, Effekte, Rennart, Serie, Team, Freunde, Erfolge, Name, Code, Adresse, Oeffnen, Beitreten, Bereit, Verlassen, Konto, KontoWahl, KontoNeu, Anlegen, Schule, Vibration, Teamgroesse, Latenz, Hoch, HochStufe, Zwischen, Abspann };
	struct FZeile { EPunkt Punkt; FString Name, Wert; };
	bool bMenue = false; int32 Zeile = 0, WahlCup = 0, WahlOrt = 0, WahlRegel = 0, WahlArt = 1, WahlErfolg = 0, Rolle = 0; FString Code, Adresse, Neuname; ESeite Seite = ESeite::Titel; float Laden = 0; // Laden: gleich wird die Strecke gewechselt
	float Schleier = 1, Fortschritt = 0; bool bSzeneDa = false; double SzeneAb = 0; double RuhigAb = 0; int32 Gebaut = -1; void Szene(float Dt); float Vorspann = -1, Marke = 0; bool Vorspannen(float Dt); // Startanimation mit S, P und X, läuft einmal je Programmstart. Ladebild vor dem Menü, bis die Hintergrundszene vollständig ist
	struct FAngebot { int32 Teil = -1, Nr = 0, Cup = -1, Preis = 0; explicit operator bool() const { return Teil >= 0 || Cup >= 0; } FString Name() const; }; FAngebot Angebot() const; // was auf dieser Seite gerade zu kaufen ist
	bool bStand = false; // Cup: Gesamtstand statt Rennergebnis zeigen
	TArray<FZeile> Zeilen() const; UOnline* Online() const; void Ton(const TCHAR* Name, float Laut = .4f) const; float Popup = 0; int32 PopupNr = -1; // gerade geholtes Achievement
	bool Text() const { const auto L = Zeilen(); return bMenue && L.IsValidIndex(Zeile) && (L[Zeile].Punkt == EPunkt::Name || L[Zeile].Punkt == EPunkt::Code || L[Zeile].Punkt == EPunkt::Adresse); }
	// Maus: Die Anzeige trägt ein, was wo liegt. Art 0 Zeile, 1 Schieberegler, 2 Streckenbild, 3 Achievement, 4 Zurück, 5 Fahrerbild. Mitte: links davon wird zurückgeblättert
	struct FFeld { FBox2D Kasten; int32 Art = 0, Nr = 0; float Mitte = -1; }; mutable TArray<FFeld> Felder;
	void Wechsle(const FString& Ort); void Nach(); // Nach: weiter nach dem Zieleinlauf
	// Die beiden Pfeile unter Rennergebnis und Gesamtstand
	enum class EZiel : uint8 { Weiter, Nochmal, Gesamt, Raum, Ehrung, Menue }; struct FKnopf { EZiel Ziel; FString Name, Dazu; }; bool Ergebnis() const; TArray<FKnopf> Knoepfe() const; void Druecke(EZiel Z); void Knopfwahl(float Dt); int32 Knopf = 0;
private:
	bool Maus(); void Zeiger(); FVector2D MausOrt = FVector2D(-1, -1), MausTest = FVector2D(-1, -1); int32 Zieht = -1; bool bZeiger = false, bTestKlick = false;
	void Tippen(); void Netz(); void Umziehen(const GK::FStarter& W); void Kontowechsel(bool bNeu = false); GK::FStarter Echt; int32 GezeigtesKonto = -1; /* Echt: Fahrzeug des angemeldeten Kontos, solange auf den Kontoseiten andere zu sehen sind */ void ZumTitel(); void Raumwahl(int32 R); void Tests(float Dt);
	void Oeffnen(bool bAuf); void Zeige(ESeite S); void Aendern(int32 Richtung); void Waehlen(); void Zurueck(); void Uebernehmen(); FString Ziel; ESeite Vorige = ESeite::Titel; GK::FStarter Passt; int32 Zuletzt = 0; // Passt: so sah das Fahrzeug mit eigenen Teilen aus. Zuletzt: Teil, das gerade gewechselt wurde
	int32 Probe = 0; // nur für Testläufe
};

UCLASS()
class GERMANKART_API AKartAnzeige : public AHUD
{
	GENERATED_BODY()
public:
	AKartAnzeige();
	virtual void BeginPlay() override;
	virtual void DrawHUD() override; void Zeichne(); void Ladebild(const AKartSteuerung& S); void Vorspann(const AKartSteuerung& S); void Marke(float X, float Y, float Breit, float Deck = 1); void Auftakt(float t); UPROPERTY() TObjectPtr<class UMaterialInstanceDynamic> Wasserbild; struct FTropfen { float T; FVector3f X, V; }; TArray<FTropfen> Tropfen; void Abspann(const AKartSteuerung& S); void Fein(const AKartSteuerung& S); UPROPERTY() TObjectPtr<class UTextureRenderTarget2D> Leinwand; // Fein: zeichnet Startanimation und Ladebild doppelt so groß und verkleinert, damit alle Kanten glatt sind
private:
	struct FZeichen { float X = 0, Y = 0, B = 0, Vor = 0; };
	UPROPERTY() TObjectPtr<UTexture2D> Schrift; UPROPERTY() TObjectPtr<UTexture2D> Glatt; bool bTinte = false; /* bTinte: Schrift ohne dunklen Rand, für dunkle Farben auf hellem Grund */ UPROPERTY() TMap<int32, TObjectPtr<UTexture2D>> Items; UPROPERTY() TMap<FString, TObjectPtr<UTexture2D>> Vorschau; void Bild(const FString& Ort, float X, float Y, float B, float H, bool An); void Stand();
	TMap<int32, FZeichen> Zeichen; float M = 1, BildZeit = 0;
	void Uebersicht(const AKartFigur& K); // Strecke mit Abzweigungen und Abkürzungen, vor dem Countdown
	void Platzziffer(int32 Platz, float X, float Y, float G); bool Helmfolge(int32 I, FVector2D Ort, float G, float Deckung); UPROPERTY() TObjectPtr<UTexture2D> Helm; UPROPERTY() TArray<TObjectPtr<UTexture2D>> Metall; /* 1., 2., 3.: Ziffer und Maske */ bool bOhneLogo = false, bLinear = false; /* bLinear: auf der Leinwand mischt die Grafikkarte linear, Durchsichtiges wirkt dort kräftiger */ UPROPERTY() TArray<TObjectPtr<UTexture2D>> Lettern; /* S, P, X: roh, lackiert, Maske */ float Dehnung = 1; void Namensschilder(const AKartFigur& K); float Breite(const FString& T, float H) const; void Text(const FString& T, float X, float Y, float H, FLinearColor F = FLinearColor::White, float Lage = 0); void Kasten(float X, float Y, float B, float H, FLinearColor F); void Coins(int32 n, float X, float Y, float G); void Werkstatt(const AKartSteuerung& S); void Menue(const AKartSteuerung& S); void Kopf(float Y, float G, bool Start); void Karte(const AKartFigur& K); void Pfeile(const AKartSteuerung& S); double PfeilAb = 0, PfeilBild = 0; UPROPERTY() TArray<TObjectPtr<UTexture2D>> Pfeil; /* gewählt, nicht gewählt, Maske, Winkel */ void Itemfeld(int32 I, bool Da, int32 Zahl); void Tabelle(const AKartFigur& K); void Erfolge(const AKartSteuerung& S); void Raum(const AKartSteuerung& S); void Konten(const AKartSteuerung& S); void Foto(int32 Fahrer, float X, float Y, float G, FLinearColor Rand); void Passend(const FString& T, float X, float Y, float G, float Platz, FLinearColor F = FLinearColor::White, float Mitte = 0); void Unterricht(const AKartFigur& K); void Schein(const AKartFigur& K); void Regeln(const AKartFigur& K); void Gefahr(const AKartFigur& K); void ItemBild(int32 I, float X, float Y, float G, float Deckung = 1); void Zeichen_(const TCHAR* N, float X, float Y, float G);
};
