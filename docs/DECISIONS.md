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
