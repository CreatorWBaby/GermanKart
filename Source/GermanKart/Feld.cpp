#include "Feld.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"

using namespace GK;
static FVector Innen(double x, double y, double z) { return FVector(z * 100, -x * 100, y * 100); }
static float Weich(float Dt, float R) { return 1 - FMath::Exp(-Dt * R); }
static const FTransform WEG(FQuat::Identity, FVector(0, 0, -99999), FVector(.001));

AFeld::AFeld() { PrimaryActorTick.bCanEverTick = false; RootComponent = Wurzel = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); }
USceneComponent* AFeld::Punkt(USceneComponent* An, FVector O) { USceneComponent* c = NewObject<USceneComponent>(this); c->SetupAttachment(An); c->SetRelativeLocation(O); c->RegisterComponent(); return c; }
static UStaticMesh* Laden(const FString& Pfad) { UStaticMesh* m = LoadObject<UStaticMesh>(nullptr, *Pfad); if (!m) UE_LOG(LogTemp, Error, TEXT("GK Netz fehlt: %s"), *Pfad); return m; }
void AFeld::Einkleiden(const FStarter& S, TConstArrayView<TObjectPtr<UStaticMeshComponent>> L)
{
	const FString O = TEXT("/Game/Fuhrpark/Fuhrpark_"); const FString P[5] = { FString::Printf(TEXT("Kart%d"), S.Kart), FString::Printf(TEXT("Gepaeck%d"), S.Fahrer), FString::Printf(TEXT("Koerper%d"), S.Fahrer), FString::Printf(TEXT("Kopf%d"), S.Fahrer), FString::Printf(TEXT("Rad%d"), S.Reifen) };
	const uint32 h = AlleFahrer()[S.Fahrer].Farbe; const FLinearColor F = FLinearColor::FromSRGBColor(FColor(h >> 16 & 255, h >> 8 & 255, h & 255));
	for (int32 i = 0; i < L.Num(); i++) { L[i]->SetStaticMesh(Laden(O + P[FMath::Min(i, 4)])); L[i]->SetCustomPrimitiveDataVector4(0, FVector4(F.R, F.G, F.B, 1)); L[i]->SetCustomPrimitiveDataFloat(4, S.Lack); }
}
void AFeld::Besetzen(const TArray<FStarter>& Wer) { for (int32 i = 1; i < Wer.Num(); i++) Einkleiden(Wer[i], MakeArrayView(Teile).Slice((i - 1) * 8, 8)); }
UStaticMeshComponent* AFeld::Netz(USceneComponent* An, const FString& Pfad, float Dreh)
{
	UStaticMeshComponent* c = NewObject<UStaticMeshComponent>(this); c->SetupAttachment(An); c->SetRelativeRotation(FRotator(0, Dreh, 0)); if (!Pfad.IsEmpty()) c->SetStaticMesh(Laden(Pfad)); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->RegisterComponent(); return c;
}
UInstancedStaticMeshComponent* AFeld::Menge(const TCHAR* Pfad, int32 Zahl)
{
	UInstancedStaticMeshComponent* c = NewObject<UInstancedStaticMeshComponent>(this); c->SetupAttachment(Wurzel); c->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, Pfad)); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->SetNumCustomDataFloats(4); c->RegisterComponent(); TArray<FTransform> L; L.Init(WEG, Zahl); c->AddInstances(L, false, true); return c;
}
void AFeld::Aufbauen(const FStrecke& T, const TArray<FStarter>& Wer)
{
	Bilder.SetNum(KARTS); Groesse.Init(1, T.Kisten.Num()); const double RX[4] = { -.68, .68, -.7, .7 }, RZ[4] = { .78, .78, -.72, -.72 }; const float RS[4] = { 1, 1, 1.12f, 1.12f };
	for (int32 i = 1; i < KARTS; i++)
	{
		USceneComponent* H = Punkt(Wurzel, FVector::ZeroVector); USceneComponent* W = Punkt(H, FVector::ZeroVector); USceneComponent* M = Punkt(W, Innen(0, .02, -.12)); USceneComponent* K = Punkt(M, Innen(0, 1.3, 0)); Halter.Add(H); Wippe.Add(W); Mann.Add(M); Hals.Add(K);
		Teile.Add(Netz(W, TEXT(""))); Teile.Add(Netz(W, TEXT(""))); Teile.Add(Netz(M, TEXT(""))); Teile.Add(Netz(K, TEXT("")));
		for (int32 r = 0; r < 4; r++) { USceneComponent* R = Punkt(W, Innen(RX[r], .35 * RS[r], RZ[r])); UStaticMeshComponent* N = Netz(R, TEXT(""), RX[r] > 0 ? -90 : 90); N->SetRelativeScale3D(FVector(RS[r])); Teile.Add(N); Rolle.Add(R); }
	}
	Besetzen(Wer);
	for (int32 i = 0; i < KARTS; i++) { UStaticMeshComponent* s = Netz(Wurzel, TEXT("/Game/Items/Items_Schirm")); UStaticMeshComponent* r = Netz(Wurzel, TEXT("/Game/Items/Items_Rakete")); s->SetVisibility(false); r->SetVisibility(false); Schirme.Add(s); Raketen.Add(r); }
	Glas = Menge(TEXT("/Game/Items/Items_Kiste"), T.Kisten.Num()); Glas->SetCastShadow(false); Fragen = Menge(TEXT("/Game/Items/Items_Frage"), T.Kisten.Num()); static const FLinearColor F[5] = { FLinearColor(1, .06f, .08f), FLinearColor(1, .45f, 0), FLinearColor(.02f, .55f, .1f), FLinearColor(.02f, .35f, 1), FLinearColor(.45f, .08f, 1) };
	for (int32 i = 0; i < T.Kisten.Num(); i++) { const FLinearColor& c = F[(i + i / 5 * 2) % 5]; Glas->SetCustomData(i, { c.R, c.G, c.B, 1.f }, i == T.Kisten.Num() - 1); }
	Flug.Add(Menge(TEXT("/Game/Items/Items_Brezel"), 16)); Flug.Add(Menge(TEXT("/Game/Items/Items_Fass"), 24)); Flug.Add(Menge(TEXT("/Game/Items/Items_Zwerg"), 6));
}
FTransform AFeld::Lage(int32 i) const { return i > 0 ? Halter[i - 1]->GetComponentTransform() : FTransform::Identity; }
void AFeld::Zubehoer(int32 i, const FKart& k, const FTransform& X)
{
	const bool S = k.Schirm > 0 && (k.Schirm > 1.5 || FMath::Fmod(k.Schirm, .3) > .12), R = k.Rakete > 0; Schirme[i]->SetVisibility(S); Raketen[i]->SetVisibility(R);
	if (S) Schirme[i]->SetWorldTransform(FTransform(X.GetRotation() * FQuat(FRotator(0, -90, 0)), X.TransformPosition(FVector(-15, 0, 290)), FVector(1.5)));
	if (R) Raketen[i]->SetWorldTransform(FTransform(X.GetRotation() * FQuat(FRotator(0, -90, 0)) * FQuat(FVector::ForwardVector, 0) * FQuat(FRotator(0, -90, 0)) * FQuat(FRotator(-61, 0, 0)), X.TransformPosition(FVector(-60, 0, 175)), FVector(1.5)));
}

void AFeld::Zeige(const FRennen& R, const TArray<FKart>& Davor, const FStrecke& T, double a, float Dt)
{
	const double t = GetWorld()->GetTimeSeconds();
	for (int32 i = 1; i < R.K.Num(); i++)
	{
		const FKart &k = R.K[i], &p = Davor[i]; FBild& B = Bilder[i]; const double u = FMath::Square(k.x - p.x) + FMath::Square(k.z - p.z) > 60 ? 1 : a, x = FMath::Lerp(p.x, k.x, u), y = FMath::Lerp(p.y, k.y, u), z = FMath::Lerp(p.z, k.z, u), g = p.Gier + FMath::UnwindRadians(k.Gier - p.Gier) * u, q = FMath::Lerp(p.Quer, k.Quer, u);
		const FPunkt S = T.Punkt(k.s); const double Vor = FMath::Cos(g - FMath::Atan2(S.tx, S.tz)), h0 = T.Boden(k.s, k.d) + T.Welle(k.s, k.d, t), h1 = T.Boden(k.s + 1.4, k.d) + T.Welle(k.s + 1.4, k.d, t); B.Neigung = FMath::Lerp(B.Neigung, k.Luft ? FMath::Clamp((float)k.vy * 1.15f, -17.f, 17.f) : (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor), Weich(Dt, 12));
		B.Lenk = FMath::Lerp(B.Lenk, (float)k.Lenk, Weich(Dt, 14)); B.Drift = FMath::Lerp(B.Drift, (float)k.Drift, Weich(Dt, 9)); B.Kreisel = k.Dreher > 0 ? B.Kreisel + Dt * 716 : FMath::Lerp(FMath::UnwindDegrees(B.Kreisel), 0.f, Weich(Dt, 9)); B.Ueber = k.Trick ? FMath::Min(1.f, B.Ueber + Dt * 2.2f) : 0; const int32 n = i - 1;
		Halter[n]->SetWorldLocationAndRotation(FVector(x, z, y) * 100, FRotator(B.Neigung, 90 - FMath::RadiansToDegrees(g - q), 0)); Halter[n]->SetVisibility(!(k.Weg0 > 0 && k.Weg0 < .4), true); Wippe[n]->SetRelativeLocationAndRotation(FVector(0, 0, FMath::Abs(k.v) > 1 && !k.Luft ? FMath::Abs(FMath::Sin(t * 21 + i)) * 1.6f : 0), FRotator(0, B.Kreisel + 360 * FMath::SmoothStep(0.f, 1.f, B.Ueber), 0)); Wippe[n]->SetRelativeScale3D(FVector(1, 1, k.Platt > 0 ? FMath::Clamp(1 - FMath::Min(k.Platt, .25) * 3, .28, 1.) : 1));
		Mann[n]->SetRelativeRotation(FRotator(0, B.Lenk * 10, -B.Lenk * 6 - B.Drift * 7)); Hals[n]->SetRelativeRotation(FRotator(0, FMath::Clamp(B.Lenk * 26 + B.Drift * 17, -40.f, 40.f), B.Lenk * 4 + B.Drift * 5)); B.Rad += FMath::Clamp((float)k.v / .4f, -22.f, 22.f) * Dt;
		for (int32 r = 0; r < 4; r++) Rolle[n * 4 + r]->SetRelativeRotation((r < 2 ? FRotator(0, B.Lenk * 24 - B.Drift * 22, 0).Quaternion() : FQuat::Identity) * FQuat(FVector::RightVector, FMath::Fmod(B.Rad, 2 * PI))); Zubehoer(i, k, Halter[n]->GetComponentTransform());
	}
	TArray<FTransform> L; L.SetNum(T.Kisten.Num()); for (int32 i = 0; i < L.Num(); i++) { const bool Da = R.Kisten[i] <= 0; Groesse[i] = Da ? FMath::Lerp(Groesse[i], 1.f, Weich(Dt, 9)) : 0; const FStelle& o = T.Kisten[i]; L[i] = Groesse[i] < .02f ? WEG : FTransform(FRotator(12 * FMath::Sin(t * .9 + i), t * 62 + i * 23, 10 * FMath::Cos(t * .8 + i)), FVector(o.x, o.z, o.y + 1.4 + .13 * FMath::Sin(t * 2.2 + i * .8)) * 100, FVector(Groesse[i])); }
	Glas->BatchUpdateInstancesTransforms(0, L, true, true, true); for (int32 i = 0; i < L.Num(); i++) if (L[i].GetScale3D().X > .01) L[i].SetRotation(FRotator(0, t * 95 + i * 23, 0).Quaternion()); Fragen->BatchUpdateInstancesTransforms(0, L, true, true, true);
	for (int32 Art = 0; Art < 3; Art++)
	{
		const int32 Max = Flug[Art]->GetInstanceCount(); L.Init(WEG, Max); int32 n = 0; for (const FGeschoss& o : R.G)
		{
			if (o.Art != Art || n >= Max) continue; const double v = (a - 1) * DT, x = o.x + o.vx * v, z = o.z + o.vz * v; double s, d; FPunkt q; T.Suche(x, z, o.s, s, d, q); const double y = T.Boden(s, d) + T.Welle(s, d, t), g = FMath::RadiansToDegrees(FMath::Atan2(o.vz, o.vx)), h = FMath::Abs(FMath::Sin(t * 13 + o.Id));
			L[n++] = Art == 0 ? FTransform(FRotator(0, t * 900, 0).Quaternion() * FRotator(0, 0, 70).Quaternion(), FVector(x, z, y + .75) * 100, FVector(1.25)) : Art == 1 ? FTransform(FRotator(0, o.Id * 77, 0), FVector(x, z, y + .62) * 100, FVector(1.1)) : FTransform(FRotator(0, g, FMath::Sin(t * 13 + o.Id) * 11).Quaternion() * FRotator(0, -90, 0).Quaternion(), FVector(x, z, y + h * .22) * 100, FVector(1));
		}
		Flug[Art]->BatchUpdateInstancesTransforms(0, L, true, true, true);
	}
}
