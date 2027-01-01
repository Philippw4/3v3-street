# Architektur v0.2.0

## Laufzeit und freies Training

Vite baut eine Seite mit lokalen ES-Modulen, Webfonts und einer per URL-Import gebündelten Havok-WASM-Datei. Anwendung und Shader laufen unter dem Repository-Pfad. Training und lokale Spiele funktionieren ohne Server. Die Online-Option verwendet einen getrennten WSS-Dienst. Ein Reload versucht zunächst eine gespeicherte Gastsitzung fortzusetzen.

| Bereich               | Verantwortung                                                       |
| --------------------- | ------------------------------------------------------------------- |
| src/config/game.ts    | Maße, Zeitschritt, Sprint, Regeneration, Wurfparameter              |
| src/core/clock.ts     | Zeitakkumulator, im Vordergrund bis zu zwei Sekunden aufholen       |
| src/game/characters   | Kader und gerundeter OVR                                            |
| src/game/input        | Tasten, Mehrfingereingabe, Pointer Capture, Abbruch                 |
| src/game/simulation   | Trainingszustand, Eingabeaktionen, Bewegung und Wertung             |
| src/game/rules        | Distanz, Timing, Zielwahl, Flugstart, Ringtest                      |
| src/game/physics      | BallPhysics und Babylon Physics V2 mit Havok                        |
| src/rendering         | Meshes, Texturen, Avatar, Licht, Court und Kamera                   |
| src/ui und index.html | Auswahl, Touch-Flächen und HUD                                      |
| src/main.ts           | Initialisierung, Eingabezeitpunkte, Frame-Schleife und Lebenszyklus |

Die aktive Haltedauer kommt explizit aus der monotonen Browseruhr beim Drücken und Loslassen. Anzeige und Bewertung teilen denselben Startwert. Im Vordergrund holt die Simulation pro Aufruf bis zu zwei Sekunden in festen Schritten nach.

Eingabeänderungen schreiben zuerst die bis dahin vergangene Zeit mit dem alten Eingabezustand fort. Jeder Simulationsschritt dauert 1/120 s. Bei Überlast vermeidet die Zeitgrenze eine unbegrenzte Aufholschleife. Rendering und Eingabe kennen die Simulation. Diese kennt nur Eingabewerte, reine Regeln, die Physikschnittstelle und die injizierte Zufallsfunktion. Die gesonderte Physikszene wird nie gerendert. Dadurch löst nur der Simulationstakt einen Havok-Schritt aus.

Es gibt genau einen Ballzustand. Aus held wird beim Drücken charging. Abbruch führt zu held, Loslassen nach der laufenden Bewegung zu flight. Nur während flight besitzt der Ball einen dynamischen Physikkörper. Nach der automatischen Rückgabe oder beim Reset wird der Körper entfernt. Während eines Flugs ändern Bewegungen des Spielers weder Wert noch Flugbahn des Wurfs.

## Dribbling und Übergänge

`input/gesture.ts` sammelt eine begrenzte Punktfolge eines Fingers in CSS-Pixeln. Abbruch, Verlust der Pointer-Erfassung und die Freigabe trennen Gesten. `controls.ts` ordnet die identische Aktion einem Tastendruck zu. Die Simulationsschnittstelle `Training.action` nimmt einen Befehl mit Art, Richtung und Kamerawinkel sowie die aktuelle Bewegung entgegen. Kamerawinkel und Richtung müssen bei einer späteren Serverintegration als Eingabedaten validiert werden.

`simulation/dribble.ts` prüft Kommando, verfügbare Ausdauer und Übergangsfenster. Erlaubt sind eine aktive Aktion und ein Folgekommando. Während der Aktion bleibt der kontrollierte Ball im Besitz der Figur. Profil, Eingabe und Ausgangslage bestimmen die Wegkurve. Ihre Differenz je 1/120 s fließt mit der Stickbewegung in die gemeinsame Feldbegrenzung ein. Die Aktion löst keinen direkten Positionssprung aus. Nach einem Spin bleibt die volle Drehung in der Körperausrichtung enthalten.

`simulation/handling.ts` liefert die kontrollierte Bahn relativ zum Körper. `pose.ts` verbindet sie mit der Wurfvorbereitung. `rendering/player.ts` nutzt getrennte Hüft- und Rumpfgruppen, Kniebeugung und eine Zweigelenklösung für beide Arme. Ein Wurf verdrängt eine vorgemerkte Aktion. Bei Loslassen während eines Moves friert die gemessene Haltedauer ein, die laufende Aktion endet und erst dann beginnt die Wurfabgabe. Die Regelposition entsteht beim tatsächlichen Übergang zum Wurf. Ein Abbruch löscht die Vormerkung. Ein Trainingsreset löscht alle Aktionen.

Spätere Kontakte gehören vor die Positionsübernahme, ein Steal in die Besitzlogik. Eine spätere Serverinstanz müsste Eingaben nach Tick und Sequenz ordnen, Berechtigungen prüfen und Zustand einschließlich Phase, Hand, Restenergie und Vormerkung bestätigen. Online-Logik, Steals und Ankle Breaker sind außerhalb dieses Builds.

Die lokale Funktion `shotTime` teilt die persönliche Zielzeit durch `shotSpeed`. Anzeige, Sprunghöhe und Bewertung teilen diese Dauer. Bei einem Wurf aus einer Bewegung bleibt der Puffer leer. Der letzte Schritt belegt höchstens 57 % der Zielzeit, bei einem Stepback läuft der Rest mit mindestens 1,26-fachem Tempo. Die Streckung endet regulär bei 91 %. Bei zu langem Halten sinkt die Figur zurück. Nach dem Abwurf dauert die Landung 360 ms. Bei späteren Online-Spielen muss der Server die Parameter vorgeben.

## Physische Green Releases

1. Der Wert entsteht an der Fußposition beim Übergang zu flight. Die Wurfzeit bestimmt den relativen Timingfehler. Innerhalb des Fensters wird kein Zufallswert gezogen. Ein normaler Wurf kann ebenfalls das Ziel erhalten.
2. Der Abwurfpunkt in `shots.ts` steuert die Ausholpose in `simulation/pose.ts` und die Startposition für Havok. Arme mit zwei Gelenken folgen dem kontrollierten Ball. Unter dem Brett verlagert sich die ganze Pose zur freien Seite. Bei sehr kurzem oder überlangem Halten vollendet die Figur die Streckbewegung vor dem ersten freien Physiktakt. Der Flugkörper wird beim Loslassen vorbereitet. In dieser Vorlaufphase bleibt seine Uhr negativ.
3. Die Flugdauer T wächst mit der Entfernung und wird auf ganze Schritte aufgerundet. Horizontal gilt v = Δs / T. Für die vertikale Geschwindigkeit gilt vᵧ = Δy / T + g (T + Δt) / 2. Der zusätzliche halbe Schritt gleicht die Geschwindigkeitsaktualisierung vor dem Positionsschritt aus. Keine lineare Dämpfung. Der steile Eintritt lässt Platz für Ballradius und Ring. Die Tests verwenden das tatsächliche Havok-WASM.
4. Ein verfehltes Ziel liegt vor oder hinter der Ringmitte. Auch dann bleiben Abpraller möglich. Havok berechnet den gesamten Flug inklusive Kontakt mit Boden, Brett und 24 Ringkapseln. Ein Treffer wird nie direkt aus dem Timing vergeben. Bei Abwärtsdurchquerung interpoliert die Regel den Schnitt mit der Ringebene und prüft den Abstand zur Mitte gegen Ringradius abzüglich Ball- und Drahtradius. Eine zweite, tiefere Ebene bestätigt den Durchgang. Ein Aufstieg durch die Öffnung sperrt den Versuch. Der Zustand ist an den Wurf gebunden. Nach dem Treffer reagiert das sichtbare Netz. Bei der Rückgabe interpoliert die Darstellung zur Dribbelposition.

## Darstellung und Lebenszyklus

Die FreeCamera liest Spieler, Korb, optional den freien Ball und im Match alle Akteure aus dem Fokus in `rendering/camera.ts`. Seitliche Projektion, Bildschutz, begrenzte Nachführung und Sichtfeld laufen unabhängig von den Regeln. Balanced schaut vom hinteren Halbfeld in Richtung +X. Beim Dribbeln gelten Höhe, Blickrichtung, Zielversatz und Abstand geteilt durch den begrenzten Zoom direkt. Der seitliche Schutz hält die Kamera zwischen Zaun und Korbständer. Beim Aufladen interpoliert die Kamera zum gemeinsamen Ausschnitt für Füße und Ring. Die Winkel der oberen und unteren Bildgrenze bestimmen per Intervallsuche die nötige Tiefe. Im Flug folgt die Neigung dem Ball. Die Kamera kann dabei die Füße ausblenden. Die Blickrichtung folgt der Kameraeinstellung und bleibt bei Drehungen der Figur stabil.

`rendering/district.ts` zeichnet eine eigene, um das Spielfeld gebogene Skyline, einen Fassadenatlas und ein Wandbild. Statische Umgebungsteile teilen Materialien. Einfache Körperteile werden je beweglichem Gelenk über Vertexfarben gebündelt. Die Darstellung nutzt Lichtverlauf und Schatten im Bodenmaterial, weiche Kontakte unter Ball und Figur sowie Nebel. Die Kollisionsgeometrie ist unverändert. Low, Medium, High und Ultra begrenzen Renderpixel auf 0,85 / 1,5 / 2,1 / 3 Millionen und die effektive Pixeldichte auf 1 / 1,4 / 1,6 / 2. Die niedrigste Grenze einschließlich Geräte-DPR gilt. Automatische Stufenwechsel und teurere Schatten bleiben bis zu vergleichbaren Gerätemessungen zurückgestellt.

`config/practice.ts` validiert Testprofile und Zahlenbereiche. `ui/developer.ts` verwaltet Regler, lokale Speicherung, Bericht und Textkopie. Der Durchschnitt verwendet aktive Zeit seit Messbeginn, das 95. Perzentil höchstens 600 letzte Bildintervalle. Die Draw Calls stammen aus Differenzen des Babylon-Engine-Zählers. Bei einem Engine-Update die Zählweise erneut prüfen. Keine Hardwareauslastung aus den FPS ableiten. Bei Pause wird der Zeitübergang übersprungen.

Wechsel der Figur entsorgen das alte Modell, Materialien werden wiederverwendet. Fokusverlust und Größenwechsel brechen gehaltene Eingaben ab. Beim endgültigen Verlassen endet die Render-Schleife, Listener werden abgemeldet, Physik und Engine freigegeben.

## Gemeinsames Match

src/match/model.ts hält Spieler, Spielregeln und vorläufige Werte. game.ts besitzt genau einen Matchball. Die Trainingssteuerung eines Akteurs liefert Bewegung, Dribbling und Wurfvorbereitung. Ausschließlich das Match startet und beendet freie Flüge. Das Match liefert Posen, Teams, Uhr und Ergebnis als unabhängige Zustandsbilder. ai.ts liefert zeitversetzte Entscheidungen. pad.ts und ui/arena.ts verarbeiten die Eingabe, ohne Punkte oder Treffer festzulegen.

Lokal setzt die Ansicht denselben Kern ein wie server/index.ts. Online läuft nur die Darstellung mit lokaler Vorhersage. src/network/protocol.ts koordiniert das Drahtformat. Die Regeln ignorieren Trainingswerte und Grafikeinstellungen. Der Server trennt Räume in eigene Havok-Welten. Ein Prozessneustart beendet Partien. Details stehen in NETWORK_PROTOCOL.md.
