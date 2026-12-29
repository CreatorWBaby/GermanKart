#include "Sprache.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"

namespace GK
{
	namespace
	{
		struct FMuster { TArray<FString> Teile; FString Ziel; int32 Fest = 0; }; // Text mit Lücken: „Raum {}“
		struct FSprachen
		{
			TArray<FString> Kuerzel, Namen; int32 Wahl = 0; TMap<FString, FString> Fest, Schon; TArray<FMuster> Muster; TSet<FString> Fehlt; bool bPruefen = false;
			static FString Ordner() { return FPaths::ProjectContentDir() / TEXT("Daten/Sprachen"); }
			FSprachen()
			{
				Kuerzel = { TEXT("de") }; Namen = { TEXT("Deutsch") }; TArray<FString> D; IFileManager::Get().FindFiles(D, *(Ordner() / TEXT("*.txt")), true, false); D.Sort();
				for (const FString& d : D) { TArray<FString> Z; FFileHelper::LoadFileToStringArray(Z, *(Ordner() / d)); FString N = FPaths::GetBaseFilename(d); for (const FString& z : Z) if (z.StartsWith(TEXT("@Name => "))) { N = z.Mid(9).TrimStartAndEnd(); break; } Kuerzel.Add(FPaths::GetBaseFilename(d)); Namen.Add(N); }
				FString W; bPruefen = FParse::Value(FCommandLine::Get(), TEXT("GKSprache="), W); if (!bPruefen) GConfig->GetString(TEXT("GermanKart"), TEXT("Sprache"), W, GGameUserSettingsIni);
				// Beim ersten Start die Sprache von Windows, sonst Englisch
				if (Kuerzel.Find(W) == INDEX_NONE) { W = FPlatformMisc::GetDefaultLanguage().Left(2).ToLower(); if (Kuerzel.Find(W) == INDEX_NONE) W = TEXT("en"); }
				Wahl = FMath::Max(0, Kuerzel.Find(W)); Laden();
			}
			void Laden()
			{
				Fest.Reset(); Schon.Reset(); Muster.Reset(); if (!Wahl) return; TArray<FString> Z; FFileHelper::LoadFileToStringArray(Z, *(Ordner() / Kuerzel[Wahl] + TEXT(".txt")));
				for (const FString& z : Z)
				{
					FString A, B; if (z.StartsWith(TEXT("#")) || z.StartsWith(TEXT("@")) || !z.Split(TEXT(" => "), &A, &B)) continue;
					if (!A.Contains(TEXT("{}"))) { Fest.Add(A, B); continue; }
					FMuster M; A.ParseIntoArray(M.Teile, TEXT("{}"), false); M.Ziel = B; for (const FString& t : M.Teile) M.Fest += t.Len(); Muster.Add(M);
				}
				Muster.StableSort([](const FMuster& a, const FMuster& b) { return a.Fest > b.Fest; }); // das genaueste zuerst
			}
			static bool Passt(const FMuster& M, const FString& T, TArray<FString>& Werte)
			{
				Werte.Reset(); const int32 n = M.Teile.Num(); if (M.Teile[0].Len() && !T.StartsWith(M.Teile[0], ESearchCase::CaseSensitive)) return false; int32 p = M.Teile[0].Len();
				for (int32 i = 1; i < n; i++)
				{
					const FString& t = M.Teile[i]; int32 q;
					if (i == n - 1) { q = T.Len() - t.Len(); if (q < p || (t.Len() && !T.EndsWith(t, ESearchCase::CaseSensitive))) return false; } else { q = T.Find(t, ESearchCase::CaseSensitive, ESearchDir::FromStart, p); if (q < 0) return false; }
					Werte.Add(T.Mid(p, q - p)); p = q + t.Len();
				}
				return true;
			}
			FString Suchen(const FString& T, int32 Tiefe)
			{
				if (const FString* f = Fest.Find(T)) return *f;
				bool bWort = false; for (TCHAR c : T) bWort |= FChar::IsAlpha(c); if (!bWort || Tiefe > 3) return T;
				TArray<FString> W; for (const FMuster& M : Muster) if (Passt(M, T, W)) { FString R = M.Ziel; for (const FString& w : W) { const int32 i = R.Find(TEXT("{}")); if (i < 0) break; const FString V = w.TrimStartAndEnd(); R = R.Left(i) + TEXT("\x1") + R.Mid(i + 2); R.ReplaceInline(TEXT("\x1"), *Suchen(V, Tiefe + 1)); } return R; }
				FString A, B; if (T.Split(TEXT(", "), &A, &B)) return Suchen(A, Tiefe + 1) + TEXT(", ") + Suchen(B, Tiefe + 1);
				if (bPruefen && !Fehlt.Contains(T)) { Fehlt.Add(T); FFileHelper::SaveStringToFile(T + TEXT("\n"), *(FPaths::ProjectSavedDir() / TEXT("sprache_fehlt.txt")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM, &IFileManager::Get(), FILEWRITE_Append); }
				return T;
			}
		};
		FSprachen& Alle() { static FSprachen S; return S; }
	}
	FString Tr(const FString& T)
	{
		FSprachen& S = Alle(); if (!S.Wahl || T.IsEmpty()) return T; if (const FString* f = S.Schon.Find(T)) return *f;
		if (S.Schon.Num() > 4000) S.Schon.Reset(); return S.Schon.Add(T, S.Suchen(T, 0)); // Uhren erzeugen ständig neue Texte
	}
	FString Sprachname() { FSprachen& S = Alle(); return S.Namen[S.Wahl]; }
	void SpracheWeiter(int32 Schritt) { FSprachen& S = Alle(); const int32 n = S.Kuerzel.Num(); S.Wahl = ((S.Wahl + Schritt) % n + n) % n; S.Laden(); if (S.bPruefen) return; GConfig->SetString(TEXT("GermanKart"), TEXT("Sprache"), *S.Kuerzel[S.Wahl], GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); }
}
