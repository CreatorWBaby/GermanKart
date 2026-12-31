#include "Bewegung.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Components/StaticMeshComponent.h"
#include "Components/DecalComponent.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/World.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/Material.h"
#include "Rennen.h"
#include "UObject/UObjectIterator.h"
#include "EngineUtils.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

void UBewegung::OnWorldBeginPlay(UWorld& Welt)
{
	Super::OnWorldBeginPlay(Welt); if (!Welt.IsGameWorld()) return;
	FString T; TSharedPtr<FJsonObject> J; if (!FFileHelper::LoadFileToString(T, *(FPaths::ProjectContentDir() / TEXT("Daten") / UGameplayStatics::GetCurrentLevelName(&Welt) + TEXT("_Bewegt.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) { UE_LOG(LogTemp, Error, TEXT("GK Bewegungsdaten fehlen")); return; }
	TMap<FName, AActor*> Da; for (TActorIterator<AActor> i(&Welt); i; ++i) for (const FName& n : i->Tags) Da.Add(n, *i);
	for (const TSharedPtr<FJsonValue>& w : J->GetArrayField(TEXT("teile")))
	{
		const TSharedPtr<FJsonObject> o = w->AsObject(); AActor** A = Da.Find(FName(*o->GetStringField(TEXT("netz")))); if (!A) continue;
		if (FString Art; o->TryGetStringField(TEXT("art"), Art))
		{
			FGeraet g; g.Akteur = *A; g.Art = Art; g.Nr = o->GetIntegerField(TEXT("nr")); o->TryGetNumberField(TEXT("lim"), g.Lim); g.Grund = (*A)->GetActorTransform(); UStaticMeshComponent* C = (*A)->FindComponentByClass<UStaticMeshComponent>();
			if (C && (Art == TEXT("ampel") || Art.StartsWith(TEXT("blink")))) g.Farbe = C->CreateDynamicMaterialInstance(0);
			if (C && Art == TEXT("greifer")) { (*A)->SetActorHiddenInGame(true); for (int32 i = 0; i < GK::KARTS; i++) { AStaticMeshActor* S = Welt.SpawnActor<AStaticMeshActor>(); S->SetMobility(EComponentMobility::Movable); UStaticMeshComponent* N = S->GetStaticMeshComponent(); N->SetStaticMesh(C->GetStaticMesh()); for (int32 m = 0; m < C->GetNumMaterials(); m++) N->SetMaterial(m, C->GetMaterial(m)); N->SetCollisionEnabled(ECollisionEnabled::NoCollision); S->SetActorHiddenInGame(true); Greifer.Add(S); } continue; }
			Teile.Add(g); continue;
		}
		FWeg q; q.Akteur = *A; q.Hz = o->GetNumberField(TEXT("hz")); const TArray<TSharedPtr<FJsonValue>>& t = o->GetArrayField(TEXT("t")); auto z = [&](int32 i) { return t[i]->AsNumber(); };
		const UStaticMeshComponent* Netz = (*A)->FindComponentByClass<UStaticMeshComponent>(); const bool bBreit = Netz && Netz->GetStaticMesh() && (Netz->GetStaticMesh()->GetBounds().Origin.Size2D() > 1500 || Netz->GetStaticMesh()->GetBounds().BoxExtent.Size2D() > 700); // dieselbe Regel wie in weiten.py
		for (int32 i = 0; i + 9 < t.Num(); i += 10) q.Punkte.Add(FTransform(FQuat(z(i + 3), z(i + 4), z(i + 5), z(i + 6)).GetNormalized(), FVector(z(i) * GK::WEIT, z(i + 1) * GK::WEIT, z(i + 2)), FVector(z(i + 7) * (bBreit ? GK::WEIT : 1), z(i + 8) * (bBreit ? GK::WEIT : 1), z(i + 9))));
		if (q.Punkte.Num() > 1) Wege.Add(MoveTemp(q));
	}
	for (const TSharedPtr<FJsonValue>& w : J->GetArrayField(TEXT("fontaenen"))) { const TArray<TSharedPtr<FJsonValue>>& a = w->AsArray(); Duesen.Add(FVector(a[0]->AsNumber() * GK::WEIT, a[1]->AsNumber() * GK::WEIT, 0)); }
	if (AActor** A = Da.Find(TEXT("Fontaene"))) Tropfen = (*A)->FindComponentByClass<UInstancedStaticMeshComponent>();
	const TArray<TSharedPtr<FJsonValue>>* Sch = nullptr; int32 Viele = 0; if (AActor** A = Da.Find(TEXT("Fontaene")); A && J->TryGetArrayField(TEXT("schwaerme"), Sch)) for (const TSharedPtr<FJsonValue>& w : *Sch)
	{
		const TSharedPtr<FJsonObject> o = w->AsObject(); FSchwarm S; S.Hz = o->GetNumberField(TEXT("hz")); S.Zahl = o->GetIntegerField(TEXT("zahl")); const FString N = o->GetStringField(TEXT("netz")); TArray<UInstancedStaticMeshComponent*> L; (*A)->GetComponents(L);
		for (UInstancedStaticMeshComponent* c : L) if (c->GetStaticMesh() && c->GetStaticMesh()->GetName() == N) S.Netz = c; if (!S.Netz.IsValid() || S.Zahl < 1 || S.Netz->GetInstanceCount() != S.Zahl) { UE_LOG(LogTemp, Error, TEXT("GK Schwarm ohne Netz: %s"), *N); continue; }
		const TArray<TSharedPtr<FJsonValue>>& t = o->GetArrayField(TEXT("t")); auto z = [&](int32 i) { return (float)t[i]->AsNumber(); }; for (int32 i = 0; i + 9 < t.Num(); i += 10) S.Punkte.Add(FTransform3f(FQuat4f(z(i + 3), z(i + 4), z(i + 5), z(i + 6)).GetNormalized(), FVector3f(z(i) * GK::WEIT, z(i + 1) * GK::WEIT, z(i + 2)), FVector3f(z(i + 7), z(i + 8), z(i + 9))));
		const int32 n = S.Punkte.Num() / S.Zahl; if (n < 3) continue; S.Neu.Init(false, S.Punkte.Num()); auto Weit = [&](int32 k, int32 i) { return FVector3f::Dist(S.Punkte[(k % n) * S.Zahl + i].GetLocation(), S.Punkte[((k + 1) % n) * S.Zahl + i].GetLocation()); };
		for (int32 k = 0; k < n; k++) for (int32 i = 0; i < S.Zahl; i++) S.Neu[k * S.Zahl + i] = Weit(k, i) > 100 + 3 * FMath::Min(Weit(k + n - 1, i), Weit(k + 1, i)); Viele += S.Zahl; if (Tropfen == S.Netz) Tropfen = nullptr; Schwaerme.Add(MoveTemp(S));
	}
	UE_LOG(LogTemp, Display, TEXT("GK Bewegtes: %d Teile, %d Tropfen, %d in Schwärmen"), Wege.Num(), Tropfen.IsValid() ? Tropfen->GetInstanceCount() : 0, Viele);
}

void UBewegung::Tick(float Dt)
{
	Super::Tick(Dt); const double t = GetWorld()->GetTimeSeconds();
	for (const FWeg& w : Wege)
	{
		AActor* A = w.Akteur.Get(); if (!A) continue; const int32 n = w.Punkte.Num(); const double u = FMath::Fmod(t * w.Hz, (double)n); const int32 i = FMath::Min((int32)u, n - 1); const FTransform& a = w.Punkte[i]; const FTransform& b = w.Punkte[(i + 1) % n];
		FTransform X = a; if (FVector::DistSquared(a.GetLocation(), b.GetLocation()) < 640000.) X.Blend(a, b, u - i); // Weite Sprünge sind ein Neubeginn und werden nicht überblendet
		A->SetActorTransform(X);
	}
	for (const FSchwarm& S : Schwaerme)
	{
		UInstancedStaticMeshComponent* c = S.Netz.Get(); if (!c) continue; const int32 m = S.Punkte.Num() / S.Zahl; const double u = FMath::Fmod(t * S.Hz, (double)m); const int32 k = FMath::Min((int32)u, m - 1), v = (k + 1) % m; const float f = u - k; Lage.SetNum(S.Zahl);
		for (int32 i = 0; i < S.Zahl; i++) { FTransform3f X = S.Punkte[k * S.Zahl + i]; if (!S.Neu[k * S.Zahl + i]) X.Blend(S.Punkte[k * S.Zahl + i], S.Punkte[v * S.Zahl + i], f); Lage[i] = FTransform(X); }
		c->BatchUpdateInstancesTransforms(0, Lage, true, true, true);
	}
	UInstancedStaticMeshComponent* C = Tropfen.Get(); if (!C || Duesen.IsEmpty()) return; const int32 n = C->GetInstanceCount(); Lage.SetNum(n);
	for (int32 i = 0; i < n; i++)
	{
		const int32 k = i % Duesen.Num(); const double u = FMath::Frac(t * .55 + i * .0173), a = i * 2.4, R = u * 500, H = 9 + 4 * FMath::Sin(t * .8 + k);
		Lage[i] = FTransform(FQuat::Identity, Duesen[k] + FVector(FMath::Cos(a) * R, FMath::Sin(a) * R, (-2 + H * 4 * u * (1 - u)) * 100), FVector(1 - u * .5));
	}
	C->BatchUpdateInstancesTransforms(0, Lage, true, true, true);
}

void UBewegung::Schattenmass(USceneComponent* An, float g) { if (An) for (USceneComponent* c : An->GetAttachChildren()) if (UDecalComponent* D = Cast<UDecalComponent>(c)) D->SetRelativeScale3D(FVector(1, g, g)); }
void UBewegung::Bodenschatten(USceneComponent* An, float Breit, float Lang, const FVector& Ort)
{
	UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Materialien/M_Bodenschatten")); AActor* A = An ? An->GetOwner() : nullptr; if (!M || !A) return;
	UDecalComponent* D = NewObject<UDecalComponent>(A); D->SetupAttachment(An); D->DecalSize = FVector(55, Breit, Lang); D->SetRelativeLocationAndRotation(Ort, FRotator(-90, 0, 0)); D->SetDecalMaterial(M); D->SetFadeScreenSize(.004f); D->RegisterComponent();
}

void UBewegung::Geraete(const GK::FStrecke& T, double t, bool bFinale, const TArray<FTransform>& Karts, const TArray<bool>& Haengt)
{
	if (!bAutosDa) { bAutosDa = true; for (const GK::FAuto& a : T.Verkehr) { AStaticMeshActor* S = nullptr; if (UStaticMesh* M = LoadObject<UStaticMesh>(nullptr, *FString::Printf(TEXT("/Game/Verkehr/Auto_%s"), GK::Autoarten()[a.Art].Netz))) { S = GetWorld()->SpawnActor<AStaticMeshActor>(); S->SetMobility(EComponentMobility::Movable); S->GetStaticMeshComponent()->SetStaticMesh(M); S->GetStaticMeshComponent()->SetCollisionEnabled(ECollisionEnabled::NoCollision); S->GetStaticMeshComponent()->SetReceivesDecals(false); const FVector B = M->GetBounds().BoxExtent; Bodenschatten(S->GetStaticMeshComponent(), B.Y * 1.36f, B.X * 1.24f); } Autos.Add(S); } UE_LOG(LogTemp, Display, TEXT("GK Verkehr: %d Fahrzeuge"), Autos.Num()); }
	for (int32 i = 0; i < Autos.Num() && i < T.Verkehr.Num(); i++) if (AActor* A = Autos[i].Get())
	{
		const GK::FAuto& a = T.Verkehr[i]; double g, x, y, z, r; const double s = T.AutoOrt(a, t, &g); FVector P[2]; for (int32 j = 0; j < 2; j++) { const double q = s + (j ? 1 : -1) * a.Seite * a.Halb * .6, d = T.AutoQuer(a, q); T.Ort(q, d, x, y, z, r); P[j] = FVector(x, z, T.Boden(q, d)) * 100; }
		const FVector M = (P[0] + P[1]) / 2; const bool bWeit = Karts.Num() && FVector::DistSquared(M, Karts[0].GetLocation()) > FMath::Square(45000.); A->SetActorHiddenInGame(bWeit || g < .02); if (bWeit) continue;
		const FRotator R = (P[1] - P[0]).Rotation(); const double u = g * g * (3 - 2 * g), w = FMath::Sin(t * 17 + i * 2) * .5; A->SetActorTransform(FTransform((R.Quaternion() * FRotator(0, -90, 0).Quaternion()), M + FVector(0, 0, FMath::Abs(w) * 2 * g), FVector(FMath::Max(.02, u))));
	}
	for (FGeraet& g : Teile)
	{
		AActor* A = g.Akteur.Get(); if (!A) continue; const FString& a = g.Art; UMaterialInstanceDynamic* F = g.Farbe.Get();
		if ((a == TEXT("rolle") || a == TEXT("pendel")) && T.Rollen.IsValidIndex(g.Nr)) A->SetActorHiddenInGame(T.Rollen[g.Nr].Finale && !bFinale);
		if (a == TEXT("pendel") && T.Rollen.IsValidIndex(g.Nr)) { const double w = -FMath::Asin(GK::FassQuer(T.Rollen[g.Nr], t) / GK::PENDEL_LANG) / 2; A->SetActorRotation(g.Grund.GetRotation() * FQuat(0, FMath::Sin(w), 0, FMath::Cos(w))); }
		else if (a == TEXT("rolle") && T.Rollen.IsValidIndex(g.Nr))
		{
			const double d = GK::FassQuer(T.Rollen[g.Nr], t); double x, y, z, r; T.Ort(T.Rollen[g.Nr].s, d, x, y, z, r); const double w = d / 1.5 / 2;
			A->SetActorLocationAndRotation(FVector(x, z, y + 1.5) * 100, FRotator(0, -FMath::RadiansToDegrees(r), 0).Quaternion() * FQuat(0, -FMath::Sin(w), 0, FMath::Cos(w)));
		}
		else if (a == TEXT("stempel") && T.Haemmer.IsValidIndex(g.Nr)) A->SetActorLocation(g.Grund.GetLocation() + FVector(0, 0, (T.Haemmer[g.Nr].h > 0 ? T.Haemmer[g.Nr].h * 100 : 950) * (1 - GK::HammerUnten(T.Haemmer[g.Nr], t)) + 5));
		else if (a == TEXT("feld") && T.Haemmer.IsValidIndex(g.Nr)) A->SetActorHiddenInGame(!GK::HammerWarnt(T.Haemmer[g.Nr], t));
		else if (a == TEXT("ampel") && T.Haemmer.IsValidIndex(g.Nr) && F) F->SetVectorParameterValue(TEXT("Farbe"), !GK::HammerWarnt(T.Haemmer[g.Nr], t) ? FLinearColor(.02f, .65f, .1f) : FMath::Sin(t * 22) > 0 || GK::HammerUnten(T.Haemmer[g.Nr], t) > .5 ? FLinearColor(1.6f, .03f, .01f) : FLinearColor(.2f, .008f, .005f));
		else if (a == TEXT("band") && T.Baender.IsValidIndex(g.Nr)) { const GK::FStelle& b = T.Baender[g.Nr]; const bool bDa = b.Da(bFinale); A->SetActorHiddenInGame(!bDa); if (bDa) A->SetActorLocation(g.Grund.TransformPosition(FVector(0, (t * b.v - FMath::FloorToDouble(t * b.v / 4) * 4) * 100, 0))); }
		else if (a == TEXT("geysir") && T.Geysire.IsValidIndex(g.Nr)) { const double h = T.Geysire[g.Nr].Da(bFinale) ? GK::GeysirHoch(T.Geysire[g.Nr], t) : 0; A->SetActorHiddenInGame(h < .01); if (h >= .01) { A->SetActorScale3D(FVector(.75 + .25 * h, .75 + .25 * h, h * (1 + .05 * FMath::Sin(t * 23)))); A->SetActorRotation(g.Grund.GetRotation() * FQuat(FVector::UpVector, t * 5)); } }
		else if ((a == TEXT("fels") || a == TEXT("kreis") || a == TEXT("arm")) && T.Felsen.IsValidIndex(g.Nr))
		{
			// Der Arm schnellt hoch, der Fels fliegt im Bogen auf den Kreis, bleibt kurz liegen und zerbröselt
			const GK::FStelle& f = T.Felsen[g.Nr]; const double c = GK::FelsTakt(f, t); const bool bDa = f.Da(bFinale);
			if (a == TEXT("arm")) { const double w = !bDa ? 1.25 : c < GK::FELS_AB ? 1.25 : c < GK::FELS_AB + .16 ? 1.25 - 1.5 * (c - GK::FELS_AB) / .16 : c < 2.6 ? -.25 : FMath::Min(1.25, -.25 + 1.5 * (c - 2.6) / 1.6); A->SetActorRotation(g.Grund.GetRotation() * FQuat(FVector::ForwardVector, w)); }
			else if (a == TEXT("kreis")) { const bool bAn = bDa && c > GK::FELS_AB - .3 && c < GK::FELS_AUF + .1; A->SetActorHiddenInGame(!bAn); if (bAn) A->SetActorScale3D(FVector(1 + .12 * FMath::Sin(t * 16), 1 + .12 * FMath::Sin(t * 16), 1)); }
			else
			{
				const bool bAn = bDa && c > GK::FELS_AB + .1 && c < GK::FELS_WEG; A->SetActorHiddenInGame(!bAn); if (!bAn) continue;
				const double u = FMath::Clamp((c - GK::FELS_AB - .1) / (GK::FELS_AUF - GK::FELS_AB - .1), 0., 1.), Rest = FMath::Clamp((GK::FELS_WEG - c) / .3, 0., 1.); const int32 S = f.d < 0 ? -1 : 1; double x, y, z, r; const double sk = f.s + 12; T.Ort(sk, S * (T.Punkt(sk).hw + T.Rand + 8), x, y, z, r);
				const FVector V(x, z, y + 5), Z(f.x, f.z, f.y + 1.7); A->SetActorLocation((FMath::Lerp(V, Z, u) + FVector(0, 0, 4 * 13 * u * (1 - u))) * 100); A->SetActorRotation(FRotator(u * 340, g.Nr * 60, u * 200)); A->SetActorScale3D(FVector(FMath::Max(.05, Rest)));
			}
		}
		else if (a == TEXT("zug") && T.Zuege.IsValidIndex(g.Nr)) { const double d = GK::ZugSpitze(T.Zuege[g.Nr], t); A->SetActorHiddenInGame(!(d > -g.Lim && d - GK::ZUG_LEN < g.Lim)); A->SetActorLocation(g.Grund.TransformPosition(FVector(0, d * 100, 0))); }
		else if (a.StartsWith(TEXT("blink")) && T.Zuege.IsValidIndex(g.Nr) && F) F->SetVectorParameterValue(TEXT("Farbe"), GK::ZugWarnt(T.Zuege[g.Nr], t) && (FMath::Sin(t * 11) > 0) == (a == TEXT("blink1")) ? FLinearColor(2.5f, .03f, .01f) : FLinearColor(.05f, .001f, .001f));
		else if (a == TEXT("schranke")) A->SetActorHiddenInGame(bFinale);
	}
	for (int32 i = 0; i < Greifer.Num() && i < Karts.Num(); i++) if (AActor* A = Greifer[i].Get()) { A->SetActorHiddenInGame(!Haengt[i]); if (Haengt[i]) A->SetActorLocationAndRotation(Karts[i].GetLocation(), FRotator(0, Karts[i].Rotator().Yaw - 90, 0)); }
}

FString UBewegung::Pruefen(bool bAnfang)
{
	if (bAnfang) { for (const FWeg& w : Wege) if (AActor* A = w.Akteur.Get()) Vorher.Add(A, A->GetActorTransform()); for (const auto& a : Autos) if (AActor* A = a.Get()) Vorher.Add(A, A->GetActorTransform()); return FString(); }
	FString Still, Fehlt; int32 n = 0, Ohne = 0; TSet<FString> Schon; for (const auto& v : Vorher) if (AActor* A = v.Key.Get()) { if (!A->GetActorTransform().Equals(v.Value, .01)) n++; else { UStaticMeshComponent* C = A->FindComponentByClass<UStaticMeshComponent>(); Still += TEXT(" ") + (C && C->GetStaticMesh() ? C->GetStaticMesh()->GetName() : A->GetName()); } }
	for (TObjectIterator<UStaticMeshComponent> i; i; ++i)
	{
		if (i->GetWorld() != GetWorld() || i->IsTemplate()) continue; if (!i->GetStaticMesh()) { Ohne++; Fehlt += TEXT(" ") + i->GetName(); continue; } const bool bMenge = i->IsA<UInstancedStaticMeshComponent>();
		for (int32 m = 0; m < i->GetNumMaterials(); m++) { UMaterialInterface* M = i->GetMaterial(m); const FString N = i->GetStaticMesh()->GetName() + TEXT("/") + (M ? M->GetName() : TEXT("nichts")); if (!Schon.Contains(N) && (!M || (bMenge && M->GetMaterial() && !M->GetMaterial()->GetUsageByFlag(MATUSAGE_InstancedStaticMeshes)))) { Schon.Add(N); Fehlt += TEXT(" Material:") + N; } }
	}
	return FString::Printf(TEXT("GK Bewegt %d von %d, still:%s. Ohne Modell %d, Mängel:%s"), n, Vorher.Num(), *Still, Ohne, *Fehlt);
}
