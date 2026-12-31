# GitHub Pages für 3v3-street

## Aktueller Betrieb

GitHub Pages liefert v0.1.2 aus dem Wurzelverzeichnis von `gh-pages` aus. Der freigegebene [Build 9a3663d](https://github.com/Philippw4/3v3-street/commit/9a3663db7673e352e5657aa532aca9b4353f0b60) stammt aus dem Quellstand `df59270` auf `feature/v0.1.2-dribbling-gameplay-update`. Die Historie enthält auch die vollständige Quellbasis v0.1.1 in `db53fe4`. Der vorige Pages-Stand war `1d63572`. Die folgenden Schritte beschreiben eine mögliche spätere Umstellung nach gesonderter Freigabe.

Für v0.1.3 liegt der Quellcode auf `feature/v0.1.3-gameplay-refinement` ab `4103073`. Ein stabiler Zielbranch main fehlt. Damit ist der PR blockiert. Der vorherige Feature-Branch und gh-pages bleiben unverändert. Kein Deployment im Rahmen von Task 004.

## Verlustfreie Trennung von Quellcode und Pages

1. Vor einer gesondert freigegebenen Umstellung Remote-Referenzen und Pages-Quelle erneut prüfen, beide Historien sichern und den laufenden Build mit 9a3663d vergleichen. Der Auslieferungsbranch bleibt unangetastet.
2. Erst nach Freigabe durch den Product Owner den fehlenden main als Referenz auf den bereits vorhandenen Quellcommit 4103073 einrichten. Vorher sicherstellen, dass der vorhandene Workflow `deploy.yml` beim Anlegen von main keine Veröffentlichung starten kann. Dazu während der Einrichtung nur diesen Workflow deaktivieren und Pages unverändert auf gh-pages belassen. Falls das im Repository nicht sicher möglich ist, die Einrichtung zurückstellen.
3. Den Stand von main mit dem verifizierten Quellcommit vergleichen, main schützen, als Standard für Quellcode setzen und einen PR vom Feature-Branch gegen main öffnen. Diff nur ab 4103073 prüfen. Die bestehende Pages-Quelle bleibt davon getrennt. CI, iPhone-Test und Freigabe abwarten.
4. Eine spätere Umstellung der Pages-Quelle auf Actions und das Aktivieren des Deployments sind gesonderte Schritte. Bis zur Freigabe den automatischen Deployment-Auslöser gesperrt lassen. Bei einem Fehler den bestehenden Auslieferungsbranch als Quelle beibehalten oder wieder auswählen. Keine Historie überschreiben und den Build nicht mit dem Quellcode verschmelzen.

## Spätere Freigabe für Actions

1. Im Repository [Philippw4/3v3-street](https://github.com/Philippw4/3v3-street) einen vorhandenen main als Basis verwenden. Ein ganz leeres Repository benötigt zuerst einen freigegebenen Initialcommit. Ohne Zielbranch kann GitHub keinen PR anzeigen. Den Feature-Branch nie als Ersatz für main veröffentlichen.
2. In **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** wählen. Falls nötig die Umgebung **github-pages** für Deployments von main freigeben. Es werden keine eigenen Schlüssel oder bezahlten Dienste benötigt.
3. Sobald der Quellstand v0.1.2 als freigegebene Basis vorliegt, den PR von **feature/v0.1.3-gameplay-refinement** gegen diese Basis prüfen. Keine Quellcode-PRs gegen den reinen Auslieferungsbranch gh-pages richten. Unter **Files changed** insbesondere Workflows, Lizenzen und Wurfregeln ansehen. Unter **Checks** auf erfolgreiche CI warten. Branchschutz für main und eine verpflichtende CI-Prüfung sind empfohlen.
4. Nur der Product Owner oder ein autorisierter Maintainer gibt den Merge frei. Push auf main löst das Deployment aus. Bei aktivierten Pages gilt der Merge als Veröffentlichungsfreigabe. Unter **Actions → Deploy 3v3-street to GitHub Pages** die Jobs build und deploy und anschließend die Umgebungs-URL prüfen.

Öffentlicher Link → https://philippw4.github.io/3v3-street/

## Ablauf

CI prüft Pull Requests und main mit Node aus .nvmrc, npm ci, Lint, Typecheck, Vitest, Build und Playwright. Deploy ruft dieselben Prüfungen über workflow_call auf, sodass das exakt geprüfte dist als Pages-Artefakt hochgeladen wird. Bei main laufen dadurch zwei Prüfläufe. Ein manueller Lauf ist auf main beschränkt. Keine Veröffentlichung aus PRs.

Nur der separate Deploy-Job erhält pages: write und id-token: write zusätzlich zu contents: read. Quellcode wird dort nicht ausgecheckt. Die Actions sind auf Release-Commits fixiert. Concurrency gruppiert Veröffentlichungen und unterbricht einen laufenden Deploy nicht. Die Pages-Quelle wird nicht automatisch umgestellt.

`vite.config.ts` setzt die Basis auf `/3v3-street/`. JS, CSS, WASM, dynamische Shader, Schriften und Icon werden gebündelt und mit Inhalts-Hashes oder inline ausgeliefert. Texturen entstehen zur Laufzeit. Es gibt keine externen Audiodateien. Die statischen Lizenzhinweise bleiben unverändert adressierbar. Keine Client-Routen unterhalb der Startadresse. Kein Node-Prozess auf GitHub Pages.

## Probleme eingrenzen

Bei 404 zuerst Projektname, Schrägstrich, Pages-Quelle und Artefaktwurzel prüfen. Bei Startfehler WebGL, WASM-Antwort mit application/wasm und fehlende Chunks prüfen. Bei abgewiesenem Deploy Environment-Regeln und Berechtigungen prüfen. Für ein Rollback einen geprüften Revert-PR des fehlerhaften Commits freigeben. Ein erneuter manueller Lauf von main baut den aktuellen Stand.
