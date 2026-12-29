# SpazzerX (Unreal-Version, intern GermanKart)

Kart-Racer für den PC mit Strecken in ganz Deutschland. Dieser Zweig enthält die neue Fassung mit Unreal Engine 5.9. Das bisherige Spiel liegt im Zweig `main`.

**Stand 0.6.0 (Early Access):** Achtzehn Strecken in sechs Cups (Hamburg, Berlin, Bayern, Nordrhein-Westfalen, Baden-Württemberg, Hessen) und der Kirmesplatz als Arena. 24 Fahrer, 36 Fahrzeuge, neun Reifen, sechs Lacke, zwölf Items. Fahrzeuge und Reifen haben Stärken und Schwächen auf Straße, Gras, Wasser und Eis. Die übrigen Bundesländer folgen als Updates.

| | |
|---|---|
| Serien | Länder-Cup, Deutschland-Tour (nächstes Land selbst wählen), Grand-World-Cup, jeweils mit Siegerehrung |
| Einzeln | Rennen, K.-o.-Rennen mit Kehrmaschine, Team-Rennen, Arena-Kampf um Lebkuchenherzen, Zeitrennen mit eigenem Geist |
| Mit Freunden | Räume mit vier Buchstaben. Im Heimnetz ohne Einrichtung, übers Internet mit der Adresse des Gastgebers und weitergeleitetem UDP-Port 7787 |
| Achievements | 44 Stück im Hauptmenü. Der Stand liegt auch in `%APPDATA%\W-BABY\Achievements\germankart.json`, dort liest ihn der Launcher |

## Projekt holen

Die großen Dateien liegen in Git LFS. Ein ZIP-Download von GitHub reicht deshalb nicht unbedingt, besser klonen:

    git lfs install
    git clone -b unreal https://github.com/CreatorWBaby/GermanKart.git GermanKartUnreal

## Bauen

Nötig sind Unreal Engine 5.9 und Visual Studio mit C++ (MSVC 14.50.35717, Windows SDK 26100). MSVC ab 14.51 unterstützt Unreal 5.9 nicht, deshalb ist die Version in `Source/*.Target.cs` fest eingestellt.

    powershell -ExecutionPolicy Bypass -File Werkzeug\unreal\packen.ps1

Danach startet ein Doppelklick auf `Fertig\Windows\SpazzerX.exe` das Spiel. Liegt Unreal nicht unter `%USERPROFILE%\Epic Games\UE_5.9`, vorher die Umgebungsvariable `UE_ORDNER` auf den Unreal-Ordner setzen.

## Steuerung

WASD oder Pfeiltasten: fahren. Leertaste in der Kurve halten: driften, loslassen gibt Schub. E, linke Umschalttaste oder linke Maustaste: Item benutzen (dabei bremsen wirft nach hinten). R: zurück auf die Strecke. Q: nach hinten schauen. Esc: Menü.

## Ordner

| Ordner | Inhalt |
|---|---|
| `Source` | Spielcode. `KartRechnung` und `Rennen` rechnen Fahrphysik und Regeln ohne Grafik, `Online` die Räume, `Erfolge` die Achievements |
| `Content` | Fertige Unreal-Inhalte |
| `Import` | Aus dem bisherigen Spiel exportierte Netze, Bilder und Klänge. Die großen Strecken-Dateien fehlen hier, `Werkzeug/export` erzeugt sie neu |
| `Werkzeug/export` | Holt Strecke, Karts und Items aus dem bisherigen Spiel. `menschen.js` formt die Zuschauer |
| `Werkzeug/unreal` | Import, Aufbau der Karte, Testfahrten, Verpacken |

`GermanKart.uproject` ist das Spiel. `Inhalt.uproject` hat dieselben Inhalte ohne C++ und dient nur dem Import.

## Prüfen

`Werkzeug/unreal/fahrt.ps1` fährt eine Strecke selbst ab und macht Bilder, `start.ps1 -Schalter -GKMenue` klickt durch alle Menüs, `netztest.ps1` lässt zwei Spiele online gegeneinander fahren.

## Lizenzen

Figuren, Karts, Strecken, Melodien und Geräusche sind eigene Arbeit. Die Schrift Titan One steht unter der SIL Open Font License, die Musik ist mit den Instrumenten aus MuseScore General eingespielt. Die Texte liegen in `Lizenzen`.

## Verschlüsselung

`packen.ps1` verschlüsselt die Spieldateien. Der Schlüssel liegt nicht im Repo, sondern in `GermanKart-Schluessel` neben dem Projektordner (oder dort, wohin `GK_SCHLUESSEL` zeigt). Fehlt er, erzeugt das Skript einen neuen.

## Verkehr, Fahnen und Schilder

`Werkzeug/verkehr/autos.py` und `rand.py` bauen Fahrzeuge, Fahnen und Kurventafeln, `verkehr_bauen.py` und `rand_bauen.py` holen sie ins Spiel. `Werkzeug/schilder/schilder.ps1` beschriftet die Schilder nach `texte.txt`, `schilder_holen.py` holt sie ins Spiel.

## Spielname

Der angezeigte Name steht an einer Stelle: `ProjectDisplayedTitle` in `Config/DefaultGame.ini`. Menü, EXE, ZIP und (nach `schilder.ps1` und `schilder_holen.py`) die Startbögen übernehmen ihn. Von Hand zu ändern bleiben nur `RELEASE.md` und `Lizenzen/URHEBERRECHT.txt`. Der interne Name GermanKart bleibt immer, sonst gingen Spielstände verloren.
