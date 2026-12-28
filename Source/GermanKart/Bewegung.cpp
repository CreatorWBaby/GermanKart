#include "Bewegung.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

void UBewegung::OnWorldBeginPlay(UWorld& Welt)
{
	Super::OnWorldBeginPlay(Welt); if (!Welt.IsGameWorld()) return;
	FString T; TSharedPtr<FJsonObject> J; if (!FFileHelper::LoadFileToString(T, *(FPaths::ProjectContentDir() / TEXT("Daten/Reeperbahn_Bewegt.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) { UE_LOG(LogTemp, Error, TEXT("GK Bewegungsdaten fehlen")); return; }
	TMap<FName, AActor*> Da; for (TActorIterator<AActor> i(&Welt); i; ++i) for (const FName& n : i->Tags) Da.Add(n, *i);
	for (const TSharedPtr<FJsonValue>& w : J->GetArrayField(TEXT("teile")))
	{
		const TSharedPtr<FJsonObject> o = w->AsObject(); AActor** A = Da.Find(FName(*o->GetStringField(TEXT("netz")))); if (!A) continue;
		FWeg q; q.Akteur = *A; q.Hz = o->GetNumberField(TEXT("hz")); const TArray<TSharedPtr<FJsonValue>>& t = o->GetArrayField(TEXT("t")); auto z = [&](int32 i) { return t[i]->AsNumber(); };
		for (int32 i = 0; i + 9 < t.Num(); i += 10) q.Punkte.Add(FTransform(FQuat(z(i + 3), z(i + 4), z(i + 5), z(i + 6)).GetNormalized(), FVector(z(i), z(i + 1), z(i + 2)), FVector(z(i + 7), z(i + 8), z(i + 9))));
		if (q.Punkte.Num() > 1) Wege.Add(MoveTemp(q));
	}
	for (const TSharedPtr<FJsonValue>& w : J->GetArrayField(TEXT("fontaenen"))) { const TArray<TSharedPtr<FJsonValue>>& a = w->AsArray(); Duesen.Add(FVector(a[0]->AsNumber(), a[1]->AsNumber(), 0)); }
	if (AActor** A = Da.Find(TEXT("Fontaene"))) Tropfen = (*A)->FindComponentByClass<UInstancedStaticMeshComponent>();
	UE_LOG(LogTemp, Display, TEXT("GK Bewegtes: %d Teile, %d Tropfen"), Wege.Num(), Tropfen.IsValid() ? Tropfen->GetInstanceCount() : 0);
}

void UBewegung::Tick(float Dt)
{
	Super::Tick(Dt); const double t = GetWorld()->GetTimeSeconds();
	if (Wege.Num() > 17 && Wege[17].Akteur.IsValid() && FMath::FloorToInt32(t / 5) != FMath::FloorToInt32((t - Dt) / 5)) UE_LOG(LogTemp, Display, TEXT("GK Gondel bei %.0f s: %s"), t, *Wege[17].Akteur->GetActorLocation().ToCompactString());
	for (const FWeg& w : Wege)
	{
		AActor* A = w.Akteur.Get(); if (!A) continue; const int32 n = w.Punkte.Num(); const double u = FMath::Fmod(t * w.Hz, (double)n); const int32 i = FMath::Min((int32)u, n - 1); const FTransform& a = w.Punkte[i]; const FTransform& b = w.Punkte[(i + 1) % n];
		FTransform X = a; if (FVector::DistSquared(a.GetLocation(), b.GetLocation()) < 640000.) X.Blend(a, b, u - i); // Weite Sprünge sind ein Neubeginn und werden nicht überblendet
		A->SetActorTransform(X);
	}
	UInstancedStaticMeshComponent* C = Tropfen.Get(); if (!C || Duesen.IsEmpty()) return; const int32 n = C->GetInstanceCount(); Lage.SetNum(n);
	for (int32 i = 0; i < n; i++)
	{
		const int32 k = i % Duesen.Num(); const double u = FMath::Frac(t * .55 + i * .0173), a = i * 2.4, R = u * 500, H = 9 + 4 * FMath::Sin(t * .8 + k);
		Lage[i] = FTransform(FQuat::Identity, Duesen[k] + FVector(FMath::Cos(a) * R, FMath::Sin(a) * R, (-2 + H * 4 * u * (1 - u)) * 100), FVector(1 - u * .5));
	}
	C->BatchUpdateInstancesTransforms(0, Lage, true, true, true);
}
