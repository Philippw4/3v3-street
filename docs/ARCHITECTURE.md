# Architektur v0.1.0

## Laufzeit

Vite baut eine Seite mit lokalen ES-Modulen, Webfonts und einer per URL-Import gebündelten Havok-WASM-Datei. Anwendung und Shader laufen unter dem Repository-Pfad. Keine Anmeldung, Netzwerksimulation, Speicherung oder externen Laufzeitdienste. Ein Reload beginnt in der Auswahl.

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

Eingabeänderungen schreiben zuerst die bis dahin vergangene Zeit mit dem alten Eingabezustand fort. Jeder Simulationsschritt dauert 1/120 s. Bei Überlast vermeidet die Zeitgrenze eine unbegrenzte Aufholschleife. Rendering und Eingabe kennen die Simulation. Diese kennt nur Eingabewerte, reine Regeln, die Physikschnittstelle und die injizierte Zufallsfunktion. Die gesonderte Physikszene wird nie gerendert. Dadurch löst nur der Simulationstakt einen Havok-Schritt aus.

Es gibt genau einen Ballzustand. Aus held wird beim Drücken charging. Abbruch führt zu held, Loslassen zu flight. Nur während flight besitzt der Ball einen dynamischen Physikkörper. Nach der automatischen Rückgabe oder beim Reset wird der Körper entfernt. Während eines Flugs ändern Bewegungen des Spielers weder Wert noch Flugbahn des Wurfs.

## Physische Green Releases

1. Der Wert entsteht an der Fußposition beim Loslassen. Die Wurfzeit bestimmt den relativen Timingfehler. Innerhalb des Fensters wird kein Zufallswert gezogen. Ein normaler Wurf kann ebenfalls das Ziel erhalten.
2. Ziel eines guten Wurfs ist die Ringmitte. Der Abwurf liegt vor und über der Figur. Direkt unter oder hinter dem Korb begrenzt eine Sicherheitszone den Startpunkt zur Feldseite, damit der aufsteigende Ball weder Ring noch Brett schneidet. Das verhindert widersprüchliche Treffer. Dort kann sich der Ball sichtbar von den Händen entfernen.
3. Die Flugdauer T wächst mit der Entfernung und wird auf ganze Schritte aufgerundet. Horizontal gilt v = Δs / T. Für die vertikale Geschwindigkeit gilt vᵧ = Δy / T + g (T + Δt) / 2. Der zusätzliche halbe Schritt gleicht die Geschwindigkeitsaktualisierung vor dem Positionsschritt aus. Keine lineare Dämpfung. Der steile Eintritt lässt Platz für Ballradius und Ring. Die Tests verwenden das tatsächliche Havok-WASM.
4. Ein verfehltes Ziel liegt vor oder hinter der Ringmitte. Auch dann bleiben Abpraller möglich. Havok berechnet den gesamten Flug inklusive Kontakt mit Boden, Brett und 24 Ringkapseln. Ein Treffer wird nie direkt aus dem Timing vergeben. Bei Abwärtsdurchquerung interpoliert die Regel den Schnitt mit der Ringebene und prüft den Abstand zur Mitte gegen Ringradius abzüglich Ball- und Drahtradius. Ein Flag sperrt Mehrfachwertung.

## Darstellung und Lebenszyklus

Eine seitliche Perspektivkamera nähert sich weich dem Mittelpunkt zwischen Figur und Korb. Die Fenstergröße beeinflusst Abstand und Auflösung. Der Renderer begrenzt Pixeldichte auf 1,6 und Fläche auf etwa 2,1 Millionen Pixel. Statische Geometrie gleicher Materialien wird zusammengefasst. Ein weicher Bodenschatten ersetzt teure dynamische Schattenkarten. Spielerwechsel entsorgen das alte Modell, Materialien werden wiederverwendet. Fokusverlust und Größenwechsel brechen gehaltene Eingaben ab. Beim endgültigen Verlassen endet die Render-Schleife, Listener werden abgemeldet, Physik und Engine freigegeben.

## Perspektive

Für Online-Matches ist ein autoritativer Node.js-Server mit Colyseus und PostgreSQL vorgeschlagen. Eingabesequenzen, Client Prediction, Server Reconciliation und State Interpolation müssen gesondert entworfen werden. Eine bitgenaue Deterministik zwischen Plattformen wird nicht vorausgesetzt.
