#include "Strecken.h"
#include "Konto.h"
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
			{ TEXT("Hessen"), { { TEXT("Skyline"), TEXT("Frankfurter Skyline") }, { TEXT("Saalburg"), TEXT("Saalburg und Limes") }, { TEXT("Wilhelmshoehe"), TEXT("Bergpark Wilhelmshöhe") } } },
			{ TEXT("Sachsen"), { { TEXT("Dresden"), TEXT("Dresdner Altstadt") }, { TEXT("Bastei"), TEXT("Bastei") }, { TEXT("Denkmal"), TEXT("Völkerschlachtdenkmal") } } },
			{ TEXT("Niedersachsen"), { { TEXT("Pilsum"), TEXT("Leuchtturm Pilsum") }, { TEXT("Heide"), TEXT("Lüneburger Heide") }, { TEXT("Harz"), TEXT("Rammelsberg im Harz") } } },
			{ TEXT("Schleswig-Holstein"), { { TEXT("Sylt"), TEXT("Sylt und Wattenmeer") }, { TEXT("Luebeck"), TEXT("Lübecker Altstadt") }, { TEXT("Kiel"), TEXT("Kieler Förde") } } } };
		return L;
	}
	int32 PunkteFuer(int32 Platz) { static const int32 P[KARTS] = { 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1 }; return Platz > 0 && Platz <= KARTS ? P[Platz - 1] : 0; }
	void FAblauf::Starten(EArt A, int32 C) { Besitz = 0; for (int32 i = 0; i < Cups().Num(); i++) if (A == A_WELT || i == C || Erfolge().CupFrei(i)) Besitz |= 1u << i; bTitel = false; Art = A; Regel = R_RENNEN; Cup = A == A_WELT ? 0 : C; Laender = { Cup }; Lauf = 0; Nummer = 1; Punkte.Init(0, KARTS); bGezaehlt = false; if (!bOnline) Wer.Reset(); }
	static int32 Etappen(uint32 Besitz) { return FMath::Min(5, (int32)FMath::CountBits(Besitz & ((1u << Cups().Num()) - 1))); }
	void FAblauf::Zaehlen(const TArray<int32>& Folge) { if (bGezaehlt || !Serie()) return; bGezaehlt = true; for (int32 i = 0; i < Folge.Num(); i++) Punkte[Folge[i]] += PunkteFuer(i + 1); }
	int32 FAblauf::Rennen() const { if (Art == A_EINZELN) return 1; if (Art == A_CUP) return Cups()[Cup].Orte.Num(); int32 n = 0; for (int32 i = 0; i < (Art == A_TOUR ? Etappen(Besitz) : Cups().Num()); i++) n += Cups()[i].Orte.Num(); return n; }
	FString FAblauf::Titel() const { return Regel == R_ARENA ? TEXT("Kirmesplatz") : Cups()[Cup].Orte[Lauf].Titel; }
	FString FAblauf::Name() const { static const TCHAR* R[] = { TEXT("Einzelrennen"), TEXT("K.-o.-Rennen"), TEXT("Team-Rennen"), TEXT("Arena-Kampf"), TEXT("Zeitrennen"), TEXT("Fahrschule") }; return Art == A_CUP ? FString(Cups()[Cup].Land) + TEXT("-Cup") : Art == A_TOUR ? TEXT("Deutschland-Tour") : Art == A_WELT ? TEXT("Grand-World-Cup") : R[Regel]; }
	TArray<int32> FAblauf::Offen() const { TArray<int32> L; for (int32 i = 0; i < Cups().Num(); i++) if (!Laender.Contains(i) && Besitz >> i & 1) L.Add(i); return L; }
	EWeiter FAblauf::Danach() const
	{
		if (Art == A_EINZELN) return W_ENDE; if (Lauf + 1 < Cups()[Cup].Orte.Num()) return W_RENNEN; if (Art == A_CUP) return W_ENDE; if (Art == A_WELT) return Cup + 1 < Cups().Num() ? W_RENNEN : W_ENDE;
		return Laender.Num() >= Etappen(Besitz) ? W_ENDE : Offen().Num() > 1 ? W_WAHL : W_RENNEN;
	}
	void FAblauf::Weiter(int32 Land) { bGezaehlt = false; Nummer++; if (Lauf + 1 < Cups()[Cup].Orte.Num()) { Lauf++; return; } const TArray<int32> L = Offen(); Cup = Art == A_WELT ? Cup + 1 : L.Contains(Land) ? Land : L[0]; Lauf = 0; Laender.Add(Cup); }
	TArray<int32> FAblauf::Stand() const { TArray<int32> L; for (int32 i = 0; i < Punkte.Num(); i++) L.Add(i); L.StableSort([this](int32 a, int32 b) { return Punkte[a] > Punkte[b]; }); return L; }
	static const TCHAR* TEIL = TEXT("GermanKart");
	// Fahrzeug, Lenkhilfe, Team und Name gehören zum Konto, die Lautstärke zum PC
	void FAblauf::Lesen()
	{
		auto L = [](const TCHAR* N, int32& w, int32 n) { GConfig->GetInt(TEIL, N, w, GGameUserSettingsIni); w = FMath::Clamp(w, 0, n - 1); }; L(TEXT("Lautstaerke"), Laut[0], 11); L(TEXT("LautMusik"), Laut[1], 11); L(TEXT("LautEffekte"), Laut[2], 11); L(TEXT("Latenz"), Latenz, 3); L(TEXT("Hoch"), Hoch, 3); L(TEXT("HochStufe"), HochStufe, 3); L(TEXT("Zwischen"), Zwischen, 3); L(TEXT("Aufloesung3D"), Aufloesung3D, 101); if (Aufloesung3D && Aufloesung3D < 50) Aufloesung3D = 0; GConfig->GetBool(TEIL, TEXT("Vibration"), bVibration, GGameUserSettingsIni);
		const FKonten& K = Konten(); Ich = K.Wer(); Erfolge().Anpassen(Ich, FStarter()); bHilfe = K.Wert(TEXT("Lenkhilfe")) != 0; Team = K.Wert(TEXT("Team")) & 1; Spieler = K.Name;
	}
	void FAblauf::Merken() const
	{
		GConfig->SetInt(TEIL, TEXT("Lautstaerke"), Laut[0], GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("LautMusik"), Laut[1], GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("LautEffekte"), Laut[2], GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Latenz"), Latenz, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Hoch"), Hoch, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("HochStufe"), HochStufe, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Zwischen"), Zwischen, GGameUserSettingsIni); GConfig->SetInt(TEIL, TEXT("Aufloesung3D"), Aufloesung3D, GGameUserSettingsIni); GConfig->SetBool(TEIL, TEXT("Vibration"), bVibration, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni);
		FKonten& K = Konten(); if (!K.Da()) return; K.Setze(TEXT("Fahrer"), Ich.Fahrer); static const TCHAR* N[T_ZAHL] = { TEXT("Kart"), TEXT("Front"), TEXT("Heck"), TEXT("Motor"), TEXT("Fahrwerk"), TEXT("Aero"), TEXT("Auspuff"), TEXT("Reifen"), TEXT("Lack") };
		for (int32 t = 0; t < T_ZAHL; t++) if (const ETeil T = (ETeil)t; Erfolge().TeilFrei(T, Ich.Teil(T))) K.Setze(N[t], T == T_FRONT ? Ich.Front + 1 : T == T_HECK ? Ich.Heck + 1 : Ich.Teil(T)); // was nur anprobiert wird, bleibt nicht
		K.Setze(TEXT("Lenkhilfe"), bHilfe); K.Setze(TEXT("Team"), Team); if (const FString n = FKonten::Sauber(Spieler); !n.IsEmpty()) K.Name = n; K.Sichern();
	}
	void FAblauf::Mischen() { FRandomStream Z(FMath::Rand()); Wer = { Ich }; Auffuellen(Wer, KARTS, Z); }
	FAblauf& Ablauf() { static FAblauf A; static bool b = false; if (!b) { b = true; A.Lesen(); } return A; }
}
