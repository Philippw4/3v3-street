# Entwicklungsprotokoll

## Task 001 · v0.1.0

- Ausgangslage geprüft. Das verbundene Repository Philippw4/3v3-street war leer. Der Cloud-Branch feature/v0.1.0-foundation hat einen leeren Basiskommit für die Review-Differenz.
- Projekt mit festem Unterpfad aufgesetzt. Profile und Simulation vor dem Renderer umgesetzt. Das getrennte Physics-V2-Plugin benötigt die Babylon-Registrierung für Szene und TransformNode. Nach deren Ergänzung wurden die echten Kollisionen und alle Green Releases geprüft.
- Prozedurale Modelle, Court, Seitkamera, Eingabe und HUD verbunden. Für WebKit fehlende Laufzeitbibliotheken im Cloud-Arbeitsbereich bereitgestellt. Auf Shader-Bereitschaft vor der Charakterauswahl warten. Bodenschrift mit normaler Pixelgröße zeichnen, damit Chromium sie lesbar darstellt.
- E2E von parallelen Vite-Vorschauprozessen entkoppelt. Ein statischer Testserver erzwingt den Unterpfad. WASM direkt über die HTTP-Antwort prüfen, da die virtuelle Testuhr die Resource-Timing-Liste verändert. Beim Touch-Ende alle Kontakte freigeben.
- CI, Pages und PR-Unterlagen vorbereitet. Die Browserläufe sind Cloud-Tests. iPhone, GitHub-Runner und Pages müssen gesondert bestätigt werden. Keine Folgephase begonnen.

## Task 002 · v0.1.1 · Lokaler Teststand

- Ausgangsstand 82cde85 in der Cloud. Die Bestandsprüfung bestätigte 23 Vitest-Fälle, neun Browserfälle und 280 grüne Würfe in v0.1.0. Öffentlich lag der statische Build auf gh-pages bei 95424b0. Der neue Feature-Branch bleibt lokal. Keine Änderung an main, an der Pages-Quelle oder an den Workflows.
- Court, Licht, Kulisse, Seitkamera und Gelenkbewegungen überarbeitet. Bei blockierter Bewegung endet der Verbrauch. Gehaltene Bälle folgen der Pose und gehen am Abwurfpunkt in die freie Physik über. Wurfzeit, Wertung und Entwickleransicht haben eigene Regressionstests.
- Statische Flächen und starre Teile pro Gelenk zu gemeinsamen Meshes zusammengefasst. Die Kulisse verwendet wiederverwendbare Texturen. Der Vergleich am Trainingsstart bei 844 × 390 Pixeln in Chromium mit SwiftShader ergab 120 → 36 Zeichenaufrufe je Frame, 60.898 → 20.310 aktive Dreiecke anhand der Mesh-Indizes, 64 → 29 Materialien und 43 → 7 Texturen.
- Je 40 Bildintervalle nach drei Sekunden Wartezeit ergaben 2,55 → 5,17 FPS, einen Median von 380,35 → 188,20 ms und ein 95. Perzentil von 647,8 → 260,9 ms. Einzelne Cloud-Läufe mit Software-Rendering unter wechselnder Last. Die Texturanzahl allein sagt wenig über den Speicherverbrauch aus. Die Zielmarke 60 FPS und das Verhalten bei längerer Nutzung sind auf dem iPhone offen.
- Ein zusätzlicher Rastertest nahe dem Brett ergab bei fünf Spielern mit je 975 Positionen 4.875 erkannte Durchgänge aus 4.875 gezielten Flugbahnen mit Standardbogen. Der Test beendet den jeweiligen Versuch bei der ersten Erkennung. Die separate Integrationsmatrix prüft bis zur Rückgabe und deckt die Einzelwertung ab.

## Veröffentlichung v0.1.1

Nach Freigabe durch den Product Owner wurde der geprüfte Build mit der vorhandenen .nojekyll-Datei auf gh-pages veröffentlicht. Commit `1d63572` folgt auf `95424b0`. Der [Pages-Lauf](https://github.com/Philippw4/3v3-street/actions/runs/52982897082) war erfolgreich. Alle 34 Dateien unter dem öffentlichen Unterpfad stimmten bytegenau mit dist überein. Das Quellprojekt bleibt auf dem lokalen Feature-Branch. Es gab keinen Merge, keine Änderung an main und keine Umstellung der Pages-Quelle.

Chromium und WebKit luden über die öffentliche Adresse v0.1.1 und Havok mit HTTP 200. In beiden Browsern startete das Training per Touch und der zeitgesteuerte Wurf mit Philipp ergab drei Punkte. Die Prüfung auf einem echten iPhone steht aus.

## Task 003 · v0.1.2

- Ausgangsstand v0.1.1 als vollständigen Quellcommit db53fe4 auf Basis von 82cde85 gesichert. Gegenüber dem früheren Quellarchiv betrafen die Änderungen nur README, DEPLOYMENT, DEVELOPMENT_LOG und ROADMAP. Alle 34 Dateien des neu erzeugten Builds entsprachen dem veröffentlichten Commit 1d63572. Vor der Weiterentwicklung bestanden 38 Vitest- und elf Browserfälle.
- Auf feature/v0.1.2-dribbling-gameplay-update Kamera, Gestenerkennung, Bewegungen, Puffer, Ausdauer, Posen und Hilfe umgesetzt. Die erste Sichtprüfung zeigte ein teilweise verdecktes Brett und einen Rand im Himmel bei hohem Ballflug. Bildgrenzen, Tastenabstand und Himmelsfläche korrigiert.
- Die Prüfung am tatsächlichen Beinmodell deckte Kontakte bei Handwechsel, Spin und Schrittöffnung auf. Ballwege und Schrittbreite angepasst. Beim Einstieg aus dem Sprint war der Kontakt im offenen Schritt zu spät. Der tiefste Punkt liegt jetzt bei 47,5 % der Bewegung. Der Multitouch-Test hebt nur den Gestenfinger ab und prüft, dass Sprint und Joystick aktiv bleiben.
- Die Fortsetzung fand die fertige Implementierung, alle Testprotokolle, 13 Spielbilder und die Aufnahme einer Siebener-Kombination vor. Quellcode und Tests in d7583bb gesichert. Unveränderte Profile und Workflows. 59 Unit-, 16 Integrations-, neun Chromium- und sieben WebKit-Fälle bestanden. Alle 34 Dateien des neuen Builds waren bytegleich über den Testserver erreichbar. Große Vite-Einstiegsdatei bleibt ein Hinweis.
- GitHub sichert den Quellbranch einschließlich der Ausgangsversion. Der Remote-Branch main fehlte bei der Prüfung. Kein PR gegen gh-pages, kein Merge und kein Deployment. Das Verfahren zur Einrichtung nach gesonderter Freigabe steht in DEPLOYMENT.md.

## Veröffentlichung v0.1.2

Nach Freigabe durch den Product Owner hat der [Pages-Lauf](https://github.com/Philippw4/3v3-street/actions/runs/53045622463) den geprüften Build aus df59270 mit Commit 9a3663d veröffentlicht. Alle 34 Dateien auf der öffentlichen Seite waren bytegleich mit dem freigegebenen Paket. Chromium und WebKit luden die Spielversion v0.1.2 und Havok. In beiden Browsern startete das Training per Touch. Behind the Back, Stepback und ein zeitgesteuerter Sprungwurf ergaben jeweils drei Punkte ohne erfasste Seiten- oder Ladefehler. Die Abnahme auf einem echten iPhone bleibt offen. Kein Merge und keine Änderung an main.

## Task 004 · v0.1.3 · Gameplay Refinement

- Ausgangspunkt war der vollständige GitHub-Quellstand 4103073 nach der Veröffentlichung von v0.1.2. Alle 34 Dateien des Vergleichsbuilds stimmen mit dem Pages-Commit 9a3663d überein. Task 003 war abgeschlossen. Vor der Änderung liefen 75 Projekt- und 16 Browserfälle erfolgreich.
- e7821fd trennt die Nahansicht im Dribbling vom gemeinsamen Ausschnitt bei Würfen und korrigiert die lokale Migration. ae59287 überarbeitet die Bewegungen und verkürzt das Eingabefenster bis zur ersten Vormerkung. Der Geometrietest zeigte bei Between the Legs noch eine Überschneidung. Angepasste Schrittlänge, Tiefe und Ballhöhe beheben sie in der Testmatrix.
- 7d40d45 synchronisiert das um 30 % verkürzte Timing mit Wurf, Handübergabe und Entwicklerregler. Aufnahmen zeigten bei hohen Würfen einen sichtbaren Hintergrundrand sowie zu wenig Abstand zwischen Ring und Dribble. c77ee6f korrigiert den Ausschnitt, schützt den Bereich um den Korbständer und spannt die bestehende Himmelstextur über einen Bogen.
- Die neue Version befindet sich auf feature/v0.1.3-gameplay-refinement. Der stabile Zielbranch main fehlt. Daher kein PR, kein Merge und keine Veröffentlichung. Die offene Abnahme umfasst Standardkamera, subjektives Timing, Gesten und Leistung auf dem iPhone. Die Messmethoden und Prüfschritte stehen in TESTING.md.

## Veröffentlichung v0.1.3

Nach gesonderter Freigabe durch den Product Owner hat der [Pages-Lauf](https://github.com/Philippw4/3v3-street/actions/runs/53052192952) den Build aus a96e020 mit Commit f0bb058 veröffentlicht. Alle 34 Dateien auf der öffentlichen Seite stimmen bytegenau mit dem geprüften Paket überein. Chromium und WebKit luden v0.1.3 und Havok. Nach dem Trainingsstart per Touch folgten Behind the Back, Stepback und ein Wurf nach 700 ms mit Philipp. Beide Browser zeigten einen perfekten Dreier und die Ballrückgabe ohne erfasste Lade- oder Seitenfehler. Der Praxistest auf dem iPhone bleibt offen. Kein Merge und keine Änderung an main.

## Task 005 · Road to Online Alpha

Ausgangsstand a6c1b27 mit vollständigen Quellen und gesondertem Pages-Build f0bb058. Kein offener PR. main fehlt weiterhin. Die Feature-Historie enthält die vollständige Ausgangsbasis. Keine Veröffentlichung oder Änderung an main.

### v0.1.4 · Kamera, PWA und Dribbling

Blick hinter dem Angriff, fest auf +X orientiert. Dynamische Tiefenbegrenzung für das Halbfeld und weitere Akteure. Drei Presets, lokales Kameraprofil unter training:4, installierbare App mit Vollbildalternative. Zwölf Moves aus Bewegung, Spielertyp, Hand, Raum und Energie. G oder Antippen wählt automatisch. Direkte Gesten und Tasten ergänzen das Training. Eine Vormerkung bleibt das Maximum. Erste Sichtkontrolle bei 844 × 390 ergab eine Überlagerung mit dem Brett. Daher wandert die Punktzahl nach links.

Stand vor Sicherung ab a6c1b27. 97 Tests und anschließend die ergänzten Kamera- und Kontextfälle erfolgreich. Produktionsvorschau mit Touch und Reload in Chromium und WebKit geprüft. Nächster Schritt ist der gemeinsame regelbasierte Spielkern. Offen bleiben Team-KI, Netz und Geräteabnahme.

### v0.1.5 · Simulation und Eingabe

Letzter gesicherter Stand a5f1d59. Dort 99 Tests bestanden. Wegen parallelem Software-Rendering wurde das Zeitbudget der erweiterten Geometrieprüfung angehoben. Die Geometriegrenzen sind unverändert. Gemeinsame Match-Zustände, Ballaktionen, Druck, Fouls, Kontakt, Ausdauer, Pose, Teamkamera und Match-Pad hinzugefügt. Der Test für Post-up deckte konkurrierende Drehungen von Lauf- und Verteidigungslogik auf. Die Haltungssteuerung übernimmt nun die vorherige Ausrichtung. Nächster Schritt ist die lokale Integration mit KI und Moduswahl. Internetbetrieb und Hardwaretests offen.

Alle elf neuen Havok-Matchfälle sowie TypeScript und ESLint bestanden. Der isolierte Wiederholungslauf des letzten WebKit-Altfalles war erfolgreich. Damit sind alle 18 ursprünglichen Browserfälle geprüft.

### v0.1.6 · Lokale Spiele und Team-KI

Gesicherte Basis 890736c. Lokales Menü, sechs animierte Akteure, Match-HUD, Tasteneditor, Ergebnis und neue Runde integriert. Auf die perspektivisch korrekte Achse im Touch-Test umgestellt. Zweimal 24 vollständige KI-Partien. Zweiter Lauf mit elf Regeltests zusammen 35/35 bestanden. Siehe AI_DESIGN.md. Nächster Schritt ist der autoritative Server mit privaten Räumen. Kein produktiver Host eingerichtet.

### v0.1.7 · Autoritativer Server

Gesicherte Basis d886baf. Node und Havok laufen gemeinsam, WebSocket-Client mit Lobby und Wiederaufnahme integriert. Vier Serverfälle mit echten Sockets bestanden. Separater 30-s-Test mit sechs gleichzeitigen Räumen und zwölf Clients, kein abweichender Punktestand in zeitgleichen Zustandspaaren. Danach null Räume. Kostenlose Tarife geprüft. Nächster Schritt ist der volle Zwei-Browser-Test bis zur Revanche und die abschließende Prüfung. Externe Freigabe und iPhones stehen aus.

### v0.2.0 · Online Basketball Alpha

Gesicherte Basis e80f89b. Die erste vollständige 3v3-Prüfung mit zwei gesteuerten Browsern und vier KI-Spielern auf Schwer endete 22 zu 11. Alle 3158 zeitgleichen Spielstände stimmten überein. Reconnect und Revanche liefen durch. Beim separaten Doppelpass war das Zeitfenster für den Rückpass bei langsamer Bildausgabe unzuverlässig. Besitz und Belegung wechseln nun beim Empfang des Serverbildes. Eine manuelle Folgeeingabe darf bis zur Annahme warten. Der Ball geht vom Fangpunkt in die Dribbelbewegung über. Kein Profilwert verändert.

Letzter Lauf mit sauberer Installation, Lint, Format, TypeScript, 143 Vitest-Fällen und beiden Builds erfolgreich. 24 vollständige Spiele in der Kontrollserie. Der erste Doppelpass lief durch. Aktuell läuft die strengere Prüfung beider Datenströme und der Mobilansicht. Nächster Schritt ist die Sicherung der geprüften Version mit Deployment-Konfiguration. Offen bleiben die Freigabe für main, das Hosting, die Veröffentlichung und der gemeinsame Gerätetest. Keine produktive Änderung.

Zwischenstand nach 117d06e und 3a1c964 auf GitHub. 143/143 Vitest-Fälle und 24/24 Browserfälle erfolgreich. Nach dem Aufdecken einer Überschneidung um knapp fünf Pixel bei simuliertem unterem Rand von 21 Pixeln wurde der Profilbereich angepasst. Der verschärfte Chromium-Fall mit Prüfung aller sichtbaren Menü-, Trainings- und Layout-Tasten ist bestanden. Der erneute volle Browserlauf ist aktiv. Details und Lastmessung in TESTING.md. Weiterhin keine Freigabe zur Veröffentlichung.

### Abschluss von Task 005

- Der letzte auf GitHub gesicherte und getestete Implementierungsstand ist e8eacb9. Der Abschlusscommit aktualisiert ausschließlich die Dokumentation. Sein vollständiger Hash steht im separaten Prüfbericht und ist über git rev-parse HEAD abrufbar.
- Erledigt sind die fünf Meilensteine, einschließlich korrigiertem Doppelpass, privatem 3v3 mit zwei Browsern und vier KI-Figuren, weiteren Spielen in 1v1 und 2v2, lokaler TLS-Probe und vorbereitetem Render-Blueprint. Bei der letzten 3v3-Prüfung gewann die gegnerische KI 21 zu 18. Alle 3069 zeitgleichen Spielstände waren identisch.
- Letzter Testlauf mit erneutem npm ci aus dem Paketcache, ESLint, Prettier, TypeScript, 143/143 Vitest, beiden Produktionsbuilds und 24/24 Playwright in Chromium und WebKit. Workflow-Syntax, Render-Schema, Git-Diff und Dateibestand geprüft. Die Kaderdatei ist unverändert. Messwerte und Grenzen stehen in TESTING.md.
- Keine aktive Folgeentwicklung. Die Alpha ist deploymentbereit. Öffentlich läuft weiterhin v0.1.3. Kein main, kein PR, kein Merge und kein öffentliches Backend. Keine Kosten. Kein Test auf echten iPhones.
- Nächster Schritt nach Freigabe ist die abgesicherte Anlage des Zielbranches gemäß DEPLOYMENT.md. Die Einrichtung des kostenlosen Dienstes, der Merge und die Veröffentlichung benötigen eigene Freigaben. Anschließend folgt der gemeinsame iPhone-Test gemäß MULTIPLAYER.md. Bis dahin bleiben Regeln und größere Balancing-Fragen offen.

### Veröffentlichung v0.2.0

Der Product Owner hat main, kostenlosen Server, Merge und Pages freigegeben. Die neue Basis 4825721 ist dateigleich mit a6c1b27. Keine Veröffentlichung beim Anlegen. Der PR gegen main ist geöffnet. GitHub Pages nutzt weiterhin gh-pages. Die GitHub-Integration kann die Standardeinstellung und Actions-Variablen nicht verwalten. Die statische Auslieferung bleibt deshalb vom WSS-Deployment getrennt. Der automatische Actions-Deploy wartet auf die konfigurierte Variable. Den Server erst nach Verbindung mit einem kostenfreien Workspace aktivieren. Dann die öffentliche WSS-Adresse verifizieren, den Client neu bauen und auf zwei iPhones prüfen.

## 006 A · Messung

Stabilen Stand gesichert, öffentlichen Test abgeschlossen, sieben Browserfälle und Render geprüft. Siehe PERFORMANCE.md. Weiter mit B, ohne Produktivänderung.

## 006 B · Client und Server

Schlankere Geometrie, gemeinsame Markierungs- und Schattenebene, zwei Spielfeldlichter, wiederverwendete Projektionen, weniger DOM-Arbeit. Vordergrundsimulation holt bis zwei Sekunden nach. alpha-3 überträgt gerundete Positionen und echte Tickmessungen. Ein serialisierter Frame je Raum, individuelle Bestätigung, adaptive Interpolation, zeitabhängige Korrektur. Diagnose per F8 oder Doppeltipp auf den Spielstand, Performance und Kopieren. 143 bestehende Tests sowie drei neue Zeit- und Samplingtests grün, Typprüfung korrigiert und Build erfolgreich. Weiter mit C.

## 006 C · Tempo und Verteidigung

Zeitfenster, Tempo, manuelle Defense und Kontakt siehe AI_DESIGN und GAME_DESIGN. 24 vollständige Spiele. Zwei Erwartungen für alte Sprint- und Move-Zeiten an die neuen Werte angepasst und mit den vier neuen Balancingtests erneut geprüft (28/28). Weiter mit D.

## 006 D · Menü, HUD, Touch und Kamera

Raster für Auswahl und Aktionen, PWA-Erkennung, kompakter Teamstand, adaptive Beschriftung, Passwahl und Brettgrenzen umgesetzt. Close auf 1,86 m abgestimmt. Fehlende UV-Daten der Ringgeometrie beim Court-Batching und Menüüberläufe korrigiert. 23 Kamera- und Update-Tests, vier neue Chromium-Tests, Typprüfung und Lint grün. WebSocket-Duelle mit zwei, vier und sechs Clients beendet. Weiter mit E.

## 006 E · Regression und Freigabevorbereitung

Sieben Vergleichsläufe, Lasttest, WebSocket-Duelle, neue Telemetrie- und Touchprüfungen. Nach npm ci bestanden beide Builds, Lint, Typprüfung und 151 Tests. Lokaler Chromium- und WebKit-Gesamtlauf gestartet. Endstatus in PR und Prüfbericht abgleichen. Messwerte in PERFORMANCE, Tests in TESTING, Rückkehr zu v0.2.0 in DEPLOYMENT. alpha-3 gemeinsam ausrollen, erst nach Freigabe. Kein Merge oder Deployment.

## 007 A · Ausgangslage

GitHub Actions 53220484531, Versuch 2 erfolgreich. Das 21:0 in Versuch 1 nach sieben Dreiern setzt keine KI-Offensive voraus. Nach Treffern behält der Angriff den Ball. Die automatisierten Teamkollegen passten einander zu. Keine Evidenz für einen Statistikdefekt. Zwei bestandene Havok-Fälle isolieren die freie Serie bei ruhender Abwehr sowie KI-Pass nach Ruf und KI-Wurf bei knapper Uhr einschließlich Statistik. Im E2E bekommt der Bot gezielt einen Pass. Die bisherige Aktivitätsprüfung bleibt erhalten.

Sicherung als geprüftes Git-Bundle mit main a4b9f25 und gh-pages 8087861. Referenz in Chromium mit Softwaregrafik auf Medium, 844 × 390, je 24 Intervalle. 3v3 lokal 3,12 FPS und online 4,36 FPS mit 111 Draw Calls. Sechs Räume, 30 Sekunden, rund 120 Hz, 30,8 % Prozess-CPU, 107,7 MiB RSS, bei 100 ms RTT 19,34 kB/s. Weiter mit B bis F. Keine Veröffentlichung.

## 007 B · Kader und Teams

Einzelwerte laut Auftrag. Wolfgang und Paul ergeben dabei jeweils 855 statt 850, gerundet 86 statt 85. Entscheidung über je fünf Punkte ausstehend. Die übrigen Profile erreichen exakt 850. Gegnerfarbe lokal unter Training → Grafik/Performance von 0 bis 80 % mit Standard 40 %, eigene Trikots unverändert. Farbschlüssel trennt die Nummerntexturen. Keine zusätzliche Kamera oder Transparenz.

Typprüfung und 178 Tests bestanden. Vorläufige Liga mit Havok, zehn Einzelpaarungen, je fünf 2er- und 3er-Duelle, vier Stufen, zwei Seeds und umgekehrter Slot-Reihenfolge. In 80 Teamauftritten pro Profil gewann Paul 67,5 %, Tim 30 %. Stichprobe vor den Änderungen an Abschlüssen und KI. Erneut messen in E/F. Nächster Schritt C.

## 007 C · Abschluss

Die vorhandene Taste nennt Korbleger oder Dunk anhand derselben Entscheidung wie die Simulation. Acht Korbleger und sechs Dunks mit gemeinsamem Bewegungs- und Freigabezeitpunkt, Brettziel bei seitlichem Anlauf, Eurostep, wechselndem Knie, ein- und beidhändiger Führung. Verteidiger können vor der Freigabe am Ball blocken. Der Projektionsfehler bestimmt die Zielabweichung, nur die Havok-Flugbahn durch beide Ebenen zählt. Je Verteidiger ein Versuch während der Aufnahme. Das Modell hat keine Finger- oder Ringgriffsimulation. 33 Match- und Abschlusstests bestanden, darunter 14 kontrollierte Varianten, Brett, Fehlwurf und zwei zeitversetzte Blocks. D ergänzt die übrigen Bewegungsübergänge, E und F prüfen die Integration.

## 007 D · Bewegungen und Übergaben

Handkontakt, Stützbein und Rotation der zwölf Dribblings, größenbezogene Schritte, Bremsen, Atmung, Gewichtsverlagerung, tiefer Stand in Defense, Post und Screen, Sprunglandung, Steal und Armführung überarbeitet. Bei früher Freigabe läuft die verbleibende Wurfbewegung vor dem Physikschritt. Das Timing bleibt beim Loslassen gespeichert. Fünf Passarten mit Übergang aus der tatsächlichen Ballposition und Fangziel. Rotation aus Flugzustand und Weg. Havok, Ringprüfung und bestehende Kontaktregeln bleiben. Die kleine Figur kann bei weit entfernten Fangpunkten die Arme nicht beliebig strecken. 153 Tests bestanden, einschließlich Geometrie, kontrollierter Interception und Passhöhen. Weiter mit KI, Online und Vergleichsmessungen.

## 007 E · Teamspiel, lokale Testumgebung und Protokoll

Rollen für Drives, freie Würfe, Cuts, schnellen Ballwechsel, Post und Rebounds angepasst. Die erste 160er-Serie mit neuen Abschlüssen enthielt alle 14 Varianten. Tim gab den Ball im Post häufig ab. Er sucht im Größenvorteil jetzt öfter den eigenen Abschluss. F prüft jede Kombination mit beiden Startteams je Seed.

Zwei mobile Browserkontexte lösten in Chromium und WebKit je zwei Korbleger und zwei Dunks aus. Bei beiden Szenarien stimmten Ball, Punkte, Besitz und Posen an den verglichenen Zeitstempeln überein. Separater Testserver auf Loopback mit gestellten Startpositionen, ruhender Abwehr und reproduzierbarem Zufall. Kein solcher Einstieg im Server-Build. Danach Interpolation von Armhub und Ballführung bei der eigenen Aufnahme angepasst. alpha-4 für den gemeinsamen Wechsel von Browser und Server. Build, Typprüfung und Formatprüfung erfolgreich. Nächster Schritt F mit Gesamtprüfung, Messvergleich und PR. Der separate Abnahmetest für die Rating-Vorgabe bleibt bis zur Entscheidung über den Widerspruch rot.

## 007 F · Regression und Prüfbericht

Die erste vollständige Vitest-Serie mit 320 Liga-Partien bestand alle 499 Fälle. Im Einzel lag die Siegquote zwischen 43,8 und 56,3 %. Die eingeschränkten Teamkombinationen ergaben 33,8 bis 63,8 %. Zur Kontrolle der Zusammensetzung ist die Liga auf 640 Partien erweitert. Das Prüfprotokoll in TESTING.md ermöglicht die Wiederholung. Der Browserfall für Farbe prüft auch Speichern und Zurücksetzen. Die vergleichbaren Leistungsdaten stehen in PERFORMANCE.md. Endergebnisse und Commit-ID werden im PR und im Abgabebericht dokumentiert.

Offen bleiben die Freigabe der zwei abweichenden Summen, ein Praxistest am iPhone, die Bewertung der Teamstärke und die ausdrückliche Freigabe zum gemeinsamen Wechsel des Clients und des bestehenden Servers. Kein automatischer Rollout.
