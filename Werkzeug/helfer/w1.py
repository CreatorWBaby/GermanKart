import os
U='D:/GermanKartUnreal/'
def r(p,*L):
    s=open(U+p,encoding='utf8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
    for a,b in L:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    open(U+p,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if crlf else s)
r('Source/GermanKart/KartFigur.h',("Rest = 0, Dauer = 1, Schwere = 0; };","Rest = 0, Dauer = 1, Schwere = 0; bool Flach = false; };"),("	FWolke WF, WR;","	FWolke WF, WR, WG; UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Gischt; void ImWasser(float Dt); struct FNass { float Spritz = 0, Kiel = 0; bool War = false; }; FNass Nass[GK::KARTS]; float Tiefgang = 0; // Bugwelle, Spritzer und Kielspur aller Karts\n	"))
r('Source/GermanKart/KartFigur.cpp',('Spuren = Menge(TEXT("Spuren")','Gischt = Menge(TEXT("Gischt"), TEXT("/Engine/BasicShapes/Sphere"), TEXT("/Game/Materialien/M_Rauch")); Spuren = Menge(TEXT("Spuren")'),
("WR.Teile.SetNum(260);","WR.Teile.SetNum(260); WG.Teile.SetNum(1400);"),
("Effekte(Dt); Klang(Dt);","ImWasser(Dt); Effekte(Dt); Klang(Dt);"),
("	Zeichne(WF, Funken, Dt, false); Zeichne(WR, Rauch, Dt, true);","	Zeichne(WF, Funken, Dt, false); Zeichne(WR, Rauch, Dt, true); Zeichne(WG, Gischt, Dt, true);"),
("const FVector S = bWeich ? FVector(G) :","const FVector S = t.Flach ? FVector(G, G, .05) : bWeich ? FVector(G) :"),
("t.Schwere = S; t.Wachs = Wa; }","t.Schwere = S; t.Wachs = Wa; t.Flach = false; }"),
("	if (k.ImWasser && !k.Luft && k.v > 5) for (int32 i = Zahl(FeuerRest, 90); i--; ) { const float e = FMath::RandBool() ? 1 : -1; Teilchen(WR, Am(e * .95, .1, .6), Fahrt * .4f + R * -e * (200 + k.v * 8) + FVector(Z(80), Z(80), Zufall(180, 420)), FLinearColor(.8f, .93f, 1, .4f), 16, Zufall(.3f, .6f), 1100, 40); }\n",""),
("SetRelativeLocation(FVector(0, 0, Beben + Hub));","SetRelativeLocation(FVector(0, 0, Beben + Hub - Tiefgang));"),
("void AKartFigur::Effekte(float Dt)\n","""void AKartFigur::ImWasser(float Dt)
{
	const FRennen& R = Rennen; const double t = GetWorld()->GetTimeSeconds(); auto Z = [](float a) { return Zufall(-a, a); }; const FLinearColor Weiss(.93f, .98f, 1, .75f);
	for (int32 i = 0; i < R.K.Num() && i < KARTS; i++)
	{
		const FKart& k = i ? R.K[i] : Kart; FNass& N = Nass[i]; const FTransform T = i ? Feld->Lage(i) : GetActorTransform(); const bool Drin = k.ImWasser && !k.Luft && !k.Fest() && Strecke.Schwimmt(k.s); if (i && FVector::DistSquared(T.GetLocation(), GetActorLocation()) > FMath::Square(9000.)) { N.War = Drin; continue; }
		const FVector V = T.GetUnitAxis(EAxis::X), Q = T.GetUnitAxis(EAxis::Y), Fahrt = FVector(FMath::Sin(k.Gier), FMath::Cos(k.Gier), 0) * k.v * 100; const double Grund = (Strecke.Boden(k.s, k.d) + Strecke.Welle(k.s, k.d, t)) * 100; auto Am = [&](double x, double y, double z) { FVector O = T.TransformPosition(Innen(x, 0, z)); O.Z = Grund + y * 100; return O; };
		// Beim Eintauchen spritzt ein Kranz aus Wasser hoch
		if (Drin && !N.War) for (int32 j = 0; j < 70; j++) { const float a = j * .0898f, w = Zufall(180, 520); Teilchen(WG, Am(0, .1, .4) + FVector(FMath::Cos(a), FMath::Sin(a), 0) * 70, Fahrt * .35f + FVector(FMath::Cos(a) * w, FMath::Sin(a) * w, Zufall(300, 860)), Weiss, Zufall(10, 26), Zufall(.5f, 1), 1500, 55); }
		N.War = Drin; if (!Drin || FMath::Abs(k.v) < 3) continue; const float Tempo = FMath::Clamp(FMath::Abs((float)k.v) / 30, .2f, 1.4f), Viel = i ? .45f : 1;
		// Bugwelle vorn, Fontänen an den Rädern
		N.Spritz += Dt * 170 * Tempo * Viel; for (int32 n = FMath::Min(14, (int32)N.Spritz); n > 0; n--) { N.Spritz -= 1; const float e = FMath::RandBool() ? 1 : -1; const bool Bug = FMath::RandRange(0, 2) == 0; if (Bug) Teilchen(WG, Am(e * Zufall(.1f, .75f), .1, 1.35), Fahrt * .75f + Q * -e * Zufall(120, 380) + FVector(Z(60), Z(60), Zufall(120, 300) * Tempo), Weiss, Zufall(10, 20), Zufall(.25f, .5f), 1100, 70); else Teilchen(WG, Am(e * .95, .08, FMath::RandBool() ? .7 : -.8), Fahrt * .42f + Q * -e * (150 + 330 * Tempo) + FVector(Z(90), Z(90), Zufall(260, 640) * Tempo), Weiss, Zufall(7, 17), Zufall(.4f, .75f), 1350, 45); }
		// Kielspur: Schaumflecken auf dem Wasser, die langsam auseinanderlaufen
		N.Kiel += Dt * 46 * FMath::Min(1.f, Tempo) * (i ? .6f : 1); for (int32 n = FMath::Min(8, (int32)N.Kiel); n > 0; n--) { N.Kiel -= 1; const float e = FMath::RandBool() ? 1 : -1; Teilchen(WG, Am(e * Zufall(.3f, 1), .07, -1.1 + Z(.3f)), Q * -e * Zufall(60, 170), FLinearColor(.95f, 1, 1, .8f), Zufall(45, 80), Zufall(1.1f, 1.9f), 0, Zufall(50, 110)); WG.Teile[(WG.Naechstes + WG.Teile.Num() - 1) % WG.Teile.Num()].Flach = true; }
	}
	Tiefgang = FMath::Lerp(Tiefgang, Nass[0].War ? 26 + 4 * FMath::Sin(t * 3.1) : 0, Weich(Dt, 7)); // das Kart liegt im Wasser, nicht obenauf
}
void AKartFigur::Effekte(float Dt)
"""))
r('Source/GermanKart/Feld.h',("Rad = 0; };","Rad = 0, Tief = 0; };"))
r('Source/GermanKart/Feld.cpp',("Wippe[n]->SetRelativeLocationAndRotation(FVector(0, 0, FMath::Abs(k.v) > 1 && !k.Luft ? FMath::Abs(FMath::Sin(t * 21 + i)) * 1.6f : 0),","B.Tief = FMath::Lerp(B.Tief, k.ImWasser && !k.Luft && T.Schwimmt(k.s) ? 26 + 4 * FMath::Sin(t * 3.1 + i) : 0, Weich(Dt, 7)); Wippe[n]->SetRelativeLocationAndRotation(FVector(0, 0, (FMath::Abs(k.v) > 1 && !k.Luft ? FMath::Abs(FMath::Sin(t * 21 + i)) * 1.6f : 0) - B.Tief),"),
("c.B + .12f, .55f }","c.B + .12f, .26f }"),("(3.3 + .45 *","(3.0 + .4 *"))
# Rundenzahl je Strecke
r('Source/GermanKart/KartRechnung.h',("bool bNacht = false, bSchnee = false, bArena = false;","bool bNacht = false, bSchnee = false, bArena = false; int32 Runden = 3; /* kurze Strecken fahren mehr, lange weniger Runden */"))
r('Source/GermanKart/KartRechnung.cpp',('Pegel = Zahl(J, TEXT("pegel"), -1e6);','Pegel = Zahl(J, TEXT("pegel"), -1e6); Runden = FMath::Clamp((int32)Zahl(J, TEXT("runden"), 3), 1, 9);'))
r('Source/GermanKart/Rennen.cpp',("? 99 : RUNDEN; bEnde","? 99 : Bahn.Runden; bEnde"))
r('Source/GermanKart/Rennen.h',("KARTS = 12, RUNDEN = 3;","KARTS = 12;"),("int32 Runden = RUNDEN,","int32 Runden = 3,"))
r('Source/GermanKart/KartSpiel.cpp',('TEXT("Drei Runden gegen elf Gegner")','TEXT("Bis ins Ziel gegen elf Gegner")'))
r('Werkzeug/export/export.js',("felsen: T.felsen, geysire: T.geysire,","runden: T.def.runden ?? 3, felsen: T.felsen, geysire: T.geysire,"))
