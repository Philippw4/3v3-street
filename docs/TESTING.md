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

Vitest prüft Kader, OVR, Grenzen, Bewegung einschließlich 30/60/144-Hz-Vergleich, Ausdauer, Wurfzeit, Distanz, injizierten Zufall, Zustandswechsel, Abbruch und Reset. Der Integrationstest lädt echtes Havok-WASM im Babylon NullEngine. Fünf Profile durchlaufen je 56 Abwurfpositionen bis zur automatischen Rückgabe. Erwartet wird jeweils genau ein Korb mit dem richtigen Wert. Ein weiterer Test prüft die drei Kollisionspartner.

Playwright startet den lokalen statischen Testserver auf Port 4174. Er akzeptiert ausschließlich Dateien aus dist unter /3v3-street/ und antwortet für fehlende Dateien mit 404. Es gibt keinen HTML-Fallback. Der Test prüft Netzwerkfehler, WASM-MIME-Typ, Reload, alle fünf Profile, FPS, Rotation, Training, Tastatur, Abbruch, Wurf, Punkte, Reset und Touch. Für das reproduzierbare Wurftiming steuert die Playwright-Uhr die Zeit. Es gibt keinen Zugang zum Verändern von Spielerposition oder Punktestand. Für die Fehleranzeige entzieht ein eigener Test WebGL.

Chromium und WebKit emulieren einzelne Touch-Eingaben. Mehrere echte Browser-Touchpunkte mit Abbruch laufen über das Chromium-spezifische DevTools-Protokoll. WebKit hat keine CDP-Sitzung. Auf einem Cloud-Rechner mit benutzerlokalen WebKit-Bibliotheken kann WEBKIT_EXECUTABLE_PATH auf den passenden Playwright-Starter zeigen. Im CI-Runner übernimmt das Playwright selbst.

## iPhone-Abnahme nach Freigabe

1. Safari öffnen, die Pages-URL aufrufen und ohne Vollbild ins Querformat drehen. Beide Ausrichtungen und Safe Areas prüfen. Im Hochformat muss der Drehhinweis erscheinen.
2. Alle fünf Profile wechseln und Größen, Farben, OVR und Werte vergleichen. FPS einschalten. Das freie Training mit Philipp beginnen.
3. Links ziehen und rechts sprinten. An allen Rändern Kamera, Korb, Joystick und Spielfeldgrenze beobachten. Bis zur Erschöpfung sprinten, weitergehen und Erholung prüfen.
4. Wurf halten, nach ungefähr einer Sekunde im grünen Bereich loslassen. Am Start drei Punkte, innerhalb des Bogens zwei erwarten. Zu frühes und spätes Loslassen probieren. Rückgabe und Einzelwertung beobachten. Paul und Tim vergleichen.
5. Mit mehreren Fingern gleichzeitig bewegen, sprinten und werfen. Während des Haltens Safari verlassen und zurückkehren. Es darf kein Eingabestatus hängen bleiben. Während des Fluges zurücksetzen. Auswahl öffnen und neu laden.
6. Gerät, iOS-Version, Ladezeit, Bildrate nach fünf Minuten und Auffälligkeiten mit den Schritten zum Nachstellen melden. Browser-Emulation kann Temperatur, reale GPU, Safari-Gesten und Fingerergonomie nicht verifizieren.
