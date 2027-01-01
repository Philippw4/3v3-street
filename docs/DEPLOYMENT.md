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

## Alpha ab v0.2.0 vorbereiten

Der Entwicklungsbranch hat keinerlei Deployment ausgelöst. Für eine öffentliche Alpha sind ein getrennter Server, die Freigabe und das Quellcodeziel erforderlich. Keine privaten Daten oder Servergeheimnisse in Vite, Repository oder GitHub Pages eintragen.

1. Erst nach Freigabe einen Node-24-Webdienst in einer EU-Region an das Quellprojekt binden. Keine automatische Produktion bei Feature-Push. Build im Projektstamm mit `npm ci --include=dev && npm run build:server`. Start mit `npm start`. Das ganze Verzeichnis server-dist inklusive dynamischer Module sowie Produktionsabhängigkeiten und Havok-WASM im Projektstamm belassen. Keine Instanzreplikation. Keine Updates während einer Partie.
2. PORT wird vom Anbieter gesetzt, Standard 8787. HOST ist standardmäßig 0.0.0.0. NODE_ENV auf production setzen. ALLOWED_ORIGINS ist eine durch Kommas getrennte Liste exakter Browser-Origins, für Pages `https://philippw4.github.io` ohne Pfad oder abschließenden Schrägstrich. TLS und WebSocket-Upgrade am Proxy aktivieren. Verbinden nur mit WSS am Root. Den öffentlichen HTTPS-Pfad /health auf ok und passende Protokollversion prüfen. Keine echten Sitzungen über Klartext.
3. Das Frontend im gleichen Quellstand bauen. VITE_SERVER_URL ist ausschließlich die öffentliche Root-Adresse mit wss:// und ohne Zugangsdaten. In Actions als Repository-Variable setzen. CI testet zuerst auf Loopback. Der Actions-Build zur Online-Veröffentlichung verlangt die WSS-Adresse. Für einen manuellen Build VITE_SERVER_URL beim Aufruf von `npm run build` setzen und ausschließlich dist als statische Dateien nutzen. Vite-Basis bleibt /3v3-street/. Ohne Endpunkt zeigt die Online-Auswahl außerhalb von Loopback einen Hinweis. Training und lokale KI bleiben zugänglich.
4. Eine Vorschau mit eigener HTTPS-Adresse braucht ihren exakten Origin in der Serverliste. Nach Freigabe auf zwei Geräten gemäß MULTIPLAYER.md spielen. Bei Versionsabweichungen beide Teile gemeinsam zurücksetzen. Mit einer neuen Adresse das Frontend neu bauen. Bereits laufende Sitzungen gehen beim Serverneustart verloren. Das alte v0.1.3-Paket bleibt separat wiederherstellbar.

## Aktivierung der privaten Lobbys

1. In Render New → Blueprint den geprüften Branch und render.yaml im Stamm wählen. Ein Free-Dienst in Frankfurt, keine kostenpflichtige Instanz, kein Zahlungsprofil. Schon das erstmalige Anwenden startet eine Veröffentlichung des Backends. Automatische Folge-Deployments sind ausgeschaltet. Vor dem Anwenden die Commit-ID des Branches prüfen.
2. Unter https://HOST/health müssen ok gleich true und version gleich alpha-2 vorliegen. HOST durch die zugewiesene Render-Domain ersetzen. Upgrade an wss://HOST/ mit dem freigegebenen Origin, Versionsabweisung, Gastzugang, zwei Clients, Spiel und Reconnect am Proxy prüfen. Bei einem Fehler den Build ohne Serveradresse beibehalten.
3. Den statischen Build mit der geprüften WSS-Adresse über gh-pages wie oben veröffentlichen. Alternativ mit administrativem Zugriff die Pages-Quelle auf GitHub Actions umstellen, Deployments nur für main zulassen und VITE_SERVER_URL als Repository-Variable setzen. Keine konkurrierenden Deployments. Nach der Auslieferung https://philippw4.github.io/3v3-street/ frisch laden und Version, Manifest, Worker, WASM und beide Betriebsarten prüfen. Vor Entfernen des Feature-Branches die Render-Quelle auf den freigegebenen main-Stand umstellen.
