#include "Strecken.h"
#include "Erfolge.h"
#include "Misc/ConfigCacheIni.h"

namespace GK
{
	const TArray<FCup>& Cups()
	{
		static const TArray<FCup> L = {
			{ TEXT("Hamburg"), { { TEXT("Hafen"), TEXT("Containerhafen") }, { TEXT("Landungsbruecken"), TEXT("Landungsbrücken") }, { TEXT("Reeperbahn"), TEXT("Reeperbahn bei Nacht") } } },
			{ TEXT("Berlin"), { { TEXT("Spree"), TEXT("Spree und Tor") }, { TEXT("Alex"), TEXT("Alexanderplatz") }, { TEXT("Olympia"), TEXT("Olympiastadion") } } },
			{ TEXT("Bayern"), { { TEXT("Schloss"), TEXT("Schloss Neuschwanstein") }, { TEXT("Volksfest"), TEXT("Volksfest in München") }, { TEXT("Zugspitze"), TEXT("Zugspitze") } } },
			{ TEXT("Nordrhein-Westfalen"), { { TEXT("Dom"), TEXT("Kölner Dom und Rhein") }, { TEXT("Zollverein"), TEXT("Zeche Zollverein") }, { TEXT("Drachenfels"), TEXT("Drachenfels") } } },
			{ TEXT("Baden-Württemberg"), { { TEXT("Heidelberg"), TEXT("Heidelberger Schloss und Neckar") }, { TEXT("Titisee"), TEXT("Titisee und Schwarzwald") }, { TEXT("Fernsehturm"), TEXT("Stuttgarter Fernsehturm") } } },
			{ TEXT("Hessen"), { { TEXT("Skyline"), TEXT("Frankfurter Skyline") }, { TEXT("Saalburg"), TEXT("Saalburg und Limes") }, { TEXT("Wilhelmshoehe"), TEXT("Bergpark Wilhelmshöhe") } } } };
		return L;
	}
	int32 PunkteFuer(int32 Platz) { static const int32 P[KARTS] = { 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1 }; return Platz > 0 && Platz <= KARTS ? P[Platz - 1] : 0; }
	static int32 Etappen() { return FMath::Min(5, Cups().Num()); }
	void FAblauf::Zaehlen(const TArray<int32>& Folge) { if (bGezaehlt || !Serie()) return; bGezaehlt = true; for (int32 i = 0; i < Folge.Num(); i++) Punkte[Folge[i]] += PunkteFuer(i + 1); }
	int32 FAblauf::Rennen() const { if (Art == A_EINZELN) return 1; if (Art == A_CUP) return Cups()[Cup].Orte.Num(); int32 n = 0; for (int32 i = 0; i < (Art == A_TOUR ? Etappen() : Cups().Num()); i++) n += Cups()[i].Orte.Num(); return n; }
	FString FAblauf::Titel() const { return Regel == R_ARENA ? TEXT("Kirmesplatz") : Cups()[Cup].Orte[Lauf].Titel; }
	FString FAblauf::Name() const { static const TCHAR* R[] = { TEXT("Einzelrennen"), TEXT("K.-o.-Rennen"), TEXT("Team-Rennen"), TEXT("Arena-Kampf"), TEXT("Zeitrennen") }; return Art == A_CUP ? FString(Cups()[Cup].Land) + TEXT("-Cup") : Art == A_TOUR ? TEXT("Deutschland-Tour") : Art == A_WELT ? TEXT("Grand-World-Cup") : R[Regel]; }
	TArray<int32> FAblauf::Offen() const { TArray<int32> L; for (int32 i = 0; i < Cups().Num(); i++) if (!Laender.Contains(i)) L.Add(i); return L; }
	EWeiter FAblauf::Danach() const
	{
		if (Art == A_EINZELN) return W_ENDE; if (Lauf + 1 < Cups()[Cup].Orte.Num()) return W_RENNEN; if (Art == A_CUP) return W_ENDE; if (Art == A_WELT) return Cup + 1 < Cups().Num() ? W_RENNEN : W_ENDE;
		return Laender.Num() >= Etappen() ? W_ENDE : Offen().Num() > 1 ? W_WAHL : W_RENNEN;
	}
	void FAblauf::Weiter(int32 Land) { bGezaehlt = false; Nummer++; if (Lauf + 1 < Cups()[Cup].Orte.Num()) { Lauf++; return; } const TArray<int32> L = Offen(); Cup = Art == A_WELT ? Cup + 1 : L.Contains(Land) ? Land : L[0]; Lauf = 0; Laender.Add(Cup); }
	TArray<int32> FAblauf::Stand() const { TArray<int32> L; for (int32 i = 0; i < Punkte.Num(); i++) L.Add(i); L.StableSort([this](int32 a, int32 b) { return Punkte[a] > Punkte[b]; }); return L; }
	static const TCHAR* TEIL = TEXT("GermanKart");
	void FAblauf::Lesen()
	{
		auto L = [](const TCHAR* N, int32& w, int32 n) { GConfig->GetInt(TEIL, N, w, GGameUserSettingsIni); w = FMath::Clamp(w, 0, n - 1); };
		L(TEXT("Fahrer"), Ich.Fahrer, AlleFahrer().Num()); L(TEXT("Kart"), Ich.Kart, AlleKarts().Num()); L(TEXT("Reifen"), Ich.Reifen, AlleReifen().Num()); L(TEXT("Lack"), Ich.Lack, AlleLacke().Num()); if (!Erfolge().LackFrei(Ich.Lack)) Ich.Lack = 0; GConfig->GetBool(TEIL, TEXT("Lenkhilfe"), bHilfe, GGameUserSettingsIni); L(TEXT("Team"), Team, 2); L(TEXT("Lautstaerke"), Laut[0], 11); L(TEXT("LautMusik"), Laut[1], 11); L(TEXT("LautEffekte"), Laut[2], 11); GConfig->GetString(TEIL, TEXT("Spieler"), Spieler, GGameUserSettingsIni); Spieler = Spieler.Left(14);
	}
	void FAblauf::Merken() const
	{
		GConfig->SetInt(TEIL, TEXT("Fahrer"), Ich.Fahrer, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Kart"), Ich.Kart, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Reifen"), Ich.Reifen, GGameUserSettingsIni); if (Erfolge().LackFrei(Ich.Lack)) GConfig->SetInt(TEIL, TEXT("Lack"), Ich.Lack, GGameUserSettingsIni); // ein Lack, der nur anprobiert wird, bleibt nicht
		 GConfig->SetBool(TEIL, TEXT("Lenkhilfe"), bHilfe, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Team"), Team, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Lautstaerke"), Laut[0], GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("LautMusik"), Laut[1], GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("LautEffekte"), Laut[2], GGameUserSettingsIni); GConfig->SetString(TEIL, TEXT("Spieler"), *Spieler, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni);
	}
	void FAblauf::Mischen() { FRandomStream Z(FMath::Rand()); Wer = { Ich }; Auffuellen(Wer, KARTS, Z); }
	FAblauf& Ablauf() { static FAblauf A = [] { FAblauf a; a.Lesen(); return a; }(); return A; }
}
