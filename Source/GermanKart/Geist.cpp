#include "Geist.h"
#include "Konto.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Serialization/MemoryReader.h"
#include "Serialization/MemoryWriter.h"

namespace GK
{
	bool Testlauf() { static const bool b = FCString::Strifind(FCommandLine::Get(), TEXT("-GK")) != nullptr; return b; }
	FString Ablage() { static const FString O = [] { if (!Testlauf()) return FPaths::ProjectSavedDir(); FString T = FPaths::ProjectSavedDir() / TEXT("Testlauf"), U; if (FParse::Value(FCommandLine::Get(), TEXT("GKAblage="), U)) T /= FPaths::MakeValidFileName(U); return T; }(); return O; } // -GKAblage=Name: Test mit eigenem, leerem Ordner
	bool FFahrt::Bei(double Uhr, FKart& k) const
	{
		const int32 n = P.Num() / 5; const double u = Uhr / TAKT; const int32 i = FMath::FloorToInt32(u); if (i < 0 || i + 1 >= n) return false; const double f = u - i; const float *a = &P[i * 5], *b = &P[i * 5 + 5]; if (FMath::Square(a[0] - b[0]) + FMath::Square(a[2] - b[2]) > 900) { k.x = b[0]; k.y = b[1]; k.z = b[2]; k.Gier = b[3]; k.Weg = b[4]; return true; }
		k.x = FMath::Lerp(a[0], b[0], f); k.y = FMath::Lerp(a[1], b[1], f); k.z = FMath::Lerp(a[2], b[2], f); k.Gier = a[3] + FMath::UnwindRadians((double)b[3] - a[3]) * f; k.Weg = FMath::Lerp(a[4], b[4], f); k.v = FMath::Sqrt(FMath::Square(b[0] - a[0]) + FMath::Square(b[2] - a[2])) * HZ / TAKT; return true;
	}
	double FFahrt::Abstand(const FKart& k) const
	{
		const int32 n = P.Num() / 5; if (n < 2) return 0; int32 a = 0, b = n - 1; while (b - a > 1) { const int32 m = (a + b) / 2; (P[m * 5 + 4] <= k.Weg ? a : b) = m; } const double w0 = P[a * 5 + 4], w1 = P[b * 5 + 4]; return (k.Uhr - (a + (w1 > w0 ? FMath::Clamp((k.Weg - w0) / (w1 - w0), 0., 1.) : 0)) * TAKT) * DT;
	}
	static bool Tausche(FArchive& A, FBestzeiten& B) { int32 V = 2; A << V; if (V != 1 && V != 2) return false; A << B.Zeiten << B.Beste.Zeit << B.Beste.Wer.Fahrer << B.Beste.Wer.Kart << B.Beste.Wer.Reifen << B.Beste.Wer.Lack; if (V > 1) { FStarter& W = B.Beste.Wer; A << W.Front << W.Heck << W.Motor << W.Fahrwerk << W.Aero << W.Auspuff; } A << B.Beste.P; return !A.IsError(); }
	void FBestzeiten::Laden(const FString& Ort)
	{
		*this = FBestzeiten(); TArray<uint8> D; const FKonten& Ko = Konten(); if (!Ko.Da()) return; if (const ESiegel s = Entsiegle(D, Ko.Zeitdatei(Ort), Ko.Zeitzweck(Ort)); s != ESiegel::Gut && s != ESiegel::Sicherung) return; FMemoryReader A(D); FStarter& W = Beste.Wer;
		if (!Tausche(A, *this) || Zeiten.Num() > 5 || Beste.P.Num() % 5 || !AlleFahrer().IsValidIndex(W.Fahrer) || !AlleKarts().IsValidIndex(W.Kart) || !AlleReifen().IsValidIndex(W.Reifen) || !AlleLacke().IsValidIndex(W.Lack) || !AlleMotoren().IsValidIndex(W.Motor) || !AlleFahrwerke().IsValidIndex(W.Fahrwerk) || !AlleAero().IsValidIndex(W.Aero) || !AlleAuspuffe().IsValidIndex(W.Auspuff)) *this = FBestzeiten(); else W.Richten();
	}
	int32 FBestzeiten::Eintragen(const FString& Ort, const FFahrt& F)
	{
		int32 i = 0; while (i < Zeiten.Num() && Zeiten[i] <= F.Zeit) i++; if (i > 4) return 0; Zeiten.Insert(F.Zeit, i); if (Zeiten.Num() > 5) Zeiten.SetNum(5); if (!i) Beste = F; Stand++;
		TArray<uint8> D; FMemoryWriter A(D); Tausche(A, *this); if (const FKonten& Ko = Konten(); Ko.Da()) Versiegle(D, Ko.Zeitdatei(Ort), Ko.Zeitzweck(Ort)); return i + 1;
	}
}
