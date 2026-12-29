#include "Strecken.h"
#include "Misc/ConfigCacheIni.h"

namespace GK
{
	const TArray<FCup>& Cups()
	{
		static const TArray<FCup> L = {
			{ TEXT("Hamburg"), { { TEXT("Hafen"), TEXT("Hafen und Speicherstadt") }, { TEXT("Landungsbruecken"), TEXT("Landungsbrücken") }, { TEXT("Reeperbahn"), TEXT("Reeperbahn bei Nacht") } } },
			{ TEXT("Berlin"), { { TEXT("Spree"), TEXT("Brandenburger Tor und Spree") }, { TEXT("Alex"), TEXT("Alexanderplatz und U-Bahn") }, { TEXT("Olympia"), TEXT("Olympiastadion und Grunewald") } } },
			{ TEXT("Bayern"), { { TEXT("Schloss"), TEXT("Schloss Neuschwanstein") }, { TEXT("Volksfest"), TEXT("Volksfest in München") }, { TEXT("Zugspitze"), TEXT("Zugspitze") } } },
			{ TEXT("Nordrhein-Westfalen"), { { TEXT("Dom"), TEXT("Kölner Dom und Rhein") }, { TEXT("Zollverein"), TEXT("Zeche Zollverein") }, { TEXT("Drachenfels"), TEXT("Drachenfels") } } } };
		return L;
	}
	int32 PunkteFuer(int32 Platz) { static const int32 P[KARTS] = { 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1 }; return Platz > 0 && Platz <= KARTS ? P[Platz - 1] : 0; }
	void FAblauf::Zaehlen(const TArray<int32>& Folge) { if (bGezaehlt || !bCup) return; bGezaehlt = true; for (int32 i = 0; i < Folge.Num(); i++) Punkte[Folge[i]] += PunkteFuer(i + 1); }
	TArray<int32> FAblauf::Stand() const { TArray<int32> L; for (int32 i = 0; i < Punkte.Num(); i++) L.Add(i); L.StableSort([this](int32 a, int32 b) { return Punkte[a] > Punkte[b]; }); return L; }
	static const TCHAR* TEIL = TEXT("GermanKart");
	void FAblauf::Lesen()
	{
		auto L = [](const TCHAR* N, int32& w, int32 n) { GConfig->GetInt(TEIL, N, w, GGameUserSettingsIni); w = FMath::Clamp(w, 0, n - 1); };
		L(TEXT("Fahrer"), Ich.Fahrer, AlleFahrer().Num()); L(TEXT("Kart"), Ich.Kart, AlleKarts().Num()); L(TEXT("Reifen"), Ich.Reifen, AlleReifen().Num()); L(TEXT("Lack"), Ich.Lack, AlleLacke().Num()); GConfig->GetBool(TEIL, TEXT("Lenkhilfe"), bHilfe, GGameUserSettingsIni);
	}
	void FAblauf::Merken() const
	{
		GConfig->SetInt(TEIL, TEXT("Fahrer"), Ich.Fahrer, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Kart"), Ich.Kart, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Reifen"), Ich.Reifen, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Lack"), Ich.Lack, GGameUserSettingsIni); GConfig->SetBool(TEIL, TEXT("Lenkhilfe"), bHilfe, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni);
	}
	void FAblauf::Mischen() { FRandomStream Z(FMath::Rand()); Wer = { Ich }; Auffuellen(Wer, KARTS, Z); }
	FAblauf& Ablauf() { static FAblauf A = [] { FAblauf a; a.Lesen(); return a; }(); return A; }
}
