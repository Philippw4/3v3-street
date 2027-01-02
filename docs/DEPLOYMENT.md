# GitHub Pages für 3v3-street

## Aktueller Betrieb

GitHub Pages liefert aus dem Wurzelverzeichnis von `gh-pages` aus. Als Rückfallstand ist [v0.1.3 mit f0bb058](https://github.com/Philippw4/3v3-street/commit/f0bb058fa4f0de3b9b30bbf1e520b9c835dfe739) erhalten. Der Quellbranch `main` wurde mit identischen Dateien zum geprüften Stand a6c1b27 angelegt. [PR #1](https://github.com/Philippw4/3v3-street/pull/1) enthält die Alpha. Die Anlage änderte den Standardbranch und die Pages-Quelle nicht.

Die statische Auslieferung funktioniert unabhängig vom Hosting. Den getesteten Stand aus main mit Node 24, npm ci und npm run build erstellen. Nur den Inhalt von dist und eine leere .nojekyll in einem separaten Checkout von gh-pages veröffentlichen. Keine erzwungenen Pushes. Ohne Serveradresse bietet das Menü Online-Info, freies Training und lokale KI-Spiele. Für private Lobbys den identischen Quellstand mit der verifizierten VITE_SERVER_URL neu bauen. Vorher den echten Server testen.

## Optionaler Wechsel zu GitHub Actions

Öffentlicher Link → https://philippw4.github.io/3v3-street/

## Ablauf

CI prüft Pull Requests und main mit Node aus .nvmrc, npm ci, Lint, Typecheck, Vitest, Build und Playwright. Deploy ruft dieselben Prüfungen über workflow_call auf, testet den Produktionsbuild gegen den lokalen Spielserver und erzeugt anschließend das Pages-Artefakt aus denselben Quellen mit der öffentlichen WSS-Adresse. Automatisches Deployment aus main setzt eine konfigurierte VITE_SERVER_URL voraus. Die normale CI läuft auch ohne diese Variable. Ein manueller Lauf ist auf main beschränkt. Keine Veröffentlichung aus PRs.

Nur der separate Deploy-Job erhält pages: write und id-token: write zusätzlich zu contents: read. Quellcode wird dort nicht ausgecheckt. Die Actions sind auf Release-Commits fixiert. Concurrency gruppiert Veröffentlichungen und unterbricht einen laufenden Deploy nicht. Die Pages-Quelle wird nicht automatisch umgestellt.

`vite.config.ts` setzt die Basis auf `/3v3-street/`. JS, CSS, WASM, dynamische Shader, Schriften und Icon werden gebündelt und mit Inhalts-Hashes oder inline ausgeliefert. Texturen entstehen zur Laufzeit. Es gibt keine externen Audiodateien. Die statischen Lizenzhinweise bleiben unverändert adressierbar. Keine Client-Routen unterhalb der Startadresse. Kein Node-Prozess auf GitHub Pages.

## Probleme eingrenzen

Bei 404 zuerst Projektname, Schrägstrich, Pages-Quelle und Artefaktwurzel prüfen. Bei Startfehler WebGL, WASM-Antwort mit application/wasm und fehlende Chunks prüfen. Bei abgewiesenem Deploy Environment-Regeln und Berechtigungen prüfen. Für ein Rollback einen geprüften Revert-PR des fehlerhaften Commits freigeben. Ein erneuter manueller Lauf von main baut den aktuellen Stand.

## Freigabeverfahren v0.2.2

Dieser Branch verändert weder den laufenden Dienst noch die Pages-Quelle. Er benötigt eine gemeinsame Freigabe für Server und Client. Die GitHub-Variable und die Pages-Quelle nicht stillschweigend ändern. Bei aktiven Partien warten, da ein Serverwechsel Räume und Gastberechtigungen im Speicher verwirft.

1. Geprüfte Commit-ID und CI bestätigen. Im bestehenden Dienst street-3v3-alpha in My Workspace die Quelle auf diesen Stand setzen. Keine zweite Instanz anlegen. Frankfurt, Node 24, Free, automatische Deployments aus. render.yaml beschreibt den Kandidaten. Build mit `npm ci --include=dev && npm run build:server`, Start mit `npm start`, PORT von Render, NODE_ENV production und ALLOWED_ORIGINS ausschließlich https://philippw4.github.io.
2. Unter https://street-3v3-alpha.onrender.com/health müssen ok und alpha-4 vorliegen. Alte Clients werden für Internetspiele abgewiesen. Die Umstellung kurz halten und bei Fehlern beide Teile zurücksetzen. Server und Browser verwenden dieselbe Protokollkonstante.
3. Client desselben Stands mit `VITE_SERVER_URL=wss://street-3v3-alpha.onrender.com/ npm run build` erstellen. Nur dist und .nojekyll über einen regulären Commit auf gh-pages veröffentlichen. Basis /3v3-street/. Anschließend frischen Seitenaufruf, Manifest, Worker, WASM und zwei Browser mit privatem Spiel, Reconnect und Revanche prüfen. Alle alten Tabs und Standalone-Fenster schließen. Vor dem Löschen des Feature-Branches Render auf den freigegebenen Stand von main umstellen.

## Rückkehr zu v0.2.1

Vor Freigabe den aktiven Dienst prüfen. Render verwendete für v0.2.1 den historischen Branch feature/v0.2.0-online-alpha, Deploy dep-dcs3uu4s728c73eg1lkg. Auf demselben Dienst diesen Deploy wiederherstellen oder den gesicherten Quellstand a4b9f25d21e3adcc9a8f958cabf61facb9a8a6ce bauen. Health muss alpha-3 melden. Den Baum von gh-pages 80878611a2c9e7270d94689434e3e4c98be1fb7e inklusive .nojekyll per neuem Commit wiederherstellen. Kein Force-Push. Das geprüfte Bundle rollback-v0.2.1.bundle enthält backup/v0.2.1-source und backup/v0.2.1-pages. Browser neu starten und privaten Raum testen.

## Rückkehr zu v0.2.0

- Quellstand main vor Änderung 092147bdec98e12fad903a9a2e37dadc1ade3c39. Zugehöriger Render-Stand 5111f28aa3e97994907b775a036dd71d660bb8f9 auf feature/v0.2.0-online-alpha. Das vorhandene Deployment dep-dcrup4ei0phs73ckvc1g wiederherstellen oder den gleichen Stand erneut auf dem vorhandenen Dienst bauen. Health muss alpha-2 melden.
- Den Dateibaum des Pages-Commits c33b9be6f18056792b39051bd59194603b4d2625 inklusive .nojekyll als neuen regulären Commit zurückbringen. Kein Force-Push. Den vollständigen Quell- und Pages-Verlauf enthält auch das separat überprüfte Git-Bundle mit backup/v0.2.0-source und backup/v0.2.0-pages.
- Versionsanzeige, Training und private Lobby mit zwei Clients erneut prüfen. Eine Rücknahme auf main ebenfalls über geprüften PR durchführen.
