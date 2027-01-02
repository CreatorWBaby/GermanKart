#include "Online.h"
#include "Common/UdpSocketBuilder.h"
#include "Epos.h"
#include "Geist.h"
#include "HAL/PlatformTime.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Serialization/MemoryReader.h"
#include "Serialization/MemoryWriter.h"
#include "SocketSubsystem.h"
#include "Sockets.h"

using namespace GK;
constexpr uint32 KENNWORT = 0x314F4B47; constexpr int32 VERSION = 11, PORT = 7787, PORTE = 4, STUECK = 1100; // VERSION erhöhen, sobald sich Pakete oder Fahrphysik ändern
constexpr double STILLE = 25; // Sekunden ohne Lebenszeichen, dann gilt jemand als weg. So lang, weil beim Laden einer Strecke niemand sendet
enum EPaket : uint8 { P_SUCHE, P_GEFUNDEN, P_HALLO, P_RAUM, P_EINGABE, P_STAND, P_NEIN, P_TSCHUESS };

struct FSchreiber : FMemoryWriter { FSchreiber(TArray<uint8>& D, uint8 Art) : FMemoryWriter(D) { uint32 k = KENNWORT; *this << k << Art; } };
static void Name(FArchive& A, FString& N) { TArray<uint8> b; if (A.IsSaving()) { const FTCHARToUTF8 u(*N.Left(14)); b.Append((const uint8*)u.Get(), FMath::Min(u.Length(), 56)); } uint8 n = b.Num(); A << n; if (n > 56) { A.SetError(); return; } b.SetNumZeroed(n); if (n) A.Serialize(b.GetData(), n); if (A.IsLoading()) { b.Add(0); N = FString(UTF8_TO_TCHAR((const char*)b.GetData())).Left(14); for (TCHAR& c : N) if (c < 32) c = ' '; } }
static void Byte(FArchive& A, int32& w, int32 Max) { uint8 b = w; A << b; w = b; if (w > Max) { w = 0; A.SetError(); } }
static void Starter(FArchive& A, FStarter& W) { Byte(A, W.Fahrer, AlleFahrer().Num() - 1); Byte(A, W.Kart, AlleKarts().Num() - 1); Byte(A, W.Reifen, AlleReifen().Num() - 1); Byte(A, W.Lack, AlleLacke().Num() - 1); int32 v = W.Front + 1, h = W.Heck + 1; Byte(A, v, AlleKarts().Num()); Byte(A, h, AlleKarts().Num()); W.Front = v - 1; W.Heck = h - 1; Byte(A, W.Motor, AlleMotoren().Num() - 1); Byte(A, W.Fahrwerk, AlleFahrwerke().Num() - 1); Byte(A, W.Aero, AlleAero().Num() - 1); Byte(A, W.Auspuff, AlleAuspuffe().Num() - 1); W.Richten(); }

// Zustand eines Karts. Nur was nicht null ist, wird geschickt
static void Kart(FArchive& A, FKart& k)
{
	double* const Z[] = { &k.x, &k.y, &k.z, &k.Gier, &k.v, &k.kx, &k.kz, &k.vy, &k.s, &k.d, &k.Weg, &k.Lenk, &k.Dreh, &k.Quer, &k.Gleit, &k.Ladung, &k.Schub, &k.Dreher, &k.Schutz, &k.Weg0, &k.Heben, &k.Gehalten, &k.Gebremst, &k.Sicher, &k.RundenStart, &k.Letzte, &k.Beste, &k.Schirm, &k.Rakete, &k.Aufholen, &k.Blitz, &k.Los, &k.Fertig, &k.Faktor, &k.Hilft, &k.Kran, &k.KranS, &k.KranD, &k.Flug, &k.FlugS, &k.fx, &k.fy, &k.fz, &k.Platt, &k.Zug, &k.Langsam, &k.Wirr, &k.Kuckuck, &k.KuckuckS, &k.Zettel, &k.ZettelS, &k.Raus, &k.HerzS };
	static_assert(UE_ARRAY_COUNT(Z) <= 64); uint64 Maske = 0; if (A.IsSaving()) for (int32 i = 0; i < (int32)UE_ARRAY_COUNT(Z); i++) if (*Z[i] != 0) Maske |= 1ull << i; A << Maske; for (int32 i = 0; i < (int32)UE_ARRAY_COUNT(Z); i++) { float f = 0; if (Maske >> i & 1) { f = (float)*Z[i]; A << f; if (!FMath::IsFinite(f)) { f = 0; A.SetError(); } } if (A.IsLoading()) *Z[i] = f; }
	int8 g[8] = { (int8)k.Drift, (int8)k.Runde, (int8)k.Hoechste, (int8)k.Item, (int8)k.ItemN, (int8)k.Platz, (int8)k.FlugNr, (int8)k.Team }; uint8 h = k.Herz, b = (int32)k.Luft | k.Trick << 1 | k.ImGras << 2 | k.ImWasser << 3 | k.Wunsch << 4 | k.Finale << 5; A.Serialize(g, 8); A << h << b << k.Vorher << k.Uhr;
	if (A.IsLoading()) { k.Drift = FMath::Clamp<int32>(g[0], -1, 1); k.Runde = g[1]; k.Hoechste = g[2]; k.Item = FMath::Clamp<int32>(g[3], 0, I_ZAHL - 1); k.ItemN = g[4]; k.Platz = g[5]; k.FlugNr = g[6]; k.Team = g[7] & 1; k.Herz = h; k.Luft = b & 1; k.Trick = b & 2; k.ImGras = b & 4; k.ImWasser = b & 8; k.Wunsch = b & 16; k.Finale = b & 32; }
}
static void Kurz(FArchive& A, double& w) { float f = w; A << f; w = f; }

FString UOnline::Adresse() const { bool b; const TSharedRef<FInternetAddr> a = ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->GetLocalHostAddr(*GLog, b); return a->ToString(false); }
bool UOnline::Offen(int32 P) { FUdpSocketBuilder B(TEXT("GermanKart")); B.AsNonBlocking().WithBroadcast().WithReceiveBufferSize(512 * 1024).WithSendBufferSize(512 * 1024).BoundToAddress(Testlauf() ? FIPv4Address::InternalLoopback : FIPv4Address::Any).BoundToPort(P); S = B.Build(); return S != nullptr; }
bool UOnline::Oeffnen()
{
	Verlassen(); Fehler.Reset(); Port = 0; for (int32 i = 0; i < PORTE && !Port; i++) if (Offen(PORT + i)) Port = PORT + i; if (!Port) { Fehler = TEXT("Der Raum ließ sich nicht öffnen."); return false; }
	static const TCHAR* ABC = TEXT("ABCDEFGHJKLMNPQRSTUVWXYZ"); Code.Reset(); const uint32 G = GetTypeHash(FGuid::NewGuid()); for (int32 i = 0; i < 4; i++) Code += ABC[(G >> i * 8 & 255) % 24]; // ohne I und O, die verwechselt man
	Rolle = ERolle::Gastgeber; Phase = EPhase::Raum; Nummer = Geladen = Ich = Wechsel = 0; Spieler.SetNum(1); FAblauf& A = Ablauf(); A.bOnline = true; Spieler[0].Name = A.Spieler.IsEmpty() ? TEXT("Gastgeber") : *A.Spieler; Spieler[0].Wer = A.Ich; Spieler[0].Bereit = true; Epos::Hosten(Code, Spieler[0].Name); return true;
}
void UOnline::Beitreten(const FString& RaumCode, const FString& Ziel)
{
	Verlassen(); Fehler.Reset(); Code = RaumCode.ToUpper(); if (Code.Len() != 4) { Fehler = TEXT("Der Code hat vier Buchstaben."); return; } FIPv4Address a; if (!Ziel.IsEmpty() && !FIPv4Address::Parse(Ziel, a)) { Fehler = TEXT("Die Adresse sieht so aus: 192.168.0.12"); return; } if (!Offen(0)) { Fehler = TEXT("Keine Verbindung zum Netzwerk."); return; }
	EposHost = FIPv4Endpoint::Any; Zieladresse = Ziel; Kennung = GetTypeHash(FGuid::NewGuid()) | 1; Rolle = ERolle::Suche; Phase = EPhase::Raum; Bereit = false; Nummer = Geladen = Wechsel = 0; SucheBis = FPlatformTime::Seconds() + (FParse::Param(FCommandLine::Get(), TEXT("GKNeuesGeraet")) ? 70 : Ziel.IsEmpty() && Epos::Moeglich() ? 20 : 6); NaechsterRuf = 0; Spieler.Reset(); if (Ziel.IsEmpty()) Epos::Suchen(Code, Ablauf().Spieler);
}
void UOnline::Verlassen()
{
	if (S) { TArray<uint8> D; FSchreiber W(D, P_TSCHUESS); W << Kennung; if (Rolle == ERolle::Gast) for (int32 i = 0; i < 3; i++) Raus(D, Host); if (Chef()) for (int32 i = 1; i < Spieler.Num(); i++) for (int32 j = 0; j < 3; j++) Raus(D, Spieler[i].Adresse); S->Close(); ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->DestroySocket(S); S = nullptr; Epos::Ende(); }
	Rolle = ERolle::Aus; Spieler.Reset(); FAblauf& A = Ablauf(); if (A.bOnline) { A.bOnline = false; A.Wer.Reset(); A.Namen.Reset(); A.Leute.Reset(); A.Teams.Reset(); A.Feldzahl = 0; }
}
void UOnline::Groessenwahl(int32 R)
{
	static const int32 G[] = { 1, 2, 3, 4, 6 }; int32 i = 4; for (int32 q = 0; q < 5; q++) if (G[q] == Groesse) i = q; if (R) for (int32 q = 0; q < 5; q++) { i = (i + R + 5) % 5; if (G[i] * 2 >= Spieler.Num()) break; } while (i < 4 && G[i] * 2 < Spieler.Num()) i++; Groesse = G[i];
}
// Große Pakete werden in Stücke geteilt, damit sie überall durchpassen
void UOnline::Raus(const TArray<uint8>& D, const FIPv4Endpoint& An)
{
	if (!S) return; const int32 n = FMath::DivideAndRoundUp(D.Num(), STUECK); PaketNr++; TArray<uint8> P; int32 weg; for (int32 i = 0; i < n; i++) { P.Reset(); P.Append({ (uint8)(PaketNr & 255), (uint8)(PaketNr >> 8), (uint8)i, (uint8)n }); P.Append(D.GetData() + i * STUECK, FMath::Min(STUECK, D.Num() - i * STUECK)); if (Verzug > 0) { if (FMath::FRand() > .02f) Spaeter.Add({ FPlatformTime::Seconds() + Verzug * FMath::FRandRange(.8, 1.4) / 1000, P, An }); } else if (Epos::Ist(An)) Epos::Sende(P.GetData(), P.Num(), An); else S->SendTo(P.GetData(), P.Num(), weg, *An.ToInternetAddr()); }
}
void UOnline::Suchen()
{
	TArray<uint8> D; FSchreiber W(D, P_SUCHE); int32 v = VERSION; FString c = Code; W << v; Name(W, c); TArray<FIPv4Address> Z; FIPv4Address a; if (FIPv4Address::Parse(Zieladresse, a)) Z.Add(a);
	else { Z.Add(FIPv4Address(255, 255, 255, 255)); Z.Add(FIPv4Address(127, 0, 0, 1)); TArray<TSharedPtr<FInternetAddr>> L; ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->GetLocalAdapterAddresses(L); for (const auto& l : L) { uint32 ip; l->GetIp(ip); if (ip) { a = FIPv4Address(ip); Z.AddUnique(FIPv4Address(a.A, a.B, a.C, 255)); } } }
	if (Epos::Ist(EposHost)) Raus(D, EposHost);
	static const bool bNurEpic = FParse::Param(FCommandLine::Get(), TEXT("GKNurEpic")); if (bNurEpic) Z.Reset(); // nur zum Prüfen der Epic-Verbindung
	for (const FIPv4Address& z : Z) for (int32 i = 0; i < PORTE; i++) Raus(D, FIPv4Endpoint(z, PORT + i));
}
void UOnline::Hallo()
{
	TArray<uint8> D; FSchreiber W(D, P_HALLO); int32 v = VERSION; FString c = Code; FAblauf& A = Ablauf(); FString n = A.Spieler; FStarter w = A.Ich; uint8 b = (int32)Bereit | A.bHilfe << 1 | (A.Team & 1) << 2; W << v << Kennung; Name(W, c); Name(W, n); Starter(W, w); W << b << Geladen; Raus(D, Host);
}
void UOnline::Raum()
{
	FAblauf& A = Ablauf(); for (int32 i = 1; i < Spieler.Num(); i++)
	{
		TArray<uint8> D; FSchreiber W(D, P_RAUM); uint8 n = Spieler.Num(), ich = i, ph = (uint8)Phase, ar = Art, re = Regel, cu = Cup, la = Lauf, st = Staerke, wir = Spieler[i].Stelle >= 0 ? Spieler[i].Stelle : 255; uint8 gr = Groesse; const TArray<uint8> Plan = Teamplan(); int32 pl = 0; W << n << ich << wir << ph << Nummer << ar << re << cu << la << st << gr; for (FSpieler& s : Spieler) { Name(W, s.Name); Starter(W, s.Wer); uint8 b = (int32)s.Bereit | Plan[FMath::Min(pl++, KARTS - 1)] << 1; W << b; }
		if (Phase == EPhase::Rennen) { uint8 g = A.bGezaehlt, nr = A.Nummer, ln = A.Laender.Num(), ac = A.Cup, al = A.Lauf; W << g << nr << ac << al << ln; for (int32 l : A.Laender) { uint8 b = l; W << b; } uint32 be = A.Besitz; uint8 fz = A.Feldzahl; W << be << fz; for (int32 k = 0; k < KARTS; k++) { Starter(W, A.Wer[k]); FString N = A.Namen[k]; Name(W, N); uint8 m = (int32)A.Leute[k] | (A.Teams.IsValidIndex(k) ? A.Teams[k] & 1 : 0) << 1; W << m; int32 p = A.Punkte.IsValidIndex(k) ? A.Punkte[k] : 0; W << p; } }
		Raus(D, Spieler[i].Adresse);
	}
}
void UOnline::Takt(double J)
{
	Jetzt = J; if (!S) return; if (Verzug < 0) { Verzug = 0; FParse::Value(FCommandLine::Get(), TEXT("GKVerzug="), Verzug); } // -GKVerzug=60: 60 ms je Richtung und 2 von 100 Paketen verloren
	for (int32 i = 0, weg; i < Spaeter.Num(); i++) if (Spaeter[i].Wann <= Jetzt) { if (Epos::Ist(Spaeter[i].An)) Epos::Sende(Spaeter[i].D.GetData(), Spaeter[i].D.Num(), Spaeter[i].An); else S->SendTo(Spaeter[i].D.GetData(), Spaeter[i].D.Num(), weg, *Spaeter[i].An.ToInternetAddr()); Spaeter.RemoveAt(i--); }
	 uint8 P[2048]; int32 n; const TSharedRef<FInternetAddr> Von = ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->CreateInternetAddr(); for (int32 i = 0; i < 400 && S; i++)
	{
		FIPv4Endpoint V; if (S->RecvFrom(P, sizeof(P), n, *Von) && n > 0) V = FIPv4Endpoint(Von); else if (!Epos::Empfange(P, sizeof(P), n, V)) break;
		if (n < 9) continue; if (P[3] == 1) { Empfangen(P + 4, n - 4, V); continue; }
		// Nur der Stand des Gastgebers ist länger als ein Stück
		if (Rolle != ERolle::Gast || V != Host || P[2] >= P[3] || P[3] > 16) continue; const uint16 Nr = P[0] | P[1] << 8; if (Puzzle.Nr != Nr || Puzzle.T.Num() != P[3]) { Puzzle.Nr = Nr; Puzzle.T.Reset(); Puzzle.T.SetNum(P[3]); Puzzle.Da = 0; } if (Puzzle.T[P[2]].Num()) continue; Puzzle.T[P[2]].Append(P + 4, n - 4); if (++Puzzle.Da < P[3]) continue; TArray<uint8> G; for (const auto& t : Puzzle.T) G.Append(t); Puzzle.T.Reset(); Empfangen(G.GetData(), G.Num(), V);
	}
	if (Rolle == ERolle::Suche) Epos::Takt(); FIPv4Endpoint Fern; if (Epos::Gefunden(Fern)) EposHost = Fern;
	if (Rolle == ERolle::Suche && Jetzt > SucheBis) { const FString F = Zieladresse.IsEmpty() ? (Epos::Moeglich() ? TEXT("Kein Raum mit diesem Code gefunden.") : TEXT("Kein Raum mit diesem Code im Netzwerk gefunden.")) : TEXT("Unter dieser Adresse antwortet kein Raum mit diesem Code."); Verlassen(); Fehler = F; return; }
	if (Rolle == ERolle::Gast && Jetzt - StandZeit > STILLE) { Verlassen(); Fehler = TEXT("Die Verbindung zum Gastgeber ist weg."); Wechsel = 2; return; }
	if (Chef()) for (int32 i = Spieler.Num() - 1; i > 0; i--) if (Jetzt - Spieler[i].Zuletzt > STILLE) { if (Ablauf().Leute.IsValidIndex(Spieler[i].Stelle)) Ablauf().Leute[Spieler[i].Stelle] = false; Spieler.RemoveAt(i); } // ab jetzt fährt der Rechner für ihn
	if (Jetzt < NaechsterRuf) return; NaechsterRuf = Jetzt + (Rolle == ERolle::Suche ? .5 : .2); if (Rolle == ERolle::Suche) Suchen(); else if (Gast()) Hallo(); else if (Chef()) { FAblauf& A = Ablauf(); Spieler[0].Wer = A.Ich; Spieler[0].Team = A.Team; Spieler[0].Geladen = Geladen; Raum(); }
}
void UOnline::Empfangen(const uint8* D, int32 n, const FIPv4Endpoint& Von)
{
	FMemoryReaderView R(MakeArrayView(D, n)); uint32 k = 0; uint8 Art0 = 255; R << k << Art0; if (k != KENNWORT) return; FAblauf& A = Ablauf(); int32 v = 0;
	auto Nein = [&](const TCHAR* T) { TArray<uint8> O; FSchreiber W(O, P_NEIN); FString s = T; W << s; Raus(O, Von); };
	if (Chef())
	{
		if (Art0 == P_SUCHE) { FString c; R << v; Name(R, c); if (R.IsError() || c != Code) return; if (v != VERSION) { Nein(TEXT("Ihr habt verschiedene Versionen. Bitte nehmt alle die neueste.")); return; } TArray<uint8> O; FSchreiber W(O, P_GEFUNDEN); Raus(O, Von); return; }
		if (Art0 == P_HALLO)
		{
			uint32 id = 0; FString c, N; FStarter w; uint8 b = 0; int32 g = 0; R << v << id; Name(R, c); Name(R, N); Starter(R, w); R << b << g; if (R.IsError() || c != Code || !id) return; if (v != VERSION) { Nein(TEXT("Ihr habt verschiedene Versionen. Bitte nehmt alle die neueste.")); return; }
			FSpieler* s = Spieler.FindByPredicate([&](const FSpieler& q) { return q.Kennung == id && q.Adresse == Von; }); if (!s) { if (Phase != EPhase::Raum) { Nein(TEXT("Dort läuft gerade ein Rennen. Versuch es gleich noch einmal.")); return; } if (Spieler.Num() >= Plaetze()) { Nein(TEXT("Der Raum ist voll.")); return; } s = &Spieler.AddDefaulted_GetRef(); s->Kennung = id; s->Adresse = Von; for (int32& t : s->Takt) t = -1; }
			s->Zuletzt = Jetzt; s->Geladen = g; s->Bereit = (b & 1) != 0; s->Hilfe = (b & 2) != 0; if (Phase == EPhase::Raum) { s->Team = b >> 2 & 1; s->Wer = w; s->Name = N.IsEmpty() ? FString::Printf(TEXT("Spieler %d"), int32(s - Spieler.GetData()) + 1) : N; } return;
		}
		const int32 i = Spieler.IndexOfByPredicate([&](const FSpieler& q) { return q.Kennung && q.Adresse == Von; }); if (i < 1) return; FSpieler& s = Spieler[i];
		if (Art0 == P_TSCHUESS) { uint32 id = 0; R << id; if (id != s.Kennung) return; if (A.Leute.IsValidIndex(s.Stelle)) A.Leute[s.Stelle] = false; Spieler.RemoveAt(i); }
		// Vom Gast kommen nur Lenkung und Tasten. Beides wird begrenzt, mehr kann er nicht beeinflussen
		else if (Art0 == P_EINGABE) { int32 nr = 0, t = 0; uint8 z = 0; R << nr << t << z; if (R.IsError() || nr != Geladen || z > 16 || t < 0 || (s.Neuester >= 0 && t > s.Neuester + 1200)) return; s.Zuletzt = Jetzt; for (int32 j = 0; j < z; j++) { int8 l = 0; uint8 b = 0; R << l << b; const int32 q = t - j; if (R.IsError() || q < 0 || q <= s.Neuester - 200) return; s.E[q & 255] = { FMath::Clamp(l / 127., -1., 1.), (uint8)(b & 31) }; s.Takt[q & 255] = q; } s.Neuester = FMath::Max(s.Neuester, t); }
		return;
	}
	if (Art0 == P_NEIN && (Rolle == ERolle::Suche || (Gast() && Von == Host && !Spieler.Num()))) { FString s; R << s; Verlassen(); Fehler = s.Left(120); return; }
	if (Rolle == ERolle::Suche && Art0 == P_GEFUNDEN) { Host = Von; Rolle = ERolle::Gast; StandZeit = Jetzt; NaechsterRuf = 0; A.bOnline = true; return; } if (!Gast() || Von != Host) return;
	if (Art0 == P_TSCHUESS) { Verlassen(); Fehler = TEXT("Der Gastgeber hat den Raum geschlossen."); Wechsel = 2; return; }
	if (Art0 == P_STAND) { int32 nr = 0, t = 0; R << nr << t; if (R.IsError() || nr != Geladen || t <= StandTakt) return; StandTakt = t; StandZeit = Jetzt; StandDaten = TArray<uint8>(D, n); StandNeu = true; return; }
	if (Art0 != P_RAUM) return;
	uint8 z = 0, ich = 0, wir = 0, ph = 0, ar = 0, re = 0, cu = 0, la = 0, st = 0, gr = 0; int32 nr = 0; R << z << ich << wir << ph << nr << ar << re << cu << la << st << gr; if (R.IsError() || gr < 1 || gr > KARTS / 2 || z > KARTS || ich >= z || ph > 1 || ar > A_WELT || re > R_ZEIT || cu >= Cups().Num() || la >= Cups()[cu].Orte.Num() || st > 2) return;
	TArray<FSpieler> L; L.SetNum(z); for (FSpieler& s : L) { Name(R, s.Name); Starter(R, s.Wer); uint8 b = 0; R << b; s.Bereit = (b & 1) != 0; s.Team = b >> 1 & 1; } if (R.IsError()) return; StandZeit = Jetzt; Spieler = MoveTemp(L); Art = (EArt)ar; Regel = (ERegel)re; Cup = cu; Lauf = la; Staerke = st; Groesse = gr;
	if (ph) 
	{
		if (wir >= KARTS) return; Ich = wir; uint8 g = 0, no = 0, ln = 0, ac = 0, al = 0; R << g << no << ac << al << ln; if (R.IsError() || ln > 16 || ac >= Cups().Num() || al >= Cups()[ac].Orte.Num()) return; TArray<int32> La; for (int32 i = 0; i < ln; i++) { uint8 b = 0; R << b; La.Add(b); } uint32 be = 0; uint8 fz = 0; R << be << fz; if (fz && (fz < 2 || fz > KARTS || wir >= fz)) return; TArray<uint8> Te; Te.SetNumZeroed(KARTS); TArray<FStarter> W; TArray<FString> N; TArray<bool> Le; TArray<int32> Pu; W.SetNum(KARTS); N.SetNum(KARTS); Le.SetNum(KARTS); Pu.SetNum(KARTS);
		for (int32 i = 0; i < KARTS; i++) { const int32 q = Tausche(i); Starter(R, W[q]); Name(R, N[q]); uint8 m = 0; R << m << Pu[q]; Le[q] = (m & 1) != 0; Te[q] = m >> 1 & 1; } if (R.IsError()) return; A.Art = Art; A.Regel = Regel; A.Cup = ac; A.Lauf = al; A.Nummer = no; A.Laender = La; A.Besitz = be; A.Wer = W; A.Namen = N; A.Leute = Le; A.Feldzahl = fz; if (fz) A.Teams = Te; else A.Teams.Reset(); A.Punkte = Pu; A.bGezaehlt = g != 0; if (nr != Nummer) { Nummer = nr; A.bTitel = false; Wechsel = 1; Bereit = false; }
	}
	else if (Phase == EPhase::Rennen) { Nummer = nr; Wechsel = 2; }
	Phase = (EPhase)ph;
}
// Alle Mitspieler vorn in die Liste, den Rest fahren Gegner vom Rechner
void UOnline::Feld()
{
	FAblauf& A = Ablauf(); A.Wer.Reset(); A.Namen.Reset(); A.Leute.Reset(); for (int32 i = 0; i < Spieler.Num(); i++) { A.Wer.Add(i ? Spieler[i].Wer : A.Ich); A.Namen.Add(Spieler[i].Name); A.Leute.Add(true); Spieler[i].Stelle = i; } FRandomStream Z(FMath::Rand()); Auffuellen(A.Wer, KARTS, Z); A.Namen.SetNum(KARTS); A.Leute.SetNumZeroed(KARTS); A.Teams.Reset(); A.Feldzahl = 0;
	if (!Teamrennen()) return; Groessenwahl(0); A.Feldzahl = Groesse * 2; A.Teams = Teamplan();
}
// Jeder kommt in sein Wunschteam, solange dort Platz ist. Der Rechner füllt auf
TArray<uint8> UOnline::Teamplan() const
{
	TArray<uint8> P; int32 n[2] = {}; for (int32 i = 0; i < KARTS; i++) { int32 t = i < Spieler.Num() ? Spieler[i].Team & 1 : n[1] < n[0]; if (i < Groesse * 2 && n[t] >= Groesse) t ^= 1; n[t]++; P.Add(t); } return P;
}
void UOnline::Starten() { if (!Chef()) return; FAblauf& A = Ablauf(); if (Art == A_EINZELN) A.Einzeln(Cup, Lauf, Regel); else { Regel = R_RENNEN; A.Starten(Art, Cup); } Feld(); Phase = EPhase::Rennen; Nummer++; Wechsel = 1; for (FSpieler& s : Spieler) { s.Neuester = -1; for (int32& t : s.Takt) t = -1; } NaechsterRuf = 0; }
void UOnline::Weiter(int32 Land) { if (!Chef()) return; Ablauf().Weiter(Land); Nummer++; Wechsel = 1; for (FSpieler& s : Spieler) { s.Neuester = -1; for (int32& t : s.Takt) t = -1; } NaechsterRuf = 0; }
void UOnline::ZumRaum() { if (!Chef()) return; Phase = EPhase::Raum; Wechsel = 2; NaechsterRuf = 0; for (int32 i = 1; i < Spieler.Num(); i++) { Spieler[i].Bereit = false; Spieler[i].Stelle = -1; } }
void UOnline::Gezaehlt() { NaechsterRuf = 0; }
int32 UOnline::Fehlen() const { int32 n = 0; for (int32 i = 1; i < Spieler.Num(); i++) n += Spieler[i].Geladen != Nummer; return n; }
bool UOnline::AlleDa() const { return !Fehlen() || Jetzt - Gestartet > 30; }
FEingabe UOnline::Eingabe(int32 Nr, int32 t)
{
	FSpieler* s = Spieler.FindByPredicate([&](const FSpieler& q) { return q.Stelle == Nr; }); if (!s) return FEingabe(); if (s->Takt[t & 255] == t) s->Letzte = s->E[t & 255]; else if (s->Neuester < t - 60) s->Letzte = FEingabe(); return s->Letzte;
}
// Geladen statt Nummer: Solange noch die alte Strecke zu sehen ist, dürfen ihre Daten nicht als neues Rennen gelten
void UOnline::Stand(const FRennen& R, int32 t)
{
	for (const FMeldung& m : R.Meldungen) Verlauf.Add({ t, m }); while (Verlauf.Num() && Verlauf[0].Takt < t - 24) Verlauf.RemoveAt(0); if (t % 3) return;
	for (FSpieler& s : Spieler)
	{
		if (&s == &Spieler[0]) continue; TArray<uint8> D; FSchreiber W(D, P_STAND); int8 Luft = FMath::Clamp(s.Neuester - t, -100, 100); uint8 e = R.bEnde; int32 zt = t; W << Geladen << zt << Luft << e; for (const FKart& k : R.K) { FKart q = k; Kart(W, q); }
		TArray<uint8> Ki; for (double x : R.Kisten) Ki.Add(FMath::Clamp(FMath::CeilToInt32(x * 20), 0, 255)); for (double x : R.HerzT) Ki.Add(FMath::Clamp(FMath::CeilToInt32(x * 20), 0, 255)); uint8 nk = Ki.Num(); W << nk; W.Serialize(Ki.GetData(), nk);
		uint8 ng = FMath::Min(R.G.Num(), 200); W << ng; for (int32 i = 0; i < ng; i++) { FGeschoss g = R.G[i]; int8 b[4] = { (int8)g.Art, (int8)g.Von, (int8)g.Ziel, (int8)g.Prall }; uint8 w = g.Wert; W << g.Id; W.Serialize(b, 4); W << w; for (double* x : { &g.x, &g.z, &g.s, &g.Leben }) Kurz(W, *x); if (g.Art != 1 && g.Art != 4) for (double* x : { &g.vx, &g.vz, &g.Tempo }) Kurz(W, *x); }
		uint8 nm = FMath::Min(Verlauf.Num(), 60); W << nm; for (int32 i = Verlauf.Num() - nm; i < Verlauf.Num(); i++) { const FAlt& a = Verlauf[i]; uint8 vor = t - a.Takt, ar = a.M.Art; int8 wer = a.M.Nr, wert = a.M.Wert; float x = a.M.x, y = a.M.y, zz = a.M.z; W << vor << ar << wer << wert << x << y << zz; } Raus(D, s.Adresse);
	}
}
void UOnline::Sende(int32 t, const FEingabe& E)
{
	for (int32 i = 15; i > 0; i--) Gesendet[i] = Gesendet[i - 1]; Gesendet[0] = E; if (t & 1) return; TArray<uint8> D; FSchreiber W(D, P_EINGABE); uint8 z = FMath::Min(t + 1, 12); int32 q = t; W << Geladen << q << z; for (int32 i = 0; i < z; i++) { int8 l = FMath::RoundToInt32(FMath::Clamp(Gesendet[i].Lenkung, -1., 1.) * 127); uint8 b = Gesendet[i].Tasten; W << l << b; } Raus(D, Host);
}
// Neuester Stand vom Gastgeber. Das eigene Kart steht bei jedem an Stelle 0, deshalb werden die Nummern getauscht
bool UOnline::Neu(FRennen& R, int32& t, TArray<FMeldung>& M)
{
	if (!StandNeu) return false; StandNeu = false; FMemoryReader L(StandDaten); uint32 k; uint8 a, e = 0; int32 nr; int8 Luft = 0; L << k << a << nr << t << Luft << e; TArray<FKart> K = R.K; for (int32 i = 0; i < K.Num(); i++) Kart(L, K[Tausche(i)]);
	uint8 nk = 0; L << nk; if (L.IsError() || nk != R.Kisten.Num() + R.HerzT.Num()) return false; TArray<uint8> Ki; Ki.SetNumZeroed(nk); L.Serialize(Ki.GetData(), nk); auto W = [&](int8 n) { return n >= 0 && n < KARTS ? Tausche(n) : -1; };
	uint8 ng = 0; L << ng; TArray<FGeschoss> G; for (int32 i = 0; i < ng && !L.IsError(); i++) { FGeschoss g; int8 b[4] = {}; uint8 w = 1; L << g.Id; L.Serialize(b, 4); L << w; for (double* x : { &g.x, &g.z, &g.s, &g.Leben }) Kurz(L, *x); g.Art = FMath::Clamp<int32>(b[0], 0, 4); g.Von = W(b[1]); g.Ziel = W(b[2]); g.Prall = b[3]; g.Wert = w; if (g.Art != 1 && g.Art != 4) for (double* x : { &g.vx, &g.vz, &g.Tempo }) Kurz(L, *x); G.Add(g); }
	uint8 nm = 0; L << nm; for (int32 i = 0; i < nm && !L.IsError(); i++) { uint8 vor = 0, ar = 0; int8 wer = 0, wert = 0; float x = 0, y = 0, z = 0; L << vor << ar << wer << wert << x << y << z; if (t - vor > MeldungBis) M.Add({ (EMeldung)ar, W(wer), wert, x, y, z }); } if (L.IsError()) { M.Reset(); return false; }
	MeldungBis = t; Vorsprung = Luft; R.K = K; R.G = G; R.bEnde = e != 0; for (int32 i = 0; i < R.Kisten.Num(); i++) R.Kisten[i] = Ki[i] / 20.; for (int32 i = 0; i < R.HerzT.Num(); i++) R.HerzT[i] = Ki[R.Kisten.Num() + i] / 20.; return true;
}
