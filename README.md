# Streetball 3v3 · v0.1.0

**Freies Training auf Urban Street** ist der erste spielbare Meilenstein. Wähle einen von fünf Spielern und trainiere Zweier und Dreier. Es gibt noch keine Matches.

Geplante Adresse nach Freigabe und erfolgreichem Deployment → [Philippw4.github.io/3v3-street/](https://philippw4.github.io/3v3-street/)

## Erste Runde

1. Im Querformat öffnen. Einen Spieler antippen und **Training starten** wählen. Optional vorher FPS einschalten.
2. Links aufsetzen und ziehen. Rechts **Sprint** halten. Mit **Wurf** aufladen und loslassen, sobald die weiße Markierung im grünen Bereich liegt.
3. Am Startpunkt zählt ein Treffer drei Punkte. Ein Stück Richtung Korb gehen, um innerhalb der Linie für zwei Punkte zu werfen. Der Ball kommt automatisch zurück.
4. Der Kreispfeil setzt die Einheit zurück. Der Pfeil nach links führt zur Auswahl.

Am Desktop bewegen WASD oder Pfeiltasten den Spieler. Shift sprintet. Die Leertaste hält den Wurf bis zum Loslassen. Die Punktzahl gilt für die laufende Einheit.

## Cloud-Entwicklung

Node.js 24.22.3 LTS und npm 11.19.1 wurden in der Cloud verwendet. Das Lockfile fixiert die Abhängigkeiten. Keine lokale Umgebung auf dem iPhone nötig.

```sh
npm ci
npm run dev
```

Der Dev-Server verwendet Port 3000 und den Pfad `/3v3-street/`. Für die Produktion `npm run build`, danach optional `npm run preview`. Nur dist wird ausgeliefert. TypeScript, Babylon.js, Havok und Vite laufen ohne externen Spielserver. Die mitgelieferten Barlow-Schriften stehen unter SIL OFL. Die übrigen Laufzeitlizenzen erzeugt Vite unter assets/licenses.md.

## Dokumentation

[Spiel und Regeln](docs/GAME_DESIGN.md) · [Kader](docs/CHARACTERS.md) · [Architektur](docs/ARCHITECTURE.md) · [Entscheidungen](docs/DECISIONS.md) · [Tests](docs/TESTING.md) · [Deployment](docs/DEPLOYMENT.md) · [Roadmap](docs/ROADMAP.md) · [Entwicklungsprotokoll](docs/DEVELOPMENT_LOG.md)
