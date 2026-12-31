# Streckenplan

Aus der Durchsicht des Vergleichsvideos (2000 Einzelbilder) übernommen sind nur Grundsätze, keine Streckenverläufe:
Jeder Abschnitt hat eigenen Boden, eigene Farbe und eigenes Licht. Der Boden ist nie lange flach. Vorn ist immer ein Ziel zu sehen
(Tor, Turm, Tunnel). Breite freie Flächen wechseln mit engen Stellen. Wasser, Holz, Erde und Stein lösen sich ab. Es gibt mehr als einen Weg.

| Strecke | Form | Länge, Runden | Boden | Licht | Das gibt es nur hier |
|---|---|---|---|---|---|
| Frankfurter Skyline | Acht auf zwei Ebenen | 1150 m, 5 | Asphalt, Glasweg | Abendrot | Glasweg mit Laufbändern über der eigenen Strecke |
| Saalburg und Limes | enge Waldrallye | 1900 m, 3 | Erde, Schotter | Herbstnachmittag | keine Randsteine, Katapulte, Kastell als Ziel |
| Bergpark Wilhelmshöhe | Berg hinauf, eine Abfahrt | 2600 m, 2 | Kies, Steinstufen | Sommermorgen | 600 m Abfahrt über die Wasserstufen |
| Landungsbrücken | Hafenrundfahrt | 1700 m, 3 | Wasser, Holzstege | bedeckt | fast die Hälfte auf der Elbe, Start am Anleger |
| Reeperbahn | kurzer Rundkurs mit Kreuzung | 900 m, 6 | nasser Asphalt | Nacht | die Karts kreuzen sich an der Ampel |
| Containerhafen | Dächer und Rampen | 2000 m, 3 | Stahl, Beton | Morgendunst | Fahrt oben auf den Containern, Kran als Weg |
| Spree und Tor | breite Alleen mit Kreisel | 1600 m, 3 | Pflaster, Asphalt | Mittag | Kreisel mit zwei Seiten zur Wahl |
| Alexanderplatz | Platz oben, Röhren unten | 1500 m, 4 | Platten, Gleise | Nacht | Wechsel zwischen Platz und U-Bahn |
| Olympiastadion | Steilkurven-Oval | 800 m, 7 | rote Laufbahn | Flutlicht | überhöhte Kurven, reines Tempo |
| Schloss Neuschwanstein | Kehren zum Schloss | 1900 m, 3 | Schotter, Parkett | Goldener Herbst | Festsaal und Brücke über der Schlucht |
| Zugspitze | Start am Gipfel, Skipiste | 2400 m, 2 | Schnee, Eis | klarer Wintertag | lange Schussfahrt, Seilbahn hinauf |
| Volksfest | Knoten aus Achterbahnen | 1000 m, 5 | Holzbohlen | Lichterabend | Fahrt auf der Achterbahn |
| Zollverein | Stollen und Werkhallen | 1300 m, 4 | Stahl, Kohle | Industrienacht | Hämmer und Förderbänder |
| Kölner Dom | Treppen, Dach und Rhein | 1500 m, 3 | Pflaster, Dach | Karneval | Rundfahrt über das Domdach |
| Drachenfels | Zahnradbahn auf den Berg | 1700 m, 3 | Waldboden, Fels | Nebel | Zug auf der Strecke, Ruine im Nebel |
| Fernsehturm Stuttgart | Wendel hinauf | 1400 m, 4 | Beton, Weinberg | Sonnenuntergang | drei volle Umdrehungen am Turm |
| Heidelberg | Gassen und Brücke | 1450 m, 3 | Pflaster | Frühling | engste Gassen, zwei Wege zum Schloss |
| Titisee | See und Uhrwerk | 1900 m, 3 | Holz, Wasser | Vormittag | Fahrt im Inneren einer Kuckucksuhr |

Sachsen (Cup 7):

| Strecke | Form | Länge, Runden | Boden | Licht | Das gibt es nur hier |
|---|---|---|---|---|---|
| Dresdner Altstadt | zweimal über die Elbe | 1434 m, 4 | Pflaster, Wiese, Parkett, Kies | warmer Mittag | Fahrt auf dem Deck eines Raddampfers und über die Opernbühne |
| Bastei | hinauf, über Felsen, Klamm, Fluss | 2160 m, 2 | Sand, Fels, Holz, Wasser | Westernsonne | Sprünge über Hängebrücken, Wildwasser auf der Elbe |
| Völkerschlachtdenkmal | Schleife um den Denkmalhügel | 1118 m, 5 | Platten, Pflaster, Wasser | Fackelnacht | Ruhmeshalle, große Treppe in den See, Kanonenkugeln |

Niedersachsen (Cup 8, wird 0.10.0). Verläufe sind geprüft: Runde geschlossen, Kreuzung mit genug Höhe, keine Engstellen. Kulissen fehlen noch:

| Strecke | Form | Länge, Runden | Boden | Licht | Das gibt es nur hier |
|---|---|---|---|---|---|
| Leuchtturm Pilsum | Deich, Schnecke um den Turm, über den Deich zurück | 1844 m, 3 | Klinker, Gras, Sand | windiger Vormittag | Wendel um den rot-gelben Turm, Böen auf dem Deich |
| Lüneburger Heide | langer Bogen über den Heideberg | 1611 m, 3 | Sand, Heide, Kopfstein | violetter Abend | Heidschnucken, Bienenkörbe, Findlinge |
| Rammelsberg im Harz | Stadt, Berg, Stollen, zweiter Hügel | 1993 m, 2 | Pflaster, Erz, Holz, Wasser | Herbst, im Berg Lampenlicht | Fahrt durch Radkammern, gefluteter Stollen |

```js
// pilsum (tower: Mitte der Kurve 5, Abschnitt 6 kreuzt 4 auf einer Brücke)
weg: [g(120,0,10.5),k(90,40,1,9.5),g(70,3,10),k(-90,45,5,9.5),g(230,6,9.5),k(270,42,16,8.5),g(110,11,9),f(267.2,1,11),k(-90,50,0,10),f(128.1,0,11),k(-40,60,0,10),k(80,60,0,10),k(-40,60,0,10),g(60,0,10),k(-90,45,0,10),g(140,0,10),k(-90,45,0,10.5)]
// heide
weg: [f(171.6,0,10),k(40,70,2,9.5),k(-120,50,6,9),f(217.9,9,9),k(150,50,14,9),g(110,19,9),k(90,35,22,9),g(35,19,10),k(-70,60,8,9.5),g(85,3,10),k(110,50,2,9.5),g(150,3,9),k(-80,45,4,9),k(80,60,3,9.5),g(60,0,10),k(160,45,0,10)]
// harz (Stollen etwa 6.9 bis 12)
weg: [g(110,0,10),k(90,40,4,9.5),g(60,10,9),k(-60,60,16,9),k(120,45,22,9),k(-60,60,27,9),g(60,30,9),k(-90,45,24,8.5),g(150,10,10),k(180,36,4,9),g(110,-2.5,10),k(-90,40,-2.5,10),g(70,0,9.5),k(90,45,0,10),f(145.2,2,10),k(90,45,6,9.5),g(90,12,9),k(-50,60,14,9),k(100,55,12,9),k(-50,60,8,9),f(263,0,11),k(90,40,0,10)]
```

Einbauen an diesen Stellen: `track.js` (TRACKS, CUPS), neue Datei `niedersachsen.js`, `world.js` (Import, LANDS, `vorab`-Liste), `leben.js` (Flagge, Vögel), `szenen.js` (Randszenen), in Unreal `Strecken.cpp`, `KartFigur.cpp` (Umgebungsklang), `KartRechnung.cpp` (Gegner), Musik.

Schleswig-Holstein (Cup 9, wird 0.11.0). Verläufe sind geprüft, stehen mit `soon: true` in `track.js`. Kulissen fehlen noch:

| Strecke | Form | Länge, Runden | Boden | Licht | Das gibt es nur hier |
|---|---|---|---|---|---|
| Sylt und Wattenmeer | Dünen, Sprung vom Roten Kliff, Strand, Autozug auf dem Damm, Watt | 1904 m, 3 | Muschelkies, Bohlen, Sand, Riffelblech, Watt | goldene Abendsonne | Das Wasser im Watt steigt von Runde zu Runde |
| Holstentor Lübeck | enge Altstadt, Schleife durch die Marzipanfabrik | 1669 m, 3 | verschneites Pflaster, Marzipan, Fliesen | blaue Stunde im Schnee | Fahrt durchs Holstentor, Marzipanfabrik mit Stempeln und Bändern |
| Kieler Förde | Kai, Schleife durch und über eine Fähre, Sprung ins Wasser, Schleuse | 1880 m, 2 | Beton, Schiffsdeck, Wasser, Stahl | klarer Mittag voller Spinnaker | Fahrt durch das Autodeck einer Fähre, Schleuse hebt das Wasser |
