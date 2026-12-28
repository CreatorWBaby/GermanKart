# GermanKart

Eigener Kart-Racer für den PC. Die Strecken zeigen deutsche Bundesländer, am Steuer sitzen Berufe aus Deutschland.

## Spielen

1. Unter [Releases](https://github.com/CreatorWBaby/GermanKart/releases) `GermanKart-win-x64.zip` herunterladen
2. ZIP entpacken und `GermanKart.exe` starten

Das Programm ist nicht signiert. Warnt Windows deshalb, hilft „Weitere Informationen“ und dann „Trotzdem ausführen“. Zum Alleinspielen brauchst du kein Internet.

| | Tastatur und Maus | Controller |
|---|---|---|
| Gas, Bremse | W, S oder Pfeile | RT, LT |
| Lenken | A, D oder Pfeile | linker Stick |
| Springen und driften | Leertaste oder rechte Maustaste | RB |
| Lenkassistent an und aus | H | Steuerkreuz nach oben |
| Item | Umschalt links oder linke Maustaste | X |
| Nach hinten schauen | Q | Y |
| Kamera umschalten | C | R3 |
| Zurück auf die Strecke | R | Ansicht |
| Pause | Esc | Menü |
| Vollbild | F11 | |

Alles außer F11 lässt sich in den Einstellungen umbelegen.

**Klassen:** 50cc ist ruhig, 100cc normal, 150cc sehr schnell mit starken Gegnern. Online wählt der Gastgeber.

**Driften:** beim Lenken die Drifttaste drücken und halten. Das Kart hüpft kurz und folgt dann der Kurve, mit Lenken fährst du enger oder weiter. Die Funken werden hellblau, orange und pink, der Balken unten zeigt die drei Stufen. Je später du loslässt, desto länger der Schub. **Startschub:** Gas genau beim dritten roten Licht drücken und halten. **Sprünge:** in der Luft noch einmal die Drifttaste drücken, das gibt Schub bei der Landung.

**Lenkassistent:** lenkt am Streckenrand sanft zurück, damit du nicht von der Bahn abkommst. Du schaltest ihn mit H, am Controller mit dem Steuerkreuz nach oben, in den Einstellungen oder bei der Kartauswahl an und aus. Schneller macht er nicht, und Abkürzungen durchs Gras gehen nur ohne ihn.

**Rennarten:** Länder-Cup mit drei Rennen in einem Bundesland, Deutschland-Tour mit mehreren Ländern und Abstimmung über das nächste, Grand-World-Cup über alle Strecken, Einzelrennen und Zeitrennen. Im K.-o.-Rennen holt eine Kehrmaschine alle paar Sekunden den Letzten, im Team-Rennen fährt Nord gegen Süd. Beim Arena-Kampf sammeln alle auf dem Kirmesplatz Lebkuchenherzen und jagen sie sich gegenseitig ab.

**Achievements** stehen im Hauptmenü. Das Windows-Programm legt sie zusätzlich unter `%APPDATA%\W-BABY\Achievements\germankart.json` ab, dort liest sie der Launcher.

**Zeitrennen:** allein gegen die Uhr, ohne Kisten und mit drei Currywürsten. Deine beste Fahrt je Strecke und Klasse fährt als Geist mit.

## Mit Freunden

1. Einer öffnet „Mit Freunden“ und dann „Raum öffnen“. Das Spiel zeigt einen Code und eine Adresse. Fragt die Windows-Firewall, den Zugriff erlauben.
2. Die anderen tragen unter „Mit Freunden“ die Adresse und den Code ein.

Im selben Netzwerk geht das sofort. **Über das Internet** muss der PC des Gastgebers erreichbar sein: im Router TCP-Port 3000 auf diesen PC weiterleiten und den Freunden die öffentliche IP-Adresse geben. Bequemer ist ein kleiner Server, auf dem `npm ci --omit=dev && npm start` läuft. Seine Adresse tragen dann alle ein. So ein Server ist noch nicht eingerichtet. Der Gastgeber braucht je Mitspieler etwa 0,3 Mbit/s Upload, bei 24 Spielern also rund 7 Mbit/s.

**Gegen Schummeln:** Der Server rechnet das Rennen selbst. Die Spieler schicken nur Lenkung und Tasten, die er prüft und in der Menge begrenzt. Position, Tempo, Items, Treffer und Runden kann niemand von außen setzen. Ein Programm, das für jemanden lenkt, erkennt er nicht. Wer selbst Gastgeber ist, hat den Server auf seinem PC und muss vertrauenswürdig sein.

## Entwickeln

```
npm ci
npm start       # Spiel im Browser: http://localhost:3000
npm run play    # als Programm
npm test        # Klang, Strecken, Fairness, Driften, Anti-Cheat, Zeitrennen, Serien, Achievements, K.-o. und Teams, Arena, ganze Rennen, Online-Rennen
npm run exe     # Windows-ZIP bauen (auf Windows)
```

| Datei | Inhalt |
|---|---|
| `public/js/name.js` | Name und Version |
| `public/js/track.js` | Streckenform, Hindernisse und die 16 Länder-Cups |
| `public/js/world.js`, `hamburg.js`, `berlin.js`, `lands2.js` | Landschaft und Wahrzeichen je Strecke |
| `public/js/kirmes.js` | Kirmesplatz und Lebkuchenherzen für den Arena-Kampf |
| `public/js/wege.js` | Tunnel, Wasser und Bahnübergänge |
| `public/js/gfx.js`, `post.js` | Material, Licht und Bildeffekte |
| `public/js/sim.js` | Fahrphysik, Items, CPU-Fahrer, Fahrer- und Kartliste |
| `public/js/figuren.js`, `berufe.js`, `kleidung.js` | die 24 Fahrer |
| `public/js/karts.js`, `gepaeck.js` | die 24 Karts und das Gepäck der Fahrer |
| `public/js/models.js`, `dinge.js` | setzt Fahrer und Kart zusammen, Aussehen der Items |
| `public/js/serie.js`, `podest.js` | Cup, Deutschland-Tour, Grand-World-Cup und Siegerehrung |
| `public/js/spielart.js` | Kehrmaschine und Fahnen für K.-o.- und Team-Rennen, die Regeln stehen in `sim.js` |
| `public/js/erfolge.js`, `desktop/achievements.cjs` | Achievements und die Datei für den Launcher |
| `public/js/geist.js` | Bestzeiten und Geist im Zeitrennen |
| `public/js/audio.js` | Musik, Motoren, Umgebung und Geräusche mischen |
| `werkzeug/klang` | Lieder und Geräusche bauen (Python, FluidSynth) |
| `werkzeug/bilder` | Bilder der Fahrer und Karts für die Auswahl bauen |
| `public/js/room.js`, `net.js` | Online-Raum auf dem Server und Gegenstück im Spiel |
| `desktop/main.cjs` | Windows-Programm |

Eine neue Version erscheint, wenn `package.json` auf `main` eine neue Versionsnummer bekommt (dazu `public/js/name.js` und `RELEASE.md` anpassen). GitHub baut die EXE dann selbst und legt das Release an.

Fremde Bestandteile stehen in [LIZENZEN.md](LIZENZEN.md).
