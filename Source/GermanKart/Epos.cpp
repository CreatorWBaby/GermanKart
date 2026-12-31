#include "Epos.h"
#include "HAL/PlatformTime.h"
#include "Containers/Ticker.h"
#include "IEOSSDKManager.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"

#include "eos_common.h"
#include "eos_connect.h"
#include "eos_lobby.h"
#include "eos_p2p.h"
#include "eos_sdk.h"

namespace Epos
{
namespace
{
	// Die Zugangsdaten legt packen.ps1 nur ins verschlüsselte Paket, sie stehen nie im Projekt. Beim Entwickeln liegt die Datei neben dem Projektordner
	const TMap<FString, FString>& Daten()
	{
		static const TMap<FString, FString> D = []
		{
			TMap<FString, FString> M; FString T; if (!FFileHelper::LoadFileToString(T, *(FPaths::ProjectContentDir() / TEXT("Daten/epic.bin"))))
			{
#if !UE_BUILD_SHIPPING
				FFileHelper::LoadFileToString(T, *(FPaths::ProjectDir() / TEXT("../GermanKart-Schluessel/epic.txt")));
#endif
			}
			TArray<FString> Z; T.ParseIntoArrayLines(Z); for (const FString& z : Z) { FString k, v; if (z.Split(TEXT("="), &k, &v) || z.Split(TEXT(":"), &k, &v)) M.Add(k.TrimStartAndEnd(), v.TrimStartAndEnd()); }
			return M;
		}();
		return D;
	}
	const char* SOCKET = "SPX"; const char* SCHLUESSEL = "CODE"; const char* EIMER = "SpazzerX:Raum";
	IEOSPlatformHandlePtr Plattform; EOS_HConnect Connect = nullptr; EOS_HLobby Lobby = nullptr; EOS_HP2P P2P = nullptr; EOS_ProductUserId Ich = nullptr;
	enum class EAn : uint8 { Aus, Laeuft, Da, Fehler } Anmeldung = EAn::Aus; FString Wunschcode, Anzeigename, LobbyNr; bool bHost = false, bSuche = false, bSucht = false, bTreffer = false; double NaechsteSuche = 0;
	int32 Runde = 0; // zählt bei jedem Ende hoch, damit späte Antworten ins Leere laufen
	TArray<EOS_ProductUserId> Leute; FIPv4Endpoint Treffer; EOS_NotificationId Anfragen = EOS_INVALID_NOTIFICATIONID, Ablauf = EOS_INVALID_NOTIFICATIONID; EOS_P2P_SocketId Sock;

	FIPv4Endpoint Adresse(EOS_ProductUserId Wer) { int32 i = Leute.Find(Wer); if (i == INDEX_NONE) i = Leute.Add(Wer); return FIPv4Endpoint(FIPv4Address(0, 0, 0, (uint8)(i + 1)), 1); }
	void Lieber() { Anmeldung = EAn::Fehler; }
	void Weiter(); void Anmelden();

	void EOS_CALL NeuerBenutzer(const EOS_Connect_CreateUserCallbackInfo* A) { if (A->ResultCode == EOS_EResult::EOS_Success) { Ich = A->LocalUserId; Anmeldung = EAn::Da; Weiter(); } else { UE_LOG(LogTemp, Warning, TEXT("GK Epic Benutzer: %hs"), EOS_EResult_ToString(A->ResultCode)); Lieber(); } }
	void EOS_CALL Angemeldet(const EOS_Connect_LoginCallbackInfo* A)
	{
		if (A->ResultCode == EOS_EResult::EOS_Success) { const bool bNeu = Anmeldung != EAn::Da; Ich = A->LocalUserId; Anmeldung = EAn::Da; UE_LOG(LogTemp, Display, TEXT("GK Epic angemeldet")); if (bNeu) Weiter(); return; }
		if (A->ResultCode == EOS_EResult::EOS_InvalidUser && A->ContinuanceToken) { EOS_Connect_CreateUserOptions O = {}; O.ApiVersion = EOS_CONNECT_CREATEUSER_API_LATEST; O.ContinuanceToken = A->ContinuanceToken; EOS_Connect_CreateUser(Connect, &O, nullptr, NeuerBenutzer); return; }
		UE_LOG(LogTemp, Warning, TEXT("GK Epic Anmeldung: %hs"), EOS_EResult_ToString(A->ResultCode)); Lieber();
	}
	void Anmelden()
	{
		const FTCHARToUTF8 N(*Anzeigename.Left(30)); static char Name[128]; FCStringAnsi::Strncpy(Name, N.Length() ? N.Get() : "Spieler", sizeof(Name));
		EOS_Connect_Credentials C = {}; C.ApiVersion = EOS_CONNECT_CREDENTIALS_API_LATEST; C.Type = EOS_EExternalCredentialType::EOS_ECT_DEVICEID_ACCESS_TOKEN; C.Token = nullptr;
		EOS_Connect_UserLoginInfo U = {}; U.ApiVersion = EOS_CONNECT_USERLOGININFO_API_LATEST; U.DisplayName = Name;
		EOS_Connect_LoginOptions L = {}; L.ApiVersion = EOS_CONNECT_LOGIN_API_LATEST; L.Credentials = &C; L.UserLoginInfo = &U; EOS_Connect_Login(Connect, &L, nullptr, Angemeldet);
	}
	void EOS_CALL GeraetDa(const EOS_Connect_CreateDeviceIdCallbackInfo* A) { if (A->ResultCode == EOS_EResult::EOS_Success || A->ResultCode == EOS_EResult::EOS_DuplicateNotAllowed) Anmelden(); else { UE_LOG(LogTemp, Warning, TEXT("GK Epic Gerät: %hs"), EOS_EResult_ToString(A->ResultCode)); Lieber(); } }
	void Geraet() { EOS_Connect_CreateDeviceIdOptions O = {}; O.ApiVersion = EOS_CONNECT_CREATEDEVICEID_API_LATEST; O.DeviceModel = "PC"; EOS_Connect_CreateDeviceId(Connect, &O, nullptr, GeraetDa); }
	void EOS_CALL GeraetWeg(const EOS_Connect_DeleteDeviceIdCallbackInfo*) { Geraet(); }
	void EOS_CALL LaeuftAb(const EOS_Connect_AuthExpirationCallbackInfo*) { Anmelden(); } // die Anmeldung gilt nur eine Stunde
	void EOS_CALL Anfrage(const EOS_P2P_OnIncomingConnectionRequestInfo* A) { UE_LOG(LogTemp, Display, TEXT("GK Epic: jemand möchte sich verbinden")); if (!bHost) return; EOS_P2P_AcceptConnectionOptions O = {}; O.ApiVersion = EOS_P2P_ACCEPTCONNECTION_API_LATEST; O.LocalUserId = Ich; O.RemoteUserId = A->RemoteUserId; O.SocketId = &Sock; EOS_P2P_AcceptConnection(P2P, &O); }

	void EOS_CALL Steht(const EOS_P2P_OnPeerConnectionEstablishedInfo* A) { UE_LOG(LogTemp, Display, TEXT("GK Epic Verbindung steht: %s"), A->NetworkType == EOS_ENetworkConnectionType::EOS_NCT_RelayedConnection ? TEXT("über Epics Server") : TEXT("direkt")); }
	void EOS_CALL Weg(const EOS_P2P_OnRemoteConnectionClosedInfo* A) { UE_LOG(LogTemp, Display, TEXT("GK Epic Verbindung zu, Grund %d"), (int32)A->Reason); }
	bool Start()
	{
		if (Plattform) return true; IEOSSDKManager* M = IEOSSDKManager::Get(); if (!M || !M->IsInitialized() || !Moeglich()) return false;
		static char P[128], S[128], D[128], I[128], G[256]; auto Kopie = [](char* Z, int32 n, const TCHAR* K) { FCStringAnsi::Strncpy(Z, TCHAR_TO_UTF8(*Daten().FindRef(K)), n); };
		Kopie(P, 128, TEXT("ProductId")); Kopie(S, 128, TEXT("SandboxId")); Kopie(D, 128, TEXT("DeploymentId")); Kopie(I, 128, TEXT("ClientId")); Kopie(G, 256, TEXT("ClientSecret"));
		EOS_Platform_Options O = {}; O.ApiVersion = EOS_PLATFORM_OPTIONS_API_LATEST; O.ProductId = P; O.SandboxId = S; O.DeploymentId = D; O.ClientCredentials.ClientId = I; O.ClientCredentials.ClientSecret = G; O.Flags = EOS_PF_DISABLE_OVERLAY; O.TickBudgetInMilliseconds = 1;
		Plattform = M->CreatePlatform(O); if (!Plattform) { UE_LOG(LogTemp, Warning, TEXT("GK Epic: keine Plattform")); return false; }
		Connect = EOS_Platform_GetConnectInterface(*Plattform); Lobby = EOS_Platform_GetLobbyInterface(*Plattform); P2P = EOS_Platform_GetP2PInterface(*Plattform);
		Sock = {}; Sock.ApiVersion = EOS_P2P_SOCKETID_API_LATEST; FCStringAnsi::Strncpy(Sock.SocketName, SOCKET, sizeof(Sock.SocketName));
		EOS_Connect_AddNotifyAuthExpirationOptions A = {}; A.ApiVersion = EOS_CONNECT_ADDNOTIFYAUTHEXPIRATION_API_LATEST; Ablauf = EOS_Connect_AddNotifyAuthExpiration(Connect, &A, nullptr, LaeuftAb);
		return true;
	}
	void Los(const FString& Code, const FString& Name)
	{
		Wunschcode = Code; Anzeigename = Name; if (!Start()) { Anmeldung = EAn::Fehler; return; }
		if (Anmeldung == EAn::Da) { Weiter(); return; } if (Anmeldung == EAn::Laeuft) return; Anmeldung = EAn::Laeuft;
		// -GKNeuesGeraet: nur für Tests mit zwei Spielen auf einem PC, sonst hätten beide dieselbe Kennung
		if (FParse::Param(FCommandLine::Get(), TEXT("GKNeuesGeraet"))) FTSTicker::GetCoreTicker().AddTicker(FTickerDelegate::CreateLambda([](float) { EOS_Connect_DeleteDeviceIdOptions O = {}; O.ApiVersion = EOS_CONNECT_DELETEDEVICEID_API_LATEST; EOS_Connect_DeleteDeviceId(Connect, &O, nullptr, GeraetWeg); return false; }), 25.f); else Geraet(); // erst muss das andere Spiel angemeldet sein
	}
	void LobbyWeg(const FString& Nr) { if (Nr.IsEmpty() || !Lobby) return; const FTCHARToUTF8 N(*Nr); EOS_Lobby_DestroyLobbyOptions O = {}; O.ApiVersion = EOS_LOBBY_DESTROYLOBBY_API_LATEST; O.LocalUserId = Ich; O.LobbyId = N.Get(); EOS_Lobby_DestroyLobby(Lobby, &O, nullptr, [](const EOS_Lobby_DestroyLobbyCallbackInfo*) {}); }

	void EOS_CALL Eingetragen(const EOS_Lobby_UpdateLobbyCallbackInfo* A) { UE_LOG(LogTemp, Display, TEXT("GK Epic Raum eingetragen: %hs"), EOS_EResult_ToString(A->ResultCode)); }
	void EOS_CALL Erstellt(const EOS_Lobby_CreateLobbyCallbackInfo* A)
	{
		if (A->ResultCode != EOS_EResult::EOS_Success) { UE_LOG(LogTemp, Warning, TEXT("GK Epic Raum: %hs"), EOS_EResult_ToString(A->ResultCode)); return; }
		if ((int32)(UPTRINT)A->ClientData != Runde || !bHost) { LobbyWeg(UTF8_TO_TCHAR(A->LobbyId)); return; }
		LobbyNr = UTF8_TO_TCHAR(A->LobbyId);
		EOS_Lobby_UpdateLobbyModificationOptions M = {}; M.ApiVersion = EOS_LOBBY_UPDATELOBBYMODIFICATION_API_LATEST; M.LocalUserId = Ich; M.LobbyId = A->LobbyId; EOS_HLobbyModification H = nullptr; if (EOS_Lobby_UpdateLobbyModification(Lobby, &M, &H) != EOS_EResult::EOS_Success) return;
		const FTCHARToUTF8 C(*Wunschcode); EOS_Lobby_AttributeData D = {}; D.ApiVersion = EOS_LOBBY_ATTRIBUTEDATA_API_LATEST; D.Key = SCHLUESSEL; D.Value.AsUtf8 = C.Get(); D.ValueType = EOS_ELobbyAttributeType::EOS_AT_STRING;
		EOS_LobbyModification_AddAttributeOptions AA = {}; AA.ApiVersion = EOS_LOBBYMODIFICATION_ADDATTRIBUTE_API_LATEST; AA.Attribute = &D; AA.Visibility = EOS_ELobbyAttributeVisibility::EOS_LAT_PUBLIC; EOS_LobbyModification_AddAttribute(H, &AA);
		EOS_Lobby_UpdateLobbyOptions U = {}; U.ApiVersion = EOS_LOBBY_UPDATELOBBY_API_LATEST; U.LobbyModificationHandle = H; EOS_Lobby_UpdateLobby(Lobby, &U, nullptr, Eingetragen); EOS_LobbyModification_Release(H);
	}
	struct FSuchlauf { EOS_HLobbySearch H; int32 Runde; };
	void EOS_CALL Durchsucht(const EOS_LobbySearch_FindCallbackInfo* A)
	{
		TUniquePtr<FSuchlauf> S((FSuchlauf*)A->ClientData); if (S->Runde == Runde) bSucht = false;
		if (S->Runde == Runde && bSuche && A->ResultCode == EOS_EResult::EOS_Success)
		{
			EOS_LobbySearch_CopySearchResultByIndexOptions C = {}; C.ApiVersion = EOS_LOBBYSEARCH_COPYSEARCHRESULTBYINDEX_API_LATEST; EOS_HLobbyDetails D = nullptr;
			if (EOS_LobbySearch_CopySearchResultByIndex(S->H, &C, &D) == EOS_EResult::EOS_Success)
			{
				EOS_LobbyDetails_GetLobbyOwnerOptions O = {}; O.ApiVersion = EOS_LOBBYDETAILS_GETLOBBYOWNER_API_LATEST; const EOS_ProductUserId W = EOS_LobbyDetails_GetLobbyOwner(D, &O);
				if (W && W != Ich) { Treffer = Adresse(W); bTreffer = true; bSuche = false; UE_LOG(LogTemp, Display, TEXT("GK Epic Raum gefunden")); }
				EOS_LobbyDetails_Release(D);
			}
		}
		EOS_LobbySearch_Release(S->H);
	}
	void Sucherei()
	{
		EOS_Lobby_CreateLobbySearchOptions O = {}; O.ApiVersion = EOS_LOBBY_CREATELOBBYSEARCH_API_LATEST; O.MaxResults = 1; EOS_HLobbySearch H = nullptr; if (EOS_Lobby_CreateLobbySearch(Lobby, &O, &H) != EOS_EResult::EOS_Success) return;
		const FTCHARToUTF8 C(*Wunschcode); EOS_Lobby_AttributeData D = {}; D.ApiVersion = EOS_LOBBY_ATTRIBUTEDATA_API_LATEST; D.Key = SCHLUESSEL; D.Value.AsUtf8 = C.Get(); D.ValueType = EOS_ELobbyAttributeType::EOS_AT_STRING;
		EOS_LobbySearch_SetParameterOptions P = {}; P.ApiVersion = EOS_LOBBYSEARCH_SETPARAMETER_API_LATEST; P.Parameter = &D; P.ComparisonOp = EOS_EComparisonOp::EOS_CO_EQUAL; EOS_LobbySearch_SetParameter(H, &P);
		EOS_LobbySearch_FindOptions F = {}; F.ApiVersion = EOS_LOBBYSEARCH_FIND_API_LATEST; F.LocalUserId = Ich; bSucht = true; EOS_LobbySearch_Find(H, &F, new FSuchlauf{ H, Runde }, Durchsucht);
	}
	void Weiter()
	{
		static EOS_ProductUserId Gemeldet = nullptr; if (Gemeldet != Ich)
		{
			Gemeldet = Ich; EOS_P2P_AddNotifyPeerConnectionEstablishedOptions E = {}; E.ApiVersion = EOS_P2P_ADDNOTIFYPEERCONNECTIONESTABLISHED_API_LATEST; E.LocalUserId = Ich; E.SocketId = &Sock; EOS_P2P_AddNotifyPeerConnectionEstablished(P2P, &E, nullptr, Steht);
			EOS_P2P_AddNotifyPeerConnectionClosedOptions Z = {}; Z.ApiVersion = EOS_P2P_ADDNOTIFYPEERCONNECTIONCLOSED_API_LATEST; Z.LocalUserId = Ich; Z.SocketId = &Sock; EOS_P2P_AddNotifyPeerConnectionClosed(P2P, &Z, nullptr, Weg);
		}
		if (bHost && LobbyNr.IsEmpty())
		{
			EOS_P2P_AddNotifyPeerConnectionRequestOptions N = {}; N.ApiVersion = EOS_P2P_ADDNOTIFYPEERCONNECTIONREQUEST_API_LATEST; N.LocalUserId = Ich; N.SocketId = &Sock; if (Anfragen == EOS_INVALID_NOTIFICATIONID) Anfragen = EOS_P2P_AddNotifyPeerConnectionRequest(P2P, &N, nullptr, Anfrage);
			EOS_Lobby_CreateLobbyOptions O = {}; O.ApiVersion = EOS_LOBBY_CREATELOBBY_API_LATEST; O.LocalUserId = Ich; O.MaxLobbyMembers = 2; O.PermissionLevel = EOS_ELobbyPermissionLevel::EOS_LPL_PUBLICADVERTISED; O.BucketId = EIMER; O.bDisableHostMigration = EOS_TRUE;
			EOS_Lobby_CreateLobby(Lobby, &O, (void*)(UPTRINT)Runde, Erstellt);
		}
		NaechsteSuche = 0;
	}
}

bool Moeglich() { return !Daten().FindRef(TEXT("ClientSecret")).IsEmpty() && !Daten().FindRef(TEXT("ProductId")).IsEmpty() && !FParse::Param(FCommandLine::Get(), TEXT("GKOhneEpic")); }
void Hosten(const FString& Code, const FString& Name) { if (!Moeglich()) return; Ende(); bHost = true; Los(Code, Name); }
void Suchen(const FString& Code, const FString& Name) { if (!Moeglich()) return; Ende(); bSuche = true; Los(Code, Name); }
void Takt() { if (bSuche && !bSucht && Anmeldung == EAn::Da && FPlatformTime::Seconds() > NaechsteSuche) { NaechsteSuche = FPlatformTime::Seconds() + 2; Sucherei(); } }
bool Gefunden(FIPv4Endpoint& Gastgeber) { if (!bTreffer) return false; bTreffer = false; Gastgeber = Treffer; return true; }
void Ende()
{
	Runde++; if (Anmeldung == EAn::Fehler) Anmeldung = EAn::Aus;
	if (P2P && Ich && (bHost || Leute.Num())) { EOS_P2P_CloseConnectionsOptions O = {}; O.ApiVersion = EOS_P2P_CLOSECONNECTIONS_API_LATEST; O.LocalUserId = Ich; O.SocketId = &Sock; EOS_P2P_CloseConnections(P2P, &O); }
	if (Anfragen != EOS_INVALID_NOTIFICATIONID && P2P) { EOS_P2P_RemoveNotifyPeerConnectionRequest(P2P, Anfragen); Anfragen = EOS_INVALID_NOTIFICATIONID; }
	LobbyWeg(LobbyNr); LobbyNr.Reset(); bHost = bSuche = bSucht = bTreffer = false; Leute.Reset();
}
bool Ist(const FIPv4Endpoint& E) { return E.Address.A == 0 && E.Address.B == 0 && E.Address.C == 0 && E.Port == 1; }
void Sende(const uint8* D, int32 n, const FIPv4Endpoint& An)
{
	const int32 i = An.Address.D - 1; if (!P2P || !Ich || !Leute.IsValidIndex(i)) return;
	EOS_P2P_SendPacketOptions O = {}; O.ApiVersion = EOS_P2P_SENDPACKET_API_LATEST; O.LocalUserId = Ich; O.RemoteUserId = Leute[i]; O.SocketId = &Sock; O.Channel = 0; O.DataLengthBytes = n; O.Data = D; O.bAllowDelayedDelivery = EOS_TRUE; O.Reliability = EOS_EPacketReliability::EOS_PR_UnreliableUnordered; O.bDisableAutoAcceptConnection = EOS_FALSE; const EOS_EResult E = EOS_P2P_SendPacket(P2P, &O); static EOS_EResult Vorher = EOS_EResult::EOS_Success; if (E != Vorher) { Vorher = E; UE_LOG(LogTemp, Display, TEXT("GK Epic Senden: %hs"), EOS_EResult_ToString(E)); }
}
bool Empfange(uint8* D, int32 Platz, int32& n, FIPv4Endpoint& Von)
{
	if (!P2P || !Ich || Platz < EOS_P2P_MAX_PACKET_SIZE) return false;
	EOS_P2P_ReceivePacketOptions O = {}; O.ApiVersion = EOS_P2P_RECEIVEPACKET_API_LATEST; O.LocalUserId = Ich; O.MaxDataSizeBytes = Platz;
	EOS_ProductUserId Wer = nullptr; EOS_P2P_SocketId S = {}; uint8 Kanal = 0; uint32 Bytes = 0; if (EOS_P2P_ReceivePacket(P2P, &O, &Wer, &S, &Kanal, D, &Bytes) != EOS_EResult::EOS_Success) return false;
	n = Bytes; Von = Adresse(Wer); return true;
}
const TCHAR* Stand() { return !Moeglich() ? TEXT("") : Anmeldung == EAn::Fehler ? TEXT("Internet: gerade nicht erreichbar") : bHost && !LobbyNr.IsEmpty() ? TEXT("Internet: bereit, der Code gilt überall") : bHost ? TEXT("Internet: wird verbunden ...") : TEXT(""); }
}
