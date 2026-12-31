# Prüfung in der Cloud

Node-Version siehe .nvmrc. Die Browserinitialisierung erfolgt auf Ubuntu-Runnern mit Playwright und Systemabhängigkeiten. In einer vorgerüsteten Cloud-Umgebung entfällt die Installation bereits verfügbarer Browser.

```sh
npm ci
npx playwright install --with-deps chromium webkit
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
git diff --check
git diff --cached --check
```

Vitest prüft Kader, OVR, Grenzen, Bewegung einschließlich 30/60/144-Hz-Vergleich, Ausdauer, Wurfzeit, Distanz, injizierten Zufall, Zustandswechsel, Abbruch und Reset. Der Integrationstest lädt echtes Havok-WASM im Babylon NullEngine. Fünf Profile durchlaufen je 56 Abwurfpositionen bis zur automatischen Rückgabe. Erwartet wird jeweils genau ein Korb mit dem richtigen Wert. Weitere 350 Versuche kombinieren fünf Profile mit 35 Positionen und je einer Kombination aus Green-Grenze und Flugbogengrenze. Zusammen sind das 630 vollständige Versuche. Tests für Boden, Ring und Brett prüfen reale Ablenkungen, Wertungen nach Kontakt sowie einen Ball, der von unten durch den Ring steigt und wieder fällt.

Die zusätzlichen Unit-Tests in `tests/unit/update.test.ts` prüfen Drift, Sprint an der Grenze, Bremsweg, Drehgeschwindigkeit, Dribbelhöhe, lange Frames, fünf Timingstufen, Übergang von der Hand zu Havok, langes Halten, Durchquerung des Rings und defekte Profile. Für Kamera A wird die Projektion von Füßen, Kopf und Ring an 15 Positionen bei vier Bildformaten geprüft. Ein weiterer Test begrenzt die Verfolgungsgeschwindigkeit und prüft den Reset. Verdeckung durch Bedienelemente und das Gefühl beim Schwenken bleiben Sichtprüfungen.

Der mehrsekündige Sprinttest positioniert die Figur zwischen Teilstrecken wieder auf freier Bahn. Damit wird über die gesamte Zeit gelaufen. Der separate Grenztest verlangt bei blockierter Bewegung Stillstand und Erholung.

Playwright startet den lokalen statischen Testserver auf Port 4174. Er akzeptiert ausschließlich Dateien aus dist unter /3v3-street/ und antwortet für fehlende Dateien mit 404. Es gibt keinen HTML-Fallback. Der Test prüft Netzwerkfehler, WASM-MIME-Typ, Reload, alle fünf Profile, FPS, Rotation, Training, Tastatur, Abbruch, Wurf, Punkte, Reset und Touch. Beide Browser prüfen außerdem das versteckte Testmenü, geänderte Werte, Neuladen, Export und Rücksetzen. Für das reproduzierbare Wurftiming steuert die Playwright-Uhr die Zeit. Es gibt keinen Zugang zum Verändern von Spielerposition oder Punktestand. Für die Fehleranzeige entzieht ein eigener Test WebGL.

Chromium und WebKit emulieren einzelne Touch-Eingaben. Mehrere echte Browser-Touchpunkte mit Abbruch laufen über das Chromium-spezifische DevTools-Protokoll. WebKit hat keine CDP-Sitzung. Auf einem Cloud-Rechner mit benutzerlokalen WebKit-Bibliotheken kann WEBKIT_EXECUTABLE_PATH auf den passenden Playwright-Starter zeigen. Im CI-Runner übernimmt das Playwright selbst.

## Erweiterungen in v0.1.2

- Die Matrix aus 630 vollständigen Green Releases läuft unverändert. Weitere 15 Fälle innerhalb der fünf profilbezogenen Integrationstests prüfen Sprint, Handwechsel und Stepback mit anschließendem Green Release und der richtigen Wertung. Alle 645 Versuche verwenden Havok.
- Die Dribbling-Tests prüfen 36 geordnete Move-Paare, Eingabefenster, Befehlssperren, Sprintübergang, Hände, Kosten, Regeneration, Rotation, Grenzen und den Vergleich bei 30, 60 und 144 Hz. Der Geometrietest misst bei 120 Kombinationen aus Profil, Move, Ausgangshand und Stand oder Sprint den Abstand der Ballmitte zu den transformierten Dreiecken beider Beine einschließlich Schuhen. Die Ballbahn wird je Simulationsschritt abgetastet. Andere Posen, Zwischenzeiten und eine Verdeckung in der 2D-Projektion bleiben visuell zu prüfen.
- Pro Kameraprofil werden 25 Positionen in vier Bildformaten kontrolliert. Die Browser prüfen Hilfsanzeige, Presets, lokale Speicherung, Export und die Kombination aus Behind the Back, Stepback und Dreier. Chromium prüft zusätzlich den Gestenabbruch und das Abheben nur eines von drei Fingern.

### Performance in der Cloud

Chromium mit SwiftShader bei 844 × 390, DPR 1 und Medium. Jeweils frischer Browser, gleicher lokaler Server, Startpunkt mit Philipp. Drei Sekunden Vorlauf und jeweils 40 Bildintervalle, Reihenfolge v0.1.1, v0.1.2, v0.1.2, v0.1.1. Die ersten beiden Spalten fassen jeweils 80 Intervalle zusammen. Der gesonderte Lauf mit wiederkehrenden Eingaben enthält 40 Intervalle.

| Messwert                         | v0.1.1 Stand | v0.1.2 Stand | v0.1.2 Moves |
| -------------------------------- | -----------: | -----------: | -----------: |
| FPS                              |         5,30 |         4,86 |         4,32 |
| Bildzeit Median                  |    183,20 ms |    195,65 ms |    200,00 ms |
| Bildzeit p95                     |    297,60 ms |    293,10 ms |    400,70 ms |
| Skriptzeit pro Bild              |      1,93 ms |      2,82 ms |      3,38 ms |
| JS-Heap nach Speicherbereinigung |     13,47 MB |     13,54 MB |     13,57 MB |
| Bis Starttaste bereit            |     1.238 ms |     1.274 ms |     1.301 ms |
| Zeichenaufrufe und aktive Meshes |      36 / 36 |      36 / 36 |      36 / 36 |

Die JavaScript-Einstiegsdatei wächst komprimiert von 316,15 auf 320,29 kB. Der Test zeigt eine niedrigere mittlere Bildrate bei unveränderter Zahl der Zeichenaufrufe. Der Heap ist nur ein Ausschnitt des Speicherbedarfs. Die Stichprobe erlaubt keine Aussage über dauerhafte Speicherlecks, Wärmeentwicklung oder die 60-FPS-Zielmarke auf einem iPhone. Die Aufzeichnung mit vorgegebener Testuhr wird getrennt von diesen Messungen erstellt.

## iPhone-Abnahme nach Freigabe

1. Die freigegebene Test-URL in Safari öffnen, in der Auswahl die Versionsnummer v0.1.2 prüfen und ohne Vollbild ins Querformat drehen. Beide Ausrichtungen und Safe Areas prüfen. Im Hochformat muss der Drehhinweis erscheinen.
2. Alle fünf Profile wechseln und Größen, Farben, OVR und Werte vergleichen. FPS einschalten. Das freie Training mit Philipp beginnen.
3. Links ziehen und rechts sprinten. An allen Rändern Kamera, Korb, Joystick und Spielfeldgrenze beobachten. Bis zur Erschöpfung sprinten, weitergehen und Erholung prüfen.
4. Wurf halten, nach ungefähr einer Sekunde im grünen Bereich loslassen. Am Start drei Punkte, innerhalb des Bogens zwei erwarten. Zu frühes und spätes Loslassen probieren. Rückgabe und Einzelwertung beobachten. Paul und Tim vergleichen.
5. Mit mehreren Fingern gleichzeitig bewegen, sprinten und werfen. Während des Haltens Safari verlassen und zurückkehren. Es darf kein Eingabestatus hängen bleiben. Während des Fluges zurücksetzen. Auswahl öffnen und neu laden.
6. Über **?** die Dribbling-Hilfe öffnen. Alle sechs Aktionen zunächst einzeln und dann aus dem Sprint testen. Links und rechts wischen, Kreise in beiden Richtungen ziehen. Behind the Back mit Stepback kombinieren und noch während des Schritts den Wurf halten. Auf Handwechsel, mögliche Überschneidungen und Rutschen der Füße achten. Bei leerer Ausdauer normal weiterlaufen.
7. Zweimal auf Punkte tippen, die Kamera-Voreinstellungen vergleichen und den Bildausschnitt an beiden Grundlinienenden prüfen. Auf Ausholschritt am Brett, Übergang zur Landung, Ballkontakt und Lesbarkeit des Wurfbalkens achten.
8. Unter Performance pro Auflösung eine neue Messung starten und das Menü schließen. Dieselbe Strecke mit Stand, Sprint, Richtungswechsel und Würfen wiederholen. Messwerte kopieren, alle Testeinstellungen zurücksetzen, dann neu laden und die Ausgangswerte prüfen.
9. Gerät, iOS-Version, Ladezeit, Bildrate nach fünf Minuten und Auffälligkeiten mit den Schritten zum Nachstellen melden. Browser-Emulation kann Temperatur, reale GPU, Safari-Gesten und Fingerergonomie nicht verifizieren.
