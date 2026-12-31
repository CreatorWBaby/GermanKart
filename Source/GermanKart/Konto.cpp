#include "Konto.h"
#include "Erfolge.h"
#include "Geist.h"
#include "Strecken.h"
#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "Hash/Blake3.h"
#include "Misc/AES.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace GK
{
	// ---- Siegel: Kopf (8) | Zufall (16) | verschlüsselter Inhalt | Prüfsumme (32) ----
	static const uint8 KOPF[8] = { 'S', 'P', 'X', 'K', 1, 0, 0, 0 };
	// 32 Bytes zum Verschlüsseln, 32 für die Prüfsumme. Beim Packen entsteht die Datei aus dem Schlüssel auf Eriks PC und liegt nur im verschlüsselten Paket. Im Editor gilt ein offener Ersatz
	static const TArray<uint8>& Schluessel()
	{
		static const TArray<uint8> S = [] { TArray<uint8> D; if (FFileHelper::LoadFileToArray(D, *(FPaths::ProjectContentDir() / TEXT("Daten/siegel.bin")), FILEREAD_Silent) && D.Num() == 64) return D; D.Reset(); for (uint8 i = 0; i < 2; i++) { FBlake3 B; B.Update("SpazzerX nur Entwicklung", 24); B.Update(&i, 1); const FBlake3Hash h = B.Finalize(); D.Append(h.GetBytes(), 32); } UE_LOG(LogTemp, Display, TEXT("GK Siegel: Entwicklung")); return D; }();
		return S;
	}
	static void Summe(const uint8* D, int32 n, const FString& Zweck, uint8 (&Aus)[32]) { const FTCHARToUTF8 z(*(Testlauf() ? TEXT("Test:") + Zweck : Zweck)); /* Konten aus Testfahrten gelten im echten Spiel nicht */ const uint32 l = z.Length(); FBlake3 B; B.Update(Schluessel().GetData() + 32, 32); B.Update(&l, 4); B.Update(z.Get(), l); B.Update(D, n); const FBlake3Hash h = B.Finalize(); FMemory::Memcpy(Aus, h.GetBytes(), 32); }
	static void Strom(uint8* D, int32 n, const uint8* Zufallsteil) // verschlüsselt und entschlüsselt: Zählerbetrieb, jeder Block bekommt eine eigene Maske
	{
		TArray<uint8> K; K.SetNumUninitialized(Align(n, 16)); for (int32 b = 0; b * 16 < K.Num(); b++) { FMemory::Memcpy(&K[b * 16], Zufallsteil, 12); for (int32 i = 0; i < 4; i++) K[b * 16 + 12 + i] = Zufallsteil[12 + i] ^ uint8(b >> (24 - i * 8)); }
		if (K.Num()) FAES::EncryptData(K.GetData(), K.Num(), Schluessel().GetData(), 32); for (int32 i = 0; i < n; i++) D[i] ^= K[i];
	}
	static bool Auf(const FString& Datei, const FString& Zweck, TArray<uint8>& Klar)
	{
		TArray<uint8> D; if (!FFileHelper::LoadFileToArray(D, *Datei, FILEREAD_Silent) || D.Num() < 56 || FMemory::Memcmp(D.GetData(), KOPF, 8)) return false; uint8 P[32]; const int32 n = D.Num() - 32; Summe(D.GetData(), n, Zweck, P); if (FMemory::Memcmp(P, D.GetData() + n, 32)) return false;
		Klar = TArray<uint8>(D.GetData() + 24, n - 24); Strom(Klar.GetData(), Klar.Num(), D.GetData() + 8); return true;
	}
	bool Versiegle(const TArray<uint8>& Klar, const FString& Datei, const FString& Zweck)
	{
		TArray<uint8> D(KOPF, 8); const FGuid z = FGuid::NewGuid(); D.Append((const uint8*)&z, 16); D.Append(Klar); Strom(D.GetData() + 24, Klar.Num(), D.GetData() + 8); uint8 P[32]; Summe(D.GetData(), D.Num(), Zweck, P); D.Append(P, 32);
		// Erst daneben schreiben und nachlesen, dann tauschen. Nur ein heiler alter Stand wird zur Sicherung
		const FString Neu = Datei + TEXT(".neu"), Alt = Datei + TEXT(".alt"); IFileManager& F = IFileManager::Get(); TArray<uint8> T; if (!FFileHelper::SaveArrayToFile(D, *Neu) || !Auf(Neu, Zweck, T) || T != Klar) return false;
		if (Auf(Datei, Zweck, T)) F.Move(*Alt, *Datei, true, true); if (!F.Move(*Datei, *Neu, true, true)) return false; if (!F.FileExists(*Alt)) F.Copy(*Alt, *Datei); return true;
	}
	ESiegel Entsiegle(TArray<uint8>& Klar, const FString& Datei, const FString& Zweck)
	{
		if (Auf(Datei, Zweck, Klar)) return ESiegel::Gut; const FString Alt = Datei + TEXT(".alt"); if (Auf(Alt, Zweck, Klar)) return ESiegel::Sicherung;
		IFileManager& F = IFileManager::Get(); return F.FileExists(*Datei) || F.FileExists(*Alt) ? ESiegel::Kaputt : ESiegel::Fehlt;
	}

	// ---- Konten ----
	static const TCHAR* NAMEN[] = { TEXT("Fahrer"), TEXT("Kart"), TEXT("Front"), TEXT("Heck"), TEXT("Motor"), TEXT("Fahrwerk"), TEXT("Aero"), TEXT("Auspuff"), TEXT("Reifen"), TEXT("Lack"), TEXT("Team"), TEXT("Gegner") };
	static FString Alle() { return Ablage() / TEXT("Konten"); }
	FString FKonten::Ordner(const FString& Wen) { return Alle() / Wen; }
	FString FKonten::Sauber(const FString& N) { static const FString Auch = TEXT("ÄÖÜäöüß-. "); FString S; for (TCHAR c : N) if ((c < 128 && FChar::IsAlnum(c)) || Auch.Contains(FString::Chr(c), ESearchCase::CaseSensitive)) S += c; return S.TrimStartAndEnd().Left(LAENGE).TrimEnd(); }
	FStarter FKonten::Fahrzeug(const TMap<FString, int32>& W)
	{
		FStarter I; auto L = [&](const TCHAR* N, int32 n) { return FMath::Clamp(W.FindRef(N), 0, n - 1); }; const int32 k = AlleKarts().Num();
		I.Fahrer = L(TEXT("Fahrer"), AlleFahrer().Num()); I.Kart = L(TEXT("Kart"), k); I.Reifen = L(TEXT("Reifen"), AlleReifen().Num()); I.Lack = L(TEXT("Lack"), AlleLacke().Num()); I.Front = L(TEXT("Front"), k + 1) - 1; I.Heck = L(TEXT("Heck"), k + 1) - 1;
		I.Motor = L(TEXT("Motor"), AlleMotoren().Num()); I.Fahrwerk = L(TEXT("Fahrwerk"), AlleFahrwerke().Num()); I.Aero = L(TEXT("Aero"), AlleAero().Num()); I.Auspuff = L(TEXT("Auspuff"), AlleAuspuffe().Num()); I.Richten(); return I;
	}
	ESiegel FKonten::Hole(const FString& Wen, TSharedPtr<FJsonObject>& J)
	{
		TArray<uint8> D; ESiegel S = Entsiegle(D, Ordner(Wen) / TEXT("Konto.spx"), TEXT("Konto:") + Wen); if (S != ESiegel::Gut && S != ESiegel::Sicherung) return S;
		const FUTF8ToTCHAR T((const ANSICHAR*)D.GetData(), D.Num()); FString w; if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(FString(T.Length(), T.Get())), J) || !J || !J->TryGetStringField(TEXT("id"), w) || w != Wen) { J.Reset(); return ESiegel::Kaputt; } return S;
	}
	static TMap<FString, int32> Zahlen(const TSharedPtr<FJsonObject>& J) { TMap<FString, int32> W; const TSharedPtr<FJsonObject>* o; if (J && J->TryGetObjectField(TEXT("werte"), o)) for (const auto& [k, v] : (*o)->Values) { double z; if (v && v->TryGetNumber(z)) W.Add(FString(k), (int32)FMath::Clamp(z, -1e9, 1e9)); } return W; }
	void FKonten::Lies()
	{
		Liste.Reset(); TArray<FString> O; IFileManager::Get().FindFiles(O, *(Alle() / TEXT("*")), false, true);
		for (const FString& o : O)
		{
			FGuid g; if (o.Len() != 32 || !FGuid::ParseExact(o, EGuidFormats::Digits, g)) continue; TSharedPtr<FJsonObject> J; const ESiegel S = Hole(o, J); if (S == ESiegel::Fehlt) continue; FKontoInfo I; I.Id = o; I.Heil = J.IsValid(); if (!J) { I.Name = TEXT("Beschädigtes Konto"); Liste.Add(I); continue; }
			J->TryGetStringField(TEXT("name"), I.Name); J->TryGetStringField(TEXT("angelegt"), I.Seit); I.Wer = Fahrzeug(Zahlen(J)); const TSharedPtr<FJsonObject>* s; if (J->TryGetObjectField(TEXT("stand"), s)) { (*s)->TryGetNumberField(TEXT("muenzen"), I.Muenzen); const TArray<TSharedPtr<FJsonValue>>* a; if ((*s)->TryGetArrayField(TEXT("laender"), a)) I.Cups += a->Num(); FErfolge E; if ((*s)->TryGetArrayField(TEXT("lacke"), a)) for (const auto& v : *a) E.Lacke.Add(v->AsString()); if ((*s)->TryGetArrayField(TEXT("teile"), a)) for (const auto& v : *a) E.Teile.Add(v->AsString()); E.Anpassen(I.Wer, FStarter()); const TSharedPtr<FJsonObject>* f; if ((*s)->TryGetObjectField(TEXT("frei"), f)) I.Erfolge = (*f)->Values.Num(); } Liste.Add(I);
		}
		Liste.StableSort([](const FKontoInfo& a, const FKontoInfo& b) { return a.Heil != b.Heil ? a.Heil : a.Seit < b.Seit; });
	}
	// Spielstand aus der Zeit vor den Konten: wird gelesen, aber nie verändert oder gelöscht. Coins und Käufe gelten nur für eine Übergangszeit, danach kann sich niemand mit einer selbst geschriebenen alten Datei etwas gutschreiben
	void FKonten::Altes()
	{
		static const TCHAR* TEIL = TEXT("GermanKart"); int32 z = 0; auto Nimm = [&](const FString& N) { if (GConfig->GetInt(TEIL, *N, z, GGameUserSettingsIni)) { Werte.Add(N, z); bAlt = true; } }; for (const TCHAR* N : NAMEN) Nimm(N); bool h = false; if (GConfig->GetBool(TEIL, TEXT("Lenkhilfe"), h, GGameUserSettingsIni)) Werte.Add(TEXT("Lenkhilfe"), h);
		TArray<FString> P = { TEXT("Tour"), TEXT("Welt") }; for (const FCup& c : Cups()) P.Add(c.Land); for (const FString& p : P) for (int32 s = 0; s < 3; s++) Nimm(FString::Printf(TEXT("Pokal_%s_%d"), *p, s)); GConfig->GetString(TEIL, TEXT("Spieler"), Name, GGameUserSettingsIni); Name = Sauber(Name);
		FString T; if (FDateTime::UtcNow() < FDateTime(2027, 2, 1) && FFileHelper::LoadFileToString(T, *(Ablage() / TEXT("Achievements.json")), FFileHelper::EHashOptions::None, FILEREAD_Silent) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), Stand) && Stand) bAlt = true;
	}
	void FKonten::Zeitenholen() const
	{
		TArray<FString> L; const FString O = Ablage() / TEXT("Bestzeiten"); IFileManager::Get().FindFiles(L, *(O / TEXT("*.gkz")), true, false);
		for (const FString& l : L) { TArray<uint8> D; const FString Ort = FPaths::GetBaseFilename(l); if (FFileHelper::LoadFileToArray(D, *(O / l), FILEREAD_Silent)) Versiegle(D, Zeitdatei(Ort), Zeitzweck(Ort)); }
	}
	void FKonten::Start()
	{
		Lies(); if (!Heile()) { Altes(); if (Testlauf() && !FParse::Param(FCommandLine::Get(), TEXT("GKKonto"))) Anlegen(TEXT("Test"), Wert(TEXT("Fahrer"))); return; }
		FString A; FFileHelper::LoadFileToString(A, *(Alle() / TEXT("aktiv.txt")), FFileHelper::EHashOptions::None, FILEREAD_Silent); A.TrimStartAndEndInline(); if (!Liste.ContainsByPredicate([&](const FKontoInfo& i) { return i.Id == A; }) && Heile() == 1) A = Liste[0].Id; if (!A.IsEmpty()) Waehle(A);
	}
	void FKonten::Neuladen() { Erfolge() = FErfolge(); Erfolge().Laden(); Ablauf().Lesen(); FFileHelper::SaveStringToFile(Id, *(Alle() / TEXT("aktiv.txt"))); }
	bool FKonten::Waehle(const FString& Wen)
	{
		if (Da() && Erfolge().Ungesichert) Erfolge().Sichern(); TSharedPtr<FJsonObject> J; const ESiegel S = Hole(Wen, J); if (!J) { Hinweis = TEXT("Dieser Spielstand ist beschädigt oder wurde verändert. Die Dateien bleiben liegen."); return false; }
		Id = Wen; Name.Reset(); Seit.Reset(); J->TryGetStringField(TEXT("name"), Name); J->TryGetStringField(TEXT("angelegt"), Seit); Werte = Zahlen(J); const TSharedPtr<FJsonObject>* s; Stand = J->TryGetObjectField(TEXT("stand"), s) ? *s : nullptr; bAlt = false; Hinweis.Reset(); Neuladen();
		if (S == ESiegel::Sicherung) { Hinweis = TEXT("Dein Spielstand war beschädigt oder verändert. Das Spiel hat die letzte Sicherung geladen."); Sichern(); } Erfolge().Melden(); return true;
	}
	bool FKonten::Anlegen(const FString& Neu, int32 Fahrer)
	{
		if (Liste.Num() >= HOECHSTENS) return false; if (Da() && Erfolge().Ungesichert) Erfolge().Sichern(); const bool Erstes = !Heile(); const TMap<FString, int32> WerteVor = Werte; const TSharedPtr<FJsonObject> StandVor = Stand; const FString IdVor = Id, NameVor = Name, SeitVor = Seit;
		if (!Erstes) { Werte.Reset(); Stand.Reset(); } Id = FGuid::NewGuid().ToString(EGuidFormats::Digits); Name = Sauber(Neu); if (Name.IsEmpty()) Name = FString::Printf(TEXT("Spieler %d"), Liste.Num() + 1); Seit = FDateTime::UtcNow().ToIso8601(); Setze(TEXT("Fahrer"), Fahrer);
		// Laden holt beim ersten Konto auch die Achievements, die der Launcher schon kennt
		bUebernahme = Erstes; Neuladen(); bUebernahme = false; Hinweis.Reset(); Erfolge().Sichern(); TSharedPtr<FJsonObject> J; if (Hole(Id, J) != ESiegel::Gut) { Id = IdVor; Name = NameVor; Seit = SeitVor; Werte = WerteVor; Stand = StandVor; if (Da()) Neuladen(); Hinweis = TEXT("Das Konto konnte nicht gespeichert werden. Ist auf der Festplatte noch Platz?"); return false; }
		if (Erstes) Zeitenholen(); bAlt = false; Lies(); return true;
	}
	void FKonten::Sichern()
	{
		if (!Da()) return; const TSharedRef<FJsonObject> J = MakeShared<FJsonObject>(), W = MakeShared<FJsonObject>(); for (const auto& [k, v] : Werte) W->SetNumberField(k, v); J->SetNumberField(TEXT("format"), 1); J->SetStringField(TEXT("id"), Id); J->SetStringField(TEXT("name"), Name); J->SetStringField(TEXT("angelegt"), Seit); J->SetStringField(TEXT("zuletzt"), FDateTime::UtcNow().ToIso8601()); J->SetObjectField(TEXT("werte"), W); if (Stand) J->SetObjectField(TEXT("stand"), Stand);
		FString T; FJsonSerializer::Serialize(J, TJsonWriterFactory<>::Create(&T)); const FTCHARToUTF8 u(*T); if (!Versiegle(TArray<uint8>((const uint8*)u.Get(), u.Length()), Ordner(Id) / TEXT("Konto.spx"), TEXT("Konto:") + Id)) Hinweis = TEXT("Dein Spielstand konnte nicht gespeichert werden. Ist auf der Festplatte noch Platz?");
	}
	FKonten& Konten() { static FKonten K; static bool b = false; if (!b) { b = true; K.Start(); } return K; }
}
