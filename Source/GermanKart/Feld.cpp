#include "Feld.h"
#include "Bewegung.h"
#include "Camera/PlayerCameraManager.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/Pawn.h"
#include "Kismet/GameplayStatics.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Materials/MaterialInterface.h"

using namespace GK;
static FVector Innen(double x, double y, double z) { return FVector(z * 100, -x * 100, y * 100); }
static float Weich(float Dt, float R) { return 1 - FMath::Exp(-Dt * R); }
static const FTransform WEG(FQuat::Identity, FVector(0, 0, -99999), FVector(.001));

AFeld::AFeld() { PrimaryActorTick.bCanEverTick = false; RootComponent = Wurzel = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); }
USceneComponent* AFeld::Punkt(USceneComponent* An, FVector O) { USceneComponent* c = NewObject<USceneComponent>(this); c->SetupAttachment(An); c->SetRelativeLocation(O); c->RegisterComponent(); return c; }
static UStaticMesh* Laden(const FString& Pfad) { UStaticMesh* m = LoadObject<UStaticMesh>(nullptr, *Pfad); if (!m) UE_LOG(LogTemp, Error, TEXT("GK Netz fehlt: %s"), *Pfad); return m; }
void AFeld::Einkleiden(const FStarter& S, TConstArrayView<TObjectPtr<UStaticMeshComponent>> L, bool Eigenes)
{
	// 0 Karosserie, 1 Gepäck, 2 Körper, 3 Kopf, 4 bis 7 Räder, 8 Front, 9 Heck, 10 Motor, 11 Aerodynamik, 12 Auspuff
	const int32 Hi = S.Hinten(); const bool Ganz = Hi >= 24 && Hi != 28 && Hi != 29; auto N = [](const TCHAR* n, int32 i) { return FString::Printf(TEXT("%s%d"), n, i); }; // Ganz: hat Motor und Auspuff schon im Heck
	const FString O = TEXT("/Game/Fuhrpark/Fuhrpark_"), Rad = N(TEXT("Reifen/Reifen_Rad"), S.Reifen), P[13] = { N(TEXT("Kart"), S.Kart), N(TEXT("Gepaeck"), S.Fahrer), N(TEXT("Koerper"), S.Fahrer), N(TEXT("Kopf"), S.Fahrer), Rad, Rad, Rad, Rad, N(TEXT("Front"), S.Vorn()), N(TEXT("Heck"), Hi), S.Motor || !Ganz ? N(TEXT("Motor"), S.Motor) : FString(), S.Aero ? N(TEXT("Aero"), S.Aero) : FString(), S.Auspuff || !Ganz ? N(TEXT("Auspuff"), S.Auspuff) : FString() };
	const uint32 h = AlleFahrer()[S.Fahrer].Farbe; const FLinearColor F = FLinearColor::FromSRGBColor(FColor(h >> 16 & 255, h >> 8 & 255, h & 255));
	for (int32 i = 0; i < L.Num(); i++) { L[i]->SetStaticMesh(P[i].IsEmpty() ? nullptr : Laden(i > 3 && i < 8 ? TEXT("/Game/Fuhrpark/") + P[i] : O + P[i])); L[i]->SetCustomPrimitiveDataVector4(0, FVector4(F.R, F.G, F.B, 1)); L[i]->SetCustomPrimitiveDataFloat(4, S.Lack); }
	// Das Fahrwerk hebt oder senkt alles außer den Rädern. Anbauteile sitzen dort, wo das Heck Platz lässt: Höhe, Länge und Größe
	const FStand Q = S.Raeder(); const double Hoch = Fahrhoehe(S.Fahrwerk); static const double AN[12][3] = { { .05, 0, .78 }, { .1, -.05, .85 }, { .2, -.05, .95 }, { .1, -.2, 1 }, { 0, 0, 1 }, { 0, 0, 1 }, { .1, -.2, .95 }, { .05, -.15, .8 }, { .15, 0, .72 }, { .1, -.25, 1 }, { .02, -.25, .9 }, { .3, -.2, .95 } };
	for (int32 i : { 0, 1, 2, 3, 8, 9, 10, 11, 12 }) if (L.IsValidIndex(i))
	{
		FVector V(0, 0, Eigenes && (i == 1 || i > 7) ? 0 : Hoch * 100); if (i == 3) V.Z = Eigenes ? Hoch * 100 : Hoch * 100; if (i == 1) V.Z += Q.Gepaeck * 100;
		if (i > 9) { const bool Eig = Hi >= 24; const double* a = AN[Eig ? Hi - 24 : 4]; const FVector2D m(.5 * (1 - a[2]) + a[0], -1.0 * (1 - a[2]) + a[1]); const FVector W = Innen(0, m.X, m.Y); V += Eigenes ? FVector(-W.Y, W.X, W.Z) : W; L[i]->SetRelativeScale3D(FVector(a[2])); if (Eigenes) V = FVector(0, m.Y * 100, m.X * 100); }
		L[i]->SetRelativeLocation(V);
	}
	// Räder an ihren Platz: Achse hängt am Aufbau, Zweiräder brauchen nur zwei
	for (int32 r = 0; r < 4 && L.Num() > 7; r++)
	{
		const bool Vorn = r < 2; const double s = r % 2 ? 1 : -1, g = Vorn ? Q.vr : Q.hr; USceneComponent* A = L[4 + r]->GetAttachParent(); if (Eigenes) A = A->GetAttachParent(); A->SetRelativeLocation(Innen(s * (Vorn ? Q.vx : Q.hx), .35 * g, Vorn ? Q.vz : Q.hz)); L[4 + r]->SetRelativeScale3D(FVector(g * Q.Breit, g, g)); if (Q.Zweirad() && r % 2 == 0) L[4 + r]->SetStaticMesh(nullptr);
	}
}
void AFeld::Besetzen(const TArray<FStarter>& Wer)
{
	for (int32 i = 1; i < Wer.Num(); i++)
	{
		Einkleiden(Wer[i], MakeArrayView(Teile).Slice((i - 1) * 13, 13)); if (!Lampen.IsValidIndex(i - 1)) continue;
		// Lampen dort, wo das Fahrzeug seine hat. Zweiräder und das Trike tragen sie in der Mitte
		const int32 v = Wer[i].Vorn(), n = Wer[i].Hinten(); const bool Mitte = Stand(v).vx < .1; const FVector Hoch(0, 0, Fahrhoehe(Wer[i].Fahrwerk) * 100), O = v == 32 ? Innen(0, 1.62, 1.05) : Mitte ? Innen(0, 1.02, .92) : Innen(0, .64, 1.28), H = n == 32 ? Innen(0, .74, -1.12) : Mitte && Stand(n).hx < .1 ? Innen(0, .78, -1.28) : Innen(0, .6, -1.2);
		TArray<FTransform> L; for (int32 j = 0; j < 4; j++) { const float x = (j % 2 ? 1 : -1) * (j < 2 ? Mitte ? 0 : 32 : Mitte && Stand(n).hx < .1 ? 0 : 42); L.Add(FTransform(FQuat::Identity, (j < 2 ? O : H) + Hoch + FVector(0, x, 0), FVector(j < 2 ? .42 : .3))); }
		Lampen[i - 1]->BatchUpdateInstancesTransforms(0, L, false, true, true);
	}
}
UStaticMeshComponent* AFeld::Netz(USceneComponent* An, const FString& Pfad, float Dreh)
{
	UStaticMeshComponent* c = NewObject<UStaticMeshComponent>(this); c->SetupAttachment(An); c->SetRelativeRotation(FRotator(0, Dreh, 0)); if (!Pfad.IsEmpty()) c->SetStaticMesh(Laden(Pfad)); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->SetReceivesDecals(false); c->RegisterComponent(); return c;
}
UInstancedStaticMeshComponent* AFeld::Menge(const TCHAR* Pfad, int32 Zahl)
{
	UInstancedStaticMeshComponent* c = NewObject<UInstancedStaticMeshComponent>(this); c->SetupAttachment(Wurzel); c->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, Pfad)); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->SetNumCustomDataFloats(4); c->RegisterComponent(); TArray<FTransform> L; L.Init(WEG, Zahl); c->AddInstances(L, false, true); return c;
}
void AFeld::Aufbauen(const FStrecke& T, const TArray<FStarter>& Wer, int32 Zahl)
{
	Bilder.SetNum(KARTS); Lagen.Init(WEG, KARTS); KaeferZeit.Init(9, KARTS); Dinge.SetNum(KARTS * D_ZAHL); Groesse.Init(1, T.Kisten.Num()); const double RX[4] = { -.68, .68, -.7, .7 }, RZ[4] = { .78, .78, -.72, -.72 }; const float RS[4] = { 1, 1, 1.12f, 1.12f };
	for (int32 i = 1; i < KARTS; i++)
	{
		USceneComponent* H = Punkt(Wurzel, FVector::ZeroVector); USceneComponent* W = Punkt(H, FVector::ZeroVector); USceneComponent* M = Punkt(W, Innen(0, .02, -.12)); USceneComponent* K = Punkt(M, Innen(0, 1.3, 0)); Halter.Add(H); Wippe.Add(W); Mann.Add(M); Hals.Add(K); UBewegung::Bodenschatten(H, 138, 200);
		Teile.Add(Netz(W, TEXT(""))); Teile.Add(Netz(W, TEXT(""))); Teile.Add(Netz(M, TEXT(""))); Teile.Add(Netz(K, TEXT("")));
		for (int32 r = 0; r < 4; r++) { USceneComponent* R = Punkt(W, Innen(RX[r], .35 * RS[r], RZ[r])); UStaticMeshComponent* N = Netz(R, TEXT(""), RX[r] > 0 ? -90 : 90); N->SetRelativeScale3D(FVector(RS[r])); Teile.Add(N); Rolle.Add(R); } for (int32 j = 0; j < 5; j++) Teile.Add(Netz(W, TEXT(""))); // Front, Heck, Motor, Aerodynamik, Auspuff
	}
	// Bei Nacht fahren auch die Gegner mit Licht: ein Lichtkegel ohne Schatten, dazu leuchtende Lampen vorn und hinten
	UMaterialInterface* Funke = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Funke"));
	if (T.bNacht && Zahl > 1) for (USceneComponent* W : Wippe)
	{
		USpotLightComponent* s = NewObject<USpotLightComponent>(this); s->SetupAttachment(W); s->SetRelativeLocationAndRotation(Innen(0, 1, 1.7), FRotator(-9, 0, 0)); s->SetIntensityUnits(ELightUnits::Unitless); s->bUseInverseSquaredFalloff = false; s->LightFalloffExponent = 3; s->SetIntensity(1.5f); s->SetLightColor(FLinearColor(1, .86f, .66f)); s->SetAttenuationRadius(2600); s->SetInnerConeAngle(10); s->SetOuterConeAngle(38); s->SetCastShadows(false); s->SetVolumetricScatteringIntensity(1); s->MaxDrawDistance = 12000; s->MaxDistanceFadeRange = 3000; s->RegisterComponent();
		UInstancedStaticMeshComponent* L = Menge(TEXT("/Engine/BasicShapes/Sphere"), 4); L->SetMaterial(0, Funke); L->SetCastShadow(false); L->AttachToComponent(W, FAttachmentTransformRules::KeepRelativeTransform); for (int32 i = 0; i < 4; i++) L->SetCustomData(i, i < 2 ? TArray<float>{ 3, 2.3f, 1.3f, 1 } : TArray<float>{ 2.6f, .08f, .04f, 1 }, i == 3); Lampen.Add(L);
	}
	Besetzen(Wer); for (int32 i = Zahl; i < KARTS; i++) if (i) Halter[i - 1]->SetVisibility(false, true);
	Podest = Netz(Wurzel, TEXT("/Game/Sonder/Sonder_Podest")); Pokal = Netz(Wurzel, TEXT("/Game/Sonder/Sonder_Pokal")); Podest->SetVisibility(false); Pokal->SetVisibility(false); // schon hier laden, damit die Siegerehrung nicht ruckelt
	if (T.bArena) { Herzen.Add(Menge(TEXT("/Game/Sonder/Sonder_Herz"), T.Herzen.Num())); Herzen.Add(Menge(TEXT("/Game/Sonder/Sonder_Herz"), 72)); Herzen.Add(Menge(TEXT("/Game/Sonder/Sonder_HerzGold"), 2)); UInstancedStaticMeshComponent* L = Menge(TEXT("/Engine/BasicShapes/Cylinder"), 2); L->SetMaterial(0, LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Funke"))); L->SetCastShadow(false); for (int32 i = 0; i < 2; i++) L->SetCustomData(i, { 1, .6f, .08f, .5f }, true); Herzen.Add(L); HerzGross.Init(1, T.Herzen.Num()); Krone = Netz(Wurzel, TEXT("/Game/Sonder/Sonder_Krone")); Krone->SetVisibility(false); }
	for (int32 i = 0; i < KARTS; i++) { UStaticMeshComponent* s = Netz(Wurzel, TEXT("/Game/Items/Neu_Glanzhelm")); UStaticMeshComponent* r = Netz(Wurzel, TEXT("/Game/Items/Neu_Rakete")); s->SetVisibility(false); r->SetVisibility(false); Schirme.Add(s); Raketen.Add(r); }
	for (int32 a = 0; a < D_ZAHL; a++) Vorrat.Add(Laden(Dingpfad((EDing)a, 0))); Vorrat.Add(Laden(Dingpfad(D_FLAGGE, 1)));
	Glas = Menge(TEXT("/Game/Items/Items_Kiste"), T.Kisten.Num()); Glas->SetCastShadow(false); Fragen = Menge(TEXT("/Game/Items/Items_Frage"), T.Kisten.Num()); static const FLinearColor F[5] = { FLinearColor(1, .06f, .08f), FLinearColor(1, .45f, 0), FLinearColor(.02f, .55f, .1f), FLinearColor(.02f, .35f, 1), FLinearColor(.45f, .08f, 1) };
	if (!T.bArena) { Ampel = Menge(TEXT("/Engine/BasicShapes/Sphere"), 12); Ampel->SetMaterial(0, Funke); Ampel->SetCastShadow(false); }
	Leuchten = Menge(TEXT("/Engine/BasicShapes/Sphere"), T.Kisten.Num()); Leuchten->SetMaterial(0, Funke); Leuchten->SetCastShadow(false);
	for (int32 i = 0; i < T.Kisten.Num(); i++) { const FLinearColor& c = F[(i + i / 5 * 2) % 5]; Glas->SetCustomData(i, { c.R, c.G, c.B, 1.f }, i == T.Kisten.Num() - 1); Leuchten->SetCustomData(i, { c.R + .12f, c.G + .12f, c.B + .12f, .26f }, i == T.Kisten.Num() - 1); }
	if (const int32 m = T.Muenzen.Num()) { Muenze = Menge(TEXT("/Game/Sonder/Sonder_Muenze"), m); MuenzSchein = Menge(TEXT("/Engine/BasicShapes/Sphere"), m); MuenzSchein->SetMaterial(0, Funke); MuenzSchein->SetCastShadow(false); for (int32 i = 0; i < m; i++) MuenzSchein->SetCustomData(i, { 1, .55f, .06f, .2f }, i == m - 1); }
	Flug.Add(Menge(TEXT("/Game/Items/Neu_Helm"), 16)); Flug.Add(Menge(TEXT("/Game/Items/Items_Fass"), 24)); Flug.Add(Menge(TEXT("/Game/Items/Neu_Verfolger"), 6)); Flug.Add(Menge(TEXT("/Game/Sonder/Sonder_Schild"), 16));
}
// Die Münzen sind auf zwei Drittel verkleinert, der Fangbereich in KartFigur bleibt groß. Sie drehen sich alle im gleichen Takt wie eine laufende Welle. Eingesammelte springen hoch und verschwinden, später wachsen sie nach
void AFeld::Muenzen(const FStrecke& T, const TArray<double>& Weg, double Uhr)
{
	if (!Muenze) return; const double t = GetWorld()->GetTimeSeconds(); TArray<FTransform> L, H; L.SetNum(T.Muenzen.Num()); H.SetNum(L.Num());
	for (int32 i = 0; i < L.Num(); i++)
	{
		const FStelle& o = T.Muenzen[i]; const double u = Uhr - Weg[i]; double g = 1, y = .86 + .08 * FMath::Sin(t * 2.6 - i * .5), w = t * 150 - i * 24; if (u < .38) { y += u * 7; g = 1 - u / .38; w += u * 1400; } else if (u < MUENZ_T) g = 0; else if (u < MUENZ_T + .4) g = (u - MUENZ_T) / .4;
		if (g < .02) { L[i] = H[i] = WEG; continue; } g *= .66; if (T.Schwimmt(o.s)) y += T.Welle(o.s, o.d, t); const FVector P = FVector(o.x, o.z, o.y + y) * 100; L[i] = FTransform(FRotator(0, w, 0), P, FVector(g)); H[i] = FTransform(FRotator::ZeroRotator, P, FVector(g * (1.75 + .3 * FMath::Sin(t * 4 + i * 1.7))));
	}
	Muenze->BatchUpdateInstancesTransforms(0, L, true, true, true); MuenzSchein->BatchUpdateInstancesTransforms(0, H, true, true, true);
}
void AFeld::Verstecke(int32 i, bool b) { if (i > 0) Halter[i - 1]->SetVisibility(!b, true); if (b) { Schirme[i]->SetVisibility(false); Raketen[i]->SetVisibility(false); for (int32 a = 0; a < D_ZAHL; a++) Weg(i, (EDing)a); } }
FString AFeld::Dingpfad(EDing Art, int32 Team)
{
	static const TCHAR* N[] = { TEXT("Sonder/Sonder_Schild"), TEXT("Sonder/Sonder_Uhr"), TEXT("Items/Wetter_Wolke"), TEXT("Sonder/Sonder_Kaefer"), TEXT("Items/Kraft_Feld"), TEXT("Sonder/Sonder_Flagge0"), TEXT("Items/Wetter_Blitz"), TEXT("Items/Kraft_Magnet") }; return FString(TEXT("/Game/")) + (Art == D_FLAGGE && Team ? TEXT("Sonder/Sonder_Flagge1") : N[Art]);
}
UStaticMeshComponent* AFeld::Ding(int32 i, EDing Art, int32 Team)
{
	TObjectPtr<UStaticMeshComponent>& c = Dinge[i * D_ZAHL + Art]; if (!c) { c = Netz(Wurzel, Dingpfad(Art, Team)); if (Art == D_BLITZ || Art == D_ZETTEL || Art == D_SEIL) c->SetCastShadow(false); } c->SetVisibility(true); return c;
}
void AFeld::Weg(int32 i, EDing Art) { if (UStaticMeshComponent* c = Dinge[i * D_ZAHL + Art]) c->SetVisibility(false); }
void AFeld::Zubehoer(int32 i, const FRennen& R, const FTransform& X, float Dt)
{
	const FKart& k = R.K[i]; const float t = GetWorld()->GetTimeSeconds(); Lagen[i] = X; const bool Da = !(k.Raus > 0), S = Da && k.Schirm > 0 && (k.Schirm > 1.5 || FMath::Fmod(k.Schirm, .3) > .12), Ra = Da && k.Rakete > 0, Nah = Da && !(k.Rakete > 0) && !(k.Weg0 > 0); Schirme[i]->SetVisibility(S); Raketen[i]->SetVisibility(Ra);
	// Der Glanzhelm sitzt fest auf dem Kopf und macht jede Bewegung mit. Solange er da ist, trägt der Fahrer darunter keine Mütze
	if (UStaticMeshComponent* Kopf = i ? Teile[(i - 1) * 13 + 3].Get() : Eigenkopf.Get())
	{
		UStaticMesh* m = Kopf->GetStaticMesh(); if (m && !HelmAuf.Contains(m) && !HelmAb.Contains(m)) { UStaticMesh* h = Laden(TEXT("/Game/Fuhrpark/Helm/") + m->GetName().Replace(TEXT("Fuhrpark_Kopf"), TEXT("Helmkopf_"))); HelmAuf.Add(m, h); if (h) HelmAb.Add(h, m); }
		if (const TObjectPtr<UStaticMesh>* n = (S ? HelmAuf : HelmAb).Find(m); n && *n) Kopf->SetStaticMesh(*n);
		if (S) Schirme[i]->SetWorldTransform(FTransform(FQuat::Identity, FVector(0, -4.5, 60.9), FVector(.8)) * Kopf->GetComponentTransform());
	}
	// Die Metallrakete verschluckt das Kart: solange sie fliegt, sieht man nur sie
	if (Ra) Raketen[i]->SetWorldTransform(FTransform(X.GetRotation() * FQuat(FRotator(FMath::Sin(t * 11) * 2.5f, -90, FMath::Sin(t * 7) * 5)), X.TransformPosition(FVector(0, 0, 105 + FMath::Sin(t * 17) * 4)), FVector(1.15))); if (i > 0) Halter[i - 1]->SetHiddenInGame(Ra, true);
	// Dreh: 180 heißt, das Bild zeigt nach hinten zum Verfolger
	auto Setze = [&](EDing Art, FVector O, FRotator Q, FVector G, int32 Team = 0) { Ding(i, Art, Team)->SetWorldTransform(FTransform(Q.Quaternion() * FRotator(0, -90, 0).Quaternion(), O, G) * X); };
	if (Nah && k.Kuckuck > 0) { const float e = UHR_T - k.Kuckuck, u = FMath::Clamp(e / (float)UHR_T, 0.f, 1.f), s = FMath::Sin((e * 1.6f + e * e * .16f) * 2 * PI), g = .74f * (1 + (k.Kuckuck < 2.2 ? .18f * FMath::Max(0.f, s) : 0)); Setze(D_UHR, Innen(0, 3.1, 0), FRotator(0, 180, FMath::RadiansToDegrees(s * (.06f + u * .16f))), FVector(g)); } else Weg(i, D_UHR);
	if (Nah && k.Wirr > 0) Setze(D_SCHILD, Innen(0, 2.3, 0), FRotator(0, 180, FMath::Sin(t * 9) * 7), FVector(.8)); else Weg(i, D_SCHILD);
	// Gewitterblitz: über dem Kart quillt eine Wolke auf, dann fährt der Blitz herunter und flackert kurz nach
	if (Nah && k.Zettel > ZETTEL_AN - .7) { const float Seit = ZETTEL_T - k.Zettel, Auf = FMath::InterpEaseOut(0.f, 1.f, FMath::Clamp(Seit / .5f, 0.f, 1.f), 2.f) * FMath::Clamp((float)((k.Zettel - (ZETTEL_AN - .7)) / .35), 0.f, 1.f), z = .04f * FMath::Sin(t * 37) * FMath::Clamp(Seit / 1.4f, 0.f, 1.f); Setze(D_ZETTEL, Innen(z, 4.7, z), FRotator(0, t * 14, 0), FVector(1.15, 1.15, .95) * FMath::Max(.02f, Auf)); } else Weg(i, D_ZETTEL);
	if (const float e = ZETTEL_AN - k.Zettel; Nah && k.Zettel > 0 && e >= 0 && e < .42f && !(e > .13f && e < .18f) && !(e > .27f && e < .33f)) { const int32 n = FMath::FloorToInt32(e * 16); Setze(D_BLITZ, Innen(0, .15, 0), FRotator(0, n * 97.f, 0), FVector(.95, .95, .52) * (1 - e * .4f)); } else Weg(i, D_BLITZ);
	if (Da && R.Regel == R_TEAM) Setze(D_FLAGGE, Innen(.56, .5, -1.02), FRotator(0, FMath::Sin(t * 7 + i) * 9, 0), FVector(1), k.Team); else Weg(i, D_FLAGGE);
	// Der Käfer trägt das Kart zurück und fliegt danach weg
	float& B = KaeferZeit[i]; B = k.Heben > 0 ? 0 : B + Dt; if (B < 1.3f) { const float w = B * 3 + B * B * 7; Setze(D_KAEFER, Innen(0, 3.15 + FMath::Sin(t * 9) * .06 + w, B * 5), FRotator(0, 0, FMath::Sin(t * 5) * 4), FVector(1)); } else Weg(i, D_KAEFER);
	// Magnet über dem Fahrer, damit man ihn auch von hinten sieht. Seine Feldlinien laufen zum Vordermann, der gerade gebremst wird
	if (Nah && k.Zug > 0) { const float Auf = FMath::Min(1.f, FMath::Min((float)(2.6 - k.Zug) / .18f, (float)k.Zug / .25f)); Setze(D_MAGNET, Innen(FMath::Sin(t * 43) * .015, 2.95 + FMath::Sin(t * 5) * .05, .25), FRotator(-34 + FMath::Sin(t * 31) * 1.5f, 0, FMath::Sin(t * 27) * 2.5f), FVector(1.3f * FMath::Max(.05f, Auf))); } else Weg(i, D_MAGNET);
	int32 o = -1; if (Da && k.Zug > 0) { double g = 1e9; for (int32 j = 0; j < R.K.Num(); j++) { const FKart& q = R.K[j]; const double w = R.Regel == R_ARENA ? FMath::Sqrt(FMath::Square(q.x - k.x) + FMath::Square(q.z - k.z)) : q.Weg - k.Weg; if (j != i && q.Langsam > 0 && w > 0 && w < g) { g = w; o = j; } } }
	if (o >= 0) { const FVector A = X.TransformPosition(FVector(128, 0, 258)), E = Lagen[o].TransformPosition(FVector(-120, 0, 70)), V = E - A; if (V.Size() < 14000) Ding(i, D_SEIL)->SetWorldTransform(FTransform(V.ToOrientationQuat() * FRotator(0, -90, 0).Quaternion(), A, FVector(1.45f + .1f * FMath::Sin(t * 19), V.Size() / 100, 1.3f + .1f * FMath::Sin(t * 23)))); else Weg(i, D_SEIL); } else Weg(i, D_SEIL);
}
// Arena: Herzen auf ihren Plätzen, verlorene Herzen, das goldene mit Lichtsäule und die Krone über dem Führenden
void AFeld::ZeigeHerzen(const FRennen& R, float Dt)
{
	const float t = GetWorld()->GetTimeSeconds(); TArray<FTransform> L; L.SetNum(R.HerzT.Num()); const FQuat M = FRotator(0, -90, 0).Quaternion();
	for (int32 i = 0; i < L.Num(); i++) { HerzGross[i] = R.HerzT[i] > 0 ? 0 : FMath::Min(1.f, HerzGross[i] + Dt * 3.2f); const float g = HerzGross[i] * (1 + .5f * FMath::Sin(HerzGross[i] * PI)) * .78f; const FStelle& h = R.T->Herzen[i]; L[i] = g < .01f ? WEG : FTransform(FRotator(0, t * 109 + i * 46, 0).Quaternion() * M, FVector(h.x, h.z, h.y + 1.15 + FMath::Sin(t * 2.4 + i) * .14) * 100, FVector(g)); } Herzen[0]->BatchUpdateInstancesTransforms(0, L, true, true, true);
	TArray<FTransform> V, Go, Li; V.Init(WEG, 72); Go.Init(WEG, 2); Li.Init(WEG, 2); int32 n = 0, g = 0; for (auto& [Id, F] : Fliegt) F.Da = false;
	for (const FGeschoss& s : R.G)
	{
		if (s.Art != 4) continue; FFlugherz* F = Fliegt.Find(s.Id); if (!F) { F = &Fliegt.Add(s.Id); const bool Neu = s.Leben > (s.Wert > 1 ? JAGD_GOLD - 4 : HERZ_T - 1); F->t = Neu ? 0 : 9; F->x = R.K.IsValidIndex(s.Von) ? R.K[s.Von].x : s.x; F->z = R.K.IsValidIndex(s.Von) ? R.K[s.Von].z : s.z; } F->Da = true; F->t += Dt; const double Y = R.T->Punkt(s.s).y;
		if (s.Wert > 1) { if (g > 1) continue; const float u = FMath::Min(1.f, F->t / .8f); Go[g] = FTransform(FRotator(0, t * 137, 0).Quaternion() * M, FVector(s.x, s.z, Y + 1.9 + FMath::Sin(t * 2) * .2 + FMath::Square(1 - u) * 26) * 100, FVector(1.5 + FMath::Sin(t * 6) * .05)); Li[g++] = FTransform(FQuat::Identity, FVector(s.x, s.z, Y + 12) * 100, FVector(2.4, 2.4, 24)); continue; }
		if (n >= 72) continue; const float u = FMath::Min(1.f, F->t / .62f), v = FMath::Clamp((F->t - .62f) / .4f, 0.f, 1.f), y = 1.05f + FMath::Sin(u * PI) * 3.2f + FMath::Sin(v * PI) * .7f; if (s.Leben > 3 || FMath::Sin(t * 18) > -.2f) V[n] = FTransform(FRotator((1 - u) * 340, t * 126 + s.Id * 57, 0).Quaternion() * M, FVector(F->x + (s.x - F->x) * u, F->z + (s.z - F->z) * u, Y + y) * 100, FVector(.74)); n++;
	}
	for (auto I = Fliegt.CreateIterator(); I; ++I) if (!I->Value.Da) I.RemoveCurrent(); Herzen[1]->BatchUpdateInstancesTransforms(0, V, true, true, true); Herzen[2]->BatchUpdateInstancesTransforms(0, Go, true, true, true); Herzen[3]->BatchUpdateInstancesTransforms(0, Li, true, true, true);
	const int32 e = R.Folge[0]; const bool An = R.K[0].Uhr > 0 && R.K[e].HerzS > 0; Krone->SetVisibility(An); if (!An) return; if (Koenig != e) { Koenig = e; KroneZeit = 0; } KroneZeit += Dt; const float u = FMath::Min(1.f, KroneZeit / .45f); Krone->SetWorldTransform(FTransform(FRotator(0, t * 92, 0), Lagen[e].GetLocation() + FVector(0, 0, 300 + FMath::Sin(t * 2.6f) * 8 + (1 - u) * 250), FVector(1.1 + 1 - u)));
}
// K.-o.: Die Kehrmaschine fährt dem Letzten hinterher, kommt näher und fegt ihn weg. Nur zum Anschauen, entschieden wird in Rennen.cpp
void AFeld::Fege(const FRennen& R, const FStrecke& T, float Dt)
{
	if (!Kehr.Num()) for (const TCHAR* n : { TEXT("Kehrmaschine"), TEXT("Teller"), TEXT("Teller"), TEXT("Walze") }) Kehr.Add(Netz(Wurzel, FString(TEXT("/Game/Sonder/Sonder_")) + n)); const float t = GetWorld()->GetTimeSeconds(); auto Mod = [&](double a) { const double r = FMath::Fmod(a, T.Laenge); return r < 0 ? r + T.Laenge : r; };
	if (R.K[0].Uhr < 5) { Gefegt = 0; KehrS = -1; KehrHolt = -1; } for (int32 i = 0; i < R.K.Num(); i++) if (R.K[i].Raus > 0 && !(Gefegt & 1u << i)) { Gefegt |= 1u << i; if (R.K[i].Uhr * DT - R.K[i].Raus < 2) { KehrHolt = i; KehrZeit = 0; } }
	if (KehrHolt >= 0 && (KehrZeit += Dt) > 1.15f) KehrHolt = -1; const int32 z = KehrHolt >= 0 ? KehrHolt : R.Noch() > 1 ? R.Letzter() : -1; const bool Holt = KehrHolt >= 0; const FKart* k = z >= 0 ? &R.K[z] : nullptr;
	const double Ziel = k ? k->s - (Holt ? 1.4 - FMath::Min(3., KehrZeit * 2.6) : FMath::Clamp(5 + R.KoZeit() * 2.4, z ? 8. : 13., 36.)) : KehrS, Weit = KehrS < 0 ? 1e9 : Mod(Ziel - KehrS + T.Laenge / 2) - T.Laenge / 2;
	if (FMath::Abs(Weit) > 170) KehrS = Ziel; else KehrS += ((k && !Holt ? FMath::Max(0., k->v) : 0) + FMath::Clamp(Weit * (Holt ? 7 : 3), -22., 85.)) * Dt; KehrS = Mod(KehrS); const double w = T.Punkt(KehrS).hw - (Holt ? .4 : 1.9); KehrD = FMath::Lerp(KehrD, FMath::Clamp(k ? k->d : 0., -w, w), (double)Weich(Dt, Holt ? 8 : 2.2f));
	double x, y, zz, r, x2, y2, z2, r2; T.Ort(KehrS, KehrD, x, y, zz, r); T.Ort(KehrS + 2, KehrD, x2, y2, z2, r2); y = T.Boden(KehrS, KehrD) + T.Welle(KehrS, KehrD, t); y2 = T.Boden(KehrS + 2, KehrD) + T.Welle(KehrS + 2, KehrD, t); KehrOrt = FVector(x, zz, y + FMath::Abs(FMath::Sin(t * 15)) * .03) * 100;
	const FTransform X(FRotator(FMath::RadiansToDegrees(FMath::Atan2(y2 - y, 2.)), 90 - FMath::RadiansToDegrees(r), FMath::Sin(t * 13) * .5), KehrOrt); const FQuat M = FRotator(0, -90, 0).Quaternion(); Kehr[0]->SetWorldTransform(FTransform(M) * X); for (int32 i = 0; i < 2; i++) Kehr[1 + i]->SetWorldTransform(FTransform(FRotator(0, t * (i ? 515 : -515), 0).Quaternion() * M, Innen(i ? -.95 : .95, .02, 2.55)) * X); Kehr[3]->SetWorldTransform(FTransform(FRotator(-FMath::Fmod(t * 800, 360.f), 0, 0).Quaternion() * M, Innen(0, .34, 2.15)) * X);
}
void AFeld::ZeigeGeist(const FFahrt& F, double Uhr, float Dt, const FStrecke& T)
{
	FKart k; const bool Da = F.P.Num() && Uhr >= 0 && F.Bei(Uhr, k); if (Da && !bGeist) { bGeist = true; const auto L = MakeArrayView(Teile).Slice(0, 13); Einkleiden(F.Wer, L); UMaterialInterface* m = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Geist")); for (UStaticMeshComponent* c : L) { for (int32 i = 0; i < c->GetNumMaterials(); i++) c->SetMaterial(i, m); c->SetCastShadow(false); } }
	// Direkt auf dem eigenen Kart würde der Geist nur stören
	const APawn* Ich = UGameplayStatics::GetPlayerPawn(this, 0); const double Ab = Da && Ich ? FVector::Dist2D(Ich->GetActorLocation(), FVector(k.x, k.z, k.y) * 100) : 1e9; if (Ab < 260) bGeistNah = true; else if (Ab > 340) bGeistNah = false;
	Halter[0]->SetVisibility(Da && !bGeistNah, true); if (!Da) return; Halter[0]->SetWorldLocationAndRotation(FVector(k.x, k.z, k.y) * 100, FRotator(0, 90 - FMath::RadiansToDegrees(k.Gier), 0)); GeistWeg += k.v / .4 * Dt; for (int32 r = 0; r < 4; r++) Rolle[r]->SetRelativeRotation(FQuat(FVector::RightVector, FMath::Fmod(GeistWeg, 2 * PI)));
}
bool AFeld::Ehrung(const TArray<int32>& Folge, const FTransform& B, FTransform& Ich)
{
	const FQuat M = FRotator(0, -90, 0).Quaternion(); Podest->SetVisibility(true); Pokal->SetVisibility(true); Podest->SetWorldTransform(FTransform(M) * B); Pokal->SetWorldTransform(FTransform(FRotator(0, GetWorld()->GetTimeSeconds() * 40, 0).Quaternion() * M, Innen(-2.05, .34, 3.05), FVector(.62)) * B);
	bool Dabei = false; for (int32 p = 0; p < Folge.Num(); p++) { static const double PX[3] = { 0, -4.1, 4.1 }, PY[3] = { 2.35, 1.6, 1.05 }; const int32 i = Folge[p]; if (p > 2) { Verstecke(i, true); continue; } const FTransform X = FTransform(FRotator(0, p == 1 ? -14 : p == 2 ? 14 : 0, 0), Innen(PX[p], PY[p], 0)) * B; if (!i) { Dabei = true; Ich = X; continue; } Verstecke(i, true); Halter[i - 1]->SetVisibility(true, true); Halter[i - 1]->SetWorldTransform(X); Wippe[i - 1]->SetRelativeTransform(FTransform::Identity); } if (Krone) Krone->SetVisibility(false);
	return Dabei;
}

// Countdown wie von Hand gehalten: Der Marienkäfer schwebt herein, Lampe für Lampe geht an, bei Grün fliegt er davon
void AFeld::Startkaefer(int32 Uhr, const FTransform& X)
{
	const float s = Uhr / (float)HZ; const bool Da = s < 2.2f;
	if (!StartTier) { if (!Da) return; StartTier = Netz(Wurzel, TEXT("/Game/Sonder/Sonder_Kaefer")); StartKasten = Netz(Wurzel, TEXT("/Game/Start/Licht_Start")); StartLampen = Menge(TEXT("/Engine/BasicShapes/Sphere"), 6); StartLampen->SetMaterial(0, LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Funke"))); StartLampen->SetCastShadow(false); }
	StartTier->SetVisibility(Da); StartKasten->SetVisibility(Da); StartLampen->SetVisibility(Da); if (!Da) return;
	const float t = GetWorld()->GetTimeSeconds(), Her = FMath::Square(FMath::Clamp((-s - 3.3f) / 1.2f, 0.f, 1.f)), Weg = FMath::Square(FMath::Max(0.f, s - .9f)), G = .85f;
	const FVector P(-2.15 - Weg * 1.2 - Her * 3, 4.05 + FMath::Sin(t * 5) * .07 + Weg * 3 + Her * 4, 1.6 + Weg * 2);
	const FTransform O(FRotator(FMath::Sin(t * 3) * 3, 90, FMath::Sin(t * 4) * 4).Quaternion(), Innen(P.X, P.Y, P.Z), FVector(G));
	const FTransform Ruhe(FRotator(0, 90, 0).Quaternion(), O.GetTranslation(), FVector(G)), OX = O * X; // die Lampen sitzen fest im Gehäuse und schaukeln mit ihm
	StartTier->SetWorldTransform(OX); StartKasten->SetWorldTransform(OX);
	const int32 n = Uhr >= 0 ? 4 : FMath::Clamp(4 - (-Uhr + HZ - 1) / HZ, 0, 3); TArray<FTransform> L; L.SetNum(6);
	for (int32 i = 0; i < 3; i++)
	{
		const bool An = n == 4 || i < n; const FVector O2 = OX.TransformPosition(Ruhe.InverseTransformPosition(Innen(P.X + (1 - i) * .6 * G, P.Y - 3.13 * G, P.Z - .27 * G)));
		L[i] = FTransform(FQuat::Identity, O2, FVector((An ? .40 : .36) * G)); L[i + 3] = An ? FTransform(FQuat::Identity, O2, FVector(.66 * G)) : FTransform(FQuat::Identity, O2, FVector(.001));
		StartLampen->SetCustomData(i, n == 4 ? TArray<float>{ .3f, 8, 1.1f, 1 } : An ? TArray<float>{ 9, .25f, .1f, 1 } : TArray<float>{ .16f, .012f, .01f, 1 }, false); StartLampen->SetCustomData(i + 3, n == 4 ? TArray<float>{ .06f, 1, .2f, .3f } : TArray<float>{ 1, .05f, .03f, .3f }, i == 2);
	}
	StartLampen->BatchUpdateInstancesTransforms(0, L, true, true, true);
}
// Startampel unter dem Banner: je Sekunde geht eine rote Lampe mehr an, beim Start werden alle grün. Das Gehäuse gehört zur Strecke
void AFeld::Startampel(const FStrecke& T, int32 Uhr)
{
	const int32 n = Uhr >= 0 ? (Uhr < 5 * HZ ? 4 : 0) : FMath::Clamp(4 - (-Uhr + HZ - 1) / HZ, 0, 3); if (!Ampel || n == AmpelStand) return; AmpelStand = n;
	const FPunkt p = T.Punkt(0); TArray<FTransform> L; L.SetNum(12);
	for (int32 i = 0; i < 6; i++)
	{
		const bool Rot = i < 3, An = Rot ? n < 4 && i < n : n == 4; const double x = (i % 3 - 1) * 1.9 * WEIT, y = Rot ? 5.78 : 4.72, z = -.5 * WEIT; const FVector O(p.x + p.tz * x + p.tx * z, p.z - p.tx * x + p.tz * z, p.y + y);
		L[i] = FTransform(FRotator::ZeroRotator, O * 100, FVector(An ? .84 : .76)); L[i + 6] = An ? FTransform(FRotator::ZeroRotator, O * 100, FVector(1.18)) : WEG;
		Ampel->SetCustomData(i, Rot ? (An ? TArray<float>{ 9, .25f, .1f, 1 } : TArray<float>{ .16f, .012f, .01f, 1 }) : (An ? TArray<float>{ .3f, 8, 1.1f, 1 } : TArray<float>{ .01f, .13f, .03f, 1 }), false); Ampel->SetCustomData(i + 6, Rot ? TArray<float>{ 1, .05f, .03f, .3f } : TArray<float>{ .06f, 1, .2f, .3f }, i == 5);
	}
	Ampel->BatchUpdateInstancesTransforms(0, L, true, true, true);
}
void AFeld::Zeige(const FRennen& R, const TArray<FKart>& Davor, const FStrecke& T, double a, float Dt, const TArray<FVector4>& V)
{
	Startampel(T, R.K[0].Uhr); const double t = GetWorld()->GetTimeSeconds();
	for (int32 i = 1; i < R.K.Num(); i++)
	{
		const FKart &k = R.K[i], &p = Davor[i]; FBild& B = Bilder[i]; const double u = FMath::Square(k.x - p.x) + FMath::Square(k.z - p.z) > 60 ? 1 : a, x = FMath::Lerp(p.x, k.x, u) + V[i].X, y = FMath::Lerp(p.y, k.y, u) + V[i].Y, z = FMath::Lerp(p.z, k.z, u) + V[i].Z, g = p.Gier + FMath::UnwindRadians(k.Gier - p.Gier) * u + V[i].W, q = FMath::Lerp(p.Quer, k.Quer, u);
		const FPunkt S = T.Punkt(k.s); const double Vor = FMath::Cos(g - FMath::Atan2(S.tx, S.tz)), h0 = T.Boden(k.s, k.d) + T.Welle(k.s, k.d, t), h1 = T.Boden(k.s + 1.4, k.d) + T.Welle(k.s + 1.4, k.d, t); B.Neigung = FMath::Lerp(B.Neigung, k.Luft ? FMath::Clamp((float)k.vy * 1.15f, -17.f, 17.f) : (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor + FMath::Atan(S.q) * FMath::Sin(FMath::Atan2(S.tx, S.tz) - g)), Weich(Dt, 12)); B.Kippen = FMath::Lerp(B.Kippen, (float)FMath::RadiansToDegrees(-FMath::Atan(S.q) * Vor), Weich(Dt, 10));
		B.Lenk = FMath::Lerp(B.Lenk, (float)k.Lenk, Weich(Dt, 14)); B.Drift = FMath::Lerp(B.Drift, (float)k.Drift, Weich(Dt, 9)); B.Schraeg = R.Wer.IsValidIndex(i) && R.Wer[i].Raeder().Zweirad() ? B.Lenk * 17 + B.Drift * 11 : 0; B.Kreisel = k.Dreher > 0 ? B.Kreisel + Dt * 716 : FMath::Lerp(FMath::UnwindDegrees(B.Kreisel), 0.f, Weich(Dt, 9)); B.Ueber = k.Trick ? FMath::Min(1.f, B.Ueber + Dt * 2.2f) : 0; const int32 n = i - 1;
		Halter[n]->SetWorldLocationAndRotation(FVector(x, z, y) * 100, FRotator(B.Neigung, 90 - FMath::RadiansToDegrees(g - q), B.Kippen)); Halter[n]->SetVisibility(!(k.Weg0 > 0 && k.Weg0 < .4) && !(k.Raus > 0 && k.Uhr * DT - k.Raus > 1.1), true); B.Tief = FMath::Lerp(B.Tief, k.ImWasser && !k.Luft && T.Schwimmt(k.s) ? 26 + 4 * FMath::Sin(t * 3.1 + i) : 0, Weich(Dt, 7)); Wippe[n]->SetRelativeLocationAndRotation(FVector(0, 0, (FMath::Abs(k.v) > 1 && !k.Luft ? FMath::Abs(FMath::Sin(t * 21 + i)) * 1.6f : k.Uhr <= 0 && k.Gehalten > 0 ? FMath::Sin(t * 47 + i) * 1.3f : 0) - B.Tief), FRotator(0, B.Kreisel + 360 * FMath::SmoothStep(0.f, 1.f, B.Ueber) + Wanken(k) * .35 + B.Drift * 23, B.Schraeg + Wanken(k))); UBewegung::Schattenmass(Halter[n], GK::Groesse(k)); Wippe[n]->SetRelativeScale3D(GK::Groesse(k) * FVector(1, 1, k.Platt > 0 ? FMath::Clamp(1 - FMath::Min(k.Platt, .25) * 3, .28, 1.) : 1));
		Mann[n]->SetRelativeRotation(FRotator(0, B.Lenk * 10, -B.Lenk * 6 - B.Drift * 7 + Wanken(k) * .8)); Hals[n]->SetRelativeRotation(FRotator(0, FMath::Clamp(B.Lenk * 26 + B.Drift * 17, -40.f, 40.f), B.Lenk * 4 + B.Drift * 5)); B.Rad += FMath::Clamp((float)k.v / .4f, -22.f, 22.f) * Dt; const bool bBurn = k.Uhr <= 0 && k.Gehalten > 0; if (bBurn) B.Heck += 34 * Dt; // beim Burnout drehen nur die Hinterräder
		for (int32 r = 0; r < 4; r++) Rolle[n * 4 + r]->SetRelativeRotation((r < 2 ? FRotator(0, B.Lenk * 24 - B.Drift * 22, 0).Quaternion() : FQuat::Identity) * FQuat(FVector::RightVector, FMath::Fmod(B.Rad + (r > 1 ? B.Heck : 0), 2 * PI))); Zubehoer(i, R, Halter[n]->GetComponentTransform(), Dt);
	}
	if (T.bArena) ZeigeHerzen(R, Dt); if (R.Regel == R_KO) Fege(R, T, Dt);
	TArray<FTransform> L; L.SetNum(T.Kisten.Num()); for (int32 i = 0; i < L.Num(); i++) { const bool Da = R.Kisten[i] <= 0; Groesse[i] = Da ? FMath::Lerp(Groesse[i], 1.f, Weich(Dt, 9)) : 0; const FStelle& o = T.Kisten[i]; float Frei = 1; if (R.K[0].Uhr < 5 * HZ / 2) if (const APlayerController* P = GetWorld()->GetFirstPlayerController()) if (P->PlayerCameraManager) Frei = FMath::Clamp((float)(FVector::Dist(P->PlayerCameraManager->GetCameraLocation(), FVector(o.x, o.z, o.y + 1.4) * 100) - 900) / 500, 0.f, 1.f); /* am Start versperrt keine Kiste die Sicht */ L[i] = Groesse[i] < .02f ? WEG : FTransform(FRotator(12 * FMath::Sin(t * .9 + i), t * 62 + i * 23, 10 * FMath::Cos(t * .8 + i)), FVector(o.x, o.z, o.y + 1.4 + .13 * FMath::Sin(t * 2.2 + i * .8)) * 100, FVector(Groesse[i] * Frei)); }
	Glas->BatchUpdateInstancesTransforms(0, L, true, true, true); { TArray<FTransform> H = L; for (int32 i = 0; i < H.Num(); i++) if (H[i].GetScale3D().X > .01) H[i].SetScale3D(FVector(L[i].GetScale3D().X * (3.0 + .4 * FMath::Sin(t * 3.4 + i * 1.3)))); Leuchten->BatchUpdateInstancesTransforms(0, H, true, true, true); } // pulsierender Lichtschein um die Kiste
	 for (int32 i = 0; i < L.Num(); i++) if (L[i].GetScale3D().X > .01) L[i].SetRotation(FRotator(0, t * 95 + i * 23, 0).Quaternion()); Fragen->BatchUpdateInstancesTransforms(0, L, true, true, true);
	for (int32 Art = 0; Art < 4; Art++)
	{
		const int32 Max = Flug[Art]->GetInstanceCount(); L.Init(WEG, Max); int32 n = 0; for (const FGeschoss& o : R.G)
		{
			if (o.Art != Art || n >= Max) continue; const double v = (a - 1) * DT, x = o.x + o.vx * v, z = o.z + o.vz * v; double s, d; FPunkt q; T.Suche(x, z, o.s, s, d, q); const double y = T.Boden(s, d) + T.Welle(s, d, t), g = FMath::RadiansToDegrees(FMath::Atan2(o.vz, o.vx)), h = FMath::Abs(FMath::Sin(t * 13 + o.Id));
			if (Art == 3) { const float f = FMath::Clamp((o.Leben - SCHILD_T) / SCHILD_FLUG, 0., 1.), w = FMath::Clamp((SCHILD_T - o.Leben) / .7, 0., 1.); L[n++] = FTransform(FRotator(0, 90 - FMath::RadiansToDegrees(FMath::Atan2(q.tx, q.tz)) + 180 + f * 860, f > 0 ? 0 : FMath::Sin(w * 16) * 17 * (1 - w)).Quaternion() * FRotator(0, -90, 0).Quaternion(), FVector(x, z, y + FMath::Sin(PI * f) * 5) * 100, FVector(1)); continue; }
			L[n++] = Art == 0 ? FTransform(FRotator(0, t * 900, 0).Quaternion() * FRotator(0, 0, 70).Quaternion(), FVector(x, z, y + .75) * 100, FVector(1.25)) : Art == 1 ? FTransform(FRotator(0, o.Id * 77, 0), FVector(x, z, y + .62) * 100, FVector(1.1)) : FTransform(FRotator(0, g, FMath::Sin(t * 13 + o.Id) * 11).Quaternion() * FRotator(0, -90, 0).Quaternion(), FVector(x, z, y + h * .22) * 100, FVector(1));
		}
		Flug[Art]->BatchUpdateInstancesTransforms(0, L, true, true, true);
	}
}
