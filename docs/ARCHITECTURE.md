# Architektur v0.1.1

## Laufzeit

Vite baut eine Seite mit lokalen ES-Modulen, Webfonts und einer per URL-Import gebündelten Havok-WASM-Datei. Anwendung und Shader laufen unter dem Repository-Pfad. Keine Anmeldung, Netzwerksimulation, Cloud-Speicherung oder externen Laufzeitdienste. Ein Reload beginnt in der Auswahl.

| Bereich               | Verantwortung                                                       |
| --------------------- | ------------------------------------------------------------------- |
| src/config/game.ts    | Maße, Zeitschritt, Sprint, Regeneration, Wurfparameter              |
| src/core/clock.ts     | Zeitakkumulator, maximal 250 ms nach langen Frames                  |
| src/game/characters   | Kader und gerundeter OVR                                            |
| src/game/input        | Tasten, Mehrfingereingabe, Pointer Capture, Abbruch                 |
| src/game/simulation   | Trainingszustand, Eingabeaktionen, Bewegung und Wertung             |
| src/game/rules        | Distanz, Timing, Zielwahl, Flugstart, Ringtest                      |
| src/game/physics      | BallPhysics und Babylon Physics V2 mit Havok                        |
| src/rendering         | Meshes, Texturen, Avatar, Licht, Court und Kamera                   |
| src/ui und index.html | Auswahl, Touch-Flächen und HUD                                      |
| src/main.ts           | Initialisierung, Eingabezeitpunkte, Frame-Schleife und Lebenszyklus |

Die aktive Haltedauer kommt explizit aus der monotonen Browseruhr beim Drücken und Loslassen. Anzeige und Bewertung teilen denselben Startwert. Die Physik bleibt auf 250 ms Nachholen pro Aufruf begrenzt.

Eingabeänderungen schreiben zuerst die bis dahin vergangene Zeit mit dem alten Eingabezustand fort. Jeder Simulationsschritt dauert 1/120 s. Bei Überlast vermeidet die Zeitgrenze eine unbegrenzte Aufholschleife. Rendering und Eingabe kennen die Simulation. Diese kennt nur Eingabewerte, reine Regeln, die Physikschnittstelle und die injizierte Zufallsfunktion. Die gesonderte Physikszene wird nie gerendert. Dadurch löst nur der Simulationstakt einen Havok-Schritt aus.

Es gibt genau einen Ballzustand. Aus held wird beim Drücken charging. Abbruch führt zu held, Loslassen zu flight. Nur während flight besitzt der Ball einen dynamischen Physikkörper. Nach der automatischen Rückgabe oder beim Reset wird der Körper entfernt. Während eines Flugs ändern Bewegungen des Spielers weder Wert noch Flugbahn des Wurfs.

## Physische Green Releases

1. Der Wert entsteht an der Fußposition beim Loslassen. Die Wurfzeit bestimmt den relativen Timingfehler. Innerhalb des Fensters wird kein Zufallswert gezogen. Ein normaler Wurf kann ebenfalls das Ziel erhalten.
2. Der Abwurfpunkt in `shots.ts` steuert die Ausholpose in `simulation/pose.ts` und die Startposition für Havok. Arme mit zwei Gelenken folgen dem kontrollierten Ball. Unter dem Brett verlagert sich die ganze Pose zur freien Seite. Bei sehr kurzem oder überlangem Halten vollendet die Figur die Streckbewegung vor dem ersten freien Physiktakt. Der Flugkörper wird beim Loslassen vorbereitet. In dieser Vorlaufphase bleibt seine Uhr negativ.
3. Die Flugdauer T wächst mit der Entfernung und wird auf ganze Schritte aufgerundet. Horizontal gilt v = Δs / T. Für die vertikale Geschwindigkeit gilt vᵧ = Δy / T + g (T + Δt) / 2. Der zusätzliche halbe Schritt gleicht die Geschwindigkeitsaktualisierung vor dem Positionsschritt aus. Keine lineare Dämpfung. Der steile Eintritt lässt Platz für Ballradius und Ring. Die Tests verwenden das tatsächliche Havok-WASM.
4. Ein verfehltes Ziel liegt vor oder hinter der Ringmitte. Auch dann bleiben Abpraller möglich. Havok berechnet den gesamten Flug inklusive Kontakt mit Boden, Brett und 24 Ringkapseln. Ein Treffer wird nie direkt aus dem Timing vergeben. Bei Abwärtsdurchquerung interpoliert die Regel den Schnitt mit der Ringebene und prüft den Abstand zur Mitte gegen Ringradius abzüglich Ball- und Drahtradius. Eine zweite, tiefere Ebene bestätigt den Durchgang. Ein Aufstieg durch die Öffnung sperrt den Versuch. Der Zustand ist an den Wurf gebunden. Nach dem Treffer reagiert das sichtbare Netz. Bei der Rückgabe interpoliert die Darstellung zur Dribbelposition.

## Darstellung und Lebenszyklus

Die FreeCamera liest Spieler, Korb, optional den freien Ball und später weitere Aktionspunkte aus dem Fokus in `rendering/camera.ts`. Seitliche Projektion, Bildschutz, begrenzte Nachführung und Sichtfeld laufen unabhängig von den Regeln. Kamera A startet mit 3,55 m Höhe, 8,35 m Abstand, 10,7° Gier und 40° vertikalem Sichtfeld.

`rendering/district.ts` zeichnet eine eigene Skyline, einen Fassadenatlas und ein Wandbild. Statische Umgebungsteile teilen Materialien. Einfache Körperteile werden je beweglichem Gelenk über Vertexfarben gebündelt. Die Darstellung nutzt Lichtverlauf und Schatten im Bodenmaterial, weiche Kontakte unter Ball und Figur sowie Nebel. Die Kollisionsgeometrie ist unverändert. Low, Medium, High und Ultra begrenzen Renderpixel auf 0,85 / 1,5 / 2,1 / 3 Millionen und die effektive Pixeldichte auf 1 / 1,4 / 1,6 / 2. Die niedrigste Grenze einschließlich Geräte-DPR gilt. Automatische Stufenwechsel und teurere Schatten bleiben bis zu vergleichbaren Gerätemessungen zurückgestellt.

`config/practice.ts` validiert Testprofile und Zahlenbereiche. `ui/developer.ts` verwaltet Regler, lokale Speicherung, Bericht und Textkopie. Der Durchschnitt verwendet aktive Zeit seit Messbeginn, das 95. Perzentil höchstens 600 letzte Bildintervalle. Die Draw Calls stammen aus Differenzen des Babylon-Engine-Zählers. Bei einem Engine-Update die Zählweise erneut prüfen. Keine Hardwareauslastung aus den FPS ableiten. Bei Pause wird der Zeitübergang übersprungen.

Wechsel der Figur entsorgen das alte Modell, Materialien werden wiederverwendet. Fokusverlust und Größenwechsel brechen gehaltene Eingaben ab. Beim endgültigen Verlassen endet die Render-Schleife, Listener werden abgemeldet, Physik und Engine freigegeben.

## Perspektive

Für Online-Matches ist ein autoritativer Node.js-Server mit Colyseus und PostgreSQL vorgeschlagen. Eingabesequenzen, Client Prediction, Server Reconciliation und State Interpolation müssen gesondert entworfen werden. Eine bitgenaue Deterministik zwischen Plattformen wird nicht vorausgesetzt.
