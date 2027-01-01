# Installation und Updates

In Safari die freigegebene Spiel-URL öffnen, **Teilen → Zum Home-Bildschirm** wählen und über das Icon starten. Wenn angeboten, „Als Web-App öffnen“ einschalten. Das Spiel quer halten. Standalone, Ausrichtung und Vollbild hängen von Browser und iOS ab. Andere Browser bieten über Vollbild den Systemdialog oder eine Installationshilfe.

Manifest, Startadresse und Geltungsbereich liegen unter `/3v3-street/`. Die App benötigt Netz. Der Worker lädt Navigationen mit no-store und belegt keinen CacheStorage. Er speichert keine Lobbys oder Gerätekennungen und übernimmt eine laufende Partie nicht zwangsweise. Nach einem Update alle alten Fenster schließen und erneut starten. Die Versionsnummer im Menü prüfen. Vite generiert Inhaltsnamen für Module und Assets.

## Prüfumfang der Alpha

Chromium meldete beim lokalen Produktionsbuild unter /3v3-street/ keine Installationsfehler. Chromium und WebKit prüften den Start des Trainings nach einer abgewiesenen WebSocket-Verbindung. Eine blockierte Verbindung zum Spielserver betrifft nur den Online-Modus. Kein Offline-Cache für fehlendes Internet. Bei 844 × 390 und 667 × 375 lagen die acht Match-Tasten mit vergrößerter Wurftaste im Sichtbereich. Größenänderung und Rücksetzen wurden geprüft. Die Abnahme auf einem echten iPhone umfasst zusätzlich die Installation über Safari, den Start über das App-Icon, den Wechsel beider Querformatrichtungen und die Rückkehr aus dem Hintergrund. Nach einem Versionswechsel die Anzeige vor und nach vollständigem Schließen vergleichen.

Der zusätzliche Chromium-Test setzt über DevTools 47 CSS-Pixel an beiden Seiten und 21 unten. Der erste Versuch zeigte, dass die Trainingstaste um 4,91 Pixel in den reservierten Bereich hineinragte. Das Profil verschiebt sich auf kleinen Bildschirmen nun um die halbe untere Einrückung nach oben. Bei 844 × 390 bestanden alle sichtbaren Tasten im Menü und im Training die Randprüfung. Die Match-Tasten und Bedienelemente im Layout-Editor bestanden sie auch bei 667 × 375.

## v0.2.1

Das Menü teilt die verfügbare dynamische Höhe einschließlich Safe Areas zwischen Kopfzeile, Auswahl und Spielmodi auf. Im Browser gibt es die Installationshilfe und bei verfügbarer Fullscreen API eine separate Vollbildtaste. Im installierten Modus werden die Installationshinweise ausgeblendet. Erkennung über display-mode und navigator.standalone. Safari-Leisten lassen sich auf dem iPhone nicht zuverlässig per Skript ausblenden.
