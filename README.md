# GermanKart (Unreal-Version)

Kart-Racer für den PC mit Strecken in ganz Deutschland. Dieser Zweig enthält die neue Fassung mit Unreal Engine 5.9. Das bisherige Spiel liegt im Zweig `main`.

**Stand:** Zwölf Strecken in vier Cups (Hamburg, Berlin, Bayern, Nordrhein-Westfalen), als Cup mit Punkten oder als Einzelrennen gegen elf Gegner mit acht Items. Fahrerwahl, weitere Rennarten, Online-Räume und die übrigen Bundesländer folgen.

## Projekt holen

Die großen Dateien liegen in Git LFS. Ein ZIP-Download von GitHub reicht deshalb nicht unbedingt, besser klonen:

    git lfs install
    git clone -b unreal https://github.com/CreatorWBaby/GermanKart.git GermanKartUnreal

## Bauen

Nötig sind Unreal Engine 5.9 und Visual Studio mit C++ (MSVC 14.50.35717, Windows SDK 26100). MSVC ab 14.51 unterstützt Unreal 5.9 nicht, deshalb ist die Version in `Source/*.Target.cs` fest eingestellt.

    powershell -ExecutionPolicy Bypass -File Werkzeug\unreal\packen.ps1

Danach startet ein Doppelklick auf `Fertig\Windows\GermanKart.exe` das Spiel. Liegt Unreal nicht unter `%USERPROFILE%\Epic Games\UE_5.9`, vorher die Umgebungsvariable `UE_ORDNER` auf den Unreal-Ordner setzen.

## Steuerung

WASD oder Pfeiltasten: fahren. Leertaste in der Kurve halten: driften, loslassen gibt Schub. E, linke Umschalttaste oder linke Maustaste: Item benutzen (dabei bremsen wirft nach hinten). R: zurück auf die Strecke. Q: nach hinten schauen. Esc: Menü.

## Ordner

| Ordner | Inhalt |
|---|---|
| `Source` | Spielcode. `KartRechnung` ist die reine Fahrphysik ohne Grafik, damit später auch ein Server sie rechnen kann |
| `Content` | Fertige Unreal-Inhalte |
| `Import` | Aus dem bisherigen Spiel exportierte Netze, Bilder und Klänge. Die großen Strecken-Dateien fehlen hier, `Werkzeug/export` erzeugt sie neu |
| `Werkzeug/export` | Holt Strecke, Karts und Items aus dem bisherigen Spiel. `menschen.js` formt die Zuschauer |
| `Werkzeug/unreal` | Import, Aufbau der Karte, Testfahrten, Verpacken |

`GermanKart.uproject` ist das Spiel. `Inhalt.uproject` hat dieselben Inhalte ohne C++ und dient nur dem Import.

## Lizenzen

Figuren, Karts, Strecken, Melodien und Geräusche sind eigene Arbeit. Die Schrift Titan One steht unter der SIL Open Font License, die Musik ist mit den Instrumenten aus MuseScore General eingespielt. Die Texte liegen in `Lizenzen`.
