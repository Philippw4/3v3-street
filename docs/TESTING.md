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

Playwright startet den lokalen statischen Testserver auf Port 4175. Er akzeptiert ausschließlich Dateien aus dist unter /3v3-street/ und antwortet für fehlende Dateien mit 404. Es gibt keinen HTML-Fallback. Der Test prüft Netzwerkfehler, WASM-MIME-Typ, Reload, alle fünf Profile, FPS, Rotation, Training, Tastatur, Abbruch, Wurf, Punkte, Reset und Touch. Beide Browser prüfen außerdem das versteckte Testmenü, geänderte Werte, Neuladen, Export und Rücksetzen. Für das reproduzierbare Wurftiming steuert die Playwright-Uhr die Zeit. Es gibt keinen Zugang zum Verändern von Spielerposition oder Punktestand. Für die Fehleranzeige entzieht ein eigener Test WebGL.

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

## iPhone-Training nach Freigabe

1. Die freigegebene Test-URL in Safari öffnen, in der Auswahl die Versionsnummer v0.2.0 prüfen und ohne Vollbild ins Querformat drehen. Beide Ausrichtungen und Safe Areas prüfen. Im Hochformat muss der Drehhinweis erscheinen.
2. Alle fünf Profile wechseln und Größen, Farben, OVR und Werte vergleichen. FPS einschalten. Das freie Training mit Philipp beginnen.
3. Links ziehen und rechts sprinten. An allen Rändern Kamera, Korb, Joystick und Spielfeldgrenze beobachten. Bis zur Erschöpfung sprinten, weitergehen und Erholung prüfen.
4. Wurf halten, mit Philipp nach ungefähr 700 ms im grünen Bereich loslassen. Am Start drei Punkte, innerhalb des Bogens zwei erwarten. Zu frühes und spätes Loslassen probieren. Rückgabe und Einzelwertung beobachten. Paul und Tim vergleichen. Unter Training Wurftempo 0,70×, 1,00× und 1,25× wählen und jeweils den nächsten Wurf, die JSON-Kopie und das Neuladen prüfen.
5. Mit mehreren Fingern gleichzeitig bewegen, sprinten und werfen. Während des Haltens Safari verlassen und zurückkehren. Es darf kein Eingabestatus hängen bleiben. Während des Fluges zurücksetzen. Auswahl öffnen und neu laden.
6. Über **?** die Dribbling-Hilfe öffnen. Die zwölf kontextabhängigen Moves durch Antippen aus verschiedenen Situationen und die sechs direkten Trainingsaktionen zunächst einzeln und dann aus dem Sprint testen. Links und rechts wischen, Kreise in beiden Richtungen ziehen. Behind the Back mit Stepback kombinieren und noch während des Schritts den Wurf halten. Auf Handwechsel, mögliche Überschneidungen und Rutschen der Füße achten. Bei leerer Ausdauer normal weiterlaufen.
7. Zweimal auf Punkte tippen, die Kamera-Voreinstellungen vergleichen und den Bildausschnitt an beiden Grundlinienenden prüfen. Auf Ausholschritt am Brett, Übergang zur Landung, Ballkontakt und Lesbarkeit des Wurfbalkens achten.
8. Unter Performance pro Auflösung eine neue Messung starten und das Menü schließen. Dieselbe Strecke mit Stand, Sprint, Richtungswechsel und Würfen wiederholen. Messwerte kopieren, alle Testeinstellungen zurücksetzen, dann neu laden und die Ausgangswerte prüfen.
9. Gerät, iOS-Version, Ladezeit, Bildrate nach fünf Minuten und Auffälligkeiten mit den Schritten zum Nachstellen melden. Browser-Emulation kann Temperatur, reale GPU, Safari-Gesten und Fingerergonomie nicht verifizieren.

## Task 005 · Online-Alpha

npm test baut den Node-Server vor Vitest. Playwright startet danach den Produktionsserver mit Test-Seed auf Loopback-Port 8787 und das statische dist unter 4175/3v3-street/. Die Verwendung eines Seeds betrifft nur die Zufallsreihe. Zeitablauf, CPU-Gegner, Siegbedingung, Netzwerk und Havok bleiben aktiv. End-to-End zusätzlich einzeln mit `npx playwright test online.spec.ts --project chromium`. CAPTURE=1 zeichnet die Partie des ersten Browsers auf. Ordner test-results bei Bedarf sichern, bevor ein weiterer Playwright-Lauf ihn leert.

Die erste vollständige 3v3-Partie auf Schwer mit zwei getrennten Chromium-Kontexten endete 22 zu 11 nach 180,72 Spielsekunden. 3158 Zustandspaare mit identischem Zeitstempel stimmten im Ergebnis überein. Verbindungsabbruch über Schließen eines echten WebSockets, Umschalten des zweiten Slots auf KI und zurück, Bewegungen, automatische Partie mit Tasteneingaben, gemeinsame Ergebnisanzeige und Neustart bei 0 zu 0 geprüft. Die vier KI-Figuren steuerten insgesamt 15 Punkte bei. Browser liefen auf derselben Maschine. Kein iPhone- oder Internetnachweis.

### Parallele Lobbys im ersten Messlauf

Linux-Test mit `node tests/load.mjs` nach dem Serverbuild. Sechs 3v3-Räume mit zwei Skriptclients und vier Bots je Raum gleichzeitig für 30 Sekunden. Anwendungsseitige Verzögerung in beide Richtungen. Letztes Profil mit 15–115 ms variabler Verzögerung je Richtung und 81 ausgelassenen Empfangsbildern. Die Transportverzögerungen sind künstlich. Keine Aussage über Funkqualität oder TCP-Paketverluste. Eingabe bis Empfang einer Bestätigung einschließlich nächstem Serverbild. Kleine Stichprobe mit 13–19 Bestätigungen je Profil.

| RTT-Vorgabe ms | Bestätigung Median ms | P95 ms | P95 Abstand ms | verglichene Zustandspaare |
| -------------- | --------------------: | -----: | -------------: | ------------------------: |
| lokal          |                    56 |    157 |            109 |                       535 |
| 50             |                   120 |    166 |            110 |                       534 |
| 100            |                   152 |    235 |            113 |                       533 |
| 150            |                   213 |    437 |            113 |                       533 |
| 250            |                   352 |    569 |            135 |                       530 |
| variabel       |                   184 |    483 |            155 |                       449 |

Kein abweichender Punktestand in diesen Paaren. Jedes Profil enthielt Zustände mit Move, Passziel, erfolgreichem Timing und Punkten. Unter Parallelbelastung etwa 17,6 Bilder/s und 17,3–17,6 kB/s JSON pro Client, ohne Protokoll-Overhead. Serverprozess am Ende 106,49 MiB RSS, etwa 21,3 Prozent eines logischen CPU-Kerns im Messfenster. Messung mit /proc bei 100 Ticks/s und 4096 Byte pro Seite. Danach null Räume per Health-Endpunkt. Die Grenze belastbarer Messungen liegt bei sechs parallelen Räumen. Kein Nachweis der maximalen Kapazität. Mehrere hundert Millisekunden bis zur Bestätigung beeinträchtigen Steals, Pässe und Blocks. Zeitkompensation beim Wurf ist bewusst begrenzt.

### Abschlussprüfung der Ballübergabe und aller Spielgrößen

- Simulationsschritte im Abstand von 1/120 s prüfen für einen direkten Doppelpass einen freien Ball während des Flugs, anschließend genau den jeweiligen Empfänger, Ballkontakt am Fangpunkt, eine Wegstrecke unter 32 cm pro Schritt und je genau einen zusätzlichen Pass ohne falsche Steals, Assists, Punkte oder Ballverluste. Separat werden abgebrochene und vorgemerkte Pässe geprüft.
- Zwei mobile Chromium-Kontexte im zweiten Online-Test. Erster Fang durch Spieler 2 bei 17,77 s und Rückgabe an Spieler 1 bei 19,48 s. Beide Seiten sahen beide Annahmen. Alle 87 zeitgleichen Live-Zustände stimmten im Besitz überein. Auf den beiden Flugbahnen stimmten auch Ball, quantisierte Posen inklusive Fußarbeit und Passzähler überein. Verglichen wurden dekodierte Netzwerknachrichten. Interpolierte Bildschirmbilder hängen von der jeweiligen Bildrate ab.
- Die erneute vollständige 3v3-Partie auf Schwer mit Philipp, Wolfgang und Tim gegen drei Bots endete 22 zu 8 nach 180,69 Spielsekunden. Alle 3358 zeitgleichen Zustandspaare zeigten identische Punkte. KI-Übernahme, Rückkehr und Revanche bei 0 zu 0 erfolgreich. Die Browser-Eingaben sind automatisiert. Bei Echtzeit-Eingaben kann trotz festem Seed ein anderer Verlauf entstehen.
- Mit `node tests/duels.mjs` liefen zwei zusätzliche Räume ohne KI auf Loopback. Das 1v1 und das 2v2 endeten jeweils 21 zu 0. Alle zwei bzw. vier Clients meldeten je Spiel denselben Endzeitpunkt und Punktestand. Die Skripte schießen ohne aktive Verteidigung. Sie prüfen den vollständigen Spielablauf und die Synchronität.
- 39 statische Produktionsdateien unter /3v3-street/ bytegenau per HTTP verglichen, einschließlich MIME-Typ für WASM und Manifest. Vier erwartete 404-Antworten. Ein separater Build mit der reservierten Beispieldomain wss://example.invalid/ enthielt diese URL und verwendete denselben Unterpfad. Die Workflow-Prüfung akzeptierte zwei gültige Root-Schreibweisen und wies vier falsche Eingaben ab. Die echte WSS-Verbindung steht aus.

### Dribbling und Grafik

Der Kontexttest deckt die zwölf Moves ab. Die Geometrieprüfung untersucht pro Profil zwölf Moves, beide Ausgangshände und drei Anläufe, also 360 Kombinationen. Geprüft werden Ballmitte, Radius und transformierte Mesh-Dreiecke für Beine und Rumpf mit einem Zeitabstand von 1/120 s. Bei Überlagerung in der Kameraprojektion kann eine Figur trotzdem die Sicht auf den Ball verdecken. Eine Beurteilung der Fußarbeit und des Spielflusses durch Menschen bleibt erforderlich.

Beim 3v3 auf 740 × 360 waren Korb, eigener Charakter und Bodenring sichtbar. Einzelne Figuren können einander verdecken. Am rechten Flügel liegen Tasten teilweise über dem Spielgeschehen. Die Bedienfelder lassen sich vor der Partie verschieben und skalieren. Unter iOS beide Ausrichtungen und die Bedienelemente außerhalb der Sensorinsel prüfen.

### Abschlussmessung

Chromium mit SwiftShader, lokales 3v3 mit sechs Figuren, 844 × 390, Medium. Die Starttaste war nach 3,40 s bereit, Havok benötigte 256,1 ms. Bei 41 vollständigen Bildintervallen 1,52 FPS, Bildzeit im Median 603,9 ms, p95 1077,2 ms. Median 117 Draw Calls und 0,2 ms Animationszeit je Bild (p95 2,0 ms). JavaScript-Heap im Menü 24,38 MB, im Spiel 24,56 MB, nach Verlassen und erzwungener Speicherbereinigung 17,66 MB. Der Heap erfasst nicht den gesamten Grafik- und WASM-Speicher. In der 24-Spiele-Serie entfielen 1717 ms auf 98.656 Havok-Schritte und 909 ms auf KI-Aufrufe über 3208,8 simulierte Sekunden. Zeitmessung auf dem Cloud-Rechner. Für 60 FPS auf einem iPhone fehlt ein Gerätenachweis.

Sechs gleichzeitige Räume, zwölf Clients, 30 Sekunden. 3223 verglichene Zustandspaare ohne abweichende Punktestände bei 84 absichtlich ausgelassenen Empfangsbildern. Die Serverrate lag bei 18,3 bis 18,4 Bildern/s und die Nutzlast bei 18,7 bis 18,9 kB/s je Client. Serverprozess mit 100,57 MiB RSS und 41,9 % eines CPU-Kerns. Danach null Räume. Keine Messung am Gratis-Host.

| RTT-Vorgabe ms | Bestätigung Median ms | P95 ms | P95 Bildabstand ms | Zustandspaare |
| -------------- | --------------------: | -----: | -----------------: | ------------: |
| lokal          |                    52 |     95 |                 70 |           553 |
| 50             |                    98 |    560 |                 76 |           552 |
| 100            |                   147 |    841 |                 73 |           551 |
| 150            |                   195 |    929 |                 77 |           551 |
| 250            |                   298 |    753 |                 81 |           550 |
| variabel       |                   196 |    441 |                128 |           466 |

Nur 9 bis 14 gemessene Eingabebestätigungen je Profil, p95 kann daher einem einzelnen Ausreißer entsprechen. Bei 150 ms simulierter RTT kamen einzelne Bestätigungen erst nach 929 ms. In den Profilen mit 50 und 150 ms wurde in diesem kurzen Lauf kein grünes Timing registriert. Die längeren Vollspiele und die Tests des Wurfsystems separat bewerten. Kein belastbarer Kapazitätsnachweis für den Gratis-Tarif.

### Isolierter Deployment-Test

Git-Archiv e8eacb9 in einem neuen Verzeichnis. Serveraufbau und Start direkt mit den Befehlen und Umgebungswerten aus render.yaml, Paketcache für die Installation, PORT und HOST auf Loopback. Über einen lokalen TLS-Proxy mit kurzlebigem Testzertifikat und aktivierter Zertifikatsprüfung lieferte /health per HTTPS ok und alpha-2. Der Server wies eine inkompatible Version ab. Zwei WSS-Clients mit dem konfigurierten Pages-Origin eröffneten ein Spiel mit vier Bots und erhielten denselben ersten Zustand. Nach explizitem Verlassen null Räume. Separater Vite-Build mit wss://example.invalid/ erfolgreich. Dies prüft die technische Konfiguration vor dem echten Test in Frankfurt. Keine öffentliche Verbindung oder Buchung.

### Wiederholung nach Anpassung des sicheren Bereichs

Auf e8eacb9 endete das 3v3 auf Schwer 18 zu 21 nach 164,25 simulierten Sekunden. Alle 3069 Vergleiche der Spielstände stimmten überein. Tim erzielte sechs Punkte für A und die gegnerische KI gewann. KI-Übernahme, Rückkehr und Revanche bei 0 zu 0 liefen erneut durch. Im separaten Doppelpass bestätigten beide Browser die Annahmen bei 12,46 und 14,63 s. 66 gemeinsame Live-Zustände ohne abweichenden Ballbesitz, Posen und Ballkoordinaten während der Pässe identisch. 39 Dateien erneut mit dem ausgelieferten Testbuild verglichen.

Der vollständige Lauf nach dem letzten Eingriff ins Menü bestand mit Node 24.22.3 und sauberer Installation aus dem npm-Cache. ESLint, Prettier, TypeScript, 143 Vitest-Fälle in elf Dateien, Server- und Clientbuild sowie 24 Playwright-Fälle in 12,2 Minuten erfolgreich. 14 in Chromium einschließlich beider Online-Tests und zweier zusätzlicher Mehrfingerfälle, 10 in WebKit. Keine Hardwareabnahme. Die Warnung über die Größe des JavaScript-Einstiegs bleibt bestehen (337,34 kB gzip).

Für die Veröffentlichung prüft ein zusätzlicher Test in Chromium und WebKit den Produktionsbuild unter einem simulierten öffentlichen Host ohne Serveradresse. Er verlangt Online-Info ohne Gastformular und ein startbares KI-Spiel. Beide Browser bestanden den gezielten Lauf.

## Task 006 · v0.2.1

`npm ci`, Lint, Typprüfung, beide Builds und 151 Tests in 13 Dateien bestanden. Der Vite-Build meldet weiterhin einen großen JavaScript-Chunk. Details zur Vergleichsmessung, Last und echten Render-Daten in [PERFORMANCE.md](PERFORMANCE.md). Alle 24 Ligapartien beendet. Mit `node tests/duels.mjs` wurden drei vollständige WS-Partien mit zwei, vier und sechs Skriptclients ohne Bots gespielt. Alle Clients meldeten je Spiel denselben Endstand 21 zu 0 nach 34,758 / 34,858 / 34,950 s. Skripte werfen gezielt im grünen Bereich. Dieser Test prüft den Gleichlauf und erlaubt keine Aussage zum Balancing.

`npm run test:e2e` prüft Chromium und WebKit, darunter die dokumentierten privaten Browserpartien, Reconnect, Revanche, PWA und Training. refinement.spec.ts prüft alle fünf Profile auf sechs Viewports von 568 × 260 bis 1024 × 768, misst Überlappungen und erzeugt Screenshots aus lokalem 3v3 mit kontrollierter Browserzeit und festem Zufallswert für den Startbesitz. Die manuelle Auswahl verwendet in Chromium echte Browser-Touchereignisse über CDP und in WebKit einen Zeiger. Den Endstatus am jeweiligen CI-Lauf prüfen. Browserautomation ersetzt keinen Gerätetest mit iOS-Browserleisten, echter Touchlatenz und Mobilfunk.

## 007 · Abnahmen

- Die reguläre Vitest-Suite enthält die zehn Einzelduelle und je 15 Teambegegnungen. Für jedes fehlende Profil im 2v2 bzw. jedes gespiegelte Profil im 3v3 werden alle drei Aufteilungen der übrigen vier Profile gespielt. Die Seeds 47 und 193 mit beiden Startteams, umgekehrten Slots und allen vier Stufen ergeben 640 Partien. Mit `BALANCE=/tmp/league.jsonl npm test` werden die Resultate an eine Datei angehängt. Für einen unabhängigen Lauf einen frischen Dateinamen wählen.
- `node tests/ratings.mjs` prüft das Produktziel 850 und 85 separat. Der aktuelle Zahlenauftrag widerspricht diesem Ziel für Wolfgang und Paul. Die regulären Kadertests sichern die vorgegebenen Werte. Vor einer Freigabe den Widerspruch entscheiden und die Abnahme wiederholen.
- `npm run build:server && npm run build` ohne öffentliche Servervariable, dann `npm run test:e2e`. Der kontrollierte Test mit je zwei Abschlüssen pro Gast verwendet zusätzlich den separaten Testprozess auf 127.0.0.1 Port 8788. Nur dort werden Aufstellung und Anlauf vorgegeben. Der vollständige 3v3-Test mit Reconnect, Bot-Übernahme und Revanche verwendet Port 8787 mit regulärer KI.
- `node tests/duels.mjs` vergleicht Ergebnisse der privaten Modi. `node tests/load.mjs` testet sechs Räume. `LP_NUM_THREADS=2 node tests/performance.mjs` misst Chromium auf dem Cloud-Rechner ohne parallele Lasttests. Die Mindestprüfung für das Paketformat nutzt 1.400 Byte je regulärem Stand im 3v3-Mittel und 600 Schritte in höchstens fünf Sekunden. Diese Grenze umfasst weder Endstatistiken noch ein Mobilgerät.
