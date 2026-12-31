#include "Schule.h"

namespace GK
{
	void FSchule::Geschafft(const TCHAR* T, bool Gut) { Satz = T; Lob = Gut ? 2.2f : 2.8f; bGut = Gut; Bestanden += Gut; Kann |= int32(Gut) << Lektion; bAn = true; }
	void FSchule::Schritt(const FRennen& R, const FFahrwerte& W, int32 Muenzen)
	{
		if (bFertig) return; const FKart& k = R.K[0]; if (Lob > 0 && (Lob -= (float)DT) <= 0) { Satz.Reset(); bGut = false; if (Warte > 0) { Warte = 0; bNochmal = true; return; } if (bAn) { bAn = false; Lektion++; Zeit = 0; Versuch = Zahl = 0; bWurf = false; MuenzenVor = Muenzen; if (Lektion == LEKTIONEN) { bFertig = true; return; } } }
		if (bAn || Warte > 0) return; if (k.Uhr > 0) Zeit += (float)DT;
		switch (Lektion)
		{
		case START:
			if (!(k.Ereignisse & E_START)) return; if ((k.Ereignisse & E_SCHUB) && k.SchubArt == V_START) { Geschafft(TEXT("Perfekt! Mit Startschub bist du sofort vorn.")); return; }
			if (++Versuch > 2) { Geschafft(TEXT("Macht nichts, das übst du im nächsten Rennen."), false); return; }
			Tipp(k.Ereignisse & E_AB ? TEXT("Zu früh, der Motor säuft ab. Warte auf die 1!") : TEXT("Zu spät. Drück schon Gas, wenn die 1 kommt!")); Warte = 1; return;
		case DRIFT_UEBEN:
			if ((k.Ereignisse & E_SCHUB) && k.SchubArt > 0 && k.SchubArt <= 3) { Geschafft(k.SchubArt == 1 ? TEXT("Klasse! Länger driften gibt orange und lila Funken.") : TEXT("Stark! Mehr Funken geben mehr Schub.")); return; }
			if (k.Drift) Zahl = 1; else if (Zahl) { Zahl = 0; if (Lob <= 0) Tipp(TEXT("Zu kurz. Halte länger, bis die Funken blau sind!")); } return;
		case MUENZEN: if (MuenzenVor < 0) MuenzenVor = Muenzen; Zahl = Muenzen - MuenzenVor; if (Zahl >= GENUG) Geschafft(TEXT("Sehr gut! Die Münzen gehören dir.")); return;
		case ITEM:
			for (const FMeldung& m : R.Meldungen) { if (m.Art == M_TREFFER && m.Nr == 1 && bWurf) { Geschafft(TEXT("Volltreffer! So holst du dir jeden Platz.")); return; } if (m.Art == M_NUTZEN && !m.Nr) { bWurf = true; Versuch++; } }
			if (bWurf && !R.G.ContainsByPredicate([](const FGeschoss& g) { return !g.Von; })) { bWurf = false; if (Versuch > 2) Geschafft(TEXT("Knapp daneben, aber du weißt jetzt, wie es geht."), false); else Tipp(TEXT("Daneben! Hol dir die nächste Geschenkbox.")); }
		}
	}
	FString FSchule::Titel() const { static const TCHAR* T[] = { TEXT("Startschub"), TEXT("Driften"), TEXT("Münzen"), TEXT("Items") }; return FString::Printf(TEXT("Lektion %d von %d: %s"), FMath::Min(Lektion, LEKTIONEN - 1) + 1, (int32)LEKTIONEN, T[FMath::Min(Lektion, LEKTIONEN - 1)]); }
	FString FSchule::Text(const FKart& k, const FFahrwerte& W, bool bPad) const
	{
		if (!Satz.IsEmpty()) return Satz;
		switch (Lektion)
		{
		case START: return k.Uhr < -HZ ? bPad ? TEXT("Drück RT erst, wenn die 1 kommt, und halt fest!") : TEXT("Drück W erst, wenn die 1 kommt, und halt fest!") : k.Uhr < 0 ? k.Vorher & GAS ? TEXT("Halten!") : TEXT("Jetzt Gas!") : TEXT("Los geht's!");
		case DRIFT_UEBEN: return k.Drift ? k.StufeJetzt(W) ? TEXT("Jetzt loslassen!") : TEXT("Gut so! Weiter halten, bis die Funken blau sind.") : bPad ? TEXT("Lenk in die Kurve und halt dabei RB fest!") : TEXT("Lenk in die Kurve und halt dabei die Leertaste fest!");
		case MUENZEN: return TEXT("Sammle fünf SPX Coins! Damit kaufst du Teile und neue Cups.");
		default: return k.Los > 0 ? TEXT("Mal sehen, was drin ist ...") : k.Item ? bPad ? TEXT("Eine Wurfbrezel! Ziel auf mich und drück X!") : TEXT("Eine Wurfbrezel! Ziel auf mich und drück E!") : bWurf ? TEXT("Die Brezel fliegt ...") : TEXT("Fahr durch eine der leuchtenden Geschenkboxen!");
		}
	}
	float FSchule::Anteil(const FKart& k, const FFahrwerte& W) const { return !Satz.IsEmpty() ? -1 : Lektion == DRIFT_UEBEN ? (float)FMath::Clamp(k.Ladung / W.Stufe[0], 0., 1.) : Lektion == MUENZEN ? FMath::Clamp(Zahl / (float)GENUG, 0.f, 1.f) : -1; }
}
