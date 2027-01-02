# Streetball 3v3 · v0.2.2 · Entwicklungsstand

Auf Urban Street gibt es freies Training, lokale Partien gegen KI und private Online-Lobbys für 1v1, 2v2 und 3v3. Die Kamera blickt von hinter dem Angriff zum Korb. Für Internetspiele benötigt die Alpha einen eingerichteten WSS-Server. Steht im Menü **Online-Info**, sind Training und KI-Partien verfügbar. **Online spielen** erscheint im Build mit Serveradresse.

**Gegen KI** öffnet Modus, Stufe und Figur. **Online spielen** öffnet Gastzugang, Code und Lobby. **Tastenlayout** bearbeitet die Match-Tasten. Eine Figur pro Person, cyanfarbene Mitspieler, rote Gegner und gelber eigener Bodenring. Spiele bis 21 Punkte mit 14 Sekunden Shotclock.

[Performance und Diagnose](docs/PERFORMANCE.md) · [Gemeinsamer iPhone-Test](docs/MULTIPLAYER.md) · [Match-Steuerung](docs/CONTROLS.md) · [KI](docs/AI_DESIGN.md) · [Protokoll](docs/NETWORK_PROTOCOL.md) · [Hosting](docs/HOSTING.md)

Öffentliche Testversion v0.2.1 unter [Philippw4.github.io/3v3-street/](https://philippw4.github.io/3v3-street/)

## Neuerungen im Match

Innerhalb von 2,35 m zeigt die Abschlusstaste die aktuelle Auswahl **Korbleger** oder **Dunk** an. Antippen oder F drücken. Für einen Dunk mit Tempo und freiem Weg zum Ring anlaufen. Bei einem hohen Zuspiel mit Tip / Oop abspringen. Im Bereich **Performance** die Farbreduktion der Gegner lokal von 0 bis 80 % einstellen. Standard sind 40 %. Die Darstellung der Mitspieler bleibt unverändert.

## Erste Trainingsrunde

1. Im Querformat öffnen. Einen Spieler antippen und **Freies Training** wählen. Optional vorher FPS einschalten.
2. Links aufsetzen und ziehen. Rechts **Sprint** halten. Mit **Wurf** aufladen und loslassen, sobald die weiße Markierung im grünen Bereich liegt.
3. Am Startpunkt zählt ein Treffer drei Punkte. Ein Stück Richtung Korb gehen, um innerhalb der Linie für zwei Punkte zu werfen. Der Ball kommt automatisch zurück.
4. Der Kreispfeil setzt die Einheit zurück. Der Pfeil nach links führt zur Auswahl.

Am Desktop bewegen WASD oder Pfeiltasten den Spieler. Shift sprintet. Die Leertaste hält den Wurf bis zum Loslassen. Die Punktzahl gilt für die laufende Einheit.

## Dribbling

Stick ausrichten und **Dribble** antippen oder G drücken. Die Auswahl berücksichtigt zwölf Moves. Direkte Gesten sind im Training optional. Der Finger darf die Taste verlassen. **?** oder **H** zeigt die Hilfe und die letzte Aktion.

| Move             | Touch                             | Tastatur |
| ---------------- | --------------------------------- | -------- |
| Hesitation       | kontextabhängig im Stand          | F        |
| Crossover        | links oder rechts                 | Q oder E |
| Between the Legs | nach oben                         | R        |
| Behind the Back  | diagonal nach links oder rechts   | Z oder C |
| Spin Move        | Kreis gegen oder im Uhrzeigersinn | V oder B |
| Stepback         | nach unten                        | X        |

Zum Ausprobieren zuerst tippen, dann nach dem ersten Viertel der Finte nach rechts wischen und mit dem linken Stick plus Sprint weiterziehen. Einen Wurf schon gegen Ende eines Stepbacks halten und im grünen Bereich loslassen. Ein grüner Hintergrund auf Dribble zeigt eine vorgemerkte Aktion. Bei zu wenig Ausdauer warten oder normal laufen.

## Lokale Testeinstellungen

Zur [Installation auf dem Homescreen](docs/PWA.md). Im Training zweimal schnell auf **Punkte** oder im Match auf den Spielstand tippen. F8 öffnet den Bereich ebenfalls. Der Bereich ist beim Start verborgen. Über × oder Escape schließen.

- **Korbkamera** bietet die Presets Close, Balanced und Wide. Die zwölf Parameter wirken auf die Kameraführung. Beim Dribbeln folgt die Kamera der Figur. Während des Wurfs öffnet sie den Bildausschnitt für den Korb. An den Rändern schützt ein seitlicher Grenzwert vor dem Korbständer und den Zäunen. „Kopieren“ exportiert die gewählte Konfiguration als JSON.
- **Training** verändert nur die lokalen Versuchsparameter. „Wurftempo ×“ zwischen zwei Würfen einstellen. 1,00 entspricht bei Philipp 700 ms, 1,25 ergibt 560 ms. Die fünf Profile bleiben unverändert. „Kopieren“ liefert das gesamte lokale Profil.
- **Performance** bietet vier Auflösungsbudgets. „Messung neu starten“ beginnt ein neues Zeitfenster. Optional die Anzeige im Spiel einschalten und das Menü schließen. Nach dem Test erneut öffnen und „Kopieren“ wählen. Wenn die Zwischenablage gesperrt ist, den markierten Text im Exportfeld verwenden.
- **Alles zurücksetzen** stellt in allen Bereichen die Ausgangswerte wieder her. Der Kreispfeil auf dem Court startet eine neue Einheit mit den gewählten Einstellungen.

Die Werte liegen im Browser dieses Geräts unter `3v3-street:training:4`. Ohne Speicherzugriff gelten sie bis zum Neuladen. Es gibt keine automatische Übertragung. Die Auswahl der Grafikeinstellung verändert ausschließlich die Renderauflösung.

## Cloud-Entwicklung

Node.js 24.22.3 LTS und npm 11.19.1 wurden in der Cloud verwendet. Das Lockfile fixiert die Abhängigkeiten. Keine lokale Umgebung auf dem iPhone nötig.

```sh
npm ci
npm run dev
```

Der Dev-Server verwendet Port 3000 und den Pfad `/3v3-street/`. Für die Produktion `npm run build`, danach optional `npm run preview`. Nur dist wird ausgeliefert. Training und lokale Spiele benötigen keinen Spielserver. Online in der Cloud mit `npm run build:server` und `npm start` in einem zweiten Terminal. Das statische Frontend separat bauen. Die mitgelieferten Barlow-Schriften stehen unter SIL OFL. Die übrigen Laufzeitlizenzen erzeugt Vite unter assets/licenses.md.

## Dokumentation

[Spiel und Regeln](docs/GAME_DESIGN.md) · [Kader](docs/CHARACTERS.md) · [Architektur](docs/ARCHITECTURE.md) · [Entscheidungen](docs/DECISIONS.md) · [Tests](docs/TESTING.md) · [Deployment](docs/DEPLOYMENT.md) · [Roadmap](docs/ROADMAP.md) · [Entwicklungsprotokoll](docs/DEVELOPMENT_LOG.md)
