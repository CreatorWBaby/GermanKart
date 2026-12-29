# Stand 29.12.2026, 12:28 (vor PC-Neustart)
- Fertig übergeben: 0.6.0. Hamburg neu ist im Spiel. C++ mit Coins, Lacken, Inseln, Steilkurven ist kompiliert.
- Berlin (Spree, Alex, Olympia) exportiert, Schilder und Tipps eingetragen, Import wurde bei `strecke_bauen` ABGEBROCHEN. `Content` ist deshalb unvollständig: Import komplett neu starten, erst danach Assets committen.
- Bayern: drei neue Verläufe stehen in track.js. bayern2 (f 111.9 / 32.2) und bayern (f 11.6 / 328.1) noch mit den gelösten Längen eintragen, bayern3 ist eingetragen. Bei bayern g(70)+f besser anders teilen, damit f nicht so kurz und die Steigung .46 weg ist. Die Kulissen in bayern.js haben noch die ALTEN Positionen.
- Danach: Kulissen Schloss (Schlucht bei x 255, Alpsee zwischen Start und Rückweg, Herbst), Volksfest am Abend, Zugspitze; dann NRW und BW nach PLAN.md.
- Ungetestet: Garage-Freischaltung, neue Lacke, Speichern, Englisch, Coins in der Arena, Inseln und Steilkurven im Spiel, Netztest.
- Nach Neustart: Export-Server neu starten (Werkzeug/export/server.py D:/GermanKartStrecken/public D:/GermanKartUnreal/Import 8792), dann ber.ps1 (aus %TEMP%, Kopie hier in helfer) erneut laufen lassen.
- js_stand = vollständige Kopie der Streckenquellen aus D:\GermanKartStrecken\public\js.
