#pragma once
// Lokale Konten: jedes hat eigenen Namen, Fahrzeug, Coins, Teile, Cups, Pokale, Bestzeiten und Achievements. Alles bleibt auf diesem PC, ohne Passwort und ohne E-Mail.
// Ablage: Saved/Konten/<Kennung>/Konto.spx und Bestzeiten/<Strecke>.spx, verschlüsselt und mit Prüfsumme. Daneben liegt je eine Sicherung (.alt).
// Die Kennung ist weltweit eindeutig. Daran kann später ein Konto im Launcher oder auf einem Server hängen.
#include "Fuhrpark.h"
class FJsonObject;

namespace GK
{
	enum class ESiegel : uint8 { Fehlt, Gut, Sicherung, Kaputt }; // Sicherung: die Datei war verändert oder beschädigt, gelesen wurde die Kopie daneben
	bool Versiegle(const TArray<uint8>& Klar, const FString& Datei, const FString& Zweck); ESiegel Entsiegle(TArray<uint8>& Klar, const FString& Datei, const FString& Zweck);

	struct FKontoInfo { FString Id, Name, Seit; bool Heil = true; FStarter Wer; int32 Muenzen = 0, Cups = 1, Erfolge = 0; }; // Kurzfassung für die Liste
	struct FKonten
	{
		static constexpr int32 HOECHSTENS = 6, LAENGE = 14;
		FString Id, Name, Hinweis; TArray<FKontoInfo> Liste; bool bAlt = false, bUebernahme = false; // bAlt: Es gibt noch kein Konto, aber einen Spielstand aus der Zeit davor
		bool Da() const { return !Id.IsEmpty(); } void Start(); void Lies();
		bool Anlegen(const FString& Neu, int32 Fahrer); bool Waehle(const FString& Wen); void Sichern();
		int32 Wert(const FString& N, int32 Sonst = 0) const { const int32* w = Werte.Find(N); return w ? *w : Sonst; } void Setze(const FString& N, int32 w) { Werte.Add(N, w); }
		FStarter Wer() const { return Fahrzeug(Werte); } FString Zeitdatei(const FString& Ort) const { return Ordner(Id) / TEXT("Bestzeiten") / Ort + TEXT(".spx"); } FString Zeitzweck(const FString& Ort) const { return TEXT("Zeit:") + Id + TEXT(":") + Ort; }
		TSharedPtr<FJsonObject> Stand; // Coins, Käufe und Achievements, gefüllt von FErfolge
		static FString Sauber(const FString& N); static FStarter Fahrzeug(const TMap<FString, int32>& W);
	private:
		TMap<FString, int32> Werte; FString Seit; static FString Ordner(const FString& Wen); void Neuladen(); void Altes(); void Zeitenholen() const; int32 Heile() const { int32 n = 0; for (const FKontoInfo& i : Liste) n += i.Heil; return n; } static ESiegel Hole(const FString& Wen, TSharedPtr<FJsonObject>& J);
	};
	FKonten& Konten();
}
