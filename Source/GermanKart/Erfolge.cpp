#include "Erfolge.h"
#include "Geist.h"
#include "Konto.h"
#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace GK
{
	enum { GOLD, SILBER, BRONZE }; constexpr int32 FELD = 8; // so viele Karts braucht ein Rennen, damit ein Sieg zählt
	static const TCHAR* STUFE[3] = { TEXT("gold"), TEXT("silber"), TEXT("bronze") };
	static int32 AlleStrecken() { int32 n = 0; for (const FCup& c : Cups()) n += c.Orte.Num(); return n; }
	// Kennungen nie ändern, sonst verlieren Spieler ihren Stand. Sie sind dieselben wie im bisherigen Spiel
	const TArray<FErfolg>& AlleErfolge()
	{
		static const TArray<FErfolg> L = [] { TArray<FErfolg> l = {
			{ TEXT("tour-gold"), TEXT("Deutschlandmeister"), TEXT("Gewinne eine Deutschland-Tour"), TEXT("🏆"), GOLD }, { TEXT("tour-silber"), TEXT("Vizemeister"), TEXT("Werde Zweiter einer Deutschland-Tour"), TEXT("🥈"), SILBER }, { TEXT("tour-bronze"), TEXT("Auf dem Treppchen"), TEXT("Werde Dritter einer Deutschland-Tour"), TEXT("🥉"), BRONZE },
			{ TEXT("welt-gold"), TEXT("Grand-World-Champion"), TEXT("Gewinne den Grand-World-Cup"), TEXT("🌍"), GOLD }, { TEXT("welt-podest"), TEXT("Weltklasse"), TEXT("Komm im Grand-World-Cup unter die ersten drei"), TEXT("🎖️"), SILBER },
			{ TEXT("pokal-hamburg"), TEXT("Hafenmeister"), TEXT("Gewinne den Hamburg-Cup"), TEXT("⚓"), GOLD }, { TEXT("pokal-berlin"), TEXT("Hauptstadtheld"), TEXT("Gewinne den Berlin-Cup"), TEXT("🐻"), GOLD }, { TEXT("pokal-bayern"), TEXT("Gipfelstürmer"), TEXT("Gewinne den Bayern-Cup"), TEXT("🏔️"), GOLD }, { TEXT("pokal-nrw"), TEXT("Ruhrpott-Legende"), TEXT("Gewinne den Nordrhein-Westfalen-Cup"), TEXT("⛏️"), GOLD }, { TEXT("pokal-bw"), TEXT("Uhrwerkmeister"), TEXT("Gewinne den Baden-Württemberg-Cup"), TEXT("⚙️"), GOLD }, { TEXT("pokal-hessen"), TEXT("Herkulesbezwinger"), TEXT("Gewinne den Hessen-Cup"), TEXT("⛲"), GOLD }, { TEXT("pokal-sachsen"), TEXT("Elbkapitän"), TEXT("Gewinne den Sachsen-Cup"), TEXT("🎭"), GOLD }, { TEXT("pokal-niedersachsen"), TEXT("Heidekönig"), TEXT("Gewinne den Niedersachsen-Cup"), TEXT("🐝"), GOLD }, { TEXT("pokal-sh"), TEXT("Fördekapitän"), TEXT("Gewinne den Schleswig-Holstein-Cup"), TEXT("⛵"), GOLD },
			{ TEXT("sieg-1"), TEXT("Erster Sieg"), TEXT("Gewinne ein Rennen gegen mindestens sieben Gegner"), TEXT("🏁"), BRONZE }, { TEXT("sieg-25"), TEXT("Seriensieger"), TEXT("Gewinne 25 Rennen"), TEXT("👑"), GOLD, 25 }, { TEXT("sieg-150"), TEXT("Vollgas"), TEXT("Gewinne ein Rennen gegen starke Gegner"), TEXT("🔥"), SILBER },
			{ TEXT("sauber"), TEXT("Weiße Weste"), TEXT("Gewinne, ohne einmal getroffen zu werden"), TEXT("🤍"), SILBER }, { TEXT("aufholjagd"), TEXT("Von hinten aufgerollt"), TEXT("Beginne die letzte Runde auf Platz 8 oder schlechter und gewinne"), TEXT("🚀"), GOLD }, { TEXT("foto"), TEXT("Fotofinish"), TEXT("Gewinne mit weniger als einer Zehntelsekunde Vorsprung"), TEXT("📸"), SILBER, 1, true },
			{ TEXT("ko-sieg"), TEXT("Der Letzte räumt auf"), TEXT("Bleib im K.-o.-Rennen als Einziger übrig"), TEXT("🧹"), SILBER }, { TEXT("ko-knapp"), TEXT("Um Borstenbreite"), TEXT("Verlasse im K.-o.-Rennen 10-mal den letzten Platz, kurz bevor die Kehrmaschine kommt"), TEXT("😅"), BRONZE, 10 },
			{ TEXT("team-sieg"), TEXT("Zusammenhalt"), TEXT("Gewinne 5 Team-Rennen mit deinem Team"), TEXT("🤜"), BRONZE, 5 }, { TEXT("team-held"), TEXT("Zugpferd"), TEXT("Gewinne ein Team-Rennen und werde selbst Erster"), TEXT("🐎"), SILBER },
			{ TEXT("arena-sieg"), TEXT("Herzkönig"), TEXT("Gewinne einen Arena-Kampf"), TEXT("💘"), SILBER }, { TEXT("arena-20"), TEXT("Lebkuchenbäckerei"), TEXT("Habe im Arena-Kampf 20 Herzen auf einmal"), TEXT("🍪"), BRONZE }, { TEXT("arena-gold"), TEXT("Goldenes Händchen"), TEXT("Hol dir 10 goldene Herzen"), TEXT("💛"), SILBER, 10 }, { TEXT("arena-klau"), TEXT("Herzensbrecher"), TEXT("Klau im Arena-Kampf 25 Herzen mit Schub oder Abschleppseil"), TEXT("💔"), SILBER, 25 },
			{ TEXT("strecken"), TEXT("Deutschlandreise"), TEXT("Fahre auf jeder Strecke ein Rennen zu Ende"), TEXT("🗺️"), SILBER, AlleStrecken() }, { TEXT("berufe"), TEXT("Alleskönner"), TEXT("Fahre mit jedem Beruf ein Rennen zu Ende"), TEXT("🧰"), SILBER, AlleFahrer().Num() }, { TEXT("karts"), TEXT("Fuhrpark"), TEXT("Fahre mit jedem Kart ein Rennen zu Ende"), TEXT("🛁"), SILBER, AlleKarts().Num() },
			{ TEXT("km-100"), TEXT("Pendler"), TEXT("Fahre 100 Kilometer"), TEXT("🛣️"), BRONZE, 100 }, { TEXT("km-1000"), TEXT("Fernfahrer"), TEXT("Fahre 1000 Kilometer"), TEXT("🚚"), GOLD, 1000 },
			{ TEXT("start"), TEXT("Kavalierstart"), TEXT("Schaffe 10 Startschübe"), TEXT("🚦"), BRONZE, 10 }, { TEXT("drift"), TEXT("Driftkönig"), TEXT("Löse 100 pinke Driftschübe aus"), TEXT("💗"), SILBER, 100 }, { TEXT("kisten"), TEXT("Kistenknacker"), TEXT("Fahre 250 Kisten ein"), TEXT("🎁"), BRONZE, 250 },
			{ TEXT("brezel"), TEXT("Helmkönig"), TEXT("Triff 25 Gegner mit dem Wurfhelm"), TEXT("🥨"), SILBER, 25 }, { TEXT("zwerg"), TEXT("Spürnase"), TEXT("Triff 15 Gegner mit dem Suchhelm"), TEXT("🧙"), BRONZE, 15 }, { TEXT("schild"), TEXT("Bitte wenden"), TEXT("Schicke 15 Gegner in die Umleitung"), TEXT("🚧"), BRONZE, 15 },
			{ TEXT("schirm"), TEXT("Gut behelmt"), TEXT("Wehre 15 Angriffe mit dem Glanzhelm ab"), TEXT("☂️"), BRONZE, 15 }, { TEXT("tauchen"), TEXT("Elbtaucher"), TEXT("Fahre 20-mal unter Wasser"), TEXT("🤿"), BRONZE, 20 },
			{ TEXT("bestzeit"), TEXT("Gegen die Uhr"), TEXT("Beende ein Zeitrennen"), TEXT("⏱️"), BRONZE }, { TEXT("geist"), TEXT("Geisterjäger"), TEXT("Schlage 10-mal deine eigene Bestzeit"), TEXT("👻"), SILBER, 10 },
			{ TEXT("freunde"), TEXT("Gute Nachbarschaft"), TEXT("Beende ein Online-Rennen mit einem Freund"), TEXT("🤝"), BRONZE }, { TEXT("volles-haus"), TEXT("Volles Haus"), TEXT("Gewinne online gegen mindestens drei Freunde"), TEXT("🎉"), GOLD },
			{ TEXT("kaefer"), TEXT("Käfertaxi"), TEXT("Lass dich 20-mal vom Marienkäfer zurückbringen"), TEXT("🐞"), BRONZE, 20, true }, { TEXT("knall"), TEXT("Kuckuck!"), TEXT("Lass 5 Kuckucksuhren auf deinem Kart hochgehen"), TEXT("🕰️"), BRONZE, 5, true },
			{ TEXT("alles"), TEXT("Legende der Landstraße"), TEXT("Hol dir alle anderen Achievements"), TEXT("🌟"), GOLD } }; l.Last().Ziel = l.Num() - 1; return l; }();
		return L;
	}
	static TSharedPtr<FJsonObject> Hole(const FString& Datei) { FString T; TSharedPtr<FJsonObject> J; if (FFileHelper::LoadFileToString(T, *Datei, FFileHelper::EHashOptions::None, FILEREAD_Silent)) FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J); return J; }
	// Erst daneben schreiben, dann umbenennen. So liest der Launcher nie eine halbe Datei
	static void Schreibe(const TSharedRef<FJsonObject>& J, const FString& Datei) { FString T; FJsonSerializer::Serialize(J, TJsonWriterFactory<>::Create(&T)); if (FFileHelper::SaveStringToFile(T, *(Datei + TEXT(".tmp")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)) IFileManager::Get().Move(*Datei, *(Datei + TEXT(".tmp")), true, true); }
	static FString Launcher() { return Testlauf() ? Ablage() / TEXT("germankart.json") : FPlatformMisc::GetEnvironmentVariable(TEXT("APPDATA")) / TEXT("W-BABY/Achievements/germankart.json"); }
	bool FErfolge::TeilKaufen(ETeil T, int32 i) { if (TeilFrei(T, i)) return true; const int32 P = TeilPreis(T, i); if (Muenzen < P) return false; Muenzen -= P; if (T == T_LACK) Lacke.Add(AlleLacke()[i]); else Teile.Add(TeilId(T, i)); Sichern(); return true; }
	bool FErfolge::CupKaufen(int32 i) { if (CupFrei(i)) return true; if (Muenzen < CUPPREIS) return false; Muenzen -= CUPPREIS; Laender.Add(Cups()[i].Land); Sichern(); return true; }
	void FErfolge::Anpassen(FStarter& W, const FStarter& Statt) const { for (int32 t = 0; t < T_ZAHL; t++) { const ETeil T = (ETeil)t; if (!TeilFrei(T, W.Teil(T))) W.Setze(T, TeilFrei(T, Statt.Teil(T)) ? Statt.Teil(T) : T == T_FRONT || T == T_HECK ? W.Kart : 0); } }
	void FErfolge::Laden()
	{
		const TSharedPtr<FJsonObject> J = Konten().Stand; if (J) { double z; const TArray<TSharedPtr<FJsonValue>>* a; if (J->TryGetNumberField(TEXT("muenzen"), z)) Muenzen = FMath::Clamp(z, 0., 1e9); if (J->TryGetArrayField(TEXT("lacke"), a)) for (const auto& v : *a) Lacke.AddUnique(v->AsString()); if (J->TryGetArrayField(TEXT("teile"), a)) for (const auto& v : *a) Teile.AddUnique(v->AsString()); if (J->TryGetArrayField(TEXT("laender"), a)) for (const auto& v : *a) Laender.AddUnique(v->AsString()); }
		if (J) for (const FErfolg& e : AlleErfolge())
		{
			const TSharedPtr<FJsonObject>* o; double z; FString s; const TArray<TSharedPtr<FJsonValue>>* a; if (J->TryGetObjectField(TEXT("zahl"), o) && (*o)->TryGetNumberField(e.Id, z) && z > 0) Zahl.Add(e.Id, z);
			if (J->TryGetObjectField(TEXT("frei"), o) && (*o)->TryGetStringField(e.Id, s)) Frei.Add(e.Id, s); if (J->TryGetObjectField(TEXT("menge"), o) && (*o)->TryGetArrayField(e.Id, a)) for (const auto& v : *a) Menge.FindOrAdd(e.Id).AddUnique(v->AsString());
		}
		// Was der Launcher schon kennt, geht nur in das erste Konto
		if (Konten().Da() && !Konten().bUebernahme) return;
		if (const TSharedPtr<FJsonObject> J2 = Hole(Launcher())) { const TArray<TSharedPtr<FJsonValue>>* L; if (J2->TryGetArrayField(TEXT("achievements"), L)) for (const auto& v : *L)
		{
			const TSharedPtr<FJsonObject>* o; FString Id, Wann; if (!v->TryGetObject(o) || !(*o)->TryGetStringField(TEXT("id"), Id)) continue; const FErfolg* e = AlleErfolge().FindByPredicate([&](const FErfolg& q) { return Id == q.Id; }); if (!e) continue; if ((*o)->TryGetStringField(TEXT("freigeschaltet"), Wann) && !Wann.IsEmpty() && !Frei.Contains(Id)) Frei.Add(Id, Wann);
			const TSharedPtr<FJsonObject>* f; double z; if (Id != TEXT("strecken") && Id != TEXT("berufe") && Id != TEXT("karts") && (*o)->TryGetObjectField(TEXT("fortschritt"), f) && (*f)->TryGetNumberField(TEXT("ist"), z) && z > Zahl.FindRef(Id)) Zahl.Add(Id, z);
		} }
	}
	int32 FErfolge::Ist(const FErfolg& e) const { if (Hat(e)) return e.Ziel; if (const TArray<FString>* m = Menge.Find(e.Id)) return FMath::Min(e.Ziel, m->Num()); return FMath::Min(e.Ziel, FMath::FloorToInt32(Zahl.FindRef(e.Id))); }
	void FErfolge::Plus(const TCHAR* Id, double n) { Zahl.FindOrAdd(Id) += n; Pruefe(Id); }
	void FErfolge::Dazu(const TCHAR* Id, const FString& Was) { Menge.FindOrAdd(Id).AddUnique(Was); Pruefe(Id); }
	void FErfolge::Pruefe(const FString& Id)
	{
		const TArray<FErfolg>& A = AlleErfolge(); const int32 i = A.IndexOfByPredicate([&](const FErfolg& e) { return Id == e.Id; }); if (i < 0 || Hat(A[i]) || Ist(A[i]) < A[i].Ziel) return;
		Frei.Add(Id, FDateTime::UtcNow().ToIso8601()); Neu.Add(i); if (Id != TEXT("alles")) { int32 n = 0; for (const FErfolg& e : A) n += Hat(e) && FCString::Strcmp(e.Id, TEXT("alles")); Zahl.Add(TEXT("alles"), n); Pruefe(TEXT("alles")); }
	}
	void FErfolge::Sichern()
	{
		if (!Konten().Da()) return; const TSharedRef<FJsonObject> J = MakeShared<FJsonObject>(), Z = MakeShared<FJsonObject>(), M = MakeShared<FJsonObject>(), F = MakeShared<FJsonObject>(); for (const auto& [k, v] : Zahl) Z->SetNumberField(k, v); for (const auto& [k, v] : Frei) F->SetStringField(k, v); for (const auto& [k, v] : Menge) { TArray<TSharedPtr<FJsonValue>> a; for (const FString& s : v) a.Add(MakeShared<FJsonValueString>(s)); M->SetArrayField(k, a); }
		J->SetObjectField(TEXT("zahl"), Z); J->SetObjectField(TEXT("menge"), M); J->SetObjectField(TEXT("frei"), F); J->SetNumberField(TEXT("muenzen"), Muenzen); for (const auto& [N, Li] : { TPair<const TCHAR*, const TArray<FString>*>(TEXT("lacke"), &Lacke), TPair<const TCHAR*, const TArray<FString>*>(TEXT("teile"), &Teile), TPair<const TCHAR*, const TArray<FString>*>(TEXT("laender"), &Laender) }) { TArray<TSharedPtr<FJsonValue>> l; for (const FString& s : *Li) l.Add(MakeShared<FJsonValueString>(s)); J->SetArrayField(N, l); } Ungesichert = 0; Konten().Stand = J; Konten().Sichern(); Melden();
	}
	void FErfolge::Melden() const
	{
		const TSharedRef<FJsonObject> L = MakeShared<FJsonObject>(); L->SetNumberField(TEXT("format"), 1); L->SetStringField(TEXT("app"), TEXT("germankart")); TArray<TSharedPtr<FJsonValue>> a;
		for (const FErfolg& e : AlleErfolge())
		{
			const TSharedRef<FJsonObject> o = MakeShared<FJsonObject>(), f = MakeShared<FJsonObject>(); o->SetStringField(TEXT("id"), e.Id); o->SetStringField(TEXT("name"), e.Name); o->SetStringField(TEXT("beschreibung"), e.Text); o->SetStringField(TEXT("zeichen"), e.Zeichen); o->SetStringField(TEXT("stufe"), STUFE[e.Stufe]);
			if (const FString* w = Frei.Find(e.Id)) o->SetStringField(TEXT("freigeschaltet"), *w); else o->SetField(TEXT("freigeschaltet"), MakeShared<FJsonValueNull>()); f->SetNumberField(TEXT("ist"), Ist(e)); f->SetNumberField(TEXT("ziel"), e.Ziel); o->SetObjectField(TEXT("fortschritt"), f); o->SetBoolField(TEXT("geheim"), e.Geheim); a.Add(MakeShared<FJsonValueObject>(o));
		}
		L->SetArrayField(TEXT("achievements"), a); Schreibe(L, Launcher());
	}
	FErfolge& Erfolge() { static FErfolge E; static bool b = false; if (!b) { b = true; E.Laden(); } return E; }

	void FFahrtenbuch::Meldungen(const TArray<FMeldung>& L)
	{
		FErfolge& E = Erfolge(); if (!Fertig) for (const FMeldung& m : L) if (m.Nr == 0) switch (m.Art)
		{
		case M_KISTE: E.Plus(TEXT("kisten")); break; case M_SCHIRM: E.Plus(TEXT("schirm")); break; case M_KNALL: E.Plus(TEXT("knall")); break; case M_KLAU: E.Plus(TEXT("arena-klau")); break; case M_TREFFER: case M_UMLEITUNG: Treffer++; break;
		case M_HERZ: if (m.Wert >= JAGD_WERT) E.Plus(TEXT("arena-gold")); break; case M_TAT: if (m.Wert == 0) E.Plus(TEXT("brezel")); else if (m.Wert == 2) E.Plus(TEXT("zwerg")); else if (m.Wert == 3) E.Plus(TEXT("schild")); break; default: break;
		}
	}
	void FFahrtenbuch::Schritt(const FRennen& R, const FKart& W)
	{
		const FKart& k = R.K[0]; if (Fertig || k.Uhr <= 0 || k.Fertig > 0 || k.Raus > 0) return; FErfolge& E = Erfolge(); const FFahrwerte F;
		if (W.Uhr <= 0 && k.Schub > .9) E.Plus(TEXT("start")); if (W.Drift && !k.Drift && W.Ladung >= F.Stufe[2] && k.Schub > F.Schub[2] - .15) E.Plus(TEXT("drift")); if (k.Heben > 0 && !(W.Heben > 0)) E.Plus(TEXT("kaefer")); if (k.Platt > W.Platt + .2 || (k.Zettel > 0 && k.Zettel <= ZETTEL_AN && W.Zettel > ZETTEL_AN)) Treffer++; Meter += FMath::Abs(k.v) * DT;
		if (R.Regel == R_KO) { const bool l = R.Letzter() == 0; const int32 n = R.Noch(); if (WarLetzter && !l && R.KoZeit() < 2.5 && n == NochAlt) E.Plus(TEXT("ko-knapp")); WarLetzter = l; NochAlt = n; } if (R.Regel == R_ARENA && k.Herz >= 20 && W.Herz < 20) E.Plus(TEXT("arena-20"));
		if (R.Regel != R_ARENA && k.Runde > Runde) { Runde = k.Runde; if (Runde == R.Runden - 1) VorLetzte = k.Platz; } if (k.Uhr % 10 == 0 && R.T->Wasser.Num()) { const bool n = R.T->Taucht(k.s) != nullptr; if (n && !Nass) E.Plus(TEXT("tauchen")); Nass = n; }
	}
	void FFahrtenbuch::Weg() { FErfolge& E = Erfolge(); E.Plus(TEXT("km-100"), Meter / 1000); E.Plus(TEXT("km-1000"), Meter / 1000); Meter = 0; }
	void FFahrtenbuch::Dabei(bool Strecke) { FErfolge& E = Erfolge(); const FAblauf& A = Ablauf(); if (Strecke) E.Dazu(TEXT("strecken"), A.Karte()); E.Dazu(TEXT("berufe"), FString::FromInt(A.Ich.Fahrer)); E.Dazu(TEXT("karts"), FString::FromInt(A.Ich.Kart)); if (Menschen > 1) E.Plus(TEXT("freunde")); }
	void FFahrtenbuch::Ende(const FRennen& R)
	{
		if (Fertig) return; Fertig = true; FErfolge& E = Erfolge(); const bool Erster = R.K[0].Platz == 1 && !(R.K[0].Raus > 0), Voll = R.K.Num() >= FELD; Weg(); Dabei(R.Regel != R_ARENA && R.Regel != R_KO);
		if (R.Regel == R_TEAM && Voll && R.TeamSieger() == R.K[0].Team) { E.Plus(TEXT("team-sieg")); if (Erster) E.Plus(TEXT("team-held")); }
		if (Erster && Voll)
		{
			E.Plus(TEXT("sieg-1")); E.Plus(TEXT("sieg-25")); if (R.Staerke == 2) E.Plus(TEXT("sieg-150")); if (R.Regel == R_KO) E.Plus(TEXT("ko-sieg")); else if (R.Regel == R_ARENA) E.Plus(TEXT("arena-sieg"));
			else { if (!Treffer) E.Plus(TEXT("sauber")); if (VorLetzte >= 8) E.Plus(TEXT("aufholjagd")); if (R.Folge.Num() > 1 && R.K[R.Folge[1]].Fertig > 0 && R.K[R.Folge[1]].Fertig - R.K[0].Fertig < .1) E.Plus(TEXT("foto")); }
		}
		if (Erster && Menschen > 3) E.Plus(TEXT("volles-haus")); E.Sichern();
	}
	void FFahrtenbuch::Serie(const FAblauf& A)
	{
		static const TCHAR* POKAL[] = { TEXT("pokal-hamburg"), TEXT("pokal-berlin"), TEXT("pokal-bayern"), TEXT("pokal-nrw"), TEXT("pokal-bw"), TEXT("pokal-hessen"), TEXT("pokal-sachsen"), TEXT("pokal-niedersachsen"), TEXT("pokal-sh") }; static const TCHAR* TOUR[] = { TEXT("tour-gold"), TEXT("tour-silber"), TEXT("tour-bronze") }; FErfolge& E = Erfolge(); const int32 p = A.Stand().Find(0);
		if (A.Art == A_CUP && !p && A.Cup < UE_ARRAY_COUNT(POKAL)) E.Plus(POKAL[A.Cup]); if (A.Art == A_TOUR && p >= 0 && p < 3) E.Plus(TOUR[p]); if (A.Art == A_WELT && p >= 0 && p < 3) { E.Plus(TEXT("welt-podest")); if (!p) E.Plus(TEXT("welt-gold")); } E.Sichern();
	}
	void FFahrtenbuch::Zeit(const FRennen& R, bool Besser) { if (Fertig) return; Fertig = true; FErfolge& E = Erfolge(); E.Plus(TEXT("bestzeit")); if (Besser) E.Plus(TEXT("geist")); Weg(); Dabei(true); E.Sichern(); }
}
