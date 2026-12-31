// Lebendige Fahrer in der Werkstatt: erst ein Winken, dann der eigene Move jedes Fahrers.
// Dafür gibt es den Körper ohne Arme und die Arme in Teilen (Werkzeug/export/export.js, fuhrpark). Im Rennen bleibt die ganze Figur.
#include "KartFigur.h"
#include "Fuhrpark.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"

struct FGestenArm { bool bAn = false, bOffen = false; FVector Ober = FVector(.3, -.7, .6), Unter = FVector(-.2, .2, 1); };
// Haltung: je Arm Oberarm und Unterarm als Richtung (nach außen, oben, vorn), dazu Kopf und Oberkörper
struct FGestenHaltung { FGestenArm L, R; FRotator Kopf = FRotator::ZeroRotator; float Neig = 0, Kipp = 0, Dreh = 0, Hoch = 0; };

namespace
{
	using FArm = FGestenArm;
	FVector Innen(double x, double y, double z) { return FVector(z * 100, -x * 100, y * 100); } // Figur: x links, y oben, z vorn
	// Brustweite je Fahrer, wie in berufe.js: davon hängt ab, wo Schulter und Ellbogen sitzen
	const float BRUST[24] = { 1.08f, .9f, 1.06f, .94f, 1.14f, .96f, 1.14f, .96f, .98f, 1.06f, 1.1f, .94f, .98f, 1.16f, .96f, 1.14f, .92f, 1.12f, .94f, 1.06f, 1.08f, 1.02f, .94f, 1.02f };
	struct FGelenke { FVector Schulter, Ellbogen, Hand; };
	FGelenke Gelenke(int32 Fahrer, int32 Arm) // Arm 0 = links (x > 0), 1 = rechts
	{
		const double s = Arm ? -1 : 1, w = BRUST[Fahrer % 24]; const FVector S(s * .235 * w, 1.165, -.1), E(s * (.355 + .02 * w), .965, .075), W(s * .285, 1.05, .405);
		return { FMath::Lerp(S, E, .2), E, W };
	}
	FVector Richtung(const FVector& v) { return Innen(v.X, v.Y, v.Z).GetSafeNormal(); }
	using FHaltung = FGestenHaltung;
	void Setze(FArm& a, const FVector& Ober, const FVector& Unter, bool bOffen = false) { a.bAn = true; a.Ober = Ober; a.Unter = Unter; a.bOffen = bOffen; }
	float Welle(float t, float f) { return FMath::Sin(t * f); }

	const float AUFSTEHEN = .2f; // für die Geste richtet sich der Fahrer im Sitz auf, damit man die Arme über dem Lenkrad sieht
	// Gewinkt wird mit dem rechten Arm, der andere bleibt am Lenkrad
	void Winken(FHaltung& h, float t)
	{
		Setze(h.R, FVector(.95, .5, .25), FVector(.15 + .7 * Welle(t, 11), 1, .2), true); h.Kopf = FRotator(3, 0, -7); h.Kipp = -3;
	}
	// Die 24 eigenen Moves, t läuft von 0 bis etwa 2,2 Sekunden
	void Move(FHaltung& h, int32 Fahrer, float t)
	{
		const float s = Welle(t, 9), c = FMath::Cos(t * 9), l = Welle(t, 4.5f), u = FMath::Clamp(t / 2.2f, 0.f, 1.f); const bool bHalb = t > 1.1f;
		auto Beide = [&](const FVector& O, const FVector& U, bool bOffen = false) { Setze(h.L, O, U, bOffen); Setze(h.R, O, U, bOffen); };
		switch (Fahrer)
		{
		case 0: Setze(h.L, FVector(.35, -.6, .6), FVector(-.45, .1 + .45 * s, .8)); Setze(h.R, FVector(.35, -.6, .6), FVector(-.45, .1 - .45 * s, .8)); h.Neig = 9 + 3 * s; h.Kopf = FRotator(-8, 0, 0); break; // Bäcker knetet Teig
		case 1: Setze(h.R, FVector(.8, .15, .35), FVector(-.75, .65, .1), true); Setze(h.L, FVector(.9, -.35, 0), FVector(.6, -.4, .2), true); h.Neig = 16 * FMath::Sin(u * PI); h.Kopf = FRotator(-14 * FMath::Sin(u * PI), 0, 0); break; // Schornsteinfegerin: Verbeugung mit Griff zum Zylinder
		case 2: { const float k = Welle(t, 6.5f); Beide(FVector(.2, .35 + .55 * k, .75), FVector(-.55, .35 + .75 * k, .55 - .2 * k)); h.Neig = 8 - 9 * k; break; } // Bergmann schwingt die Spitzhacke
		case 3: { const float k = FMath::Sin(FMath::Min(1.f, u * 1.4f) * PI); Beide(FVector(.5, .1 + .5 * k, .7), FVector(-.1, .2 + .7 * k, .8), true); h.Dreh = 22 * Welle(t, 3); h.Neig = -6 * k; break; } // Fischerin wirft das Netz aus
		case 4: Setze(h.R, FVector(.95, .1, .2), FVector(-.8, .58, .05), true); h.Neig = -6; h.Kopf = FRotator(8, 0, 0); h.Hoch = u < .25f ? .05f * FMath::Sin(u * 4 * PI) : 0; break; // Feuerwehrmann salutiert
		case 5: if (!bHalb) Setze(h.R, FVector(.25, -.15, .95), FVector(0, .9, .45), true); else Setze(h.R, FVector(.3, .15, .95), FVector(0, .12, 1)); h.Kopf = FRotator(0, bHalb ? 6 : -6, 0); break; // Polizistin: Halt, und dann: du!
		case 6: Beide(FVector(1, .12, .05), FVector(-.25 - .2 * FMath::Max(0.f, s), 1, .1)); h.Neig = -7; h.Kopf = FRotator(6, 14 * l, 0); break; // Maurer zeigt die Muskeln
		case 7: Setze(h.R, FVector(.55, .6, .45), FVector(-.15, 1, .1 + (bHalb ? -.5 : .2) * FMath::Abs(l))); Setze(h.L, FVector(.7, -.5, .3), FVector(-.8, -.2, .5)); h.Kopf = FRotator(bHalb ? 16 : 0, 0, 5 * l); h.Neig = bHalb ? -8 : 0; break; // Brauerin: Prost!
		case 8: if (t < 1.1f) { Setze(h.L, FVector(.3, -.55, .7), FVector(-.35, .06 * s, 1), true); Setze(h.R, FVector(.3, -.55, .7), FVector(-.35, -.06 * s, 1), true); h.Kopf = FRotator(-10, 0, 0); } else { Beide(FVector(.6, .75, .2), FVector(.2, 1, .1), true); h.Hoch = .12f * FMath::Abs(Welle(t - 1.1f, 8)); } break; // IT-ler tippt und jubelt
		case 9: Beide(FVector(.45, -.1, .7), FVector(-.5, .15, .7)); h.L.Ober.X = .45 + .45 * l; h.R.Ober.X = .45 - .45 * l; h.Dreh = 30 * l; h.Kipp = 5 * l; break; // Bauer mäht mit der Sense
		case 10: { const float k = FMath::Abs(Welle(t, 8)); Setze(h.R, FVector(.45, .2, .65), FVector(-.25, -.15 + 1.1 * k, .8 - .35 * k)); Setze(h.L, FVector(.3, -.6, .6), FVector(-.6, .1, .7)); h.Neig = 8 - 4 * k; h.Kopf = FRotator(-9, -8, 0); break; } // Tischler hämmert
		case 11: Setze(h.R, FVector(.45, -.55, .45), FVector(-.95, .35 + .12 * FMath::Max(0.f, Welle(t, 13)), .25), true); Setze(h.L, FVector(.6, -.2, .6), FVector(.1, .85, .5), true); h.Kopf = FRotator(0, 0, 9 * l); break; // Ärztin: Herzklopfen
		case 12: { const float k = FMath::Clamp((t - .5f) * 2.2f, 0.f, 1.f); Beide(FVector(.45, FMath::Lerp(-.2, .85, k), .6), FVector(-.3, FMath::Lerp(.3, 1., k), FMath::Lerp(.9, .25, k)), k > .7f); h.Neig = FMath::Lerp(10.f, -10.f, k); h.Hoch = .1f * FMath::Sin(k * PI); break; } // Postbotin wirft das Paket
		case 13: Setze(h.L, FVector(.55, -.65, .35), FVector(-.95, -.15 + .2 * s, .45)); Setze(h.R, FVector(.55, -.65, .35), FVector(-.95, -.15 - .2 * s, .45)); h.Hoch = .06f * FMath::Abs(s); h.Kopf = FRotator(10, 0, 8 * l); break; // Metzger lacht und klopft den Bauch
		case 14: Setze(h.R, FVector(.5, -.1, .85), FVector(-.1, .15 - .6 * FMath::Sin(u * PI), .9)); Setze(h.L, FVector(.75, -.55, .2), FVector(-.85, .1, .4)); h.Kipp = -10 * FMath::Sin(u * PI); h.Dreh = 20 * l; h.Kopf = FRotator(-6, 10 * l, 0); break; // Gärtnerin gießt
		case 15: Setze(h.L, FVector(.55, -.35, .6), FVector(-.2, .1 + .7 * FMath::Max(0.f, s), .8)); Setze(h.R, FVector(.55, -.35, .6), FVector(-.2, .1 + .7 * FMath::Max(0.f, -s), .8)); h.Dreh = 10 * l; h.Kopf = FRotator(6 * FMath::Abs(s), 0, 0); h.Hoch = .03f * FMath::Abs(s); break; // Müllwerker trommelt auf der Tonne
		case 16: Setze(h.R, FVector(.75, .45, .15), FVector(-.55, .75, -.25 - .3 * FMath::Sin(u * PI)), true); Setze(h.L, FVector(.8, -.55, .1), FVector(-.75, -.2, .35), true); h.Kopf = FRotator(10, 24 * Welle(t, 5), 14 * Welle(t, 5)); h.Kipp = 6 * Welle(t, 5); break; // Friseurin wirft die Locken
		case 17: Setze(h.R, FVector(.85, .2, .45), FVector(-.85, .5, .2), true); h.Dreh = 34 * Welle(t, 2.9f); h.Neig = 7; h.Kopf = FRotator(0, 16 * Welle(t, 2.9f), 0); break; // Kapitän hält Ausschau
		case 18: Beide(FVector(1, .1 + .35 * Welle(t, 22), -.05), FVector(.8, .1 + .5 * Welle(t, 22), 0), true); h.Hoch = .14f * FMath::Sin(u * PI) + .02f * s; h.Kopf = FRotator(0, 0, 10 * l); break; // Imkerin summt wie eine Biene
		case 19: { const float k = Welle(t, 5.5f); Beide(FVector(.3, .15 + .4 * k, .8), FVector(-.5, .25 + .55 * k, .7)); h.L.Ober.X = .3 + .6 * k; h.R.Ober.X = .3 - .6 * k; h.Dreh = 34 * k; h.Neig = 6; break; } // Förster schlägt mit der Axt
		case 20: Beide(FVector(.95, .25 * l, 0), FVector(1, .35 * Welle(t - .25f, 4.5f), .1), true); h.Hoch = .26f * FMath::Sin(u * PI); h.Kipp = 9 * l; h.Neig = -5; break; // Astronautin schwebt
		case 21: Setze(h.R, FVector(.4, -.1, .9), FVector(.5 * c, .45 * s + .2, .75)); Setze(h.L, FVector(.6, -.4, .5), FVector(-.5, .4, .7)); h.Neig = 8; h.Kopf = FRotator(-7, -10, 4 * s); break; // Mechanikerin kurbelt mit dem Schlüssel
		case 22: Setze(h.R, FVector(.55, .35, .7), FVector(.6 * Welle(t, 6), .45 + .35 * Welle(t, 12), .7), true); Setze(h.L, FVector(.55, -.45, .6), FVector(-.45, .15, .85), true); h.Kopf = FRotator(4, 0, 12 * Welle(t, 3)); break; // Malerin malt in die Luft
		default: { const float k = FMath::Max(0.f, Welle(t, 7.5f)); Setze(h.R, FVector(.6, .7 - .55 * k, .25), FVector(-.3, .9 - .5 * k, .25)); h.Neig = 5 * k; h.Hoch = .04f * k; h.Kopf = FRotator(6, 0, 0); break; } // Lokführer zieht die Pfeife
		}
	}
	float Rampe(float t, float Von, float Bis) { return FMath::SmoothStep(0.f, 1.f, FMath::Min((t - Von) / .22f, (Bis - t) / .26f)); }
}

void AKartFigur::GestenBauen()
{
	auto Punkt = [&](const FString& N, USceneComponent* An) { USceneComponent* c = CreateDefaultSubobject<USceneComponent>(*N); c->SetupAttachment(An); return c; };
	auto Netz = [&](const FString& N, USceneComponent* An) { UStaticMeshComponent* c = CreateDefaultSubobject<UStaticMeshComponent>(*N); c->SetupAttachment(An); c->SetRelativeRotation(FRotator(0, -90, 0)); c->SetCollisionEnabled(ECollisionEnabled::NoCollision); c->SetVisibility(false); c->SetReceivesDecals(false); Gesten.Add(c); return c; };
	Netz(TEXT("Rumpf"), Mann);
	for (int32 a = 0; a < 2; a++)
	{
		const FString n = a ? TEXT("R") : TEXT("L"); USceneComponent* S = Punkt(TEXT("Schulter") + n, Mann); USceneComponent* E = Punkt(TEXT("Ellbogen") + n, S); Schultern.Add(S); Ellbogen.Add(E);
		Netz(TEXT("Oberarm") + n, S); Netz(TEXT("Unterarm") + n, E); Netz(TEXT("Griff") + n, E); Netz(TEXT("Winkhand") + n, E);
	}
}

// Die Arme des gewählten Fahrers laden, in seiner Farbe und mit seinem Lack
void AKartFigur::GestenKleiden()
{
	const GK::FStarter& Ich = GK::Ablauf().Ich; const int32 F = Ich.Fahrer; if (Gesten.Num() < 9) return;
	static const TCHAR* TEILE[4] = { TEXT("Oberarm"), TEXT("Unterarm"), TEXT("Griff"), TEXT("Hand") };
	const uint32 h = GK::AlleFahrer()[F].Farbe; const FLinearColor Farbe = FLinearColor::FromSRGBColor(FColor(h >> 16 & 255, h >> 8 & 255, h & 255));
	for (int32 i = 0; i < 9; i++)
	{
		const FString Name = i == 0 ? FString::Printf(TEXT("Rumpf%d"), F) : FString::Printf(TEXT("%s%s%d"), TEILE[(i - 1) % 4], i > 4 ? TEXT("R") : TEXT("L"), F);
		Gesten[i]->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, *(TEXT("/Game/Fuhrpark/Fuhrpark_") + Name))); Gesten[i]->SetCustomPrimitiveDataVector4(0, FVector4(Farbe.R, Farbe.G, Farbe.B, 1)); Gesten[i]->SetCustomPrimitiveDataFloat(4, Ich.Lack);
	}
	for (int32 a = 0; a < 2; a++)
	{
		const FGelenke G = Gelenke(F, a); const FVector S = Innen(G.Schulter.X, G.Schulter.Y, G.Schulter.Z), E = Innen(G.Ellbogen.X, G.Ellbogen.Y, G.Ellbogen.Z);
		Schultern[a]->SetRelativeLocation(S); Ellbogen[a]->SetRelativeLocation(E - S); Gesten[1 + a * 4]->SetRelativeLocation(-S); for (int32 j = 2; j <= 4; j++) Gesten[j + a * 4]->SetRelativeLocation(-E);
	}
	if (GestenFahrer != F) { GestenFahrer = F; GestenZeit = 0; }
}

// Jedes Bild in der Werkstatt, nach der Grundstellung. Netze[2] ist die ganze Figur
void AKartFigur::GestenZeigen()
{
	const int32 F = GK::Ablauf().Ich.Fahrer; if (Gesten.Num() < 9 || !Gesten[0]->GetStaticMesh()) return;
	const float t = FMath::Fmod(GestenZeit, GESTEN_RUNDE), W = Rampe(t, .2f, 1.95f), M = Rampe(t, 2.0f, 4.6f);
	FHaltung h; if (W > 0) Winken(h, t - .2f); else if (M > 0) Move(h, F, t - 2.0f); const float g = FMath::Max(W, M);
	GestenStellen(h, g, AUFSTEHEN);
}

void AKartFigur::GestenStellen(const FGestenHaltung& h, float g, float Auf)
{
	const int32 F = GK::Ablauf().Ich.Fahrer; if (Gesten.Num() < 9 || !Gesten[0]->GetStaticMesh()) return;
	const bool bAn = g > .001f; Netze[2]->SetVisibility(!bAn); Gesten[0]->SetVisibility(bAn);
	for (int32 a = 0; a < 2; a++)
	{
		const FArm& A = a ? h.R : h.L; const double s = a ? -1 : 1; const FGelenke G = Gelenke(F, a);
		const FVector Ober = Richtung(G.Ellbogen - G.Schulter), Unter = Richtung(G.Hand - G.Ellbogen);
		FQuat Q1 = FQuat::Identity, Q2 = FQuat::Identity;
		if (bAn && A.bAn)
		{
			Q1 = FQuat::FindBetweenNormals(Ober, Richtung(FVector(s * A.Ober.X, A.Ober.Y, A.Ober.Z))); const FQuat Voll = FQuat::FindBetweenNormals(Unter, Q1.UnrotateVector(Richtung(FVector(s * A.Unter.X, A.Unter.Y, A.Unter.Z))));
			Q1 = FQuat::Slerp(FQuat::Identity, Q1, g); Q2 = FQuat::Slerp(FQuat::Identity, Voll, g);
		}
		Schultern[a]->SetRelativeRotation(Q1); Ellbogen[a]->SetRelativeRotation(Q2);
		const bool bOffen = bAn && A.bAn && A.bOffen && g > .5f; Gesten[1 + a * 4]->SetVisibility(bAn); Gesten[2 + a * 4]->SetVisibility(bAn); Gesten[3 + a * 4]->SetVisibility(bAn && !bOffen); Gesten[4 + a * 4]->SetVisibility(bOffen);
	}
	// Oberkörper beugt sich aus der Hüfte, der Kopf schaut mit
	const FVector Huefte = Innen(0, .75, -.08), Sitz = Innen(0, .02, -.12); const FQuat Q = FRotator(-h.Neig * g, h.Dreh * g, h.Kipp * g).Quaternion();
	Mann->SetRelativeRotation(Q); Mann->SetRelativeLocation(Sitz + Huefte - Q.RotateVector(Huefte) + FVector(0, 0, (h.Hoch + Auf) * g * 100));
	if (bAn) Hals->SetRelativeRotation(FRotator(h.Kopf.Pitch * g, h.Kopf.Yaw * g, h.Kopf.Roll * g));
}

// Im Rennen: der eigene Fahrer reagiert auf das, was passiert. Art: 1 Jubel (überholt, Treffer gelandet), 2 Ärger (überholt worden), 3 Item bekommen, 4 Item werfen, 5 getroffen, 6 im Ziel vorn dabei
void AKartFigur::Reagiere(int32 Art)
{
	static const float DAUER[7] = { 0, 1.3f, 1.2f, .9f, .6f, 1.2f, 3.5f };
	if (Reakt > 0 && Art != 5 && Art != 6 && (Reakt >= 5 || ReaktT < .4f)) return; Reakt = Art; ReaktT = 0; ReaktDauer = DAUER[Art];
}

void AKartFigur::GestenRennen(float Dt)
{
	const GK::FKart& k = Kart; const bool Laeuft = k.Uhr > 4 * GK::HZ;
	if (k.Uhr < 0) { Reakt = 0; RPlatz = k.Platz; }
	if (Laeuft && !(k.Fertig > 0) && k.Platz != RPlatz) { RPlatzZeit += Dt; if (RPlatzZeit > .35f) { Reagiere(k.Platz < RPlatz ? 1 : 2); RPlatz = k.Platz; RPlatzZeit = 0; } } else RPlatzZeit = 0;
	if (k.Item && !RItem) Reagiere(3); RItem = k.Item;
	if ((k.Dreher > 0 || k.Platt > 0) && !bGetroffen) Reagiere(5); bGetroffen = k.Dreher > 0 || k.Platt > 0;
	if (k.Fertig > 0 && !bImZiel && k.Platz <= 3) Reagiere(6); bImZiel = k.Fertig > 0;
	if (!Reakt) return; ReaktT += Dt; if (ReaktT >= ReaktDauer || k.Rakete > 0 || k.Raus > 0) { Reakt = 0; GestenAus(); return; }
	const float t = ReaktT, g = Rampe(t, 0, ReaktDauer); FHaltung h; h.Kopf = Hals->GetRelativeRotation();
	switch (Reakt)
	{
	case 1: Setze(h.R, FVector(.75, .75, .1), FVector(.1, 1, .15 + .45 * Welle(t, 16))); h.Hoch = .07f * FMath::Abs(Welle(t, 11)); h.Kopf = FRotator(8, 0, 6 * Welle(t, 8)); break;
	case 2: Setze(h.L, FVector(.85, .35, .2), FVector(.25 * Welle(t, 19), 1, .25)); h.Kopf = FRotator(-4, 28 * Welle(t, 13), 0); h.Neig = 6; break;
	case 3: Setze(h.R, FVector(.55, .1, .55), FVector(-.1, .9 - .7 * FMath::Max(0.f, Welle(t, 8)), .5)); h.Kopf = FRotator(6, -10, 0); break;
	case 4: { const float u = FMath::Min(1.f, t * 2.6f); Setze(h.R, FVector(.55, .65 - .8 * u, -.5 + 1.4 * u), FVector(.05, 1 - .8 * u, -.3 + 1.3 * u), true); h.Dreh = 18 - 36 * u; break; }
	case 5: Setze(h.L, FVector(.8, .4 + .45 * Welle(t, 17), .1), FVector(.4, .8, .6 * Welle(t, 21)), true); Setze(h.R, FVector(.8, .4 - .45 * Welle(t, 17), .1), FVector(.4, .8, -.6 * Welle(t, 21)), true); h.Kopf = FRotator(12 * Welle(t, 14), 30 * Welle(t, 9), 14 * Welle(t, 11)); break;
	default: Setze(h.L, FVector(.6, .8, .15), FVector(.15 + .3 * Welle(t, 12), 1, .1), true); Setze(h.R, FVector(.6, .8, .15), FVector(.15 - .3 * Welle(t, 12), 1, .1), true); h.Hoch = .1f * FMath::Abs(Welle(t, 7)); h.Kopf = FRotator(12, 0, 0); break;
	}
	GestenStellen(h, g, .14f);
}

void AKartFigur::GestenAus()
{
	for (UStaticMeshComponent* c : Gesten) c->SetVisibility(false); if (Netze.Num() > 2) Netze[2]->SetVisibility(true);
	Mann->SetRelativeLocation(Innen(0, .02, -.12)); Mann->SetRelativeRotation(FRotator::ZeroRotator);
}
