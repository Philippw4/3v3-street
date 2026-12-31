# Streetball 3v3 · v0.1.1

**Freies Training auf Urban Street** enthält jetzt den Abend-Court, die niedrige Seitenkamera A und das überarbeitete Wurftraining. Wähle einen von fünf Spielern und trainiere Zweier und Dreier. Es gibt noch keine Matches.

Öffentliche Testversion v0.1.1 unter [Philippw4.github.io/3v3-street/](https://philippw4.github.io/3v3-street/)

## Erste Runde

1. Im Querformat öffnen. Einen Spieler antippen und **Training starten** wählen. Optional vorher FPS einschalten.
2. Links aufsetzen und ziehen. Rechts **Sprint** halten. Mit **Wurf** aufladen und loslassen, sobald die weiße Markierung im grünen Bereich liegt.
3. Am Startpunkt zählt ein Treffer drei Punkte. Ein Stück Richtung Korb gehen, um innerhalb der Linie für zwei Punkte zu werfen. Der Ball kommt automatisch zurück.
4. Der Kreispfeil setzt die Einheit zurück. Der Pfeil nach links führt zur Auswahl.

Am Desktop bewegen WASD oder Pfeiltasten den Spieler. Shift sprintet. Die Leertaste hält den Wurf bis zum Loslassen. Die Punktzahl gilt für die laufende Einheit.

## Lokale Testeinstellungen

Im Training zweimal schnell auf **Punkte** tippen oder F8 drücken. Der Bereich ist beim Start verborgen. Über × oder Escape schließen.

- **Kamera A** bietet die Presets Seitenlinie, Nah dran und Übersicht. Die zwölf Parameter wirken auf die Kameraführung. Der Bildschutz kann die Entfernung und Neigung zusätzlich begrenzen. „Kopieren“ exportiert die gewählte Konfiguration als JSON.
- **Training** verändert nur die lokalen Versuchsparameter. Zwischen zwei Würfen einstellen. Die fünf Profile bleiben unverändert. „Kopieren“ liefert das gesamte lokale Profil.
- **Performance** bietet vier Auflösungsbudgets. „Messung neu starten“ beginnt ein neues Zeitfenster. Optional die Anzeige im Spiel einschalten und das Menü schließen. Nach dem Test erneut öffnen und „Kopieren“ wählen. Wenn die Zwischenablage gesperrt ist, den markierten Text im Exportfeld verwenden.
- **Alles zurücksetzen** stellt in allen Bereichen die Ausgangswerte wieder her. Der Kreispfeil auf dem Court startet eine neue Einheit mit den gewählten Einstellungen.

Die Werte liegen im Browser dieses Geräts unter `3v3-street:training:1`. Ohne Speicherzugriff gelten sie bis zum Neuladen. Es gibt keine automatische Übertragung. Die Auswahl der Grafikeinstellung verändert ausschließlich die Renderauflösung.

## Cloud-Entwicklung

Node.js 24.22.3 LTS und npm 11.19.1 wurden in der Cloud verwendet. Das Lockfile fixiert die Abhängigkeiten. Keine lokale Umgebung auf dem iPhone nötig.

```sh
npm ci
npm run dev
```

Der Dev-Server verwendet Port 3000 und den Pfad `/3v3-street/`. Für die Produktion `npm run build`, danach optional `npm run preview`. Nur dist wird ausgeliefert. TypeScript, Babylon.js, Havok und Vite laufen ohne externen Spielserver. Die mitgelieferten Barlow-Schriften stehen unter SIL OFL. Die übrigen Laufzeitlizenzen erzeugt Vite unter assets/licenses.md.

## Dokumentation

[Spiel und Regeln](docs/GAME_DESIGN.md) · [Kader](docs/CHARACTERS.md) · [Architektur](docs/ARCHITECTURE.md) · [Entscheidungen](docs/DECISIONS.md) · [Tests](docs/TESTING.md) · [Deployment](docs/DEPLOYMENT.md) · [Roadmap](docs/ROADMAP.md) · [Entwicklungsprotokoll](docs/DEVELOPMENT_LOG.md)
