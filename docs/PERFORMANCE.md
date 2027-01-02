# Messprotokoll v0.2.1

## A · Ausgangslage

Die Bäume von main 092147b und dem Serverstand 5111f28 stimmen überein. Alle 39 veröffentlichten Dateien von Pages c33b9be wurden verglichen. Der ausstehende öffentliche Chromium-Test mit zwei Kontexten ergab 170 übereinstimmende Frames, sechs Plätze und einen wieder freigegebenen Raum. Git-Bundle mit main und gh-pages separat gesichert.

Nach npm ci, npm run build:server und npm run build ohne VITE_SERVER_URL mit freien Ports 4175 und 8787 ausführen. Für v0.2.0 das Skript aus Commit A verwenden.

    LP_NUM_THREADS=2 node tests/performance.mjs

Chromium mit SwiftShader in der Cloud, 844 × 390, DPR 1, mittlere Grafik, Normal, eine Eingabequelle plus KI im Match, online über lokalen WS. Je drei Anlaufintervalle und 24 rAF-Intervalle, FPS aus Gesamtdauer, Median und p95 in ms, Median der WebGL-Aufrufe und geschätzten Dreiecke, CDP-Skriptzeit pro Frame inkl. Anlauf. Kurze Stichprobe mit variablem Spielverlauf und geteilter CPU. Keine Aussage zur Telefon-GPU oder Dauerstabilität. Heap-Endwert ist keine Messung der GC-Pausen.

| Modus    |  FPS | ms Median / p95 | Calls | Dreiecke | JS ms | Snapshots/s | kB/s ↓ |
| -------- | ---: | --------------: | ----: | -------: | ----: | ----------: | -----: |
| Training | 3,29 |       302 / 438 |    36 |    20564 |  4,80 |           – |      – |
| Lokal 1  | 2,42 |       367 / 657 |    53 |    32916 | 15,54 |           – |      – |
| Lokal 2  | 2,95 |       300 / 535 |    85 |    53212 |  7,19 |           – |      – |
| Lokal 3  | 2,07 |       458 / 668 |   117 |    74416 | 11,85 |           – |      – |
| Online 1 | 3,78 |       248 / 383 |    53 |    32916 |  3,94 |       18,32 |  10,11 |
| Online 2 | 2,58 |       384 / 568 |    85 |    53212 | 10,00 |       19,62 |  15,32 |
| Online 3 | 2,10 |       423 / 743 |   117 |    74416 |  7,80 |       18,32 |  18,48 |

Kontrolle mit laufender Simulation und unterdrückten WebGL-Draws ergab 59,08 FPS im Training und 60,51 lokal im 3v3. Hier dominiert Softwaregrafik auf der CPU. Die Engine verarbeitet pro zusätzlicher Figur rund 16 Draws. Bereits ohne Netz fällt die Bildrate stark. Die frühere 24-Spiele-Serie (TESTING) ergab rund 1,72 s Havok und 0,91 s KI für über 3200 s Spielzeit. Kein Beleg für eine dominierende Physik- oder KI-Last.

### Frankfurt Free

Render-Messfenster 01.01.2027, 18:12–23:30 UTC laut Cloud-Uhr, 60-s-Aggregate mit Ruhelücken. Spitzen der 42 CPU- bzw. 44 RAM-Werte lagen bei 0,0226 von 0,15 Kernen und 82,9 von 512 MiB. Keine Fehlerlogs im Fenster. HTTP- und Bandbreitenreihe ohne Werte. Health nach Inaktivität 27,42 s, warm 0,40 s, keine aktiven Räume am Prüfpunkt. Keine historische Lobby-Spitze verfügbar.

Kurze öffentliche WSS-Probe eines 3v3, 234 Frames in 11,67 s, 11,66 s Simulationszeit (rund 120 feste Schritte/s), 19,97 Snapshots/s, 19,46 kB/s Nutzdaten abwärts. 24 RTT-Proben einschließlich Abfrageintervall bis 40 ms ergaben Median 140 ms, Standardabweichung 16 ms. Snapshotabstände Median 49 ms, Standardabweichung 12 ms, Maximum 156 ms. Pro Tick benötigte Rechenzeit war in alpha-2 von außen nicht messbar. Kein Beleg für dauerhafte Serverüberlastung. Kaltstart betrifft vor allem den Einstieg.

70 ms Interpolationspuffer reichen bei solchen Lücken nicht durchgehend. Bildabhängige Vorhersagekorrektur, getrennte lokale Figur und Ball sowie das Abschneiden lokaler Zeitschritte oberhalb 250 ms können Ruckeln und Zeitverlust verstärken. 20 Hz alleine erklären die niedrigen FPS nicht. Wiederholte DOM-Updates, Zustandskopien und Serialisierung pro Empfänger sind vermeidbare Arbeit.

## E · Nachmessung

Jede Zelle liest sich von v0.2.0 nach v0.2.1. Dasselbe Skript, dieselbe Umgebung, je eine Messreihe. Die letzten beiden Spalten beziehen sich nur auf das neue System.

| Modus      |         FPS |     Median ms |        p95 ms | Draw Calls |      Dreiecke | JS ms neu | Heap MB neu |
| ---------- | ----------: | ------------: | ------------: | ---------: | ------------: | --------: | ----------: |
| Training   | 3,29 → 5,38 | 302,2 → 179,8 | 438,1 → 238,9 |    36 → 36 | 20564 → 11976 |      4,38 |       18,95 |
| Lokal 1v1  | 2,42 → 6,11 | 367,4 → 145,0 | 657,1 → 310,1 |    53 → 51 | 32916 → 17986 |      5,01 |       32,96 |
| Lokal 2v2  | 2,95 → 4,15 | 300,1 → 208,6 | 534,6 → 485,7 |    85 → 81 | 53212 → 28962 |     11,03 |       43,18 |
| Lokal 3v3  | 2,07 → 3,16 | 458,0 → 235,8 | 668,3 → 721,6 |  117 → 111 | 74416 → 40846 |     18,30 |       20,72 |
| Online 1v1 | 3,78 → 6,61 | 247,6 → 135,8 | 382,7 → 255,5 |    53 → 51 | 32916 → 17986 |      4,78 |       36,70 |
| Online 2v2 | 2,58 → 4,88 | 384,1 → 185,3 | 568,4 → 312,3 |    85 → 81 | 53212 → 28962 |      7,46 |       38,37 |
| Online 3v3 | 2,10 → 3,98 | 423,3 → 208,5 | 743,1 → 498,4 |  117 → 111 | 74416 → 40846 |     10,73 |       49,68 |

| Loopback |   Snapshots/s |  kB/s abwärts |
| -------- | ------------: | ------------: |
| 1v1      | 18,32 → 20,83 | 10,11 → 10,18 |
| 2v2      | 19,62 → 19,84 | 15,32 → 14,29 |
| 3v3      | 18,32 → 18,00 | 18,48 → 17,02 |

Die Kontrolle ohne WebGL-Draws kam auf 57,50 FPS im Training und 61,24 FPS im lokalen 3v3. Die Grafiklast ist gesunken. Bei sechs Figuren lokal bleiben 111 Draw Calls und erhebliche Ausreißer. Die Skriptzeit pro Bild steigt dort trotz weniger Geometrie. Vorher verlor der Client bei Bildern über 250 ms Simulationszeit, jetzt holt er im Vordergrund bis zu zwei Sekunden nach. Die kurzen Läufe erlauben keine isolierte Zuschreibung des JS-Anstiegs. Es gibt keinen Beleg für 60 FPS mit Grafik, insbesondere keine Messung auf einem iPhone.

## Änderungen und Einordnung

- Weniger Segmente an kleinen Rundungen, gemeinsame Team- und Schattenflächen, keine dynamischen Schattentexturen, nur zwei Lichter im Spiel, kein MSAA. Kanten können bei niedriger Auflösung stärker stufig wirken. Wiederverwendete Positions- und Projektionsvektoren, weniger UI-Neuaufbau. Kein Auslassen von Physikschritten je nach Grafikstufe. Havok arbeitet weiter nur bei freiem Ball, die Regelprüfung bleibt bei 120 Hz.
- Interpolation mit adaptivem Puffer, Winkel über den kurzen Weg, Fuß- und Ballbewegung auf derselben Zeitachse. Besitzwechsel übernehmen den aktuellen Stand. Begrenzte lokale Prognose, zeitbasierte Korrektur und Nachsenden der letzten Stickrichtung. Die Prognose ist eine Annäherung, insbesondere bei Körperkontakt. Keine clientseitige Entscheidung über Treffer oder Besitz.
- Pro Raum ein serialisierter Snapshot für alle Empfänger, gerundete Werte, individuelle Bestätigungen, Messung pro Raum und keine wiederholte Neutralisierung bereits ruhender Eingaben. Die Snapshot-Zielrate bleibt 20 Hz. Der kompaktere Zustand senkt die Menge pro Frame. Die tatsächliche Rate und der Spielverlauf beeinflussen den Durchsatz.
- F8 oder Doppeltipp auf den Spielstand öffnet den Entwicklermodus. Performance zeigt aktuelle und mittlere FPS, Framezeit, p95, RTT, Jitter, Server-Hz, mittlere Rechenzeit pro Tick, Snapshots/s, aktive Figuren, Grafikstufe und Netzprobleme. Anzeige einschalten und schließen, zum Export erneut öffnen und Kopieren verwenden. n/v bedeutet nicht verfügbar. Die Physik-Schrittweite ist keine CPU-Messung.

## Lasttest des neuen Servers

Mit `node tests/load.mjs` nach dem Serverbuild. Sechs lokale 3v3-Räume mit jeweils zwei Skriptclients und vier Bots für rund 30 s. Zusätzliche Verzögerung in beide Richtungen. Letzte Zeile mit zufälliger Verzögerung von 15–115 ms pro Richtung und jedem 13. Frame clientseitig verworfen. Bestätigungszeiten umfassen den Weg bis zum nächsten Snapshot.

| Zusatz-RTT ms | Tick/s | ms/Tick | Snap/s | kB/s je Client | ACK p50/p95 ms | Abstand p95 ms | Paare | Abweichungen |
| ------------- | -----: | ------: | -----: | -------------: | -------------: | -------------: | ----: | -----------: |
| 0             | 119,98 |  0,3670 |  19,14 |          18,38 |          49/67 |             59 |   578 |            0 |
| 50            | 119,98 |  0,1206 |  19,17 |          18,40 |         94/156 |             60 |   578 |            0 |
| 100           | 119,99 |  0,1036 |  19,19 |          18,49 |        149/154 |             60 |   577 |            0 |
| 150           | 119,99 |  0,1097 |  19,18 |          18,52 |        195/312 |             69 |   576 |            0 |
| 250           | 119,98 |  0,1406 |  19,22 |          18,43 |        295/352 |             72 |   575 |            0 |
| variabel      | 119,99 |  0,0838 |  19,14 |          18,34 |        162/229 |            125 |   488 |            0 |

3.372 zeitgleiche Punktestände stimmten überein, auch bei 88 absichtlich verworfenen Zuständen im letzten Raum. 29 Telemetrieproben pro Raum. Prozesslast im Mittel 25,66 % eines CPU-Kerns, am Ende 99,91 MiB RSS, anschließend null Räume. Beim früheren Vergleichslauf mit v0.2.0 waren es 41,9 % und 100,57 MiB. Diese Werte betreffen den lokalen Node-Prozess. Die Spielverläufe und die Standardschwierigkeit unterscheiden sich. Keine Kapazitätszusage für Render Free.

## 007 · Vergleich mit v0.2.1

Erste Messung beider Builds im selben Cloud-System mit identischen Skripten. Lokales 3v3 von 3,12 auf 3,76 FPS, online von 4,36 auf 3,56. Ohne Zeichnen lokal von 54,19 auf 56,32. Unverändert 111 Draw Calls und 40.846 Dreiecke. Kurze CPU-gerenderte Stichproben mit ausgeprägter Streuung. Keine Hochrechnung auf iOS. Vergleichsserie und vollständige Tabellen im separaten Prüfbericht.

Sechs Räume bei 100 ms simuliertem RTT von 119,98 auf 119,99 Hz, durchschnittlich 967 auf 982 Byte pro Übertragung. Prozess-CPU von 30,8 auf 31,8 %, RSS von 107,7 auf 108,9 MiB. 3.377 übereinstimmende Zustände nach der Änderung, kein Fehler und am Ende null Räume. Die hohen Perzentile der Bestätigungszeiten stiegen in der ersten Reihe, bei 250 ms RTT von 305 auf 630 ms.
