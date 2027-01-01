# Entscheidungen

| Status    | Entscheidung                                                                                           | Folge                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Bestätigt | Repository 3v3-street und Vite-Basis /3v3-street/                                                      | Alle Browserprüfungen laufen am echten Unterpfad.                                                      |
| Umgesetzt | Node 24.22.3 LTS, TypeScript 6.0.3 strict, Vite 8.4.6, Babylon.js 9.40.0, Havok 1.3.14                 | Versionen über .nvmrc und npm-Lockfile reproduzierbar.                                                 |
| Umgesetzt | Physics V2 in eigener Szene mit fester Schrittweite                                                    | Keine doppelte Aktualisierung durch Renderframes. Kein SharedArrayBuffer, COOP oder COEP erforderlich. |
| Umgesetzt | Eine statische Seite und eingebettete prozedurale Grafik                                               | Keine SPA-Rewrites, Drittanbieter-CDNs, Konten oder Serverprozesse im Betrieb.                         |
| Umgesetzt | Court, Kamera und Ballgrafik in rendering, Regeln und Ballzustand im Spielcode                         | Kleine, verwendete Module statt leerer Platzhalter.                                                    |
| Vorläufig | 6,75-m-Bogen mit 6,60-m-Ecken, Fußmittelpunkt, ±8,5 % Green, minimale Sprint-Erholung und Distanzkurve | Nach Praxisprüfung kalibrieren.                                                                        |
| Vorläufig | Konservative Abwurfzone unter dem Brett und automatische Ballrückgabe                                  | Funktionierende Übung auch ohne Rebound- oder Nahabschluss-System.                                     |
| Offen     | Havok auf echter iOS-Hardware, Speichernutzung und 60 FPS                                              | Bei bestätigten Problemen kann BallPhysics eine andere Implementierung erhalten.                       |
| Vorschlag | Online-Architektur aus ARCHITECTURE.md                                                                 | Keine Backend-Abhängigkeit dieses Builds.                                                              |

## Task 002 · v0.1.1

- Kamera A startet mit 3,55 m Höhe, 8,35 m Abstand, 10,7° horizontalem Winkel, 11,71° Neigung und 40° vertikalem Sichtfeld. Die Kamera berücksichtigt die Projektion von Spieler, Ball und Ring. Die Werte sind bis zum Praxistest vorläufig.
- Haltezeit und Physikzeit sind getrennt. Das Zeitlimit für das Aufholen der Simulation darf den gemessenen Wurf nicht verkürzen. Die Wertung verlangt zwei Ebenen und bleibt an den einzelnen Versuch gebunden.
- Der Abwurf nahe dem Brett erhält einen seitlichen Ausweichschritt. Die Regelposition bleibt der Mittelpunkt beim Loslassen. Die Schrittweite an der Grundlinie ist im Praxistest zu bewerten.
- Manuelle Auflösungsstufen begrenzen die Pixelzahl. Die Automatik bleibt offen, bis Messungen zu Bildzeiten, Erwärmung und Laufzeit auf Geräten vorliegen.
- Kamera und Versuchswerte werden lokal validiert und gespeichert. Ein Export erfolgt nur auf Knopfdruck. Die Werte im Kader bleiben unverändert.

### Herkunft und Lizenzen

| Bestandteil                                                                | Herkunft                                                           | Nachweis                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------- |
| Court, Fassaden, Himmel, Wandbild, Korb, Ball, Spielfiguren und Bewegungen | Eigener prozeduraler Code in src/rendering und src/game/simulation | Keine importierten Modelle, Texturen oder Animationsclips |
| Barlow und Barlow Condensed                                                | @fontsource, jeweils 6.0.1                                         | SIL OFL in public/assets/Barlow-OFL.txt                   |
| Babylon.js Core 9.40.0                                                     | @babylonjs/core                                                    | Apache-2.0 in dist/assets/licenses.md                     |
| Havok 1.3.14 einschließlich WASM                                           | @babylonjs/havok                                                   | MIT in dist/assets/licenses.md                            |

## Task 003 · v0.1.2

Alle Kamerawerte sind Startwerte. Der Product Owner entscheidet nach dem Praxistest über das Standardprofil. Die Spielrichtung bleibt bei allen Varianten seitlich.

| Preset   |   Höhe | Abstand | Horizontal | Neigung | FOV | Zoom | Verfolgung | Glättung | X-Versatz |
| -------- | -----: | ------: | ---------: | ------: | --: | ---: | ---------: | -------: | --------: |
| Close    | 2,40 m |  6,00 m |        22° |      8° | 44° | 1,12 |     14 m/s |    55 ms |   −1,25 m |
| Balanced | 2,76 m |  7,25 m |        17° |    9,5° | 40° | 1,00 |     12 m/s |    70 ms |   −0,86 m |
| Wide     | 3,18 m |  8,70 m |        12° |   10,5° | 44° | 1,00 |     12 m/s |    95 ms |   −0,48 m |

- Balanced ist die vorläufige Startansicht. Y-Versatz 0 m, Zoomgrenzen 0,80 bis 1,14. Der Bildausschnitt passt sich an, damit die Projektion von Figur und Ring auf unterschiedliche Bildformate passt. Die vergrößerte Himmelsfläche verhindert im geprüften hohen Wurf eine sichtbare Kante.
- Das Profil nutzt den Schlüssel `3v3-street:training:2`. Beim ersten Laden werden Grafik und Trainingsparameter des alten Profils übernommen. Die alte Kamera bleibt unter ihrem alten Schlüssel erhalten.
- Der Puffer erlaubt ein Kommando. Aktionen starten nur mit voller Kostendeckung. Das vermeidet einen negativen Kontostand, eine Verringerung des Tempos kurz vor null und abgebrochene Animationen. Alle Zeiten, Wege und Kosten in GAME_DESIGN.md sind vorläufig.
- Gesten beginnen auf Dribble. Die Schwelle beträgt 6,5 % der kürzeren Displayseite, begrenzt auf 19 bis 38 CSS-Pixel. Ein Tipp dauert höchstens 240 ms, ein Wischer 570 ms und ein Kreis 950 ms. Die Winkel-, Form- und Zeittoleranzen sind in src/config/dribbling.ts gebündelt.
- Animationen, Trikotelemente, Schuhdetails und das Tastensymbol sind eigenständig prozedural bzw. als SVG erstellt. Keine zusätzlichen Fremdassets oder Laufzeitabhängigkeiten. Die Lizenzliste aus Task 002 bleibt gültig.

## Task 004 · v0.1.3

Die bisherigen drei Profile erzwangen auch weit vom Korb eine gemeinsame Ansicht von Spieler und Ring. Die neue Kamera folgt zunächst der Ballführung. Beim Wurf schwenkt sie ohne Änderung von horizontalem Winkel oder Brennweite auf den gemeinsamen Ausschnitt. Bei langen Dreiern ist der Wechsel in Close am deutlichsten.

| Preset   |   Höhe | Abstand | Horizontal | Neigung | FOV | Zoom | Verfolgung | Glättung | X-Versatz |
| -------- | -----: | ------: | ---------: | ------: | --: | ---: | ---------: | -------: | --------: |
| Close    | 1,58 m |  3,40 m |       −12° |      9° | 43° | 1,00 |     24 m/s |    45 ms |    0,78 m |
| Balanced | 1,94 m |  4,45 m |        10° |   10,4° | 42° | 1,00 |     20 m/s |    55 ms |    1,22 m |
| Wide     | 2,95 m |  7,80 m |        16° |   11,9° | 43° | 1,00 |     20 m/s |    80 ms |    2,45 m |

- Balanced bleibt vorläufiger Startwert. Y-Versatz 0 m, Zoomgrenzen 0,80 und 1,14. Grenzregler wirken beim Überschreiten. Tracking und Glättung beurteilt man in Bewegung. Extreme eigene Werte können die Figur anschneiden. Die Projektionstests gelten für die drei Vorgaben.
- Korrektur zu Task 003. Im ausgelieferten Quellcode war der Schlüssel weiterhin `3v3-street:training:1`. Das neue Profil endet auf `:3`. Beim ersten Laden übernimmt es Grafik- und Trainingswerte aus `:2` oder `:1`, setzt aber Kamera und Wurftempo neu. Altprofile bleiben erhalten.
- Die Wischschwelle beträgt 5,7 % der kurzen Seite, mindestens 19 und höchstens 38 CSS-Pixel. Auf 390 Pixeln sind das 22,23 statt 25,35 Pixel. Zeitgrenzen, Abbruch, Einzelkommando, Kreis- und Richtungsprüfung bleiben erhalten.
- Die Folge Hesitation, Crossover, Between the Legs, Behind the Back, Spin und Stepback kostet ohne Regenerationspause je nach Profil etwa 26,4 bis 35,8 von 100. Der Preis pro Move bleibt vorerst bestehen. Erst bei verfrühter Erschöpfung im Gerätetest einen niedrigeren lokalen Verbrauchsfaktor vergleichen. Die Spielbarkeit des zeitlich kürzeren Green-Fensters ist auf dem Gerät separat zu prüfen.
- Keine neuen Bibliotheken oder Fremdassets. Die veränderte Himmelsgeometrie verwendet dieselbe eigene Textur. Die Wettkampfregeln und übrigen Spielmodi bleiben außerhalb dieses Auftrags.

## Task 005 · Kamera und Eingabe

Die Korbrichtung löst die seitliche Kamera ab. Welt +X ist vorwärts und −Z rechts. Auf dem Smartphone liegt der Korb oberhalb der Figur. Wettkämpfe berücksichtigen alle aktiven Spieler. Die drei Trainingsprofile sind frei anpassbar. Die bisherige Eingabe bleibt als zusätzliche Direktwahl im Training nutzbar. Vorgabe ist die einzelne Dribble-Taste mit Richtung über den Stick. Alle Gewichtungen in context.ts sind vorläufig. Der Shot Meter und die bestätigten Attribute aus v0.1.3 bleiben erhalten.

## Task 005

- Kamera A ist aufgehoben. Neue feste Korbrichtung mit separater Tiefenanpassung und gemeinsamer Halbfeldansicht. Eine Dribbling-Taste entscheidet per Kontext, die direkten Trainingsgesten bleiben optional.
- Vorhandene TypeScript-Module werden wiederverwendet. Der Node-Test mit NullEngine und Havok war erfolgreich. Damit bleibt eine einzige Flugphysik. Das Paket ws genügt für private Räume mit maximal sechs Gästen, eigenem Eingabeprotokoll und serverseitiger Spieluhr. Kein zusätzlicher Raumdienst oder Datenbankbetrieb. Die Empfehlung Colyseus kann bei einer späteren Verteilung auf mehrere Prozesse neu bewertet werden.
- Einfache Gastidentität mit serverseitig widerrufbarer Wiederaufnahme, Rematch zurück in dieselbe Lobby. Jede Runde bekommt einen neuen Spielkern. In Tests wählt NODE_ENV=test einen reproduzierbaren Spiel-Seed. Produktiv keine Testkonfiguration verwenden.
- Offene Regel- und Balancingfragen stehen in GAME_DESIGN.md und AI_DESIGN.md. Keine Freigabe von main, öffentlichem Spiel, Dienstbuchung oder Folgesystemen.
