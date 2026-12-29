import os
exec(open(os.environ['TEMP']+'/w1.py',encoding='utf8').read().split("r('Source/GermanKart/KartFigur.h'")[0])
S='Source/GermanKart/'
r(S+'KartRechnung.h',
 ('hw = 0, tx = 0, tz = 1, k = 0; };','hw = 0, tx = 0, tz = 1, k = 0, q = 0; }; // q: Querneigung, rechts höher ist positiv'),
 ('TArray<double> X, Y, Z, Hw, Tx, Tz, K;','TArray<double> X, Y, Z, Hw, Tx, Tz, K, Quer;'),
 ('Felsen, Geysire, Muenzen;','Felsen, Geysire, Inseln, Muenzen;'),
 ('double Boden(double s, double d) const;','double Boden(double s, double d) const; double Hang(const FPunkt& p, double d) const { return p.q * FMath::Clamp(d, -p.hw - Rand - 1, p.hw + Rand + 1); } // Inseln: runde Verkehrsinseln, an denen man links oder rechts vorbeifährt'))
r(S+'KartRechnung.cpp',
 ('Reihe(TEXT("k"), K);','Reihe(TEXT("k"), K); Quer.Reset(); if (J->HasField(TEXT("q"))) Reihe(TEXT("q"), Quer); if (Quer.Num() != N) Quer.Init(0, N);'),
 ('Stellen(TEXT("geysire"), Geysire);','Stellen(TEXT("geysire"), Geysire); Stellen(TEXT("inseln"), Inseln);'),
 ('p.k = K[i]; return p;','p.k = K[i]; p.q = Quer[i] + (Quer[j] - Quer[i]) * f; return p;'),
 ('x = p.x - p.tz * d; y = p.y; z = p.z + p.tx * d;','x = p.x - p.tz * d; y = p.y + Hang(p, d); z = p.z + p.tx * d;'),
 ('double FStrecke::Boden(double s, double d) const { double h = Punkt(s).y;','double FStrecke::Boden(double s, double d) const { const FPunkt p = Punkt(s); double h = p.y + Hang(p, d);'),
 ('for (const FStelle& o : Haemmer) Sperre(o.s - 20, o.s + 20);','for (const FStelle& o : Haemmer) Sperre(o.s - 20, o.s + 20); for (const FStelle& o : Inseln) Sperre(o.s - o.r - 45, o.s + o.r + 45);'),
 ('for (const FStelle& r : Kisten) Frei &= Ab(q.s, r.s) > 6;','for (const FStelle& r : Kisten) Frei &= Ab(q.s, r.s) > 6; for (const FStelle& r : Inseln) Frei &= FMath::Square(q.s - r.s) + FMath::Square(q.d - r.d) > FMath::Square(r.r + 2.5);'),
 ('for (const FStelle& o : T.Hindernisse) if (Nah(o.s, 4) && k.y - o.y < 2) Stossen(k, o.x, o.z, o.r + KartR, 9);',
  '''for (const FStelle& o : T.Hindernisse) if (Nah(o.s, 4) && k.y - o.y < 2) Stossen(k, o.x, o.z, o.r + KartR, 9);
		// Verkehrsinsel: wie eine Leitplanke, man rutscht außen entlang
		for (const FStelle& o : T.Inseln) if (Nah(o.s, o.r + 6))
		{
			const double dx = k.x - o.x, dz = k.z - o.z, l = FMath::Sqrt(dx * dx + dz * dz), R = o.r + KartR; if (l >= R || l < 1e-6) continue; const double nx = dx / l, nz = dz / l, fx = FMath::Sin(k.Gier), fz = FMath::Cos(k.Gier), Hieb = -(fx * nx + fz * nz) * (k.v < 0 ? -1 : 1);
			k.x += nx * (R - l); k.z += nz * (R - l); if (Hieb <= 0) continue; if (Hieb * FMath::Abs(k.v) > 25) Schleudern(k, .8); k.v *= 1 - Kl(Hieb * .4, .008, .4); double a = FMath::Atan2(-nz, nx); if (FMath::Sin(a) * fx + FMath::Cos(a) * fz < 0) a += PI; k.Gier += Winkel(a - k.Gier) * .12;
			if (Hieb > .35) { k.kx = nx * 6; k.kz = nz * 6; k.Ereignisse |= E_WAND; }
		}'''),
 ('if (!k.Drift) vmax *= 1 - .07 * FMath::Abs(k.Lenk);','if (!k.Drift && FMath::Abs(Hier.q) < .1) vmax *= 1 - .07 * FMath::Abs(k.Lenk); if (!k.Luft) vmax *= 1 + .16 * FMath::Min(.4, FMath::Abs(Hier.q)); // Steilkurven tragen: kein Tempoverlust beim Lenken'),
 ('if (q < 45) Seite = o.d > 0 ? -4 : 4; } double x','if (q < 45) Seite = o.d > 0 ? -4 : 4; } for (const FStelle& o : T.Inseln) { const double q = Mod(o.s - k.s + o.r, T.Laenge); if (q < 60 + o.r) Seite = o.d + (k.d < o.d ? -1 : 1) * (o.r + 6); } double x') if False else ('const double Vor = 7 + k.v * .42; double Seite = 0;','const double Vor = 7 + k.v * .42; double Seite = 0; for (const FStelle& o : T.Inseln) if (Mod(o.s - k.s + o.r, T.Laenge) < 60 + o.r) Seite = o.d + (k.d < o.d ? -1 : 1) * (o.r + 6);'))
r(S+'Rennen.cpp',
 ('for (const FStelle& o : T->Hindernisse) Meide(o.s, o.d, 4.2, 38);','for (const FStelle& o : T->Hindernisse) Meide(o.s, o.d, 4.2, 38); for (const FStelle& o : T->Inseln) { const double q = Rel(o.s, k); if (q > -o.r - 2 && q < o.r + 60) { const double e = (q < o.r + 25 ? k.d : A.Spur + (i % 2 ? .1 : -.1)) < o.d ? -1 : 1; Spur = e > 0 ? FMath::Max(Spur, o.d + o.r + 3.2) : FMath::Min(Spur, o.d - o.r - 3.2); } }'))
for f,a in ((S+'KartFigur.cpp','Strecke.'),):
    r(f,(': (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor), Weich(Dt, 12));',': (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor + FMath::Atan(S.q) * FMath::Sin(FMath::Atan2(S.tx, S.tz) - g)), Weich(Dt, 12)); Kippen = FMath::Lerp(Kippen, (float)FMath::RadiansToDegrees(-FMath::Atan(S.q) * Vor), Weich(Dt, 10));'),
     ('FRotator(Neigung, 90 - FMath::RadiansToDegrees(g - q), 0)); Wurzel->SetVisibility(true);','FRotator(Neigung, 90 - FMath::RadiansToDegrees(g - q), Kippen)); Wurzel->SetVisibility(true);'))
r(S+'Feld.cpp',(': (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor), Weich(Dt, 12));',': (float)FMath::RadiansToDegrees(FMath::Atan2(h1 - h0, 1.4) * Vor + FMath::Atan(S.q) * FMath::Sin(FMath::Atan2(S.tx, S.tz) - g)), Weich(Dt, 12)); B.Kippen = FMath::Lerp(B.Kippen, (float)FMath::RadiansToDegrees(-FMath::Atan(S.q) * Vor), Weich(Dt, 10));'),
 ('FRotator(B.Neigung, 90 - FMath::RadiansToDegrees(g - q), 0)','FRotator(B.Neigung, 90 - FMath::RadiansToDegrees(g - q), B.Kippen)'))
