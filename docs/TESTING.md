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

## Task 004 · v0.1.3

- Ausgangsstand 4103073 mit 75 Vitest- und 16 Browserfällen. Neuer Stand mit 91 Vitest- und 18 Browserfällen, davon zehn Chromium und acht WebKit. Die beiden Mehrfingerfälle verwenden CDP. WebKit testet auch das neue Wurftempo mit Speicherung, Export, Wurf nach Reload und Reset.
- Die 645 Versuche mit Havok werden durch zehn weitere Green Releases nach Behind the Back und Stepback bei beiden Tempogrenzen ergänzt. Alle 655 werden bis nach der Rückgabe geprüft. Zusätzlich 270 Kombinationen aus sechs Moves, fünf Profilen, drei Tempi und drei Bildraten an der frühen Green-Grenze. Körperpose, Ballstart und Wertung verwenden dieselbe Uhr.
- Die 180 Abstandsprüfungen decken je fünf Profile, beide Ausgangshände, sechs Moves und drei Anläufe ab. Geprüft werden beide Beine mit Schuhen und die direkt am Rumpf befestigten Meshes. Es handelt sich um Abtastungen je 1/120 s. Nicht jede mögliche Stickfolge oder jede Zwischenpose ist erfasst.
- Kameraprüfungen mit vier Seitenverhältnissen, fünf Übergangsstufen und 25 Positionen je Preset. Beim Wurf müssen Füße, Kopf und Ring in den Zielausschnitt passen. Beim normalen Dribbeln gilt die Nähe zum Spieler. Bei hoher Flugbahn können die Füße kurz aus dem Bild geraten. Drei Aufnahmen am gleichen Startpunkt und eine Aufnahme mit kontrollierter Spieluhr zeigen die Unterschiede.
- 34 Build-Dateien per HTTP bytegenau mit dist verglichen. Alle HTML- und CSS-Referenzen, WASM-MIME und vier erwartete 404-Antworten geprüft. Hauptpaket rund 321 kB gzip. Die Vite-Warnung zu großen Chunks bleibt bestehen.

### Messungen

Chromium mit SwiftShader auf dem Cloud-Rechner, 844 × 390, DPR 1, Medium. Lokaler statischer Server, neuer Browser je Lauf, Philipp, drei Sekunden Vorlauf. Je Spalte 80 Bildintervalle, je 40 pro Lauf. Im Stand sowie bei wiederkehrenden Eingaben war die Reihenfolge alt, neu, neu, alt. Die Vergleichsbasis stimmt in allen 34 Build-Dateien mit dem Pages-Commit 9a3663d überein. Die erste Messreihe für v0.1.3 lief vor der abschließenden seitlichen Begrenzung am Korbständer und dem Verschieben der Ballhöhen in die Konfiguration. Der zweite Move-Vergleich verwendet den finalen Build. Das Intervall der simulierten Tastaturaktionen beträgt 750 ms.

| Messwert          | 0.1.2 Stand | 0.1.3 Stand | 0.1.2 Moves | 0.1.3 Moves |
| ----------------- | ----------: | ----------: | ----------: | ----------: |
| FPS               |        3,99 |        4,16 |        6,11 |        4,70 |
| Median in ms      |       225,6 |       221,5 |       169,6 |       194,0 |
| p95 in ms         |       373,9 |       320,9 |       190,7 |       320,0 |
| Skript in ms/Bild |        4,58 |        3,77 |        2,57 |        4,51 |
| Start in ms       |        1496 |        1448 |         936 |        1137 |
| JS vorher in MB   |       13,23 |       13,31 |       13,47 |       13,46 |
| JS am Ende in MB  |       14,53 |       15,39 |       15,12 |       14,14 |
| JS nach GC in MB  |       13,51 |       13,51 |       13,61 |       13,64 |
| Draw Calls        |          36 |          32 |          36 |          36 |

Die beiden Move-Läufe ergaben 5,90 und 6,34 FPS mit v0.1.2 sowie 4,25 und 5,25 FPS mit v0.1.3. Bei aktiven Moves sinkt der gemessene Durchsatz damit um rund 23 %, obwohl die Zahl der Zeichenaufrufe gleich bleibt. Die Hauptthread-Zeit der isolierten Pose erklärt diese Differenz nicht. Die konkrete Ursache ist offen. Vor einer Performance-Abnahme auf dem iPhone dieselbe Folge mit Balanced und Wide bei identischer Grafikstufe vergleichen. Die FPS ergeben sich aus der Summe der Bildintervalle. Die Heap-Stichproben erfolgen vor und nach dem Messfenster sowie nach erzwungener Speicherbereinigung. Die Werte erfassen weder den gesamten WASM- und GPU-Speicher noch die Dauer einzelner GC-Pausen. Die kurze Messung im Software-Renderer erlaubt keine Aussage über dauerhaft stabile 60 FPS. Eine geringere Zahl von Draw Calls im Stand passt zum engeren Bildausschnitt.

Separater Vergleich mit Node und Babylon NullEngine ohne Bildausgabe. Median der Hauptthread-CPU-Zeit aus sieben Durchläufen nach zwei Aufwärmrunden. Eine Geste umfasst Start, Bewegung und Abschluss. Der Physiklauf startet alle 130 Schritte einen neuen Flug. Keine dieser Messungen erfasst die Touch-Latenz eines iPhones.

| Mikrosekunden pro Aufruf | 0.1.2 | 0.1.3 |
| ------------------------ | ----: | ----: |
| Simulation               |  0,27 |  0,40 |
| Simulation und Pose      |  0,80 |  1,25 |
| Gelenke                  |  1,14 |  0,57 |
| Wischgeste               |  0,40 |  0,27 |
| Havok mit Flugstart      |  9,23 | 12,31 |

## iPhone-Abnahme nach Freigabe

1. Die freigegebene Test-URL in Safari öffnen, in der Auswahl die Versionsnummer v0.1.3 prüfen und ohne Vollbild ins Querformat drehen. Beide Ausrichtungen und Safe Areas prüfen. Im Hochformat muss der Drehhinweis erscheinen.
2. Alle fünf Profile wechseln und Größen, Farben, OVR und Werte vergleichen. FPS einschalten. Das freie Training mit Philipp beginnen.
3. Links ziehen und rechts sprinten. An allen Rändern Kamera, Korb, Joystick und Spielfeldgrenze beobachten. Bis zur Erschöpfung sprinten, weitergehen und Erholung prüfen.
4. Wurf halten, mit Philipp nach ungefähr 700 ms im grünen Bereich loslassen. Am Start drei Punkte, innerhalb des Bogens zwei erwarten. Zu frühes und spätes Loslassen probieren. Rückgabe und Einzelwertung beobachten. Paul und Tim vergleichen. Unter Training Wurftempo 0,70×, 1,00× und 1,25× wählen und jeweils den nächsten Wurf, die JSON-Kopie und das Neuladen prüfen.
5. Mit mehreren Fingern gleichzeitig bewegen, sprinten und werfen. Während des Haltens Safari verlassen und zurückkehren. Es darf kein Eingabestatus hängen bleiben. Während des Fluges zurücksetzen. Auswahl öffnen und neu laden.
6. Über **?** die Dribbling-Hilfe öffnen. Alle sechs Aktionen zunächst einzeln und dann aus dem Sprint testen. Links und rechts wischen, Kreise in beiden Richtungen ziehen. Behind the Back mit Stepback kombinieren und noch während des Schritts den Wurf halten. Auf Handwechsel, mögliche Überschneidungen und Rutschen der Füße achten. Bei leerer Ausdauer normal weiterlaufen.
7. Zweimal auf Punkte tippen, die Kamera-Voreinstellungen vergleichen und den Bildausschnitt an beiden Grundlinienenden prüfen. Auf Ausholschritt am Brett, Übergang zur Landung, Ballkontakt und Lesbarkeit des Wurfbalkens achten.
8. Unter Performance pro Auflösung eine neue Messung starten und das Menü schließen. Dieselbe Strecke mit Stand, Sprint, Richtungswechsel und Würfen wiederholen. Messwerte kopieren, alle Testeinstellungen zurücksetzen, dann neu laden und die Ausgangswerte prüfen.
9. Gerät, iOS-Version, Ladezeit, Bildrate nach fünf Minuten und Auffälligkeiten mit den Schritten zum Nachstellen melden. Browser-Emulation kann Temperatur, reale GPU, Safari-Gesten und Fingerergonomie nicht verifizieren.
